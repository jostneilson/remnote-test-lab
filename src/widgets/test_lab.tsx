import React, {useEffect,useRef,useState} from 'react';
import {renderWidget,usePlugin,WidgetLocation} from '@remnote/plugin-sdk';
import {Bank,Confidence,Response,Session,grade,newSession,parseBank,summary} from '../model';
import {applyReviewPolicy,historyRoot,importBank,loadBank,saveAttempt} from '../repository';
import './test_lab.css';

function TestLab() {
  const plugin=usePlugin();
  const [kb,setKb]=useState(''); const [source,setSource]=useState('');
  const [bank,setBank]=useState<Bank>(); const [session,setSession]=useState<Session>();
  const [json,setJson]=useState(''); const [error,setError]=useState(''); const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false); const [ready,setReady]=useState(false);
  const [receipt,setReceipt]=useState(''); const [finish,setFinish]=useState(false);
  const [issues,setIssues]=useState<string[]>([]); const [tick,setTick]=useState(Date.now());
  const lock=useRef(false); const writes=useRef<Promise<unknown>>(Promise.resolve());
  const draftKey=(id:string)=>`testlab:draft:v1:${id}`;
  const run=async(fn:()=>Promise<void>)=>{
    if(lock.current)return; lock.current=true;setBusy(true);setError('');
    try {await fn();}catch(e){setError(e instanceof Error?e.message:String(e));}
    finally {lock.current=false;setBusy(false);}
  };
  useEffect(()=>{void run(async()=>{
    const current=await plugin.kb.getCurrentKnowledgeBaseData();setKb(current._id);
    const context=await plugin.widget.getWidgetContext<WidgetLocation.Popup>();
    setSource(context.contextData?.documentId || '');
    const draft=await plugin.storage.getLocal<Session>(draftKey(current._id));
    if(draft && draft.schema==='testlab-session-v1' && draft.kbId===current._id) {setSession(draft);setNotice('Your saved attempt is ready to resume.');}
    setReady(true);
  });},[]);
  useEffect(()=>{const timer=setInterval(()=>setTick(Date.now()),1000);return()=>clearInterval(timer);},[]);
  function persist(next:Session) {
    if(lock.current)return;
    setSession(next);
    writes.current=writes.current.catch(()=>{}).then(()=>plugin.storage.setLocal(draftKey(next.kbId),next));
    void writes.current.catch(()=>setError('Could not save your draft. Keep this test open and try again before leaving.'));
  }
  async function start(b:Bank,docId:string,parent?:string) {
    await writes.current;
    const s=newSession(b,docId,kb,parent);await plugin.storage.setLocal(draftKey(kb),s);
    setSession(s);setReceipt('');setFinish(false);setIssues([]);setNotice('');
  }
  function update(response:Response) {
    if(lock.current || !session || session.submittedAt)return;
    const q=session.questions[session.index];
    persist({...session,responses:{...session.responses,[q.id]:response}});
  }
  async function submit() {
    if(!session)return;
    await writes.current;
    const submitted=session.submittedAt?session:{...session,submittedAt:new Date().toISOString()};
    await plugin.storage.setLocal(draftKey(kb),submitted);setSession(submitted);
    const id=await saveAttempt(plugin,submitted);setReceipt(id);
    const result=await applyReviewPolicy(plugin,submitted,id);setIssues(result.issues);
    setNotice(result.issues.length?'Attempt saved. Some cards need attention; see below.':'Attempt saved to RemNote. Your review cards are updated.');
    setFinish(false);
  }
  const stat=session?summary(session):undefined;
  const rows=session?.submittedAt?grade(session):[];
  const q=session?.questions[session.index];
  const response=q&&session?(session.responses[q.id] || {selected:[],confidence:null}):{selected:[],confidence:null};
  const elapsed=session?Math.max(0,Math.floor(((session.submittedAt?Date.parse(session.submittedAt):tick)-Date.parse(session.startedAt))/1000)):0;
  const answered=session?Object.values(session.responses).filter(r=>r.selected.length).length:0;
  return <main className="lab">
    <header><div><div className="eyebrow">PRACTICE WITH PURPOSE</div><h1>Test Lab<span>●</span></h1></div><div className="actions"><button className="quiet" disabled={busy} onClick={()=>void run(async()=>{await writes.current;await (await historyRoot(plugin)).openRemAsPage();await plugin.widget.closePopup();})}>Attempt history ↗</button><button className="quiet" disabled={busy} onClick={()=>void run(async()=>{await writes.current;await plugin.widget.closePopup();})}>Close test</button></div></header>
    {error&&<div role="alert" className="alert">{error}</div>}
    {notice&&<div role="status" className="notice">{notice}</div>}
    {!ready&&<p>Connecting to RemNote…</p>}
    {ready&&!session&&<>
      <section className="intro"><div className="eyebrow">YOUR NEXT ATTEMPT</div><h2>A full test.<br/>A clearer next step.</h2><p>Answer first. See results at the end. Keep mistakes and uncertain answers in your review queue.</p></section>
      <section className="panel"><h3>Open a test</h3><label>RemNote test document ID<input value={source} onChange={e=>{setSource(e.target.value.trim());setBank(undefined);}} placeholder="Open the test document first, or paste its ID" /></label>
        <button disabled={busy||!source} onClick={()=>void run(async()=>{setBank(await loadBank(plugin,source));})}>Load questions</button>
        {bank&&<div className="loaded"><strong>{bank.title}</strong><p>{bank.course} · {bank.questions.length} questions · confidence required for each answer</p><button className="primary" disabled={busy} onClick={()=>void run(()=>start(bank,source))}>Start full test →</button></div>}
      </section>
      <details className="panel"><summary>Import a test from your agent</summary><p>Paste a Test Lab bank JSON. This creates a new document and native review cards.</p><textarea aria-label="Test JSON" value={json} onChange={e=>setJson(e.target.value)} placeholder={'{"schema":"testlab-bank-v1", …}'} rows={8}/><button disabled={busy||!json.trim()} onClick={()=>void run(async()=>{const parsed=parseBank(json);const id=await importBank(plugin,parsed);setSource(id);setBank(await loadBank(plugin,id));setJson('');setNotice('Test imported. Ready when you are.');})}>Import test</button></details>
    </>}
    {session&&!session.submittedAt&&q&&<>
      <div className="test-head"><div><div className="eyebrow">{session.course || 'PRACTICE TEST'}</div><h2>{session.title}</h2></div><div className="clock">{Math.floor(elapsed/60)}:{String(elapsed%60).padStart(2,'0')}<small>{answered} / {session.questions.length} answered</small></div></div>
      <div className="progress"><div style={{width:`${answered/session.questions.length*100}%`}}/></div>
      <section className="panel question"><div className="eyebrow">QUESTION {session.index+1} OF {session.questions.length}</div><h3>{q.prompt}</h3><p className="hint">{q.correctOptionIds.length>1?'Select all that apply.':'Select one answer.'}</p>
        <div className="options">{session.optionOrder[q.id].map((id,i)=>{const o=q.options.find(x=>x.id===id)!;const selected=response.selected.includes(id);return <button key={id} aria-pressed={selected} className={selected?'option selected':'option'} onClick={()=>{const chosen=q.correctOptionIds.length>1?(selected?response.selected.filter(x=>x!==id):[...response.selected,id]):[id];update({selected:chosen,confidence:null});}}><span>{String.fromCharCode(65+i)}</span>{o.text}</button>;})}</div>
        <fieldset disabled={!response.selected.length}><legend>How sure are you?</legend><div className="confidence">{(['confident','unsure','guessed'] as Confidence[]).map(c=><button key={c} aria-pressed={response.confidence===c} className={response.confidence===c?'selected':''} onClick={()=>update({...response,confidence:c})}>{c==='confident'?'Confident':c==='unsure'?'Unsure':'Guessed'}</button>)}</div></fieldset>
      </section>
      <nav className="actions"><button disabled={busy||session.index===0} onClick={()=>persist({...session,index:session.index-1})}>← Previous</button>{session.index<session.questions.length-1?<button className="primary" disabled={busy||!!response.selected.length&&!response.confidence} onClick={()=>persist({...session,index:session.index+1})}>Next question →</button>:<button className="primary" disabled={busy} onClick={()=>setFinish(true)}>Finish test</button>}</nav>
      <div className="navigator" aria-label="Jump to question">{session.questions.map((x,i)=><button key={x.id} className={i===session.index?'current':session.responses[x.id]?.selected.length?'answered':''} aria-label={`Question ${i+1}`} onClick={()=>persist({...session,index:i})}>{i+1}</button>)}</div>
      <p className="footnote">Draft saved on this device. Results are hidden until you submit.</p>
      {finish&&<section className="panel submit"><h3>Ready to submit?</h3><p>{session.questions.length-answered} unanswered. Correct, confident answers will be disabled; mistakes, skips, and uncertain answers stay enabled.</p><p>Your full attempt will be saved as readable RemNote notes before any cards change.</p><div className="actions"><button onClick={()=>setFinish(false)}>Keep working</button><button className="primary" disabled={busy||session.questions.some(x=>session.responses[x.id]?.selected.length&&!session.responses[x.id]?.confidence)} onClick={()=>void run(submit)}>{busy?'Saving…':'Submit test'}</button></div>{session.questions.some(x=>session.responses[x.id]?.selected.length&&!session.responses[x.id]?.confidence)&&<p role="alert">Set confidence for every answered question before submitting.</p>}</section>}
    </>}
    {session?.submittedAt&&stat&&<>
      <section className="results"><div className="eyebrow">ATTEMPT COMPLETE</div><h2>{stat.percent}<span>%</span></h2><p>{stat.correct} of {stat.total} correct · {Math.floor(elapsed/60)} min</p><div className="metrics"><div><strong>{stat.review}</strong><span>Keep reviewing</span></div><div><strong>{stat.confidentWrong}</strong><span>Confident mistakes</span></div><div><strong>{stat.total-stat.review}</strong><span>Confident & correct</span></div></div></section>
      {!receipt&&<div className="alert">Results are saved on this device. Save to RemNote to make them visible to your agents.</div>}
      <div className="actions"><button className="primary" disabled={busy} onClick={()=>void run(submit)}>{busy?'Saving…':receipt?'Retry save / card updates':'Save results to RemNote'}</button>{receipt&&<button disabled={busy} onClick={()=>void run(async()=>{const r=await plugin.rem.findOne(receipt);if(r)await r.openRemAsPage();})}>Open saved attempt ↗</button>}</div>
      {issues.length>0&&<div className="alert"><strong>Cards needing attention</strong>{issues.map((issue,i)=><p key={i}>{issue}</p>)}</div>}
      <section className="panel"><h3>Your question review</h3>{rows.map((r,i)=><details className="review" key={r.question.id}><summary><span className={r.correct?'good':'bad'}>{r.skipped?'—':r.correct?'✓':'✕'}</span> {i+1}. {r.question.prompt}<small>{r.confidence || 'Unrated'} · {r.keepEnabled?'Review':'Confident & correct'}</small></summary><p><strong>Your answer:</strong> {r.question.options.filter(o=>r.selected.includes(o.id)).map(o=>o.text).join('; ')||'Skipped'}</p><p><strong>Correct:</strong> {r.question.options.filter(o=>r.question.correctOptionIds.includes(o.id)).map(o=>o.text).join('; ')}</p>{r.question.explanation&&<p>{r.question.explanation}</p>}</details>)}</section>
      {receipt&&<div className="actions"><button disabled={busy||!stat.review} onClick={()=>void run(()=>start({schema:'testlab-bank-v1',title:session.title+' — Review',course:session.course,questions:rows.filter(r=>r.keepEnabled).map(r=>r.question)},session.documentId,session.id))}>Retry misses & uncertain</button><button disabled={busy} onClick={()=>void run(async()=>{const b=await loadBank(plugin,session.documentId);await start(b,session.documentId,session.id);})}>Retake full test</button><button disabled={busy} onClick={()=>void run(async()=>{await plugin.storage.setLocal(draftKey(kb),null);setSession(undefined);setBank(undefined);setReceipt('');setNotice('');})}>Choose another test</button></div>}
    </>}
    <footer>Test Lab · v0.1.2 · Your attempts stay in your knowledge base.</footer>
  </main>;
}
renderWidget(TestLab);
