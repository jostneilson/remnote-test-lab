const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),esbuild=require('esbuild'),React=require('react');
const {fixture}=require('./native.test.cjs');
const {NativeHost}=require('../src/native/host.ts');

// Runs the actual component callbacks/effects against controlled SDK storage and timers.
// This is an interaction harness, not a claim of browser/native-app verification.
function controls(storage,plugin){
 let index=0,dirty=false,tree,Component;const values=[],effects=[],timers=new Map();let nextTimer=0;let queuedEffects=[];
 const hooks={...React,useState(initial){const i=index++;if(!(i in values))values[i]=initial;return [values[i],v=>{const n=typeof v==='function'?v(values[i]):v;if(!Object.is(n,values[i])){values[i]=n;dirty=true;}}];},
  useEffect(callback,deps){const i=index++,old=effects[i];if(!old||deps.some((x,j)=>!Object.is(x,old.deps[j]))){queuedEffects.push(()=>{old?.cleanup?.();effects[i]={deps,cleanup:callback()};});}}};
 const code=esbuild.transformSync(fs.readFileSync(path.join(__dirname,'../src/components/ConfidenceControls.tsx'),'utf8'),{loader:'tsx',format:'cjs',target:'node18'}).code;
 const m={exports:{}};vm.runInNewContext(code,{module:m,exports:m.exports,React:hooks,require:n=>n==='react'?hooks:n==='@remnote/plugin-sdk'?{usePlugin:()=>plugin,useSessionStorageState:(key,initial)=>[storage.get(key)??initial]}:{STATUS_KEY:'testlab-native-status'},setTimeout:(fn,ms)=>{const id=++nextTimer;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id)});
 Component=m.exports.ConfidenceControls;
 function render(){let limit=0;do{dirty=false;index=0;queuedEffects=[];tree=Component({});for(const run of queuedEffects)run();if(++limit>20)throw Error('Render loop');}while(dirty);return tree;}
 function all(node){if(node==null||node===false)return[];if(Array.isArray(node))return node.flatMap(all);return typeof node==='object'?[node,...all(node.props?.children)]:[node];}
 function text(){render();return all(tree).filter(x=>typeof x==='string'||typeof x==='number').join(' ');}
 function buttons(){render();return all(tree).filter(x=>x?.type==='button');}
 return {text,buttons,click(label){const b=buttons().find(b=>all(b.props.children).includes(label));assert.ok(b,'button '+label);assert.equal(b.props.disabled,false);const promise=b.props.onClick();render();return promise;},timeout(){for(const [id,t] of [...timers]){assert.equal(t.ms,5000);timers.delete(id);t.fn();}render();},render,unmount(){effects.forEach(e=>e?.cleanup?.());},timers};
}
async function activeHost(){
 const f=fixture();let h;const listeners=new Map();let activate;
 class Host extends NativeHost{constructor(p){super(p);h=this;}}
 const sdk={AppEvents:{QueueEnter:'enter',QueueExit:'exit',QueueLoadCard:'load',QueueCompleteCard:'complete',MessageBroadcast:'broadcast'},WidgetLocation:{RightSidebar:'side',DocumentBelowToolbar:'document',FlashcardUnder:'under',Popup:'popup'},declareIndexPlugin:a=>{activate=a;}};
 const code=esbuild.transformSync(fs.readFileSync(path.join(__dirname,'../src/widgets/index.tsx'),'utf8'),{loader:'tsx',format:'cjs',target:'node18'}).code;
 vm.runInNewContext(code,{exports:{},require:n=>n==='@remnote/plugin-sdk'?sdk:{NativeHost:Host},console});
 Object.assign(f.p.app,{unregisterWidget:async()=>{},registerWidget:async()=>{},registerCommand:async()=>{}});
 f.p.event={addListener:(event,key,cb)=>listeners.set(event,cb)};
 f.p.messaging={broadcast:async message=>listeners.get('broadcast')({message})};
 await activate(f.p);await h.capture('enter',{subQueueId:'doc'},1000);await h.drain();await h.capture('load',{cardId:'c1'},1100);await h.drain();
 return {...f,host:h,ui:controls(f.storage,f.p)};
}
test('actual confidence clicks cross wrapped broadcast, acknowledge, persist native reviews and reset per question',async()=>{
 const f=await activeHost();const send=f.ui.click('Unsure');assert.match(f.ui.text(),/Saving confidence/);await send;
 assert.match(f.ui.text(),/Confidence saved/);assert.doesNotMatch(f.ui.text(),/Saving confidence/);assert.equal(f.ui.buttons().find(b=>b.props['aria-pressed']).props.children[0],'Unsure');
 await f.host.capture('complete',{cardId:'c1',score:0},1200);await f.host.drain();assert.equal(f.rems.get('q1').enabled,true);
 await f.host.capture('load',{cardId:'c2'},1300);await f.host.drain();assert.match(f.ui.text(),/recorded as unknown/);assert.ok(f.ui.buttons().every(b=>!b.props['aria-pressed']));
 await f.ui.click('Guessed');assert.match(f.ui.text(),/Confidence saved/);
 await f.host.capture('complete',{cardId:'c2',score:1},1400);await f.host.drain();await f.host.capture('complete',{cardId:'c2',score:1},1401);await f.host.drain();
 await f.host.capture('exit',{},1500);await f.host.drain();
 const view=f.storage.get('testlab-native-dashboard');assert.equal(view.reviews.length,2);assert.deepEqual(view.reviews.map(r=>r.confidence),['unsure','guessed']);assert.equal(view.summary.firstPassCorrect,1);assert.equal(view.summary.firstPassWrong,1);assert.equal(view.summary.coverage,'complete');
 assert.ok(view.reviews.every(r=>r.saved));assert.equal(f.rems.get('q2').enabled,false);assert.match(f.notes(),/"confidence":"unsure"/);assert.match(f.notes(),/"confidence":"guessed"/);assert.equal((f.notes().match(/testlab-native-review-v1/g)||[]).length,2);
 await f.host.stop();f.ui.unmount();
});
test('missing confidence acknowledgment times out, unlocks buttons and supports retry without claiming saved',async()=>{
 const storage=new Map([['testlab-native-status',{cardId:'c1',presentationId:'a:1',confidence:null}]]);let deliver=false;
 const ui=controls(storage,{messaging:{broadcast:async message=>{if(deliver)storage.set('testlab-native-status',{...storage.get('testlab-native-status'),confidence:message.confidence});}}});
 await ui.click('Confident');assert.match(ui.text(),/Saving confidence/);ui.timeout();assert.doesNotMatch(ui.text(),/Saving confidence|Confidence saved/);assert.match(ui.text(),/not confirmed/);assert.ok(ui.buttons().every(b=>!b.props.disabled));
 deliver=true;await ui.click('Confident');assert.match(ui.text(),/Confidence saved/);assert.equal(ui.timers.size,0);ui.unmount();
});
test('rejected broadcasts release confidence buttons and show a useful error',async()=>{
 const storage=new Map([['testlab-native-status',{cardId:'c1',presentationId:'a:1',confidence:null}]]);const ui=controls(storage,{messaging:{broadcast:async()=>{throw Error('bridge offline');}}});
 await ui.click('Unsure');assert.match(ui.text(),/Could not save confidence/);assert.doesNotMatch(ui.text(),/Saving confidence/);assert.ok(ui.buttons().every(b=>!b.props.disabled));assert.equal(ui.timers.size,0);ui.unmount();
});
test('moving to another question cancels an old pending confidence choice and timeout',async()=>{
 const storage=new Map([['testlab-native-status',{cardId:'c1',presentationId:'a:1',confidence:null}]]);const ui=controls(storage,{messaging:{broadcast:async()=>{}}});
 await ui.click('Guessed');storage.set('testlab-native-status',{cardId:'c2',presentationId:'a:2',confidence:null});assert.match(ui.text(),/recorded as unknown/);assert.doesNotMatch(ui.text(),/Saving confidence|not confirmed/);assert.equal(ui.timers.size,0);ui.unmount();
});

test('confidence choices have distinct colours and every selection is acknowledged with a checkmark',async()=>{
 const storage=new Map([['testlab-native-status',{cardId:'c1',presentationId:'a:1',confidence:null}]]);
 const ui=controls(storage,{messaging:{broadcast:async message=>storage.set('testlab-native-status',{...storage.get('testlab-native-status'),confidence:message.confidence})}});
 const borders=ui.buttons().map(b=>b.props.style.border);assert.equal(new Set(borders).size,3);assert.ok(borders.some(x=>x.includes('#34d399')));assert.ok(borders.some(x=>x.includes('#fbbf24')));assert.ok(borders.some(x=>x.includes('#c084fc')));
 for(const label of ['Confident','Unsure','Guessed']){await ui.click(label);assert.match(ui.text(),/Confidence saved/);const selected=ui.buttons().find(b=>b.props['aria-pressed']);assert.equal(selected.props.children[0],label);assert.equal(selected.props.children[1],' ✓');assert.notEqual(selected.props.style.background,'transparent');}
 ui.unmount();
});
