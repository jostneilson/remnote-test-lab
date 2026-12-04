const {test}=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./native.test.cjs');const {NativeTracker}=require('../src/native/tracker.ts');
const view=f=>f.storage.get('testlab-native-dashboard');
test('leaving a partial test and returning resumes its attempt, score and first-pass mistake',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);const id=view(f).summary.id;
 await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:0},1200);await t.handle('exit',{},1300);await t.handle('enter',{subQueueId:'doc'},2000);
 assert.equal(view(f).summary.id,id);assert.equal(view(f).summary.attemptNumber,1);assert.equal(view(f).summary.resumeCount,1);assert.equal(view(f).summary.firstPassWrong,1);
 await t.handle('load',{cardId:'c1'},2100);await t.handle('complete',{cardId:'c1',score:1},2200);assert.equal(view(f).summary.firstPassCorrect,0);assert.equal(view(f).reviews.length,2);
});
test('explicit new attempt has a new identity and incremented number, preserving previous notes',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);const id=view(f).summary.id;
 await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:0},1200);
 await t.handle('new-attempt',{documentId:'doc'},2000);assert.notEqual(view(f).summary.id,id);assert.equal(view(f).summary.attemptNumber,2);assert.equal(view(f).summary.previousAttemptId,id);assert.equal(view(f).reviews.length,0);assert.match(f.notes(),/"firstPassWrong":1/);
});
test('resuming after another document and a tracker restart preserves the original attempt',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);const id=view(f).summary.id;await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:0},1200);
 await t.handle('enter',{subQueueId:'not-a-test'},1300);const again=new NativeTracker(f.p);await again.handle('enter',{subQueueId:'doc'},2000);assert.equal(view(f).summary.id,id);assert.equal(view(f).summary.firstPassWrong,1);
});
test('a fresh attempt after complete coverage is linked, and session reload does not increment number',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);const id=view(f).summary.id;
 for(const [cardId,time] of [['c1',1100],['c2',1300]]){await t.handle('load',{cardId},time);await t.handle('complete',{cardId,score:0},time+50);}
 await t.handle('exit',{},1500);await t.handle('enter',{subQueueId:'doc'},2000);assert.equal(view(f).summary.attemptNumber,2);assert.equal(view(f).summary.previousAttemptId,id);
 await t.handle('enter',{subQueueId:'doc'},2010);assert.equal(view(f).summary.attemptNumber,2);assert.equal(view(f).summary.resumeCount,0);
});
test('changed source content creates a new linked attempt rather than grading against an old snapshot',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);const id=view(f).summary.id;await t.handle('exit',{},1200);
 f.rems.get('o1').text=['Edited choice'];await t.handle('enter',{subQueueId:'doc'},2000);assert.notEqual(view(f).summary.id,id);assert.equal(view(f).summary.startReason,'source-changed');assert.equal(view(f).summary.attemptNumber,2);
});

test('a replayed new-attempt command does not start another numbered attempt',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);const event={documentId:'doc',requestId:'one-action'};
 await t.handle('new-attempt',event,2000);const id=view(f).summary.id;await t.handle('new-attempt',event,2100);assert.equal(view(f).summary.id,id);assert.equal(view(f).summary.attemptNumber,2);
});
test('full retake enables marked MC rems even when disabled cards are absent from getCards',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);
 for(const id of ['q1','q2']){const r=f.rems.get(id);r.enabled=false;const cards=await r.getCards();r.getCards=async()=>r.enabled?cards:[];}
 await t.handle('new-attempt',{documentId:'doc',fullRetake:true,requestId:'retake'},2000);
 assert.equal(f.rems.get('q1').enabled,true);assert.equal(f.rems.get('q2').enabled,true);assert.equal(view(f).summary.expectedCardIds.length,2);assert.equal(view(f).summary.startReason,'full-retake');
});
test('ordinary saved history recovers numbering and previous identity after local state loss',async()=>{
 const f=fixture();let t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('new-attempt',{documentId:'doc'},2000);const id=view(f).summary.id;
 f.storage.delete('testlab-native-state-v1:kb');t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},3000);assert.equal(view(f).summary.attemptNumber,3);assert.equal(view(f).summary.previousAttemptId,id);
});
test('a resume has two timestamped segments and duplicate entry does not add extra resumes',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:0},1200);await t.handle('exit',{},1300);
 await t.handle('enter',{subQueueId:'doc'},2000);await t.handle('enter',{subQueueId:'doc'},2010);const summary=view(f).summary;assert.equal(summary.resumeCount,1);assert.deepEqual(summary.sessions,[{startedAt:1000,endedAt:1300},{startedAt:2000}]);
});
test('resuming never rewrites an earlier question result or its first-pass record',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:0},1200);
 const first=[...f.rems.values()].find(r=>r.text.join('').includes('testlab-native-review-v1'));const snapshot=first.text.join('');await t.handle('exit',{},1300);await t.handle('enter',{subQueueId:'doc'},2000);await t.handle('load',{cardId:'c1'},2100);await t.handle('complete',{cardId:'c1',score:1},2200);
 assert.equal(first.text.join(''),snapshot);assert.equal(view(f).reviews[0].pass,'first');assert.equal(view(f).reviews[1].pass,'repeat');assert.equal(view(f).reviews[1].questionReviewNumber,2);
});

test('a late completion from the previous document is saved without replacing the current sidebar',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);
 const root=await f.p.rem.createRem();await root.setText(['Another test']);const marker=await f.p.rem.createRem();await marker.setText(['TestLab native test v1']);await marker.setParent(root._id);
 await t.handle('exit',{},1200);await t.handle('enter',{subQueueId:root._id},1210);const current=view(f).summary.id;
 await t.handle('complete',{cardId:'c1',score:0},1220);assert.match(f.notes(),/"firstPassWrong":1/);assert.equal(view(f).summary.id,current);assert.equal(view(f).summary.title,'Another test');
});
test('older attempt state migrates without inventing a historical attempt number or losing results',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);await t.handle('enter',{subQueueId:'doc'},1000);await t.handle('load',{cardId:'c1'},1100);await t.handle('complete',{cardId:'c1',score:0},1200);
 const saved=f.storage.get('testlab-native-state-v1:kb');const a=saved.attempt;const id=a.id;delete a.attemptNumber;delete a.numberingBasis;delete a.sessions;delete a.resumeCount;
 f.storage.set('testlab-native-state-v1:kb',{attempt:a});const again=new NativeTracker(f.p);await again.handle('restore',{},1300);assert.equal(view(f).summary.id,id);assert.equal(view(f).summary.attemptNumber,null);assert.equal(view(f).summary.firstPassWrong,1);
});

test('entering a zero-eligible-card queue never consumes an attempt number',async()=>{
 const f=fixture(),t=new NativeTracker(f.p);f.rems.get('q1').enabled=false;f.rems.get('q2').enabled=false;await t.handle('enter',{subQueueId:'doc'},1000);
 assert.equal(view(f).summary.attemptNumber,null);assert.equal(view(f).summary.numberingBasis,'not-counted');await t.handle('new-attempt',{documentId:'doc',fullRetake:true},2000);assert.equal(view(f).summary.attemptNumber,1);
});
