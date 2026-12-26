import {test} from 'node:test';
import {fixture} from './fixture.mjs';
import {fileURLToPath} from 'node:url';
import {mkdirSync} from 'node:fs';
const docs=new URL('../docs/',import.meta.url);
mkdirSync(docs,{recursive:true});
test('Capture beta using synthetic contacts only',async t=>{
 const {page,add,select,click}=await fixture(t);
 async function shot(name){
  await page.locator('#toast').waitFor({state:'hidden'});
  await page.mouse.move(3,3);
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:fileURLToPath(new URL(name+'.png',docs)),animations:'disabled',caret:'hide'});
 }
 const people=['김하늘','Ana Silva','한서윤','Lucas Lima','김지우','Bianca Costa','강지호','Diego Silva'];
 await add(people.join('\n'));await select(0,1,2,3);
 await click('batch');
 await page.fill('#msgKO','{nome}님, 안녕하세요!\n이번 토요일 오후 3시, 독서 모임에서 만나요.');
 await page.fill('#msgPT','Olá, {nome}!\nNos vemos no clube de leitura sábado, às 15h.');
 await shot('languages');await click('applyCommon');await shot('whatsapp');
 await page.selectOption('#uiLocale','pt-BR');await shot('whatsapp-pt');
 await click('options');await page.click('.terms summary');await shot('license-pt');await click('close');
 await click('start');await click('skip');await shot('personal-pt');await click('return');
 await page.selectOption('#uiLocale','ko');await click('clear');await select(0,1,2,3);
 await click('reviewBatch');await shot('review');await click('reviewNext');await shot('personal');await click('return');
 await click('ka');await add('김하늘\n한서윤\n박민준\n이지우\n유다온\n이서연');await select(0,1,3);await click('batch');
 await page.fill('#msgKO','{nome}님, 반갑습니다!\n이번 주 토요일 오후 3시에 만나요.\n읽고 싶은 책을 한 권씩 가져와 주세요.');
 await click('applyCommon');await shot('kakao');
});
