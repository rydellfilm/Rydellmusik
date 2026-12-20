import './timeline.css';
import {renderBand} from './bounce.js';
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
 let TALL={};try{TALL=JSON.parse(localStorage.getItem('pulse16tlh')||'{}')}catch(e){}let FIT=true,PX=+localStorage.getItem('pulse16tlzoom')||28,sel=null,open=false,raf=0;
 const T=()=>{const S=api.S();if(!S.tl)S.tl={on:false,bars:16,lanes:{}};S.tl.lanes=S.tl.lanes||{};return S.tl};
 const LEN=()=>Math.max(1,api.len()||T().bars||16);
 /* the grid you edit on gets finer as you zoom in: bars, beats, eighths, sixteenths */
 const SN=()=>PX>=200?1/16:PX>=100?1/8:PX>=48?1/4:1,qz=v=>Math.round(v/SN())*SN();
 const fmt=v=>{const b=Math.floor(v+1e-9),st=Math.round((v-b)*16);if(!st)return String(b+1);return `${b+1}.${Math.floor(st/4)+1}${st%4?'.'+(st%4+1):''}`};
 const span=r=>`${fmt(r.s)}–${Number.isInteger(r.s+r.l)&&Number.isInteger(r.s)?r.s+r.l:fmt(r.s+r.l)}`;

 /* button next to Mixer in the top bar */
 const btn=document.createElement('button');btn.className='btn drtop';btn.id='tlBtn';btn.type='button';btn.textContent='Timeline';btn.title='Timeline (F6): your song bar by bar, one track per instrument. Drag blocks to choose where each instrument plays';btn.setAttribute('aria-pressed','false');
 {const m=$('mixBtn');if(m)m.after(btn);else document.querySelector('.top')?.append(btn)}
 const box=document.createElement('div');box.id='timeline';box.className='tl';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Timeline');document.body.append(box);
 box.innerHTML=`<div class="tlh"><b>Timeline</b>
  <button class="btn sm" id="tlOn" type="button" aria-pressed="false" title="On: each instrument plays only inside its blocks. Off: everything plays the whole time, as before">Follow timeline</button>
  <button class="btn sm" id="tlHome" type="button" title="Cursor to the start of the song" aria-label="To the start">⏮</button>
  <button class="btn sm" id="tlPlay" type="button" title="Play from the cursor (click a bar number to move it; Stop leaves it where you stopped)">▶ Play</button>
  <span class="tlgrp"><span class="tllab">Length</span><button class="btn sm" id="tlLess" type="button" aria-label="Shorter song">−</button><span id="tlLen"></span><button class="btn sm" id="tlMore" type="button" aria-label="Longer song">+</button></span>
  <span class="tlgrp"><span class="tllab">Zoom</span><button class="btn sm" id="tlZo" type="button" aria-label="Zoom out">−</button><button class="btn sm" id="tlZi" type="button" aria-label="Zoom in">+</button></span>
  <span class="tladdw"><button class="btn sm" id="tlAdd" type="button" aria-haspopup="true" title="Add a track: an instrument that is off, or a new one">+ Track</button><div class="tladd" id="tlAddM" hidden></div></span>
  <button class="btn sm" id="tlPaste" type="button" disabled title="Paste the copied piece at the cursor (Ctrl+V); it plays the same music as the original">Paste</button>
  <button class="btn sm" id="tlCut" type="button" aria-pressed="false" title="Scissors: click a block where it should be cut in two (also Alt+click, or S cuts the chosen block at the playhead)">✂ Split</button>
  <button class="btn sm" id="tlAll" type="button" title="Every instrument plays the whole song again (your blocks are removed)">Reset</button>
  <button class="btn sm" id="tlWave" type="button" title="Draw the sound waves again (they are drawn by themselves when the song has changed, while it is stopped)">↻ Waves</button>
  <span class="tlsp"></span>
  <button class="btn sm" id="tlFull" type="button" title="Full screen">⤢</button>
  <button class="btn sm" id="tlX" type="button" aria-label="Close timeline">✕</button></div>
  <p class="tlhint"><span class="tlwst" id="tlWst"></span><span id="tlHint"></span></p>
  <div class="tlbody"><div class="tlheads" id="tlHeads"></div><div class="tlscroll" id="tlScroll"><div class="tlgrid" id="tlGrid"></div></div></div>`;
 const heads=$('tlHeads'),grid=$('tlGrid'),scroll=$('tlScroll');
 scroll.addEventListener('scroll',()=>{heads.scrollTop=scroll.scrollTop},{passive:true});
 heads.addEventListener('wheel',e=>{scroll.scrollTop+=e.deltaY;e.preventDefault()},{passive:false});

 /* track order: bass and drums at the bottom (Dary), the rest above in band order; dragging a track name reorders (S.tl.order) */
 /* each track picks its instrument here: the same list as the channel's Sound (or the drum kit) */
 const srcSel=id=>document.getElementById(id==='drums'?'kit':'snd-'+id);
 const sndSel=id=>{const o=srcSel(id);if(!o)return '';return `<select class="tlsnd" data-snd="${id}" aria-label="Instrument" title="Instrument for this track">${o.innerHTML}</select>`};
 const lanes=()=>{const all=[...api.lanes(),{id:'drums',n:'Drums',on:api.drumsOn()}],ord=T().order||[];
  const base=[...all.filter(x=>x.id!=='bass'&&x.id!=='drums'),...all.filter(x=>x.id==='bass'),...all.filter(x=>x.id==='drums')];
  const shown=T().show||[];
  return base.filter(x=>x.on||shown.includes(x.id)).map((x,i)=>({x,k:ord.includes(x.id)?ord.indexOf(x.id):ord.length+i})).sort((a,b)=>a.k-b.k).map(o=>o.x)};
 const allLanes=()=>[...api.lanes(),{id:'drums',n:'Drums',on:api.drumsOn()}];
 const blocks=id=>{const L=T().lanes[id];return L?L:[{s:0,l:LEN(),all:1}]};
 const cp=r=>{const o={...r};delete o.all;return o}; /* a block with its own sound settings (v, pan, tone, echo, fi, fo) */
 const tidy=L=>{L.sort((a,b)=>a.s-b.s);const o=[];L.forEach(r=>{r.s=Math.max(0,Math.round(r.s*16)/16);r.l=Math.max(1/16,Math.round(r.l*16)/16);const p=o[o.length-1];if(p&&r.s<p.s+p.l)p.l=Math.max(p.l,r.s+r.l-p.s);else o.push(cp(r))});return o};
 const commit=(id,L)=>{const t=T();t.lanes[id]=tidy(L);if(!t.on)t.on=true;api.save();render()};

 function render(){if(!open||mv)return;const t=T(),n=LEN(),secs=api.sections(),ls=lanes();
  const fit=Math.floor((scroll.clientWidth-2)/n*100)/100;if(FIT&&scroll.clientWidth>0){PX=Math.max(3,Math.min(80,fit));FIT=false} /* opening the window shows the whole song; a short song fills it */ /* a short song fills the window */
  $('tlOn').setAttribute('aria-pressed',!!t.on);$('tlOn').classList.toggle('on',!!t.on);
  $('tlLen').textContent=`${n} bars`;['tlLess','tlMore'].forEach(k=>$(k).disabled=!!secs);
  $('tlPlay').textContent=api.playing()?'■ Stop':'▶ Play';$('tlPlay').classList.toggle('on',api.playing());
  $('tlHint').textContent=secs?'The length follows your Song parts (Song tab). Drag on a track to add a block, drag a block or its edges to move or stretch it, click a block for its volume and effects, double-click to remove it. ✂ Split (or Alt+click) cuts a block in two.':
   'Drag on a track to add a block, drag a block or its edges to move or stretch it, click a block for its volume and effects, double-click to remove it. ✂ Split (or Alt+click) cuts a block in two. Click a bar number to put the cursor there; Play goes on from the cursor.';
  const W=n*PX;
  heads.innerHTML='<div class="tlhd tlrulh">Bar</div>'+ls.map((x,i)=>`<div class="tlhd${x.on?'':' off'}${TALL[x.id]?' tall':''}" data-id="${x.id}" style="--c:${col(x.id,i)}"><i></i><span class="tlgrip" title="Drag to move this track up or down">⋮⋮</span><span class="tlnw"><span class="tln" title="${esc(x.n)}">${esc(x.n)}</span>${sndSel(x.id)}</span>${x.on?'':'<small>off</small>'}<button class="btn sm tlfill" data-fill="${x.id}" type="button" title="Play the whole song">All</button><button class="btn sm tlfill" data-clear="${x.id}" type="button" title="Play nowhere (empty track)">None</button><span class="tlud"><button class="btn sm" data-up="${x.id}" type="button" aria-label="Move up" title="Move this track up">▲</button><button class="btn sm" data-dn="${x.id}" type="button" aria-label="Move down" title="Move this track down">▼</button></span><button class="btn sm${TALL[x.id]?' on':''}" data-tall="${x.id}" type="button" aria-label="Bigger track" title="Make this track tall, to see its sound wave in detail">↕</button><button class="btn sm tlrm" data-rm="${x.id}" type="button" aria-label="Remove track" title="Remove this track (the instrument is switched off; + Track brings it back)">✕</button></div>`).join('');
  let rul=`<div class="tlrul" style="width:${W}px">`;
  if(secs){let b=0;secs.forEach(s=>{rul+=`<span class="tlsec" style="left:${b*PX}px;width:${s.bars*PX}px" title="${esc(s.name)}">${esc(s.name)}</span>`;b+=s.bars})}
  if(window.__p16themeAt?.(0)){let b=0;while(b<n){const t=window.__p16themeAt(b),s0=b;while(b<n&&window.__p16themeAt(b).t===t.t&&window.__p16themeAt(b).i===b-s0+t.i)b++;if(b===s0)b++;
   rul+=`<span class="tlthm th${t.t}${secs?' thin':''}" style="left:${s0*PX}px;width:${(b-s0)*PX}px" title="${t.t} theme in ${esc(t.key||'')}: ${esc(t.name||'')}">${secs?'':t.t+' · '+esc(t.key||'')+' · '+esc(t.name||'')}</span>`}} /* which theme (A, B, C) plays in each bar */
  const LS=PX>=18?1:PX*4>=22?4:PX*8>=22?8:16; /* bar numbers that fit */
  for(let b=0;b<n;b++){rul+=`<span class="tlbar${b%4===0?' q':''}" data-bar="${b}" style="left:${b*PX}px;width:${PX}px">${b%LS===0?b+1:''}</span>`;
   if(PX>=100)for(let q=1;q<4;q++)rul+=`<span class="tlbeat" style="left:${(b+q/4)*PX}px">${PX>=160?(b+1)+'.'+(q+1):''}</span>`} /* beats when zoomed in */
  rul+='</div>';
  const rows=ls.map((x,i)=>`<div class="tlrow${x.on?'':' off'}${TALL[x.id]?' tall':''}" data-id="${x.id}" style="width:${W}px;--c:${col(x.id,i)};background-size:${PX}px 100%,${PX*4}px 100%">${blocks(x.id).filter(r=>r.s<n).map((r,k)=>{const l=Math.min(r.l,n-r.s),me=sel&&sel.id===x.id&&sel.k===k;return `<div class="tlblk${me?' tlsel':''}${r.all?' all':''}" data-k="${k}" style="left:${r.s*PX}px;width:${l*PX}px"><svg class="tlwave" viewBox="0 0 ${l} 100" preserveAspectRatio="none" data-s="${r.s}" data-l="${l}" aria-hidden="true"><path/></svg><span class="tlel"></span><b>${esc(x.n)}</b><small>${span({s:r.s,l})}${fxTxt(r)}</small><span class="tler"></span></div>`}).join('')}</div>`).join('');
  grid.innerHTML=rul+rows+'<div class="tlph" id="tlPh"></div>';grid.style.width=W+'px';
  heads.querySelectorAll('select[data-snd]').forEach(sl=>{const o=srcSel(sl.dataset.snd);if(o)sl.value=o.value});
  ph();waves()}

 /* sound waves (Dary: true level and where each sound ends, steady). The song is played once more out of sight, on an offline
    audio clock in a hidden frame (src/bounce.js, as the Remix does), with the Timeline off so every instrument plays the whole song;
    each instrument's own channel is recorded and turned into RES levels per bar (dB, -60..0). A block draws the part of that
    recording it plays, with its own volume and fades. Done again only when the song's settings changed, never while playing. */
 const RES=128;let WD=null,JOB=null,WST='';
 try{const o=JSON.parse(localStorage.getItem('pulse16tlwave2')||'null');if(o?.parts){WD={sig:o.sig,bars:o.bars,parts:{}};for(const id in o.parts){const b=atob(o.parts[id]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);WD.parts[id]=u}}}catch(e){}
 const wsig=()=>{const S=api.S();const {tl,...rest}=S;return LEN()+'|'+lanes().map(x=>x.id).join(',')+'|'+JSON.stringify(rest).length+'|'+hash(JSON.stringify(rest))};
 const hash=t=>{let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return h};
 const wstat=t=>{WST=t;const el=$('tlWst');if(el)el.textContent=t};
 function makeWaves(force){if(!open||api.playing()||JOB)return;const sig=wsig();if(!force&&WD&&WD.sig===sig)return;
  const parts=lanes().filter(x=>x.on).map(x=>x.id),bars=LEN(),ac=api.ctx(),barDur=api.barDur(),sr=8000;if(!parts.length)return;
  wstat('Drawing the sound waves…');
  const j=renderBand({ac,bars,barDur,bpm:api.S().bpm,key:api.S().key,chords:[],parts,raw:true,sr,
   prep:w=>{const S2=w.__p16ideasApi?.S?.();if(S2?.tl)S2.tl.on=false},onPct:(x,ph)=>wstat(ph==='load'?'Drawing the sound waves: loading the instruments…':`Drawing the sound waves… ${Math.round(x*100)}%`)});
  JOB=j;j.then(({buf,T0})=>{if(JOB!==j)return;JOB=null;const out={},rate=buf.sampleRate,per=barDur*rate/RES,s0=Math.round(T0*rate);
   parts.forEach((id,k)=>{const L=buf.getChannelData(2*k),R=buf.getChannelData(2*k+1),u=new Uint8Array(bars*RES);
    for(let i=0;i<bars*RES;i++){const a=Math.floor(s0+i*per),b=Math.min(L.length,Math.floor(s0+(i+1)*per));let m=0;for(let q=a;q<b;q++){const v=Math.max(Math.abs(L[q]),Math.abs(R[q]));if(v>m)m=v}
     u[i]=m>1e-6?Math.max(0,Math.min(255,Math.round((20*Math.log10(m)+60)/60*255))):0}
    out[id]=u});
   WD={sig,bars,parts:out};wstat('');waves();
   try{const enc={};for(const id in out){let t='';const u=out[id];for(let i=0;i<u.length;i+=8192)t+=String.fromCharCode.apply(null,u.subarray(i,i+8192));enc[id]=btoa(t)}localStorage.setItem('pulse16tlwave2',JSON.stringify({sig,bars,parts:enc}))}catch(e){}
  }).catch(e=>{if(JOB===j){JOB=null;wstat('The sound waves could not be drawn: '+(e?.message||e))}})}
 const stopWaves=()=>{if(JOB){JOB.cancel?.();JOB=null;wstat('')}};
 function waves(){if(!open||drag||!WD)return;
  grid.querySelectorAll('.tlrow').forEach(row=>{const id=row.dataset.id,U=WD.parts[id];const Lb=blocks(id);
   row.querySelectorAll('svg.tlwave').forEach(sv=>{const k=+sv.closest('.tlblk').dataset.k,r=Lb[k];if(!r)return;const s0=r.s,l=+sv.dataset.l;if(!U){sv.firstChild.setAttribute('d','');return}
    const o=+r.o||0,ppb=Math.max(2,Math.min(RES,Math.floor(PX/1.5))),n=Math.max(2,Math.round(l*ppb)),gdb=+r.v||0,top=[];
    for(let i=0;i<n;i++){const x0=i/n*l,x1=(i+1)/n*l,c0=s0+x0-o,c1=s0+x1-o;let m=0;
     for(let q=Math.floor(c0*RES);q<Math.ceil(c1*RES);q++){const qq=((q%(WD.bars*RES))+WD.bars*RES)%(WD.bars*RES);if(U[qq]>m)m=U[qq]}
     let f=1;const pos=x0;if(r.fi>0)f=Math.min(f,pos/r.fi);if(r.fo>0)f=Math.min(f,(r.l-pos)/r.fo);
     let db=m/255*60-60+gdb+(f>0?20*Math.log10(Math.max(1e-3,Math.min(1,f))):-99),v=m?Math.min(1,Math.pow(10,db/20*.7)):0; /* amplitude (slightly lifted), 0 dBFS = full height */top.push([(x0+x1)/2,v])}
    const d='M0 50 '+top.map(([x,v])=>`L${x.toFixed(4)} ${(50-v*46).toFixed(1)}`).join(' ')+` L${l} 50 `+top.slice().reverse().map(([x,v])=>`L${x.toFixed(4)} ${(50+v*46).toFixed(1)}`).join(' ')+' Z';
    sv.firstChild.setAttribute('d',d)})})}
 /* the playhead */
 function ph(){const el=$('tlPh');if(!el)return;const p=api.playing()?api.pos():api.cursor?.();if(p==null){el.style.display='none';return}el.classList.toggle('stopped',!api.playing());el.style.display='';el.style.transform=`translateX(${(p%LEN())*PX}px)`}
 function loop(){if(!open){raf=0;stopWaves();return}ph();const pl=api.playing();if(pl!==loop.was){if(pl)stopWaves();else setTimeout(()=>makeWaves(),400);loop.was=pl}if(pl!==loop.pl){loop.pl=pl;$('tlPlay').textContent=pl?'■ Stop':'▶ Play';$('tlPlay').classList.toggle('on',pl)}raf=requestAnimationFrame(loop)}

 /* drawing, moving and stretching blocks */
 let drag=null;const barAt=(row,x)=>(x-row.getBoundingClientRect().left)/PX;
 grid.addEventListener('pointerdown',e=>{if(e.button!==0)return;const bar=e.target.closest('.tlrul');if(bar){api.setCursor(Math.max(0,Math.min(LEN()-SN(),qz((e.clientX-grid.getBoundingClientRect().left)/PX))));ph();setTimeout(render,50);return} /* the cursor moves there (and playing jumps there) */
  const row=e.target.closest('.tlrow');if(!row)return;const id=row.dataset.id,blk=e.target.closest('.tlblk'),L=blocks(id).map(cp),x=barAt(row,e.clientX);
  if(blk&&(CUT||e.altKey)){split(id,+blk.dataset.k,x);e.preventDefault();return}
  if(blk){const k0=+blk.dataset.k,now=Date.now();if(LASTC&&LASTC.id===id&&LASTC.k===k0&&now-LASTC.t<450){LASTC=null;del(id,k0);e.preventDefault();return}LASTC={id,k:k0,t:now}} /* double-click removes (the block is redrawn between the clicks, so the browser's dblclick can miss) */
  if(blk){const k=+blk.dataset.k,mode=e.target.classList.contains('tlel')?'l':e.target.classList.contains('tler')?'r':'m';sel={id,k};drag={id,L,k,mode,x0:x,o:{...L[k]},moved:false}}
  else{panel(null);const g=SN(),s=Math.floor(x/g)*g;L.push({s,l:g});drag={id,L,k:L.length-1,mode:'new',x0:s,o:{s,l:g},moved:true};sel={id,k:L.length-1}}
  grid.setPointerCapture(e.pointerId);paint();e.preventDefault()});
 grid.addEventListener('pointermove',e=>{if(!drag){let cl=$('tlCutL');const blk=(CUT||e.altKey)&&e.target.closest('.tlblk'),row=blk&&e.target.closest('.tlrow');if(!row){if(cl)cl.style.display='none';return}
  if(!cl){cl=document.createElement('div');cl.id='tlCutL';cl.className='tlcutl'}if(cl.parentNode!==row)row.append(cl);cl.style.display='';cl.style.left=qz(barAt(row,e.clientX))*PX+'px';return} /* where the scissors will cut */const row=grid.querySelector(`.tlrow[data-id="${drag.id}"]`);if(!row)return;const x=barAt(row,e.clientX),n=LEN(),r=drag.L[drag.k],o=drag.o,g=SN(),d=qz(x-drag.x0);
  if(drag.mode==='m'){r.s=Math.max(0,Math.min(n-g,o.s+d))}
  else if(drag.mode==='l'){const s=Math.max(0,Math.min(o.s+o.l-g,o.s+d));r.l=o.s+o.l-s;r.s=s}
  else if(drag.mode==='r'){r.l=Math.max(g,Math.min(n-o.s,o.l+d))}
  else{const b=Math.max(0,Math.min(n-g,Math.floor(x/g)*g));r.s=Math.min(drag.x0,b);r.l=Math.abs(b-drag.x0)+g}
  if(d)drag.moved=true;paint()});
 const end=()=>{if(!drag)return;const D=drag;drag=null;if(D.moved){panel(null);const r=D.L[D.k];commit(D.id,D.L);const k=T().lanes[D.id].findIndex(q=>r.s>=q.s&&r.s<q.s+q.l);sel=k>=0?{id:D.id,k}:null;render()}else{render();if(D.mode!=='new')panel(D.id,D.k)}};
 grid.addEventListener('pointerup',end);grid.addEventListener('pointercancel',end);
 function paint(){if(!drag)return;const row=grid.querySelector(`.tlrow[data-id="${drag.id}"]`);if(!row)return;const els=row.querySelectorAll('.tlblk');const r=drag.L[drag.k];let el=els[drag.k];
  if(!el){el=document.createElement('div');el.className='tlblk tlsel';el.innerHTML='<span class="tlel"></span><b></b><small></small><span class="tler"></span>';row.append(el)}
  row.querySelectorAll('.tlblk.tlsel').forEach(b=>b!==el&&b.classList.remove('tlsel'));el.classList.add('tlsel');el.classList.remove('all');el.style.left=r.s*PX+'px';el.style.width=r.l*PX+'px';el.querySelector('small').textContent=span(r)}
 let CUT=false,LASTC=null;
 /* split a block in two at bar a (both halves at least one bar); the halves stay apart so each can be moved, stretched or removed */
 function split(id,k,a){const L=blocks(id).map(cp),r=L[k];if(!r)return;const n=LEN(),e=Math.min(r.s+r.l,n),g=SN();a=Math.max(r.s+g,Math.min(e-g,qz(a)));if(e-r.s<2*g-1e-9)return;
  {const A={...r,s:r.s,l:a-r.s},B={...r,s:a,l:r.s+r.l-a};delete A.fo;delete B.fi;L.splice(k,1,A,B)};sel={id,k:k+1};commit(id,L);sel={id,k:k+1};render()}
 /* copy and paste: the copy is a block of its own that plays the music of the place it was copied from (o = how far it moved).
    Pasting over other blocks cuts them away there, like recording over tape. After a paste the cursor sits at its end, so pasting again lines copies up. */
 let CLIP=null;
 function copy(id,k){const r=blocks(id)[k];if(!r)return;CLIP={id,r:cp(r)};$('tlPaste').disabled=false;$('tlPaste').textContent='Paste '+(lanes().find(x=>x.id===id)?.n||'');wstat('Copied: bars '+span(r)+'. Put the cursor where it goes and press Paste (Ctrl+V).');setTimeout(()=>{if(WST.startsWith('Copied'))wstat('')},4000)}
 function paste(){if(!CLIP)return;const id=(sel&&lanes().some(x=>x.id===sel.id)?sel.id:null)||CLIP.id,r=CLIP.r,n=LEN(),a=Math.max(0,Math.min(n-SN(),qz(api.cursor()||0))),e=Math.min(n,a+r.l);if(e<=a)return;
  const L=[];blocks(id).map(cp).forEach(q=>{const qe=q.s+q.l;if(qe<=a||q.s>=e){L.push(q);return}if(q.s<a){const A={...q,l:a-q.s};delete A.fo;L.push(A)}if(qe>e){const B={...q,s:e,l:qe-e};delete B.fi;L.push(B)}});
  const nb={...r,s:a,l:e-a,o:(+r.o||0)+a-r.s};if(!nb.o)delete nb.o;L.push(nb);commit(id,L);const k=T().lanes[id].findIndex(q=>q.s===a);sel=k>=0?{id,k}:null;api.setCursor(e>=n?0:e);ph();render()}
 $('tlPaste').addEventListener('click',paste);
 const del=(id,k)=>{const L=blocks(id).map(cp);L.splice(k,1);sel=null;commit(id,L)};
 document.addEventListener('keydown',e=>{if(open&&CLIP&&(e.ctrlKey||e.metaKey)&&(e.key==='v'||e.key==='V')&&!window.__typing?.(e.target)){e.preventDefault();e.stopPropagation();paste();return}
  if(!open||!sel||window.__typing?.(e.target))return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();del(sel.id,sel.k)}
  else if((e.ctrlKey||e.metaKey)&&(e.key==='c'||e.key==='C')){e.preventDefault();e.stopPropagation();copy(sel.id,sel.k)}
  else if((e.key==='s'||e.key==='S')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const p=api.playing()?api.pos():null;if(p==null)return;e.preventDefault();e.stopPropagation();split(sel.id,sel.k,p%LEN())}},true);

 /* drag a track (by its name) up or down */
 let mv=null;
 heads.addEventListener('pointerdown',e=>{const hd=e.target.closest('.tlhd[data-id]');if(!hd||e.target.closest('button,select')||e.button!==0)return;const r=hd.getBoundingClientRect();
  mv={id:hd.dataset.id,y0:e.clientY,el:hd,h:r.height,moved:false};e.preventDefault()});
 addEventListener('pointermove',e=>{if(!mv)return;const dy=e.clientY-mv.y0;if(Math.abs(dy)>3)mv.moved=true;if(!mv.moved)return;
  mv.el.classList.add('tldrag');mv.el.style.transform=`translateY(${dy}px)`;const row=grid.querySelector(`.tlrow[data-id="${mv.id}"]`);if(row){row.style.transform=`translateY(${dy}px)`;row.classList.add('tldrag')}
  const ids=lanes().map(x=>x.id),from=ids.indexOf(mv.id),to=Math.max(0,Math.min(ids.length-1,from+Math.round(dy/mv.h)));mv.to=to;
  heads.querySelectorAll('.tlhd[data-id]').forEach(h=>h.classList.toggle('tldrop',ids.indexOf(h.dataset.id)===to&&to!==from))});
 const mvEnd=()=>{if(!mv)return;const m=mv;mv=null;if(m.moved&&m.to!=null){const ids=lanes().map(x=>x.id),from=ids.indexOf(m.id);ids.splice(from,1);ids.splice(m.to,0,m.id);T().order=ids;api.save()}render()};
 addEventListener('pointerup',mvEnd);addEventListener('pointercancel',mvEnd);
 const moveBy=(id,d)=>{const ids=lanes().map(x=>x.id),i=ids.indexOf(id),j=i+d;if(i<0||j<0||j>=ids.length)return;ids.splice(i,1);ids.splice(j,0,id);T().order=ids;api.save();render()};
 heads.addEventListener('change',e=>{const id=e.target.dataset?.snd;if(!id)return;const o=srcSel(id);if(!o)return;o.value=e.target.value;o.dispatchEvent(new Event('input',{bubbles:true}));o.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(()=>{stopWaves();render();makeWaves()},300)});
 heads.addEventListener('click',e=>{const D=e.target.dataset;if(D.tall){TALL[D.tall]=!TALL[D.tall];if(!TALL[D.tall])delete TALL[D.tall];localStorage.setItem('pulse16tlh',JSON.stringify(TALL));render();return}if(D.up){moveBy(D.up,-1);return}if(D.dn){moveBy(D.dn,1);return}
  if(D.rm){const t=T();t.show=(t.show||[]).filter(x=>x!==D.rm);sel=null;panel(null);api.setOn(D.rm,false);api.save();setTimeout(render,60);return}
  const f=e.target.dataset.fill,c=e.target.dataset.clear;if(f){T().lanes[f]=[{s:0,l:LEN()}];if(!T().on)T().on=true;api.save();render()}else if(c){T().lanes[c]=[];if(!T().on)T().on=true;sel=null;api.save();render()}});
 $('tlCut').addEventListener('click',()=>{CUT=!CUT;$('tlCut').setAttribute('aria-pressed',CUT);$('tlCut').classList.toggle('on',CUT);box.classList.toggle('cut',CUT)});
 const ROLES=[['bass','Bass'],['gtr','Guitar'],['ep','Keys'],['harp','Lead'],['vox','Voices']];
 $('tlAdd').addEventListener('click',e=>{e.stopPropagation();const m=$('tlAddM');if(!m.hidden){m.hidden=true;return}const have=new Set(lanes().map(x=>x.id)),off=allLanes().filter(x=>!have.has(x.id));
  m.innerHTML=(off.length?'<small>Switch on</small>'+off.map(x=>`<button type="button" data-add="${x.id}">${esc(x.n)}</button>`).join(''):'')+'<small>New instrument</small>'+ROLES.map(([r,l])=>`<button type="button" data-new="${r}">New ${l}</button>`).join('');m.hidden=false});
 $('tlAddM').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const t=T();let id=b.dataset.add;if(b.dataset.new){id=api.xAdd?.(b.dataset.new);if(!id){b.textContent='No free channel (6 extra max)';return}}
  if(id){t.show=[...new Set([...(t.show||[]),id])];if(t.order&&!t.order.includes(id)){const i=t.order.findIndex(x=>x==='bass'||x==='drums');t.order.splice(i<0?t.order.length:i,0,id)} /* new tracks go above bass and drums */api.setOn(id,true);t.lanes[id]=t.lanes[id]||[{s:0,l:LEN()}];api.save()}$('tlAddM').hidden=true;setTimeout(render,80)});
 document.addEventListener('click',e=>{if(!e.target.closest?.('.tladdw'))$('tlAddM').hidden=true});
 $('tlWave').addEventListener('click',()=>{stopWaves();makeWaves(true)});
 $('tlOn').addEventListener('click',()=>{T().on=!T().on;api.save();render()});
 $('tlPlay').addEventListener('click',()=>{if(api.playing())api.stop();else{const c=api.cursor()||0;api.startAt(c>=LEN()-.01?0:c)}setTimeout(render,50)});
 $('tlHome').addEventListener('click',()=>{api.setCursor(0);ph();scroll.scrollLeft=0});
 const setLen=v=>{T().bars=Math.max(1,Math.min(256,v));api.save();render()};
 $('tlLess').addEventListener('click',()=>setLen(LEN()-(LEN()>8?4:1)));$('tlMore').addEventListener('click',()=>setLen(LEN()+4));
 const zoom=(f,cx)=>{const r=scroll.getBoundingClientRect(),mx=cx==null?r.width/2:cx-r.left,at=(scroll.scrollLeft+mx)/PX;PX=Math.max(3,Math.min(640,PX*f));localStorage.setItem('pulse16tlzoom',PX);render();scroll.scrollLeft=Math.max(0,at*PX-mx)}; /* zooms around the pointer (or the middle) */
 scroll.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();zoom(e.deltaY<0?1.2:1/1.2,e.clientX)},{passive:false});
 $('tlZo').addEventListener('click',()=>zoom(1/1.5));$('tlZi').addEventListener('click',()=>zoom(1.5));
 $('tlAll').addEventListener('click',()=>{T().lanes={};sel=null;api.save();render()});
 $('tlFull').addEventListener('click',()=>{box.classList.toggle('full');FIT=true;setTimeout(render,0);localStorage.setItem('pulse16tlfull',box.classList.contains('full')?1:'')});
 if(localStorage.getItem('pulse16tlfull'))box.classList.add('full');
 /* sound of one block: click a block to open it. Volume, pan, tone, echo and fades, heard at once while playing */
 const fxTxt=r=>{const a=[];if(r.v)a.push((r.v>0?'+':'')+r.v+' dB');if(r.tone)a.push(r.tone<0?'darker':'brighter');if(r.pan)a.push(r.pan<0?'left':'right');if(r.echo)a.push('echo');if(r.fi)a.push('fade in');if(r.fo)a.push('fade out');return a.length?' · '+a.join(' · '):''};
 const pnl=document.createElement('div');pnl.className='tlpnl';pnl.hidden=true;box.append(pnl);let PK=null,svT=0;
 const FD=[[0,'none'],[.5,'½ bar'],[1,'1 bar'],[2,'2 bars'],[4,'4 bars']];
 const SL=[['v','Volume',-24,6,1,v=>(v>0?'+':'')+v+' dB'],['pan','Pan',-100,100,5,v=>v==0?'centre':v<0?`${-v} left`:`${v} right`],['tone','Tone',-100,100,5,v=>v==0?'as the channel':v<0?`darker ${-v}`:`brighter ${v}`],['echo','Echo',0,100,5,v=>v==0?'off':v+' %']];
 function panel(id,k){if(id==null){pnl.hidden=true;PK=null;return}const r=blocks(id)[k];if(!r){pnl.hidden=true;PK=null;return}PK={id,k};const x=lanes().find(q=>q.id===id);
  pnl.innerHTML=`<div class="tlph2"><b>${esc(x?.n||id)}</b><span>bars ${span(r)}</span><button class="btn sm" data-pc="1" type="button" aria-label="Close">✕</button></div>`+
   SL.map(([key,lab,mn,mx,st,f])=>`<label class="tlsl"><span>${lab}</span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${+r[key]||0}" data-p="${key}"><em data-o="${key}">${f(+r[key]||0)}</em></label>`).join('')+
   ['fi','fo'].map(key=>`<label class="tlsl"><span>${key==='fi'?'Fade in':'Fade out'}</span><select data-p="${key}">${FD.map(([v,l])=>`<option value="${v}"${(+r[key]||0)==v?' selected':''}>${l}</option>`).join('')}</select></label>`).join('')+
   `<div class="tlpb"><button class="btn sm" data-pcopy="1" type="button" title="Copy this piece (Ctrl+C), then Paste at the cursor">Copy</button><button class="btn sm" data-pr="1" type="button">Reset sound</button><button class="btn sm" data-pd="1" type="button">Remove block</button></div>`;
  pnl.hidden=false;const el=grid.querySelector(`.tlrow[data-id="${id}"] .tlblk[data-k="${k}"]`),B=box.getBoundingClientRect();
  if(el){const R=el.getBoundingClientRect(),w=pnl.offsetWidth,h=pnl.offsetHeight;let L=Math.min(Math.max(8,R.left-B.left),B.width-w-8),Tp=R.bottom-B.top+6;if(Tp+h>B.height-8)Tp=R.top-B.top-h-6;if(Tp<8){Tp=Math.max(8,Math.min(B.height-h-8,R.top-B.top-h/2));L=R.left-B.left>w+16?R.left-B.left-w-8:Math.min(B.width-w-8,R.right-B.left+8)} /* never on top of the block itself when there is room beside it */pnl.style.left=L+'px';pnl.style.top=Tp+'px'}}
 const lane=id=>{const t=T();if(!t.lanes[id])t.lanes[id]=[{s:0,l:LEN()}];if(!t.on)t.on=true;return t.lanes[id]};
 pnl.addEventListener('input',e=>{const key=e.target.dataset.p;if(!key||!PK)return;const L=lane(PK.id),r=L[PK.k];if(!r)return;const v=+e.target.value;if(v)r[key]=v;else delete r[key];
  const f=SL.find(q=>q[0]===key);if(f)pnl.querySelector(`[data-o="${key}"]`).textContent=f[5](v);clearTimeout(svT);svT=setTimeout(()=>{api.save();const pk=PK;render();PK=pk},250)});
 pnl.addEventListener('click',e=>{if(!PK)return;const {id,k}=PK;if(e.target.dataset.pcopy){copy(id,k);panel(null);return}if(e.target.dataset.pc)panel(null);else if(e.target.dataset.pr){const r=lane(id)[k];['v','pan','tone','echo','fi','fo'].forEach(q=>delete r[q]);api.save();render();panel(id,k)}else if(e.target.dataset.pd){panel(null);del(id,k)}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&PK&&open)panel(null)});
 const show=o=>{if(!o)panel(null);open=o;box.hidden=!o;if(o)FIT=true;btn.setAttribute('aria-pressed',o);btn.classList.toggle('on',o);if(o){render();loop.was=undefined;if(!raf)raf=requestAnimationFrame(loop)}};
 btn.addEventListener('click',()=>show(!open));$('tlX').addEventListener('click',()=>show(false));
 window.__timeline={open:()=>show(true),close:()=>show(false),toggle:()=>show(!open),render};
 return {render:()=>render()}}
