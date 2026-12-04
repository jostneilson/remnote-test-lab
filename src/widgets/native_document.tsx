import {useEffect,useState} from 'react';
import {renderWidget,usePlugin,WidgetLocation} from '@remnote/plugin-sdk';
import {NativeTracker} from '../native/tracker';

function DocumentTracking(){
  const plugin=usePlugin();
  const [id,setId]=useState('');
  const [tracked,setTracked]=useState<boolean|null>(null);
  const [count,setCount]=useState<number|null>(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    let alive=true;
    (async()=>{
      const ctx=await plugin.widget.getWidgetContext<WidgetLocation.DocumentBelowToolbar>();
      const tracker=new NativeTracker(plugin);
      const enabled=await tracker.marked(ctx.documentId);
      if(!alive)return;
      setId(ctx.documentId);
      setTracked(enabled);
      if(enabled){const questions=await tracker.questions(ctx.documentId);if(alive)setCount(questions.length);}
    })().catch(e=>{if(alive)setError(String(e));});
    return()=>{alive=false;};
  },[plugin]);
  if(tracked===null&&!error)return null;
  return <div style={{fontFamily:'inherit',fontSize:12,padding:'4px 8px',opacity:.85}}>
    {tracked?<span>Test Lab 0.4 · Tracking on{count!==null?` · ${count} multiple-choice cards`:''} · Use Practice all as usual · Results in Current test sidebar</span>:
      <button onClick={async()=>{
        try{const tracker=new NativeTracker(plugin);await tracker.mark(id);setTracked(true);setCount((await tracker.questions(id)).length);}
        catch(e){setError(String(e));}
      }}>Track this document as a test</button>}
    {count===0&&<span role="alert"> · No native multiple-choice cards found in this document.</span>}
    {error&&<span role="alert"> {error}</span>}
  </div>;
}
renderWidget(DocumentTracking);
