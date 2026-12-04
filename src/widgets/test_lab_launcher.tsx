import React,{useState} from 'react';
import {renderWidget,usePlugin} from '@remnote/plugin-sdk';
function Launcher(){
  const plugin=usePlugin();const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  return <section style={{padding:20,fontFamily:'system-ui',lineHeight:1.6}}>
    <h2>Test Lab</h2><p>Take a full practice test and keep track of what to study next.</p>
    <button disabled={busy} style={{padding:'12px 18px',cursor:'pointer'}} onClick={async()=>{
      setBusy(true);setError('');
      try{const documentId=await plugin.window.getOpenPaneRemId(undefined).catch(()=>undefined);await plugin.widget.openPopup('test_lab',{documentId},false);}
      catch(e){setError(e instanceof Error?e.message:String(e));}
      finally{setBusy(false);}
    }}>{busy?'Opening…':'Open Test Lab →'}</button>
    {error&&<p role="alert">{error}</p>}
  </section>;
}
renderWidget(Launcher);
