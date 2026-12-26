import {locale,t} from './i18n.js';
const channel=window.chrome.webview;
const jobs=new Map();
const post=data=>channel.postMessage(data);
let currentVersion='',updateStatus='',preview=true;
export const isPreview=()=>preview;
export const checkUpdate=()=>post({action:'checkUpdate'});
export function updateInfo(){
 const el=document.querySelector('#updateStatus');
 if(!el)return;
 const ready=updateStatus.startsWith('ready:');
 const messages={
  checking:t('자동 업데이트 확인 중…','Verificando atualizações…'),
  unavailable:t('설치한 앱에서 자동 업데이트를 사용할 수 있습니다.','Instale o aplicativo para receber atualizações automáticas.'),
  current:t('최신 베타 버전입니다.','Você está usando a versão beta mais recente.'),
  failed:t('업데이트를 확인하지 못했습니다. 다음 실행 때 다시 확인합니다.','Falha ao verificar atualizações. Tentaremos novamente ao abrir o aplicativo.')
 };
 const version=updateStatus.slice(6);
 el.textContent=ready?t(version+' 베타 준비 완료 · 앱을 닫으면 설치됩니다.','Beta '+version+' pronta. Feche o aplicativo para instalar.'):(messages[updateStatus]||'');
 document.querySelector('#updateVersion').textContent='Beta '+currentVersion;
 document.querySelector('#updateNow').disabled=updateStatus==='checking'||ready;
}
function banner(){
 document.querySelector('#previewNote').textContent=preview?
  t('미리보기 전용 · 복사와 완료 처리가 잠겨 있습니다.','Prévia • Não é possível copiar nem marcar como enviado.'):
  t('문구 준비 전용 · 전송은 메신저에서 직접 하세요.','Prepare a mensagem aqui e envie pelo próprio WhatsApp ou KakaoTalk.');
}
channel.addEventListener('message',({data})=>{
 if(typeof data.preview==='boolean'){
  preview=data.preview;
  document.body.classList.toggle('previewOnly',preview);
  banner();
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
  if(!['pickFiles','copyFiles','copyText'].includes(request.action))return reject(Error(t('지원하지 않는 작업입니다.','Ação não disponível.')));
  if(preview&&request.action!=='pickFiles')return reject(Error(t('미리보기 전용입니다.','Somente prévia.')));
  const id=crypto.randomUUID();
  const end=(err,value)=>{
   clearTimeout(timer);jobs.delete(id);
   if(err)reject(Error(err));else resolve(value);
  };
  const timer=setTimeout(()=>end(t('시간이 지났습니다. 클립보드를 확인하세요.','Tempo esgotado. Verifique a área de transferência.')),request.action==='pickFiles'?300000:12000);
  jobs.set(id,end);
  try{post({...request,id})}catch{end(t('앱과 연결할 수 없습니다.','Não foi possível conectar ao aplicativo.'))}
 });
}
export function syncLanguage(){
 banner();updateInfo();
 post({action:'init',lang:locale});
}
