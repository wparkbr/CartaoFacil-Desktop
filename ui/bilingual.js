function languageCounts(people){
 const ko=people.filter(p=>p.lang==='KO').length;
 return {KO:ko,PT:people.length-ko};
}
function languageSummary(people){
 if(app==='ka')return people.length+'명';
 const {KO,PT}=languageCounts(people);
 return [KO&&'KO '+KO+'명',PT&&'PT '+PT+'명'].filter(Boolean).join(' · ');
}
function updateBatchControls(people){
 $('#bulk').hidden=!people.length;
 $('#batch').textContent=state.common?'문구 수정':app==='ka'?'공통 문구 작성':'언어별 문구';
 $('#reviewBatch').textContent='전체 검토 · '+people.length+'명';
 $('#batchCounts').hidden=app==='ka';
 $('#batchCounts').textContent=app==='ka'?'':languageSummary(people);
}
function draftFor(p){return state.drafts[p.id]??message(p)}
function startReview(){
 const people=pending();
 if(state.common&&people.some(p=>!state.common[p.lang]?.trim()&&!personFiles(p).length))return batchEditor();
 compose(people[0],true);
}
function batchEditor(){
 const people=pending();
 if(!people.length)return;
 const counts=languageCounts(people);
 const wa=app==='wa';
 const langs=wa?['KO','PT'].filter(k=>counts[k]):['KO'];
 const edited=people.filter(p=>Object.hasOwn(state.drafts,p.id)).length;
 const limit=app==='ka'?4000:16000;
 const fields=langs.map((k,i)=>`<section class="langCard" data-lang="${k}">
  <div class="spread"><label for="msg${k}">${wa?`<b>${k}</b> ${langName(k)} · ${counts[k]}명`:`${people.length}명에게 보낼 문구`}</label>
   <button class="text fillDefault" data-lang="${k}">기본 문구</button></div>
  <textarea id="msg${k}" lang="${k==='KO'?'ko':'pt-BR'}" rows="${langs.length===1?5:3}" maxlength="${Math.min(12000,limit)}" ${i?'':'autofocus'} placeholder="${k==='KO'?'안녕하세요, {nome}님!':'Olá, {nome}!'}"></textarea>
  <div class="line"><button class="token" data-insert="nome">+ 이름</button><button class="token" data-insert="tratamento">+ 호칭</button></div>
 </section>`).join('');
 dialog(wa?'언어별 문구 작성':'공통 문구 작성',`<small>${wa?'명단의 KO·PT 설정에 따라 이름과 호칭을 넣습니다.':'받는 사람마다 이름과 호칭을 바꿔 넣습니다.'}</small>
  <div id="languageFields">${fields}</div>
  ${materialEditor(langs)}
  <label class="field">받는 사람별 미리보기<select id="sample">${people.map((p,i)=>`<option value="${i}">${wa?'['+esc(p.lang)+'] ':''}${esc(display(p))}</option>`).join('')}</select></label>
  <div class="notice" id="preview"></div>
  ${edited?`<small class="notice warn">적용하면 직접 편집한 개인 초안 ${edited}개도 바뀝니다.</small>`:''}
  <small id="requiredLang" role="status"></small>
  <button id="applyCommon" class="primary">${people.length}명에게 문구 적용</button>`);
 const areas=Object.fromEntries(langs.map(k=>[k,$('#msg'+k)]));
 const sample=$('#sample');
 const collect=bindMaterials(langs,areas,selectLanguage,update);
 function update(){
  const p=people[Number(sample.value)];
  const {valid,pair}=collect();
  $('#preview').textContent=[message(p,pair[p.lang]),attachmentNames(p,pair)].filter(Boolean).join('\n\n')||(wa?langName(p.lang)+' ':'')+'문구를 입력해 주세요.';
  const missing=langs.filter(k=>!pair[k].trim()&&!pair.files.both.length&&!pair.files[k].length);
  const manual=Object.values(pair.files).some(files=>files.length);
  $('#requiredLang').textContent=!valid?'공유 링크 또는 파일을 확인하세요.':missing.length?(wa?missing.map(langName).join(' · ')+' 문구를 입력하세요.':''):manual?'PC 파일은 한 명씩 직접 첨부하세요. 순차 발송은 사용할 수 없습니다.':'적용만으로는 전송되지 않습니다.';
  $('#applyCommon').disabled=!!missing.length||!valid;
  return pair;
 }
 function selectLanguage(k){
  if(people[Number(sample.value)].lang!==k)sample.value=String(people.findIndex(p=>p.lang===k));
  update();
 }
 for(const k of langs){
  const area=areas[k];
  area.value=state.common?.body?.[k]??state.common?.[k]??'';
  area.onfocus=area.oninput=()=>selectLanguage(k);
  const card=area.closest('.langCard');
  card.querySelector('.fillDefault').onclick=()=>{area.value=templates[k];area.focus();selectLanguage(k)};
  card.querySelectorAll('[data-insert]').forEach(btn=>btn.onclick=()=>{
   area.setRangeText('{'+btn.dataset.insert+'}',area.selectionStart,area.selectionEnd,'end');
   area.focus();selectLanguage(k);
  });
 }
 sample.onchange=update;
 $('#applyCommon').onclick=()=>{
  const pair=update();
  if($('#applyCommon').disabled)return;
  const invalid=people.find(p=>{
   const text=message(p,pair[p.lang]);
   return (!text&&!personFiles(p,pair).length)||text.length>limit;
  });
  if(invalid)return error((wa?langName(invalid.lang)+' ':'')+'문구는 이름을 넣은 뒤 1~'+limit+'자여야 합니다.');
  state.common=pair;
  for(const p of people)delete state.drafts[p.id];
  save();modal.close();showSelection();updateBatchControls(people);
  toast(languageSummary(people)+' · 문구를 적용했습니다.');
 };
 selectLanguage(langs[0]);
}
