const {test}=require('node:test');const assert=require('node:assert/strict');
const {NativeTracker,NATIVE_MARKER}=require('../src/native/tracker.ts');
function fixture(marked=true){
 let n=0;const rems=new Map(),cards=new Map(),storage=new Map(),calls=[];let failNotes=false;
 function add(id,text,parent=null,extra={}){
  const r={_id:id,text:[text],backText:[],parent,children:[],enabled:true,...extra,
   async getChildrenRem(){return this.children.map(id=>rems.get(id));},async getDescendants(){let out=[];for(const c of await this.getChildrenRem()){out.push(c,...await c.getDescendants());}return out;},async getParentRem(){return rems.get(this.parent);},
   async getCards(){return [...cards.values()].filter(c=>c.remId===id);},async getEnablePractice(){return this.enabled;},async setEnablePractice(v){calls.push(['enable',id,v]);this.enabled=v;},
   async setText(t){if(failNotes)throw Error('Notes offline');this.text=t;},async setParent(p){this.parent=typeof p==='string'?p:p._id;rems.get(this.parent).children.push(id);},async setIsDocument(){},async isDocument(){return id==='doc';},async hasPowerup(code){return this.mc&&code==='mc';}
  };rems.set(id,r);if(parent)rems.get(parent).children.push(id);return r;
 }
 add('doc','Native MC Test');if(marked)add('marker',NATIVE_MARKER,'doc');
 add('q1','Which number is even?','doc',{mc:true});add('o1','4','q1');add('o2','3','q1');
 add('q2','What is 5 + 7?','doc',{mc:true});add('o3','12','q2');add('o4','11','q2');
 cards.set('c1',{_id:'c1',remId:'q1',type:'forward',repetitionHistory:[]});cards.set('c2',{_id:'c2',remId:'q2',type:'forward',repetitionHistory:[]});
 const p={kb:{getCurrentKnowledgeBaseData:async()=>({_id:'kb',name:'Test KB'})},storage:{getLocal:async k=>structuredClone(storage.get(k)),setLocal:async(k,v)=>storage.set(k,structuredClone(v)),getSession:async k=>storage.get(k),setSession:async(k,v)=>storage.set(k,v)},richText:{toString:async t=>t.join('')},
  rem:{findOne:async id=>rems.get(id),findByName:async(t,parent)=>[...rems.values()].find(r=>r.parent===parent&&r.text.join('')===t.join('')),createRem:async()=>{if(failNotes)throw Error('Notes offline');return add('new'+(++n),'');}},
  card:{findOne:async id=>cards.get(id)},queue:{getCurrentCard:async()=>undefined,inLookbackMode:async()=>false,getNumRemainingCards:async()=>1},window:{getURL:async()=>'/flashcards/doc/ordered'},app:{toast:async()=>{}}
 };
 return {p,rems,cards,storage,calls,setFailNotes:v=>failNotes=v,notes:()=>[...rems.values()].map(r=>r.text.join('')).join('\n')};
}
test('normal native queue saves a correct review then disables the rated card, not the next card',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:1},1200);
 assert.match(f.notes(),/testlab-native-review-v1/);assert.equal(f.rems.get('q1').enabled,false);assert.equal(f.rems.get('q2').enabled,true);assert.match(f.notes(),/Which number is even/);
});
test('wrong answers stay enabled and every response remains agent-readable',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:0},1200);await t.handle('load',{cardId:'c2'},1300);await t.handle('complete',{cardId:'c2',score:1},1400);await t.handle('exit',{},1500);
 assert.equal(f.rems.get('q1').enabled,true);assert.equal(f.rems.get('q2').enabled,false);assert.match(f.notes(),/"firstPassCorrect":1/);assert.match(f.notes(),/"reviewedDistinct":2/);assert.match(f.notes(),/"coverage":"complete"/);
});
test('ordinary unmarked documents are never logged or disabled',async()=>{
 const f=fixture(false),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:1},1200);assert.equal(f.rems.get('q1').enabled,true);assert.doesNotMatch(f.notes(),/testlab-native-review-v1/);
});
test('duplicate completion signals do not create two review records',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:1},1200);await t.handle('complete',{cardId:'c1',score:1},1201);assert.equal((f.notes().match(/testlab-native-review-v1/g)||[]).length,1);
});
test('a missing event score uses only a fresh native repetition, not old history',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);f.cards.get('c1').repetitionHistory=[{date:500,score:1}];await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1'},1200);assert.equal(f.rems.get('q1').enabled,true);assert.match(f.notes(),/"outcome":"unknown"/);
});
test('fresh history can supply a missing native review score',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);f.cards.get('c1').repetitionHistory=[{date:1150,score:1}];await t.handle('complete',{cardId:'c1'},1200);assert.equal(f.rems.get('q1').enabled,false);assert.match(f.notes(),/"scoreSource":"native-history"/);
});
test('partial attempts preserve unreviewed question identities and do not claim full scores',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:0},1200);await t.handle('exit',{},1300);assert.match(f.notes(),/"coverage":"partial"/);assert.match(f.notes(),/"unreviewedCardIds":\["c2"\]/);
});
test('failed ordinary-note writes prevent disabling and remain recoverable',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);f.setFailNotes(true);await assert.rejects(()=>t.handle('complete',{cardId:'c1',score:1},1200),/offline/);assert.equal(f.rems.get('q1').enabled,true);f.setFailNotes(false);await t.handle('complete',{cardId:'c1',score:1},1200);assert.equal(f.rems.get('q1').enabled,false);
});
test('wrong-then-correct keeps first-pass error while preserving both reviews',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:0},1200);await t.handle('load',{cardId:'c1'},2000);await t.handle('complete',{cardId:'c1',score:1},2100);await t.handle('exit',{},2200);assert.match(f.notes(),/"firstPassCorrect":0/);assert.match(f.notes(),/"totalReviews":2/);assert.equal(f.rems.get('q1').enabled,false);
});
test('explicit confidence is separate from native rating and unknown clicks stay unknown',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('confidence',{cardId:'c1',confidence:'guessed'},1150);await t.handle('complete',{cardId:'c1',score:1},1200);assert.match(f.notes(),/"confidence":"guessed"/);assert.match(f.notes(),/"selectedOptionIds":null/);assert.equal(f.rems.get('q1').enabled,false);
});

