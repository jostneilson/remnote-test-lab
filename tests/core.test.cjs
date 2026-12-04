const {test}=require('node:test');
const assert=require('node:assert/strict');
const {parseBank,newSession,grade,summary,QUESTION_MARKER}=require('../src/model.ts');
const {importBank,loadBank,saveAttempt,applyReviewPolicy}=require('../src/repository.ts');
const question={id:'q1',prompt:'Which option?',options:[{id:'x',text:'X'},{id:'y',text:'Y'},{id:'z',text:'Z'}],correctOptionIds:['y'],topics:['topic'],explanation:'Because Y.'};
const bank={schema:'testlab-bank-v1',title:'Test',course:'Demo',questions:[question]};
function make(){return newSession(bank,'doc','kb');}
function fake(){
 let n=0;const rems=new Map();let failAt=Infinity;let calls=0;const mutations=[];
 function check(){if(++calls===failAt)throw Error('Injected failure');}
 function rem(){const r={_id:'r'+(++n),text:[],parent:null,children:[],backText:[],enabled:false,direction:'none',
   async setText(t){check();this.text=t;},async setParent(parent){check();this.parent=typeof parent==='string'?parent:parent._id;rems.get(this.parent).children.push(this._id);},
   async setIsDocument(){check();},async setBackText(t){check();this.backText=t;},async setPracticeDirection(d){check();this.direction=d;},async setEnablePractice(v){check();this.enabled=v;mutations.push([this._id,v]);},async getEnablePractice(){return this.enabled;},
   async getChildrenRem(){return this.children.map(id=>rems.get(id));}};rems.set(r._id,r);return r;}
 const p={kb:{getCurrentKnowledgeBaseData:async()=>({_id:'kb',name:'Demo'})},rem:{createRem:async()=>{check();return rem();},findOne:async id=>rems.get(id),findByName:async(t,parent)=>[...rems.values()].find(r=>r.parent===parent&&r.text.join('')===t.join(''))},richText:{toString:async t=>t.join('')}};
 return {p,rems,mutations,failIn(n){failAt=calls+n;},clearFailure(){failAt=Infinity;}};
}
test('validates JSON bank and strips untrusted rem IDs',()=>{const b=parseBank(JSON.stringify({...bank,questions:[{...question,remId:'other-user-card'}]}));assert.equal(b.questions[0].remId,undefined);});
for(const [name,mutate] of [
 ['duplicate question IDs',b=>b.questions.push(b.questions[0])],['missing key',b=>b.questions[0].correctOptionIds=[]],['unknown key',b=>b.questions[0].correctOptionIds=['unknown']],['duplicate option IDs',b=>b.questions[0].options[1].id='x'],['empty prompt',b=>b.questions[0].prompt=''],['wrong schema',b=>b.schema='other'],['no questions',b=>b.questions=[]],['wrong topics',b=>b.questions[0].topics='topic']
]) test('rejects '+name,()=>{const b=structuredClone(bank);mutate(b);assert.throws(()=>parseBank(JSON.stringify(b)));});
for(const confidence of ['confident','unsure','guessed',null])test('correct answer policy: '+confidence,()=>{const s=make();s.responses.q1={selected:['y'],confidence};assert.equal(grade(s)[0].correct,true);assert.equal(grade(s)[0].keepEnabled,confidence!=='confident');});
for(const confidence of ['confident','unsure','guessed',null])test('wrong answer stays enabled: '+confidence,()=>{const s=make();s.responses.q1={selected:['x'],confidence};assert.equal(grade(s)[0].correct,false);assert.equal(grade(s)[0].keepEnabled,true);});
test('skipped answers are incorrect, unrated and enabled',()=>{const r=grade(make())[0];assert.deepEqual([r.skipped,r.correct,r.confidence,r.keepEnabled],[true,false,null,true]);});
test('multi-select requires exact set, independent of order',()=>{const s=make();s.questions=[{...question,correctOptionIds:['x','z']}];s.responses.q1={selected:['z','x'],confidence:'confident'};assert.equal(grade(s)[0].correct,true);s.responses.q1.selected=['x'];assert.equal(grade(s)[0].correct,false);s.responses.q1.selected=['x','y','z'];assert.equal(grade(s)[0].correct,false);});
test('summary distinguishes confident errors from skipped answers',()=>{const s=make();s.responses.q1={selected:['x'],confidence:'confident'};assert.equal(summary(s).confidentWrong,1);assert.equal(summary(s).percent,0);});
test('option shuffle is stored per attempt with original option IDs',()=>{const s=make();assert.deepEqual([...s.optionOrder.q1].sort(),['x','y','z']);assert.equal(s.questions[0].correctOptionIds[0],'y');});
test('native cards and metadata round-trip; disabled cards can still be loaded',async()=>{const f=fake();const id=await importBank(f.p,bank);const b=await loadBank(f.p,id);assert.equal(b.questions.length,1);assert.equal(b.questions[0].prompt,question.prompt);const card=f.rems.get(b.questions[0].remId);assert.equal(card.backText[0],'Y\n\nBecause Y.');await card.setEnablePractice(false);assert.equal((await loadBank(f.p,id)).questions.length,1);});
test('modified prompt is rejected before a test',async()=>{const f=fake();const id=await importBank(f.p,bank);const b=await loadBank(f.p,id);await f.rems.get(b.questions[0].remId).setText(['Changed']);await assert.rejects(()=>loadBank(f.p,id),/text changed/);});
test('attempt saves snapshots of every result; repeated save is idempotent',async()=>{const f=fake();const id=await importBank(f.p,bank);const b=await loadBank(f.p,id);const s=newSession(b,id,'kb');s.responses.q1={selected:['x'],confidence:'confident'};s.submittedAt=new Date().toISOString();const receipt=await saveAttempt(f.p,s);const count=f.rems.size;assert.equal(await saveAttempt(f.p,s),receipt);assert.equal(f.rems.size,count);const notes=[...f.rems.values()].map(r=>r.text.join(''));const raw=notes.find(t=>t.startsWith('Record JSON v1: '));const record=JSON.parse(raw.slice('Record JSON v1: '.length));assert.equal(record.confidence,'confident');assert.equal(record.correct,false);assert.equal(record.question.prompt,question.prompt);assert.deepEqual(record.selectedAnswers,['X']);assert.ok(notes.includes('TestLab attempt complete v1'));});
test('interrupted save can resume without duplicate response records',async()=>{const f=fake();const id=await importBank(f.p,bank);const s=newSession(await loadBank(f.p,id),id,'kb');s.submittedAt=new Date().toISOString();f.failIn(17);await assert.rejects(()=>saveAttempt(f.p,s));f.clearFailure();await saveAttempt(f.p,s);assert.equal([...f.rems.values()].filter(r=>r.text[0]?.startsWith('Record JSON v1: ')).length,1);});
test('card policy refuses an unsaved attempt',async()=>{const f=fake();const s=make();await assert.rejects(()=>applyReviewPolicy(f.p,s,'missing'),/not completely saved/);assert.equal(f.mutations.length,0);});
test('policy disables confident correct; later mistake re-enables',async()=>{const f=fake();const id=await importBank(f.p,bank);const b=await loadBank(f.p,id);const s=newSession(b,id,'kb');s.responses.q1={selected:['y'],confidence:'confident'};s.submittedAt=new Date().toISOString();const receipt=await saveAttempt(f.p,s);let out=await applyReviewPolicy(f.p,s,receipt);assert.equal(out.issues.length,0);assert.equal(f.rems.get(b.questions[0].remId).enabled,false);const second=newSession(b,id,'kb',s.id);second.responses.q1={selected:['x'],confidence:'confident'};second.submittedAt=new Date().toISOString();out=await applyReviewPolicy(f.p,second,await saveAttempt(f.p,second));assert.equal(out.issues.length,0);assert.equal(f.rems.get(b.questions[0].remId).enabled,true);});
test('policy preserves a manually changed question and records an issue',async()=>{const f=fake();const id=await importBank(f.p,bank);const b=await loadBank(f.p,id);const s=newSession(b,id,'kb');s.responses.q1={selected:['y'],confidence:'confident'};s.submittedAt=new Date().toISOString();const receipt=await saveAttempt(f.p,s);const card=f.rems.get(b.questions[0].remId);await card.setText(['Edited']);const out=await applyReviewPolicy(f.p,s,receipt);assert.equal(out.issues.length,1);assert.equal(card.enabled,true);});
test('cross-knowledge-base saves are refused',async()=>{const f=fake();const s=make();s.kbId='different';s.submittedAt=new Date().toISOString();await assert.rejects(()=>saveAttempt(f.p,s),/Knowledge base changed/);assert.equal(f.rems.size,0);});
test('answered questions need confidence at the persistence boundary',async()=>{const f=fake();const s=make();s.responses.q1={selected:['y'],confidence:null};s.submittedAt=new Date().toISOString();await assert.rejects(()=>saveAttempt(f.p,s),/confidence rating/);assert.equal(f.rems.size,0);});
test('changed native answer blocks load and card policy',async()=>{const f=fake();const id=await importBank(f.p,bank);const b=await loadBank(f.p,id);const s=newSession(b,id,'kb');s.submittedAt=new Date().toISOString();const receipt=await saveAttempt(f.p,s);await f.rems.get(b.questions[0].remId).setBackText(['Manual answer']);await assert.rejects(()=>loadBank(f.p,id),/native answer changed/);assert.equal((await applyReviewPolicy(f.p,s,receipt)).issues.length,1);});
test('incomplete imports cannot become a test',async()=>{const f=fake();const id=await importBank(f.p,bank);const marker=[...f.rems.values()].find(r=>r.text[0]==='TestLab import complete v1');f.rems.delete(marker._id);f.rems.get(id).children=f.rems.get(id).children.filter(x=>x!==marker._id);await assert.rejects(()=>loadBank(f.p,id),/bank is incomplete/);});
test('rejects reserved question IDs before creating response maps',()=>{for(const id of ['__proto__','constructor','prototype'])assert.throws(()=>parseBank(JSON.stringify({...bank,questions:[{...question,id}]})),/reserved/);});
test('rejects null bank cleanly',()=>assert.throws(()=>parseBank('null'),/Use testlab/));

