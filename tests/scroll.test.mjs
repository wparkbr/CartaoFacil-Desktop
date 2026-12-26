import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';
test('Scroll lists, resize and retain selections',async t=>{
 const {page,add}=await fixture(t);
 const row=page.locator('#list input[type=checkbox]');
 const selected=()=>page.locator('#list input:checked').count();
 for(const [messenger,width,count] of [['wa',400,261],['ka',1200,227]]){
  await page.setViewportSize({width,height:910});
  await page.click('#'+messenger);
  await add(Array.from({length:count},(_,i)=>'테스트 '+i).join('\n'));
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
   },null,{timeout:8000});
   const before=await offset();
   await row.last().check();
   assert.equal(await selected(),2);
   const after=await offset();
   assert.ok(Math.abs(after-before)<5,'checking a contact moved the list from '+before+' to '+after);
   await page.mouse.move(area.x+100,area.y+area.height-35);
   await page.mouse.wheel(0,-50000);
   await page.waitForFunction(()=>!document.querySelector('#list').scrollTop&&!document.querySelector('main').scrollTop,null,{timeout:8000});
   assert.ok(await row.first().isChecked());
   assert.ok(await row.last().isChecked());
   await page.click('#clear');
   assert.equal(await selected(),0);
   t.diagnostic(messenger+' '+width+' x '+height+' - '+count+' rows, '+before+'px');
  }
 }
});
