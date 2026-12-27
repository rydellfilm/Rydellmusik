import './timeline.css';
import {renderBand} from './bounce.js';
import {carve,blockGain} from './songblocks.js';
import {TOP,toDb,fromDb,dbText,levelAt,segAt,flatLevel,cutPiece,putPiece,setLevel,scaleLevel,addPoint,dropPoint,movePoint,moveSeg,fadeLine,onBlocks,fromBlocks} from './levelline.js';
import {amp} from './songwaves.js';
// Timeline (Dary, Dec 20: "se min låt över en timeline med separata spår för varje instrument", like GarageBand):
// a window with one track per instrument and the bars of the song left to right. Each track holds blocks (regions):
// the instrument plays only inside its blocks. Drag a block to move it, drag its edges to make it longer or shorter,
// drag on an empty part of a track to draw a new block, double-click (or Delete) removes one.
// State lives in the song settings: S.tl = {on, bars, lanes:{id:[{s,l}]}} (bars counted from 0). A track with no
// entry plays the whole song, so nothing changes until you edit. main.js asks tlOff(id,bar) while scheduling,
// so every edit is heard at the next beat, also while the song plays.
// Any song (Dary, Dec 27: "jag vill kunna välja in valfri låt i timeline"): the Song list in the window's top row opens a ready-made, saved, imported or
// separated song here, with a track for each of its parts and its vocals. Such a song keeps its blocks in itself (song.tl) and is played by song.js; api below is
// then window.__songTl, which answers the same questions as the band. There a moved block brings its music along, and the blocks show the notes.
export function tlOff(S,id,bar,len){const T=S.tl;if(!T?.on)return false;const L=T.lanes?.[id];if(!L)return false;
 const n=Math.max(1,len||T.bars||16),b=((bar%n)+n)%n;return !L.some(r=>b>=r.s&&b<r.s+r.l)}

