import {t} from './i18n.js';
// No remote identity is inferred. A local match is only a reason to be more cautious.
export const clean=s=>String(s??'').normalize('NFKC').trim();
export const nameKey=s=>clean(s).toLowerCase().replace(/[\s\u200b-\u200f\u2060\ufeff]/gu,'');
export const safeName=s=>typeof s==='string'&&!!nameKey(s)&&s.length<=100&&!/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(s);
export function parseRows(raw,channel,language,existing=[]){
 if(typeof raw!=='string'||raw.length>150000)throw Error(t('한 번에 1,000명 이하로 입력하세요.','Digite até 1.000 nomes por vez.'));
 const seen=new Set(existing.map(p=>nameKey(p.name)));
 const result=[];
 for(const [index,line] of raw.split(/\r\n?|\n/).entries()){
  if(!line.trim())continue;
  const [value,code,...more]=line.split('\t').map(clean);
  if(!safeName(value)||more.length||code&&!['KO','PT'].includes(code)||channel==='ka'&&code==='PT')
   throw Error(t((index+1)+'행의 이름과 언어를 확인하세요.','Linha '+(index+1)+': verifique o nome e o idioma.'));
  if(seen.has(nameKey(value)))throw Error(t((index+1)+'행에 같은 이름이 있습니다. 구분할 수 있게 다른 이름을 사용하세요.','Linha '+(index+1)+': nome repetido. Use um nome que diferencie essa pessoa.'));
  seen.add(nameKey(value));
  if(seen.size>1000)throw Error(t('한 목록은 최대 1,000명입니다.','Cada lista aceita até 1.000 nomes.'));
  const lang=channel==='ka'?'KO':code||(language==='auto'?(/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(value)?'KO':'PT'):language);
  result.push({id:crypto.randomUUID(),name:value,lang,alias:value,title:'',sent:false});
 }
 if(!result.length)throw Error(t('이름을 입력하세요.','Digite um nome.'));
 return result;
}

const historyKey='beta:activity',blockKey='beta:excluded',day=86400000;
function load(key){
 const raw=localStorage.getItem(key);
 const rows=raw===null?[]:JSON.parse(raw);
 if(!Array.isArray(rows)||rows.some(x=>!x||!['wa','ka'].includes(x.app)||!safeName(x.name)||
    (key===historyKey&&(!Number.isSafeInteger(x.at)||!['copied','done'].includes(x.step)))))throw Error(t('보호 기록을 읽을 수 없습니다.','Não foi possível ler os registros de proteção.'));
 return rows;
}
function write(key,rows){
 localStorage.setItem(key,JSON.stringify(rows));
}
function matches(x,app,name){return x.app===app&&nameKey(x.name)===nameKey(name)}
export function exclusions(){return load(blockKey)}
export function exclude(app,name,deny){
 if(!safeName(name))throw Error(t('이름을 확인하세요.','Confira o nome.'));
 const rows=exclusions().filter(x=>!matches(x,app,name));
 if(deny)rows.push({app,name});
 write(blockKey,rows);
}
export function history(){
 const recent=load(historyKey),rows=recent.filter(x=>Date.now()-x.at<day);
 if(recent.length!==rows.length)write(historyKey,rows);
 return rows;
}
export function protection(app,name){
 if(exclusions().some(x=>matches(x,app,name)))throw Error(t('수신 거부 명단에 있습니다.','Este contato recusou mensagens.'));
 return history().find(x=>matches(x,app,name));
}
export function record(app,name,step){
 protection(app,name);
 const rows=history().filter(x=>!matches(x,app,name));
 write(historyKey,[{app,name,step,at:Date.now()},...rows]);
}
