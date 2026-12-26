import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(new URL('../tests/package.json',import.meta.url))('playwright-core');
const ui=new URL('../out/Desktop-'+readFileSync(new URL('../VERSION',import.meta.url),'utf8').trim()+'/app/ui/',import.meta.url);
const home='https://desktop.cartaofacil.invalid/';

test('Wheel through both contact lists and keep checked rows across rerenders',async t=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 t.after(()=>browser.close());
 const page=await browser.newPage();
 await page.route('**/*',route=>{
  const url=route.request().url();
  const file=url.slice(home.length);
  if(!url.startsWith(home)||!/^[\w-]+\.(css|html|js|png)$/.test(file))return route.abort();
  return route.fulfill({path:fileURLToPath(new URL(file,ui))});
 });
 await page.addInitScript(()=>{
  let receive;
  window.chrome.webview={
   addEventListener(_,listener){receive=listener},
   postMessage({id,action,op,args}){
    const reply=data=>queueMicrotask(()=>receive({data:{id,...data}}));
    if(action==='init')return reply({status:'ready',preview:true});
    if(action==='view')return;
    if(action==='ping')return reply({result:{done:true}});
    if(action==='count')return reply({result:{count:227}});
    if(action==='scan')return reply({result:{rows:Array.from({length:227},(_,i)=>({
      name:'친구 '+i,strip:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4//8/AwAI/AL+KDvMfgAAAABJRU5ErkJggg==',review:false
    }))}});
    if(op==='directoryTask'&&args[0].mode==='scan')return reply({result:{
     selfName:'본인',people:Array.from({length:260},(_,i)=>({name:'Person '+i,index:i})),total:261,other:0,skip:0
    }});
    throw Error('Unexpected action '+action);
   }
  };
 });
 await page.goto(home+'panel.html');
 const row=page.locator('#list input[type=checkbox]');
 const selected=()=>page.locator('#list input:checked').count();
 for(const [messenger,width,count] of [['wa',400,261],['ka',1200,227]]){
  await page.setViewportSize({width,height:910});
  await page.click('#'+messenger);
  await page.click('#load');
  if(messenger==='ka'){await page.click('#kaScan');await page.click('#kaApply')}
  await row.last().waitFor({state:'attached'});
  assert.equal(await row.count(),count);
  for(const height of [910,761,760,540]){
   await page.setViewportSize({width,height});
   await row.first().check();
   const area=await page.locator('main').boundingBox();
   await page.mouse.move(area.x+100,area.y+area.height-35);
   await page.mouse.wheel(0,550);
   const offset=()=>page.evaluate(()=>document.querySelector('#list').scrollTop+document.querySelector('main').scrollTop);
   await page.waitForTimeout(250);
   assert.ok(await offset()>300,messenger+' '+height+' wheel failed');
   await page.mouse.wheel(0,50000);
   await page.waitForFunction(()=>{
    const r=document.querySelector('.entry:last-child input').getBoundingClientRect();
    return document.elementFromPoint(r.left+3,r.top+3)===document.querySelector('.entry:last-child input');
   },null,{timeout:3000});
   const before=await offset();
   await row.last().check();
   assert.equal(await selected(),2);
   const after=await offset();
   assert.ok(Math.abs(after-before)<5,'checking a contact moved the list from '+before+' to '+after);
   await page.mouse.move(area.x+100,area.y+area.height-35);
   await page.mouse.wheel(0,-50000);
   await page.waitForFunction(()=>!document.querySelector('#list').scrollTop&&!document.querySelector('main').scrollTop,null,{timeout:3000});
   assert.ok(await row.first().isChecked());
   assert.ok(await row.last().isChecked());
   await page.click('#clear');
   assert.equal(await selected(),0);
   t.diagnostic(messenger+' '+width+' x '+height+' - '+count+' rows, '+before+'px');
  }
 }
});
