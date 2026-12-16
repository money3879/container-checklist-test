/* Shared asynchronous dialogs. */
(() => {
  'use strict';
  let queue = Promise.resolve();
  function open(kind, message, options = {}) {
    const task = () => new Promise(resolve => {
      const previous = document.activeElement;
      const dlg = document.createElement('dialog');
      dlg.className = 'ctr-dialog';
      const title = document.createElement('h2'); title.id = 'ctr-dialog-title'; title.textContent = options.title || (kind === 'alert' ? '系統提示' : kind === 'prompt' ? '輸入資料' : '確認操作');
      dlg.setAttribute('aria-labelledby', title.id);
      const body = document.createElement('div'); body.className = 'ctr-dialog-message'; body.textContent = String(message ?? '');
      const form = document.createElement('form');
      let input;
      if (kind === 'prompt') { input = document.createElement('input'); input.type = 'text'; input.value = options.value ?? ''; input.setAttribute('aria-label', title.textContent); input.className = 'ctr-dialog-input'; }
      const actions = document.createElement("div"); actions.className = "ctr-dialog-actions";
      const buttons = [];
      const finish = value => { dlg.close(); dlg.remove(); if (previous?.isConnected) previous.focus(); resolve(value); };
      if (kind !== 'alert') { const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = options.cancel || '取消'; cancel.onclick = () => finish(kind === 'prompt' ? null : false); actions.append(cancel); buttons.push(cancel); }
      const ok = document.createElement('button'); ok.type = 'submit'; ok.className = 'ctr-dialog-primary'; ok.textContent = options.ok || '確定'; actions.append(ok); buttons.push(ok);
      form.append(title, body); if(input) form.append(input); form.append(actions); dlg.append(form);
      form.addEventListener('submit', e => { e.preventDefault(); finish(input ? input.value : true); });
      dlg.addEventListener('cancel', e => e.preventDefault());
      dlg.addEventListener('keydown', e => {
        if(e.isComposing || e.keyCode === 229) return;
        const i = buttons.indexOf(document.activeElement);
        if(i >= 0 && ['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault(); buttons[Math.max(0,Math.min(buttons.length-1,i+(e.key==='ArrowLeft'?-1:1)))].focus(); }
        if(e.key === 'Enter' && i >= 0) { e.preventDefault(); if(!e.repeat) buttons[i].click(); }
      });
      document.body.append(dlg); dlg.showModal(); (input || ok).focus(); if(input) input.select();
    });
    const result = queue.then(task); queue = result.catch(() => {}); return result;
  }
  window.CTRDialog = {alert:(m,o)=>open('alert',m,o), confirm:(m,o)=>open('confirm',m,o), prompt:(m,v,o)=>open('prompt',m,{...o,value:v})};
})();

/* Keyboard support for existing form overlays; preserve their validation and handlers. */
(() => {
  const selector = '.dlg-overlay,.confirm-overlay,.overlay,.import-overlay';
  const visible = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const getButtons = el => [...el.querySelectorAll('.dlg-btns button,.confirm-btns button,.dlgbuttons button,.iactions button,.detail-panel .close-btn')].filter(b=>visible(b)&&!b.disabled);
  const active = () => [...document.querySelectorAll(selector)].filter(el=>visible(el)&&getButtons(el).length).at(-1);
  let last;
  function sync() {
    const el=active(); if(el===last)return; last=el;
    if(!el)return;
    const current=document.activeElement;
    if(el.contains(current)&&current.matches('input,textarea,select'))return;
    getButtons(el).at(-1)?.focus();
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const observer=new MutationObserver(sync);
    observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['class','style','hidden']});
    sync();
  });
  document.addEventListener('click',e=>{if(e.target.matches?.(selector)&&active()===e.target){e.preventDefault();e.stopImmediatePropagation();}},true);
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.keyCode===229||document.querySelector('.ctr-dialog[open]'))return;
    const el=active(); if(!el)return;
    const b=getButtons(el), current=document.activeElement, i=b.indexOf(current);
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();return;}
    if(i>=0&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();e.stopImmediatePropagation();b[Math.max(0,Math.min(b.length-1,i+(e.key==='ArrowLeft'?-1:1)))].focus();
    }else if(e.key==='Enter'&&!current?.matches('textarea,select,[contenteditable=true],input[type=file],input[type=checkbox],input[type=radio]')){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)(i>=0?b[i]:b.at(-1))?.click();
    }
  },true);
})();
