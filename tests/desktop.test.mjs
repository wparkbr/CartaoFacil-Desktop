import {createRequire} from 'node:module';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {JSDOM}=createRequire(new URL('../tests/package.json',import.meta.url))('jsdom');
const app=new URL('../out/Desktop-'+readFileSync(new URL('../VERSION',import.meta.url),'utf8').trim()+'/app/',import.meta.url);
const text=file=>readFileSync(new URL(file,app),'utf8');
const pause=()=>new Promise(resolve=>setTimeout(resolve,10));
async function until(fn){
 for(let i=0;i<100;i++){if(fn())return;await pause()}
 assert.fail(String(fn));
}

test('Desktop preview, self filter, scan, per-person drafts and native lockout',async()=>{
 const dom=new JSDOM(text('ui/panel.html'),{url:'https://desktop.cartaofacil.invalid/panel.html',pretendToBeVisual:true});
 const {window}=dom;
 const $=s=>window.document.querySelector(s);
 const d=window.HTMLDialogElement.prototype;
 d.showModal=function(){this.open=true};d.close=function(){this.open=false};
 Object.assign(globalThis,{window,document:window.document,localStorage:window.localStorage,MutationObserver:window.MutationObserver,Event:window.Event});
 let receive;
 const requests=[];
 const reply=data=>queueMicrotask(()=>receive({data}));
 window.chrome={webview:{
  addEventListener(_,fn){receive=fn},
  postMessage(job){
   requests.push(job);
   const {id,action}=job;
   if(action==='init')return reply({status:'ready',preview:true});
   if(action==='whatsapp'){
    const [q]=job.args;
    if(q.mode==='scan')return reply({id,result:{selfName:'나',people:[{name:'Ana',index:1},{name:'나 본인 나에게',index:2}],total:3,other:0,skip:0}});
    return reply({id,result:{opened:true,token:q.token}});
   }
   if(action==='count')return reply({id,result:{count:2}});
   if(action==='scan')return reply({id,result:{rows:['서윤','민준'].map(name=>({name,strip:'iVBORw0KGgoAAA',review:false}))}});
   if(action==='prepare')return reply({id,result:{ready:true}});
   if(action==='ping')return reply({id,result:{done:true}});
   if(action==='pickFiles')return reply({id,result:{files:[{key:id,name:id+'.pdf'}]}});
   if(action==='copyFiles')return reply({id,result:{count:job.keys.length}});
  }
 }};
 await import(new URL('ui/panel.js',app));
 const host=await import(new URL('ui/host.js',app));
 await until(()=>$('#load').textContent);
 $('#load').click();await until(()=>$('#list input'));
 $('#onlyMe').click();assert.equal(document.querySelectorAll('#list input').length,1);
 $('#list input').click();$('#start').click();
 await until(()=>$('#feedback')?.textContent.includes('이름 일치'));
 assert.match($('#out').value,/안녕하세요, 나!/);
 assert.ok(document.body.classList.contains('previewOnly'));
 await assert.rejects(host.nativeCall({action:'whatsapp',op:'sendOne'}),/미리보기/);
 await assert.rejects(host.nativeCall({action:'send'}),/미리보기/);
 $('#return').click();$('#onlyMe').click();
 $('#list .entry:nth-child(2) input').click();
 $('#batch').click();
 const fill=(s,v)=>{$(s).value=v;$(s).dispatchEvent(new Event('input'))};
 fill('#msgKO','{nome}님, 반갑습니다!');
 assert.ok($('#applyCommon').disabled);
 fill('#msgPT','Olá, {nome}!');
 assert.equal($('#preview').textContent,'Olá, Ana!');
 fill('#links-both','http://example.org');
 assert.ok($('#applyCommon').disabled);
 fill('#links-both','https://example.org/photo');
 fill('#links-KO','https://example.org/photo');
 assert.ok($('#applyCommon').disabled);
 fill('#links-KO','https://example.org/ko');
 fill('#links-PT','https://example.org/pt');
 for(const scope of ['both','KO','PT']){
  $('#pick-'+scope).click();
  await until(()=>$('#files-'+scope+' span'));
 }
 const ids=requests.filter(r=>r.action==='pickFiles').map(r=>r.id);
 $('#applyCommon').click();
 $('#reviewBatch').click();
 assert.equal($('#runBatch'),null);
 assert.equal($('#reviewRows li:first-child p').textContent,'나님, 반갑습니다!\nhttps://example.org/photo\nhttps://example.org/ko');
 assert.equal($('#reviewRows li:last-child p').textContent,'Olá, Ana!\nhttps://example.org/photo\nhttps://example.org/pt');
 assert.equal($('#reviewRows li:first-child small').textContent,'직접 첨부 · '+ids[0]+'.pdf / '+ids[1]+'.pdf');
 assert.equal($('#reviewRows li:last-child small').textContent,'직접 첨부 · '+ids[0]+'.pdf / '+ids[2]+'.pdf');
 $('#editBatch').click();
 assert.equal($('#links-PT').value,'https://example.org/pt');
 assert.equal($('#msgPT').value,'Olá, {nome}!');
 $('#close').click();
 $('#start').click();await until(()=>!$('#skip').disabled);
 assert.ok($('#sendOne').hidden);assert.equal($('#sendOne').onclick,null);
 $('#copyFiles').click();await until(()=>!$('#copyFiles').disabled);
 assert.deepEqual(requests.at(-1).keys,[ids[0],ids[1]]);
 $('#skip').click();await until(()=>!$('#return').disabled);
 $('#copyFiles').click();await until(()=>!$('#copyFiles').disabled);
 assert.deepEqual(requests.at(-1).keys,[ids[0],ids[2]]);
 $('#return').click();
 $('#list .entry:nth-child(2) [data-edit]').click();$('#language').value='KO';$('#savePerson').click();
 $('#reviewBatch').click();
 assert.equal($('#reviewRows li:first-child p').textContent,'Ana님, 반갑습니다!\nhttps://example.org/photo\nhttps://example.org/ko');
 $('#close').click();$('#ka').click();
 await until(()=>!$('#kaNative').hidden);
 assert.ok($('#filter').hidden);
 $('#templates').click();assert.equal($('#language'),null);$('#close').click();
 $('#add').click();assert.equal($('#defaultLang'),null);
 fill('#names','Maria');$('#merge').click();$('#list input').click();
 $('#reviewBatch').click();
 assert.match($('#reviewRows p').textContent,/안녕하세요, Maria!/);
 assert.doesNotMatch($('#dialog').textContent,/KO|PT|언어|포르투갈어/);
 $('#close').click();$('#clear').click();
 $('#load').click();await until(()=>$('#kaCount').value==='2');
 $('#kaScan').click();await until(()=>!$('#kaApply').disabled);
 $('#kaApply').click();await until(()=>!$('#dialog').open);
 $('#all').click();$('#batch').click();
 assert.equal($('#heading').textContent,'공통 문구 작성');
 assert.doesNotMatch($('#list').textContent+$('#dialog').textContent,/KO|PT|언어|포르투갈어/);
 assert.equal($('#links-PT'),null);
 assert.equal($('#pick-both'),null);
 assert.ok($('#pick-KO'));
 assert.equal($('#msgPT'),null);
 fill('#msgKO','{nome}님, 반갑습니다.');$('#applyCommon').click();
 assert.equal($('#bubble').textContent,'서윤님, 반갑습니다.');
 $('#start').click();await until(()=>$('#feedback')?.textContent.includes('채팅방 확인'));
 $('#skip').click();await until(()=>$('#out').value==='민준님, 반갑습니다.'&&!$('#return').disabled);
 $('#return').click();
 assert.ok($('#compose').hidden);
 $('#wa').click();await until(()=>!$('#filter').hidden);
 $('#templates').click();assert.ok($('#language'));$('#close').click();
 assert.equal(requests.some(j=>j.action==='send'||j.op==='sendOne'),false);
 assert.equal(localStorage.length,0);
 dom.window.close();
});
