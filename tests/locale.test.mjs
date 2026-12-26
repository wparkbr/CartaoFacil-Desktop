import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,version} from './fixture.mjs';

test('Portuguese defaults, saved language, translated forms and license',async t=>{
 const {page,click,add,actions}=await fixture(t,{locale:'pt-BR',width:384,height:452,preview:true});
 const inPortuguese=async selector=>assert.doesNotMatch(await page.innerText(selector),/[가-힣]/);
 const switchTo=value=>page.selectOption('#uiLocale',value);
 assert.equal(await page.inputValue('#uiLocale'),'pt-BR');
 assert.equal(await page.getAttribute('html','lang'),'pt-BR');
 await inPortuguese('main');await inPortuguese('footer');
 await click('options');await page.click('.terms summary');
 assert.match(await page.innerText('.terms'),/proibido redistribuir/);
 assert.match(await page.innerText('.credits'),/ATOM SOLUTIONS/);
 assert.equal(await page.innerText('#updateVersion'),'Beta '+version);
 await inPortuguese('dialog');await click('close');
 await click('templates');assert.equal(await page.inputValue('#language'),'PT');await inPortuguese('dialog');await click('close');
 await add('Ana\nAna');assert.match(await page.innerText('#error'),/Linha 2/);await inPortuguese('dialog');await click('close');
 await add('Ana\nMarcos');await page.click('[data-edit]');await inPortuguese('dialog');await click('close');
 await click('all');await click('saveRoster');await page.fill('#rosterName','Clube');await click('storeList');
 for(const [width,height] of [[384,452],[600,800],[760,770],[1100,900]]){
  await page.setViewportSize({width,height});
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('html,header,footer,main,#book,#list')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.id||el.tagName)),[]);
 }
 await switchTo('ko');await page.reload();await page.waitForSelector('h1[data-version]');
 assert.equal(await page.inputValue('#uiLocale'),'ko');
 await click('options');await page.click('.terms summary');assert.match(await page.innerText('.terms'),/베타 테스트와 평가/);await click('close');
 await switchTo('pt-BR');await click('loadRoster');await page.click('[data-roster]');await inPortuguese('dialog');await click('applyRoster');
 assert.equal(await page.locator('#list input:checked').count(),0);
 await click('activity');await inPortuguese('dialog');await page.fill('#blockedName','Ana');await click('addBlock');await inPortuguese('dialog');await click('apply');
 assert.ok(await page.locator('#list input').first().isDisabled());
 await switchTo('ko');assert.ok(await page.locator('#list input').first().isDisabled());
 assert.ok(actions.every(j=>j.action==='init'));
});

test('UI changes preserve selections, KO/PT content, links, files, drafts and mock copy guards',async t=>{
 const {page,click,select,add,actions}=await fixture(t);
 const switchTo=value=>page.selectOption('#uiLocale',value);
 await add('Ana\tPT\n문구\tKO');await select(0,1);
 await page.fill('#q','Ana');await switchTo('pt-BR');assert.equal(await page.inputValue('#q'),'Ana');
 await page.fill('#q','');assert.equal(await page.locator('#list input:checked').count(),2);
 await click('batch');await page.fill('#msgPT','Oi, {nome}!');await page.fill('#msgKO','안녕 {nome}');
 await page.click('#materials summary');assert.doesNotMatch(await page.innerText('#materials'),/[가-힣]/);await page.fill('#links-PT','http://example.org');assert.ok(await page.isDisabled('#applyCommon'));
 await page.fill('#links-PT','https://example.org/pt');await click('pick-PT');await page.waitForSelector('#files-PT button');
 await click('applyCommon');await switchTo('ko');await click('reviewBatch');
 const rows=await page.locator('#reviewRows li').allInnerTexts();
 assert.match(rows[0],/Oi, Ana!/);assert.match(rows[0],/example.pdf/);assert.match(rows[0],/example.org\/pt/);
 assert.match(rows[1],/안녕 문구/);assert.doesNotMatch(rows[1],/example/);
 await click('reviewNext');await page.fill('#out','Olá! 문구');await switchTo('pt-BR');
 assert.equal(await page.inputValue('#out'),'Olá! 문구');
 assert.ok(await page.isDisabled('#copyMsg'));await click('recipient');await click('content');await click('copyMsg');
 await page.waitForFunction(()=>document.querySelector('#copyMsg').textContent.includes('copiado'));
 await switchTo('ko');assert.ok(await page.isDisabled('#copyMsg'));assert.ok(await page.isDisabled('#done'));assert.ok(await page.isEnabled('#copyFiles'));
 await switchTo('pt-BR');await click('return');await click('start');
 assert.ok(await page.isVisible('#repeat'));assert.ok(await page.isDisabled('#copyMsg'));
 await switchTo('ko');assert.ok(await page.isVisible('#repeat'));
 assert.equal(actions.filter(a=>a.action==='copyText').length,1);
 await click('return');await click('ka');await add('Maria');await select(0);await switchTo('pt-BR');
 assert.equal(await page.innerText('#batch'),'Criar mensagem');await click('batch');
 assert.ok(await page.isVisible('#msgKO'));assert.equal(await page.locator('#msgPT').count(),0);
 await click('close');await click('wa');assert.equal(await page.locator('#list input:checked').count(),2);
 await page.reload();assert.equal(await page.inputValue('#uiLocale'),'pt-BR');
 assert.equal(actions.at(-1).lang,'pt-BR');
});