test('Hard and administrative scores never disable a native card',async()=>{
 for(const score of [0.5,0.01,2,3,4,5]){const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score},1200);assert.equal(f.rems.get('q1').enabled,true);}
});
test('a lookback completion is not counted as a new test response',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);f.p.queue.inLookbackMode=async()=>true;await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:1},1200);assert.equal(f.rems.get('q1').enabled,true);assert.doesNotMatch(f.notes(),/testlab-native-review-v1/);
});
test('duplicate load notifications preserve the explicit confidence',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('confidence',{cardId:'c1',confidence:'unsure'},1150);await t.handle('load',{cardId:'c1'},1170);await t.handle('complete',{cardId:'c1',score:1},1200);assert.match(f.notes(),/"confidence":"unsure"/);
});
test('manual edits to answer choices prevent changing the card practice state',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);f.rems.get('o1').text=['Changed answer'];await t.handle('complete',{cardId:'c1',score:1},1200);assert.equal(f.rems.get('q1').enabled,true);
});
test('tracker restart preserves first pass and pending saved responses',async()=>{
 const f=fixture();let t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:0},1200);t=new NativeTracker(f.p);await t.handle('load',{cardId:'c2'},1300);await t.handle('complete',{cardId:'c2',score:1},1400);await t.handle('exit',{},1500);assert.match(f.notes(),/"firstPassCorrect":1/);assert.match(f.notes(),/"reviewedDistinct":2/);
});
test('durable inbox recovers offline completions after a host restart',async()=>{
 const {NativeHost}=require('../src/native/host.ts');const f=fixture();let h=new NativeHost(f.p);await h.start();await h.capture('enter',{subQueueId:'doc'},1000);await h.drain();await h.capture('load',{cardId:'c1'},1100);await h.drain();f.setFailNotes(true);await h.capture('complete',{cardId:'c1',score:1},1200);await assert.rejects(()=>h.drain(),/offline/);assert.equal(f.rems.get('q1').enabled,true);assert.equal(f.storage.get('testlab-native-inbox-v1:kb').length,1);await h.stop();f.setFailNotes(false);h=new NativeHost(f.p);await h.start();assert.equal(f.rems.get('q1').enabled,false);assert.equal(f.storage.get('testlab-native-inbox-v1:kb').length,0);assert.equal((f.notes().match(/testlab-native-review-v1/g)||[]).length,1);await h.stop();
});