function activationHarness() {
 const vm=require('node:vm'),fs=require('node:fs'),esbuild=require('esbuild'),path=require('node:path');
 let activate; const widgets=new Map(),commands=new Map(),opened=[];
 const sdk={WidgetLocation:{Pane:'Pane',Popup:'Popup',RightSidebar:'RightSidebar'},declareIndexPlugin:onActivate=>{activate=onActivate;}};
 const code=esbuild.transformSync(fs.readFileSync(path.join(__dirname,'../src/widgets/index.tsx'),'utf8'),{loader:'tsx',format:'cjs',target:'node18'}).code;
 vm.runInNewContext(code,{require:name=>{assert.equal(name,'@remnote/plugin-sdk');return sdk;},exports:{},console});
 const plugin={rootURL:'http://localhost:8088/',app:{registerWidget:async(name,location,options)=>widgets.set(location,{name,options}),registerCommand:async c=>commands.set(c.id,c),registerSidebarButton:async()=>{}},window:{getOpenPaneRemId:async()=> 'source-doc',openWidgetInPane:async()=>{throw Error('Pane routing is unsafe from the document list');}},widget:{openPopup:async(name,context,clickOutside)=>{if(widgets.get('Popup')?.name!==name)throw Error('Test modal is not registered');opened.push({name,context,clickOutside});}}};
 return {activate,plugin,widgets,commands,opened};
}
test('take-test command opens a registered modal without touching pane routing',async()=>{
 const h=activationHarness();await h.activate(h.plugin);await h.commands.get('take-test').action();assert.equal(h.opened.length,1);assert.equal(h.opened[0].name,'test_lab');assert.equal(h.opened[0].context.documentId,'source-doc');
});
test('launch from Documents and Folders works without a source document',async()=>{
 const h=activationHarness();h.plugin.window.getOpenPaneRemId=async()=>undefined;await h.activate(h.plugin);await h.commands.get('take-test').action();assert.equal(h.opened.length,1);assert.equal(h.opened[0].context.documentId,undefined);assert.equal(h.opened[0].clickOutside,false);
});
test('an unavailable source pane cannot prevent opening the import screen',async()=>{
 const h=activationHarness();h.plugin.window.getOpenPaneRemId=async()=>{throw Error('No readable document pane');};await h.activate(h.plugin);await h.commands.get('take-test').action();assert.equal(h.opened.length,1);assert.equal(h.opened[0].context.documentId,undefined);
});
test('activation exposes a visible right-sidebar tab with a launcher',async()=>{
 const h=activationHarness();await h.activate(h.plugin);const tab=h.widgets.get('RightSidebar');assert.ok(tab,'No right-sidebar tab was registered');assert.ok(tab.options.widgetTabTitle);assert.ok(tab.options.widgetTabIcon);
});
