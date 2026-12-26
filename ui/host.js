const channel=window.chrome.webview;
const jobs=new Map();
const post=data=>channel.postMessage(data);
let currentVersion='',updateStatus='',preview=true;
export const isPreview=()=>preview;
export const checkUpdate=()=>post({action:'checkUpdate'});
export function updateInfo(){
 const el=document.querySelector('#updateStatus');
 if(!el)return;
 el.textContent=updateStatus;
 document.querySelector('#updateVersion').textContent='Beta '+currentVersion;
 document.querySelector('#updateNow').disabled=/확인 중|준비 완료/.test(updateStatus);
}
channel.addEventListener('message',({data})=>{
 if(typeof data.preview==='boolean'){
  preview=data.preview;
  document.body.classList.toggle('previewOnly',preview);
  document.querySelector('#previewNote').textContent=preview?'미리보기 전용 · 복사와 완료 처리가 잠겨 있습니다.':'문구 준비 전용 · 전송은 메신저에서 직접 하세요.';
 }
 if(data.update){
  currentVersion=data.version;updateStatus=data.update;
  document.querySelector('header h1').dataset.version=currentVersion+' Beta';
  updateInfo();return;
 }
 const end=jobs.get(data.id);
 if(end)end(data.error,data.result);
});
export function nativeCall(request){
 return new Promise((resolve,reject)=>{
  if(!['pickFiles','copyFiles','copyText'].includes(request.action))return reject(Error('지원하지 않는 작업입니다.'));
  if(preview&&request.action!=='pickFiles')return reject(Error('미리보기 전용입니다.'));
  const id=crypto.randomUUID();
  const end=(err,value)=>{
   clearTimeout(timer);jobs.delete(id);
   if(err)reject(Error(err));else resolve(value);
  };
  const timer=setTimeout(()=>end('시간이 지났습니다. 클립보드를 확인하세요.'),request.action==='pickFiles'?300000:12000);
  jobs.set(id,end);
  try{post({...request,id})}catch{end('앱과 연결할 수 없습니다.')}
 });
}
post({action:'init'});
