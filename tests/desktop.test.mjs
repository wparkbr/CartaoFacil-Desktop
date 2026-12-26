import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,ui} from './fixture.mjs';
import {readFileSync,readdirSync} from 'node:fs';
import {parseRows} from '../ui/safety.js';

test('manual input validates the entire batch before changing a list',()=>{
 for(const n of ['Ana\nＡｎａ','Ana\nA\u200bna','Kim\nKIM','이민수\n이 민수','\u202eName','na\0me','Ana\tSpanish','Ana\tPT\tmemo','x'.repeat(101),'   ']){
  assert.throws(()=>parseRows(n,'wa','auto'));
 }
 assert.throws(()=>parseRows('Ana\tPT','ka','KO'));
 assert.throws(()=>parseRows('Ana','wa','auto',[{name:'Ana'}]));
 const large=Array.from({length:1000},(_,i)=>'이름'+i).join('\n');
 assert.equal(parseRows(large,'wa','auto').length,1000);
 assert.throws(()=>parseRows(large+'\nextra','wa','auto'));
 assert.deepEqual(parseRows('Ana\tKO\r\n김하늘\tPT','wa','auto').map(p=>p.lang),['KO','PT']);
});

test('no web chat, OCR, scan, send or automation in built package',()=>{
 assert.ok(!readdirSync(new URL('../',ui)).includes('scripts'));
 const source=readdirSync(ui).filter(x=>/\.(js|html)$/.test(x)).map(x=>readFileSync(new URL(x,ui),'utf8')).join('\n');
 assert.doesNotMatch(source,/web\.whatsapp\.com|sendOne|runSequence|directoryTask|kaScan|sendBatch|openChat|PostMessageW/);
 const native=readFileSync(new URL('../Desktop.cs',import.meta.url),'utf8');
 assert.deepEqual([...native.matchAll(/case "(\w+)":/g)].map(x=>x[1]),['pickFiles','copyFiles','copyText']);
 assert.doesNotMatch(native,/PostMessageW|FindWindow|SendKeys|whatsapp\.com/i);
});

test('saved names are isolated per messenger and never reconnect a same-name replacement',async t=>{
 const {page,click,add,select,exists}=await fixture(t);
 await add('하늘\nAna');await select(0,1);
 const original=await page.locator('#list input').first().getAttribute('data-id');
 await click('saveRoster');await page.fill('#rosterName','모임');await click('storeList');
 await click('ka');await click('loadRoster');assert.equal(await page.locator('[data-roster]').count(),0);await click('close');
 await add('Ana');await select(0);await click('batch');
 assert.equal(await exists('msgPT'),false);await click('close');
 await click('wa');assert.equal(await page.locator('#list input:checked').count(),2);
 await page.reload();await page.waitForSelector('h1[data-version]');
 await add('하늘');await select(0);
 const replacement=await page.locator('#list input').getAttribute('data-id');
 await click('loadRoster');await page.click('[data-roster]');await click('applyRoster');
 const restored=await page.locator('#list input').first().getAttribute('data-id');
 assert.ok(restored!==original&&restored!==replacement);
 assert.equal(await page.locator('#list input:checked').count(),0);
 assert.equal(await page.isDisabled('#start'),true);
 await page.click('[data-edit]');await click('exclude');await click('apply');
 await click('all');assert.equal(await page.locator('#list input:checked').count(),1);
 await page.reload();await page.waitForSelector('h1[data-version]');
 await add('하 늘');assert.equal(await page.isDisabled('#list input'),true);
 await click('ka');await add('하늘');assert.equal(await page.isDisabled('#list input'),false);
 await click('wa');await click('activity');await page.click('[data-unblock]');await click('apply');
 assert.equal(await page.isDisabled('#list input'),false);
});

