import {t} from './i18n.js';
import {safeName,nameKey} from './safety.js';
const prefix=app=>'beta:list:'+app+':';
export function lists(app){
 return Object.keys(localStorage).filter(k=>k.startsWith(prefix(app))).map(key=>{
  const {title,members,saved}=JSON.parse(localStorage.getItem(key));
  const unique=new Set(members?.map?.(p=>nameKey(p?.name)));
  if(!safeName(title)||!Array.isArray(members)||!members.length||members.length>1000||unique.size!==members.length||
    members.some(p=>!p||!safeName(p.name)||!safeName(p.alias)||typeof p.title!=='string'||(p.title&&!safeName(p.title))||
    !['KO','PT'].includes(p.lang)||app==='ka'&&p.lang!=='KO'))
    throw Error(t('잘못된 명단입니다.','Lista inválida.'));
  return {key,title,members,saved};
 }).sort((a,b)=>b.saved-a.saved);
}
export function storeRoster(app,title,people,key=prefix(app)+crypto.randomUUID()){
 if(!safeName(title)||!people.length||!key.startsWith(prefix(app)))throw Error(t('잘못된 명단입니다.','Lista inválida.'));
 const members=people.map(({name,alias,lang,title})=>({name,alias,lang,title}));
 localStorage.setItem(key,JSON.stringify({title,members,saved:Date.now()}));
}
// Restore a snapshot only. Never transfer an old ID, a selection or a confirmation.
export function restore(list){
 return list.members.map(({name,alias,lang,title})=>({id:crypto.randomUUID(),name,alias,lang,title,sent:false}));
}