test('native next-load-before-complete order does not corrupt confidence or the rated card',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('confidence',{cardId:'c1',confidence:'unsure'},1150);await t.handle('load',{},1190);await t.handle('load',{cardId:'c2'},1200);await t.handle('complete',{cardId:'c1',score:1},1210);assert.equal(f.rems.get('q1').enabled,false);assert.equal(f.rems.get('q2').enabled,true);assert.match(f.notes(),/"confidence":"unsure"/);
});
test('late bridge reads still accept a fresh repetition dated after presentation',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);f.cards.get('c1').repetitionHistory=[{date:1150,score:1}];await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1'},1200);assert.equal(f.rems.get('q1').enabled,false);
});
test('late QueueEnter after first load does not reset the first presentation',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('load',{cardId:'c1'},1000);await t.handle('confidence',{cardId:'c1',confidence:'confident'},1050);await t.handle('enter',{subQueueId:'doc'},1100);await t.handle('complete',{cardId:'c1',score:1},1200);assert.equal(f.rems.get('q1').enabled,false);assert.match(f.notes(),/"confidence":"confident"/);
});
test('last native result can arrive just after queue exit without being lost',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('exit',{},1200);await t.handle('complete',{cardId:'c1',score:1},1250);assert.equal(f.rems.get('q1').enabled,false);assert.match(f.notes(),/"reviewedDistinct":1/);
});
test('a host never consumes an old knowledge base inbox in another knowledge base',async()=>{
 const {NativeHost}=require('../src/native/host.ts');const f=fixture(),h=new NativeHost(f.p);await h.start();f.p.kb.getCurrentKnowledgeBaseData=async()=>({_id:'other'});await assert.rejects(()=>h.capture('complete',{cardId:'c1',score:1},1200),/Knowledge base changed/);assert.equal(f.rems.get('q1').enabled,true);await h.stop();
});
test('disabled cards are excluded from expected coverage but preserved in the source snapshot',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);f.rems.get('q2').enabled=false;await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:0},1200);await t.handle('exit',{},1300);assert.match(f.notes(),/"excludedDisabledCardIds":\["c2"\]/);assert.match(f.notes(),/testlab-native-snapshot-v1/);assert.match(f.notes(),/What is 5 \+ 7/);assert.equal(f.rems.get('q2').enabled,false);
});


test('live rich-text validation mismatch does not block formatted native questions', async()=>{
 const f=fixture(),t=new NativeTracker(f.p);
 f.rems.get('q1').text=[{i:'m',text:'Which number is even?',b:true,liveField:true}];
 f.rems.get('o1').text=[{i:'m',text:'4',b:true}];
 f.p.richText.toString=async text=>{if(text.some(x=>typeof x!=='string'))throw Error('richText.toString richText parameter: Invalid input');return text.join('');};
 await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:1},1200);
 assert.equal(f.rems.get('q1').enabled,false);assert.match(f.notes(),/Which number is even/);assert.doesNotMatch(f.storage.get('testlab-native-dashboard').reviews[0].question.prompt,/\[object Object\]/);
});
test('sidebar state follows first-pass score, repeat log, confidence and saved partial exit',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);
 await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);
 await t.handle('confidence',{cardId:'c1',confidence:'unsure'},1150);
 assert.equal(f.storage.get('testlab-native-status').confidence,'unsure');
 await t.handle('complete',{cardId:'c1',score:0},1200);
 await t.handle('load',{cardId:'c1'},1300);await t.handle('complete',{cardId:'c1',score:1},1400);await t.handle('exit',{},1500);
 const view=f.storage.get('testlab-native-dashboard');
 assert.equal(view.summary.firstPassCorrect,0);assert.equal(view.summary.firstPassWrong,1);
 assert.equal(view.reviews.length,2);assert.equal(view.reviews[0].confidence,'unsure');assert.equal(view.reviews[1].confidence,null);
 assert.equal(view.reviews[0].saved,true);assert.equal(view.reviews[1].saved,true);
 assert.equal(view.summary.status,'paused');assert.equal(view.summary.coverage,'partial');assert.deepEqual(view.summary.unreviewedCardIds,['c2']);
 const again=new NativeTracker(f.p);await again.handle('restore',{},1600);assert.equal(f.storage.get('testlab-native-dashboard').reviews.length,2);
});

