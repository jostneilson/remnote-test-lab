export const QUESTION_MARKER = 'TestLab question v1: ';
export interface Question {
  id: string; prompt: string; options: {id: string; text: string}[];
  correctOptionIds: string[]; topics: string[]; explanation?: string;
  source?: string; remId?: string; metadataSnapshot?: string;
}
export interface Bank { schema: 'testlab-bank-v1'; title: string; course: string; questions: Question[]; }
export type Confidence = 'confident' | 'unsure' | 'guessed';
export interface Response { selected: string[]; confidence: Confidence | null; }
export interface Session {
  schema: 'testlab-session-v1'; id: string; kbId: string; documentId: string;
  title: string; course: string; startedAt: string; submittedAt?: string;
  questions: Question[]; responses: Record<string, Response>; optionOrder: Record<string,string[]>;
  index: number; parentAttemptId?: string;
}
export interface Result extends Response { question: Question; correct: boolean; skipped: boolean; keepEnabled: boolean; }
export function validateQuestion(raw: unknown): Question {
  const q = raw as Question;
  if (!q || typeof q.id !== 'string' || !q.id.trim() || typeof q.prompt !== 'string' || !q.prompt.trim()) throw Error('Each question needs a stable ID and prompt.');
  if (['__proto__','constructor','prototype'].includes(q.id)) throw Error('Choose a different question ID; this one is reserved.');
  if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 12 || q.options.some(o => !o || typeof o.id !== 'string' || !o.id.trim() || typeof o.text !== 'string' || !o.text.trim())) throw Error(`${q.id}: provide 2–12 answer options with IDs and text.`);
  const ids = q.options.map(o => o.id);
  if (new Set(ids).size !== ids.length) throw Error(`${q.id}: duplicate option IDs.`);
  if (!Array.isArray(q.correctOptionIds) || !q.correctOptionIds.length || new Set(q.correctOptionIds).size !== q.correctOptionIds.length || q.correctOptionIds.some(id => !ids.includes(id))) throw Error(`${q.id}: invalid answer key.`);
  if (!Array.isArray(q.topics) || q.topics.some(t=> typeof t !== 'string')) throw Error(`${q.id}: topics must be a list of strings.`);
  if (q.explanation !== undefined && typeof q.explanation !== 'string') throw Error(`${q.id}: invalid explanation.`);
  if (q.source !== undefined && typeof q.source !== 'string') throw Error(`${q.id}: invalid source.`);
  return {id:q.id, prompt:q.prompt, options:q.options.map(o=>({id:o.id,text:o.text})), correctOptionIds:[...q.correctOptionIds], topics:[...q.topics], explanation:q.explanation, source:q.source};
}
export function parseBank(text: string): Bank {
  const b = JSON.parse(text) as Bank;
  if (!b || b.schema !== 'testlab-bank-v1' || typeof b.title !== 'string' || !b.title.trim() || typeof b.course !== 'string' || !Array.isArray(b.questions) || !b.questions.length || b.questions.length > 200) throw Error('Use testlab-bank-v1 with title, course, and 1–200 questions.');
  const questions = b.questions.map(validateQuestion);
  if (new Set(questions.map(q=>q.id)).size !== questions.length) throw Error('Question IDs must be unique within the test.');
  return {schema:b.schema,title:b.title,course:b.course,questions};
}
export function shuffle<T>(items:T[], random = Math.random):T[] {
  const out = [...items];
  for(let i=out.length-1;i>0;i--) { const j=Math.floor(random()*(i+1)); [out[i],out[j]]=[out[j],out[i]]; }
  return out;
}
export function grade(s: Session): Result[] {
  return s.questions.map(question=>{
    const response=s.responses[question.id] || {selected:[],confidence:null};
    const selected=[...new Set(response.selected)];
    const correct=selected.length===question.correctOptionIds.length && question.correctOptionIds.every(id=>selected.includes(id));
    return {question,selected,confidence:response.confidence,correct,skipped:!selected.length,keepEnabled:!correct || response.confidence!=='confident'};
  });
}
export function summary(s:Session) {
  const rows=grade(s); const correct=rows.filter(r=>r.correct).length;
  return {total:rows.length,correct,percent:Math.round(correct/rows.length*100),confidentWrong:rows.filter(r=>!r.correct&&!r.skipped&&r.confidence==='confident').length,review:rows.filter(r=>r.keepEnabled).length};
}
export function newSession(bank:Bank, documentId:string,kbId:string,parentAttemptId?:string):Session {
  return {schema:'testlab-session-v1',id:crypto.randomUUID(),kbId,documentId,title:bank.title,course:bank.course,startedAt:new Date().toISOString(),questions:bank.questions,responses:{},optionOrder:Object.fromEntries(bank.questions.map(q=>[q.id,shuffle(q.options.map(o=>o.id))])),index:0,parentAttemptId};
}
