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
      const finish = value => { dlg.close(); dlg.remove(); if (previous?.isConnected) previous.focus({preventScroll:true}); resolve(value); };
      if (kind !== 'alert') { const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = options.cancel || '取消'; cancel.onclick = () => finish(kind === 'prompt' ? null : false); actions.append(cancel); buttons.push(cancel); }
      const ok = document.createElement('button'); ok.type = 'submit'; ok.className = 'ctr-dialog-primary'; ok.textContent = options.ok || '確定'; actions.append(ok); buttons.push(ok);
      const content = document.createElement('div'); content.className = 'ctr-dialog-content'; content.append(body); if(input) content.append(input); form.append(title, content, actions); dlg.append(form);
      form.addEventListener('submit', e => { e.preventDefault(); finish(input ? input.value : true); });
      dlg.addEventListener('cancel', e => e.preventDefault());
      dlg.addEventListener('keydown', e => {
        if(e.isComposing || e.keyCode === 229) return;
        const i = buttons.indexOf(document.activeElement);
        if(i >= 0 && ['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault(); buttons[Math.max(0,Math.min(buttons.length-1,i+(e.key==='ArrowLeft'?-1:1)))].focus(); }
        if(e.key === 'Enter' && input && document.activeElement === input) { e.preventDefault(); return; }
        if(e.key === 'Enter' && i >= 0) { e.preventDefault(); if(!e.repeat) buttons[i].click(); }
      });
      document.body.append(dlg); dlg.showModal(); (input || ok).focus({preventScroll:true}); if(input) input.select();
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
  const panelSelector = '.dlg-box,.confirm-box,.dialog,.ipanel,.detail-panel';
  const actionSelector = '.dlg-btns,.confirm-btns,.dlgbuttons,.iactions,.close-btn';
  const editable = 'input:not([type=hidden]):not([type=file]),textarea,select,[contenteditable=true]';
  function layout(el) {
    const panel=el.querySelector(panelSelector);
    if(!panel || panel.classList.contains('ctr-split-panel')) return;
    const children=[...panel.children];
    const actions=children.filter(n=>n.matches(actionSelector));
    if(!actions.length) return;
    const heading=children.find(n=>n.matches('h2,h3'));
    const content=document.createElement('div'); content.className='ctr-dialog-content';
    const footer=document.createElement('div'); footer.className='ctr-dialog-footer';
    panel.insertBefore(content,actions[0]);
    for(const n of children) if(n!==heading&&!actions.includes(n)) content.append(n);
    panel.append(footer); for(const n of actions) footer.append(n);
    panel.classList.add('ctr-split-panel');
  }
  let last;
  function sync() {
    const el=active(); if(el===last)return; last=el;
    if(!el)return;
    layout(el);
    const content=el.querySelector('.ctr-dialog-content');
    if(content)content.scrollTop=0;
    const current=document.activeElement;
    const fields=[...el.querySelectorAll(editable)].filter(n=>visible(n)&&!n.disabled);
    const isImport=el.matches('.import-overlay,#dlg-import-consignees');
    if(fields.length&&!isImport){
      if(!el.contains(current)||!current.matches(editable)){
        const panel=el.querySelector(panelSelector);
        if(panel){panel.tabIndex=-1;panel.focus({preventScroll:true});}
      }
      return;
    }
    if(el.contains(current)&&current.matches(editable))return;
    getButtons(el).at(-1)?.focus({preventScroll:true});
  }
  document.addEventListener('DOMContentLoaded',()=>{
    document.querySelectorAll(selector).forEach(layout);
    const observer=new MutationObserver(sync);
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','hidden','disabled']});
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
    }else if(e.key==='Enter'&&i>=0){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)b[i]?.click();
    }
  },true);
})();

/* Modal isolation: lock background interaction and scrolling for every shared overlay. */
(() => {
  const selector='.dlg-overlay,.confirm-overlay,.overlay,.import-overlay,dialog[open]';
  const visible=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  const current=()=>{const a=[...document.querySelectorAll(selector)].filter(e=>visible(e)&&(e.matches('dialog[open]')||e.querySelector('.dlg-box,.confirm-box,.dialog,.ipanel,.detail-panel')));return a.filter(e=>e.matches('dialog[open]')).at(-1)||a.at(-1);};
  const panel=e=>e.matches('dialog')?e:e.querySelector('.dlg-box,.confirm-box,.dialog,.ipanel,.detail-panel');
  let top=null, saved=null, changed=[];
  function restoreInert(){for(const e of changed)e.inert=false;changed=[];}
  function isolate(e){for(let n=e;n&&n!==document.body;n=n.parentElement){for(const sibling of n.parentElement.children){if(sibling!==n&&!sibling.inert){sibling.inert=true;changed.push(sibling);}}}}
  function sync(){
    const next=current();if(next===top)return;
    restoreInert();top=next;
    if(next){
      if(!saved){saved={x:window.scrollX,y:window.scrollY,styles:['position','top','left','width','overflow'].map(k=>[k,document.body.style.getPropertyValue(k),document.body.style.getPropertyPriority(k)])};
        document.body.style.setProperty('position','fixed','important');document.body.style.setProperty('top',-saved.y+'px','important');document.body.style.setProperty('left',-saved.x+'px','important');document.body.style.setProperty('width','100%','important');document.body.style.setProperty('overflow','hidden','important');document.documentElement.classList.add('ctr-modal-locked');}
      isolate(next);
      const p=panel(next);if(p&&!next.matches('dialog')){p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');}
      if(p&&!p.contains(document.activeElement)){p.tabIndex=-1;p.focus({preventScroll:true});}
    }else if(saved){const old=saved;saved=null;for(const [k,v,priority] of old.styles){if(v)document.body.style.setProperty(k,v,priority);else document.body.style.removeProperty(k);}document.documentElement.classList.remove('ctr-modal-locked');window.scrollTo(old.x,old.y);}
  }
  const block=e=>{e.preventDefault();e.stopImmediatePropagation();};
  function guard(e){const modal=current();if(!modal)return;const p=panel(modal);if(!p||!p.contains(e.target))block(e);}
  for(const type of ['pointerdown','pointerup','mousedown','mouseup','click','dblclick','contextmenu','touchstart','touchend','wheel','touchmove'])window.addEventListener(type,guard,{capture:true,passive:false});
  window.addEventListener('focusin',e=>{const m=current();const p=m&&panel(m);if(p&&!p.contains(e.target)){e.stopImmediatePropagation();p.tabIndex=-1;p.focus({preventScroll:true});}},true);
  window.addEventListener('keydown',e=>{
    const m=current(),p=m&&panel(m);if(!p)return;
    if(e.key==='Tab'){
      const nodes=[...p.querySelectorAll('button,input,select,textarea,a[href],[tabindex],[contenteditable=true]')].filter(n=>!n.disabled&&n.tabIndex>=0&&visible(n)&&!n.closest('[inert]'));
      const i=nodes.indexOf(document.activeElement);
      if(!nodes.length||i<0||(e.shiftKey?i===0:i===nodes.length-1)){block(e);(nodes.length?nodes[e.shiftKey?nodes.length-1:0]:p).focus({preventScroll:true});}
    }else if(!p.contains(e.target))block(e);
  },true);
  document.addEventListener('DOMContentLoaded',()=>{new MutationObserver(sync).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','hidden','open']});sync();});
})();
