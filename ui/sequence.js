// The only entry point is the explicit confirmation in the full review dialog.
// Never reuse an open chat, an expired ticket or a previous run's consent.
function sequenceProblem(p,text){
 if(p.uncertain)return '이전 전송 결과 확인 필요';
 if(personFiles(p).length)return attachmentNames(p);
 if(!['KO','PT'].includes(p.lang)||!text.trim())return app==='ka'?'문구 필요':'언어별 문구 필요';
 if(text.length>(app==='ka'?4000:16000))return '문구 길이 초과';
 if(p.ambiguous||p.sameName)return '동명이인 직접 확인';
 if(p.missing||p.review)return '원본 이름 확인 필요';
 if(app==='wa')return eligible(p)&&state.directory?.owner?'':'WhatsApp 연락처에서 다시 선택';
 if(!p.strip||(p.self?p.position!==0:!Number.isInteger(p.position)||p.position<=0||p.name==='나에게'))return '카카오톡 친구 목록에서 다시 선택';
 if(!p.self&&state.people.some(other=>other!==p&&!other.self&&other.name===p.name))return '동명이인 직접 확인';
 return '';
}
function reviewBatch(){
 const people=pending();
 if(!people.length||running||modal.open)return;
 const entries=people.map(p=>{
  const text=draftFor(p);
  return {p,text,lang:p.lang,name:p.name,problem:sequenceProblem(p,text)};
 });
 const blocked=entries.filter(e=>e.problem).length;
 const previewOnly=isPreview();
 const wa=app==='wa',label=wa?'WhatsApp':'카카오톡';
 dialog('전체 검토',`<div class="spread"><strong>${label} · ${entries.length}명</strong>${wa?`<small>${languageSummary(people)}</small>`:''}</div>
  <small>선택한 순서입니다. ${wa?'이름 옆 언어와':'받는 사람과'} 실제로 보낼 내용을 확인하세요.</small>
  <ol id="reviewRows">${entries.map(({p,text,lang,problem},i)=>`<li>
    <div class="spread"><strong>${i+1}. ${esc(display(p))}</strong>${wa?`<b>${lang==='KO'?'KO':'PT'}</b>`:''}</div>
    <p>${esc(text)||'문구 없음'}</p>${problem?`<small class="warn">${esc(problem)}</small>`:''}
   </li>`).join('')}</ol>
  ${people.some(p=>personFiles(p).length)?'<div class="notice warn">PC 파일이 있어 순차 발송을 사용할 수 없습니다. 한 명씩 확인에서 파일을 복사해 직접 보내세요.</div>':blocked?`<div class="notice warn">${blocked}명을 먼저 확인하거나 선택에서 제외하세요. 자동으로 건너뛰지 않습니다.</div>`:''}
  <button id="editBatch" class="light">${wa?'언어별':'공통'} 문구 수정</button>
  ${previewOnly?'<div class="notice">미리보기 전용 · 채팅방을 열거나 전송하지 않습니다.</div>':
    blocked?'':`<small>채팅방을 한 명씩 열고 전송을 요청합니다. 읽음 표시가 바뀔 수 있습니다. 문제가 생기면 멈추며 이미 요청한 전송은 취소할 수 없습니다.</small>
    <label class="line" id="consentLabel"><input type="checkbox" id="approveBatch">모든 받는 사람과 문구를 확인했습니다.</label>
    <button class="primary" id="runBatch" disabled>${people.length}명에게 순차 발송 시작</button>`}`);
 $('#editBatch').onclick=batchEditor;
 if(previewOnly||blocked)return;
 const approve=$('#approveBatch'),start=$('#runBatch');
 approve.onchange=()=>start.disabled=!approve.checked;
 start.onclick=()=>{
  if(!approve.checked||start.disabled||!start.isConnected||!modal.open||isPreview())return;
  start.disabled=true;
  runSequence(entries);
 };
}
$('#reviewBatch').onclick=reviewBatch;

