const channel=window.chrome.webview;
const jobs=new Map(),memory=new Map();
const post=data=>channel.postMessage(data);
export const session={
 async get(key){return {[key]:structuredClone(memory.get(key))}},
 async set(data){for(const [k,v] of Object.entries(data))memory.set(k,structuredClone(v))}
};
export const local={
 async get(key){
  const entries=key===null?Object.keys(localStorage):[key];
  return Object.fromEntries(entries.filter(k=>localStorage.getItem(k)!=null).map(k=>[k,JSON.parse(localStorage.getItem(k))]));
 },
 async set(data){for(const [k,v] of Object.entries(data))localStorage.setItem(k,JSON.stringify(v))},
 async remove(key){localStorage.removeItem(key)}
};
let currentVersion='',updateStatus='';
export function updateInfo(){
 const el=document.querySelector('#updateStatus');
 if(!el)return;
 el.textContent=updateStatus;
 document.querySelector('#updateVersion').textContent='Desktop '+currentVersion;
 document.querySelector('#updateNow').disabled=/확인 중|준비 완료/.test(updateStatus);
}
export function checkUpdate(){post({action:'checkUpdate'})}
let preview=true, status='loading';
export const isPreview=()=>preview;
export const supportsNative=()=>true;
const statusText={loading:'WhatsApp 연결 중…',login:'휴대폰의 연결된 기기에서 QR 코드를 스캔하세요.',ready:'WhatsApp Web 연결됨',waiting:'오른쪽에서 로그인 상태를 확인하세요.',offline:'인터넷 연결을 확인하고 다시 열어 주세요.'};
channel.addEventListener('message',({data})=>{
 if(data.update){
  currentVersion=data.version;updateStatus=data.update;
  document.querySelector('header h1').dataset.version=currentVersion;
  updateInfo();return;
 }
 if(data.status){
  status=data.status;preview=data.preview;
  document.body.classList.toggle('previewOnly',preview);
  document.querySelector('#connection').textContent=statusText[status]||statusText.waiting;
  document.querySelector('#network').classList.toggle('online',status==='ready');
  return;
 }
 const job=jobs.get(data.id);
 if(!job)return;
 if(data.progress!=null){job.progress(data.progress);return}
 job.end(data.error,data.result);
});
function cancel(id){post({action:'cancel',id})}
export function nativeCall(request,progress=()=>{},signal,id=crypto.randomUUID()){
 return new Promise((resolve,reject)=>{
  if(preview&&(request.action==='send'||request.op==='sendOne'))return reject(Error('미리보기 전용입니다.'));
  const abort=()=>{cancel(id);end('중단했습니다.')};
  const end=(err,value)=>{
   clearTimeout(timer);jobs.delete(id);signal?.removeEventListener('abort',abort);
   if(err)reject(Error(err));else resolve(value);
  };
  const timer=setTimeout(()=>{
   cancel(id);
   if(request.action==='send'||request.op==='sendOne')end(null,{error:'uncertain'});
   else end('응답 시간이 지났습니다. 연결을 확인하세요.');
  },request.op==='sendOne'||request.action==='send'?20000:315000);
  jobs.set(id,{end,progress});
  if(signal?.aborted)return abort();
  signal?.addEventListener('abort',abort,{once:true});
  post({...request,id});
 });
}
export async function prepareKakao(request,progress,signal,expired){
 const ticket=crypto.randomUUID();
 const result=await nativeCall({...request,action:'prepare'},progress,signal,ticket);
 if(!result.ready||signal.aborted)throw Error('채팅방을 다시 확인하세요.');
 const timer=setTimeout(()=>{cancel(ticket);expired('확인 시간이 지났습니다. 채팅을 다시 열어 주세요.')},300000);
 signal.addEventListener('abort',()=>{clearTimeout(timer);cancel(ticket)},{once:true});
 return async text=>{
  clearTimeout(timer);
  if(signal.aborted)return {error:'채팅 확인이 취소되었습니다.'};
  const {name,position,self}=request;
  try{
   const r=await nativeCall({action:'send',ticket,text,name,position,self});
   return r.error==='uncertain'?{}:r;
  }catch(e){return {error:e.message}}
 };
}
let listener;
export const watch=fn=>{listener=fn};
export async function execute({func,args}){
 const id=crypto.randomUUID();
 if(status==='login')return [{result:{error:'login'}}];
 const result=await nativeCall({action:'whatsapp',op:func.name,args},progress=>{
  listener(progress,{tab:{id:1},frameId:0},ok=>{if(!ok)cancel(id)});
 },null,id);
 return [{result}];
}
document.querySelector('#refreshWeb').onclick=()=>post({action:'reload'});
new MutationObserver(()=>post({action:'view',visible:document.documentElement.dataset.messenger==='wa'}))
 .observe(document.documentElement,{attributes:true,attributeFilter:['data-messenger']});
post({action:'init'});