test('capture preserves native event order while KB safety checks resolve at different speeds',async()=>{
 const {NativeHost}=require('../src/native/host.ts');const f=fixture(),h=new NativeHost(f.p);await h.start();
 let release,calls=0;const gate=new Promise(resolve=>{release=resolve;});
 f.p.kb.getCurrentKnowledgeBaseData=async()=>{calls++;if(calls===1)await gate;return {_id:'kb'};};
 const entering=h.capture('enter',{subQueueId:'doc'},1000);const loading=h.capture('load',{cardId:'c1'},1100);
 await Promise.resolve();await Promise.resolve();assert.equal(calls,1);release();await Promise.all([entering,loading]);await h.drain();
 assert.equal(f.storage.get('testlab-native-status').cardId,'c1');await h.stop();
});
test('retry recovers an initial attempt-note failure without losing the first presentation',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);f.setFailNotes(true);await assert.rejects(()=>t.handle('enter',{subQueueId:'doc'},1000),/offline/);
 f.setFailNotes(false);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);
 assert.ok(f.storage.get('testlab-native-dashboard').noteId);assert.match(f.notes(),/testlab-native-attempt-v1/);
});
test('a previous card completion leaves the next cards confidence controls intact',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);
 await t.handle('load',{cardId:'c2'},1200);await t.handle('confidence',{cardId:'c2',confidence:'confident'},1210);
 await t.handle('complete',{cardId:'c1',score:0},1220);assert.equal(f.storage.get('testlab-native-status').cardId,'c2');assert.equal(f.storage.get('testlab-native-status').confidence,'confident');
});


test('zero recognized native cards never claims completed test coverage',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);f.cards.clear();await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('exit',{},1100);
 assert.equal(f.storage.get('testlab-native-dashboard').summary.coverage,'unavailable');assert.equal(f.storage.get('testlab-native-dashboard').summary.reviewedDistinct,0);
});
test('an entirely disabled test records excluded coverage rather than a completed attempt',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);f.rems.get('q1').enabled=false;f.rems.get('q2').enabled=false;
 await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('exit',{},1100);const summary=f.storage.get('testlab-native-dashboard').summary;
 assert.equal(summary.coverage,'excluded');assert.deepEqual(summary.excludedDisabledCardIds,['c1','c2']);assert.equal(summary.reviewedDistinct,0);
});

// Shared SDK fixture for the interaction/host integration checks; no real RemNote writes.
module.exports = { fixture };


test('reloading the host mid-native-question restores controls and its acknowledged confidence',async()=>{
 const {NativeHost}=require('../src/native/host.ts');const f=fixture();let h=new NativeHost(f.p);await h.start();
 await h.capture('enter',{subQueueId:'doc'},1000);await h.drain();await h.capture('load',{cardId:'c1'},1100);await h.drain();await h.capture('confidence',{cardId:'c1',confidence:'unsure'},1150);await h.drain();
 const id=f.storage.get('testlab-native-status').presentationId;await h.stop();f.p.queue.getCurrentCard=async()=>f.cards.get('c1');h=new NativeHost(f.p);await h.start();
 assert.equal(f.storage.get('testlab-native-status').presentationId,id);assert.equal(f.storage.get('testlab-native-status').confidence,'unsure');
 await h.capture('complete',{cardId:'c1',score:0},1200);await h.drain();assert.match(f.notes(),/"confidence":"unsure"/);assert.equal((f.notes().match(/testlab-native-review-v1/g)||[]).length,1);await h.stop();
});
test('late confidence from a previous presentation cannot overwrite a repeat choice',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);const stale=f.storage.get('testlab-native-status').presentationId;
 await t.handle('complete',{cardId:'c1',score:0},1200);await t.handle('load',{cardId:'c1'},1300);
 await t.handle('confidence',{cardId:'c1',presentationId:stale,confidence:'confident'},1310);
 assert.equal(f.storage.get('testlab-native-status').confidence,null);await t.handle('complete',{cardId:'c1',score:1},1400);
 assert.equal(f.storage.get('testlab-native-dashboard').reviews[1].confidence,null);
});
