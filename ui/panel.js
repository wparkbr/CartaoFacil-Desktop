const directoryTask={name:"directoryTask"};
const sendOne={name:"sendOne"};
import {eligible,rosters,storeRoster,removeRoster,matchRoster} from './rosters.js';
const visibleChats={name:"visibleChats"};
import {parseKakao} from './kakao.js';
import {updateInfo,checkUpdate,nativeCall,supportsNative,prepareKakao,execute,watch,session,local,isPreview} from './host.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const icons = {
 edit:'M11 4H4v16h16v-7 M10 14l1-4 9-9 3 3-9 9z',
 more:'M4 12h.1M12 12h.1M20 12h.1',
 chat:'M21 10c0 5-5 8-10 8l-6 3 1-5C-3 10 4 3 12 3c5 0 9 3 9 7Z',
 wa:'M4 17a9.5 9.5 0 1 1 4 3L2 22z M8 7l2 3-1 1q1 3 4 4l2-2 3 2q-1 4-6 2Q6 14 6 9z',
 right:'M4 12h16M14 6l6 6-6 6',back:'M20 12H4M10 6l-6 6 6 6',
 check:'M4 12l5 5L20 6',close:'M6 6l12 12M6 18L18 6',plus:'M12 4v16M4 12h16',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 copy:'M9 9h12v12H9zM5 15H3V3h12v2',
 download:'M12 3v12M7 10l5 5 5-5M3 15v6h18v-6',
 reload:'M21 11a9 9 0 1 0-2 7M21 4v7h-7'
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-width="${k==='more'?3.6:1.8}" d="${icons[k]}"/></svg>`;
$$('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const norm=s=>s.normalize('NFC').trim();
const lower=s=>norm(s).toLocaleLowerCase();
const langName=k=>k==='KO'?'한국어':'포르투갈어';
const language=k=>`<select id="language"><option value="KO">한국어</option><option value="PT" ${k==='PT'?'selected':''}>포르투갈어</option></select>`;
const msgDefaults={
 KO:'안녕하세요, {nome} {tratamento}!\n\n늘 감사드립니다. 오늘도 건강하고 행복한 하루 보내세요. 💌',
 PT:'Olá, {tratamento} {nome}!\n\nAgradeço pela sua amizade e desejo a você um dia cheio de alegria! 💌'
};
const messages={
 account:'WhatsApp 본인 정보가 달라졌습니다. 계정을 확인하고 연락처를 새로고침하세요.',
 draft:'채팅에 작성 중인 내용이 있어 멈췄습니다. 기존 글을 확인하세요.',
 mismatch:'입력칸과 미리보기가 달라 보내지 않았습니다. 채팅에 남은 문구를 확인하세요.',
 sendButton:'보내기 버튼을 확인하지 못해 중지했습니다.',
 uncertain:'전송 여부가 불확실합니다. 중복 전송을 피하려면 WhatsApp에서 결과를 먼저 확인하세요.',
 picker:'WhatsApp에서 ‘새 대화’를 직접 열고 다시 눌러 주세요.',
 directory:'개인 연락처를 확인할 수 없습니다. ‘새 대화’ 목록을 열고 다시 시도하세요. 기존 목록은 유지됩니다.',
 layout:'연락처의 행 구성을 확인할 수 없어 멈췄습니다. 기존 목록은 유지됩니다.',
 search:'WhatsApp의 연락처 검색어를 지운 뒤 다시 눌러 주세요.',
 changed:'읽는 중 연락처 순서가 바뀌었습니다. 다시 불러오세요.',
 incomplete:'누락된 행이 있어 기존 목록을 유지했습니다. 잠시 뒤 다시 시도하세요.',
 cancelled:'불러오기를 중지했습니다. 기존 목록을 유지합니다.',
 wrong:'오른쪽 WhatsApp 화면을 다시 열고 로그인을 확인하세요.',
 login:'채팅 목록이 보이지 않습니다. 로그인 후 채팅 탭을 열어 주세요.',
 empty:'목록에서 이름을 찾지 못했습니다. 대화를 직접 열고 현재 대화를 추가하거나 이름을 붙여 넣으세요.',
 noHeader:'열려 있는 대화의 이름을 찾지 못했습니다. 이름을 직접 추가할 수 있습니다.',
 duplicate:'같은 이름이 여러 개입니다. 대화 상대를 직접 확인하고 열어 주세요.',
 offscreen:'목록에 상대가 보이지 않습니다. WhatsApp에서 이름을 검색해 대화방을 직접 열어 주세요.',
 unverified:'대화방 이름을 확인하지 못했습니다. 받는 사람을 직접 확인해 주세요.',
 unknown:'채팅 목록을 읽지 못했습니다. 이름을 직접 추가할 수 있습니다.'
};
const modal=$('#dialog');
let toastTimer;
function toast(msg){
 const el=$('#toast');el.textContent=msg;el.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3500);
}
function dialog(title,html){
 $('#toast').hidden=true;
 modal.innerHTML=`<div class="head spread"><h2 id="heading">${esc(title)}</h2><button class="square plain" id="close" aria-label="닫기">${icon('close')}</button></div><div class="body stack">${html}<div id="error" role="alert"></div></div>`;
 $('#close').onclick=()=>modal.close();
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
 (modal.querySelector('[autofocus]')||$('#close')).focus({preventScroll:true});
}
function error(s){if(modal.open)$('#error').textContent=s;else toast(s)}
function confirmChange(title,text,action,run){
 dialog(title,`<p>${esc(text)}</p><div class="line"><button class="grow" id="cancel">취소</button><button class="primary grow" id="apply">${esc(action)}</button></div>`);
 $('#cancel').onclick=()=>modal.close();
 $('#apply').onclick=()=>{modal.close();run()};
}
const blank=()=>({people:[],queue:[],drafts:{}});
let app='wa',tabId=null,key='',state=blank(),templates={...msgDefaults},shown=[],ready=false,revision=0;
let selected=null,warning='',storeChain=Promise.resolve(),kaPort=null;
function releaseKakao(){kaPort?.abort();kaPort=null}
const activeTab=async()=>({id:1,url:'https://web.whatsapp.com/'});
const canAccess=tab=>tab?.url?.startsWith('https://web.whatsapp.com/');
function save(){
 if(!key)return;
 const snap={[key]:structuredClone(state)};
 storeChain=storeChain.then(()=>session.set(snap)).catch(()=>toast('목록을 임시 저장하지 못했습니다. 창을 닫지 마세요.'));
}
const contact=id=>state.people.find(p=>p.id===id);
function queuePeople(){
 const map=new Map(state.people.map(p=>[p.id,p]));
 return state.queue.map(id=>map.get(id)).filter(Boolean);
}
const pending=()=>queuePeople().filter(p=>!p.sent);
function message(p,t=state.common ? state.common[p.lang] || "" : templates[p.lang]){
 return t.replace(/\{(nome|tratamento)\}/g,(_,k)=>k==='nome'?p.alias:p.title)
 .replace(/[ \t]+([,!.?。！？])/g,'$1').replace(/[ \t]{2,}/g,' ').replace(/[ \t]+$/gm,'').trim();
}
let justSelf=false;
function resetFilter(){
 justSelf=false;
 $('#q').value='';$('#filter').value='';$('#reviewOnly').checked=false;
}
function back(){
 releaseKakao();
 selected=null;
 $('#compose').replaceChildren();
 $('#sendOne').onclick=null;
 $('#templates').disabled=$('#options').disabled=$('#skip').disabled=false;
 $('#book').hidden=false;$('#compose').hidden=true;
 $('#pickFooter').hidden=false;$('#sendFooter').hidden=true;
 render();$('main').scrollTop=0;
}
async function switchApp(next,force=false){
 releaseKakao();
 const seq=++revision;
 if(running)running.cancelled=true;
 const tab=await activeTab();
 if(seq!==revision)return;
 const changed=tabId!==tab?.id;
 if(next===app&&!force&&key&&(!changed||app==='ka')){
  ready=canAccess(tab);return;
 }
 if(modal.open)modal.close();
 $('#load').disabled=false;
 tabId=tab?.id;ready=canAccess(tab);
 app=next;key='';state=blank();selected=null;
 const storageKey=app==='ka'?'ka':'wa:'+tabId;
 document.body.inert=true;$('#toast').hidden=true;
 try{
  await storeChain;
  const stored=await session.get(storageKey);
  if(seq!==revision)return;
  state=stored[storageKey]||blank();key=storageKey;
 }catch{toast('임시 목록을 불러올 수 없습니다.')}
 finally{if(seq===revision)document.body.inert=false}
 if(seq!==revision)return;
 warning='';resetFilter();back();
}
async function runOnWhatsApp(action,name=''){
 const tab=await activeTab();
 if(app!=='wa'||tab?.id!==tabId||!canAccess(tab))return {error:'wrong'};
 try{
  const [res]=await execute({
   target:{tabId:tab.id},func:visibleChats,args:[action,name]
  });
  return res?.result||{error:'unknown'};
 }catch{return {error:'wrong'}}
}
function merge(names,lang='auto'){
 const known=new Map(state.people.map(p=>[p.name,p]));
 let added=0,skipped=0;
 for(const value of names){
  const name=norm(value);
  if(!name)continue;
  if(known.has(name)||name.length>150||/[\r\n]/.test(name)){skipped++;continue}
  const p={id:crypto.randomUUID(),name,alias:name,title:'',sent:false,
   lang:lang==='auto'?(/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(name)||app==='ka'?'KO':'PT'):lang};
  known.set(name,p);state.people.push(p);added++;
 }
 save();resetFilter();warning='';render();toast(`${added}명 추가 · ${skipped}명 중복 또는 제외`);
}
let running=null;
watch((message,sender,reply)=>{
 if(message?.type!=='cf-progress'||message.token!==running?.token||!running)return;
 const valid=!running.cancelled && sender.tab?.id===tabId && app==='wa' && sender.frameId===0;
 if(valid && running.mode==='scan' && $('#scanProgress')){
  const {covered,total}=message;
  $('#scanProgress').value=total?covered/total:0;
  $('#scanStatus').textContent=total?'목록 확인 중 · '+covered+' / '+total+'행':'연락처 목록을 여는 중…';
 }
 reply(valid);
});
async function runDirectory(mode,person){
 if(running)return {error:'cancelled'};
 const job={token:crypto.randomUUID(),mode};
 if(person){job.name=person.name;job.index=person.index;job.self=person.self===true;job.owner=state.directory?.owner}
 const run={...job,cancelled:false};
 running=run;
 try{
  const tab=await activeTab();
  if(app!=='wa'||tab?.id!==tabId||!canAccess(tab))return {error:'wrong'};
  const [response]=await execute({
   target:{tabId:tab.id},func:directoryTask,args:[job]
  });
  if(run.cancelled||tabId!==tab.id||app!=='wa')return {error:'cancelled'};
  return response?.result||{error:'directory'};
 }catch{return {error:'wrong'}}
 finally{if(running===run)running=null}
}
function applyDirectory(result){
 if(state.directory?.owner&&result.selfName!==state.directory.owner)state=blank();
 // Reuse edits and queue entries only when names are unambiguous in both lists.
 const counts=new Map(),previous=new Map(),ordinal=new Map();
 for(const item of result.people)counts.set(item.name,(counts.get(item.name)||0)+1);
 for(const p of state.people)if(!p.self)previous.set(p.name,previous.has(p.name)?null:p);
 const people=result.people.map(({name,index})=>{
  const ambiguous=counts.get(name)>1;
  const old=previous.get(name);
  const reusable=!ambiguous&&old&&!old.ambiguous;
  const entry=reusable?{...old}:{id:crypto.randomUUID(),name,alias:name,title:'',sent:false,lang:/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(name)?'KO':'PT'};
  ordinal.set(name,(ordinal.get(name)||0)+1);
  return {...entry,index,ambiguous,occurrence:ordinal.get(name)};
 });
 if(result.selfName){
  const name=result.selfName;
  const old=state.people.find(p=>p.self&&p.name===name);
  people.unshift(old||{id:crypto.randomUUID(),self:true,name,alias:name.replace(/^@(?=.)/,''),title:'',sent:false,lang:'KO'});
 }
 const valid=new Set(people.map(p=>p.id));
 const queue=state.queue.filter(id=>valid.has(id));
 const drafts=Object.fromEntries(Object.entries(state.drafts).filter(([id])=>valid.has(id)));
 const {previousList:prior,...present}=state;
 const previousList=state.directory?prior:state.people.length?present:null;
 const report={owner:result.selfName,total:result.total,other:result.other,skip:result.skip,count:people.length,ambiguous:people.filter(p=>p.ambiguous).length};
 state={people,queue,drafts,previousList,directory:report,common:state.common||''};
 save();resetFilter();warning='';ready=true;back();
 toast('개인 연락처 '+people.length+'명 · 끝까지 확인했습니다.');
}
async function collectAll(){
 if(running)return;
 const version=revision;
 dialog('개인 연락처 불러오기',`<p id="scanStatus" role="status">WhatsApp 연결 중…</p>
 <progress id="scanProgress" max="1" value="0"></progress>
 <small>‘새 대화’의 개인 연락처를 끝까지 확인합니다. 완료될 때까지 오른쪽 화면을 그대로 두세요. 대화방은 열지 않습니다.</small>
 <button id="cancelScan">중지</button>`);
 const cancel=()=>{
  if(running?.mode==='scan')running.cancelled=true;
  if($('#cancelScan')){$('#cancelScan').disabled=true;$('#scanStatus').textContent='중지하는 중…'}
 };
 $('#close').onclick=$('#cancelScan').onclick=cancel;
 modal.oncancel=e=>{e.preventDefault();cancel()};
 try{
  const result=await runDirectory('scan');
  if(version!==revision)return;
  if($('#scanProgress'))modal.close();
  if(result.error){
   warning=messages[result.error]||messages.directory;ready=result.error!=='wrong';render();return;
  }
  applyDirectory(result);
  return true;
 }finally{modal.oncancel=null}
}
function summary(){
 const d=state.directory;
 if(!d)return '‘새 대화’에서 본인과 개인 연락처를 불러옵니다. 단체방은 제외합니다.';
 if(!d.owner)return '한 명씩 보내기와 명단 저장을 사용하려면 연락처를 새로고침하세요.';
 return `개인 ${state.people.length}명`+(state.people.some(p=>p.self)?' (본인 포함)':'')+
  (d.other?` · 미확인 ${d.other}개 제외`:'')+(d.ambiguous?` · 동명이인 ${d.ambiguous}명 직접 확인`:'');
}
function render(){
 const wa=app==='wa',n=state.people.length;
 document.documentElement.dataset.messenger=app;
 $('#wa').setAttribute('aria-pressed',wa);$('#ka').setAttribute('aria-pressed',!wa);
 $('#load').innerHTML=wa?icon(n?'reload':'download')+(state.directory?'개인 연락처 새로고침':'개인 연락처 전체 불러오기'):icon('download')+'PC 카카오톡 친구 가져오기';
 $('#filter').hidden=!wa;
 $('#kakaoTools').hidden=wa;
 $('#kaNative').hidden=wa||!supportsNative();
 $('#openAuto').checked=!wa&&state.autoOpen!==false;
 $('#profile').textContent=state.people.some(p=>p.self)?'내 프로필 확인':'＋ 나와의 채팅';

 if(!wa&&supportsNative())checkKakao();
 $('#help').textContent=warning||(wa?summary():state.kakao?'이름 아래 원본과 비교하세요. 연필 버튼으로 이름을 수정할 수 있습니다.':'PC 카카오톡에서 친구 탭을 열고 창을 최소화하지 마세요.');
 $('#help').className=warning?'notice warn':'hint';
 $('#connect').hidden=!wa||ready;
 $('#rosters').hidden=!wa;
 $('#searchBox').hidden=$('#selection').hidden=!n;
 renderRows();
}
function avatar(p){
 return `<span class="avatar ${p.lang}">${esc(Array.from(p.alias)[0].toUpperCase())}</span>`;
}
function renderRows(){
 const q=lower($('#q').value),lang=app==='wa'?$('#filter').value:'',chosen=new Set(state.queue);
 const review=app==='ka'&&state.kakao&&$('#reviewOnly').checked;
 $('#kaReview').hidden=!state.kakao;
 if(state.kakao)$('#kaReview span').textContent='검토 필요 '+state.people.filter(p=>p.review).length+'명';
 shown=state.people.filter(p=>(!justSelf||p.self)&&(!review||p.review)&&(!lang||p.lang===lang)&&lower([p.name,p.alias,p.title,p.self?'나 본인 나에게':''].join(' ')).includes(q));
 selfFilter();
 const selectable=shown.filter(p=>!p.missing);
 const checked=shown.filter(p=>chosen.has(p.id)).length;
 $('#all').checked=!!checked&&checked===selectable.length;$('#all').disabled=!selectable.length;
 $('#all').indeterminate=!!checked&&checked!==selectable.length;
 $('#allText').textContent=(q||lang||review||justSelf?'검색 결과 선택':'전체 선택')+' · '+shown.length;
 $('#clear').disabled=!chosen.size;
 const list=$('#list');
 if(!state.people.length){
  list.innerHTML=`<div class="empty">${$('#art').innerHTML}<h2>보낼 사람을 골라 보세요</h2><p>${app==='wa'?'개인 연락처를 불러온 뒤 보낼 사람을 체크하세요.':'친구를 불러오거나 이름을 직접 입력한 뒤 보낼 사람을 체크하세요.'}</p>
  <div class="line"><button class="text" id="manual">이름 직접 입력</button></div></div>`;
  $('#manual').onclick=addNames;
 }else{
  list.innerHTML=shown.map(p=>`<div class="line entry">
  <label class="line grow"><input type="checkbox" data-id="${p.id}" ${p.missing?'disabled':''} ${chosen.has(p.id)?'checked':''}>${p.strip?'':avatar(p)}
  ${p.strip?`<span class="grow"><strong>${esc(display(p))}</strong>${nameStrip(p)}<small class="${p.review?'review':''}">${p.self?'내 프로필':'#'+p.position}${p.review?p.sameName?' · 동명이인 확인':' · 이름 확인 필요':p.sent?' · ✓ 발송 확인':esc([p.alias!==p.name?p.alias:'',p.title].filter(Boolean).map(s=>' · '+s).join(''))}</small></span></label>`:`
  <span class="grow"><strong>${esc(display(p))}</strong><small class="${p.sent?'sent':''}">${p.sent?(p.submitted?'✓ 전송 요청':'✓ 발송 확인'):p.self?'나에게 메시지 보내기':p.ambiguous?'동명이인 '+p.occurrence+' · 직접 확인':esc([p.alias!==p.name?p.alias:'',p.title].filter(Boolean).join(' ')||(app==='wa'?langName(p.lang):'직접 추가'))}</small></span></label>
  `}
  <button class="badge" data-edit="${p.id}" title="이름과 호칭 편집" aria-label="${esc(p.name)} 이름과 호칭 편집">${app==='wa'?p.lang+' ':''}${icon('edit')}</button></div>`).join('')||'<div class="empty"><p>일치하는 이름이 없습니다.</p><button id="unfilter">필터 지우기</button></div>';
  if($('#unfilter'))$('#unfilter').onclick=()=>{resetFilter();renderRows()};
 }
 showSelection();
 const left=pending().length;
 $('#saveRoster').disabled=!chosen.size;
 updateBatchControls(pending());
 $('#number').innerHTML=`<b>${chosen.size}</b>명 선택${chosen.size>left?`<small>대기 ${left}명 · 완료 ${chosen.size-left}명</small>`:''}`;
 $('#start').disabled=!left;
 $('#start').innerHTML=(left&&left<chosen.size?'계속 확인':'한 명씩 확인')+icon('right');
}
function check(ids,value){
 const picked=new Set(state.queue);
 for(const id of ids)value?picked.add(id):picked.delete(id);
 state.queue=Array.from(picked);save();renderRows();
}
const display=p=>(p.self?'나 (본인) · ':'')+p.name;
async function openRosters(saving){
 if(app!=='wa'||running)return;
 if(saving&&(!state.directory?.owner||!queuePeople().every(eligible))){
  return toast('새로고침한 연락처에서 동명이인과 직접 입력한 이름을 제외하고 선택하세요.');
 }
 if(!saving&&!state.directory?.owner&&!(await collectAll()))return;
 const owner=state.directory?.owner,version=revision;
 if(!owner)return toast('본인 정보를 확인할 수 없습니다. 연락처를 다시 불러오세요.');
 let lists;
 try{lists=await rosters(owner)}catch{return toast('저장한 명단을 읽을 수 없습니다.')}
 if(version!==revision||owner!==state.directory?.owner||modal.open)return;
 const valid=()=>version===revision&&owner===state.directory?.owner&&modal.open;
 if(saving){
  const people=queuePeople();
  if(!people.length||!people.every(eligible))return;
  dialog('선택 명단 저장',`<label class="field">명단 이름<input autofocus id="rosterName" maxlength="60" placeholder="예) 연말 인사"></label>
   <strong>선택 순서대로 ${people.length}명</strong><div class="names">${people.map(p=>esc(display(p))).join('\n')}</div>
   <small>본인 표시 이름과 명단의 이름·호칭·언어를 이 PC의 앱 저장소에 저장합니다. 앱을 닫아도 유지됩니다.</small>
   <button class="primary" id="storeList">명단 저장</button>`);
  $('#storeList').onclick=()=>{
   const title=norm($('#rosterName').value);
   if(!title)return error('명단 이름을 입력하세요.');
   const old=lists.find(l=>lower(l.title)===lower(title));
   const write=async()=>{
    if(version!==revision||owner!==state.directory?.owner)return;
    try{await storeRoster(owner,title,people,old?.key)}
    catch{if($('#storeList'))$('#storeList').disabled=false;return error('명단을 저장하지 못했습니다. 저장 공간을 확인하세요.')}
    if(version===revision){if(modal.open)modal.close();toast(title+' · '+people.length+'명 저장했습니다.')}
   };
   if(old)confirmChange('명단 업데이트',title+' 명단을 지금 선택한 '+people.length+'명으로 바꿀까요?','업데이트',write);
   else{$('#storeList').disabled=true;write()}
  };
  return;
 }
 function show(){
  dialog('저장한 명단',lists.length?`<small>명단을 선택해 현재 연락처와 대조하세요. 이름이 바뀐 사람은 다시 선택해야 합니다.</small>`+
   lists.map((l,i)=>`<button class="roster" data-roster="${i}"><span>${esc(l.title)}</span><small>${l.members.length}명 ›</small></button>`).join(''):
   '<p>저장한 명단이 없습니다. 연락처를 체크한 후 ‘선택 명단 저장’을 누르세요.</p>');
  $$('[data-roster]').forEach(b=>b.onclick=()=>review(lists[Number(b.dataset.roster)]));
 }
 function review(list){
  const {matched,missing}=matchRoster(list,state.people,owner);
  const previous=matched.filter(({person:p})=>p.sent||Object.hasOwn(state.drafts,p.id)).length;
  dialog(list.title,`<div class="spread"><button class="text" id="allRosters">‹ 명단 목록</button><button id="deleteRoster" class="text danger">명단 삭제</button></div>
   <strong>확인된 연락처 ${matched.length}명</strong>
   <div class="names">${matched.map(({person})=>esc(display(person))).join('\n')||'일치하는 사람이 없습니다.'}</div>
   ${missing.length?`<p class="notice warn">동명이인 또는 찾을 수 없어 제외한 ${missing.length}명<br>${esc(missing.join(', '))}</p>`:''}
   <small>표시 이름으로 대조합니다. 현재 선택을 바꾸고 명단에 저장된 이름·호칭·언어를 적용합니다.</small>
   ${previous?`<p class="notice warn">${previous}명의 기존 초안과 발송 표시를 초기화해 새로 시작합니다.</p>`:''}
   <button class="primary" id="applyRoster" ${matched.length?'':'disabled'}>${matched.length}명 새로 선택</button>`);
  $('#allRosters').onclick=show;
  $('#applyRoster').onclick=()=>{
   if(!valid()||!matched.length)return;
   state.common='';
   state.queue=matched.map(({person:p,member:m})=>{
    Object.assign(p,{alias:m.alias,title:m.title,lang:m.lang,sent:false});
    delete state.drafts[p.id];
    return p.id;
   });
   save();modal.close();resetFilter();back();toast(matched.length+'명 선택 · 언어별 문구를 작성하거나 한 명씩 확인하세요.');
  };
  $('#deleteRoster').onclick=()=>confirmChange('명단 삭제',list.title+' 명단만 삭제할까요? 현재 연락처와 선택은 유지됩니다.','삭제',async()=>{
   try{await removeRoster(list.key)}catch{return error('명단을 삭제하지 못했습니다.')}
   if(version===revision){lists=lists.filter(l=>l!==list);show()}
  });
 }
 show();
}
$('#batch').onclick=batchEditor;
$('#saveRoster').onclick=()=>openRosters(true);
$('#loadRoster').onclick=()=>openRosters(false);
function nameStrip(p){
 return p.strip?`<img class="nameStrip" alt="카카오톡 원본 이름" src="data:image/png;base64,${p.strip}">`:'';
}
const kaCount=()=>state.friendCount||Math.max(1,...state.people.map(p=>p.position||0));
async function checkKakao(){
 const el=$('#kaLink');
 el.textContent='PC 연결 확인 중…';
 try{
  await nativeCall({action:'ping'});
  el.textContent='PC 연결됨 · 채팅을 열면 읽음으로 표시될 수 있습니다.';
  el.className='sent';
 }catch{el.textContent='카카오톡 친구 탭과 한국어 문자 인식 기능을 확인하세요.';el.className='review'}
}
$('#openAuto').onchange=()=>{state.autoOpen=$('#openAuto').checked;save()};
$('#profile').onclick=async()=>{
 const rev=revision;
 const btn=$('#profile');btn.disabled=true;
 try{
  const {profile}=await nativeCall({action:'profile',count:kaCount()});
  if(rev!==revision||app!=='ka')return;
  const [p]=parseKakao(JSON.stringify({format:'CF-KAKAO-1',count:1,entries:[profile]}));
  const prior=state.people.find(person=>person.self);
  dialog('내 프로필 확인',`<p class="hint">카카오톡 친구 탭 맨 위에 있는 본인 이름과 비교하세요.</p>
   ${nameStrip(p)}<label class="field">카카오톡 표시 이름<input id="myName" maxlength="150" value="${esc(p.name)}"></label>
   <label class="field">인사말에 쓸 이름<input id="myAlias" maxlength="150" placeholder="비우면 표시 이름 사용" value="${esc(prior?.alias||'')}"></label>
   <button class="primary" id="myApply">내 프로필로 확인</button>`);
  $('#myApply').onclick=()=>{
   const name=norm($('#myName').value);if(!name)return error('표시 이름을 확인하세요.');
   const me={...p,name,alias:norm($('#myAlias').value)||name,self:true,position:0,review:false};
   if(prior){
    state.queue=state.queue.filter(id=>id!==prior.id);
    delete state.drafts[prior.id];
   }
   state.people=[me,...state.people.filter(x=>!x.self)];
   modal.close();resetFilter();save();back();
  };
 }catch(e){toast(e.message)}finally{btn.disabled=false}
};
function importKakao(){
 if(app!=='ka')return;
 dialog('PC 카카오톡 친구 가져오기',`
 ${supportsNative()?`<p>PC 카카오톡 친구 탭을 열고 친구 수를 맞춰 주세요.</p>
 <label class="field">친구 수 (본인 제외)<input type="number" min="1" max="1000" id="kaCount" value="${state.people.some(p=>p.position>0)?kaCount():''}"></label>
 <button id="kaScan" class="primary">자동으로 읽기</button><small id="kaRunStatus" role="status"></small>`:''}
 <details ${supportsNative()?'':'open'}><summary>이전 보조 프로그램에서 붙여넣기</summary>
 <textarea id="kaPaste" rows="2" placeholder="여기에 Ctrl+V" aria-label="친구 명단 붙여넣기"></textarea></details>
 <small>이름과 원본 이름 조각만 앱 메모리에 보관합니다. 이전 목록은 목록 관리에서 되돌릴 수 있습니다.</small>
 <div id="kaSummary" class="notice" hidden></div><button id="kaApply" class="primary" disabled>가져오기</button>`);
 detectCount();
 const field=$('#kaPaste'),apply=$('#kaApply'),summary=$('#kaSummary');
 let people=null,controller;
 const showResult=text=>{
  apply.disabled=true;summary.hidden=true;people=null;
  try{
   people=parseKakao(text);
   const old=new Map();
   for(const p of state.people)if(p.strip&&!p.self)old.set(p.strip,old.has(p.strip)?null:p);
   for(const p of people){
    const saved=old.get(p.strip);
    if(saved&&!saved.missing&&p.position===saved.position)
     Object.assign(p,{name:saved.name,alias:saved.alias,title:saved.title,lang:saved.lang,review:saved.review,missing:false,sameName:saved.sameName});
   }
   $('#error').textContent='';
   summary.textContent='총 '+people.length+'명 · 검토 필요 '+people.filter(p=>p.review).length+'명 · 빈 이름 '+people.filter(p=>p.missing).length+'명';
   summary.hidden=false;apply.textContent=people.length+'명 가져오기';apply.disabled=false;
  }catch(err){error(err.message)}
 };
 field.onbeforeinput=e=>e.preventDefault();
 field.onpaste=e=>{e.preventDefault();showResult(e.clipboardData.getData('text/plain'))};
 if($('#kaScan')){
  modal.addEventListener('close',()=>controller?.abort(),{once:true});
  $('#kaScan').onclick=async()=>{
   if(controller){controller.abort();return}
   const count=Number($('#kaCount').value);
   if(!Number.isInteger(count)||count<1||count>1000)return error('친구 수는 1~1000명 사이로 입력하세요.');
   const status=$('#kaRunStatus'),btn=$('#kaScan');
   const active=()=>status.isConnected&&modal.open;
   controller=new AbortController();
   field.disabled=apply.disabled=$('#kaCount').disabled=true;summary.hidden=true;
   $('#error').textContent='';btn.textContent='중지';status.textContent='PC 연결 중…';
   try{
    const result=await nativeCall({action:'scan',count},s=>status.textContent=s,controller.signal);
    if(active()){status.textContent='목록 끝까지 확인했습니다.';showResult(JSON.stringify({format:'CF-KAKAO-1',count,entries:result.rows}))}
   }catch(e){if(active())status.textContent=e.message}
   finally{controller=null;if(active()){btn.textContent='다시 읽기';field.disabled=$('#kaCount').disabled=false}}
  };
 }
 apply.onclick=async()=>{
  if(!people||app!=='ka'||!modal.open||apply.disabled)return;
  apply.disabled=true;
  const {previousList,...present}=state;
  const next={...blank(),people:[...state.people.filter(p=>p.self),...people],friendCount:people.length,autoOpen:state.autoOpen!==false,kakao:true,previousList:state.people.length?present:previousList||null};
  const version=revision;
  try{
   await storeChain;
   if(version!==revision||app!=='ka'||!modal.open)return;
   await session.set({ka:next});
  }catch{apply.disabled=false;return error('임시 저장 공간이 부족합니다. 기존 목록은 유지했습니다.')}
  if(version!==revision||app!=='ka')return;
  state=next;modal.close();resetFilter();back();toast(people.length+'명 가져왔습니다. 선택한 친구는 없습니다.');
 };
}
function addNames(){
 dialog('이름 추가',`<label class="field">한 줄에 한 명씩<textarea autofocus id="names" rows="7" placeholder="김민수&#10;Maria Silva"></textarea></label>
 ${app==='wa'?`<label class="field">메시지 언어<select id="defaultLang"><option value="auto">${app==='wa'?'한글 이름은 KO, 나머지는 PT':'기본 한국어'}</option><option value="KO">한국어</option><option value="PT">포르투갈어</option></select></label>`:''}
 <p class="hint">이름은 현재 앱 메모리에만 보관합니다. 같은 이름은 한 번만 추가됩니다.</p>
 <button class="primary" id="merge">목록에 추가</button>`);
 $('#merge').onclick=()=>{
  if(!$('#names').value.trim())return error('이름을 입력해 주세요.');
  const raw=$('#names').value.split(/\r?\n/),lang=app==='wa'?$('#defaultLang').value:'KO';
  modal.close();merge(raw,lang);
 };
}
function edit(p){
 dialog('받는 사람 설정',`<p class="notice">${app==='wa'?'WhatsApp에 표시된 이름':'카카오톡 이름'} · <b>${esc(p.name)}</b></p>
 ${p.strip?`<label class="field">카카오톡 원본 이름${nameStrip(p)}<input id="correct" maxlength="150" value="${p.missing?'':esc(p.name)}"></label>`:''}
 <label class="field">메시지에 쓸 이름<input id="alias" maxlength="150" value="${esc(p.alias)}"></label>
 <label class="field">호칭 (선택)<input id="title" maxlength="60" value="${esc(p.title)}" placeholder="${app==='wa'?'사장님, 선생님, Sra.':'사장님, 선생님'}"></label>
 ${app==='wa'?`<label class="field">언어${language(p.lang)}</label>`:''}
 ${p.sent?'<button id="undo">발송 확인 취소</button>':''}
 <div class="spread"><button id="delete" class="plain danger">목록에서 삭제</button><button class="primary" id="savePerson">저장</button></div>`);
 $('#delete').onclick=()=>confirmChange('목록에서 삭제',p.name+' 님을 앱 목록에서 지울까요?','삭제',()=>{
  state.people=state.people.filter(x=>x!==p);delete state.drafts[p.id];check([p.id],false);render();
  if(selected===p.id)back();
 });
 if($('#undo'))$('#undo').onclick=()=>{p.sent=false;save();modal.close();renderRows()};
 $('#savePerson').onclick=()=>{
  if(p.strip){
   const corrected=norm($('#correct').value);
   if(!corrected)return error('원본 이름을 확인하세요.');
   if($('#alias').value===p.name||p.missing&&$('#alias').value==='?')$('#alias').value=corrected;
   if(!norm($('#alias').value))return error('문구에 쓸 이름을 입력하세요.');
   p.name=corrected;p.review=false;p.missing=false;
  }
  const alias=norm($('#alias').value);
  if(!alias)return error('이름을 입력해 주세요.');
  const oldLang=p.lang;
  p.alias=alias;p.title=norm($('#title').value);p.lang=app==='wa'?$('#language').value:'KO';
  if(oldLang!==p.lang)delete state.drafts[p.id];
  save();modal.close();renderRows();
  if(selected===p.id)compose(p);
 };
}

function editor(){
 const active=selected?contact(selected):null;
 const model={...templates};
 function show(lang){
  dialog('메시지 문구',`${app==='wa'?`<label class="field">언어${language(lang)}</label>`:''}
   <label class="field">기본 문구<textarea autofocus id="template" rows="7" maxlength="12000">${esc(model[lang])}</textarea></label>
   <div class="line"><small>삽입</small><button class="token" data-token="nome">이름</button><button class="token" data-token="tratamento">호칭</button></div>
   <small>카드나 영상 링크는 문구 아래에 붙여 넣으세요. 문구는 이 앱에 저장되며, 따로 편집한 개인별 초안은 유지됩니다.</small>
   <div class="spread"><button class="text" id="default">기본값 복원</button><button id="saveTemplate" class="primary">저장</button></div>`);
  const area=$('#template');
  area.oninput=()=>model[lang]=area.value;
  if(app==='wa')$('#language').onchange=e=>show(e.target.value);
  $$('.token').forEach(btn=>btn.onclick=()=>{
   area.setRangeText('{'+btn.dataset.token+'}',area.selectionStart,area.selectionEnd,'end');
   area.oninput();area.focus();
  });
  $('#default').onclick=()=>{area.value=msgDefaults[lang];area.oninput()};
  $('#saveTemplate').onclick=async()=>{
   if(app==='ka'&&!model.KO.trim())return error('문구를 입력하세요.');
   if(app==='wa'&&(!model.KO.trim()||!model.PT.trim()))return error('두 언어의 문구를 모두 입력해 주세요.');
   try{await local.set({templates:model})}catch{return error('문구를 저장할 수 없습니다.')}
   templates=model;modal.close();
   if(selected&&active===contact(selected))compose(active);
   toast('문구를 저장했습니다.');
  };
 }
 show(active?.lang||'KO');
}
function manage(){
 dialog('목록 관리',`<p class="notice">${app==='wa'?'WhatsApp · 현재 탭':'카카오톡'} · ${state.people.length}명<br>현재 연락처와 발송 기록은 임시 보관합니다. 직접 저장한 명단과 기본 문구는 앱을 닫아도 이 PC의 앱 저장소에 남습니다.</p>
 ${state.previousList?'<button id="previous">이전 목록으로 전환</button>':''}
 <button id="paste">이름 목록 붙여넣기</button>
 <button id="reset">발송 확인 모두 초기화</button>
 <button class="danger" id="wipe">이 목록과 초안 삭제</button>
 <div class="card stack"><div class="spread"><strong id="updateVersion"></strong><button id="updateNow" class="text">업데이트 확인</button></div><small role="status" id="updateStatus"></small></div>
 <details><summary>사용 방법과 주의사항</summary><p class="hint">WhatsApp Web 또는 PC 카카오톡의 친구 탭을 열어 두세요. 채팅 제목만으로 개인과 단체, 같은 이름을 모두 구별할 수 없습니다. 전송 전에 대화 상대를 확인하세요. 대화를 열면 읽음 상태가 바뀔 수 있습니다. 계정을 전환하기 전에는 목록을 삭제하세요. 보내기를 누를 때마다 현재 한 사람에게만 전송을 요청합니다.</p></details>`);
 updateInfo();
 $('#updateNow').onclick=checkUpdate;
 if($('#previous'))$('#previous').onclick=()=>{const {previousList,...now}=state;state={...previousList,previousList:now};modal.close();warning='';resetFilter();save();back()};
 $('#paste').onclick=()=>{back();addNames()};
 $('#reset').onclick=()=>confirmChange('발송 확인 초기화','이 목록 전체를 다시 발송 대기 상태로 바꿀까요?','초기화',()=>{
  state.people.forEach(p=>{p.sent=false;delete p.submitted});save();back();
 });
 $('#wipe').onclick=()=>confirmChange('목록 삭제','현재 목록의 이름, 선택, 초안과 발송 기록을 모두 지울까요?','삭제',()=>{
  state=blank();save();warning='';resetFilter();back();
 });
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);return true}catch{return false}
}
function compose(p,openOnEntry=false){
 releaseKakao();
 if(!p||p.sent)return back();
 if(state.common&&!state.common[p.lang]?.trim()&&!personFiles(p).length){back();batchEditor();return}
 selected=p.id;
 const wa=app==='wa';
 const kaChat=!wa&&supportsNative()&&p.strip&&!p.missing&&!p.sameName&&
  (p.self||state.people.filter(x=>x.name===p.name&&!x.self).length===1);
 const kaDirect=kaChat&&!p.review&&(p.self?p.position===0:p.position>0&&p.name!=='나에게');
 const direct=wa?eligible(p)&&!!state.directory?.owner:!!kaDirect;
 const total=state.queue.length,left=pending().length;
 $('#book').hidden=$('#pickFooter').hidden=true;
 $('#compose').hidden=$('#sendFooter').hidden=false;
 $('#done').hidden=direct;
 $('#sendOne').hidden=!direct;
 $('#sendOne').disabled=true;
 $('#sendOne').onclick=null;
 $('#skip').hidden=left<=1;
 $('#done span').textContent=left>1?'보냈어요 · 다음':'보냈어요 · 완료';
 $('#compose').innerHTML=`<div class="spread top"><button class="plain" id="return">${icon('back')} 목록</button><span>${total-left} / ${total}명 완료</span></div>
 <div class="track"><div style="width:${100*(total-left)/total}%"></div></div>
 <div class="stack">
 <div class="card stack">
  <div class="line">${avatar(p)}<div class="grow"><h2>${esc(display(p))}</h2><small>${wa?'WhatsApp · '+langName(p.lang):'KakaoTalk'}</small></div>
  <button class="badge" id="settings" aria-label="이름과 호칭 편집">${app==='wa'?p.lang+' ':''}${icon('edit')}</button></div>
  <label class="field">보낼 메시지<textarea id="out" rows="6" maxlength="16000"></textarea></label>
  <div class="spread"><button id="revert" class="text">문구 초기화</button><button id="copyMsg" class="light">${icon('copy')} 문구 복사</button></div>
 </div>
 ${!wa&&p.strip?`<div class="card"><small>카카오톡 원본 이름</small>${nameStrip(p)}</div>`:''}
 <div class="notice" id="feedback" role="status"></div>
 ${direct?`<button class="light" id="recheck" hidden>채팅 다시 확인</button>
 <small>보내기를 누르면 현재 한 사람에게만 전송을 요청합니다. 채팅을 열면 읽음으로 표시될 수 있습니다.${kaDirect?' 카카오톡은 최대 4,000자입니다.':''}</small>
 <details><summary>직접 전송한 경우</summary><div class="line"><button class="light" id="confirmManual">이미 보냈어요 · 완료 처리</button></div></details>`
 :`${wa&&!p.ambiguous?`<button id="openChat" class="primary">${icon('wa')} 채팅 열고 문구 복사</button>`:''}
 ${kaChat?'<button id="kaChat" class="primary">카카오톡 채팅방 열기</button>':''}
 <button id="copyName">${icon('search')} 검색용 이름 복사</button>
 <p class="hint">상대를 확인한 뒤 채팅창에서 Ctrl+V로 붙여 넣고 직접 보내세요.</p>`}
 </div>`;
 const area=$('#out'),feedback=$('#feedback'),btn=$('#openChat');
 const tell=(msg,tone='')=>{feedback.textContent=msg;feedback.className='notice '+tone};
 area.value=draftFor(p);
 showSelection(p,area);
 area.oninput=()=>{state.drafts[p.id]=area.value;save()};
 $('#revert').onclick=()=>{area.value=message(p);delete state.drafts[p.id];save();area.dispatchEvent(new Event('change'))};
 $('#return').onclick=back;
 $('#settings').onclick=()=>edit(p);
 $('main').scrollTop=0;
 if(kaDirect){
  bindKakaoDelivery(p,area,tell,left,openOnEntry);
 }else if(direct){
  bindDelivery(p,area,tell,left);
 }else{
  tell(wa?(p.ambiguous?messages.duplicate:'자동 전송 대상이 아닙니다. 연락처를 새로고침하거나 직접 전송하세요.'):kaChat?'채팅방만 엽니다. 메시지는 입력하거나 보내지 않습니다.':p.sameName?messages.duplicate:'카카오톡에서 이름을 검색해 대화방을 직접 열어 주세요.');
  if(kaChat){
   const open=$('#kaChat');
   const launch=async()=>{
    if(open.disabled||!open.isConnected||app!=='ka'||selected!==p.id)return;
    const buttons=[open,$('#skip'),$('#done'),$('#return'),$('#settings'),$('#templates'),$('#options'),$('#copyName')];
    buttons.forEach(el=>el.disabled=true);
    tell('카카오톡 친구 위치와 원본 이름 확인 중…');
    try{
     const result=await nativeCall({action:'open',name:p.name,position:p.position,count:kaCount(),strip:p.strip},s=>tell(s));
     tell(result.opened?'채팅방 제목 일치 · '+(p.self?'나에게':p.name)+'\n문구는 앱에만 있습니다.':'채팅방 제목을 자동 확인하지 못했습니다. PC 카카오톡 화면을 확인하세요.',result.opened?'good':'warn');
    }catch(e){tell(e.message,'warn')}
    finally{buttons.forEach(el=>el.disabled=false)}
   };
   open.onclick=launch;
   if(p.review)tell('원본 이름을 대조하고 위의 편집 버튼으로 이름을 확인·저장하면 직접 전송할 수 있습니다.','warn');
  }
  $('#copyName').onclick=async()=>tell(await copy(p.name)?'이름을 복사했습니다. 검색 후 문구를 다시 복사하세요.':'복사할 수 없습니다.');
 }
 $('#copyMsg').onclick=async()=>{
  if(!area.value.trim())return toast('문구를 입력해 주세요.');
  const ok=await copy(area.value);
  if(!ok){area.focus();area.select()}
  toast(ok?'문구를 복사했습니다.':'선택한 문구를 Ctrl+C로 복사하세요.');
 };
 if(btn)btn.onclick=async()=>{
  if(!area.value.trim())return tell('문구를 입력해 주세요.','warn');
  btn.disabled=true;
  const value=area.value;
  const [copied,result]=await Promise.all([copy(value),runOnWhatsApp('open',p.name)]);
  btn.disabled=false;
  if(!btn.isConnected)return;
  const status=copied&&area.value===value?'문구를 복사했습니다.':'문구를 다시 복사하세요.';
  tell(status+' '+(result.opened?'대화 이름이 일치합니다. 상대를 확인한 뒤 붙여 넣고 보내세요.':messages[result.error]),result.opened&&copied?'good':'warn');
 };
 setupFileCopy(p);
}
function bindKakaoDelivery(p,area,tell,left,openOnEntry){
 const send=$('#sendOne'),retry=$('#recheck');
 const label=p.self?'나에게 보내기':left>1?'보내기 · 다음':'보내기 · 완료';
 const current=()=>area.isConnected&&app==='ka'&&contact(selected)===p&&!p.sent;
 const lock=value=>{
  for(const el of [area,$('#settings'),$('#return'),$('#skip'),$('#revert'),$('#templates'),$('#options'),$('#confirmManual'),$('#copyMsg'),$('#wa'),$('#ka')])el.disabled=value;
 };
 let submit=null;
 const valid=()=>area.value.trim()&&area.value.length<=4000;
 const refresh=()=>{if(current())send.disabled=!submit||!valid()};
 area.addEventListener('input',refresh);
 area.addEventListener('change',refresh);
 const fail=reason=>{
  if(!current())return;
  submit=null;send.disabled=true;send.textContent=label;
  retry.hidden=false;retry.textContent='채팅 다시 확인';
  tell(reason,'warn');
 };
 const uncertain='전송 여부가 불확실합니다. 카카오톡에서 결과를 확인하세요. 자동으로 다시 보내지 않습니다.';
 const open=async()=>{
  if(!current())return;
  releaseKakao();
  const controller=kaPort=new AbortController();
  retry.hidden=true;send.disabled=true;lock(true);
  tell('카카오톡에서 받는 사람과 빈 입력칸을 확인하고 있습니다…');
  try{
   const action=await prepareKakao({name:p.name,position:p.position,self:!!p.self,count:kaCount(),strip:p.strip},
    s=>tell(s),controller.signal,fail);
   if(!current()||controller.signal.aborted)return;
   submit=action;
   tell('채팅방 확인 · '+(p.self?'나에게':p.name)+'\n이름과 문구를 확인하세요.','good');
   refresh();
  }catch(e){fail(e.message)}
  finally{if(current())lock(false)}
 };
 retry.onclick=()=>{
  if(!p.uncertain)return open();
  confirmChange('전송 여부 확인','카카오톡에서 이전 메시지가 전송되지 않은 것을 확인했나요?','미전송 확인',()=>{
   if(current()){delete p.uncertain;save();open()}
  });
 };
 $('#confirmManual').onclick=()=>confirmChange('발송 완료 처리',display(p)+' 님에게 이미 보냈나요? 추가 전송 없이 다음으로 이동합니다.','완료 처리',()=>{
  if(current())advance(true);
 });
 send.textContent=label;
 send.onclick=async event=>{
  if(event.detail>1||!current()||!submit||send.disabled||!valid())return;
  const once=submit,text=area.value;
  submit=null;send.disabled=true;send.textContent='전송 중…';lock(true);
  send.blur();
  p.uncertain=true;
  try{
   await storeChain;
   await session.set({ka:structuredClone(state)});
  }catch{
   delete p.uncertain;releaseKakao();lock(false);
   return fail('진행 상태를 저장하지 못해 전송을 중단했습니다.');
  }
  if(!current())return;
  const result=await once(text);
  if(!current())return;
  lock(false);
  if(result.submitted)return advance(true,true);
  if(result.error){delete p.uncertain;save()}
  fail(result.error||uncertain);
 };
 if(p.uncertain)fail(uncertain);
 else if(openOnEntry&&state.autoOpen!==false)open();
 else{
  retry.hidden=false;retry.textContent='카카오톡 채팅방 열기';
  tell('채팅방과 입력칸을 확인하면 보내기 버튼이 켜집니다.');
 }
}
function bindDelivery(p,area,tell,left){
 const send=$('#sendOne'),retry=$('#recheck');
 const current=()=>app==='wa'&&selected===p.id&&contact(p.id)===p&&!p.sent&&area.isConnected;
 let token=null;
 const label=p.self?'나에게 보내기':left>1?'보내기 · 다음':'보내기 · 완료';
 const refresh=()=>{if(current())send.disabled=!token||!area.value.trim()||area.value.length>16000};
 area.addEventListener('input',refresh);
 area.addEventListener('change',refresh);
 const lock=value=>{
  for(const el of [area,$('#settings'),$('#return'),$('#skip'),$('#revert'),$('#templates'),$('#options'),$('#confirmManual'),$('#copyMsg')])el.disabled=value;
 };
 const fail=code=>{
  token=null;
  send.disabled=true;
  send.textContent=label;
  retry.hidden=false;
  tell(messages[code]||messages.unverified,'warn');
 };
 const open=async()=>{
  if(!current())return;
  retry.hidden=true;
  lock(true);
  send.disabled=true;
  send.textContent=label;
  tell('WhatsApp에서 받는 사람을 확인하고 있습니다…');
  const result=await runDirectory('open',p);
  if(!current())return;
  lock(false);
  if(!result.opened||!result.token)return fail(result.error);
  token=result.token;
  tell('채팅 이름 일치 · '+display(p)+'\n상대와 문구를 확인하세요.','good');
  refresh();
 };
 retry.onclick=()=>{
  if(p.uncertain)confirmChange('전송 여부 확인','WhatsApp에서 이전 메시지가 전송되지 않은 것을 확인했나요?','미전송 확인',()=>{
   if(current()){delete p.uncertain;save();open()}
  });
  else open();
 };
 $('#confirmManual').onclick=()=>confirmChange('발송 완료 처리',display(p)+' 님에게 이미 보냈나요? 메시지를 전송하지 않고 다음으로 이동합니다.','완료 처리',()=>{
  if(current())advance(true);
 });
 send.onclick=async event=>{
  if(!current()||send.disabled||!token||event.detail>1||!area.value.trim())return;
  const job={token,name:p.name,self:!!p.self,text:area.value};
  token=null;
  send.disabled=true;
  send.textContent='전송 중…';
  lock(true);
  let result;
  try{
   const tab=await activeTab();
   if(!current())return;
   if(tab?.id!==tabId||!canAccess(tab))result={error:'wrong'};
   else{
    // If the panel closes during the request, the next session must ask
    // for a manual check rather than offering an immediate second attempt.
    p.uncertain=true;save();
    const [res]=await execute({target:{tabId},func:sendOne,args:[job]});
    result=res?.result;
   }
  }catch{result={error:'uncertain'}}
  if(!current())return;
  lock(false);
  if(!result?.submitted){
   const code=result?.error||'uncertain';
   p.uncertain=code==='uncertain';save();
   return fail(code);
  }
  advance(true,true);
 };
 if(p.uncertain)fail('uncertain');
 else open();
}
function advance(sent,submitted=false){
 const p=contact(selected);
 if(!p||p.sent)return;
 if(sent){p.sent=true;p.submitted=submitted;delete p.uncertain;delete state.drafts[p.id]}
 else state.queue=state.queue.filter(id=>id!==p.id).concat(p.id);
 save();
 const next=pending()[0];
 if(next)compose(next,true);
 else{back();toast(submitted?'전송 요청을 마쳤습니다. 전달 여부는 '+(app==='ka'?'카카오톡':'WhatsApp')+'에서 확인하세요.':'선택한 사람의 발송 확인을 마쳤습니다.')}
}
$('#start').onclick=()=>startReview();
$('#skip').onclick=()=>advance(false);
$('#done').onclick=e=>{if(e.detail>=2)return;const p=contact(selected);if(p&&personFiles(p).length){confirmChange('직접 전송 확인',display(p)+' 님에게 파일과 문구를 직접 보냈나요?','완료 처리',()=>advance(true));}else advance(true)};
$('#all').onchange=e=>check(shown.filter(p=>!p.missing).map(p=>p.id),e.target.checked);
$('#clear').onclick=()=>check(state.queue,false);
$('#list').onchange=e=>{
 const id=e.target.dataset.id;
 if(!id)return;
 check([id],e.target.checked);
 $('#list input[data-id="'+id+'"]')?.focus({preventScroll:true});
};
$('#list').onclick=e=>{
 const id=e.target.closest('[data-edit]')?.dataset.edit;
 if(id)edit(contact(id));
};
$('#q').oninput=()=>{justSelf=false;renderRows()};
$('#filter').onchange=renderRows;
$('#templates').onclick=editor;
$('#options').onclick=manage;
$('#wa').onclick=()=>switchApp('wa');
$('#ka').onclick=()=>switchApp('ka');
$('#load').onclick=()=>app==='wa'?collectAll():importKakao();
$('#kaManual').onclick=addNames;
$('#reviewOnly').onchange=renderRows;
$('#add').onclick=addNames;
async function init(){

 const stored=await local.get('templates');
 if(stored.templates?.KO&&stored.templates?.PT)templates=stored.templates;
 await switchApp('wa',true);

}
init().catch(()=>{document.body.inert=false;toast('앱을 닫은 뒤 다시 실행해 주세요.')});

