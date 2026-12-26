import {terms} from './license.js';
import {locale,setLocale,t,count} from './i18n.js';
import {syncLanguage,nativeCall,isPreview,updateInfo,checkUpdate} from './host.js';
import {clean,nameKey,safeName,parseRows,history,exclusions,exclude,record,protection} from './safety.js';
import {lists,storeRoster,restore} from './rosters.js';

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
const langName=k=>k==='KO'?t('한국어','Coreano'):t('포르투갈어','Português');
const language=k=>`<select id="language"><option value="KO">${langName("KO")}</option><option value="PT" ${k==='PT'?'selected':''}>${langName("PT")}</option></select>`;
const msgDefaults={
 KO:'안녕하세요, {nome} {tratamento}!\n\n늘 감사드립니다. 오늘도 건강하고 행복한 하루 보내세요. 💌',
 PT:'Olá, {tratamento} {nome}!\n\nAgradeço pela sua amizade e desejo a você um dia cheio de alegria! 💌'
};
const modal=$('#dialog');
let toastTimer;
function toast(msg){
 const el=$('#toast');el.textContent=msg;el.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3500);
}
function dialog(title,html){
 $('#toast').hidden=true;
 modal.innerHTML=`<div class="head spread"><h2 id="heading">${esc(title)}</h2><button class="square plain" id="close" aria-label="${t("닫기","Fechar")}">${icon('close')}</button></div><div class="body stack">${html}<div id="error" role="alert"></div></div>`;
 $('#close').onclick=()=>modal.close();
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
 (modal.querySelector('[autofocus]')||$('#close')).focus({preventScroll:true});
}
function error(s){if(modal.open)$('#error').textContent=s;else toast(s)}
function confirmChange(title,text,action,run){
 dialog(title,`<p>${esc(text)}</p><div class="line"><button class="grow" id="cancel">${t("취소","Cancelar")}</button><button class="primary grow" id="apply">${esc(action)}</button></div>`);
 $('#cancel').onclick=()=>modal.close();
 $('#apply').onclick=()=>{modal.close();run()};
}
const blank=()=>({people:[],queue:[],drafts:{}});
const sessions={wa:blank(),ka:blank()};
let app='wa',state=sessions.wa,templates={...msgDefaults},shown=[],selected=null,busy=false;
const label=()=>app==='wa'?'WhatsApp':t('카카오톡','KakaoTalk');
const display=p=>p.name;
const contact=id=>state.people.find(p=>p.id===id);
const queuePeople=()=>{
 const map=new Map(state.people.map(p=>[p.id,p]));
 return state.queue.map(id=>map.get(id)).filter(Boolean);
};
const pending=()=>queuePeople().filter(p=>!p.sent);
function save(){sessions[app]=state}
function message(p,t=state.common?state.common[p.lang]||'':templates[p.lang]){
 return t.replace(/\{(nome|tratamento)\}/g,(_,k)=>k==='nome'?p.alias:p.title)
 .replace(/[ \t]+([,!.?。！？])/g,'$1').replace(/[ \t]{2,}/g,' ').replace(/[ \t]+$/gm,'').trim();
}
function resetFilter(){$('#q').value='';$('#filter').value=''}
function back(){
 if(busy)return;
 selected=null;relabelCompose=null;$('#compose').replaceChildren();
 $('#book').hidden=$('#pickFooter').hidden=false;
 $('#compose').hidden=$('#sendFooter').hidden=true;
 render();$('main').scrollTop=0;
}
function switchApp(next){
 if(busy||app===next)return;
 app=next;state=sessions[next];resetFilter();back();
}
function render(){
 const wa=app==='wa';
 document.documentElement.dataset.messenger=app;
 $('#wa').setAttribute('aria-pressed',wa);$('#ka').setAttribute('aria-pressed',!wa);
 $('#filter').hidden=!wa;
 $('#searchBox').hidden=$('#selection').hidden=!state.people.length;
 renderRows();
}
function avatar(p){return `<span class="avatar ${p.lang}">${esc(Array.from(p.alias)[0].toUpperCase())}</span>`}
function renderRows(){
 const q=lower($('#q').value),lang=app==='wa'?$('#filter').value:'';
 let blocked,recent,failed=false;
 try{
  blocked=new Set(exclusions().filter(x=>x.app===app).map(x=>nameKey(x.name)));
  recent=new Set(history().filter(x=>x.app===app).map(x=>nameKey(x.name)));
 }catch{failed=true}
 const denied=p=>failed||blocked.has(nameKey(p.name));
 const allowed=new Set(state.people.filter(p=>!denied(p)).map(p=>p.id));
 state.queue=state.queue.filter(id=>allowed.has(id));
 const chosen=new Set(state.queue);
 shown=state.people.filter(p=>(!lang||p.lang===lang)&&lower([p.name,p.alias,p.title].join(' ')).includes(q));
 const selectable=shown.filter(p=>!denied(p)&&!p.sent);
 const checked=selectable.filter(p=>chosen.has(p.id)).length;
 $('#all').checked=!!checked&&checked===selectable.length;$('#all').disabled=!selectable.length;
 $('#all').indeterminate=!!checked&&checked!==selectable.length;
 $('#allText').textContent=(q||lang?t('검색 결과 선택','Selecionar resultados'):t('전체 선택','Selecionar todos'))+' · '+selectable.length;
 $('#clear').disabled=!chosen.size;
 $('#help').textContent=failed?t('보호 기록을 읽지 못해 선택을 잠갔습니다. 목록 관리에서 저장 공간을 확인하세요.','Seleção bloqueada. Verifique o armazenamento dos registros de proteção.'):
  state.people.length?label()+' · '+count(state.people.length)+t('  /  수신 거부 ',' · Recusas: ')+(state.people.length-allowed.size)+t('명 제외',''):t('받는 사람이 동의한 연락에만 사용하세요.','Entre em contato apenas com quem autorizou.');
 const list=$('#list');
 if(!state.people.length){
  list.innerHTML=`<div class="empty">${$('#art').innerHTML}<h2>${t("명단을 준비하세요","Crie sua lista")}</h2><p>${t("메신저 계정에 연결하지 않습니다.","O app não se conecta à sua conta.")}<br>${t("이름은 한 줄에 한 사람씩 입력하세요.","Digite um nome por linha.")}</p></div>`;
 }else{
  list.innerHTML=shown.map(p=>{
   const note=denied(p)?(failed?t('잠김','Bloqueado'):t('수신 거부','Recusou mensagens')):p.sent?t('✓ 직접 전송 확인','✓ Envio confirmado'):recent.has(nameKey(p.name))?t('24시간 이내 기록 · 재확인 필요','Atividade nas últimas 24 h · Confira'):'';
   return `<div class="line entry"><label class="line grow"><input type="checkbox" data-id="${p.id}" ${denied(p)||p.sent?'disabled':''} ${chosen.has(p.id)?'checked':''}>${avatar(p)}
    <span class="grow"><strong>${esc(p.name)}</strong><small class="${note?'review':''}">${esc(note||[p.alias!==p.name?p.alias:'',p.title,app==='wa'?langName(p.lang):''].filter(Boolean).join(' · '))}</small></span></label>
    <button class="badge" data-edit="${p.id}" aria-label="${esc(p.name)} · ${t("설정","Editar")}">${app==='wa'?p.lang+' ':''}${icon('edit')}</button></div>`;
  }).join('')||`<div class="empty">${t("일치하는 이름이 없습니다.","Nenhum nome encontrado.")}</div>`;
 }
 const people=pending();
 $('#saveRoster').disabled=!chosen.size;
 $('#number').innerHTML=`<b>${chosen.size}</b>${t("명 선택",chosen.size===1?" selecionado":" selecionados")}${chosen.size>people.length?'<small>'+t('대기 ','Pendentes: ')+count(people.length)+t(' · 완료 ',' · Concluídos: ')+count(chosen.size-people.length)+'</small>':''}`;
 $('#start').disabled=!people.length;
 updateBatchControls(people);showSelection();
}
function check(ids,value){
 const picked=new Set(state.queue);
 for(const id of ids)value?picked.add(id):picked.delete(id);
 state.queue=[...picked];renderRows();
}
function addNames(){
 dialog(t('이름 입력 · 붙여넣기','Digite ou cole os nomes'),`<small>${label()} · ${t("한 줄에 한 명씩 입력하세요. 동명이인은 구분할 수 있는 이름을 쓰고 문구에 넣을 이름은 따로 설정하세요.","Digite um nome por linha. Diferencie pessoas com o mesmo nome e ajuste depois como cada uma será chamada.")}</small>
 <label class="field">${t("이름","Nome")}<textarea autofocus id="names" maxlength="150000" rows="7" placeholder="${t('김하늘','Ana Silva')}&#10;${t(app==='wa'?'Ana Silva':'한서윤','Lucas Lima')}"></textarea></label>
 ${app==='wa'?`<label class="field">${t("기본 언어","Idioma padrão")}<select id="defaultLang"><option value="auto">${t("한글 이름은 KO, 나머지는 PT","KO para nomes em hangul, PT para os demais")}</option><option>KO</option><option>PT</option></select></label><small>${t("스프레드시트에서 이름과 KO 또는 PT 두 열을 복사해도 됩니다.","Também pode colar duas colunas de uma planilha (nome e KO ou PT).")}</small>`:''}
 <button class="primary" id="merge">${t("목록에 추가","Adicionar à lista")}</button>`);
 $('#merge').onclick=()=>{
  try{
   const rows=parseRows($('#names').value,app,$('#defaultLang')?.value||'KO',state.people);
   state.people.push(...rows);modal.close();resetFilter();render();toast(count(rows.length)+t(' 추가 · 언어와 받는 사람을 확인하세요.',' · Confira os nomes e os idiomas.'));
  }catch(e){error(e.message)}
 };
}
function edit(p){
 let blocked;
 try{blocked=exclusions().some(x=>x.app===app&&nameKey(x.name)===nameKey(p.name))}
 catch{return toast(t('보호 기록을 확인하세요.','Confira os registros de proteção.'))}
 dialog(t('받는 사람 설정','Editar destinatário'),`<p class="notice">${label()} · ${esc(p.name)}</p>
 <label class="field">${t("메시지에 쓸 이름","Nome na mensagem")}<input id="alias" maxlength="100" value="${esc(p.alias)}"></label>
 <label class="field">${t("호칭","Tratamento")}<input id="title" maxlength="60" value="${esc(p.title)}"></label>
 ${app==='wa'?`<label class="field">${t("언어","Idioma")}`+language(p.lang)+'</label>':''}
 <button id="exclude" class="danger">${blocked?t('수신 거부 해제','Remover recusa'):t('수신 거부 등록','Registrar recusa')}</button>
 <small>${t("설정을 바꾸면 개인 초안을 지우고 문구를 다시 만듭니다. 명단에 저장하려면 다시 저장하세요.","Alterações substituem o rascunho individual. Salve a lista novamente para mantê-las.")}</small>
 <div class="spread"><button id="delete" class="plain danger">${t("목록에서 삭제","Remover da lista")}</button><button class="primary" id="savePerson">${t("저장","Salvar")}</button></div>`);
 $('#exclude').onclick=()=>changeExclusion(p.name,!blocked);
 $('#delete').onclick=()=>confirmChange(t('목록에서 삭제','Remover da lista'),t(p.name+'님을 현재 목록에서 지울까요?','Remover '+p.name+' da lista atual?'),t('삭제','Excluir'),()=>{
  state.people=state.people.filter(x=>x!==p);delete state.drafts[p.id];back();
 });
 $('#savePerson').onclick=()=>{
  const alias=clean($('#alias').value),title=clean($('#title').value);
  if(!safeName(alias)||title&&!safeName(title))return error(t('이름과 호칭을 확인하세요.','Confira o nome e o tratamento.'));
  const lang=app==='wa'?$('#language').value:'KO';
  if(alias!==p.alias||title!==p.title||p.lang!==lang)delete state.drafts[p.id];
  Object.assign(p,{alias,title,lang});modal.close();renderRows();
  if(selected===p.id)compose(p);
 };
}
function editor(){
 const active=selected?contact(selected):null;
 const model={...templates};
 function show(lang){
  dialog(t('메시지 문구','Modelos de mensagem'),`${app==='wa'?`<label class="field">${t('언어','Idioma')}${language(lang)}</label>`:''}
   <label class="field">${t("기본 문구","Modelo")}<textarea autofocus id="template" rows="7" maxlength="12000">${esc(model[lang])}</textarea></label>
   <div class="line"><small>${t("삽입","Inserir")}</small><button class="token" data-token="nome">${t("이름","Nome")}</button><button class="token" data-token="tratamento">${t("호칭","Tratamento")}</button></div>
   <small>${t("카드나 영상 링크는 문구 아래에 붙여 넣으세요. 문구는 이 앱에 저장되며, 따로 편집한 개인별 초안은 유지됩니다.","Cole os links abaixo do texto. O modelo fica salvo no app e os rascunhos individuais já editados são mantidos.")}</small>
   <div class="spread"><button class="text" id="default">${t("기본값 복원","Restaurar padrão")}</button><button id="saveTemplate" class="primary">${t("저장","Salvar")}</button></div>`);
  const area=$('#template');
  area.oninput=()=>model[lang]=area.value;
  if(app==='wa')$('#language').onchange=e=>show(e.target.value);
  $$('.token').forEach(btn=>btn.onclick=()=>{
   area.setRangeText('{'+btn.dataset.token+'}',area.selectionStart,area.selectionEnd,'end');
   area.oninput();area.focus();
  });
  $('#default').onclick=()=>{area.value=msgDefaults[lang];area.oninput()};
  $('#saveTemplate').onclick=async()=>{
   if(app==='ka'&&!model.KO.trim())return error(t('문구를 입력하세요.','Digite a mensagem.'));
   if(app==='wa'&&(!model.KO.trim()||!model.PT.trim()))return error(t('두 언어의 문구를 모두 입력해 주세요.','Preencha os dois idiomas.'));
   try{localStorage.setItem('templates',JSON.stringify(model))}catch{return error(t('문구를 저장할 수 없습니다.','Não foi possível salvar os modelos.'))}
   templates=model;modal.close();
   if(selected&&active===contact(selected))compose(active);
   toast(t('문구를 저장했습니다.','Modelos salvos.'));
  };
 }
 show(active?.lang||(app==='wa'&&locale==='pt-BR'?'PT':'KO'));
}
function openRosters(saving){
 let all;
 try{all=lists(app)}catch{return toast(t('저장 명단을 읽을 수 없습니다. 목록 관리에서 저장 공간을 확인하세요.','Não foi possível ler as listas. Verifique o armazenamento.'))}
 if(saving){
  const people=queuePeople();if(!people.length)return;
  dialog(t('선택 명단 저장','Salvar seleção'),`<label class="field">${t("명단 이름","Nome da lista")}<input autofocus id="rosterName" maxlength="60" placeholder="${t("독서 모임","Clube de leitura")}"></label>
   <strong>${label()} · ${count(people.length)}</strong><div class="names">${people.map(p=>esc(p.name)).join('\n')}</div>
   <small>${t("이름과 호칭, 언어만 이 PC에 저장합니다. 명단을 다시 열 때 대상을 직접 체크하세요.","Apenas nomes, tratamentos e idiomas ficam salvos neste PC. Ao reabrir a lista, selecione os destinatários novamente.")}</small>
   <button class="primary" id="storeList">${t("명단 저장","Salvar lista")}</button>`);
  $('#storeList').onclick=()=>{
   const title=clean($('#rosterName').value);
   if(!safeName(title))return error(t('명단 이름을 확인하세요.','Confira o nome da lista.'));
   const old=all.find(l=>nameKey(l.title)===nameKey(title));
   const write=()=>{
    try{storeRoster(app,title,people,old?.key);modal.close();toast(title+t(' · 저장 완료',' · Lista salva'))}
    catch{error(t('명단 저장 실패 · 저장 공간을 확인하세요.','Falha ao salvar a lista. Verifique o armazenamento.'))}
   };
   if(old)confirmChange(t('명단 업데이트','Atualizar lista'),t(title+' 명단을 지금 선택한 '+count(people.length)+'으로 바꿀까요?','Substituir a lista “'+title+'” pela seleção atual ('+count(people.length)+')?'),t('업데이트','Atualizar'),write);
   else write();
  };return;
 }
 dialog(label()+t(' 저장 명단',' · Listas salvas'),all.length?all.map((l,i)=>`<button class="roster" data-roster="${i}"><span>${esc(l.title)}</span><small>${count(l.members.length)} ›</small></button>`).join(''):`<p>${t("저장한 명단이 없습니다. 이름을 체크한 후 선택 명단 저장을 누르세요.","Nenhuma lista salva. Marque os nomes e clique em Salvar seleção.")}</p>`);
 $$('[data-roster]').forEach(b=>b.onclick=()=>{
  const list=all[Number(b.dataset.roster)];
  dialog(list.title,`<p class="notice warn">${t("저장 당시 이름입니다. 현재 계정이나 사람과 일치하는지 직접 확인하세요. 현재 목록과 초안이 교체되고 선택은 초기화됩니다.","Confira se os nomes salvos ainda correspondem às pessoas e contas certas. A lista e os rascunhos atuais serão substituídos e a seleção será desfeita.")}</p>
   <div class="names">${list.members.map(p=>esc(p.name)+' · '+p.lang).join('\n')}</div>
   <button class="primary" id="applyRoster">${t("선택 없이 명단 열기","Abrir sem selecionar")}</button><button class="danger" id="deleteRoster">${t("저장 명단 삭제","Excluir lista salva")}</button>`);
  $('#applyRoster').onclick=()=>{
   state={...blank(),people:restore(list)};save();modal.close();resetFilter();back();
  };
  $('#deleteRoster').onclick=()=>confirmChange(t('명단 삭제','Excluir lista'),t(list.title+' 명단을 지울까요?','Excluir a lista “'+list.title+'”?'),t('삭제','Excluir'),()=>{
   try{localStorage.removeItem(list.key);openRosters(false)}catch{error(t('삭제에 실패했습니다.','Não foi possível excluir.'))}
  });
 });
}
function changeExclusion(name,deny){
 confirmChange(deny?t('수신 거부 등록','Registrar recusa'):t('수신 거부 해제','Remover recusa'),label()+' · '+name+(deny?t(' 이름을 선택에서 제외합니다. 같은 이름에도 적용됩니다.',' será excluído da seleção, inclusive outros contatos com o mesmo nome.'):t(' 님이 연락에 다시 동의했나요?',' voltou a autorizar mensagens?')),deny?t('등록','Registrar'):t('동의 확인 후 해제','Confirmar autorização e remover'),()=>{
  try{exclude(app,name,deny);back()}catch{toast(t('저장할 수 없습니다. 저장 공간을 확인하세요.','Não foi possível salvar. Verifique o armazenamento.'))}
 });
}
function activity(){
 let blocked,rows;
 try{blocked=exclusions().filter(x=>x.app===app);rows=history().filter(x=>x.app===app)}
 catch{return toast(t('저장 기록을 확인할 수 없습니다.','Não foi possível ler o histórico.'))}
 dialog(label()+t(' 기록 · 수신 거부',' · Histórico e recusas'),`<strong>${t("최근 24시간","Últimas 24 horas")} · ${count(rows.length)}</strong>
 <small>${t("이름별 마지막 복사 시도와 직접 완료 표시입니다. 실제 전달 여부는 메신저에서 확인하세요.","Última tentativa de cópia ou confirmação manual por pessoa. Confira a entrega no aplicativo de mensagens.")}</small>
 <div id="historyList">${rows.map(x=>`<small>${esc(x.name)} · ${x.step==='done'?t('직접 완료','Envio confirmado'):t('복사 시도','Tentativa de cópia')} · ${new Date(x.at).toLocaleString(locale)}</small>`).join('')||t('아직 기록이 없습니다.','Nenhum registro.')}</div>
 <strong>${t("수신 거부","Recusas")} · ${count(blocked.length)}</strong>
 <div class="line"><input class="grow" id="blockedName" maxlength="100" placeholder="${t("목록에 쓰는 이름","Nome na lista")}"><button class="light" id="addBlock">${t("등록","Registrar")}</button></div>
 <small>${t("같은 메신저에서 동일한 이름을 제외합니다. 다른 이름으로 저장한 사람은 별도로 등록하세요.","Exclui da seleção todos com o mesmo nome neste aplicativo de mensagens. Registre os outros nomes da pessoa separadamente.")}</small>
 ${blocked.map((x,i)=>`<div class="spread">${esc(x.name)}<button class="text" data-unblock="${i}">${t("해제","Remover")}</button></div>`).join('')}`);
 $('#addBlock').onclick=()=>{
  const name=clean($('#blockedName').value);
  if(!safeName(name))return error(t('이름을 확인하세요.','Confira o nome.'));
  changeExclusion(name,true);
 };
 $$('[data-unblock]').forEach(b=>b.onclick=()=>changeExclusion(blocked[Number(b.dataset.unblock)].name,false));
}
function manage(){
 dialog(t('목록 관리','Gerenciar listas'),`<p class="notice">${t("앱은 메신저에 로그인하거나 대화방을 열지 않습니다. 문구와 파일은 복사한 뒤 메신저에 직접 붙여넣으세요. 클립보드에 복사한 내용이 남을 수 있습니다.","O app não acessa sua conta nem abre conversas. Copie e cole o texto e os arquivos na conversa. O conteúdo pode ficar na área de transferência.")}</p>
 <div class="card stack"><div class="spread"><strong id="updateVersion"></strong><button id="updateNow" class="text">${t("업데이트 확인","Verificar atualizações")}</button></div><small id="updateStatus"></small></div>
 <small>${t("저장 명단과 기본 문구, 수신 거부 기록은 이 PC에 남습니다. 복사·완료 기록은 24시간이 지나면 다음 조회 때 지웁니다. 임시 목록과 초안은 종료 시 사라집니다.","Listas salvas, modelos e recusas ficam neste PC. Registros de cópia e conclusão são apagados na primeira consulta após 24 horas. Listas temporárias e rascunhos são descartados ao sair.")}</small>
 <button id="wipe">${t("현재 목록과 초안 지우기","Limpar lista atual e rascunhos")}</button>
 <button id="purge" class="danger">${t("베타의 모든 저장 데이터 삭제","Apagar todos os dados da versão beta")}</button>
 <details class="terms"><summary>${t('베타 테스트 라이선스','Licença para testes beta')}</summary><p>${esc(terms[locale])}</p></details>
 <small class="credits">${t('개발','Desenvolvido por')} ATOM SOLUTIONS<br>© 2026 ATOM SOLUTIONS. ${t('모든 권리 보유.','Todos os direitos reservados.')}</small>`);
 updateInfo();$('#updateNow').onclick=checkUpdate;
 $('#wipe').onclick=()=>confirmChange(t('목록 비우기','Limpar lista'),t(label()+'의 임시 목록과 초안을 지울까요?','Limpar a lista temporária e os rascunhos do '+label()+'?'),t('비우기','Limpar'),()=>{
  state=blank();save();resetFilter();back();
 });
 $('#purge').onclick=()=>{
  dialog(t('베타 데이터 삭제','Apagar dados da versão beta'),`<p class="notice warn">${t("두 메신저의 명단, 초안, 기본 문구, 수신 거부와 중복 방지 기록이 모두 사라집니다. 되돌릴 수 없습니다.","As listas, os rascunhos, os modelos, as recusas e os registros de duplicidade dos dois aplicativos serão apagados. Esta ação é irreversível.")}</p>
  <label class="line"><input type="checkbox" id="agreeDelete">${t("수신 거부 기록까지 삭제됩니다.","Entendo que as recusas também serão apagadas.")}</label><button class="danger" id="erase" disabled>${t("모두 삭제","Apagar tudo")}</button>`);
  $('#agreeDelete').onchange=()=>$('#erase').disabled=!$('#agreeDelete').checked;
  $('#erase').onclick=()=>{
   if(!$('#agreeDelete').checked)return;
   try{localStorage.clear()}catch{return error(t('삭제하지 못했습니다.','Não foi possível apagar os dados.'))}
   sessions.wa=blank();sessions.ka=blank();state=sessions[app];templates={...msgDefaults};
   modal.close();resetFilter();back();toast(t('베타 앱 데이터를 삭제했습니다.','Dados da versão beta apagados.'));
  };
 };
}
function reviewBatch(){
 const people=pending();if(!people.length)return;
 dialog(t('전체 검토','Revisar tudo'),`<strong>${label()} · ${languageSummary(people)}</strong><small>${t("자동으로 전송되지 않습니다. 한 명씩 확인에서 채팅 상대를 직접 확인하세요.","O envio é manual. Confira a pessoa na conversa ao revisar cada mensagem.")}</small>
 <ol id="reviewRows">${people.map((p,i)=>`<li><div class="spread"><strong>${i+1}. ${esc(p.name)}</strong>${app==='wa'?'<b>'+p.lang+'</b>':''}</div>
 <p>${esc(draftFor(p))||t('문구 없음','Sem mensagem')}</p>${personFiles(p).length?'<small>'+esc(attachmentNames(p))+'</small>':''}</li>`).join('')}</ol>
 <button id="editBatch" class="light">${t("문구 수정","Editar texto")}</button><button id="reviewNext" class="primary">${t("한 명씩 확인","Revisar um a um")}</button>`);
 $('#editBatch').onclick=batchEditor;
 $('#reviewNext').onclick=()=>{modal.close();startReview()};
}
let relabelCompose;
function compose(p,previous){
 if(!p||p.sent)return back();
 const files=personFiles(p),limit=app==='ka'?4000:16000;
 if(state.common&&!state.common[p.lang]?.trim()&&!files.length){back();batchEditor();return}
 let recent;
 try{recent=protection(app,p.name);if(previous)recent=previous.recent}catch{back();return toast(t('수신 거부 또는 보호 기록을 확인하세요.','Verifique as recusas e os registros de proteção.'))}
 selected=p.id;
 const left=pending().length;
 $('#book').hidden=$('#pickFooter').hidden=true;
 $('#compose').hidden=$('#sendFooter').hidden=false;
 $('#skip').hidden=left<=1;
 $('#done').hidden=isPreview();$('#done').disabled=true;
 $('#done span').textContent=left>1?t('직접 보냈어요 · 다음','Já enviei · Próximo'):t('직접 보냈어요 · 완료','Já enviei · Concluir');
 $('#compose').innerHTML=`<div class="spread top"><button class="plain" id="return">${icon('back')} ${t("목록","Lista")}</button><span>${t(left+"명 남음","Pendentes: "+left)}</span></div>
 <div class="stack"><div class="card stack">
 <div class="line">${avatar(p)}<div class="grow"><h2>${esc(p.name)}</h2><small>${label()} ${app==='wa'?'· '+langName(p.lang):''}</small></div>
 <button class="badge" id="settings" aria-label="${t("이름과 호칭 편집","Editar nome e tratamento")}">${icon('edit')}</button></div>
 <label class="field">${t("개인 문구","Mensagem individual")}<textarea id="out" rows="5" maxlength="${limit}"></textarea></label>
 <div class="spread"><button id="revert" class="text">${t("문구 초기화","Restaurar texto")}</button><small id="length"></small></div>
 ${files.length?'<div class="notice">'+esc(attachmentNames(p))+'</div>':''}
 </div>
 ${isPreview()?`<div class="notice">${t("미리보기 전용 · 복사와 완료 처리가 잠겨 있습니다.","Prévia • Não é possível copiar nem marcar como enviado.")}</div>`:`
 <div class="notice">${t(esc(p.name)+"님의 프로필과 대화 내용을 메신저에서 직접 확인하세요. 이름만으로 상대를 식별할 수 없습니다.","Confira o perfil e a conversa com "+esc(p.name)+". Só o nome não identifica a pessoa.")}</div>
 ${recent?`<div class="notice warn">${new Date(recent.at).toLocaleString(locale)} · ${recent.step==='done'?t('직접 완료 표시','Envio confirmado'):t('복사 시도','Tentativa de cópia')} ${t("기록이 있습니다. 같은 내용을 다시 보내지 않도록 주의하세요.","já registrada. Cuidado para não repetir o envio.")}</div><label class="line"><input id="repeat" type="checkbox">${t("기존 대화를 확인했고 중복 전송이 아닙니다.","Conferi a conversa e não é um envio duplicado.")}</label>`:''}
 <label class="line" id="gate"><input type="checkbox" id="recipient">${t("수신 동의와 "+esc(p.name)+"님의 채팅방을 확인했습니다.","Confirmei o consentimento e a conversa com "+esc(p.name)+".")}</label>
 <label class="line" id="personal"><input type="checkbox" id="content">${t("문구와 첨부 내용을 확인했습니다.","Conferi a mensagem e os anexos.")}</label>
 <div class="line">${files.length?`<button id="copyFiles" class="light grow" disabled>${t("파일 "+files.length+"개 복사","Copiar arquivos ("+files.length+")")}</button>`:''}
 <button id="copyMsg" class="primary grow" disabled>${icon('copy')} ${t("문구 복사","Copiar texto")}</button></div>
 <small role="status" id="feedback">${t("복사할 때마다 클립보드가 바뀝니다. 한 번에 하나씩 메신저에 직접 붙여넣으세요.","Cada cópia substitui a anterior. Cole um item por vez na conversa.")}</small>`}
 </div>`;
 const area=$('#out'),copy=$('#copyMsg'),attach=$('#copyFiles'),done=$('#done');
 const current=()=>selected===p.id&&area.isConnected&&!p.sent;
 const copied=previous?.copied||new Set();
 // Relabel the same review without repeating a copy or dropping its confirmations.
 relabelCompose=()=>compose(p,{recent,copied,checked:$$('#compose input:checked').map(el=>el.id)});
 for(const id of previous?.checked||[]){const box=$('#'+id);if(box)box.checked=true}
 function copiedLabel(file){
  const button=file?attach:copy;
  button.textContent=file?t('파일 복사됨','Arquivos copiados'):t('문구 복사됨','Texto copiado');
  $('#feedback').textContent=t((file?'파일':'문구')+' 복사됨 · '+p.name+'님의 채팅창에서 Ctrl+V로 붙여넣으세요.',button.textContent+' · Use Ctrl+V na conversa com '+p.name+'.');
 }
 for(const action of copied)copiedLabel(action==='copyFiles');
 area.value=draftFor(p);
 showSelection(p,area);
 function valid(){
  return current()&&!busy&&!isPreview()&&$('#recipient')?.checked&&$('#content')?.checked&&(!recent||$('#repeat')?.checked)&&
   (files.length||area.value.trim())&&area.value.length<=limit&&!area.value.includes('\0');
 }
 function refresh(){
  $('#length').textContent=area.value.length+' / '+limit;
  const ok=valid();
  if(copy)copy.disabled=!ok||!area.value.trim()||copied.has('copyText');
  if(attach)attach.disabled=!ok||copied.has('copyFiles');
  done.disabled=!ok||!!(area.value.trim()&&!copied.has('copyText'))||!!(files.length&&!copied.has('copyFiles'));
 }
 function reset(){
  for(const el of $$('#compose input[type=checkbox]'))el.checked=false;
  if(copied.size){compose(p);return}
  refresh();
 }
 area.oninput=()=>{state.drafts[p.id]=area.value;reset()};
 $('#revert').onclick=()=>{area.value=message(p);delete state.drafts[p.id];area.dispatchEvent(new Event('change'));reset()};
 $('#return').onclick=back;$('#settings').onclick=()=>edit(p);
 for(const el of $$('#compose input[type=checkbox]'))el.onchange=refresh;
 async function transfer(action){
  if(!valid()||copied.has(action))return;
  const file=action==='copyFiles';
  if(file?!files.length:!area.value.trim())return;
  busy=true;document.body.inert=true;refresh();
  try{
   // Write before accessing the clipboard. An interrupted copy may already have succeeded.
   record(app,p.name,'copied');
   const res=await nativeCall(file?{action,keys:files.map(x=>x.key)}:{action,text:area.value});
   if(file?res.count!==files.length:res.copied!==true)throw Error(t('복사 결과를 확인하세요.','Confira a cópia.'));
   copied.add(action);
   copiedLabel(file);
  }catch{
   busy=false;compose(p);toast(t('복사를 확인하지 못했습니다. 저장 공간과 클립보드를 확인하세요.','Cópia não confirmada. Verifique o armazenamento e a área de transferência.'));
  }finally{
   busy=false;document.body.inert=false;
   if(current())refresh();
  }
 }
 if(copy)copy.onclick=()=>transfer('copyText');
 if(attach)attach.onclick=()=>transfer('copyFiles');
 done.onclick=()=>{
  if(done.disabled||!valid())return;
  confirmChange(t('직접 전송 확인','Confirmar envio manual'),t(p.name+'님에게 메신저에서 직접 보냈나요? 이 버튼은 완료만 기록합니다.','Você enviou a mensagem para '+p.name+' pelo aplicativo de mensagens? Este botão apenas registra a conclusão.'),t('완료 기록','Marcar como enviado'),()=>{
   if(!valid()||done.disabled)return;
   try{record(app,p.name,'done')}catch{return toast(t('기록에 실패했습니다. 대화 내용을 확인하세요.','Falha ao registrar. Confira a conversa.'))}
   p.sent=true;delete state.drafts[p.id];advance();
  });
 };
 refresh();$('main').scrollTop=0;
}
function advance(){
 const next=pending()[0];
 if(next)compose(next);
 else{back();toast(t('직접 전송 표시를 마쳤습니다.','Todos os envios foram marcados.'))}
}
$('#skip').onclick=()=>{
 if(busy||!selected)return;
 state.queue=state.queue.filter(id=>id!==selected).concat(selected);advance();
};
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
$('#all').onchange=e=>check($$('#list input:not(:disabled)').map(x=>x.dataset.id),e.target.checked);
$('#clear').onclick=()=>check(state.queue,false);
$('#q').oninput=$('#filter').onchange=renderRows;
$('#wa').onclick=()=>switchApp('wa');
$('#ka').onclick=()=>switchApp('ka');
$('#options').onclick=manage;$('#templates').onclick=editor;
$('#activity').onclick=activity;$('#add').onclick=addNames;
$('#saveRoster').onclick=()=>openRosters(true);
$('#loadRoster').onclick=()=>openRosters(false);
$('#start').onclick=startReview;
$('#batch').onclick=batchEditor;
$('#reviewBatch').onclick=reviewBatch;
function localize(){
 document.documentElement.lang=locale;
 const picker=$('#uiLocale');
 picker.value=locale;
 picker.setAttribute('aria-label',t('화면 언어','Idioma da interface'));
 $('#templates').lastChild.textContent=t('문구','Modelos');
 $('#options').setAttribute('aria-label',$('#options').title=t('목록 관리 및 도움말','Gerenciar listas e ajuda'));
 $('nav').setAttribute('aria-label',t('메신저 선택','Escolher aplicativo'));
 $('#add').lastChild.textContent=t('이름 입력 · 붙여넣기','Adicionar nomes');
 $('#activity').textContent=t('기록 · 수신 거부','Histórico e recusas');
 $('#loadRoster').textContent=t('저장한 명단','Listas salvas');
 $('#saveRoster').textContent=t('선택 명단 저장','Salvar seleção');
 $('#q').setAttribute('aria-label',$('#q').placeholder=t('이름 검색','Buscar nome'));
 $('#filter').setAttribute('aria-label',t('언어 필터','Filtrar por idioma'));
 for(const option of $('#filter').options)option.textContent=option.value?langName(option.value):t('전체 언어','Todos os idiomas');
 $('#clear').textContent=t('선택 해제','Desmarcar');
 $('#start').firstChild.textContent=t('한 명씩 확인 ','Revisar um a um ');
 $('#skip').textContent=t('건너뛰기','Pular');
 syncLanguage();
}
$('#uiLocale').onchange=e=>{
 const saved=setLocale(e.target.value);
 $('#toast').hidden=true;
 localize();
 if(selected)relabelCompose();else render();
 if(!saved)toast(t('이번 실행에만 적용됩니다.','O idioma vale apenas para esta sessão.'));
};
function init(){
 localize();
 try{
  const saved=JSON.parse(localStorage.getItem('templates'));
  if(typeof saved?.KO==='string'&&typeof saved?.PT==='string')templates=saved;
 }catch{toast(t('기본 문구를 불러올 수 없습니다.','Não foi possível carregar os modelos.'))}
 render();
}
init();
