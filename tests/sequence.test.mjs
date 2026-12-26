// In-memory fixture. There is no WebView2 host, real chat or network.
import {test} from 'node:test';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {JSDOM}=createRequire(new URL('../tests/package.json',import.meta.url))('jsdom');
const ui=new URL('../out/Desktop-'+readFileSync(new URL('../VERSION',import.meta.url),'utf8').trim()+'/app/ui/',import.meta.url);
const dom=new JSDOM(readFileSync(new URL('panel.html',ui),'utf8'),{
 url:'https://desktop.cartaofacil.invalid/panel.html',pretendToBeVisual:true
});
const {window}=dom;
Object.assign(globalThis,{window,document:window.document,Event:window.Event,MutationObserver:window.MutationObserver,localStorage:window.localStorage});
const $=s=>document.querySelector(s);
const dlg=window.HTMLDialogElement.prototype;
dlg.showModal=function(){this.open=true};dlg.close=function(){this.open=false};
async function until(fn){
 for(let i=0;i<450;i++){if(fn())return;await new Promise(r=>setTimeout(r,10))}
 assert.fail(String(fn)+' '+$('#dialog').textContent.slice(-180));
}
let listener,mode='success';
const attempts=[],opened=[];
window.chrome={webview:{
 addEventListener(_,fn){listener=fn},
 postMessage(job){
  const {id,action,op,args}=job;
  const reply=data=>queueMicrotask(()=>listener({data:{id,...data}}));
  if(action==='init')return reply({status:'ready',preview:false});
  if(action==='view'||action==='cancel')return;
  if(action==='ping')return reply({result:{done:true}});
  if(action==='pickFiles')return reply({result:{files:[{key:'demo',name:'sample.pdf'}]}});
  if(action==='count')return reply({result:{count:3}});
  if(action==='scan')return reply({result:{rows:['지우','Rosa','검토'].map((name,i)=>({name,review:i===2,strip:'iVBORw0KGgoAAA'}))}});
  if(op==='directoryTask'&&args[0].mode==='scan')return reply({result:{
   selfName:'본인',people:[{name:'Ana',index:1},{name:'하늘',index:2}],total:3,other:0,skip:0
  }});
  if(op==='directoryTask'||action==='prepare'){
   const p=args?.[0]??job;
   opened.push(p.name);
   if(mode==='wrong')return reply({result:{error:'unverified'}});
   if(mode==='stop')$('#stopBatch').click();
   return reply({result:op?{opened:true,token:p.token}:{ready:true}});
  }
  if(op==='sendOne'||action==='send'){
   const entry=args?.[0]??job;
   attempts.push([entry.name,entry.text]);
   if(mode==='inFlight')$('#stopBatch').click();
   return reply({result:{submitted:mode!=='unknown'}});
  }
  throw Error('Unexpected operation');
 }
}};
function draft(){
 $('#batch').click();
 $('#msgKO').value='안녕하세요 {nome}님';
 if($('#msgPT'))$('#msgPT').value='Oi, {nome}';
 $('#msgKO').dispatchEvent(new Event('input'));
 $('#applyCommon').click();
}
async function run(){
 $('#reviewBatch').click();
 assert.ok($('#runBatch').disabled);
 $('#approveBatch').click();const start=$('#runBatch');
 start.click();start.click();
 await until(()=>$('#finishBatch'));
 $('#finishBatch').click();
}
test('Mixed-language review, cancellation, target mismatch, ambiguous result and one request per recipient',async t=>{
 t.after(()=>dom.window.close());
 await import(new URL('panel.js',ui));
 await until(()=>$('#load').textContent);
 $('#load').click();await until(()=>$('#list input'));
 $('#all').click();draft();
 $('#reviewBatch').click();
 assert.deepEqual(Array.from(document.querySelectorAll('#reviewRows p'),p=>p.textContent),['안녕하세요 본인님','Oi, Ana','안녕하세요 하늘님']);
 assert.equal(attempts.length,0);
 assert.equal(opened.length,0);
 $('#close').click();
 $('#batch').click();
 $('#pick-both').click();await until(()=>$('#files-both button'));
 $('#applyCommon').click();$('#reviewBatch').click();
 assert.match($('#reviewRows').textContent,/sample\.pdf/);
 assert.equal($('#runBatch'),null);
 assert.equal(attempts.length,0);
 $('#editBatch').click();$('#files-both button').click();$('#applyCommon').click();
 mode='stop';await run();assert.equal(attempts.length,0);
 mode='wrong';await run();assert.equal(attempts.length,0);
 mode='inFlight';await run();
 assert.deepEqual(attempts,[['본인','안녕하세요 본인님']]);
 mode='success';await run();
 assert.deepEqual(attempts,[['본인','안녕하세요 본인님'],['Ana','Oi, Ana'],['하늘','안녕하세요 하늘님']]);
 assert.ok($('#start').disabled);
 $('#ka').click();await until(()=>!$('#kaNative').hidden);
 $('#load').click();await until(()=>$('#kaCount').value==='3');
 $('#kaScan').click();await until(()=>!$('#kaApply').disabled);$('#kaApply').click();await until(()=>!$('#dialog').open);
 $('#list .entry:nth-child(2) [data-edit]').click();assert.equal($('#language'),null);$('#savePerson').click();
 $('#all').click();$('#reviewBatch').click();
 assert.equal($('#runBatch'),null);
 $('#close').click();$('#list .entry:nth-child(3) input').click();
 draft();mode='unknown';await run();
 assert.deepEqual(attempts.at(-1),['지우','안녕하세요 지우님']);
 $('#reviewBatch').click();assert.equal($('#runBatch'),null);
 $('#close').click();$('#list .entry:first-child input').click();
 mode='success';await run();
 assert.deepEqual(attempts.slice(3),[['지우','안녕하세요 지우님'],['Rosa','안녕하세요 Rosa님']]);
});
