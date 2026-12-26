async function sendOne({token,name,self,text}){
  if(location.origin!=='https://web.whatsapp.com'||window!==top||!name||!text.trim())return {error:'wrong'};
  const chat=globalThis.cartaoFacilChat;
  if(!token||chat?.token!==token||chat.name!==name||chat.self!==self||chat.used)return {error:'unverified'};
  chat.used=true;
  const clean=s=>s.normalize('NFC').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim();
  const unique=(root,selector)=>{
    const found=root?.querySelectorAll(selector);
    return found?.length===1?found[0]:null;
  };
  function getEditor(){
    if(document.hidden||chat!==globalThis.cartaoFacilChat||document.querySelector('[data-testid="new_chat_contact_picker_contents"]'))return null;
    const header=unique(document,'#main header');
    if(!header||header.querySelector('[data-testid*="group"],[data-icon*="group"],[data-icon*="broadcast"],[data-testid*="community"]'))return null;
    const title=unique(header,'[data-testid="conversation-info-header-chat-title"]');
    const marker=unique(header,'[data-testid="you-label"]');
    const box=unique(document,'#main footer [role="textbox"][contenteditable="true"]');
    if(self?(!marker?.innerText.trim()||!marker.getClientRects().length):header.querySelector('[data-testid="you-label"]'))return null;
    if(!title||title!==chat.heading||!title.getClientRects().length||clean(title.innerText)!==name||
       box!==chat.box||!box?.getClientRects().length||!clean(box.getAttribute('aria-label')||'').includes(name))return null;
    if(box.closest('footer').querySelector('[data-testid*="quoted"],[data-testid*="reply-preview"],[data-testid*="edit-message"]'))return null;
    return box;
  }
  // Lexical renders line breaks and emoji as elements. Compare the actual
  // draft with the preview including blank lines before enabling a send.
  function read(box){
    function line(node){
      if(node.nodeType===3)return node.nodeValue;
      if(node.tagName==='IMG')return node.alt||'';
      if(node.tagName==='BR')return node.nextSibling?'\n':'';
      return Array.from(node.childNodes,line).join('');
    }
    return Array.from(box.childNodes,line).join('\n').normalize('NFC');
  }
  const box=getEditor();
  if(!box)return {error:'unverified'};
  const matches=()=>getEditor()===box&&read(box)===text.normalize('NFC');
  const wait=()=>new Promise(resolve=>setTimeout(resolve,100));
  if(read(box)!=='')return {error:'draft'};
  box.focus();
  if(getEditor()!==box||read(box)!=='')return {error:'unverified'};
  const data=new DataTransfer();
  data.setData('text/plain',text);
  box.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
  const findButtons=()=>Array.from(box.closest('footer').querySelectorAll('button[aria-label],[role="button"][aria-label]'))
    .filter(el=>['보내기','send','enviar'].includes(el.getAttribute('aria-label').trim().toLowerCase()));
  let buttons=[];
  for(let i=0;i<15;i++){
    await wait();
    if(getEditor()!==box)return {error:'unverified'};
    if(matches()){
      buttons=findButtons();
      if(buttons.length)break;
    }
  }
  if(!matches())return {error:'mismatch'};
  const button=buttons[0];
  if(buttons.length!==1||button.disabled||button.getAttribute('aria-disabled')==='true')return {error:'sendButton'};
  const r=button.getBoundingClientRect();
  if(!button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))||!matches())return {error:'unverified'};
  button.click();
  for(let i=0;i<25;i++){
    await wait();
    if(getEditor()===box&&read(box)==='')return {submitted:true};
  }
  return {error:'uncertain'};
}