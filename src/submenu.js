// Instrument lists open as a menu with one submenu per category (Guitars ▸, Basses ▸ …) instead of one long list to scroll.
// The <select> itself stays in the page and keeps its value, options and events: this only replaces the list the browser would open,
// so everything that reads, fills or mirrors a picker works as before. Lists that are not instruments open as usual.
import './submenu.css';
import {instCat} from './instcat.js';

const PICKERS='select[id^="snd-"],select[data-snd],#kit,#dkit,#lead2,#syKbInst,#songParts select[data-sp],#songParts select[data-ss],select[data-sti],select[data-lvsnd],select[data-stks],#jdUp,#jdLo,select[data-ptone],#apInst,#ssPreset,#pdPreset,#obPreset,#mtPerf,#icPreset,select[data-px^="#snd-"],select[data-px="#kit"],select[data-px="kit"],select[data-px="#lead2"],select[data-px="#syKbInst"],select[data-amp],select[data-am2],#tlSong';
const LONG=25; /* a category longer than this gets its own categories inside (Juno and Montage: every recorded instrument per part) */
const HOVER=140; /* ms before another category opens, so the pointer can cut the corner on its way to the open submenu */

const leaf=(o,sel)=>({t:o.textContent.trim(),v:o.value,on:o===sel.selectedOptions[0],off:o.disabled});
const byCat=(items,cat)=>{const m=new Map();for(const x of items){const c=cat(x);if(!m.has(c))m.set(c,[]);m.get(c).push(x)}return [...m].map(([t,sub])=>({t,sub}))};
// Live's lists are flat; the band's own picker for the same part knows each sound's category
function liveCats(sel){const id=sel.dataset.lvsnd,src=id==='drums'?document.getElementById('kit'):document.querySelector(`#players select[data-snd="${CSS.escape(id)}"]`),m=new Map();
 src?.querySelectorAll('optgroup').forEach(g=>[...g.children].forEach(o=>m.set(o.value,g.label)));return m}
export function treeOf(sel){
 const out=[];
 for(const n of sel.children){
  if(n.tagName==='OPTION'){if(!n.hidden)out.push(leaf(n,sel));continue}
  if(n.tagName!=='OPTGROUP'||!n.children.length)continue;
  const items=[...n.children].filter(o=>!o.hidden).map(o=>leaf(o,sel));if(!items.length)continue; /* hidden: removed for good in All instruments */
  if(sel.dataset.lvsnd&&n.label==='All sounds'){const m=liveCats(sel);if(m.size){const G=byCat(items,x=>m.get(x.v)||'');for(const g of G)g.t?out.push(g):out.push(...g.sub);continue}}
  let sub=items;
  if(items.length>LONG&&items.every(x=>x.v.startsWith('rec:'))){const G=byCat(items,x=>instCat(x.v.split(':').slice(2).join(':'),x.v.split(':')[1]));if(G.length>1)sub=G.sort((a,b)=>a.t.localeCompare(b.t,'en'))}
  out.push({t:n.label,sub})}
 return out}
const has=n=>n.on||!!n.sub?.some(has);

let sel=null,cols=[],timer=0,typed='',typedAt=0,box=null; /* cols: one per open level {el,nodes,i,up} */
const isOpen=()=>!!sel;
const narrow=()=>innerWidth<560;

export function close(){if(!sel)return;clearTimeout(timer);sel.removeAttribute('aria-activedescendant');sel=null;cols=[];typed='';try{box.hidePopover?.()}catch(e){}box.hidden=true;box.textContent=''}

