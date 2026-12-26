import {local} from './host.js';
// Only explicitly saved recipients persist across app sessions. Never
// restore a row position or an earlier session's permission to send.
const prefix='wa-roster:';
export const eligible=p=>!!p&&!p.ambiguous&&(p.self===true||Number.isSafeInteger(p.index)&&p.index>=0);

export async function rosters(owner){
  const all=await local.get(null);
  return Object.entries(all).filter(([key,list])=>key.startsWith(prefix)&&list.owner===owner)
    .map(([key,list])=>({...list,key})).sort((a,b)=>b.saved-a.saved);
}

export async function storeRoster(owner,title,people,key=prefix+crypto.randomUUID()){
  if(!owner||!title||!people.length||!people.every(eligible)||!key.startsWith(prefix))throw Error('Invalid roster');
  const members=people.map(({name,self,alias,lang,title})=>({name,self:!!self,alias,lang,title}));
  await local.set({[key]:{owner,title,members,saved:Date.now()}});
}

export async function removeRoster(key){
  if(!key.startsWith(prefix))throw Error('Invalid key');
  await local.remove(key);
}

export function matchRoster(list,people,owner){
  const matched=[],missing=[];
  const identity=p=>JSON.stringify([!!p.self,p.name]);
  const available=new Map();
  for(const p of people){
    const id=identity(p);
    available.set(id,available.has(id)?null:p);
  }
  for(const member of list.members){
    const id=identity(member);
    const person=available.get(id);
    if(owner&&owner===list.owner&&eligible(person))matched.push({person,member});
    else missing.push(member.name);
    available.delete(id);
  }
  return {matched,missing};
}