export function initTimeline(band){let api=band;const isSong=()=>api!==band; /* api: {S(), save(), lanes(), sections(), len(), playing(), startAt(bar), stop(), pos(), toggleOn(id)} */
 const $=id=>document.getElementById(id);
 const COL={drums:'#f0b429',bass:'#9b7bff',gtr:'#ff7a45',gtrb:'#ff9f6e',ep:'#35b8ad',harp:'#4da3ff',harpb:'#79bbff',vox:'#e76fb3'},XC=['#8bc34a','#c0ca33','#26c6da','#ab47bc','#ffa726','#78909c'];
 const col=(id,i)=>COL[id]||XC[i%XC.length];
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 let TALL={};try{TALL=JSON.parse(localStorage.getItem('pulse16tlh')||'{}')}catch(e){}let FIT=true,PX=+localStorage.getItem('pulse16tlzoom')||28,sel=null,open=false,raf=0;
 const Q=()=>isSong()?4*api.beats():16; /* the smallest step: a sixteenth */
 const T=()=>{const S=api.S();if(!S.tl)S.tl={on:false,bars:16,lanes:{}};S.tl.lanes=S.tl.lanes||{};return S.tl};
 const LEN=()=>Math.max(1,api.len()||T().bars||16);
 /* the grid you edit on gets finer as you zoom in: bars, beats, eighths, sixteenths */
 const SN=()=>PX>=200?1/Q():PX>=100?2/Q():PX>=48?4/Q():1,qz=v=>Math.round(v/SN())*SN();
 const UP=()=>isSong()?api.up():0; /* a song with an upbeat starts with bar 0 */
 const fmt=v=>{const b=Math.floor(v+1e-9),st=Math.round((v-b)*Q()),n=b+1-UP();if(!st)return String(n);return `${n}.${Math.floor(st/4)+1}${st%4?'.'+(st%4+1):''}`};
 const span=r=>`${fmt(r.s)}–${Number.isInteger(r.s+r.l)&&Number.isInteger(r.s)?r.s+r.l-UP():fmt(r.s+r.l)}`;

 /* button next to Mixer in the top bar */
 const btn=document.createElement('button');btn.className='btn drtop';btn.id='tlBtn';btn.type='button';btn.textContent='Timeline';btn.title='Timeline (F6): your song bar by bar, one track per instrument. Drag blocks to choose where each instrument plays';btn.setAttribute('aria-pressed','false');
 {const m=$('mixBtn');if(m)m.after(btn);else document.querySelector('.top')?.append(btn)}
 const box=document.createElement('div');box.id='timeline';box.className='tl';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Timeline');document.body.append(box);
 box.innerHTML=`<div class="tlh"><b>Timeline</b>
  <label class="tlgrp" for="tlSong"><span class="tllab">Song</span><select id="tlSong" title="The song you see here: your own beat and band, or any song. Ready-made songs, songs you saved, MIDI, sheet music and sound files"></select></label>
  <button class="btn sm" id="tlOn" type="button" aria-pressed="false" title="On: each instrument plays only inside its blocks. Off: everything plays the whole time, as before">Follow timeline</button>
  <button class="btn sm" id="tlHome" type="button" title="Cursor to the start of the song" aria-label="To the start">⏮</button>
  <button class="btn sm" id="tlPlay" type="button" title="Play from the cursor (click in the tracks or drag the line to move it; Stop leaves it where you stopped)">▶ Play</button>
  <span class="tlgrp"><span class="tllab">Length</span><button class="btn sm" id="tlLess" type="button" aria-label="Shorter song">−</button><span id="tlLen"></span><button class="btn sm" id="tlMore" type="button" aria-label="Longer song">+</button></span>
  <span class="tlgrp"><span class="tllab">Zoom</span><button class="btn sm" id="tlZo" type="button" aria-label="Zoom out" title="Zoom out: shorter and lower tracks (Ctrl+wheel)">−</button><button class="btn sm" id="tlZi" type="button" aria-label="Zoom in" title="Zoom in: longer and higher tracks, with more detail in the sound waves (Ctrl+wheel)">+</button></span>
  <span class="tladdw"><button class="btn sm" id="tlAdd" type="button" aria-haspopup="true" title="Add a track: an instrument that is off, or a new one">+ Track</button><div class="tladd" id="tlAddM" hidden></div></span>
  <button class="btn sm" id="tlPaste" type="button" disabled title="Paste the copied piece at the cursor (Ctrl+V); it plays the same music as the original">Paste</button>
  <button class="btn sm" id="tlUndo" type="button" disabled title="Undo the last change here, also a track you removed (Ctrl+Z)">↶ Undo</button>
  <button class="btn sm" id="tlCut" type="button" aria-pressed="false" title="Scissors: click a block where it should be cut in two (also Alt+click, or S cuts the chosen block at the playhead)">✂ Split</button>
  <button class="btn sm" id="tlMark" type="button" aria-pressed="false" title="Mark a stretch: drag along a track to choose a piece of it, then set its volume (also Shift+drag)">▭ Mark</button>
  <button class="btn sm" id="tlPt" type="button" title="Put a point on the level line where the cursor stands. Two points, and the line between them can be dragged up or down on its own (also: double-click the line)">◆ Level point</button>
  <span class="tlgrp" id="tlFade"><span class="tllab tlfat">Fade from cursor</span><button class="btn sm" id="tlFi" type="button">◢ In</button><button class="btn sm" id="tlFo" type="button">◣ Out</button><select id="tlFl" aria-label="Length of the fade" title="How long the fade is"><option value="0.5">½ bar</option><option value="1">1 bar</option><option value="2" selected>2 bars</option><option value="4">4 bars</option><option value="8">8 bars</option></select></span>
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
 const sndSel=(id,x)=>{if(isSong())return songSel(x);const o=srcSel(id);if(!o)return '';return `<select class="tlsnd" data-snd="${id}" aria-label="Instrument" title="Instrument for this track">${o.innerHTML}</select>`};
 /* a song's part: one list with every instrument that can play it (song.js, instHtml); the drums keep their lists from the part's card on the Song tab */
 const partSel=(k,i)=>document.querySelector(`#songParts [data-${k}="${i}"]`);
 const songSel=x=>{if(x.audio)return '<small>sound file</small>';if(!x.drum){const o=api.inst(x.id);if(o)return `<select class="tlsnd" data-snd="${x.id}" data-v="${esc(o.v)}" aria-label="Instrument" title="Change the instrument of this track">${o.html}</select>`}
  return `<span class="tlsnds">${['sp','ss'].map(k=>{const o=partSel(k,x.i);return o?`<select class="tlsnd" data-snd="${x.id}" data-k="${k}" data-i="${x.i}" aria-label="${k==='sp'?'Who plays':'Instrument'}" title="${k==='sp'?'Who plays this track':'Instrument for this track'}">${o.innerHTML}</select>`:''}).join('')}</span>`};
 const allLanes=()=>isSong()?api.lanes():[...band.lanes(),{id:'drums',n:'Drums',on:band.drumsOn()}];
 const lanes=()=>{const all=allLanes(),ord=T().order||[],B=x=>x.id==='bass'||x.bass,D=x=>x.id==='drums'||x.drum;
  const base=[...all.filter(x=>x.audio),...all.filter(x=>!x.audio&&!B(x)&&!D(x)),...all.filter(x=>B(x)&&!D(x)),...all.filter(D)];
  const shown=T().show||[];
  return base.filter(x=>x.on||shown.includes(x.id)).map((x,i)=>({x,k:ord.includes(x.id)?ord.indexOf(x.id):ord.length+i})).sort((a,b)=>a.k-b.k).map(o=>o.x)};
 const blocks=id=>{const L=T().lanes[id];return L?L:[{s:0,l:LEN(),all:1}]};
 const cp=r=>{const o={...r};delete o.all;return o}; /* a block with its own sound settings (v, pan, tone, echo, fi, fo) */
 const tidy=L=>{L.sort((a,b)=>a.s-b.s);const o=[];L.forEach(r=>{r.s=Math.max(0,Math.round(r.s*Q())/Q());r.l=Math.max(1/Q(),Math.round(r.l*Q())/Q());const p=o[o.length-1];if(p&&r.s<p.s+p.l-1e-6)p.l=Math.max(p.l,r.s+r.l-p.s);else o.push(cp(r))});return o};
 /* undo for a song's blocks (the band's are part of the app's own undo) */
 let HI=[],FW=[],LAST='',LT=0;
 const hist=()=>{$('tlUndo').disabled=isSong()?!HI.length:!band.canUndo()};
 let SW={}; /* tracks switched off (✕) or on (+ Track) here, so that Undo brings a removed track back (Dary, Dec 27) */
 const snap=()=>{const {v,...t}=T();return JSON.stringify({...t,_sw:SW})};
 function save(){if(isSong()){const j=snap();if(j!==LAST){const n=Date.now();if(n-LT>600)HI.push(LAST);if(HI.length>100)HI.shift();FW=[];LT=n;LAST=j}hist()}api.save()}
 function undo(a,b){if(!isSong()||!a.length)return false;b.push(LAST);LAST=a.pop();LT=0;RG=null;LV=null;const S=api.S(),{_sw={},...t}=JSON.parse(LAST),was=SW;SW=_sw;S.tl={...t,v:S.tl.v};for(const id of new Set([...Object.keys(was),...Object.keys(SW)]))if(was[id]!==SW[id])api.setOn(id,SW[id]??!was[id]);sel=null;panel(null);api.save();hist();render();return true}
 $('tlUndo').addEventListener('click',()=>{if(isSong())undo(HI,FW);else band.undo()}); /* the band's own steps are the app's */
 const step=()=>{LT=0;if(!isSong())band.step()}; /* what comes next is a step of its own */
 const commit=(id,L,nb)=>{const t=T();LT=0; /* an undo step of its own */if(isSong()&&nb)L=carve(L.filter(r=>r!==nb).map(cp),cp(nb)); /* a song's block takes the place of what it is put on */t.lanes[id]=tidy(L);if(!t.on)t.on=true;save();render()};

 let HH='',RH=46;
 const playTxt=()=>!api.playing()?'▶ Play':isSong()&&api.held()?'■ Loading…':'■ Stop';
 function render(){if(!open||mv||drag||LD)return;const t=T(),n=LEN(),secs=api.sections(),ls=lanes();
  const fit=Math.floor((scroll.clientWidth-2)/n*100)/100;if(FIT&&scroll.clientWidth>0){PX=Math.max(3,Math.min(80,fit));FIT=false}
  {const h=Math.round(Math.min(260,Math.max(46,scroll.clientHeight-70),46*Math.max(1,Math.sqrt(PX/Math.max(3,Math.min(80,fit))))));if(h!==RH){RH=h;box.style.setProperty('--rh',h+'px')}} /* zooming in makes the tracks higher too (Dary, Dec 27) */
  /* opening the window shows the whole song; a short song fills it */ /* a short song fills the window */
  $('tlOn').setAttribute('aria-pressed',!!t.on);$('tlOn').classList.toggle('on',!!t.on);
  $('tlLen').textContent=`${n} bars`;['tlLess','tlMore'].forEach(k=>$(k).disabled=!!secs);
  $('tlPlay').textContent=playTxt();$('tlPlay').classList.toggle('on',api.playing());
  $('tlHint').textContent=isSong()?'Drag a block to move it with its music, drag its edges to make it shorter or longer, click it for its volume and to fade it in or out from the cursor, double-click to remove it. The line in each track is its level: drag it up or down, or click it and use ↑ ↓; double-click it for in and out points, and only the piece between them moves. ▭ Mark (or Shift+drag) chooses a stretch to make louder or softer. Click the name of a track to choose it for the fades at the cursor. ✂ Split (or Alt+click) cuts it in two; Copy and Paste repeats a piece. Drag on an empty place to bring back what the part plays there. Click anywhere, or drag the cursor line, to move in the song; ← → step a bar (Shift: a beat), Ctrl+← → wind fast.':secs?'The length follows your Song parts (Song tab). Drag on a track to add a block, drag a block or its edges to move or stretch it, click a block for its volume and effects, double-click to remove it. ✂ Split (or Alt+click) cuts a block in two.':
   'Drag on a track to add a block, drag a block or its edges to move or stretch it, click a block for its volume and effects, double-click to remove it. ✂ Split (or Alt+click) cuts a block in two. Click anywhere, or drag the cursor line, to move in the song (← → step a bar, Shift: a beat, Ctrl: wind fast); Play goes on from the cursor.';
  const W=n*PX;
  const hh='<div class="tlhd tlrulh">Bar</div>'+ls.map((x,i)=>`<div class="tlhd${x.on?'':' off'}${TALL[x.id]?' tall':''}${x.id===TRK?' cho':''}" data-id="${x.id}" style="--c:${col(x.id,i)}"><i></i><span class="tlgrip" title="Drag to move this track up or down">⋮⋮</span><span class="tlnw"><span class="tln" title="${esc(x.n)}">${esc(x.n)}</span>${sndSel(x.id,x)}</span>${x.on?'':'<small>off</small>'}<button class="btn sm tlfill" data-fill="${x.id}" type="button" title="Play the whole song">All</button><button class="btn sm tlfill" data-clear="${x.id}" type="button" title="Play nowhere (empty track)">None</button><span class="tlud"><button class="btn sm" data-up="${x.id}" type="button" aria-label="Move up" title="Move this track up">▲</button><button class="btn sm" data-dn="${x.id}" type="button" aria-label="Move down" title="Move this track down">▼</button></span><button class="btn sm${TALL[x.id]?' on':''}" data-tall="${x.id}" type="button" aria-label="Bigger track" title="Make this track tall, to see its sound wave in detail">↕</button><button class="btn sm tlrm" data-rm="${x.id}" type="button" aria-label="Remove track" title="Remove this track (the instrument is switched off; + Track brings it back)">✕</button></div>`).join('');if(hh!==HH){HH=hh;heads.innerHTML=hh} /* the long instrument lists are only written again when something in them is new */
  let rul=`<div class="tlrul" style="width:${W}px">`;
  if(secs){let b=0;secs.forEach(s=>{rul+=`<span class="tlsec" style="left:${b*PX}px;width:${s.bars*PX}px" title="${esc(s.name)}">${esc(s.name)}</span>`;b+=s.bars})}
  if(!isSong()&&window.__p16themeAt?.(0)){let b=0;while(b<n){const t=window.__p16themeAt(b),s0=b;while(b<n&&window.__p16themeAt(b).t===t.t&&window.__p16themeAt(b).i===b-s0+t.i)b++;if(b===s0)b++;
   rul+=`<span class="tlthm th${t.t}${secs?' thin':''}" style="left:${s0*PX}px;width:${(b-s0)*PX}px" title="${t.t} theme in ${esc(t.key||'')}: ${esc(t.name||'')}">${secs?'':t.t+' · '+esc(t.key||'')+' · '+esc(t.name||'')}</span>`}} /* which theme (A, B, C) plays in each bar */
  const LS=PX>=18?1:PX*4>=22?4:PX*8>=22?8:16; /* bar numbers that fit */
  for(let b=0;b<n;b++){rul+=`<span class="tlbar${(b-UP())%4===0?' q':''}" data-bar="${b}" style="left:${b*PX}px;width:${PX}px">${(b-UP()+LS)%LS===0?b+1-UP():''}</span>`;
   if(PX>=100)for(let q=1;q<Q()/4;q++)rul+=`<span class="tlbeat" style="left:${(b+q*4/Q())*PX}px">${PX>=160?(b+1-UP())+'.'+(q+1):''}</span>`} /* beats when zoomed in */
  rul+='</div>';
  const rows=ls.map((x,i)=>`<div class="tlrow${x.on?'':' off'}${TALL[x.id]?' tall':''}" data-id="${x.id}" style="width:${W}px;--c:${col(x.id,i)};background-size:${PX}px 100%,${PX*4}px 100%">${blocks(x.id).filter(r=>r.s<n).map((r,k)=>{const l=Math.min(r.l,n-r.s),me=sel&&sel.id===x.id&&sel.k===k;return `<div class="tlblk${me?' tlsel':''}${r.all?' all':''}" data-k="${k}" style="left:${r.s*PX}px;width:${l*PX}px"><svg class="tlwave" viewBox="0 0 ${l} 100" preserveAspectRatio="none" data-s="${r.s}" data-l="${l}" aria-hidden="true"><path/></svg><span class="tlel"></span><b>${esc(x.n)}</b><small>${span({s:r.s,l})}${fxTxt(r)}</small><span class="tler"></span></div>`}).join('')}</div>`).join('');
  grid.innerHTML=rul+rows+'<div class="tlph" id="tlPh" title="Drag to move in the song"><i></i></div>';grid.style.width=W+'px';
  heads.querySelectorAll('select[data-snd]').forEach(sl=>{if(sl.dataset.v!=null){sl.value=sl.dataset.v;return}const o=isSong()?partSel(sl.dataset.k,sl.dataset.i):srcSel(sl.dataset.snd);if(o)sl.value=o.value});
  ph();if(!ZG)waves();trk();rgDraw();lvDraw();if(isSong())api.waves.want()}
 let ZG=false; /* zooming: the waves are drawn once, when the view stands where it should */

 /* sound waves (Dary: true level and where each sound ends, steady). The song is played once more out of sight, on an offline
    audio clock in a hidden frame (src/bounce.js, as the Remix does), with the Timeline off so every instrument plays the whole song;
    each instrument's own channel is recorded and turned into RES levels per bar (dB, -60..0). A block draws the part of that
    recording it plays, with its own volume and fades. Done again only when the song's settings changed, never while playing. */
 const RES=512;let WD=null,JOB=null,WST='';
 try{const o=JSON.parse(localStorage.getItem('pulse16tlwave3')||'null');if(o?.parts){WD={sig:o.sig,bars:o.bars,parts:{}};for(const id in o.parts){const b=atob(o.parts[id]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);WD.parts[id]=u}}}catch(e){}
 const wsig=()=>{const S=api.S();const {tl,...rest}=S;return LEN()+'|'+lanes().map(x=>x.id).join(',')+'|'+JSON.stringify(rest).length+'|'+hash(JSON.stringify(rest))};
 const hash=t=>{let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return h};
 const wstat=t=>{WST=t;const el=$('tlWst');if(el)el.textContent=t};
 function makeWaves(force){if(open&&isSong()){api.waves.want(force?0:300);return}if(!open||api.playing()||JOB)return;const sig=wsig();if(!force&&WD&&WD.sig===sig)return;
  const parts=lanes().filter(x=>x.on).map(x=>x.id),bars=LEN(),ac=api.ctx(),barDur=api.barDur(),sr=8000;if(!parts.length)return;
  wstat('Drawing the sound waves…');
  const j=renderBand({ac,bars,barDur,bpm:api.S().bpm,key:api.S().key,chords:[],parts,raw:true,sr,
   prep:w=>{const S2=w.__p16ideasApi?.S?.();if(S2?.tl)S2.tl.on=false},onPct:(x,ph)=>!isSong()&&wstat(ph==='load'?'Drawing the sound waves: loading the instruments…':`Drawing the sound waves… ${Math.round(x*100)}%`)});
  JOB=j;j.then(({buf,T0})=>{if(JOB!==j)return;JOB=null;const out={},rate=buf.sampleRate,per=barDur*rate/RES,s0=Math.round(T0*rate);
   parts.forEach((id,k)=>{const L=buf.getChannelData(2*k),R=buf.getChannelData(2*k+1),u=new Uint8Array(bars*RES);
    for(let i=0;i<bars*RES;i++){const a=Math.floor(s0+i*per),b=Math.min(L.length,Math.floor(s0+(i+1)*per));let m=0;for(let q=a;q<b;q++){const v=Math.max(Math.abs(L[q]),Math.abs(R[q]));if(v>m)m=v}
     u[i]=m>1e-6?Math.max(0,Math.min(255,Math.round((20*Math.log10(m)+60)/60*255))):0}
    out[id]=u});
   WD={sig,bars,parts:out};wstat('');waves();
   try{const enc={};for(const id in out){let t='';const u=out[id];for(let i=0;i<u.length;i+=8192)t+=String.fromCharCode.apply(null,u.subarray(i,i+8192));enc[id]=btoa(t)}localStorage.removeItem('pulse16tlwave2');localStorage.setItem('pulse16tlwave3',JSON.stringify({sig,bars,parts:enc}))}catch(e){}
  }).catch(e=>{if(JOB===j){JOB=null;wstat('The sound waves could not be drawn: '+(e?.message||e))}})}
 const stopWaves=()=>{if(JOB){JOB.cancel?.();JOB=null;wstat('')}TLS()?.waves.stop()};
 /* a song's blocks: the real sound wave of each track (src/songwaves.js; a sound file has its own), with the block's volume and fades. Every track is drawn against
    its own loudest moment, so a soft instrument is as easy to read. Where a wave is
    still being worked out the notes stand in. Only what is in sight is drawn */
 const TOPS=new WeakMap(),CD=new Map(),topOf=P=>{const c=TOPS.get(P.u);if(c&&c.done===P.done)return c.m;let m=0;for(const x of P.u)if(x>m)m=x;TOPS.set(P.u,{done:P.done,m});return m}; /* TOPS: a wave's loudest moment. CD: the picture each block had last: a click or a moved block draws only what is new, so the page has time for the music (every redraw held it 0.15 s on a slow computer) */
 function pics(){const v0=scroll.scrollLeft/PX,vw=scroll.clientWidth/PX,va=v0-vw/2,vz=v0+vw*1.5;
  grid.querySelectorAll('.tlrow').forEach(row=>{const id=row.dataset.id,Lb=blocks(id),P=api.pic(id);if(!P)return;P.line=T().lines?.[id];const HZ=api.hz;
   const A=P.log?amp:v=>v,full=P.done===Infinity&&!P.none, /* no sound came out: its recordings are not here. The notes stay */till=full?1e9:P.none?0:P.done||0;let top=P.top||0;if(P.u&&P.log)top=amp(topOf(P));
   let lo=127,hi=0,B=null;if(P.N&&!full){for(const n of P.N){if(n.m<lo)lo=n.m;if(n.m>hi)hi=n.m}const h=Math.max(12,hi-lo+1),mid=(hi+lo)/2;lo=mid-h/2;hi=mid+h/2;B=P.N.filter(n=>n.t>=till-.05).map(n=>{const a=P.at(n.t);return [a,Math.max(a+.012,P.drum?a+.03:P.at(n.t+n.d)),n.m]})}
   row.querySelectorAll('svg.tlwave').forEach(sv=>{const r=Lb[+sv.closest('.tlblk').dataset.k];if(!r)return;const l=+sv.dataset.l,o=+r.o||0,a=r.s-o,z=a+l;let d='';
    const ck=id+'|'+sv.closest('.tlblk').dataset.k,key=full&&P.u?[JSON.stringify([r,P.line]),l,PX,RH,top,Math.max(0,va-r.s),Math.min(l,vz-r.s),P.T(a),P.T(a+l/3),P.T(z)].join():'',had=key&&CD.get(ck);if(had&&had.u===P.u&&had.key===key){if(sv.firstChild.getAttribute('d')!==had.d)sv.firstChild.setAttribute('d',had.d);return}
    if(B)for(const [x,y,m] of B){if(x>=z||(x<a-.02&&a>0))continue;const x0=Math.max(0,x-a),x1=Math.min(l,y-a),t=88-(m-lo)/(hi-lo)*76;d+=`M${x0.toFixed(3)} ${t.toFixed(1)}H${x1.toFixed(3)}v5H${x0.toFixed(3)}Z`}
    if(P.u&&top>0){const edge=28/RH,w=Math.max(1/PX,1/HZ/Math.max(.05,P.T(1)-P.T(0))),up=[],dn=[],x0=Math.max(0,Math.floor((va-r.s)/w)*w),x1=Math.min(l,vz-r.s);let last=x0;
     for(let x=x0;x<x1;x+=w){const t0=P.T(a+x);if(t0>=till)break;const i0=Math.max(0,Math.floor(t0*HZ)),i1=Math.max(i0+1,Math.floor(P.T(a+Math.min(l,x+w))*HZ));let m=0,b=0;for(let i=2*i0;i<2*i1;i+=2){if(P.u[i]>m)m=P.u[i];if(P.u[i+1]>b)b=P.u[i+1]}
      const g=blockGain({...r,s:0},x+w/2)*(P.line?levelAt(P.line,r.s+x+w/2):1)*41/top,h=Math.min(48,A(m)*g+(m?edge:0)),h2=Math.min(48,A(b)*g+(b?edge:0)),X=(x+w/2).toFixed(4);up.push(`L${X} ${(50-h).toFixed(1)}`);dn.push(`L${X} ${(50+h2).toFixed(1)}`);last=x+w}
     if(up.length)d+=`M${x0.toFixed(4)} 50`+up.join('')+`L${Math.min(l,last).toFixed(4)} 50`+dn.reverse().join('')+'Z'}
    if(key)CD.set(ck,{u:P.u,key,d});sv.firstChild.setAttribute('d',d)})})}
 let scT=0;scroll.addEventListener('scroll',()=>{if(open&&!scT)scT=setTimeout(()=>{scT=0;waves()},60)},{passive:true});
 function waves(){if(!open||drag)return;if(isSong()){pics();return}if(!WD)return;
  grid.querySelectorAll('.tlrow').forEach(row=>{const id=row.dataset.id,U=WD.parts[id],LN=T().lines?.[id];const Lb=blocks(id);
   row.querySelectorAll('svg.tlwave').forEach(sv=>{const k=+sv.closest('.tlblk').dataset.k,r=Lb[k];if(!r)return;const s0=r.s,l=+sv.dataset.l;if(!U){sv.firstChild.setAttribute('d','');return}
    const o=+r.o||0,ppb=Math.max(2,Math.min(RES,Math.floor(PX/1.2))),n=Math.max(2,Math.round(l*ppb)),gdb=+r.v||0,top=[],vw=scroll.clientWidth/PX,va=scroll.scrollLeft/PX-vw/2,i0=Math.max(0,Math.floor((va-s0)*n/l)),i1=Math.min(n,Math.ceil((va+2*vw-s0)*n/l)); /* what is in sight */
    for(let i=i0;i<i1;i++){const x0=i/n*l,x1=(i+1)/n*l,c0=s0+x0-o,c1=s0+x1-o;let m=0;
     for(let q=Math.floor(c0*RES);q<Math.ceil(c1*RES);q++){const qq=((q%(WD.bars*RES))+WD.bars*RES)%(WD.bars*RES);if(U[qq]>m)m=U[qq]}
     let f=1;const pos=x0;if(r.fi>0)f=Math.min(f,pos/r.fi);if(r.fo>0)f=Math.min(f,(r.l-pos)/r.fo);if(LN)f*=levelAt(LN,s0+x0);
     let db=m/255*60-60+gdb+(f>0?20*Math.log10(Math.max(1e-3,f)):-99),v=m?Math.min(1,Math.pow(10,db/20*.7)):0; /* amplitude (slightly lifted), 0 dBFS = full height */top.push([(x0+x1)/2,v])}
    if(!top.length){sv.firstChild.setAttribute('d','');return}const d=`M${top[0][0].toFixed(4)} 50 `+top.map(([x,v])=>`L${x.toFixed(4)} ${(50-v*46).toFixed(1)}`).join(' ')+` L${top.at(-1)[0].toFixed(4)} 50 `+top.slice().reverse().map(([x,v])=>`L${x.toFixed(4)} ${(50+v*46).toFixed(1)}`).join(' ')+' Z';
    sv.firstChild.setAttribute('d',d)})})}
 /* the playhead */
 function ph(){const el=$('tlPh');if(!el)return;const hand=PD?PD.b:WP,p=hand??(api.playing()?api.pos():api.cursor?.());if(p==null){el.style.display='none';return}const st=!api.playing();if(el._st!==st){el._st=st;el.classList.toggle('stopped',st)}if(el._h!==(hand!=null)){el._h=hand!=null;el.classList.toggle('hand',el._h)};const t=hand!=null?fmt(Math.round(hand*Q())/Q()):'';if(el.firstChild.textContent!==t)el.firstChild.textContent=t;const d=devicePixelRatio||1,x=Math.round((hand??p%LEN())*PX*d)/d;if(el._x!==x||el.style.display){el._x=x;el.style.display='';el.style.transform=`translateX(${x}px)`}} /* only when it has come to another pixel: zoomed out that is a few times a second, not 60 (every move makes the browser go through the page) */
 /* moving in the song by hand (Dary, Dec 27: "dra markören till ett visst ställe ... alternativt klicka", arrow keys to step and to wind), silent or playing. While the line is
    dragged or a key is held only the line moves; the music jumps when it stands still, so playing is not started over for every step on the way.
    PD: the line is being dragged. WP: where the keys have come to */
 var PD=null,WP=null,wpT=0;
 const lim=b=>Math.max(0,Math.min(LEN()-1/Q(),b));
 const near=x=>{const b=Math.round(x),g=Math.min(SN(),4/Q());return lim(Math.abs(x-b)*PX<3?b:Math.round(x/g)*g)}; /* to the nearest beat, or finer when zoomed in; close to a bar line: the bar line */
 function goTo(b){clearTimeout(wpT);WP=null;api.setCursor(lim(b));ph()}
 function inView(b){const x=b*PX,w=scroll.clientWidth;if(x<scroll.scrollLeft+20||x>scroll.scrollLeft+w-40)scroll.scrollLeft=Math.max(0,x-w/3)}
 function stepBy(dir,how){const p=WP??(api.playing()?api.pos()%LEN():api.cursor()||0),g=how==='beat'?4/Q():1,n=how==='fast'?4:1,late=api.playing()&&WP==null?.35*g:1e-6; /* while it plays: a moment into the bar still means that bar line, both ways */
  WP=lim(dir>0?(Math.floor(p/g+(late>1e-3?.06/g:1e-6))+n)*g:(Math.ceil((p-late)/g-1e-6)-n)*g);inView(WP);ph();clearTimeout(wpT);wpT=setTimeout(()=>goTo(WP),api.playing()?140:40)}
 function loop(){if(!open){raf=0;stopWaves();return}if(PD){const q=scroll.getBoundingClientRect(),v=PD.cx>q.right-24?1:PD.cx<q.left+24?-1:0;if(v&&PD.moved){scroll.scrollLeft+=v*14;PD.b=near((PD.cx-grid.getBoundingClientRect().left)/PX)}}ph();fadeWords();if(!isSong()&&$('tlUndo').disabled===band.canUndo())hist();const pl=api.playing();if(pl!==loop.was){if(pl)stopWaves();else setTimeout(()=>makeWaves(),400);loop.was=pl}const pt=playTxt();if(pt!==loop.pl){loop.pl=pt;$('tlPlay').textContent=pt;$('tlPlay').classList.toggle('on',pl)}raf=requestAnimationFrame(loop)}

 /* drawing, moving and stretching blocks */
 const isFile=id=>isSong()&&(id==='vox'||id.startsWith('bed:'));
 let LP=null;let drag=null;const barAt=(row,x)=>(x-row.getBoundingClientRect().left)/PX;
 grid.addEventListener('pointerdown',e=>{if(e.button!==0)return;let tg=e.target;{const now=Date.now(),L=LP;LP={t:now,x:e.clientX,y:e.clientY};if(tg.closest('.tlph')){const un=document.elementsFromPoint(e.clientX,e.clientY).find(x=>!x.closest('.tlph')),w=un?.closest('.tlrow');if(un&&(L&&now-L.t<450&&Math.abs(L.x-e.clientX)+Math.abs(L.y-e.clientY)<6||w&&lvHit(w,w.dataset.id,e)?.x!=null))tg=un}} /* the first click of a double-click brought the cursor line under the pointer: the second is meant for what is behind it. So is a press on a level point that stands at the cursor */
  if(tg.closest('.tlrul,.tlph')){const line=!!tg.closest('.tlph'),x=(e.clientX-grid.getBoundingClientRect().left)/PX;clearTimeout(wpT);WP=null;PD={x0:e.clientX,cx:e.clientX,moved:false,line,b:line?(api.playing()?api.pos()%LEN():api.cursor()||0):near(x)};grid.setPointerCapture(e.pointerId);ph();e.preventDefault();return} /* the line, or the row of bar numbers: the cursor follows the pointer */
  const row=tg.closest('.tlrow');if(!row)return;const id=row.dataset.id,blk=tg.closest('.tlblk'),L=blocks(id).map(cp),x=barAt(row,e.clientX);
  TRK=id;if(LV){LV=null;lvDraw()}if(MARK||e.shiftKey){rgStart(row,id,x,e);return}
  if(!CUT&&!e.altKey&&lvDown(row,id,x,e))return;
  if(blk&&(CUT||e.altKey)){split(id,+blk.dataset.k,x);e.preventDefault();return}
  if(blk){const k0=+blk.dataset.k,now=Date.now();if(LASTC&&LASTC.id===id&&LASTC.k===k0&&now-LASTC.t<450){LASTC=null;del(id,k0);e.preventDefault();return}LASTC={id,k:k0,t:now}} /* double-click removes (the block is redrawn between the clicks, so the browser's dblclick can miss) */
  if(blk&&isFile(id)&&!/\btle[lr]\b/.test(tg.className)){rgStart(row,id,x,e,+blk.dataset.k);return} /* a sound file stays in its place, so dragging along it marks a stretch */
  if(blk){const k=+blk.dataset.k;let mode=tg.classList.contains('tlel')?'l':tg.classList.contains('tler')?'r':'m';sel={id,k};drag={id,L,k,mode,x0:x,px:x,o:{...L[k]},moved:false}}
  else{panel(null);const g=SN(),s=Math.floor(x/g)*g;L.push({s,l:g});drag={id,L,k:L.length-1,mode:'new',x0:s,px:x,o:{s,l:g},moved:false};sel=null}
  grid.setPointerCapture(e.pointerId);if(drag.mode!=='new')paint();e.preventDefault()});
 grid.addEventListener('pointermove',e=>{if(PD){PD.cx=e.clientX;if(Math.abs(e.clientX-PD.x0)>2)PD.moved=true;if(PD.moved){PD.b=near((e.clientX-grid.getBoundingClientRect().left)/PX);ph()}return}if(LD){lvMove(e);return}if(RD){rgMove(e);return}if(!drag){lvHover(e);let cl=$('tlCutL');const blk=(CUT||e.altKey)&&!MARK&&e.target.closest('.tlblk'),row=blk&&e.target.closest('.tlrow');if(!row){if(cl)cl.style.display='none';return}
  if(!cl){cl=document.createElement('div');cl.id='tlCutL';cl.className='tlcutl'}if(cl.parentNode!==row)row.append(cl);cl.style.display='';cl.style.left=qz(barAt(row,e.clientX))*PX+'px';return} /* where the scissors will cut */const row=grid.querySelector(`.tlrow[data-id="${drag.id}"]`);if(!row)return;const x=barAt(row,e.clientX),n=LEN(),r=drag.L[drag.k],o=drag.o,g=SN(),d=qz(x-drag.x0);
  if(drag.mode==='new'&&!drag.moved){if(Math.abs(x-drag.px)*PX<4)return;drag.moved=true;sel={id:drag.id,k:drag.k}} /* a click only moves the cursor; a new block takes a drag */
  if(drag.mode==='m'){r.s=Math.max(0,Math.min(n-g,o.s+d))}
  else if(drag.mode==='l'){const s=Math.max(0,Math.min(o.s+o.l-g,o.s+d));r.l=o.s+o.l-s;r.s=s}
  else if(drag.mode==='r'){r.l=Math.max(g,Math.min(n-o.s,o.l+d))}
  else{const b=Math.max(0,Math.min(n-g,Math.floor(x/g)*g));r.s=Math.min(drag.x0,b);r.l=Math.abs(b-drag.x0)+g}
  if(d)drag.moved=true;paint()});
 const end=()=>{if(LD){lvUp();return}if(PD){const d=PD;PD=null;if(d.moved||!d.line)goTo(d.b);else ph();return}if(RD){rgEnd();return}if(!drag)return;const D=drag;drag=null;if(D.moved){panel(null);const r=D.L[D.k];if(isSong()&&D.mode==='m'){const o=(+r.o||0)+r.s-D.o.s;if(Math.abs(o)<1e-6)delete r.o;else r.o=o;const P=T().lines?.[D.id];if(P&&r.s!==D.o.s){const n=LEN(),q=cutPiece(P,D.o.s,D.o.s+D.o.l);T().lines[D.id]=putPiece(setLevel(P,D.o.s,Math.min(n,D.o.s+D.o.l),1,n),r.s,Math.min(n,r.s+r.l),q,n)}} /* the music comes along */commit(D.id,D.L,r);const k=T().lanes[D.id].findIndex(q=>r.s>=q.s&&r.s<q.s+q.l);sel=k>=0?{id:D.id,k}:null;render()}else{goTo(near(D.px));render();if(D.mode!=='new')panel(D.id,D.k)}};
 grid.addEventListener('pointerup',end);grid.addEventListener('pointercancel',end);
 function paint(){if(!drag)return;const row=grid.querySelector(`.tlrow[data-id="${drag.id}"]`);if(!row)return;const els=row.querySelectorAll('.tlblk');const r=drag.L[drag.k];let el=els[drag.k];
  if(!el){el=document.createElement('div');el.className='tlblk tlsel';el.innerHTML='<span class="tlel"></span><b></b><small></small><span class="tler"></span>';row.append(el)}
  row.querySelectorAll('.tlblk.tlsel').forEach(b=>b!==el&&b.classList.remove('tlsel'));el.classList.add('tlsel');el.classList.remove('all');el.style.left=r.s*PX+'px';el.style.width=r.l*PX+'px';el.querySelector('small').textContent=span(r)}
 /* ---- a marked stretch of a track (Dary, Dec 27: "Markera ett avsnitt i spåret och justera ljudnivån") ----
    RG={id,a,b,L0,db}: L0 is the track as it was when the stretch was marked, P0: its level line then, so every change starts from there. In and out points at both ends, so nothing outside the stretch changes */
 var MARK=false,RG=null,RD=null,TRK=null; /* TRK: the chosen track, for the fades */
 const rgClear=()=>{if(!RG)return;RG=null;rgDraw();panel(null)};
 function rgStart(row,id,x,e,k=-1){LASTC=k<0?null:LASTC;panel(null);sel=null;grid.querySelectorAll('.tlblk.tlsel').forEach(b=>b.classList.remove('tlsel'));RD={id,k,x,px:e.clientX,row};RG=null;rgDraw();trk();grid.setPointerCapture(e.pointerId);e.preventDefault()}
 function rgMove(e){if(!RG&&Math.abs(e.clientX-RD.px)<4)return;const row=grid.querySelector(`.tlrow[data-id="${RD.id}"]`);if(!row)return;const g=SN(),n=LEN(),x=Math.max(0,Math.min(n,barAt(row,e.clientX))),a=Math.floor(Math.min(x,RD.x)/g+1e-6)*g,b=Math.min(n,Math.ceil(Math.max(x,RD.x)/g-1e-6)*g);
  RG={id:RD.id,a,b:Math.max(a+g,b)};rgDraw()}
 function rgEnd(){const D=RD;RD=null;if(!RG){goTo(near(D.x));render();if(D.k>=0){sel={id:D.id,k:D.k};render();panel(D.id,D.k)}return}RG.L0=blocks(RG.id).map(cp);RG.P0=lineOf(RG.id);step();rgPanel()}
 function rgDraw(){let el=$('tlRg');if(!RG){el?.remove();return}const row=grid.querySelector(`.tlrow[data-id="${RG.id}"]`);if(!row){RG=null;el?.remove();return}if(!el){el=document.createElement('div');el.id='tlRg';el.className='tlrg'}if(el.parentNode!==row)row.append(el);el.style.left=RG.a*PX+'px';el.style.width=(RG.b-RG.a)*PX+'px'}
 const dbT=v=>(v>0?'+':'')+v+' dB';
 const one=()=>blocks(RG.id).find(r=>RG.a>=r.s-1e-9&&RG.b<=r.s+r.l+1e-9);
 function rgPanel(){const x=lanes().find(q=>q.id===RG.id),none=!RG.L0.some(r=>r.s<RG.b-1e-9&&r.s+r.l>RG.a+1e-9);PK=null;
  pnl.innerHTML=`<div class="tlph2"><b>${esc(x?.n||RG.id)}</b><span>marked: bars ${span({s:RG.a,l:RG.b-RG.a})}</span><button class="btn sm" data-pc="1" type="button" aria-label="Close">✕</button></div>`+
   (none?'<p class="tlrgn">Nothing plays here. Drag on the empty place to bring the track in.</p>':`<label class="tlsl tlrgv"><span>Volume</span><input type="range" min="-24" max="6" step="1" value="${rgNow()}" data-rv="1" aria-label="Volume of the marked stretch"><em>${dbT(rgNow())}</em></label>
   <div class="tlpb"><button class="btn sm" data-rc="1"${isFile(RG.id)||!one()?' hidden':''} type="button" title="Copy the stretch (Ctrl+C), then Paste at the cursor">Copy</button><button class="btn sm" data-r0="1" type="button" title="The volume it had before">Reset</button><button class="btn sm" data-rs="1" type="button" title="The track is silent here">Silence</button></div>`);
  pnl.hidden=false;place($('tlRg'))}
 function rgSet(db){if(!RG?.L0)return;const g=RG,n=LEN(),f=flatLevel(g.P0,g.a,g.b);g.db=db;putLine(g.id,db===null?setLevel(g.P0,g.a,g.b,0,n):db===undefined?g.P0:f!==null?setLevel(g.P0,g.a,g.b,fromDb(db),n):scaleLevel(g.P0,g.a,g.b,10**(db/20),n));RG=g;rgDraw()}
 const rgNow=()=>{const f=flatLevel(RG.P0,RG.a,RG.b);return RG.db??(f===null?0:Math.max(-24,Math.min(6,Math.round(toDb(f)))))}; /* the slider starts at the level the stretch has; where the line goes up and down inside it, at 0 = as it is */
 const rgCopy=()=>{const r=RG&&one();if(!r||isFile(RG.id))return;CLIP={id:RG.id,r:{...cp(r),s:RG.a,l:RG.b-RG.a},line:pieceOf(RG.id,RG.a,RG.b)};if(RG.a>r.s)delete CLIP.r.fi;if(RG.b<r.s+r.l)delete CLIP.r.fo;clipped()};
 $('tlMark').addEventListener('click',()=>{MARK=!MARK;if(MARK&&CUT)$('tlCut').click();$('tlMark').setAttribute('aria-pressed',MARK);$('tlMark').classList.toggle('on',MARK);box.classList.toggle('mark',MARK);if(!MARK)rgClear()});
 /* ---- fades from the cursor ---- */
 function trk(){const x=lanes().find(q=>q.id===TRK);if(!x)TRK=null;box.querySelectorAll('.tlhd[data-id],.tlrow').forEach(h=>h.classList.toggle('cho',!!TRK&&h.dataset.id===TRK));
  for(const [k,t] of [['tlFi','silent up to the cursor, then it rises'],['tlFo','it sinks from the cursor and is then silent']]){$(k).disabled=!x;$(k).title=x?`Fade ${k==='tlFi'?'in':'out'} ${x.n} from the cursor: ${t}`:'Click a track first, then put the cursor (click in the track or drag the line) where the fade starts'}}
 /* one way to fade, in the top row and in the panel of a block: from where the cursor stands (Dary, Dec 27: "fade in fade out ska gälla från där markören står").
    LF: the fade just made and the line as it was before it, so that another length changes that fade instead of adding one, as long as the cursor still stands there */
 let LF=null;
 const fadeAt=()=>Math.round((api.playing()?api.pos()%LEN():api.cursor()||0)*Q())/Q();
 function fade(out,again){if(!again){if(!TRK)return;LF={id:TRK,out,c:fadeAt(),P0:lineOf(TRK)}}step();const F=LF,n=LEN(),nm=lanes().find(x=>x.id===F.id)?.n||'',L=blocks(F.id).map(cp),here=L.some(r=>F.c>=r.s-1e-6&&F.c<r.s+r.l-1e-6),P=!here&&F.out?null:fadeLine(F.P0,F.out,F.c,+$('tlFl').value,n);
  if(!P){LF=null;hint(`${nm} is silent at the cursor (bar ${fmt(F.c)}), so there is nothing to fade ${F.out?'out':'in'} there.`);return}
  const pk=PK;if(pk)panel(null);RG=null;LV=null;if(!here){const nx=Math.min(n,...L.filter(r=>r.s>F.c).map(r=>r.s));L.push({s:F.c,l:nx-F.c});T().lanes[F.id]=tidy(L)} /* the track had no block here: it comes in and plays to the next one */
  putLine(F.id,P);LF=F;F.now=JSON.stringify(T().lines[F.id]);if(pk&&pk.id===F.id)panel(pk.id,pk.k);
  hint(`${nm} fades ${F.out?'out':'in'} from bar ${fmt(F.c)}, over ${$('tlFl').selectedOptions[0].textContent}.`)}
 function fadeLen(v){$('tlFl').value=v;if(LF&&LF.id===TRK&&LF.c===fadeAt()&&LF.now===JSON.stringify(T().lines?.[LF.id]))fade(LF.out,true);else if(PK)panel(PK.id,PK.k)}
 const hint=t=>{wstat(t);setTimeout(()=>{if(WST===t)wstat('')},5000)};
 $('tlFi').addEventListener('click',()=>fade(false));$('tlFo').addEventListener('click',()=>fade(true));$('tlFl').addEventListener('change',e=>{e.target.blur();fadeLen(e.target.value)});
 /* the words beside the buttons say where the fade will start */
 const fadeWords=()=>{const t=api.playing()?'Fade from cursor':`Fade from bar ${fmt(fadeAt())}`;for(const e of box.querySelectorAll('.tlfat'))if(e.textContent!==t)e.textContent=t};
 /* ---- the level line of a track (src/levelline.js; Dary, Dec 27) ----
    T().lines[id]: its points. LV={id,i} the stretch that was clicked (after point i), or {id,x} the point: the up and down arrows and Delete work on it. LD: being dragged */
 var LV=null,LD=null,lvT=0,LVC=null;
 /* a track's line. Volume and fades that an older song has on the blocks themselves are shown on it too, and are moved to it the first time the line is changed */
 const lineOf=id=>{const L=T().lanes[id],P=T().lines?.[id];return onBlocks(L)?fromBlocks(P,L,LEN()):P||[]};
 const setLine=(id,P)=>{const t=T(),L=t.lanes[id];if(onBlocks(L))t.lanes[id]=L.map(({v,fi,fo,...r})=>r);t.lines={...t.lines};if(P.length&&!(P.length===1&&P[0][1]===1))t.lines[id]=P;else delete t.lines[id];if(!t.on)t.on=true};
 function putLine(id,P,live){setLine(id,P);if(live){lvDraw(id);if(!lvT)lvT=setTimeout(()=>{lvT=0;api.save();waves()},90);return}clearTimeout(lvT);lvT=0;save();render()}
 const yOf=(g,h)=>h-6-(g<=1?g*.7:.7+(g-1)*.3)*(h-12),gOf=(y,h)=>{const p=(h-6-y)/(h-12);return Math.max(0,Math.min(TOP,p<=.7?p/.7:1+(p-.7)/.3))};
 function lvDraw(only){grid.querySelectorAll('.tlrow').forEach(row=>{const id=row.dataset.id;if(only&&id!==only)return;let s=row.querySelector('svg.tllv');if(!s){s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','tllv');s.innerHTML='<path class="bg"/><path/><path class="hot"/><g></g>';row.append(s)}
   const P=lineOf(id),h=row.clientHeight,W=LEN(),pt=(x,g)=>`${(x*PX).toFixed(1)} ${yOf(g,h).toFixed(1)}`,seg=(a,g,b,k)=>(g-1)*(k-1)<-1e-9?`L${pt(a+(b-a)*(1-g)/(k-g),1)}L${pt(b,k)}`:`L${pt(b,k)}`; /* the scale is finer above 0 dB: a line across it has a knee there */
   const A=[[0,levelAt(P,0,true)],...P.filter(p=>p[0]>=0&&p[0]<=W),[W,levelAt(P,W)]];let d='M'+pt(...A[0]);for(let i=1;i<A.length;i++)d+=seg(...A[i-1],...A[i]);
   const q=s.children;q[0].setAttribute('d',d);q[1].setAttribute('d',d);let hot='';if(LV?.id===id&&LV.x==null){const a=P[LV.i]||[0,levelAt(P,0,true)],b=P[LV.i+1]||[W,levelAt(P,W)];hot='M'+pt(...a)+seg(...a,...b)}q[2].setAttribute('d',hot);
   q[3].innerHTML=P.filter((p,i)=>!(P.length===1&&p[0]<=0)&&!(P[i+1]&&P[i+1][0]===p[0]&&P[i+1][1]===p[1])).map(p=>`<circle cx="${(p[0]*PX).toFixed(1)}" cy="${yOf(p[1],h).toFixed(1)}" r="4"${LV?.id===id&&LV.x===p[0]?' class="hot"':''}/>`).join('')});
  lvText()}
 /* the level in words, beside the piece of line you work on */
 function lvText(){let el=$('tlLvT');const row=LV&&grid.querySelector(`.tlrow[data-id="${LV.id}"]`);if(!row){el?.remove();return}const P=lineOf(LV.id),x=LV.x??LV.at??0,g=levelAt(P,x);if(!el){el=document.createElement('div');el.id='tlLvT';el.className='tllvt'}if(el.parentNode!==row)row.append(el);el.textContent=dbText(g);const y=yOf(g,row.clientHeight);el.style.left=x*PX+8+'px';el.style.top=(y>24?y-21:y+6)+'px'}
 /* what of the line is under the pointer: a point {x}, a stretch {i}, or nothing */
 function lvHit(row,id,e){const P=lineOf(id),R=row.getBoundingClientRect(),X=e.clientX-R.left,Y=e.clientY-R.top,h=row.clientHeight,x=X/PX;if(x<0||x>LEN())return null;
  if(!(P.length===1&&P[0][0]<=0))for(const [a,g] of P)if(Math.abs(a*PX-X)<7&&Math.abs(yOf(g,h)-Y)<7)return {x:a};
  return Math.abs(yOf(levelAt(P,x),h)-Y)<5?{i:segAt(P,x)}:null}
 function lvHover(e){const row=!CUT&&!MARK&&!e.altKey&&!e.shiftKey&&!e.target.closest('.tlph,.tlrul')&&e.target.closest('.tlrow'),h=row&&lvHit(row,row.dataset.id,e);grid.classList.toggle('onlv',!!h&&h.x==null);grid.classList.toggle('onpt',!!h&&h.x!=null)}
 function lvDown(row,id,x,e){const h=lvHit(row,id,e);if(!h)return false;const now=Date.now(),two=LVC&&LVC.id===id&&now-LVC.t<450&&Math.abs(LVC.cx-e.clientX)<5;LVC=two?null:{id,t:now,cx:e.clientX};LASTC=null;panel(null);RG=null;rgDraw();sel=null;grid.querySelectorAll('.tlblk.tlsel').forEach(b=>b.classList.remove('tlsel'));e.preventDefault();step();
  if(two){const P=lineOf(id);if(h.x!=null){LV=null;putLine(id,dropPoint(P,h.x))}else{const z=near(x);LV={id,x:z};putLine(id,addPoint(P,z))}return true} /* double-click: a point more, or that point away */
  LV={id,...h,at:x};LD={id,...h,P0:lineOf(id),y:e.clientY,cx:e.clientX,bx:x,moved:false};grid.setPointerCapture(e.pointerId);lvDraw();trk();return true}
 function lvMove(e){const D=LD,dy=e.clientY-D.y,dx=e.clientX-D.cx;if(!D.moved&&Math.hypot(dx,dy)<3)return;D.moved=true;const row=grid.querySelector(`.tlrow[data-id="${D.id}"]`);if(!row)return;const h=row.clientHeight,snap=g=>Math.abs(yOf(g,h)-yOf(1,h))<2?1:g; /* 0 dB is easy to find again */
  if(D.x!=null){if(Math.abs(dy)>5)D.up=true;const z=Math.abs(dx)<4&&!D.side?D.x:(D.side=true,near(D.x+dx/PX)),P=movePoint(D.P0,D.x,z,D.up?snap(gOf(yOf(levelAt(D.P0,D.x),h)+dy,h)):null);LV={id:D.id,x:P[D.P0.findIndex(p=>Math.abs(p[0]-D.x)<1e-4)][0]};putLine(D.id,P,true)}
  else{const g=levelAt(D.P0,D.bx),k=snap(gOf(yOf(g,h)+dy,h));LV={id:D.id,i:D.P0.length?D.i:0,at:D.bx};if(!D.P0.length)LV.i=-1;putLine(D.id,moveSeg(D.P0,D.i,k-g),true)}}
 function lvUp(){const D=LD;LD=null;if(D.moved){putLine(D.id,T().lines?.[D.id]||[]);return}goTo(near(D.bx));lvDraw()}
 function lvKey(d){const {id}=LV,P=lineOf(id),g=levelAt(P,LV.x??LV.at),k=fromDb(Math.min(6.02,(toDb(g)===-Infinity?-41:Math.round(toDb(g)))+d));putLine(id,LV.x!=null?movePoint(P,LV.x,LV.x,k):moveSeg(P,segAt(P,LV.at),k-g))}
 $('tlPt').addEventListener('click',()=>{if(!TRK){hint('Click a track first, then put the cursor where the point goes.');return}const z=fadeAt();step();LV={id:TRK,x:z};putLine(TRK,addPoint(lineOf(TRK),z))});
 let CUT=false,LASTC=null;
 /* split a block in two at bar a (both halves at least one bar); the halves stay apart so each can be moved, stretched or removed */
 function split(id,k,a){const L=blocks(id).map(r=>({...cp(r)})),r=L[k];if(!r)return;const n=LEN(),e=Math.min(r.s+r.l,n),g=SN();a=Math.max(r.s+g,Math.min(e-g,qz(a)));if(e-r.s<2*g-1e-9)return;
  {const A={...r,s:r.s,l:a-r.s},B={...r,s:a,l:r.s+r.l-a};delete A.fo;delete B.fi;L.splice(k,1,A,B)};sel={id,k:k+1};commit(id,L);sel={id,k:k+1};render()}
 /* copy and paste: the copy is a block of its own that plays the music of the place it was copied from (o = how far it moved).
    Pasting over other blocks cuts them away there, like recording over tape. After a paste the cursor sits at its end, so pasting again lines copies up. */
 let CLIP=null;
 function copy(id,k){const r=blocks(id)[k];if(!r||isFile(id))return;CLIP={id,r:cp(r),line:pieceOf(id,r.s,r.s+r.l)};clipped()}
 const pieceOf=(id,a,b)=>T().lines?.[id]?cutPiece(T().lines[id],a,b):null;
 const clipped=()=>{const {id,r}=CLIP;$('tlPaste').disabled=false;$('tlPaste').textContent='Paste '+(lanes().find(x=>x.id===id)?.n||'');wstat('Copied: bars '+span(r)+'. Put the cursor where it goes and press Paste (Ctrl+V).');setTimeout(()=>{if(WST.startsWith('Copied'))wstat('')},4000)}
 function paste(){if(!CLIP||isFile(CLIP.id)||!lanes().some(x=>x.id===CLIP.id))return;const id=isSong()?CLIP.id:(sel&&lanes().some(x=>x.id===sel.id)?sel.id:null)||CLIP.id,r=CLIP.r,n=LEN(),a=Math.max(0,Math.min(n-SN(),qz(api.cursor()||0))),e=Math.min(n,a+r.l);if(e<=a)return;
  const nb={...r,s:a,l:e-a,o:(+r.o||0)+a-r.s};if(!nb.o)delete nb.o;if(CLIP.line||T().lines?.[id]){const t=T();t.lines={...t.lines,[id]:putPiece(t.lines?.[id],a,e,(CLIP.line||[[0,1],[e-a,1]]).filter(q=>q[0]<=e-a+1e-6),n)}}commit(id,carve(blocks(id).map(cp),nb));const k=T().lanes[id].findIndex(q=>q.s===a);sel=k>=0?{id,k}:null;api.setCursor(e>=n?0:e);ph();render()}
 $('tlPaste').addEventListener('click',paste);
 const del=(id,k)=>{const L=blocks(id).map(cp);L.splice(k,1);sel=null;commit(id,L)};
 document.addEventListener('keydown',e=>{if(open&&isSong()&&(e.ctrlKey||e.metaKey)&&!e.altKey&&!window.__typing?.(e.target)&&/^[zy]$/i.test(e.key)&&(/y/i.test(e.key)||e.shiftKey?undo(FW,HI):undo(HI,FW))){e.preventDefault();e.stopImmediatePropagation();return}
  if(open&&CLIP&&(e.ctrlKey||e.metaKey)&&(e.key==='v'||e.key==='V')&&!window.__typing?.(e.target)){e.preventDefault();e.stopPropagation();paste();return}
  if(open&&LV&&!window.__typing?.(e.target)&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();e.stopPropagation();const {id,x}=LV;if(x!=null){LV=null;step();putLine(id,dropPoint(lineOf(id),x))}return}
  if(open&&RG?.L0&&!window.__typing?.(e.target)){if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();rgSet(null);rgClear();return}if((e.ctrlKey||e.metaKey)&&/^c$/i.test(e.key)){e.preventDefault();e.stopPropagation();rgCopy();return}}
  if(!open||!sel||window.__typing?.(e.target))return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();del(sel.id,sel.k)}
  else if((e.ctrlKey||e.metaKey)&&(e.key==='c'||e.key==='C')){e.preventDefault();e.stopPropagation();copy(sel.id,sel.k)}
  else if((e.key==='s'||e.key==='S')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const p=api.playing()?api.pos():null;if(p==null)return;e.preventDefault();e.stopPropagation();split(sel.id,sel.k,p%LEN())}},true);

 /* the arrow keys, while the Timeline is what you work in (opened or clicked last). A slider you point at and a list you are in keep their arrows */
 let TACT=false;document.addEventListener('pointerdown',e=>{TACT=!!e.target.closest?.('#timeline')},true);
 addEventListener('keydown',e=>{const u=LV&&!LD&&!e.ctrlKey&&!e.metaKey?{ArrowUp:1,ArrowDown:-1}[e.key]:0,d=u||{ArrowLeft:-1,ArrowRight:1}[e.key];if(!d||!open||!TACT||e.defaultPrevented||e.altKey||drag||PD||mv||window.__typing?.(e.target)||/^(SELECT|INPUT)$/.test(e.target.tagName||'')||document.querySelector('input[type=range]:hover'))return;
  e.preventDefault();e.stopImmediatePropagation();if(u){lvKey(u*(e.shiftKey?3:1));return}stepBy(d,e.ctrlKey||e.metaKey?'fast':e.shiftKey?'beat':'bar')},true);

 /* drag a track (by its name) up or down */
 let mv=null;
 heads.addEventListener('pointerdown',e=>{const hd=e.target.closest('.tlhd[data-id]');if(!hd||e.target.closest('button,select')||e.button!==0)return;const r=hd.getBoundingClientRect();
  mv={id:hd.dataset.id,y0:e.clientY,el:hd,h:r.height,moved:false};e.preventDefault()});
 addEventListener('pointermove',e=>{if(!mv)return;const dy=e.clientY-mv.y0;if(Math.abs(dy)>3)mv.moved=true;if(!mv.moved)return;
  mv.el.classList.add('tldrag');mv.el.style.transform=`translateY(${dy}px)`;const row=grid.querySelector(`.tlrow[data-id="${mv.id}"]`);if(row){row.style.transform=`translateY(${dy}px)`;row.classList.add('tldrag')}
  const ids=lanes().map(x=>x.id),from=ids.indexOf(mv.id),to=Math.max(0,Math.min(ids.length-1,from+Math.round(dy/mv.h)));mv.to=to;
  heads.querySelectorAll('.tlhd[data-id]').forEach(h=>h.classList.toggle('tldrop',ids.indexOf(h.dataset.id)===to&&to!==from))});
 const mvEnd=()=>{if(!mv)return;const m=mv;mv=null;if(m.moved)HH='';if(m.moved&&m.to!=null){const ids=lanes().map(x=>x.id),from=ids.indexOf(m.id);ids.splice(from,1);ids.splice(m.to,0,m.id);T().order=ids;save()}else if(!m.moved)TRK=m.id;render()};
 addEventListener('pointerup',mvEnd);addEventListener('pointercancel',mvEnd);
 const moveBy=(id,d)=>{const ids=lanes().map(x=>x.id),i=ids.indexOf(id),j=i+d;if(i<0||j<0||j>=ids.length)return;ids.splice(i,1);ids.splice(j,0,id);T().order=ids;save();render()};
 heads.addEventListener('change',e=>{const id=e.target.dataset?.snd;if(!id)return;if(e.target.dataset.v!=null){const v=e.target.value;stopWaves();TRK=id;e.target.blur();api.setInst(id,v);setTimeout(render,80);return}const o=isSong()?partSel(e.target.dataset.k,e.target.dataset.i):srcSel(id);if(!o)return;o.value=e.target.value;o.dispatchEvent(new Event('input',{bubbles:true}));o.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(()=>{stopWaves();render();makeWaves()},300)});
 heads.addEventListener('click',e=>{const D=e.target.dataset;if(D.tall){TALL[D.tall]=!TALL[D.tall];if(!TALL[D.tall])delete TALL[D.tall];localStorage.setItem('pulse16tlh',JSON.stringify(TALL));render();return}if(D.up){moveBy(D.up,-1);return}if(D.dn){moveBy(D.dn,1);return}
  if(D.rm){const t=T(),n=lanes().find(x=>x.id===D.rm)?.n||'The track';step();t.show=(t.show||[]).filter(x=>x!==D.rm);sel=null;LV=null;panel(null);if(isSong())SW={...SW,[D.rm]:false};api.setOn(D.rm,false);save();LT=0;setTimeout(()=>{render();hist();hint(`${n} was removed. ↶ Undo (Ctrl+Z) brings it back as it was.`)},60);return}
  const f=e.target.dataset.fill,c=e.target.dataset.clear;if(f){T().lanes[f]=[{s:0,l:LEN()}];if(T().lines)delete T().lines[f];if(!T().on)T().on=true;save();render()}else if(c){T().lanes[c]=[];if(!T().on)T().on=true;sel=null;save();render()}});
 $('tlCut').addEventListener('click',()=>{CUT=!CUT;if(CUT&&MARK)$('tlMark').click();$('tlCut').setAttribute('aria-pressed',CUT);$('tlCut').classList.toggle('on',CUT);box.classList.toggle('cut',CUT)});
 const ROLES=[['bass','Bass'],['gtr','Guitar'],['ep','Keys'],['harp','Lead'],['vox','Voices']];
 $('tlAdd').addEventListener('click',e=>{e.stopPropagation();const m=$('tlAddM');if(!m.hidden){m.hidden=true;return}const have=new Set(lanes().map(x=>x.id)),off=allLanes().filter(x=>!have.has(x.id));
  m.innerHTML=(off.length?'<small>Switch on</small>'+off.map(x=>`<button type="button" data-add="${x.id}">${esc(x.n)}</button>`).join(''):'')+(isSong()?'<small>New instrument</small><button type="button" data-part="1">Add a part with new notes…</button>':'<small>New instrument</small>'+ROLES.map(([r,l])=>`<button type="button" data-new="${r}">New ${l}</button>`).join(''));m.hidden=false});
 $('tlAddM').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;step();if(b.dataset.part){$('tlAddM').hidden=true;api.addPart();return}const t=T();let id=b.dataset.add;if(b.dataset.new){id=api.xAdd?.(b.dataset.new);if(!id){b.textContent='No free channel (6 extra max)';return}}
  if(id){t.show=[...new Set([...(t.show||[]),id])];if(t.order&&!t.order.includes(id)){const i=isSong()?-1:t.order.findIndex(x=>x==='bass'||x==='drums');t.order.splice(i<0?t.order.length:i,0,id)} /* new tracks go above bass and drums */if(isSong())SW={...SW,[id]:true};api.setOn(id,true);if(!isSong())t.lanes[id]=t.lanes[id]||[{s:0,l:LEN()}];save()}$('tlAddM').hidden=true;setTimeout(render,80)});
 document.addEventListener('click',e=>{if(!e.target.closest?.('.tladdw'))$('tlAddM').hidden=true});
 $('tlWave').addEventListener('click',()=>{stopWaves();makeWaves(true)});
 $('tlOn').addEventListener('click',()=>{T().on=!T().on;save();render()});
 $('tlPlay').addEventListener('click',()=>{if(api.playing())api.stop();else{const c=api.cursor()||0;api.startAt(c>=LEN()-.01?0:c)}setTimeout(render,50)});
 $('tlHome').addEventListener('click',()=>{goTo(0);scroll.scrollLeft=0});
 const setLen=v=>{if(isSong())T().on=true;T().bars=Math.max(1,Math.min(isSong()?999:256,v));save();render()};
 $('tlLess').addEventListener('click',()=>setLen(LEN()-(LEN()>8?4:1)));$('tlMore').addEventListener('click',()=>setLen(LEN()+4));
 const zoom=(f,cx,cy)=>{const r=scroll.getBoundingClientRect(),mx=cx==null?r.width/2:cx-r.left,at=(scroll.scrollLeft+mx)/PX,my=cy==null?r.height/2:cy-r.top,ay=(scroll.scrollTop+my-34)/RH;PX=Math.max(3,Math.min(640,PX*f));localStorage.setItem('pulse16tlzoom',PX);ZG=true;try{render()}finally{ZG=false}scroll.scrollLeft=Math.max(0,at*PX-mx);scroll.scrollTop=Math.max(0,ay*RH+34-my);heads.scrollTop=scroll.scrollTop;waves()}; /* zooms around the pointer (or the middle) */
 scroll.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();zoom(e.deltaY<0?1.2:1/1.2,e.clientX,e.clientY)},{passive:false});
 $('tlZo').addEventListener('click',()=>zoom(1/1.5));$('tlZi').addEventListener('click',()=>zoom(1.5));
 $('tlAll').addEventListener('click',()=>{RG=null;LV=null;T().lanes={};delete T().lines;if(isSong())T().bars=0;sel=null;save();render()});
 $('tlFull').addEventListener('click',()=>{box.classList.toggle('full');FIT=true;setTimeout(render,0);localStorage.setItem('pulse16tlfull',box.classList.contains('full')?1:'')});
 if(localStorage.getItem('pulse16tlfull'))box.classList.add('full');
 /* sound of one block: click a block to open it. Volume, pan, tone, echo and fades, heard at once while playing */
 const fxTxt=r=>{const a=[];if(r.v)a.push((r.v>0?'+':'')+r.v+' dB');if(r.tone)a.push(r.tone<0?'darker':'brighter');if(r.pan)a.push(r.pan<0?'left':'right');if(r.echo)a.push('echo');if(r.fi)a.push('fade in');if(r.fo)a.push('fade out');return a.length?' · '+a.join(' · '):''};
 const pnl=document.createElement('div');pnl.className='tlpnl';pnl.hidden=true;box.append(pnl);let PK=null,svT=0;
 const SL=[['v','Volume',-24,6,1,v=>(v>0?'+':'')+v+' dB'],['pan','Pan',-100,100,5,v=>v==0?'centre':v<0?`${-v} left`:`${v} right`],['tone','Tone',-100,100,5,v=>v==0?'as the channel':v<0?`darker ${-v}`:`brighter ${v}`],['echo','Echo',0,100,5,v=>v==0?'off':v+' %']];
 function panel(id,k){if(RG&&id!=null){RG=null;rgDraw()}if(id==null){pnl.hidden=true;PK=null;return}const r=blocks(id)[k];if(!r){pnl.hidden=true;PK=null;return}PK={id,k,P0:lineOf(id),r:{...r}};const x=lanes().find(q=>q.id===id),fl=flatLevel(PK.P0,r.s,Math.min(LEN(),r.s+r.l)),val=key=>key==='v'?fl===null?0:Math.max(-24,Math.min(6,Math.round(toDb(fl)))):+r[key]||0;
  pnl.innerHTML=`<div class="tlph2"><b>${esc(x?.n||id)}</b><span>bars ${span(r)}</span><button class="btn sm" data-pc="1" type="button" aria-label="Close">✕</button></div>`+
   SL.filter(q=>!isSong()||q[0]==='v').map(([key,lab,mn,mx,st,f])=>`<label class="tlsl"><span>${lab}</span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${val(key)}" data-p="${key}"><em data-o="${key}">${f(val(key))}</em></label>`).join('')+
   `<div class="tlsl tlfr"><span class="tlfat">Fade from cursor</span><button class="btn sm" data-pfi="1" type="button" title="Silent up to the cursor, then it rises">◢ Fade in</button><button class="btn sm" data-pfo="1" type="button" title="It sinks from the cursor and is then silent">◣ Fade out</button><select data-pfl="1" aria-label="Length of the fade" title="How long the fade is">${$('tlFl').innerHTML}</select></div>`+
   `<div class="tlpb"><button class="btn sm" data-pcopy="1"${isFile(id)?' hidden':''} type="button" title="Copy this piece (Ctrl+C), then Paste at the cursor">Copy</button><button class="btn sm" data-pr="1" type="button">Reset sound</button><button class="btn sm" data-pd="1" type="button">Remove block</button></div>`;
  pnl.querySelector('[data-pfl]').value=$('tlFl').value;fadeWords();pnl.hidden=false;place(grid.querySelector(`.tlrow[data-id="${id}"] .tlblk[data-k="${k}"]`))}
 function place(el){const B=box.getBoundingClientRect();
  if(el){const R=el.getBoundingClientRect(),w=pnl.offsetWidth,h=pnl.offsetHeight;let L=Math.min(Math.max(8,R.left-B.left),B.width-w-8),Tp=R.bottom-B.top+6;if(Tp+h>B.height-8)Tp=R.top-B.top-h-6;if(Tp<8){Tp=Math.max(8,Math.min(B.height-h-8,R.top-B.top-h/2));L=R.left-B.left>w+16?R.left-B.left-w-8:Math.min(B.width-w-8,R.right-B.left+8)} /* never on top of the block itself when there is room beside it */pnl.style.left=L+'px';pnl.style.top=Tp+'px'}}
 const lane=id=>{const t=T();if(!t.lanes[id])t.lanes[id]=[{s:0,l:LEN()}];if(!t.on)t.on=true;return t.lanes[id]};
 pnl.addEventListener('input',e=>{if(e.target.dataset.rv){const v=+e.target.value;e.target.parentNode.querySelector('em').textContent=dbT(v);clearTimeout(svT);svT=setTimeout(()=>rgSet(v),60);return}if(e.target.dataset.pfl){const v=e.target.value;e.target.blur();fadeLen(v);return}const key=e.target.dataset.p;if(!key||!PK)return;
  if(key==='v'){const {P0,r,id}=PK,v=+e.target.value,n=LEN(),z=Math.min(n,r.s+r.l),pk=PK;pnl.querySelector('[data-o="v"]').textContent=SL[0][5](v);putLine(id,flatLevel(P0,r.s,z)!==null?setLevel(P0,r.s,z,fromDb(v),n):scaleLevel(P0,r.s,z,10**(v/20),n),true);clearTimeout(svT);svT=setTimeout(()=>{save();render();PK=pk},250);return} /* a block's volume is the line over that block */
  const L=lane(PK.id),r=L[PK.k];if(!r)return;const v=+e.target.value;if(v)r[key]=v;else delete r[key];
  const f=SL.find(q=>q[0]===key);if(f)pnl.querySelector(`[data-o="${key}"]`).textContent=f[5](v);clearTimeout(svT);svT=setTimeout(()=>{save();const pk=PK;render();PK=pk},250)});
 pnl.addEventListener('click',e=>{if(RG){const D=e.target.dataset;if(D.pc)rgClear();else if(D.rc){rgCopy();rgClear()}else if(D.r0){rgSet(undefined);rgPanel()}else if(D.rs){rgSet(null);rgClear()}return}if(!PK)return;const {id,k}=PK;if(e.target.dataset.pfi||e.target.dataset.pfo){TRK=id;fade(!!e.target.dataset.pfo);return}if(e.target.dataset.pcopy){copy(id,k);panel(null);return}if(e.target.dataset.pc)panel(null);else if(e.target.dataset.pr){const r=lane(id)[k];['pan','tone','echo'].forEach(q=>delete r[q]);step();putLine(id,setLevel(lineOf(id),r.s,Math.min(LEN(),r.s+r.l),1,LEN()));panel(id,k)}else if(e.target.dataset.pd){panel(null);del(id,k)}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){if(RG)rgClear();else if(PK)panel(null);if(LV){LV=null;lvDraw()}}});
 /* ---- the Song list: which song the window shows ---- */
 let SEEN=null,VIEW='',sT=0; /* SEEN: the song it was last opened with. VIEW: 'band' when your own beat was picked while a song is loaded */
 const TLS=()=>window.__songTl;
 function pickSong(){const s=TLS()?.song()||null;if(s!==SEEN){SEEN=s;VIEW='';HI=[];FW=[];SW={};clearTimeout(wpT);WP=null;PD=null;sel=null;RG=null;LV=null;LD=null;TRK=null;panel(null);FIT=true;CLIP=null;$('tlPaste').disabled=true;$('tlPaste').textContent='Paste';if(open&&s&&band.playing())band.stop()}
  const a=s&&VIEW!=='band'?TLS():band;if(a!==api){stopWaves();api=a;box.classList.toggle('song',isSong());sel=null;RG=null;LV=null;LD=null;TRK=null;panel(null);FIT=true;wstat('')}
  if(isSong()&&!HI.length)LAST=snap();hist();$('tlWave').hidden=isSong()}
 const songSoon=()=>{if(open&&!sT)sT=setTimeout(()=>{sT=0;if(drag||mv){songSoon();return}pickSong();songList();render();makeWaves()},60)};
 const opt=(v,t)=>`<option value="${esc(v)}">${esc(t)}</option>`;
 function songList(){const e=$('tlSong'),s=TLS()?.song(),L=window.__setlist?.list().songs||[],lib=$('songLib'),rec=[...($('songFromRec')?.options||[])].filter(o=>o.value);
  e.innerHTML=opt('band','My own beat and band')+(s?opt('now','♪ '+(TLS().name()||'The loaded song')):'')+
   `<optgroup label="Open">${opt('saved','A song I saved…')}${opt('file','MIDI, sheet music or sound file…')}</optgroup>`+
   (rec.length?`<optgroup label="Separated in Record audio">${rec.map(o=>opt('sep:'+o.value,o.textContent)).join('')}</optgroup>`:'')+
   (L.length?`<optgroup label="My song list">${L.map((n,i)=>opt('set:'+i,`${i+1}. ${n}`)).join('')}</optgroup>`:'')+
   [...(lib?.querySelectorAll('optgroup')||[])].map(g=>`<optgroup label="${esc(g.label)}">${[...g.children].map(o=>opt('lib:'+o.value,o.textContent)).join('')}</optgroup>`).join('');
  e.value=isSong()?'now':'band'}
 function view(v){VIEW=v==='band'?'band':'';if(v==='band'&&TLS()?.playing())TLS().stop();if(v!=='band'&&band.playing())band.stop();pickSong();songList();render();makeWaves()}
 $('tlSong').addEventListener('change',e=>{const v=e.target.value,x=v.slice(4);e.target.blur();if(v==='band'||v==='now'){view(v);return}songList(); /* shows the song that is on until the new one is in */
  if(v==='saved'){window.__saveAs?.songs();return}
  const go=()=>{VIEW='';const set=(id,val)=>{const o=$(id);o.value=val;o.dispatchEvent(new Event('change',{bubbles:true}))};
   if(v==='file')$('songPick').click();else if(v.startsWith('sep:'))set('songFromRec',x);else if(v.startsWith('set:'))window.__setlist.go(+x);else set('songLib',x)};
  if(isSong()&&T().on&&HI.length&&window.__saveAs?.changed?.())window.__saveAs.ask('Open another song',go);else go()}); /* blocks you have made and not saved: ask first */
 const say=t=>{if(open&&t&&(isSong()||/%|…/.test(t))){wstat(t);clearTimeout(say.t);say.t=setTimeout(()=>{if(WST===t)wstat('')},8000)}else if(open&&!t&&WST&&isSong())wstat('')}; /* what the Song tab says while a file is read */

 const show=o=>{if(!o)panel(null);else TACT=true;open=o;PD=null;clearTimeout(wpT);WP=null;box.hidden=!o;if(o){FIT=true;pickSong();songList()}btn.setAttribute('aria-pressed',o);btn.classList.toggle('on',o);if(o){render();loop.was=undefined;if(!raf)raf=requestAnimationFrame(loop)}};
 btn.addEventListener('click',()=>show(!open));$('tlX').addEventListener('click',()=>show(false));
 window.__timeline={open:()=>show(true),close:()=>show(false),toggle:()=>show(!open),render,song:songSoon,say,waves:()=>{if(isSong())waves()},status:t=>{if(open&&isSong()&&(t||/sound waves/.test(WST)))wstat(t)},view:v=>{if(v)view(v);return isSong()?'song':'band'},
  /* while the window is open, Play and Space play what it shows */
  shows:()=>TLS()?.song()&&VIEW!=='band'?'song':'band', /* also while the window is closed: what Play plays when the picker says Timeline */
  owner:()=>!open||!window.__songTl?.song()?null:isSong()?{k:'song',name:api.name()||'the song',play:()=>api.startAt(api.cursor()>=LEN()-.01?0:api.cursor())}:'band'};
 return {render:()=>render()}}
