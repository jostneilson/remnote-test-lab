const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),esbuild=require('esbuild');
function harness(startGate){
 let activate,deactivate,host;const widgets=[],commands=new Map(),listeners=new Map(),signals=[];
 class Host{drains=0;constructor(){host=this;this.tracker={mark:async id=>signals.push(['mark',id]),reenable:async id=>signals.push(['reenable',id]),history:async()=>({_id:'history'})};}async start(){await startGate;}async capture(type,event){signals.push([type,event]);}async drain(){this.drains++;}async stop(){signals.push(['stop']);}}
 const AppEvents={QueueEnter:'enter',QueueExit:'exit',QueueLoadCard:'load',QueueCompleteCard:'complete',MessageBroadcast:'broadcast'};
 const sdk={AppEvents,WidgetLocation:{DocumentBelowToolbar:'DocumentBelowToolbar',FlashcardUnder:'FlashcardUnder',RightSidebar:'RightSidebar'},declareIndexPlugin:(a,d)=>{activate=a;deactivate=d;}};
 const code=esbuild.transformSync(fs.readFileSync(path.join(__dirname,'../src/widgets/index.tsx'),'utf8'),{loader:'tsx',format:'cjs',target:'node18'}).code;
 vm.runInNewContext(code,{require:name=>name==='@remnote/plugin-sdk'?sdk:{NativeHost:Host},exports:{},console});
 const plugin={event:{addListener:(name,key,fn)=>{assert.equal(key,undefined);listeners.set(name,fn);},removeListener:(name,key,fn)=>{assert.equal(listeners.get(name),fn);listeners.delete(name);}},app:{unregisterWidget:async()=>{},registerWidget:async(name,location,options)=>widgets.push({name,location,options}),registerCommand:async c=>commands.set(c.id,c),toast:async()=>{}},window:{getOpenPaneRemId:async()=> 'doc',openRem:async r=>signals.push(['openRem',r._id]),openWidgetInPane:async()=>assert.fail('No custom panes allowed')},widget:{openPopup:async()=>assert.fail('No test modals allowed')}};
 return {activate,deactivate,plugin,widgets,commands,listeners,signals,get host(){return host;}};
}
test('activation installs native queue observers and only compact native widgets',async()=>{
 const h=harness();await h.activate(h.plugin);assert.deepEqual(h.widgets.map(({name,location})=>({name,location})),[{name:'native_sidebar',location:'RightSidebar'},{name:'native_document',location:'DocumentBelowToolbar'},{name:'native_confidence',location:'FlashcardUnder'}]);assert.equal(h.widgets[0].options.widgetTabTitle,'Current test');assert.ok(h.widgets[0].options.widgetTabIcon);for(const event of ['enter','load','complete','exit'])assert.ok(h.listeners.has(event));assert.equal(h.commands.has('take-test'),false);
});
test('native completion forwards the event card id without opening a custom test',async()=>{
 const h=harness();await h.activate(h.plugin);await h.listeners.get('complete')({cardId:'rated-card',score:1});assert.deepEqual(h.signals,[['complete',{cardId:'rated-card',score:1}]]);
});
test('tracking and full retake operate on the current document, history opens ordinary notes',async()=>{
 const h=harness();await h.activate(h.plugin);await h.commands.get('track-native-test').action();await h.commands.get('reenable-native-test').action();await h.commands.get('native-attempt-history').action();assert.deepEqual(h.signals[0],['mark','doc']);assert.equal(h.signals[1][0],'new-attempt');assert.equal(h.signals[1][1].documentId,'doc');assert.equal(h.signals[1][1].fullRetake,true);assert.ok(h.signals[1][1].requestId);assert.deepEqual(h.signals[2],['openRem','history']);
});
test('deactivation removes listeners and stops the sole background writer',async()=>{
 const h=harness();await h.activate(h.plugin);await h.deactivate(h.plugin);assert.equal(h.listeners.size,0);assert.deepEqual(h.signals,[['stop']]);
});

test('RemNote-wrapped confidence broadcasts reach the recorder',async()=>{
 const h=harness();await h.activate(h.plugin);const message={type:'testlab-native-confidence',cardId:'c1',presentationId:'a:1',confidence:'unsure'};
 await h.listeners.get('broadcast')({message});assert.deepEqual(h.signals,[['confidence',message]]);
});
test('RemNote-wrapped retry broadcast reaches the same host',async()=>{
 const h=harness();await h.activate(h.plugin);h.plugin.app.toast=async()=>{};
 await h.listeners.get('broadcast')({message:{type:'testlab-native-retry'}});
 assert.equal(h.host.drains,1);assert.deepEqual(h.signals,[]);
});


test('native events arriving during startup wait for the recorder rather than being dropped',async()=>{
 let release;const gate=new Promise(resolve=>{release=resolve;});const h=harness(gate);const boot=h.activate(h.plugin);
 for(let i=0;i<20&&!h.listeners.has('complete');i++)await Promise.resolve();assert.ok(h.listeners.has('complete'));
 const delivered=h.listeners.get('complete')({cardId:'early-card',score:0});assert.equal(h.signals.length,0);release();await boot;await delivered;
 assert.deepEqual(h.signals,[['complete',{cardId:'early-card',score:0}]]);
});