function column(nodes,anchor,up){
 const el=document.createElement('div');el.className='smc';el.setAttribute('role','menu');const lv=cols.length;
 if(up&&narrow()){const b=document.createElement('button');b.type='button';b.tabIndex=-1;b.className='smb';b.textContent='‹ '+up;b.addEventListener('click',()=>{cut(lv);mark(lv-1,cols[lv-1].i)});el.append(b)}
 nodes.forEach((n,i)=>{const b=document.createElement('button');b.type='button';b.tabIndex=-1;b.id=`sm-${lv}-${i}`;b.dataset.i=i;b.disabled=!!n.off;
  b.setAttribute('role',n.sub?'menuitem':'menuitemradio');if(n.sub){b.setAttribute('aria-haspopup','true');b.setAttribute('aria-expanded','false')}else b.setAttribute('aria-checked',String(!!n.on));
  if(has(n))b.classList.add('cur');
  const t=document.createElement('span');t.textContent=n.t;b.append(t);if(n.sub){const a=document.createElement('i');a.textContent='›';a.setAttribute('aria-hidden','true');b.append(a)}
  el.append(b)});
 el.addEventListener('mousemove',e=>{const b=e.target.closest('[data-i]');if(!b||narrow())return;const i=+b.dataset.i;if(cols[lv]?.i===i)return;
  clearTimeout(timer);if(cols.length===lv+1){go(lv,i);return}timer=setTimeout(()=>{if(cols[lv])go(lv,i)},HOVER)});
 el.addEventListener('mouseenter',()=>{if(lv<cols.length)clearTimeout(timer)});
 el.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;clearTimeout(timer);const i=+b.dataset.i;nodes[i].sub?go(lv,i):pick(nodes[i])});
 box.append(el);cols.push({el,nodes,i:-1});place(el,anchor,lv)}
// First level: under the picker (above it when there is more room there). Next levels: beside the row, on the left when the right side is full.
function place(el,r,lv){
 const m=6,w=el.offsetWidth,W=innerWidth,H=innerHeight;let x,y;
 if(!lv){const below=H-r.bottom-m,above=r.top-m,h=el.offsetHeight,dn=h<=below||below>=above;el.style.maxHeight=Math.max(120,dn?below-2:above-2)+'px';y=dn?r.bottom+2:Math.max(m,r.top-2-Math.min(h,above-2));x=r.left}
 else if(narrow()){const p=cols[0].el;p.classList.add('smhide');cols[lv-1].el.classList.add('smhide');el.style.maxHeight=(H-2*m)+'px';x=parseFloat(p.style.left);y=Math.min(parseFloat(p.style.top),H-m-el.offsetHeight)}
 else{el.style.maxHeight=(H-2*m)+'px';x=r.right-2;if(x+w>W-m)x=r.left-w+2;y=Math.min(r.top-5,H-m-el.offsetHeight)}
 el.style.left=Math.max(m,Math.min(W-w-m,x))+'px';el.style.top=Math.max(m,y)+'px'}
function cut(lv){while(cols.length>lv)cols.pop().el.remove();cols[lv-1]?.el.classList.remove('smhide');cols[lv-1]?.el.querySelectorAll('[aria-expanded=true]').forEach(b=>b.setAttribute('aria-expanded','false'))}
function mark(lv,i){const c=cols[lv];c.i=i;c.el.querySelectorAll('.hot').forEach(b=>b.classList.remove('hot'));const b=c.el.querySelector(`[data-i="${i}"]`);if(b){b.classList.add('hot');b.scrollIntoView({block:'nearest'});sel.setAttribute('aria-activedescendant',b.id)}return b}
function go(lv,i,into){ /* highlight row i on level lv and open its submenu */
 cut(lv+1);const b=mark(lv,i),n=cols[lv].nodes[i];if(!b||!n?.sub)return;b.setAttribute('aria-expanded','true');column(n.sub,b.getBoundingClientRect(),n.t);if(into){const k=n.sub.findIndex(has);mark(lv+1,Math.max(0,k))}}

function openFor(s){
 const T=treeOf(s);if(T.length<2||!T.some(n=>n.sub))return false; /* nothing to split: the ordinary list */
 close();sel=s;
 if(!box){box=document.createElement('div');box.id='submenu';box.setAttribute('popover','manual');document.body.append(box)}
 box.hidden=false;try{box.showPopover?.()}catch(e){} /* top layer: above the mixer, floating windows and full screen */
 column(T,s.getBoundingClientRect());
 const k=T.findIndex(has);if(k>=0){if(narrow())mark(0,k);else{go(0,k);const c=cols[1];if(c){const j=c.nodes.findIndex(has);if(c.nodes[j]?.sub)go(1,j);const l=cols[cols.length-1],q=l.nodes.findIndex(n=>n.on);if(q>=0)l.el.querySelector(`[data-i="${q}"]`)?.scrollIntoView({block:'nearest'})}}}
 return true}
