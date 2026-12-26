// UI language is independent of each recipient's KO / PT message language.
const supported = value => value==='ko'||value==='pt-BR';
function initialLocale(){
 try{
  const saved=localStorage.getItem('uiLocale');
  if(supported(saved))return saved;
 }catch{}
 return /^pt(-|$)/i.test(globalThis.navigator?.language||'')?'pt-BR':'ko';
}
export let locale=initialLocale();
export const t=(ko,pt)=>locale==='pt-BR'?pt:ko;
export const count=n=>t(n+'명',n+(n===1?' pessoa':' pessoas'));
export function setLocale(value){
 if(!supported(value))return false;
 locale=value;
 try{localStorage.setItem('uiLocale',value);return true}catch{return false}
}
