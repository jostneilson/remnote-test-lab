const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),esbuild=require('esbuild');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
function render(filename,state){
 let Widget;const plugin={};const cache=new Map();
 const sdk={usePlugin:()=>plugin,useSessionStorageState:(key,initial)=>[state[key]===undefined?initial:state[key]],renderWidget:c=>{Widget=c;}};
 function load(file){
  if(cache.has(file))return cache.get(file);const m={exports:{}};cache.set(file,m.exports);
  const code=esbuild.transformSync(fs.readFileSync(file,'utf8'),{loader:'tsx',format:'cjs',target:'node18'}).code;
  const req=name=>name==='@remnote/plugin-sdk'?sdk:name.startsWith('.')?load(path.resolve(path.dirname(file),name)+(fs.existsSync(path.resolve(path.dirname(file),name)+'.ts')?'.ts':'.tsx')):require(name);
  vm.runInNewContext(code,{require:req,module:m,exports:m.exports,console,Set,Date,React});cache.set(file,m.exports);return m.exports;
 }
 load(path.resolve(__dirname,'../src/widgets/',filename));return renderToStaticMarkup(React.createElement(Widget));
}
const review={id:'a:1',cardId:'c1',question:{prompt:'Which number is even?'},at:1000,score:0,outcome:'wrong',confidence:'unsure',saved:true};
const summary={id:'a',title:'Synthetic test',firstPassCorrect:0,firstPassWrong:1,firstPassPartial:0,unknown:0,reviewedDistinct:1,expectedCardIds:['c1','c2'],unreviewedCardIds:['c2'],excludedDisabledCardIds:[],status:'in-progress',totalReviews:1};
test('sidebar renders score, first versus repeat, saved answers and unknown confidence honestly',()=>{
 const html=render('native_sidebar.tsx',{'testlab-native-dashboard':{summary,noteId:'note',reviews:[review,{...review,id:'a:2',confidence:null,outcome:'correct',score:1}]}});
 for(const text of ['Synthetic test','0 correct','1 of 2','Forgot','Good','First pass','Repeat','Confidence: unsure','Confidence: unknown','Open saved attempt'])assert.ok(html.includes(text),text);
 assert.match(html,/SDK does not expose the selected option/);assert.doesNotMatch(html,/Start test|Submit test|Import/);
});
test('confidence buttons render before any answers with visible button styling and unknown default',()=>{
 const html=render('native_sidebar.tsx',{'testlab-native-dashboard':{summary:{...summary,reviewedDistinct:0},reviews:[]},'testlab-native-status':{attemptId:'a',cardId:'c1',presentationId:'a:1',confidence:null}});
 assert.match(html,/Before answering/);for(const label of ['Confident','Unsure','Guessed'])assert.ok(html.includes('>'+label+'</button>'));
 assert.match(html,/min-height:38px/);assert.match(html,/aria-pressed="false"/);assert.match(html,/recorded as unknown/);
});
test('save failure is visible with a retry action rather than a false saved claim',()=>{
 const html=render('native_sidebar.tsx',{'testlab-native-dashboard':{summary,reviews:[{...review,saved:false}]},'testlab-native-error':'Notes offline'});
 assert.match(html,/Saving paused/);assert.match(html,/Retry saving/);assert.match(html,/Pending/);assert.doesNotMatch(html,/Saved automatically/);
});
