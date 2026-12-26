import {chromium} from 'playwright-core';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

export const version=readFileSync(new URL('../VERSION',import.meta.url),'utf8').trim();
export const ui=new URL('../out/Desktop-'+version+'/app/ui/',import.meta.url);
export const home='https://beta.cartaofacil.invalid/';
export async function fixture(t,{preview=false,locale="ko-KR",width=1110,height=870}={}){
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage({locale,viewport:{width,height},permissions:[]});
 const errors=[],external=[],actions=[];
 t.after(async()=>{
  await browser.close();
  assert.deepEqual(external,[]);
  assert.deepEqual(errors,[]);
  assert.ok(actions.every(x=>['init','checkUpdate','copyFiles','copyText','pickFiles'].includes(x.action)));
 });
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(12000);
 await page.route('**/*',route=>{
  const url=route.request().url(),file=url.slice(home.length);
  if(!url.startsWith(home)||!/^[\w-]+\.(css|html|js|png)$/.test(file)){
   external.push(url);return route.abort();
  }
  return route.fulfill({path:fileURLToPath(new URL(file,ui))});
 });
 await page.exposeFunction('observeJob',job=>{actions.push(job)});
 await page.addInitScript(({version,preview})=>{
  let receive;
  window.chrome.webview={
   addEventListener(_,listener){receive=listener},
   postMessage(job){
    window.observeJob(job);
    const {id,action}=job;
    const reply=data=>queueMicrotask(()=>receive({data:{id,...data}}));
    if(action==='init'||action==='checkUpdate')return reply({version,preview,update:'current'});
    if(action==='pickFiles')return reply({result:{files:[{key:id,name:window.fileName||'example.pdf'}]}});
    if(!preview&&['copyFiles','copyText'].includes(action)){
     if(window.failNext)return reply({error:'busy'});
     return setTimeout(()=>reply({result:action==='copyFiles'?{count:job.keys.length}:{copied:true}}),50);
    }
    throw Error('Unexpected native call');
   }
  };
 },{version,preview});
 await page.goto(home+'panel.html');assert.deepEqual(errors,[]);
 await page.waitForSelector('h1[data-version]');
 const click=id=>page.click('#'+id);
 const add=async names=>{await click('add');await page.fill('#names',names);await click('merge')};
 const select=async(...indices)=>{for(const i of indices)await page.locator('#list input').nth(i).check()};
 const exists=async id=>!!await page.locator('#'+id).count();
 return {page,actions,click,add,select,exists};
}
