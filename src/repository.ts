import { RNPlugin } from '@remnote/plugin-sdk';
import type { RemObject as Rem } from '@remnote/plugin-sdk/dist/name_spaces/rem';
import {Bank, Question, QUESTION_MARKER, Session, grade, summary, validateQuestion} from './model';

export type Plugin = RNPlugin;
const HISTORY='Test Lab — Attempt History';
function back(q:Question) {return q.options.filter(o=>q.correctOptionIds.includes(o.id)).map(o=>o.text).join('; ')+(q.explanation?`\n\n${q.explanation}`:'');}
export async function plain(p:Plugin,r:Rem) { return p.richText.toString(r.text || []); }
async function child(p:Plugin,parent:Rem,label:string):Promise<Rem> {
  const existing=await p.rem.findByName([label],parent._id);
  if(existing) return existing;
  const rem=await p.rem.createRem(); if(!rem) throw Error('RemNote could not create a note.');
  await rem.setParent(parent); await rem.setText([label]); return rem;
}
async function top(p:Plugin,label:string):Promise<Rem> {
  const found=await p.rem.findByName([label],null); if(found) return found;
  const rem=await p.rem.createRem(); if(!rem) throw Error('RemNote could not create a document.');
  await rem.setText([label]); await rem.setIsDocument(true); return rem;
}
export async function importBank(p:Plugin, bank:Bank):Promise<string> {
  // New document only. Existing manual notes are never replaced.
  const doc=await p.rem.createRem(); if(!doc) throw Error('Could not create test document.');
  await doc.setText([bank.title]); await doc.setIsDocument(true);
  await child(p,doc,`TestLab bank v1: ${JSON.stringify({course:bank.course,schema:bank.schema})}`);
  for (const q of bank.questions) {
    const rem=await p.rem.createRem(); if(!rem) throw Error('Question import interrupted. The partial document is preserved.');
    await rem.setParent(doc); await rem.setText([q.prompt]);
    await rem.setBackText([back(q)]);
    await rem.setPracticeDirection('forward'); await rem.setEnablePractice(true);
    await child(p,rem,QUESTION_MARKER+JSON.stringify(q));
  }
  await child(p,doc,'TestLab import complete v1');
  return doc._id;
}
export async function loadBank(p:Plugin,id:string):Promise<Bank> {
  const doc=await p.rem.findOne(id); if(!doc) throw Error('Test document not found.');
  const nodes=await doc.getChildrenRem();
  if(!await p.rem.findByName(['TestLab import complete v1'],doc._id)) throw Error('This bank is incomplete. Finish or repair the import before taking it.');
  let course=''; const questions:Question[]=[];
  for(const node of nodes) {
    const text=await plain(p,node);
    if(text.startsWith('TestLab bank v1: ')) {course=JSON.parse(text.slice('TestLab bank v1: '.length)).course || '';continue;}
    const metadata=(await node.getChildrenRem());
    const markers: {text:string}[]=[];
    for(const m of metadata) {const t=await plain(p,m); if(t.startsWith(QUESTION_MARKER))markers.push({text:t});}
    if(markers.length>1) throw Error('Duplicate question metadata. Fix this question before taking the test.');
    if(markers.length) {
      const snapshot=markers[0].text;
      const q=validateQuestion(JSON.parse(snapshot.slice(QUESTION_MARKER.length)));
      if(text!==q.prompt) throw Error(`${q.id}: question text changed. Update its TestLab metadata before starting.`);
      if(await p.richText.toString(node.backText || [])!==back(q)) throw Error(`${q.id}: native answer changed. Update the question and metadata together.`);
      questions.push({...q,remId:node._id,metadataSnapshot:snapshot});
    }
  }
  if(!questions.length) throw Error('No Test Lab questions found. Import a test JSON, or ask your agent to use the Test Lab format.');
  if(questions.length>200 || new Set(questions.map(q=>q.id)).size!==questions.length) throw Error('Test must have at most 200 questions with unique IDs.');
  return {schema:'testlab-bank-v1',title:await plain(p,doc),course,questions};
}
export async function historyRoot(p:Plugin) { return top(p,HISTORY); }
export async function saveAttempt(p:Plugin,s:Session):Promise<string> {
  if(!s.submittedAt) throw Error('Attempt must be submitted before saving.');
  if(s.questions.some(q=>s.responses[q.id]?.selected.length && !s.responses[q.id]?.confidence)) throw Error('Every answered question needs a confidence rating.');
  const kb=await p.kb.getCurrentKnowledgeBaseData();
  if(kb._id!==s.kbId) throw Error('Knowledge base changed. Return to the original knowledge base.');
  const root=await historyRoot(p);
  await child(p,root,'Agent guidance: Search for Test Lab — Attempt History. Only attempts with TestLab attempt complete v1 are complete. Each question has a JSON record with exact wording, options, selected answers, correctness, confidence, topics, and source. Prioritize confident errors, then other errors, then uncertain correct answers. Distinguish full tests from retries using parentAttemptId. Do not infer mastery from one correct answer.');
  const doc=await child(p,root,`Attempt ${s.submittedAt} · ${s.title} · ${s.id}`);
  await doc.setIsDocument(true);
  if(await p.rem.findByName(['TestLab attempt complete v1'],doc._id)) return doc._id;
  await child(p,doc,`Attempt summary v1: ${JSON.stringify({schema:'testlab-attempt-v1',attemptId:s.id,knowledgeBaseId:s.kbId,documentId:s.documentId,title:s.title,course:s.course,startedAt:s.startedAt,submittedAt:s.submittedAt,parentAttemptId:s.parentAttemptId || null,...summary(s)})}`);
  for(const [i,row] of grade(s).entries()) {
    const q=row.question;
    const record=await child(p,doc,`Question ${i+1} · ${q.id} · ${row.skipped?'SKIPPED':row.correct?'CORRECT':'INCORRECT'} · ${row.confidence || 'unrated'}`);
    await child(p,record,q.prompt);
    await child(p,record,`Record JSON v1: ${JSON.stringify({schema:'testlab-response-v1',attemptId:s.id,position:i+1,question:q,selectedOptionIds:row.selected,selectedAnswers:q.options.filter(o=>row.selected.includes(o.id)).map(o=>o.text),correctAnswers:q.options.filter(o=>q.correctOptionIds.includes(o.id)).map(o=>o.text),displayedOptionOrder:s.optionOrder[q.id],correct:row.correct,skipped:row.skipped,confidence:row.confidence,desiredEnabled:row.keepEnabled})}`);
    if(q.remId) await child(p,record,`Original question: https://www.remnote.com/document/${q.remId}`);
  }
  // The completion marker is last. Card changes may only start after this resolves.
  await child(p,doc,'TestLab attempt complete v1');
  return doc._id;
}
export async function applyReviewPolicy(p:Plugin,s:Session,attemptRemId:string):Promise<{changed:number;issues:string[]}> {
  const kb=await p.kb.getCurrentKnowledgeBaseData();
  if(kb._id!==s.kbId) throw Error('Knowledge base changed.');
  const attempt=await p.rem.findOne(attemptRemId);
  if(!attempt || !await p.rem.findByName(['TestLab attempt complete v1'],attemptRemId)) throw Error('Attempt is not completely saved; no cards changed.');
  let changed=0; const issues:string[]=[];
  for(const row of grade(s)) {
    const q=row.question;
    try {
      const r=await p.rem.findOne(q.remId); if(!r) throw Error('original question unavailable');
      const metadata=await r.getChildrenRem();
      const texts=await Promise.all(metadata.map(m=>plain(p,m)));
      if(await plain(p,r)!==q.prompt || await p.richText.toString(r.backText || [])!==back(q) || !texts.includes(q.metadataSnapshot || '')) throw Error('question changed since test started; card left unchanged');
      if(await r.getEnablePractice()!==row.keepEnabled) {await r.setEnablePractice(row.keepEnabled);changed++;}
      const updated=await p.rem.findOne(q.remId);
      if(!updated || await updated.getEnablePractice()!==row.keepEnabled) throw Error('RemNote did not confirm the requested card state');
      await child(p,attempt,`Card policy v1: ${q.id}: ${row.keepEnabled?'enabled':'disabled'}`);
    } catch(e) {issues.push(`${q.id}: ${String(e)}`);}
  }
  await child(p,attempt,`Card policy run v1: ${JSON.stringify({at:new Date().toISOString(),changed,issues})}`);
  return {changed,issues};
}
