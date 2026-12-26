import {chromium} from 'playwright-core';
import {mkdirSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const version=readFileSync(new URL('../VERSION',import.meta.url),'utf8').trim();
const ui=new URL('../out/Desktop-'+version+'/app/ui/',import.meta.url);
const docs=new URL('../docs/',import.meta.url);
mkdirSync(docs,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 const page=await browser.newPage({viewport:{width:472,height:914},deviceScaleFactor:1.5});
 const home='https://desktop.cartaofacil.invalid/';
 await page.route('**/*',route=>{
  const url=route.request().url(),file=url.slice(home.length);
  if(!url.startsWith(home)||!/^[\w-]+\.(css|html|js|png)$/.test(file))return route.abort();
  return route.fulfill({path:fileURLToPath(new URL(file,ui))});
 });
 await page.addInitScript(version=>{
  let receive;
  const korean=['김하늘','이민준','한서윤','최지우','박다온','윤서진','정유진','오지호','임보라','조민서','이하람','서하준'];
  const wa=['김하늘','Ana Silva','한서윤','Lucas Lima','최지우','Sofia Santos','박다온','Rafael Costa','이민준','Marina Luz'];
  window.chrome.webview={
   addEventListener(_,listener){receive=listener},
   postMessage({id,action,op,args}){
    const reply=data=>queueMicrotask(()=>receive({data:{id,...data}}));
    if(action==='init'){
     reply({status:'ready',preview:true});
     return reply({version,update:'최신 버전입니다.'});
    }
    if(action==='view')return;
    if(action==='ping')return reply({result:{done:true}});
    if(action==='count')return reply({result:{count:korean.length}});
    if(action==='scan')return reply({result:{rows:korean.map(name=>({name,strip:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4//8/AwAI/AL+KDvMfgAAAABJRU5ErkJggg==',review:false}))}});
    if(op==='directoryTask'&&args[0].mode==='scan')return reply({result:{selfName:'나',people:wa.map((name,index)=>({name,index:index+1})),total:wa.length+1,other:0,skip:0}});
    throw Error('Unexpected request');
   }
  };
 },version);
 const capture=async name=>{
  await page.mouse.move(2,2);
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:fileURLToPath(new URL(name+'.png',docs)),animations:'disabled',caret:'hide'});
 };
 const select=async indices=>{for(const i of indices)await page.locator('#list input[type=checkbox]').nth(i).check()};
 await page.goto(home+'panel.html');
 await page.click('#load');
 await select([1,2,3,4]);
 await page.locator('#toast').waitFor({state:'hidden'});
 await capture('whatsapp');
 await page.click('#batch');
 await page.fill('#msgKO','{nome}님, 안녕하세요!\n토요일 오후 3시, 독서 모임에서 만나요.');
 await page.fill('#msgPT','Olá, {nome}!\nNos vemos no clube de leitura sábado, às 15h.');
 await page.selectOption('#sample','0');
 await page.locator('#toast').waitFor({state:'hidden'});
 await capture('languages');
 await page.click('#applyCommon');
 await page.click('#reviewBatch');
 await page.locator('#toast').waitFor({state:'hidden'});
 await capture('review');
 await page.click('#close');
 await page.setViewportSize({width:1200,height:900});
 await page.click('#ka');await page.click('#load');
 await page.click('#kaScan');await page.click('#kaApply');
 await select([0,2,3]);
 await page.click('#batch');
 await page.fill('#msgKO','{nome}님, 반갑습니다!\n이번 주 토요일 오후 3시에 만나요.\n읽고 싶은 책을 한 권씩 가져와 주세요.');
 await page.click('#applyCommon');
 await page.locator('#toast').waitFor({state:'hidden'});
 await page.locator('#list').evaluate(el=>el.scrollTop=0);
 await capture('kakao');
}finally{await browser.close()}
