// One list for shared resources and one per selected language.
// Only the matching URLs become part of the final, reviewable message.
function materialGroups(langs){
 return langs.length===2
  ?[['both','공통 · 모두에게'],['KO','한국어만'],['PT','포르투갈어만']]
  :[[langs[0],'공유 링크']];
}
function materialEditor(langs){
 return `<details id="materials">
  <summary>링크와 PC 파일 <span id="linkCount"></span></summary>
  <small>링크는 한 줄에 하나씩 입력하세요. 파일과 문구는 따로 복사합니다.</small>
  ${materialGroups(langs).map(([id,label])=>`<section>
   <div class="spread"><label for="links-${id}">${langs.length===1?'자료':label}</label><button class="light" id="pick-${id}">＋ PC 파일</button></div>
   <textarea rows="1" id="links-${id}" autocomplete="off" spellcheck="false" placeholder="https://…" maxlength="12000"></textarea>
   <small role="status"></small><div id="files-${id}"></div></section>`).join('')}
  <small id="fileNotice" role="status"></small>
 </details>`;
}
function safeLink(value){
 if(!/^https:\/\//i.test(value)||/[\s\\{}]/.test(value))return null;
 try{
  const url=new URL(value);
  if(url.username||url.password||!url.hostname.includes('.')||url.hostname.endsWith('.local'))return null;
  return url.href;
 }catch{return null}
}
function bindMaterials(langs,areas,selectLanguage,update){
 const groups=materialGroups(langs);
 const previous=state.common?.links||{};
 const oldFiles=state.common?.files||{};
 const files={both:[],KO:[],PT:[]};
 let picking=false;
 for(const [key] of groups){
  const field=$('#links-'+key);
  const saved=langs.length===1?[...(previous.both||[]),...(previous[key]||[])]:previous[key]||[];
  field.value=saved.join('\n');
  files[key]=[...(langs.length===1?oldFiles.both||[]:[]),...(oldFiles[key]||[])];
  if(field.value||files[key].length)$('#materials').open=true;
  field.onfocus=field.oninput=()=>key==='both'?update():selectLanguage(key);
  const list=$('#files-'+key),pick=$('#pick-'+key);
  function renderFiles(){
   list.innerHTML=files[key].map((file,i)=>`<div class="spread"><span>${esc(file.name)}</span><button class="text" data-index="${i}">제거</button></div>`).join('');
  }
  renderFiles();
  list.onclick=e=>{
   const index=e.target.dataset.index;
   if(index==null||picking)return;
   files[key].splice(Number(index),1);renderFiles();field.oninput();
  };
  pick.onclick=async()=>{
   if(picking)return;
   const note=$('#fileNotice');
   picking=pick.disabled=true;note.textContent='';update();
   try{
    const result=await nativeCall({action:'pickFiles'});
    if(!pick.isConnected||!modal.open)return;
    for(const file of result.files){
     const overlap=groups.some(([other])=>(key==='both'||other==='both'||other===key)&&files[other].some(x=>x.key===file.key));
     if(Object.values(files).flat().length>=20)note.textContent='최대 20개입니다.';
     else if(overlap)note.textContent='같은 대상에게 이미 추가한 파일은 제외했습니다.';
     else files[key].push(file);
    }
    renderFiles();
   }catch(e){note.textContent=e.message}
   finally{picking=pick.disabled=false;if(pick.isConnected&&modal.open)field.oninput()}
  };
 }
 return ()=>{
  const links={both:[],KO:[],PT:[]};
  const seen=Object.fromEntries(langs.map(k=>[k,new Set(areas[k].value.split(/\s+/).map(safeLink).filter(Boolean))]));
  let valid=true,total=0;
  for(const [key] of groups){
   const field=$('#links-'+key),targets=key==='both'?langs:[key];
   const lines=field.value.split('\n');
   let problem='';
   for(const [i,line] of lines.entries()){
    const raw=line.trim();
    if(!raw)continue;
    const href=safeLink(raw);
    if(!href){problem=(i+1)+'번째 줄의 HTTPS 주소를 확인하세요.';break}
    if(targets.some(k=>seen[k].has(href))){problem=(i+1)+'번째 줄과 중복되는 링크가 있습니다.';break}
    targets.forEach(k=>seen[k].add(href));
    links[key].push(href);total++;
   }
   valid=valid&&!problem;
   field.setAttribute('aria-invalid',String(!!problem));
   const hint=field.nextElementSibling;
   hint.classList.toggle('danger',!!problem);
   hint.textContent=problem||links[key].map(h=>new URL(h).hostname).join(' · ');
  }
  const nFiles=Object.values(files).flat().length;
  $('#linkCount').textContent=!valid?'확인 필요':total+nFiles?'링크 '+total+' · 파일 '+nFiles:langs.length===2?'공통 / 언어별':'추가';
  const body=Object.fromEntries(langs.map(k=>[k,areas[k].value]));
  const pair=Object.fromEntries(langs.map(k=>[k,[body[k].trimEnd(),...links.both,...links[k]].filter(Boolean).join('\n')]));
  return {valid:valid&&!picking,pair:{...pair,body,links,files}};
 };
}
function personFiles(p,pair=state.common){
 const files=pair?.files;
 return files?[...files.both,...files[p.lang]]:[];
}
function attachmentNames(p,pair=state.common){
 const files=personFiles(p,pair);
 return files.length?'직접 첨부 · '+files.map(f=>f.name).join(' / '):'';
}
