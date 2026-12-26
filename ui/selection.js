function showSelection(person,area){
 const el=$('#sideInner');
 const wa=app==='wa';
 const people=pending(),p=person||people[0];
 if(!p){
  el.innerHTML='<span class="caption">'+(wa?'WHATSAPP':'KAKAO TALK')+'</span><h2>받는 사람마다 다른 인사말</h2>'+
    [['이름 입력','한 줄에 한 사람씩 붙여넣거나 저장해 둔 명단을 여세요.'],
     ['대상 선택',wa?'연필 버튼으로 이름, 호칭, 한국어·포르투갈어 설정을 확인하세요.':'연필 버튼으로 인사말에 쓸 이름과 호칭을 확인하세요.'],
     ['문구 복사','수신 동의와 대화 상대를 확인하고 메신저에서 직접 붙여넣어 보내세요.']].map(([title,text],i)=>
    '<div class="tip"><b>'+(i+1)+'</b><div><strong>'+title+'</strong><small>'+text+'</small></div></div>').join('');
  return;
 }
 el.innerHTML='<span class="caption">'+(wa?'WHATSAPP':'KAKAO TALK')+'　/　미리보기</span><h2>'+esc(display(p))+'</h2><div id="bubble"></div><small>선택한 사람 중 '+people.length+'명 대기 중</small><div id="selectedNames"></div>';
 const update=()=>{$('#bubble').textContent=area?.value??(draftFor(p)||'문구가 필요합니다.')};
 area?.addEventListener('input',update);area?.addEventListener('change',update);update();
 $('#selectedNames').innerHTML=people.slice(0,12).map(x=>'<span>'+esc(display(x))+'</span>').join('')+(people.length>12?'<span>외 '+(people.length-12)+'명</span>':'');
 if(!person){
  const edit=document.createElement('button');edit.className='primary';edit.textContent=state.common?'문구 수정':wa?'언어별 문구':'공통 문구 작성';edit.onclick=batchEditor;el.append(edit);
 }
}
