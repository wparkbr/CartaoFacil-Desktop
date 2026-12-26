async function detectCount(){
 const input=$('#kaCount'),btn=$('#kaScan'),note=$('#kaRunStatus');
 if(!input||input.value)return;
 const controller=new AbortController();
 modal.addEventListener('close',()=>controller.abort(),{once:true});
 btn.disabled=true;
 note.textContent='친구 수 확인 중…';
 try{
  const {count}=await nativeCall({action:'count'},()=>{},controller.signal);
  if(count&&!input.value)input.value=count;
  note.textContent=count?'친구 탭에 표시된 숫자와 맞는지 확인하세요.':'자동 확인이 어려워요. 친구 수를 직접 입력하세요.';
 }catch(e){note.textContent=e.message}
 finally{btn.disabled=false}
}
function selfFilter(){
 const btn=$('#onlyMe');
 btn.hidden=!state.people.some(p=>p.self);
 btn.textContent=justSelf?'모두 보기':'나만 보기';
 btn.onclick=()=>{
  const self=!justSelf;
  resetFilter();
  justSelf=self;
  renderRows();
 };
}
function showSelection(person,area){
 const el=$('#sideInner');
 if(app!=='ka'){el.replaceChildren();return}
 const people=pending(),p=person||people[0];
 if(!p){
  el.innerHTML='<span class="caption">KAKAO TALK</span><h2>친구에게 맞춘 인사말 보내기</h2>'+
    [['친구 불러오기','PC 카카오톡에서 친구 탭을 열고, 왼쪽에서 본인을 제외한 친구 수를 입력하세요.'],
     ['받는 사람 선택','원본 이름을 비교하고 연필 버튼으로 이름과 호칭을 다듬으세요.'],
     ['공통 문구 작성','이름과 호칭이 들어간 문구를 한 명씩 또는 한꺼번에 확인하세요.']].map(([title,text],i)=>
      '<div class="tip"><b>'+(i+1)+'</b><div><strong>'+title+'</strong><small>'+text+'</small></div></div>').join('');
  return;
 }
 el.innerHTML='<span class="caption">KAKAO TALK　/　미리보기</span><h2>'+esc(display(p))+'</h2><div id="bubble"></div><small>선택한 사람 중 '+people.length+'명 대기 중</small><div id="selectedNames"></div>';
 const update=()=>{$('#bubble').textContent=area?.value??(draftFor(p)||'문구가 필요합니다.')};
 area?.addEventListener('input',update);area?.addEventListener('change',update);update();
 $('#selectedNames').innerHTML=people.slice(0,12).map(x=>'<span>'+esc(display(x))+'</span>').join('')+(people.length>12?'<span>외 '+(people.length-12)+'명</span>':'');
 if(!person){
  const edit=document.createElement('button');edit.className='primary';edit.textContent=state.common?'문구 수정':'공통 문구 작성';edit.onclick=batchEditor;el.append(edit);
 }
}