// The mixer may have redrawn the picker while the menu was open: find the same one again
function alive(s){if(s.isConnected)return s;if(s.id)return document.getElementById(s.id);const a=[...s.attributes].find(x=>x.name.startsWith('data-'));return a?[...document.querySelectorAll(`select[${a.name}="${CSS.escape(a.value)}"]`)].find(x=>x.className===s.className&&x.getClientRects().length)||null:null}
function pick(n){if(n.off)return;const s=alive(sel);close();if(!s||s.value===n.v)return;s.value=n.v;if(s.value!==n.v)return;
 s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}

// Typing jumps to the first sound that starts with the letters (else has a word that does), in any category
function find(q){let hit=null,soft=null;const walk=(L,path)=>{for(let i=0;i<L.length&&!hit;i++){const n=L[i],p=[...path,i];if(n.sub){walk(n.sub,p);continue}if(n.off)continue;const t=n.t.toLowerCase();if(t.startsWith(q))hit=p;else if(!soft&&t.includes(' '+q))soft=p}};walk(cols[0].nodes,[]);
 const p=hit||soft;if(p){cut(1);p.forEach((i,lv)=>go(lv,i))}}
function step(d){const lv=active(),c=cols[lv],N=c.nodes.length;let i=c.i;for(let k=0;k<N;k++){i=(i+d+N)%N;if(!c.nodes[i].off)break}go(lv,i)}
const active=()=>{let l=cols.length-1;while(l>0&&cols[l].i<0)l--;return l}; /* the deepest level with a highlighted row */

function key(e){
 if(!isOpen()){const s=e.target;if(s?.tagName==='SELECT'&&!s.disabled&&s.matches(PICKERS)&&((e.altKey&&e.key==='ArrowDown')||(e.key==='Enter'&&!e.ctrlKey&&!e.altKey&&!e.metaKey))&&openFor(s)){e.preventDefault();e.stopImmediatePropagation()}return}
 if(e.key==='Tab'||/^F\d+$/.test(e.key)||e.ctrlKey||e.metaKey){if(!/^(Control|Meta)$/.test(e.key))close();return}
 e.preventDefault();e.stopImmediatePropagation(); /* the letters are not notes and Space is not Play while a menu is open */
 const lv=active(),c=cols[lv],n=c.nodes[c.i];
 if(e.key==='Escape')close();
 else if(e.key==='ArrowDown')step(1);else if(e.key==='ArrowUp')step(-1);
 else if(e.key==='Home'){c.i=-1;step(1)}else if(e.key==='End'){c.i=0;step(-1)}
 else if(e.key==='ArrowRight'){if(n?.sub)go(lv,c.i,true)}
 else if(e.key==='ArrowLeft'){if(lv){const i=cols[lv-1].i;go(lv-1,i)}}
 else if(e.key==='Enter'||(e.key===' '&&!(typed&&e.timeStamp-typedAt<900))){if(n?.sub)go(lv,c.i,true);else if(n)pick(n)}
 else if(e.key.length===1){typed=(e.timeStamp-typedAt<900?typed:'')+e.key.toLowerCase();typedAt=e.timeStamp;find(typed)}}

export function initSubmenu(){
 addEventListener('mousedown',e=>{
  if(box?.contains(e.target)){e.preventDefault();return} /* the picker keeps the focus, so nobody redraws it meanwhile */
  const s=e.target.closest?.('select');
  if(isOpen()){const same=s===sel;close();if(same){e.preventDefault();return}}
  if(e.button||!s||s.disabled||s.multiple||s.size>1||!s.matches(PICKERS))return;
  if(openFor(s)){e.preventDefault();s.focus({preventScroll:true})}},true);
 addEventListener('keydown',key,true);
 addEventListener('resize',close);addEventListener('blur',e=>{if(e.target===window)close()});
 addEventListener('scroll',e=>{if(isOpen()&&!box.contains(e.target)&&(e.target===document||e.target.contains?.(sel)))close()},true);
}