test('consent, review reset, double clicks, isolated language materials, history across restart',async t=>{
 const {page,actions,add,click,select,exists}=await fixture(t);
 await add('하늘\nAna');await select(0,1);await click('batch');
 await page.fill('#msgKO','안녕하세요 {nome}님');await page.fill('#msgPT','Oi {nome}!');
 await page.click('#materials summary');
 await page.fill('#links-both','http://example.org');assert.ok(await page.isDisabled('#applyCommon'));
 await page.fill('#links-both','https://example.org/common');
 await page.fill('#links-KO','https://example.org/common');assert.ok(await page.isDisabled('#applyCommon'));
 await page.fill('#links-KO','https://example.org/ko');await page.fill('#links-PT','https://example.org/pt');
 for(const id of ['both','KO','PT']){
  await page.evaluate(id=>window.fileName=id+'.pdf',id);await click('pick-'+id);await page.waitForSelector('#files-'+id+' span');
 }
 await click('applyCommon');await click('reviewBatch');
 const texts=await page.locator('#reviewRows li').allTextContents();
 assert.match(texts[0],/하늘님/);assert.match(texts[1],/Oi Ana!/);
 for(const [i,id,other] of [[0,'KO','PT'],[1,'PT','KO']]){
  assert.ok(texts[i].includes('/common')&&texts[i].includes('/'+id.toLowerCase())&&!texts[i].includes('/'+other.toLowerCase()));
  assert.ok(texts[i].includes('both.pdf')&&texts[i].includes(id+'.pdf')&&!texts[i].includes(other+'.pdf'));
 }
 assert.equal(await exists('runBatch'),false);await click('reviewNext');
 assert.ok(await page.isDisabled('#copyMsg'));await click('recipient');assert.ok(await page.isDisabled('#copyFiles'));
 await click('content');assert.ok(await page.isEnabled('#copyMsg'));await page.fill('#out','개인 초안');
 assert.ok(await page.isDisabled('#copyMsg'));assert.ok(!await page.isChecked('#recipient'));
 await click('recipient');await click('content');
 await page.evaluate(()=>{document.querySelector('#copyMsg').click();document.querySelector('#copyMsg').click()});
 await page.waitForFunction(()=>document.querySelector('#copyMsg').textContent.includes('복사됨'));
 assert.equal(actions.filter(j=>j.action==='copyText').length,1);assert.ok(await page.isDisabled('#done'));
 await click('copyFiles');await page.waitForFunction(()=>!document.querySelector('#done').disabled);
 assert.deepEqual(actions.find(j=>j.action==='copyFiles').keys,actions.filter(j=>j.action==='pickFiles').slice(0,2).map(j=>j.id));
 await click('done');await click('cancel');assert.match(await page.innerText('#compose h2'),/하늘/);
 await click('done');await click('apply');assert.match(await page.innerText('#compose h2'),/Ana/);
 assert.ok(await page.isDisabled('#copyMsg'));assert.ok(!await page.isChecked('#content'));
 const stored=await page.evaluate(()=>JSON.stringify(localStorage));
 assert.doesNotMatch(stored,/개인 초안|\.pdf|example\.org/);
 await page.reload();await page.waitForSelector('h1[data-version]');await add('하늘');await select(0);await click('start');
 await click('recipient');await click('content');assert.ok(await page.isDisabled('#copyMsg'));
 await click('repeat');assert.ok(await page.isEnabled('#copyMsg'));
 await click('return');await click('options');await click('purge');assert.ok(await page.isDisabled('#erase'));
 await click('agreeDelete');await click('erase');assert.equal(await page.evaluate(()=>localStorage.length),0);
});

test('preview locks clipboard and rejects unexpected native commands',async t=>{
 const {page,click,add,select,exists,actions}=await fixture(t,{preview:true});
 await add('<img src=x onerror=oops>');await select(0);await click('start');
 assert.equal(await exists('copyMsg'),false);assert.ok(!await page.isVisible('#done'));
 const rejects=await page.evaluate(async()=>{
  const {nativeCall}=await import('./host.js');
  return Promise.all(['send','open','whatsapp','scan','prepare','copyText','copyFiles'].map(action=>nativeCall({action}).then(()=>false,()=>true)));
 });
 assert.ok(rejects.every(Boolean));assert.ok(actions.every(x=>x.action==='init'));
});

test('clipboard failure, storage exhaustion and corrupt history fail closed',async t=>{
 const {page,click,add,select,actions}=await fixture(t);
 await add('Ana');await select(0);await click('start');await click('recipient');await click('content');
 await page.evaluate(()=>window.failNext=true);await click('copyMsg');
 await page.waitForSelector('#repeat');assert.ok(await page.isDisabled('#done'));
 await page.evaluate(()=>Storage.prototype.setItem=()=>{throw Error('quota')});
 await click('repeat');await click('recipient');await click('content');await click('copyMsg');
 assert.equal(actions.filter(x=>x.action==='copyText').length,1);assert.ok(await page.isDisabled('#done'));
 await page.evaluate(()=>{delete window.failNext;localStorage.removeItem('beta:activity');localStorage['beta:activity']='{bad'});
 await click('return');assert.ok(await page.isDisabled('#list input'));
});

test('24-hour expiry, skip, per-recipient confirmation and independent Kakao roster',async t=>{
 const {page,click,add,select,actions}=await fixture(t);
 await click('ka');await add('가람\n다온');await select(0,1);
 await click('saveRoster');await page.fill('#rosterName','독서');await click('storeList');
 await click('start');await click('recipient');await click('content');
 await click('skip');assert.match(await page.innerText('#compose h2'),/다온/);
 assert.ok(!await page.isChecked('#recipient'));assert.ok(await page.isDisabled('#copyMsg'));
 await click('return');await page.reload();await page.waitForSelector('h1[data-version]');await click('ka');
 await page.evaluate(()=>localStorage.setItem('beta:activity',JSON.stringify([{app:'ka',name:'가람',at:Date.now()-86400001,step:'copied'}])));
 await click('loadRoster');await page.click('[data-roster]');await click('applyRoster');
 assert.equal(await page.locator('#list input:checked').count(),0);
 await select(0);await click('start');
 assert.equal(await page.locator('#repeat').count(),0);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('beta:activity')).length),0);
 await click('recipient');await click('content');await click('copyMsg');
 await page.waitForFunction(()=>!document.querySelector('#done').disabled);
 assert.equal(actions.filter(j=>j.action==='copyText').length,1);
 await click('return');await click('start');
 assert.equal(await page.locator('#repeat').count(),1);
 await click('return');await click('activity');await page.fill('#blockedName','가람');await click('addBlock');await click('apply');
 assert.ok(await page.isDisabled('#start'));assert.ok(await page.locator('#list input').first().isDisabled());
});
