function showSelection(person,area){
 const el=$('#sideInner');
 const wa=app==='wa';
 const people=pending(),p=person||people[0];
 if(!p){
  el.innerHTML='<span class="caption">'+(wa?'WHATSAPP':'KAKAO TALK')+'</span><h2>'+t('받는 사람마다 다른 인사말','Uma saudação para cada pessoa')+'</h2>'+
    [[t('이름 입력','Adicione os nomes'),t('한 줄에 한 사람씩 붙여넣거나 저장해 둔 명단을 여세요.','Cole um nome por linha ou abra uma lista salva.')],
     [t('대상 선택','Escolha os destinatários'),wa?t('연필 버튼으로 이름, 호칭, 한국어·포르투갈어 설정을 확인하세요.','Use o lápis para conferir o nome, o tratamento e o idioma de cada pessoa.'):t('연필 버튼으로 인사말에 쓸 이름과 호칭을 확인하세요.','Use o lápis para conferir o nome e o tratamento da saudação.')],
     [t('문구 복사','Copie a mensagem'),t('수신 동의와 대화 상대를 확인하고 메신저에서 직접 붙여넣어 보내세요.','Confira a autorização e a pessoa na conversa. Depois, cole e envie a mensagem no aplicativo de mensagens.')]].map(([title,text],i)=>
    '<div class="tip"><b>'+(i+1)+'</b><div><strong>'+title+'</strong><small>'+text+'</small></div></div>').join('');
  return;
 }
 el.innerHTML='<span class="caption">'+(wa?'WHATSAPP':'KAKAO TALK')+'　/　'+t('미리보기','PRÉVIA')+'</span><h2>'+esc(display(p))+'</h2><div id="bubble"></div><small>'+t('선택한 사람 중 '+count(people.length)+' 대기 중','Pendentes: '+people.length)+'</small><div id="selectedNames"></div>';
 const update=()=>{$('#bubble').textContent=area?.value??(draftFor(p)||t('문구가 필요합니다.','Digite uma mensagem.'))};
 area?.addEventListener('input',update);area?.addEventListener('change',update);update();
 $('#selectedNames').innerHTML=people.slice(0,12).map(x=>'<span>'+esc(display(x))+'</span>').join('')+(people.length>12?'<span>'+t('외 '+count(people.length-12),'+ '+(people.length-12))+'</span>':'');
 if(!person){
  const edit=document.createElement('button');edit.className='primary';edit.textContent=state.common?t('문구 수정','Editar texto'):wa?t('언어별 문구','Texto por idioma'):t('공통 문구 작성','Criar mensagem');edit.onclick=batchEditor;el.append(edit);
 }
}
