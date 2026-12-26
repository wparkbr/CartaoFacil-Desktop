function visibleChats(action, requested = '') {
  if (location.origin !== 'https://web.whatsapp.com' || window !== window.top) {
    return {error: 'wrong'};
  }

  const clean = s => (s || '').normalize('NFC').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  function onScreen(el) {
    if (!el) return false;
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || box.right < 0 || box.bottom < 0 ||
        box.top >= innerHeight || box.left >= innerWidth) return false;
    const x = Math.max(0, Math.min(innerWidth-1, box.left+Math.min(8,box.width/2)));
    const y = Math.max(0, Math.min(innerHeight-1, box.top+box.height/2));
    return el.contains(document.elementFromPoint(x,y));
  }
  const primary = row => {
    // A title wrapper may also contain localized screen-reader text for unread counts.
    const head = row.querySelector('[data-testid="cell-frame-title"]');
    if (head) {
      const label = head.querySelector('span[dir][title], span[title]');
      if (label) return label;
      if (head.hasAttribute('title') || !head.childElementCount) return head;
      return head.querySelector('span[dir="auto"],span[dir="ltr"]');
    }
    const legacy = row.querySelector('._ak8q span[title]');
    if (legacy) return legacy;
    const first = row.querySelector('span[dir="auto"],span[dir="ltr"],span[title][role="button"]');
    if (!first || first.closest('[data-testid*="secondary"],[data-testid*="preview"],._ak8k')) return null;
    return first.matches('[title]') ? first : first.querySelector('span[title]');
  };
  function titleOf(row) {
    // Only the primary title. Never use a row's innerText (includes message previews).
    const title = primary(row);
    if (!title || !onScreen(title)) return '';
    const name = clean(title.getAttribute('title') || title.textContent);
    if (!name || name.length > 150 || /[\r\n]/.test(name)) return '';
    return name;
  }
  const header = document.querySelector('#main header');
  function current() {
    if (!header) return '';
    const el = header.querySelector('[data-testid="conversation-info-header-chat-title"], span[dir="auto"][title], span[dir="ltr"][title], [data-testid="conversation-info-header-chat-title"] span');
    if (!onScreen(el)) return '';
    return clean(el.getAttribute('title') || el.textContent);
  }
  if (action !== 'open' || !requested) return {error:'unknown'};
  const pane = document.querySelector('#pane-side');
  const containers = new Set(document.querySelectorAll(
    '#pane-side, #side [role="grid"], [data-testid="chat-list"], [data-testid="drawer-left"] [role="list"], [data-testid="drawer-left"] [role="grid"], [data-testid="contact-list"], [data-testid="drawer-left"] [role="listbox"]'
  ));
  // New-chat drawer can replace the main list, depending on the Web layout.
  for (const el of document.querySelectorAll('#app [role="grid"], #app [role="list"], #app [role="listbox"]')) {
    if (!el.closest('#main, [data-testid="conversation-panel-wrapper"], [role="dialog"]') &&
        el.querySelector('[data-testid="cell-frame-container"], ._ak72, ._ak8q') &&
        el.getBoundingClientRect().left < innerWidth * 0.48) containers.add(el);
  }
  const rows = new Set();
  for (const box of containers) {
    if (box.closest('#main, [data-testid="conversation-panel-wrapper"]')) continue;
    for (const row of box.querySelectorAll('[role="row"], [role="listitem"], [role="option"], [data-testid="cell-frame-container"], ._ak72')) {
      if (row.closest('#main,footer,[data-testid="chatlist-panel-archived-button"]')) continue;
      // The archive shortcut shares the frame markup but lives outside the chat grid.
      if (pane?.contains(row) && pane.querySelector('[role="grid"]') &&
          !row.closest('[role="grid"] [role="row"]')) continue;
      const item = row.closest('[role="row"], [role="listitem"], [role="option"]') || row;
      if (item.querySelector('[data-icon*="group"],[data-icon*="community"],[data-icon*="broadcast"], [data-testid="group-avatar"]')) continue;
      rows.add(item);
    }
  }
  const matches = new Map();
  const titles = new Set();
  for (const row of rows) {
    const name = titleOf(row);
    if (!name) continue;
    const key = primary(row);
    if (titles.has(key)) continue;
    titles.add(key);
    if (!matches.has(name)) matches.set(name,[]);
    matches.get(name).push(row);
  }
  const found = matches.get(requested) || [];
  if (found.length > 1) return {error:'duplicate'};
  if (current() === requested) return {opened:true};
  if (!found.length) return {error:'offscreen'};
  const row = found[0];
  // WhatsApp handles chat selection on mouse-down in some releases.
  const target = primary(row)?.closest('[data-testid="cell-frame-container"], ._ak72, [role="gridcell"]') || row;
  if (!row.isConnected || titleOf(row) !== requested) return {error:'offscreen'};
  for (const type of ['mousedown','mouseup','click']) {
    if (!target.isConnected) break;
    target.dispatchEvent(new MouseEvent(type,{bubbles:true,cancelable:true,view:window,button:0,buttons:type==='mousedown'?1:0}));
  }
  return new Promise(resolve => {
    let tries = 0;
    const timer = setInterval(() => {
      const h = document.querySelector('#main header');
      const label = h?.querySelector('[data-testid="conversation-info-header-chat-title"],span[dir="auto"][title],span[dir="ltr"][title]');
      const ok = onScreen(label) && clean(label.getAttribute('title') || label.textContent) === requested;
      if (ok || ++tries >= 15) {
        clearInterval(timer);
        resolve(ok ? {opened:true} : {error:'unverified'});
      }
    },100);
  });
}