import './timeline.css';
// Timeline (Dary, Dec 20: "se min låt över en timeline med separata spår för varje instrument", like GarageBand):
// a window with one track per instrument and the bars of the song left to right. Each track holds blocks (regions):
// the instrument plays only inside its blocks. Drag a block to move it, drag its edges to make it longer or shorter,
// drag on an empty part of a track to draw a new block, double-click (or Delete) removes one.
// State lives in the song settings: S.tl = {on, bars, lanes:{id:[{s,l}]}} (bars counted from 0). A track with no
// entry plays the whole song, so nothing changes until you edit. main.js asks tlOff(id,bar) while scheduling,
// so every edit is heard at the next beat, also while the song plays.
export function tlOff(S,id,bar,len){const T=S.tl;if(!T?.on)return false;const L=T.lanes?.[id];if(!L)return false;
 const n=Math.max(1,len||T.bars||16),b=((bar%n)+n)%n;return !L.some(r=>b>=r.s&&b<r.s+r.l)}

export function initTimeline(api){ /* api: {S(), save(), lanes(), sections(), len(), playing(), startAt(bar), stop(), pos(), toggleOn(id)} */
 const $=id=>document.getElementById(id);
 const COL={drums:'#f0b429',bass:'#9b7bff',gtr:'#ff7a45',gtrb:'#ff9f6e',ep:'#35b8ad',harp:'#4da3ff',harpb:'#79bbff',vox:'#e76fb3'},XC=['#8bc34a','#c0ca33','#26c6da','#ab47bc','#ffa726','#78909c'];
 const col=(id,i)=>COL[id]||XC[i%XC.length];
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 let FIT=true,PX=+localStorage.getItem('pulse16tlzoom')||28,sel=null,open=false,raf=0;
 const T=()=>{const S=api.S();if(!S.tl)S.tl={on:false,bars:16,lanes:{}};S.tl.lanes=S.tl.lanes||{};return S.tl};
 const LEN=()=>Math.max(1,api.len()||T().bars||16);

 /* button next to Mixer in the top bar */
 const btn=document.createElement('button');btn.className='btn drtop';btn.id='tlBtn';btn.type='button';btn.textContent='Timeline';btn.title='Timeline (F6): your song bar by bar, one track per instrument. Drag blocks to choose where each instrument plays';btn.setAttribute('aria-pressed','false');
 {const m=$('mixBtn');if(m)m.after(btn);else document.querySelector('.top')?.append(btn)}
 const box=document.createElement('div');box.id='timeline';box.className='tl';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Timeline');document.body.append(box);
 box.innerHTML=`<div class="tlh"><b>Timeline</b>
  <button class="btn sm" id="tlOn" type="button" aria-pressed="false" title="On: each instrument plays only inside its blocks. Off: everything plays the whole time, as before">Follow timeline</button>
  <button class="btn sm" id="tlPlay" type="button" title="Play the song from the start (click a bar number to start there)">▶ Play</button>
  <span class="tlgrp"><span class="tllab">Length</span><button class="btn sm" id="tlLess" type="button" aria-label="Shorter song">−</button><span id="tlLen"></span><button class="btn sm" id="tlMore" type="button" aria-label="Longer song">+</button></span>
  <span class="tlgrp"><span class="tllab">Zoom</span><button class="btn sm" id="tlZo" type="button" aria-label="Zoom out">−</button><button class="btn sm" id="tlZi" type="button" aria-label="Zoom in">+</button></span>
  <button class="btn sm" id="tlCut" type="button" aria-pressed="false" title="Scissors: click a block where it should be cut in two (also Alt+click, or S cuts the chosen block at the playhead)">✂ Split</button>
  <button class="btn sm" id="tlAll" type="button" title="Every instrument plays the whole song again (your blocks are removed)">Reset</button>
  <span class="tlsp"></span>
  <button class="btn sm" id="tlFull" type="button" title="Full screen">⤢</button>
  <button class="btn sm" id="tlX" type="button" aria-label="Close timeline">✕</button></div>
  <p class="tlhint" id="tlHint"></p>
  <div class="tlbody"><div class="tlheads" id="tlHeads"></div><div class="tlscroll" id="tlScroll"><div class="tlgrid" id="tlGrid"></div></div></div>`;
 const heads=$('tlHeads'),grid=$('tlGrid'),scroll=$('tlScroll');
 scroll.addEventListener('scroll',()=>{heads.scrollTop=scroll.scrollTop},{passive:true});
 heads.addEventListener('wheel',e=>{scroll.scrollTop+=e.deltaY;e.preventDefault()},{passive:false});

 /* track order: bass and drums at the bottom (Dary), the rest above in band order; dragging a track name reorders (S.tl.order) */
 const lanes=()=>{const all=[...api.lanes(),{id:'drums',n:'Drums',on:api.drumsOn()}],ord=T().order||[];
  const base=[...all.filter(x=>x.id!=='bass'&&x.id!=='drums'),...all.filter(x=>x.id==='bass'),...all.filter(x=>x.id==='drums')];
  return base.map((x,i)=>({x,k:ord.includes(x.id)?ord.indexOf(x.id):ord.length+i})).sort((a,b)=>a.k-b.k).map(o=>o.x)};
 const blocks=id=>{const L=T().lanes[id];return L?L:[{s:0,l:LEN(),all:1}]};
 const tidy=L=>{L.sort((a,b)=>a.s-b.s);const o=[];L.forEach(r=>{r.s=Math.max(0,Math.round(r.s));r.l=Math.max(1,Math.round(r.l));const p=o[o.length-1];if(p&&r.s<p.s+p.l)p.l=Math.max(p.l,r.s+r.l-p.s);else o.push({s:r.s,l:r.l})});return o};
 const commit=(id,L)=>{const t=T();t.lanes[id]=tidy(L);if(!t.on)t.on=true;api.save();render()};

 function render(){if(!open)return;const t=T(),n=LEN(),secs=api.sections(),ls=lanes();
  const fit=Math.floor((scroll.clientWidth-2)/n*100)/100;if(FIT&&scroll.clientWidth>0){PX=Math.max(3,Math.min(80,fit));FIT=false}else if(fit>PX)PX=Math.min(80,fit); /* opening the window shows the whole song; a short song fills it */ /* a short song fills the window */
  $('tlOn').setAttribute('aria-pressed',!!t.on);$('tlOn').classList.toggle('on',!!t.on);
  $('tlLen').textContent=`${n} bars`;['tlLess','tlMore'].forEach(k=>$(k).disabled=!!secs);
  $('tlPlay').textContent=api.playing()?'■ Stop':'▶ Play';$('tlPlay').classList.toggle('on',api.playing());
  $('tlHint').textContent=secs?'The length follows your Song parts (Song tab). Drag on a track to add a block, drag a block or its edges to move or stretch it, double-click to remove it. ✂ Split (or Alt+click) cuts a block in two.':
   'Drag on a track to add a block, drag a block or its edges to move or stretch it, double-click to remove it. ✂ Split (or Alt+click) cuts a block in two. Click a bar number to play from there.';
  const W=n*PX;
  heads.innerHTML='<div class="tlhd tlrulh">Bar</div>'+ls.map((x,i)=>`<div class="tlhd${x.on?'':' off'}" data-id="${x.id}" style="--c:${col(x.id,i)}"><i></i><span class="tlgrip" title="Drag to move this track up or down">⋮⋮</span><span class="tln" title="${esc(x.n)}">${esc(x.n)}</span>${x.on?'':'<small>off</small>'}<button class="btn sm tlfill" data-fill="${x.id}" type="button" title="Play the whole song">All</button><button class="btn sm tlfill" data-clear="${x.id}" type="button" title="Play nowhere (empty track)">None</button></div>`).join('');
  let rul=`<div class="tlrul" style="width:${W}px">`;
  if(secs){let b=0;secs.forEach(s=>{rul+=`<span class="tlsec" style="left:${b*PX}px;width:${s.bars*PX}px" title="${esc(s.name)}">${esc(s.name)}</span>`;b+=s.bars})}
  const LS=PX>=18?1:PX*4>=22?4:PX*8>=22?8:16; /* bar numbers that fit */
  for(let b=0;b<n;b++)rul+=`<span class="tlbar${b%4===0?' q':''}" data-bar="${b}" style="left:${b*PX}px;width:${PX}px">${b%LS===0?b+1:''}</span>`;
  rul+='</div>';
  const rows=ls.map((x,i)=>`<div class="tlrow${x.on?'':' off'}" data-id="${x.id}" style="width:${W}px;--c:${col(x.id,i)};background-size:${PX}px 100%,${PX*4}px 100%">${blocks(x.id).filter(r=>r.s<n).map((r,k)=>{const l=Math.min(r.l,n-r.s),me=sel&&sel.id===x.id&&sel.k===k;return `<div class="tlblk${me?' tlsel':''}${r.all?' all':''}" data-k="${k}" style="left:${r.s*PX}px;width:${l*PX}px"><svg class="tlwave" viewBox="0 0 ${l} 100" preserveAspectRatio="none" data-s="${r.s}" data-l="${l}" aria-hidden="true"><path/></svg><span class="tlel"></span><b>${esc(x.n)}</b><small>${r.s+1}–${r.s+l}</small><span class="tler"></span></div>`}).join('')}</div>`).join('');
  grid.innerHTML=rul+rows+'<div class="tlph" id="tlPh"></div>';grid.style.width=W+'px';
  ph();waves()}

 /* sound waves: while the song plays with the window open, each instrument's own channel is listened to and its level is kept per
    sixteenth of every bar. The blocks draw what was heard; a bar not heard yet borrows a bar at the same place in the 4-bar phrase.
    The listeners are only connected while the window is open and the song plays (analysers cost audio time). */
 const WV={},AN={};let WB=-1,WT=0;
 function taps(on){if(on){lanes().forEach(x=>{if(AN[x.id])return;const n=api.tap?.(x.id);if(!n)return;try{const a=n.context.createAnalyser();a.fftSize=512;n.connect(a);AN[x.id]={a,n,d:new Float32Array(512)}}catch(e){}})}
  else for(const k in AN){try{AN[k].n.disconnect(AN[k].a)}catch(e){}delete AN[k]}}
 function listen(){const p=api.pos();if(p==null)return;const n=LEN(),b=Math.floor(p%n),j=Math.min(15,Math.floor((p%1)*16));
  if(b!==WB){WB=b;for(const id in AN){(WV[id]=WV[id]||{})[b]=new Array(16).fill(0)}}
  for(const id in AN){const X=AN[id];X.a.getFloatTimeDomainData(X.d);let m=0;for(let i=0;i<X.d.length;i++){const v=Math.abs(X.d[i]);if(v>m)m=v}const row=(WV[id]=WV[id]||{})[b]||(WV[id][b]=new Array(16).fill(0));if(m>row[j])row[j]=m}}
 function waves(){if(!open||drag)return;const per=Math.max(1,Math.min(16,Math.floor(PX/3)));
  grid.querySelectorAll('.tlrow').forEach(row=>{const W0=WV[row.dataset.id];if(!W0)return;let mx=.02;for(const b in W0)for(const v of W0[b])if(v>mx)mx=v;
   const at=b=>W0[b]||Object.entries(W0).find(([k])=>k%4===b%4)?.[1]||null;
   row.querySelectorAll('svg.tlwave').forEach(sv=>{const s0=+sv.dataset.s,l=+sv.dataset.l,top=[];
    for(let b=s0;b<s0+l;b++){const A=at(b);for(let q=0;q<per;q++){let v=0;if(A){for(let k=Math.floor(q*16/per);k<Math.floor((q+1)*16/per);k++)v=Math.max(v,A[k])}top.push([(b-s0)+(q+.5)/per,Math.sqrt(v/mx)])}}
    if(!top.length)return;const d='M0 50 '+top.map(([x,v])=>`L${x.toFixed(3)} ${(50-v*46).toFixed(1)}`).join(' ')+` L${l} 50 `+top.slice().reverse().map(([x,v])=>`L${x.toFixed(3)} ${(50+v*46).toFixed(1)}`).join(' ')+' Z';
    sv.firstChild.setAttribute('d',d)})})}

 /* the playhead */
 function ph(){const el=$('tlPh');if(!el)return;const p=api.playing()?api.pos():null;if(p==null){el.style.display='none';return}el.style.display='';el.style.transform=`translateX(${(p%LEN())*PX}px)`}
 function loop(){if(!open){raf=0;taps(false);return}ph();const pl=api.playing();taps(pl);if(pl){listen();const now=performance.now();if(now-WT>250){WT=now;waves()}}if(pl!==loop.pl){loop.pl=pl;$('tlPlay').textContent=pl?'■ Stop':'▶ Play';$('tlPlay').classList.toggle('on',pl)}raf=requestAnimationFrame(loop)}

 /* drawing, moving and stretching blocks */
 let drag=null;const barAt=(row,x)=>(x-row.getBoundingClientRect().left)/PX;
 grid.addEventListener('pointerdown',e=>{if(e.button!==0)return;const bar=e.target.closest('.tlbar');if(bar){api.startAt(+bar.dataset.bar);setTimeout(render,50);return}
  const row=e.target.closest('.tlrow');if(!row)return;const id=row.dataset.id,blk=e.target.closest('.tlblk'),L=blocks(id).map(r=>({s:r.s,l:r.l})),x=barAt(row,e.clientX);
  if(blk&&(CUT||e.altKey)){split(id,+blk.dataset.k,Math.round(x));e.preventDefault();return}
  if(blk){const k0=+blk.dataset.k,now=Date.now();if(LASTC&&LASTC.id===id&&LASTC.k===k0&&now-LASTC.t<450){LASTC=null;del(id,k0);e.preventDefault();return}LASTC={id,k:k0,t:now}} /* double-click removes (the block is redrawn between the clicks, so the browser's dblclick can miss) */
  if(blk){const k=+blk.dataset.k,mode=e.target.classList.contains('tlel')?'l':e.target.classList.contains('tler')?'r':'m';sel={id,k};drag={id,L,k,mode,x0:x,o:{...L[k]},moved:false}}
  else{const s=Math.floor(x);L.push({s,l:1});drag={id,L,k:L.length-1,mode:'new',x0:s,o:{s,l:1},moved:true};sel={id,k:L.length-1}}
  grid.setPointerCapture(e.pointerId);paint();e.preventDefault()});
 grid.addEventListener('pointermove',e=>{if(!drag){let cl=$('tlCutL');const blk=(CUT||e.altKey)&&e.target.closest('.tlblk'),row=blk&&e.target.closest('.tlrow');if(!row){if(cl)cl.style.display='none';return}
  if(!cl){cl=document.createElement('div');cl.id='tlCutL';cl.className='tlcutl'}if(cl.parentNode!==row)row.append(cl);cl.style.display='';cl.style.left=Math.round(barAt(row,e.clientX))*PX+'px';return} /* where the scissors will cut */const row=grid.querySelector(`.tlrow[data-id="${drag.id}"]`);if(!row)return;const x=barAt(row,e.clientX),n=LEN(),r=drag.L[drag.k],o=drag.o,d=Math.round(x-drag.x0);
  if(drag.mode==='m'){r.s=Math.max(0,Math.min(n-1,o.s+d))}
  else if(drag.mode==='l'){const s=Math.max(0,Math.min(o.s+o.l-1,o.s+d));r.l=o.s+o.l-s;r.s=s}
  else if(drag.mode==='r'){r.l=Math.max(1,Math.min(n-o.s,o.l+d))}
  else{const b=Math.max(0,Math.min(n-1,Math.floor(x)));r.s=Math.min(drag.x0,b);r.l=Math.abs(b-drag.x0)+1}
  if(d)drag.moved=true;paint()});
 const end=()=>{if(!drag)return;const D=drag;drag=null;if(D.moved){const r=D.L[D.k];commit(D.id,D.L);const k=T().lanes[D.id].findIndex(q=>r.s>=q.s&&r.s<q.s+q.l);sel=k>=0?{id:D.id,k}:null;render()}else render()};
 grid.addEventListener('pointerup',end);grid.addEventListener('pointercancel',end);
 function paint(){if(!drag)return;const row=grid.querySelector(`.tlrow[data-id="${drag.id}"]`);if(!row)return;const els=row.querySelectorAll('.tlblk');const r=drag.L[drag.k];let el=els[drag.k];
  if(!el){el=document.createElement('div');el.className='tlblk tlsel';el.innerHTML='<span class="tlel"></span><b></b><small></small><span class="tler"></span>';row.append(el)}
  row.querySelectorAll('.tlblk.tlsel').forEach(b=>b!==el&&b.classList.remove('tlsel'));el.classList.add('tlsel');el.classList.remove('all');el.style.left=r.s*PX+'px';el.style.width=r.l*PX+'px';el.querySelector('small').textContent=`${r.s+1}–${r.s+r.l}`}
 let CUT=false,LASTC=null;
 /* split a block in two at bar a (both halves at least one bar); the halves stay apart so each can be moved, stretched or removed */
 function split(id,k,a){const L=blocks(id).map(r=>({s:r.s,l:r.l})),r=L[k];if(!r)return;const n=LEN(),e=Math.min(r.s+r.l,n);a=Math.max(r.s+1,Math.min(e-1,a));if(e-r.s<2)return;
  L.splice(k,1,{s:r.s,l:a-r.s},{s:a,l:r.s+r.l-a});sel={id,k:k+1};commit(id,L);sel={id,k:k+1};render()}
 const del=(id,k)=>{const L=blocks(id).map(r=>({s:r.s,l:r.l}));L.splice(k,1);sel=null;commit(id,L)};
 document.addEventListener('keydown',e=>{if(!open||!sel||window.__typing?.(e.target))return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();del(sel.id,sel.k)}
  else if((e.key==='s'||e.key==='S')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const p=api.playing()?api.pos():null;if(p==null)return;e.preventDefault();e.stopPropagation();split(sel.id,sel.k,Math.round(p%LEN()))}},true);

 /* drag a track (by its name) up or down */
 let mv=null;
 heads.addEventListener('pointerdown',e=>{const hd=e.target.closest('.tlhd[data-id]');if(!hd||e.target.closest('button')||e.button!==0)return;const r=hd.getBoundingClientRect();
  mv={id:hd.dataset.id,y0:e.clientY,el:hd,h:r.height,moved:false};heads.setPointerCapture(e.pointerId);e.preventDefault()});
 heads.addEventListener('pointermove',e=>{if(!mv)return;const dy=e.clientY-mv.y0;if(Math.abs(dy)>3)mv.moved=true;if(!mv.moved)return;
  mv.el.classList.add('tldrag');mv.el.style.transform=`translateY(${dy}px)`;const row=grid.querySelector(`.tlrow[data-id="${mv.id}"]`);if(row){row.style.transform=`translateY(${dy}px)`;row.classList.add('tldrag')}
  const ids=lanes().map(x=>x.id),from=ids.indexOf(mv.id),to=Math.max(0,Math.min(ids.length-1,from+Math.round(dy/mv.h)));mv.to=to;
  heads.querySelectorAll('.tlhd[data-id]').forEach(h=>h.classList.toggle('tldrop',ids.indexOf(h.dataset.id)===to&&to!==from))});
 const mvEnd=()=>{if(!mv)return;const m=mv;mv=null;if(m.moved&&m.to!=null){const ids=lanes().map(x=>x.id),from=ids.indexOf(m.id);ids.splice(from,1);ids.splice(m.to,0,m.id);T().order=ids;api.save()}render()};
 heads.addEventListener('pointerup',mvEnd);heads.addEventListener('pointercancel',mvEnd);
 heads.addEventListener('click',e=>{const f=e.target.dataset.fill,c=e.target.dataset.clear;if(f){T().lanes[f]=[{s:0,l:LEN()}];if(!T().on)T().on=true;api.save();render()}else if(c){T().lanes[c]=[];if(!T().on)T().on=true;sel=null;api.save();render()}});
 $('tlCut').addEventListener('click',()=>{CUT=!CUT;$('tlCut').setAttribute('aria-pressed',CUT);$('tlCut').classList.toggle('on',CUT);box.classList.toggle('cut',CUT)});
 $('tlOn').addEventListener('click',()=>{T().on=!T().on;api.save();render()});
 $('tlPlay').addEventListener('click',()=>{if(api.playing())api.stop();else api.startAt(0);setTimeout(render,50)});
 const setLen=v=>{T().bars=Math.max(1,Math.min(256,v));api.save();render()};
 $('tlLess').addEventListener('click',()=>setLen(LEN()-(LEN()>8?4:1)));$('tlMore').addEventListener('click',()=>setLen(LEN()+4));
 const zoom=f=>{PX=Math.max(3,Math.min(80,Math.round(PX*f)||1));localStorage.setItem('pulse16tlzoom',PX);render()};
 $('tlZo').addEventListener('click',()=>zoom(1/1.25));$('tlZi').addEventListener('click',()=>zoom(1.25));
 $('tlAll').addEventListener('click',()=>{T().lanes={};sel=null;api.save();render()});
 $('tlFull').addEventListener('click',()=>{box.classList.toggle('full');FIT=true;setTimeout(render,0);localStorage.setItem('pulse16tlfull',box.classList.contains('full')?1:'')});
 if(localStorage.getItem('pulse16tlfull'))box.classList.add('full');
 const show=o=>{open=o;box.hidden=!o;if(o)FIT=true;btn.setAttribute('aria-pressed',o);btn.classList.toggle('on',o);if(o){render();if(!raf)raf=requestAnimationFrame(loop)}};
 btn.addEventListener('click',()=>show(!open));$('tlX').addEventListener('click',()=>show(false));
 window.__timeline={open:()=>show(true),close:()=>show(false),toggle:()=>show(!open),render};
 return {render:()=>render()}}
