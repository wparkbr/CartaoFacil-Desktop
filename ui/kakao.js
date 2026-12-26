// Local Windows-helper handoff. Do not infer identity from OCR text.
export function parseKakao(text){
 if(typeof text!=='string'||text.length>6000000)throw Error('명단 크기를 확인하세요.');
 let data;
 try{data=JSON.parse(text)}catch{}
 if(!data||data.format!=='CF-KAKAO-1'||!Number.isInteger(data.count)||data.count<1||data.count>1000||
   !Array.isArray(data.entries)||data.entries.length!==data.count)throw Error('친구 명단 형식이 올바르지 않습니다. PC 카카오톡에서 다시 읽으세요.');
 const counts=new Map();
 const people=data.entries.map((row,i)=>{
  if(!row||typeof row.name!=='string'||row.name.length>150||/[\u0000-\u001f]/.test(row.name)||
   typeof row.strip!=='string'||row.strip.length>48000||!/^iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/.test(row.strip))
   throw Error((i+1)+'번째 이름 형식을 확인하세요.');
  const name=row.name.normalize('NFC').trim();
  counts.set(name,(counts.get(name)||0)+1);
  return {id:crypto.randomUUID(),name:name||'이름 확인 필요 '+(i+1),alias:name||'?',title:'',lang:'KO',sent:false,
   strip:row.strip,position:i+1,review:!!row.review||!name,missing:!name};
 });
 for(const p of people)if(counts.get(p.name)>1){p.review=true;p.sameName=true}
 return people;
}
