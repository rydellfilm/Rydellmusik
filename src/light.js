/* The "Light" look's own way of showing the page (Dary, Dec 27: a look that uses as little memory as possible).
   The panels under the band (Keyboard, Oscillator, Piano roll, Ideas ...) make the page 10 000 pixels tall. In this look a row of tabs
   opens the ones you want, and a closed one is not laid out or painted. Nothing is removed or reset: a closed panel keeps its settings
   and goes on sounding. In every other look the page is as before. The colours are in light.css; the meters read `lightLook` in meterdraw.js. */
const KEY='pulse16light',lit=()=>document.body.classList.contains('skin-light');
const wide=document.querySelector('.zwide');
if(wide){
 let open=['kb'];try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(Array.isArray(s))open=s}catch(e){}
 const mods=()=>[...wide.querySelectorAll(':scope>.mod[data-mod]')];
 const names={};document.querySelectorAll('.vlist [data-w]').forEach(b=>{const c=b.cloneNode(true);c.querySelectorAll('small,.vck').forEach(x=>x.remove());names[b.dataset.w]=c.textContent.trim()});
 const bar=document.createElement('div');bar.className='ltbar';bar.setAttribute('role','group');bar.setAttribute('aria-label','Panels');wide.prepend(bar);
 const shown=m=>open.includes(m.dataset.mod)&&!m.classList.contains('winoff');
 const draw=()=>{const M=mods();
  M.forEach(m=>{const v=shown(m)?'on':'off';if(m.dataset.lt!==v)m.dataset.lt=v});
  const want=M.map(m=>m.dataset.mod).join();
  if(bar.dataset.k!==want){bar.dataset.k=want;bar.innerHTML='<span>Open:</span>'+M.map(m=>`<button type="button" data-ltk="${m.dataset.mod}"></button>`).join('');
   bar.querySelectorAll('button').forEach(b=>{b.textContent=names[b.dataset.ltk]||b.dataset.ltk;b.title='Show or hide '+b.textContent+'. A hidden panel uses no memory for its picture, and keeps its settings'})}
  M.forEach(m=>bar.querySelector(`[data-ltk="${m.dataset.mod}"]`)?.setAttribute('aria-pressed',shown(m)))};
 const set=(k,v)=>{open=open.filter(x=>x!==k);if(v)open.push(k);try{localStorage.setItem(KEY,JSON.stringify(open))}catch(e){}draw()};
 bar.addEventListener('click',e=>{const k=e.target.closest('[data-ltk]')?.dataset.ltk;if(!k)return;const m=mods().find(x=>x.dataset.mod===k),v=!shown(m);
  set(k,v);if(v&&m.classList.contains('winoff'))window.__win?.show(k);else if(v&&m.classList.contains('closed'))m.querySelector('.mh')?.click()});
 /* anything that leads to a panel (View menu, Find a setting, "Drum machine", the mixer's Oscillator) opens it first */
 const reveal=el=>{if(!lit())return;const m=el.closest?.('.zwide>.mod[data-lt=off]');if(m)set(m.dataset.mod,true)};
 const go=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(...a){reveal(this);return go.apply(this,a)};
 window.__light={reveal};
 new MutationObserver(draw).observe(wide,{childList:true});
 const eye=new MutationObserver(draw);mods().forEach(m=>eye.observe(m,{attributes:true,attributeFilter:['class']})); /* ✕ and the View menu */
 draw()}