async function runSequence(entries){
 const version=revision,initialState=state;
 let stopped=false,inFlight=false,completed=0,reason='',controller;
 const sameSession=()=>state===initialState&&revision===version&&!isPreview();
 dialog('순차 발송',`<progress id="scanProgress" max="${entries.length}" value="0"></progress>
   <strong id="currentPerson"></strong><div id="currentStatus" class="notice" role="status"></div>
   <button id="stopBatch">중지</button>`);
 const output=$('#currentStatus'),stop=$('#stopBatch');
 const tell=s=>output.textContent=s;
 function halt(){
  stopped=true;stop.disabled=true;
  if(inFlight)tell('현재 전송 결과를 확인한 뒤 멈춥니다.');
  else{
   if(running)running.cancelled=true;
   controller?.abort();
   tell('중지하는 중…');
  }
 }
 stop.onclick=$('#close').onclick=halt;
 modal.oncancel=e=>{e.preventDefault();halt()};
 const verify=({p,name,lang,text})=>{
  if(stopped||!sameSession()||!modal.open||!stop.isConnected||document.hidden)
   throw Error('발송을 중지했습니다.');
  if(pending()[0]!==p||p.name!==name||p.lang!==lang||draftFor(p)!==text||sequenceProblem(p,text))
   throw Error('명단이나 문구가 달라졌습니다. 다시 검토하세요.');
 };
 try{
  for(const entry of entries){
   verify(entry);
   const {p,text}=entry;
   $('#currentPerson').textContent=`${completed+1} / ${entries.length} · ${display(p)}${app==='wa'?' · '+p.lang:''}`;
   tell('채팅방과 받는 사람을 확인하고 있습니다…');
   let submit;
   if(app==='wa'){
    const open=await runDirectory('open',p);
    if(!open.opened||!open.token)throw Error(messages[open.error]||messages.unverified);
    submit=async()=>{
     const job={token:open.token,name:p.name,self:!!p.self,text};
     const [reply]=await execute({func:sendOne,args:[job]});
     return reply?.result;
    };
   }else{
    controller=new AbortController();
    const prepare=await prepareKakao({name:p.name,position:p.position,self:!!p.self,count:kaCount(),strip:p.strip},
      tell,controller.signal,halt);
    submit=()=>prepare(text);
   }
   await storeChain;
   verify(entry);
   // A stop after dispatch waits for this one result. No retries on ambiguity.
   inFlight=true;
   p.uncertain=true;save();
   tell('전송 요청 중…');
   const result=await submit();
   inFlight=false;
   if(result?.submitted!==true){
    const code=result?.error;
    if(code&&code!=='uncertain'&&code!=='unknown')delete p.uncertain;
    save();
    throw Error(p.uncertain?'전송 여부를 메신저에서 확인하세요.':messages[code]||(app==='ka'?code:messages.unverified));
   }
   p.sent=p.submitted=true;
   delete p.uncertain;delete state.drafts[p.id];save();
   controller?.abort();controller=null;
   $('#scanProgress').value=++completed;
   if(stopped)break;
   if(completed<entries.length){
    tell('전송을 요청했습니다. 다음 사람을 확인합니다.');
    await new Promise(resolve=>setTimeout(resolve,1000));
   }
  }
 }catch(e){reason=inFlight?'전송 여부를 메신저에서 확인하세요.':e.message}
 finally{
  controller?.abort();
  modal.oncancel=null;
  if(state===initialState&&revision===version){
   const next=entries[completed];
   renderRows();
   dialog(next?'순차 발송 중지':'순차 발송 완료',`<strong>${completed} / ${entries.length}명 전송 요청</strong>
    ${next?`<div class="notice warn">${esc(display(next.p))}부터 대기 중입니다.<br>${esc(reason||'사용자가 중지했습니다.')}</div>`:''}
    <small>실제 전달 여부는 메신저에서 확인하세요. 자동으로 다시 보내지 않습니다.</small>
    <button id="finishBatch" class="primary">목록으로</button>`);
   $('#finishBatch').onclick=()=>modal.close();
  }
 }
}
