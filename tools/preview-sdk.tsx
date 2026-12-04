// UI-only harness. This is never included in the actual plugin build.
import React from 'react';
import ReactDOM from 'react-dom';
import {QUESTION_MARKER} from '../src/model';
type Data={id:string;text:string[];backText:string[];parent:string|null;children:string[];enabled:boolean;};
const data:Record<string,Data>=JSON.parse(localStorage.getItem('testlab-preview-rems') || '{}');
const save=()=>localStorage.setItem('testlab-preview-rems',JSON.stringify(data));
function wrap(id:string):any {
  if(!data[id])return undefined;const d=data[id];
  return {_id:id,get text(){return d.text;},get backText(){return d.backText;},get parent(){return d.parent;},
    setText:async(t:string[])=>{d.text=t;save();},setBackText:async(t:string[])=>{d.backText=t;save();},
    setParent:async(p:any)=>{d.parent=typeof p==='string'?p:p._id;data[d.parent!].children.push(id);save();},
    setIsDocument:async()=>{},setPracticeDirection:async()=>{},setEnablePractice:async(v:boolean)=>{d.enabled=v;save();},getEnablePractice:async()=>d.enabled,
    getChildrenRem:async()=>d.children.map(wrap),openRemAsPage:async()=>{alert('Preview only: this opens a document in live RemNote.');}};
}
function create(id=crypto.randomUUID()):any {data[id]={id,text:[],backText:[],parent:null,children:[],enabled:true};save();return wrap(id);}
const demo={schema:'testlab-bank-v1',title:'A quick systems check',course:'DEMO · NOT COURSE MATERIAL',questions:[
 {id:'demo-1',prompt:'Which number is even?',options:[{id:'a',text:'3'},{id:'b',text:'4'},{id:'c',text:'7'},{id:'d',text:'9'}],correctOptionIds:['b'],topics:['Demo arithmetic'],explanation:'4 is divisible by 2.'},
 {id:'demo-2',prompt:'Select all prime numbers.',options:[{id:'a',text:'2'},{id:'b',text:'3'},{id:'c',text:'4'},{id:'d',text:'6'}],correctOptionIds:['a','b'],topics:['Demo arithmetic'],explanation:'2 and 3 are prime; 4 and 6 are composite.'},
 {id:'demo-3',prompt:'What is 5 + 7?',options:[{id:'a',text:'10'},{id:'b',text:'11'},{id:'c',text:'12'},{id:'d',text:'13'}],correctOptionIds:['c'],topics:['Demo arithmetic'],explanation:'5 + 7 = 12.'}
]};
if(!data.demo){
 const doc=create('demo');data.demo.text=[demo.title];
 const meta=create('bank-meta');data['bank-meta'].text=['TestLab bank v1: '+JSON.stringify({schema:demo.schema,course:demo.course})];data['bank-meta'].parent='demo';data.demo.children.push('bank-meta');
 for(const q of demo.questions){const r=create(q.id);data[q.id].text=[q.prompt];data[q.id].backText=[q.options.filter(o=>q.correctOptionIds.includes(o.id)).map(o=>o.text).join('; ')+'\n\n'+q.explanation];data[q.id].parent='demo';data.demo.children.push(q.id);const m=create(q.id+'-meta');data[m._id].text=[QUESTION_MARKER+JSON.stringify(q)];data[m._id].parent=q.id;data[q.id].children.push(m._id);}save();
}
const plugin={
 kb:{getCurrentKnowledgeBaseData:async()=>({_id:'preview-kb',name:'Preview'})},
 widget:{getWidgetContext:async()=>({contextData:{documentId:'demo'}}),closePopup:async()=>{}},
 storage:{getLocal:async(key:string)=>JSON.parse(localStorage.getItem(key)||'null'),setLocal:async(key:string,value:any)=>{localStorage.setItem(key,JSON.stringify(value));}},
 richText:{toString:async(t:string[])=>t.join('')},
 rem:{createRem:async()=>create(),findOne:async(id:string)=>wrap(id),findByName:async(t:string[],parent:string|null)=>{const d=Object.values(data).find(d=>d.parent===parent&&d.text.join('')===t.join(''));return d?wrap(d.id):undefined;}}
};
export const WidgetLocation={Popup:'popup'};
export function usePlugin(){return plugin;}
export function renderWidget(Component:React.ComponentType){ReactDOM.render(<Component/>,document.getElementById('root'));}
