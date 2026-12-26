async function directoryTask(job) {
  if (location.origin !== 'https://web.whatsapp.com' || window !== top) return {error:'wrong'};
  const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
  const pickerSelector = '[data-testid="new_chat_contact_picker_contents"]';
  const listSelector = '[data-testid="contact-list-key"]';
  const rowSelector = '[role="listitem"][data-testid^="list-item-"]';
  const excluded = '[data-testid="section-header"],[data-testid="message-yourself-row"],[data-testid="you-label"],[data-testid*="broadcast"],[data-testid*="group"],[data-testid*="community"],[data-icon*="group"],[data-icon*="community"],[data-icon*="broadcast"]';
  const clean = s => s.normalize('NFC').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim();
  function selfContact(root){
    const rows=root.querySelectorAll('[data-testid="message-yourself-row"]');
    if(rows.length!==1 || !rows[0].querySelector('[data-testid="you-label"]'))return null;
    const label=rows[0].querySelector('[data-testid="cell-frame-title"] span[title]');
    const name=clean(label?.title||'');
    if(!name||name.length>150||/[\r\n]/.test(name))return null;
    return {name,label};
  }
  const visible = el => {
    if(!el || el.disabled || el.getAttribute('aria-disabled')==='true')return false;
    const b=el.getBoundingClientRect();
    return b.width>0 && b.height>0 && el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
  };
  function readItem(row){
    if(row.querySelector(excluded))return {type:'skip'};
    const frame=row.querySelector('[data-testid="cell-frame-container"]');
    const button=frame?.closest('[role="button"]');
    const title=frame?.querySelector('[data-testid="cell-frame-title"] span[dir][title]');
    if(!button || !row.contains(button) || !title || button.getAttribute('aria-disabled')==='true')return {type:'other'};
    const name=clean(title.getAttribute('title'));
    if(!name || name.length>150 || /[\r\n]/.test(name))return {type:'other'};
    return {type:'person',name};
  }
  const findButton=(root,labels)=>Array.from(root.querySelectorAll('button[aria-label]'))
    .find(el=>labels.includes(el.getAttribute('aria-label').trim().toLowerCase()) && visible(el));
  let picker=document.querySelector(pickerSelector),scroller,previousTop=0,opened=false;
  const hasQuery=()=>Array.from(picker.querySelectorAll('input:not([type=hidden]),[role="textbox"]'))
    .some(el=>(el.value??el.innerText??'').trim().length>0);
  const stop=error=>{throw new Error(error)};
  async function report(covered,total){
    if(document.hidden)stop('cancelled');
    let answer;
    try{answer=await windowProgress({type:'cf-progress',token:job.token,covered,total})}catch{}
    if(answer!==true)stop('cancelled');
  }
  try{
    await report(0,0);
    if(!picker){
      const button=findButton(document,['새 대화','새 채팅','nova conversa','novo bate-papo','new chat','nuevo chat']);
      if(!button || !button.closest('header'))stop('picker');
      button.click();
      opened=true;
    }
    let list;
    for(let t=0;t<60;t++){
      picker=document.querySelector(pickerSelector);
      list=picker?.querySelector(listSelector);
      if(list?.querySelector(rowSelector))break;
      await wait(100);
      if(t%5===4)await report(0,0);
    }
    if(!list?.querySelector(rowSelector))stop('directory');
    if(hasQuery())stop('search');
    for(let e=list;e && e!==picker;e=e.parentElement){
      if(e.clientHeight>0 && /^(auto|scroll)$/.test(getComputedStyle(e).overflowY)){scroller=e;break}
    }
    if(!scroller)stop('directory');
    previousTop=scroller.scrollTop;
    const go=y=>scroller.scrollTo({top:Math.max(0,y),behavior:'instant'});
    const safe=()=>{
      if(!picker.isConnected||!scroller.isConnected||!list.isConnected||document.hidden)stop('cancelled');
      if(hasQuery())stop('search');
    };
    go(0);
    await wait(290);
    safe();
    const own=selfContact(picker);
    const first=list.querySelector(rowSelector);
    if(!first)stop('directory');
    const step=first.getBoundingClientRect().height;
    const canvas=first.parentElement;
    const offset=()=>canvas.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop;
    if(!step||step<20||!canvas.clientHeight)stop('layout');
    // WhatsApp recycles list-item-N identifiers as its viewport moves. The
    // position inside the full-height spacer, not that ID, identifies a row.
    const indexOf=row=>{
      const rect=row.getBoundingClientRect();
      const pos=(rect.top-canvas.getBoundingClientRect().top)/step;
      if(Math.abs(pos-Math.round(pos))>.08||Math.abs(rect.height-step)>1)stop('layout');
      return Math.round(pos);
    };
    // A contact can only be opened after a separate, explicit button click.
    // The scan never enters this branch, including on cancellation or retry.
    if(job.mode==='open'){
      delete globalThis.cartaoFacilChat;
      if(!job.owner||own?.name!==job.owner)stop('account');
      let label,target;
      if(job.self===true){
        if(!own||own.name!==job.name)stop('unverified');
        label=own.label;
        target=label.closest('[data-testid="message-yourself-row"]');
      }else{
        if(!Number.isSafeInteger(job.index)||job.index<0)stop('offscreen');
        go(offset()+job.index*step-(scroller.clientHeight-step)/2);
        await wait(350);safe();
        const row=Array.from(list.querySelectorAll(rowSelector)).find(el=>indexOf(el)===job.index);
        const item=row && readItem(row);
        target=row?.querySelector('[data-testid="cell-frame-container"]')?.closest('[role="button"]');
        if(!item||item.type!=='person'||item.name!==job.name||!visible(target))stop('offscreen');
        label=target.querySelector('[data-testid="cell-frame-title"] span[dir][title]');
      }
      // The outer role=button is a layout wrapper on WhatsApp Business.
      // Dispatch only to the verified contact title, never a global coordinate.
      if(!target||!visible(label)||clean(label.title)!==job.name)stop('offscreen');
      await report(0,0);
      safe();
      const rect=label.getBoundingClientRect();
      const coords={clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2};
      for(const type of ['pointerdown','mousedown','pointerup','mouseup','click']){
        if(!label.isConnected||!target.contains(label)||clean(label.title)!==job.name)break;
        const settings={...coords,view:window,bubbles:true,cancelable:true,composed:true,button:0,
          buttons:type.endsWith('down')?1:0,detail:1,pointerId:1,pointerType:'mouse',isPrimary:true};
        const EventClass=type.startsWith('pointer')?PointerEvent:MouseEvent;
        label.dispatchEvent(new EventClass(type,settings));
      }
      for(let i=0;i<35;i++){
        await wait(100);
        const header=document.querySelector('#main header, [data-testid="conversation-panel-wrapper"] header');
        const title=header?.querySelector('[data-testid="conversation-info-header-chat-title"] span[title], [data-testid="conversation-info-header-chat-title"], span[dir="auto"][title], span[dir="ltr"][title]');
        const box=document.querySelector('#main footer [role="textbox"][contenteditable="true"]');
        const heading=header?.querySelector('[data-testid="conversation-info-header-chat-title"]');
        if(!picker.isConnected&&title&&box&&heading&&clean(title.getAttribute('title')||title.textContent)===job.name
          &&!!header.querySelector('[data-testid="you-label"]')===!!job.self){
          // The isolated world retains these exact nodes between scripting calls.
          // A tab reload or a replaced conversation invalidates the selection.
          globalThis.cartaoFacilChat={heading,box,token:job.token,name:job.name,self:job.self};
          return {opened:true,token:job.token};
        }
      }
      return {error:'unverified'};
    }
    if(job.mode!=='scan')stop('cancelled');

    const rows=new Map();
    let total=0,stable=0,stalled=0,next=0,missingTries=0;
    const started=Date.now();
    while(Date.now()-started<300000){
      safe();
      if(!canvas.isConnected || !scroller.clientHeight)stop('layout');
      const estimate=canvas.getBoundingClientRect().height/step;
      if(Math.abs(Math.round(estimate)-estimate)>.1||estimate<1)stop('layout');
      const n=Math.round(estimate);
      if(n<total)stop('changed');
      if(total!==n){stable=0;total=n}
      const before=rows.size;
      const bounds=scroller.getBoundingClientRect();
      for(const row of list.querySelectorAll(rowSelector)){
        const b=row.getBoundingClientRect();
        if(b.bottom<=bounds.top||b.top>=bounds.bottom||!b.height)continue;
        const index=indexOf(row);
        if(!Number.isSafeInteger(index)||index<0||index>=total)stop('layout');
        const item=readItem(row);
        const old=rows.get(index);
        if(old?.name && item.name && old.name!==item.name)stop('changed');
        if(!old||old.type==='other')rows.set(index,item);
      }
      while(rows.has(next))next++;
      await report(rows.size,total);
      safe();
      const max=Math.max(0,scroller.scrollHeight-scroller.clientHeight);
      const pos=scroller.scrollTop;
      if(max-pos<=2){
        if(next<total){
          if(++missingTries>6)stop('incomplete');
          go(offset()+next*step-step);
          stable=0;
        }else if(++stable>=5){
          const people=[];
          let other=0,skip=0;
          for(let i=0;i<total;i++){
            const item=rows.get(i);
            if(!item)stop('incomplete');
            if(item.type==='person')people.push({name:item.name,index:i});
            else if(item.type==='skip')skip++;
            else other++;
          }
          if(!people.length&&!own)stop('directory');
          return {people,selfName:own?.name||null,total,other,skip};
        }
        await wait(240);
      }else{
        stable=0;
        stalled=rows.size===before?stalled+1:0;
        if(stalled>12)stop('incomplete');
        if(!stalled)go(Math.min(max,pos+Math.max(step,Math.floor(scroller.clientHeight*.77))));
        await wait(stalled?220:130);
      }
    }
    stop('incomplete');
  }catch(e){
    return {error:['picker','directory','search','layout','changed','cancelled','incomplete','offscreen','unverified','account'].includes(e.message)?e.message:'directory'};
  }finally{
    if(scroller?.isConnected)scroller.scrollTo({top:previousTop,behavior:'instant'});
    if(opened&&picker?.isConnected&&!hasQuery()){
      findButton(picker,['뒤로','voltar','back','atrás'])?.click();
    }
  }
}