/* All instruments (Dary, Dec 25: "jag vill kunna lyssna på alla instrument i en lista", "sortera listan utifrån instrumentkategori med en huvudrubrik
   och drop down från huvudrubriken, dropdown kan fällas ut till höger om listan"). A floating window from Tools > All instruments:
   the headings on the left, the instruments of the open heading to the right of them. A click plays a short phrase that suits the instrument.
   Listening only: nothing in the song, the band, the mixer or the keyboard is changed (main.js HEAR plays on a channel of its own). */
import {mkWin} from './polish.js';
import {instCat,FIRST} from './instcat.js';
import {search} from './soundsearch.js';
import {keyOf,nameOf,renamed,setName,mySound,repaint,addGone,dropGone} from './names.js';
import {plan,wipe,unwipe,purge,gone} from './removed.js';

/* which heading belongs under which small title, in this order */
const GROUPS=[
 ['Recorded',['Guitars','Basses','Pianos','Organs','Mellotron','Strings','Big band','Brass','Woodwinds and reeds','Pipes','Mallets and bells','Percussion','Choir and voices','Other']],
 ['Drums',['Drum kits','Drum machines','Synth drums (Volca Drum-style)']],
 ['Synths',['Synth bass','Synth leads','Synth pads and strings','Synth brass','Synth keys and plucks','My synth sounds','Synths']],
 ['Your own',['Your own','My loops']]];

/* ---------- what an instrument plays: [seconds, notes, length, strength] ---------- */
const run=(ns,d,L=d,v=.75,t0=0)=>ns.map((n,i)=>[t0+i*d,[n],L,v]);
const up=(P,k)=>P.map(([t,n,d,v])=>[t,n.map(m=>m+k),d,v]);
const BASS=[...run([28,28,31,33,35,33,31],.27,.25),[1.89,[28],1.1,.85]];
const GTR=[...run([43,50,55,59,62,67],.2,1),[1.3,[43,47,50,55,59,67],.75,.7],[2.1,[48,52,55,60,64],1.5,.8]];
const PLK=[...run([60,64,67,72,67,64],.2,.8),[1.3,[60,64,67,72],.75,.7],[2.1,[65,69,72,77],1.5,.8]];
const KEYS=[...run([60,64,67,72],.2,.9,.7),[.85,[48,60,64,67],1.1,.7],[2,[53,60,65,69],1.6,.75]];
const HOLD=[[0,[48,60,64,67],1.5,.65],[1.55,[53,60,65,69],1.9,.7]];
const TUNE=[...run([67,69,71],.28,.28),[.84,[74],.6,.8],[1.47,[71],.3,.7],[1.77,[69],.3,.7],[2.07,[67],1.3,.75]];
const MALL=[...run([60,64,67,72,76,79],.2,.9),[1.3,[72,76,79],1.6,.75]];
const TIMP=[[0,[43],.5,.8],[.5,[43],.4,.6],[.75,[43],.4,.7],[1,[48],1,.9],[1.9,[43],1.4,.8]];
const HORNS=[[0,[60,64,67,72],.2,.8],[.45,[60,64,67,72],.2,.7],[.9,[65,69,72,77],.8,.85],[2,[60,64,67,72],1.3,.8]];
const LOW=/tenor|trombone|french horn|viola|cello|steel guitar|clarinet|mellotron (alto|brass)/i,HIGH=/ocarina|recorder|bagpipe|flute/i;
export function phrase(role,cat,name){
 if(/bass$|^basses$/i.test(cat)||role==='bass')return BASS;
 if(cat==='Percussion')return TIMP;
 if(cat==='Big band')return HORNS;
 if(cat==='Mallets and bells')return MALL;
 if(role==='harp')return LOW.test(name)?up(TUNE,-12):HIGH.test(name)?up(TUNE,5):TUNE; /* one note at a time, like the player */
 if(role==='gtr')return /mandolin|banjo|ukulele|zither|bouzouki/i.test(name)?PLK:GTR;
 if(/lead/i.test(cat))return TUNE;
 if(role==='vox'||/organ|string|choir|pad|brass|mellotron/i.test(cat)&&!/pizz|spicc|harp$/i.test(name))return HOLD;
 return KEYS}
/* two bars of rock at 104 with a fill; a kit without a drum simply skips it */
const S16=60/104/4;
export function beat(tattoo){
 const o=[],hit=(s,id,v)=>o.push([s*S16,id,v]);
 if(tattoo){const P='X..xX.xxX..xXxxx';for(let b=0;b<2;b++)[...P].forEach((c,i)=>{if(c!=='.')hit(b*16+i,'snare',c==='X'?.85:.45)});[0,8,16,24].forEach(s=>hit(s,'kick',.8));[4,12].forEach(s=>hit(s,'lt',.7));[20,28].forEach(s=>hit(s,'ht',.7));hit(32,'kick',.9);hit(32,'snare',.9);return o}
 for(let s=0;s<24;s+=2)hit(s,s===14?'oh':'ch',s%4?.5:.7);
 [0,6,8,16,22].forEach(s=>hit(s,'kick',.85));[4,12,20].forEach(s=>hit(s,'snare',.85));
 [24,25].forEach(s=>hit(s,'snare',.7));[26,27].forEach(s=>hit(s,'ht',.8));[28,30].forEach(s=>hit(s,'lt',.85));
 hit(32,'crash',.85);hit(32,'kick',.9);[34,36,38].forEach((s,i)=>hit(s,'ride',.6+i*.05));return o}

const GONE='Removed instruments'; /* the last heading: what you removed, with Undo */
export function initSoundList(api){
 const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const btn=document.createElement('button');btn.className='btn drtop';btn.type='button';btn.id='sndListBtn';btn.textContent='All instruments';btn.setAttribute('aria-pressed','false');btn.title='Listen to every instrument in the app, sorted by kind';
 {const a=$('tunerBtn')||$('setlistBtn')||$('openSongBtn');if(a)a.after(btn);else document.querySelector('.top')?.append(btn)}
 const st=document.createElement('style');st.textContent=`#sndWin{min-width:min(420px,calc(96*var(--vw)));min-height:300px}#sndWin .fxw-tabs{min-width:0}#sndWin .fxw-b{display:flex;flex-direction:column;min-height:0}
.sll{display:grid;grid-template-columns:minmax(150px,230px) minmax(0,1fr);gap:12px;flex:1;min-height:0;height:min(calc(62*var(--vh)),600px);font-size:14px}
.sll>div{overflow-y:auto;overscroll-behavior:contain;min-height:0;scrollbar-width:thin;outline:none}.sll h4{margin:10px 0 4px 10px;font-size:12px;font-weight:600;color:#aeb5bd}.sll h4:first-child{margin-top:0}
.sll button{display:flex;align-items:center;gap:9px;width:100%;box-sizing:border-box;min-height:0;margin:0;padding:7px 10px;border:0;border-radius:6px;background:transparent;box-shadow:none;color:#e8eaed;font:inherit;text-align:left;text-transform:none;letter-spacing:normal;cursor:pointer}
.sll button span{flex:1;min-width:0;overflow-wrap:anywhere}.sll button small{color:#aeb5bd;font-size:12px}.sll button:hover{background:#343941}.sll button:focus-visible,.sll>div:focus-visible{outline:2px solid #7aa2ff;outline-offset:-2px}
.sll [aria-expanded=true]{background:#39404c;font-weight:600}.sll .sli{border-left:1px solid #3d424a;padding-left:12px}.sll .sli i{flex:none;width:14px;text-align:center;font-style:normal;color:#aeb5bd}
.sll .slr{display:flex;align-items:center;gap:2px}.sll .slr button.sle{flex:none;width:34px;justify-content:center;padding-left:0;padding-right:0;color:#aeb5bd}.sll .slr button.sle:hover{color:#fff}.sll .slg{padding:4px 4px 4px 10px;color:#cfd4da}.sll .slg span{flex:1;min-width:0;overflow-wrap:anywhere}.sll .slr button.slu{flex:none;width:auto;padding:5px 12px;background:#343941}.slb button[hidden]{display:none}
#sndWin .slk{position:absolute;inset:0;z-index:5;display:grid;place-items:center;padding:14px;background:rgba(0,0,0,.6);border-radius:inherit}
#sndWin .slk>div{width:min(500px,100%);max-height:100%;overflow:auto;box-sizing:border-box;padding:18px 20px;background:#23262c;border:1px solid #4a515b;border-radius:12px;font-size:14px;line-height:1.5;color:#e8eaed}.slk h3{margin:0 0 8px;font-size:17px;overflow-wrap:anywhere}.slk p{margin:0 0 8px}.slk ul{margin:0 0 8px;padding-left:18px}.slk li{margin:3px 0;overflow-wrap:anywhere}.slk .acts{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:14px}.slk .btn.del{background:#b3372f!important;border-color:#e0675d!important;color:#fff!important}.slk .btn.del:disabled{opacity:.5}.slk .bad{color:#ffb3ad}.sll .sln{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:4px 0 6px}.sll .sln input{flex:1 1 150px;min-width:0;box-sizing:border-box;padding:6px 8px;font:inherit;color:#fff;background:#15171b;border:1px solid #7aa2ff;border-radius:6px}.sll .sln button{width:auto;padding:6px 10px;background:#343941}
.sll button.now{background:#3a63c4;color:#fff}.sll .now i{color:#fff}.slb{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px}.slb p{flex:1;min-width:180px;margin:0;font-size:13px;color:#cfd4da}
.slq{display:flex;align-items:center;gap:6px;margin-bottom:10px}.slq input{flex:1;min-width:0;box-sizing:border-box;padding:8px 10px;font:inherit;font-size:14px;color:#fff;background:#15171b;border:1px solid #4a515b;border-radius:6px}.slq input::placeholder{color:#aeb5bd}.slq input:focus-visible{outline:2px solid #7aa2ff;outline-offset:-1px}.slq input{color-scheme:dark}.sll .sl0{margin:10px;color:#cfd4da}
@media (pointer:coarse){.sll .slr button.sle{width:44px}.sll button{padding-top:11px;padding-bottom:11px}}`;document.head.append(st);
 let LAST=[],HELD={held:0,lost:[]}; /* what the last ✕ took, for the Undo button; what this computer has set aside */
 let X=null,T=[],open='',q='',now=null,auto=false,tok=0,timers=[];

 /* the headings with their instruments, read anew every time the window opens: your own sounds come and go */
 function tree(){
  const L=api.list(),G=new Map(),add=(c,x)=>{if(!G.has(c))G.set(c,[]);G.get(c).push({...x,cat:c})};
  for(const [role,n] of L.rec)add(instCat(n,role),{k:'rec',role,n});
  for(const n of L.kits)add(instCat(n,'kit')==='Drum machines'?'Drum machines':'Drum kits',{k:'kit',n});
  for(const n of L.volca)add('Synth drums (Volca Drum-style)',{k:'volca',n});
  for(const [v,n] of L.syn)add(window.__synCat?.(v)||'Synths',{k:'syn',v,n});
  for(const m of L.mine)add(m.loop?'My loops':'Your own',{k:'mine',n:m.n,one:m.one});
  /* the same name in two parts (a Vibraphone among the keys and among the leads): say which is which */
  for(const l of G.values()){const c={};l.forEach(x=>{x.nm=x.k==='mine'?x.n:nameOf(keyOf(x),x.n);c[x.nm]=(c[x.nm]||0)+1});l.forEach(x=>{x.t=c[x.nm]>1&&x.role?`${x.nm} (${x.role==='harp'?'lead':x.role==='ep'?'keys':x.role==='gtr'?'rhythm':x.role==='vox'?'voices':x.role})`:x.nm});l.sort((a,b)=>(b.n===FIRST.Pianos)-(a.n===FIRST.Pianos)||a.t.localeCompare(b.t,'en',{numeric:true,sensitivity:'base'}))}
  const known=GROUPS.flatMap(g=>g[1]),rest=[...G.keys()].filter(c=>!known.includes(c));
  const R=[...api.removed().filter(x=>!(x.file&&HELD.lost.includes(x.n))),...(window.__synStudio?.gone?.()||[]).map(s=>({key:'my|'+s.id,k:'my',id:s.id,n:s.name}))].map(x=>({...x,gone:1,cat:GONE,nm:nameOf(x.key,x.n),t:nameOf(x.key,x.n)+(x.k==='rec'?` (${ROLE[x.role]})`:'')})).sort((a,b)=>a.t.localeCompare(b.t,'en',{numeric:true}));
  return [...GROUPS.map(([t,cs],i)=>[t,[...cs,...(i?[]:rest)].filter(c=>G.has(c)).map(c=>[c,G.get(c)])]),['Removed',R.length?[[GONE,R]]:[]]].filter(g=>g[1].length)}
 const ROLE={harp:'lead',ep:'keys',gtr:'rhythm',vox:'voices',bass:'bass'};
 /* what the right side shows: the open heading, or everything the search finds */
 let HIT={};const hits=()=>{if(HIT.T!==T||HIT.q!==q)HIT={T,q,L:search(T.flatMap(g=>g[1]).flatMap(c=>c[1]),q).sort((a,b)=>!!a.gone-!!b.gone)};return HIT.L};
 const items=()=>q.trim()?hits():T.flatMap(g=>g[1]).find(c=>c[0]===open)?.[1]||[];
 const say=t=>{const e=$('slSay');if(e&&e.textContent!==t)e.textContent=t};

 function build(){
  X=mkWin({id:'sndWin',title:'All instruments',ls:'pulse16sndwin',w0:680,dx:60,dy:110,parts:false,hint:'Listening only: your song and your band keep their own sounds. ✎ (or F2) gives an instrument your own name. ✕ removes it, Undo brings it back.'});
  X.body.innerHTML='<div class="slq"><input type="search" id="slFind" maxlength="60" autocomplete="off" spellcheck="false" placeholder="Search all instruments, for example steel or Les Paul" aria-label="Search all instruments" aria-controls="slItems"></div><div class="sll"><div id="slCats" role="group" aria-label="Kinds of instruments"></div><div id="slItems" class="sli" role="group" tabindex="-1" aria-label="Instruments"></div></div><div class="slb"><button type="button" class="btn" id="slAll"></button><button type="button" class="btn" id="slStop">Stop</button><button type="button" class="btn" id="slUndo" hidden>Undo</button><button type="button" class="btn" id="slPurge" hidden>Delete their files…</button><p id="slSay" role="status"></p></div>';
  const F=$('slFind');F.addEventListener('input',()=>{q=F.value;auto=false;draw();$('slItems').scrollTop=0;if(q.trim()){const n=items().length;say(n?`${n} found`:'')}else say('')});
  F.addEventListener('keydown',e=>{if(/^(ArrowDown|ArrowUp|F2|Tab)$/.test(e.key))return;if(e.key==='Escape'&&!q)return;e.stopPropagation(); /* letters and Space belong to the field; the arrows go on to the list */
   if(e.key==='Escape'){e.preventDefault();noFind();draw()}else if(e.key==='Enter'){e.preventDefault();const x=q.trim()&&items()[0];if(x){auto=false;play(x)}}});
  $('slCats').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;noFind();open=b.dataset.c;auto=false;draw();$('slItems').scrollTop=0;$('slItems').focus({preventScroll:true})});
  $('slItems').addEventListener('click',e=>{const r=e.target.closest('[data-r]');if(r){edit(+r.dataset.r);return}const u=e.target.closest('[data-u]');if(u){const x=items()[+u.dataset.u];if(x)undo([x]);return}const z=e.target.closest('[data-x]');if(z){const x=items()[+z.dataset.x];if(x)remove(x);return}const b=e.target.closest('[data-i]');if(!b)return;auto=false;const x=items()[+b.dataset.i];$('slItems').focus({preventScroll:true});play(x)});
  $('slAll').addEventListener('click',()=>{const L=items();if(!L.length)return;auto=true;$('slItems').focus({preventScroll:true});play(L[0])});
  $('slUndo').addEventListener('click',()=>undo(LAST.length?LAST:items()));$('slPurge').addEventListener('click',wipeHeld);
  $('slStop').addEventListener('click',()=>{stop();$('slItems').focus({preventScroll:true})});
  X.W.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&/^z$/i.test(e.key)&&LAST.length&&!X.W.hidden){e.preventDefault();e.stopPropagation();undo(LAST);return}if(e.key==='Delete'&&e.target.closest('#slItems')){const r=e.target.closest('.slr')?.querySelector('[data-i]'),x=r?items()[+r.dataset.i]:items().find(same);if(x&&!x.gone){e.preventDefault();e.stopPropagation();remove(x)}return}if(e.key==='F2'){const r=e.target.closest('.slr')?.querySelector('[data-r]'),i=r?+r.dataset.r:items().findIndex(same);if(i>=0){e.preventDefault();e.stopPropagation();edit(i)}return}const d={ArrowDown:1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();e.stopPropagation(); /* up and down: the next instrument, or the next heading when one of those has the focus */
   if(e.target.closest('#slCats')){const L=[...$('slCats').querySelectorAll('[data-c]')],i=L.findIndex(b=>b.dataset.c===open);const b=L[Math.max(0,Math.min(L.length-1,i+d))];noFind();open=b.dataset.c;auto=false;draw();[...$('slCats').querySelectorAll('[data-c]')].find(q=>q.dataset.c===open)?.focus();return}
   const L=items(),i=L.findIndex(same);auto=false;const x=L[i<0?(d>0?0:L.length-1):Math.max(0,Math.min(L.length-1,i+d))];if(x&&!same(x))play(x)})}
 const noFind=()=>{q='';$('slFind').value=''};
 const same=x=>!!now&&x.k===now.x.k&&x.n===now.x.n&&x.role===now.x.role&&x.v===now.x.v;
 function draw(){
  $('slCats').innerHTML=T.map(([t,cs])=>`<h4>${esc(t)}</h4>`+cs.map(([c,l])=>`<button type="button" data-c="${esc(c)}" aria-expanded="${c===open&&!q.trim()}" aria-controls="slItems"><span>${esc(c)}</span><small>${l.length}</small><small aria-hidden="true">›</small></button>`).join('')).join('');
  const L=items(),Q=!!q.trim();$('slItems').innerHTML=Q&&!L.length?`<p class="sl0">No instrument matches "${esc(q.trim())}". Try a shorter word, or pick a heading on the left.</p>`:L.map((x,i)=>x.gone?(Q&&(!i||x.cat!==L[i-1].cat)?`<h4>${esc(x.cat)}</h4>`:'')+`<div class="slr slg"><span>${esc(x.t)}</span><button type="button" class="btn slu" data-u="${i}" aria-label="Undo: bring back ${esc(x.t)}">Undo</button></div>`:(Q&&(!i||x.cat!==L[i-1].cat)?`<h4>${esc(x.cat)}</h4>`:'')+`<div class="slr"><button type="button" data-i="${i}" tabindex="-1"${x.nm!==x.n?` title="Original name: ${esc(x.n)}"`:''}><i aria-hidden="true"></i><span>${esc(x.t)}</span></button><button type="button" class="sle" data-r="${i}" title="Rename ${esc(x.t)}" aria-label="Rename ${esc(x.t)}">✎</button><button type="button" class="sle" data-x="${i}" title="Remove ${esc(x.t)}" aria-label="Remove ${esc(x.t)}">✕</button></div>`).join('');$('slAll').textContent=Q?'Play all found':'Play all under '+open;$('slAll').disabled=!L.length||!!L[0].gone;{const g=open===GONE&&!Q;$('slAll').hidden=g;$('slUndo').hidden=!LAST.length&&!g;$('slUndo').textContent=LAST.length?'Undo':'Bring back all';$('slUndo').title=LAST.length?`Bring back ${LAST.map(x=>x.t).join(', ')} (Ctrl+Z)`:'';$('slPurge').hidden=!g||!(HELD.held||L.some(x=>x.k==='mine'||x.k==='my'))}mark()}
 function mark(){const L=items();$('slItems').querySelectorAll('[data-i]').forEach(b=>{const on=same(L[+b.dataset.i]);b.classList.toggle('now',on);b.setAttribute('aria-pressed',on);b.firstChild.textContent=on&&now.on?'♪':'▶';if(on)b.scrollIntoView({block:'nearest'})})}

 /* ---------- remove an instrument (Dary, Dec 27) and bring it back (Dary, Dec 28: "lägg till en ångra") ---------- */
 const mb=n=>n>=1e9?(n/1e9).toFixed(1)+' GB':n>=1e6?Math.round(n/1e6)+' MB':n>0?Math.max(1,Math.round(n/1e3))+' kB':'0 MB';
 const few=(L,n=6)=>L.slice(0,n).join(', ')+(L.length>n?` and ${L.length-n} more`:'');
 const keyName=k=>nameOf(k,k.split('|').pop());
 function remove(x){if(X.W.querySelector('.slk'))return;auto=false;if(now&&same(x))stop();
  const own=x.k==='mine',my=x.k==='syn'&&mySound(x.v),synth=x.k==='syn'||x.k==='volca',keys=own||my?[]:api.keys(x),alt=own?null:api.alt(x),u=api.uses(x),twins=own||my?[]:api.twins(x),bg=document.createElement('div');
  bg.className='slk';bg.setAttribute('role','alertdialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Remove '+x.t);
  const last=!own&&!synth&&!alt;
  bg.innerHTML=`<div><h3>Remove "${esc(x.t)}"?</h3><p>${last?'It is the last one of its kind. The app needs at least one, so it stays.':twins.length?`Only this ${ROLE[x.role]} entry is removed. The same instrument stays as ${twins.map(r=>ROLE[r]).join(' and ')}.`:'It disappears from every list in the app.'} ${last?'':'Undo brings it back.'}</p><ul><li data-l="disk">${synth||my?'It is made by a synth in the app, so it has no sound files.':own?'Its recording is set aside, not deleted.':'Checking its sound files…'}</li><li data-l="use"></li><li data-l="songs">Checking your saved songs…</li></ul><p class="bad" role="alert" hidden></p><div class="acts"><button type="button" class="btn" data-k="no">Cancel</button><button type="button" class="btn del" data-k="yes" disabled>Remove</button></div></div>`;
  X.W.append(bg);const Q=s=>bg.querySelector(s),li=(k,t)=>{const e=Q(`[data-l="${k}"]`);e.textContent=t;e.hidden=!t},yes=Q('[data-k=yes]');Q('[data-k=no]').focus({preventScroll:true});if(last){Q('ul').hidden=true;yes.hidden=true}
  const close=()=>{bg.remove();const i=Math.max(0,items().findIndex(y=>y.k===x.k&&y.n===x.n&&y.role===x.role&&y.v===x.v));($('slItems').querySelector(`[data-x="${i}"]`)||$('slItems')).focus({preventScroll:true})};let busy=false;
  bg.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'&&!busy){e.preventDefault();close()}else if(e.key==='Tab'){e.preventDefault();const L=[...bg.querySelectorAll('button:not([disabled]):not([hidden])')];L[(L.indexOf(document.activeElement)+(e.shiftKey?L.length-1:1))%L.length]?.focus()}});
  bg.addEventListener('click',e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k==='no'&&!busy)close();else if(k==='yes')go()});
  const then=alt?` "${nameOf((x.k==='kit'?'kit|':`rec|${x.role}|`)+alt,alt)}" plays there instead, and the app says so.`:synth&&!my?' The part\'s recorded instrument plays there instead.':'';
  const by=[...(u.genres.length?[`the genres ${few(u.genres)}`]:[]),...(u.presets.length?[`the sound presets ${few(u.presets,4)}`]:[])];li('use',by.length?`Used by ${by.join(', and ')}.`+then:'');
  if(!last)(async()=>{let ready=own||synth;if(!ready)try{const p=await plan(keys);li('disk',p?.bytes?`Its sound files (${mb(p.bytes)}) are taken out of the app, and kept so that Undo works.`+(p.shared?.length?` Some stay, because ${few(p.shared.map(keyName))} uses them too.`:''):twins.length?'Its sound files stay.':p?.shared?.length?`Its sound files stay for now, because ${few(p.shared.map(keyName))} uses them too.`:'It has no sound files of its own on this computer (it is streamed, or shared with other instruments).');ready=true}catch(e){li('disk','');Q('.bad').hidden=false;Q('.bad').textContent='The sound files could not be checked, so nothing can be removed now: '+(e.message||e)}
   const f=(st,doc)=>api.usesIn(st,doc,x),dir=await(window.__saveAs?.scan?.(f)??[]),L=[...new Set([...(dir||[]),...(window.__setlist?.scan?.(f)||[])])];
   li('songs',(u.now?'The song you have open uses it. ':'')+(L.length?`Saved songs that use it: ${few(L,8)}.`:dir&&!u.now?'No saved song uses it.':'')+(dir?'':' Your songs folder is not open to the app right now, so songs there are not checked (Open song… opens it).')+(L.length||u.now?(by.length?'':then):''));
   if(bg.isConnected)yes.disabled=!ready})();
  async function go(){if(busy||yes.disabled)return;busy=true;yes.disabled=true;Q('[data-k=no]').disabled=true;yes.textContent='Removing…';quiet();if(now&&same(x))now=null;let r=null,err='';
   try{if(own)await window.__p16mine.aside(x.n);else if(my)window.__synStudio.aside(my);else{if(!addGone(keys)&&!/^localhost|^127/.test(location.hostname))err=' It could not be saved: the browser storage is full.';
     try{r=await wipe(keys)}catch(e){err=' Some sound files could not be moved now. The app tries again the next time it starts.'}LAST=[{...x,key:keys[0]}]}if(own)LAST=[{k:'mine',n:x.n,t:x.t}];else if(my)LAST=[{k:'my',id:my,n:x.n,t:x.t}];await look()}catch(e){bg.remove();T=tree();draw();say(`"${x.t}" could not be removed: ${e.message||e}`);return}
   const i=items().findIndex(same0);bg.remove();T=tree();if(!q.trim()&&!T.some(g=>g[1].some(c=>c[0]===open)))open=T[0][1][0][0];const top=$('slItems').scrollTop;draw();$('slItems').scrollTop=top;
   if(r?.left)err=` ${r.left} sound files are in use and are moved the next time the app starts.`;
   draw();say(`"${x.t}" is removed. Undo brings it back.${err}`);const R=$('slItems').querySelectorAll('[data-x]');(R[Math.min(Math.max(i,0),R.length-1)]||$('slItems')).focus({preventScroll:true})}
  const same0=y=>y.k===x.k&&y.n===x.n&&y.role===x.role&&y.v===x.v}

 async function look(){try{const j=await gone();if(j)HELD={held:j.held||0,lost:j.lost||[]}}catch(e){}}
 let UB=false;
 async function undo(L){if(UB||!L.length)return;UB=true;L=[...L];say('Bringing back…');const bad=[],keys=L.filter(x=>x.k!=='mine'&&x.k!=='my').map(x=>x.key);
  try{if(keys.length){await unwipe(keys);dropGone(keys);api.unGone(keys)} /* the sound files first: a list never shows an instrument that can't play */
   for(const x of L)if(x.k==='mine'){const e=await api.mineBack(x.n);if(e)bad.push(e)}else if(x.k==='my'&&!window.__synStudio.back(x.id))bad.push(x.t+' is gone')}catch(e){bad.push(e.message||String(e))}
  UB=false;LAST=[];await look();T=tree();if(!q.trim()&&L.length===1){const c=T.flatMap(g=>g[1]).find(c=>c[1].some(y=>!y.gone&&y.k===(L[0].k==='my'?'syn':L[0].k)&&y.n===L[0].n&&(L[0].k!=='rec'||y.role===L[0].role)));if(c)open=c[0]}if(!T.some(g=>g[1].some(c=>c[0]===open)))open=T[0][1][0][0];
  draw();say(bad.length?'Could not bring everything back: '+bad.join('. '):L.length===1?`"${L[0].t}" is back.`:`${L.length} instruments are back.`);$('slItems').focus({preventScroll:true})}
 /* the files that were set aside: gone for good only when you say so here */
 function wipeHeld(){const own=items().filter(x=>x.k==='mine'||x.k==='my').length,bg=document.createElement('div');bg.className='slk';bg.setAttribute('role','alertdialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Delete the files of removed instruments');
  bg.innerHTML=`<div><h3>Delete the files for good?</h3><p>${HELD.held?`Frees ${mb(HELD.held)}. `:''}Downloaded instruments under Removed instruments can't be brought back with Undo after this.${own?` Neither can ${own===1?'your own sound':`your ${own} own sounds`} there: that recording exists nowhere else.`:''} Instruments that come with the app can still be brought back.</p><div class="acts"><button type="button" class="btn" data-k="no">Cancel</button><button type="button" class="btn del" data-k="yes">Delete for good</button></div></div>`;X.W.append(bg);bg.querySelector('[data-k=no]').focus({preventScroll:true});
  const shut=()=>{bg.remove();$('slItems').focus({preventScroll:true})};bg.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();shut()}else if(e.key==='Tab'){e.preventDefault();bg.querySelector(document.activeElement?.dataset.k==='no'?'[data-k=yes]':'[data-k=no]').focus()}});
  bg.addEventListener('click',async e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k==='no')shut();if(k!=='yes')return;bg.querySelectorAll('button').forEach(b=>b.disabled=true);let t='';try{const r=await purge();await api.minePurge();window.__synStudio.purge();t=`Deleted.${r?.bytes?` ${mb(r.bytes)} freed.`:''}`}catch(e){t='Not everything could be deleted: '+(e.message||e)}
   LAST=[];await look();shut();T=tree();if(!T.some(g=>g[1].some(c=>c[0]===open)))open=T[0][1][0][0];draw();say(t)})}

 /* ---------- your own name for an instrument (src/names.js) ---------- */
 function edit(i){const x=items()[i],row=$('slItems').querySelector(`[data-r="${i}"]`)?.closest('.slr');if(!x||!row)return;auto=false;if($('slItems').querySelector('.sln')){draw();return edit(i)}
  const back=x.k!=='mine'&&renamed(keyOf(x)),w=document.createElement('div');w.className='sln';
  w.innerHTML=`<input type="text" maxlength="60" aria-label="New name for ${esc(x.t)}"><button type="button" data-n="ok">Save</button>${back?`<button type="button" data-n="back" title="Back to ${esc(x.n)}">Original name</button>`:''}<button type="button" data-n="no">Cancel</button>`;
  const inp=w.querySelector('input');inp.value=x.nm;row.replaceWith(w);say('');inp.focus();inp.select();w.scrollIntoView({block:'nearest'});let busy=false;
  const done=t=>{T=tree();draw();say(t);const j=items().findIndex(y=>y.k===x.k&&y.n===x.n&&y.role===x.role&&y.v===x.v),b=$('slItems').querySelector(`[data-r="${j}"]`);b?.scrollIntoView({block:'nearest'});b?.focus({preventScroll:true})};
  const go=async nu=>{if(busy)return;nu=nu.trim().replace(/\s+/g,' ').slice(0,60);if(nu===x.nm)return done('');if(!nu&&!back){say('Type a new name.');inp.focus();return}
   const to=nu||x.n,taken=nu&&nu!==x.n&&tree().flatMap(g=>g[1]).flatMap(c=>c[1]).find(y=>(y.nm.toLowerCase()===nu.toLowerCase()||y.n.toLowerCase()===nu.toLowerCase())&&!(y.k===x.k&&y.n===x.n&&y.role===x.role&&y.v===x.v));
   if(taken){say(`"${nu}" is already the name of an instrument under ${taken.cat}. Pick another name.`);inp.focus();return}
   busy=true;let err='';const my=x.k==='syn'&&mySound(x.v);
   try{if(x.k==='mine'){err=await window.__p16mine.rename(x.n,nu);if(!err){if(now&&same(x))now.x.n=nu;x.n=nu}}
    else if(my){if(window.__synStudio?.rename(my,nu)){if(now&&same(x))now.x.n=nu;x.n=nu}else err='Could not rename it.'}
    else if(!setName(keyOf(x),nu===x.n?'':nu))err='The name works now but could not be saved: the browser storage is full.'}catch(e){err='Could not rename it: '+(e.message||e)}
   busy=false;if(err){say(err);inp.focus();return}done(to===x.nm?'':nu===x.n&&back||!nu?`Back to the original name: ${to}.`:`"${x.nm}" is now called "${to}".`)};
  inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();go(inp.value)}else if(e.key==='Escape'){e.preventDefault();done('')}});
  w.addEventListener('click',e=>{const n=e.target.closest('[data-n]')?.dataset.n;if(n==='ok')go(inp.value);else if(n==='back')go(x.n);else if(n==='no')done('')})}

 function quiet(){tok++;timers.forEach(clearTimeout);timers=[];api.quiet()}
 function stop(){auto=false;quiet();if(now)now.on=false;say('');if(X)mark()}
 async function play(x){if(x.gone)return stop();
  quiet();const me=tok;now={x,on:true};mark();say('Loading '+x.t+'…');
  let h=null,why='';try{h=await api.open(x,()=>me===tok)}catch(e){why=e.message||String(e);console.warn('All instruments',x.n,e)}
  if(me!==tok)return;
  if(!h){now.on=false;mark();say(x.t+' could not be loaded. Check the internet connection and click it again.');if(auto)next(me,1500);return}
  say(x.t+(api.playing()?'. The song is playing too: stop it to hear only this.':''));
  const P=x.k==='kit'?beat(h.tattoo):x.k==='rec'||x.k==='syn'?phrase(x.role,x.cat,x.n):x.k==='mine'&&!x.one?KEYS:null,t0=api.now()+.06;let end=h.len||0;
  if(P)for(const ev of P){end=Math.max(end,ev[0]+(x.k==='kit'?1.4:ev[2]+.5));
   timers.push(setTimeout(()=>{if(me===tok)try{h.play(ev,Math.max(api.now()+.01,t0+ev[0]))}catch(e){console.warn('All instruments',x.n,e)}},Math.max(0,ev[0]*1000-90)))} /* one note at a time, just before it sounds: a click on another instrument stops the rest */
  timers.push(setTimeout(()=>{if(me!==tok)return;now.on=false;mark();if(auto)next(me,0);else say('')},end*1000+150))}
 function next(me,wait){timers.push(setTimeout(()=>{if(me!==tok||!auto)return;const L=items(),i=L.findIndex(same);if(i>=0&&i<L.length-1)play(L[i+1]);else stop()},wait))}

 function toggle(){
  if(!X)build();if(!X.W.hidden){X.close();return}
  T=tree();noFind();LAST=[];look().then(()=>{if(!X.W.hidden&&!X.W.querySelector('.slk,.sln')){T=tree();draw()}});if(!items().length)open=T[0][1][0][0];draw();say('Click an instrument to hear it.');
  X.show();X.onClose=()=>{LAST=[];stop();now=null;api.close();btn.classList.remove('on');btn.setAttribute('aria-pressed','false')};btn.classList.add('on');btn.setAttribute('aria-pressed','true')}
 btn.addEventListener('click',()=>{toggle();btn.blur();if(X&&!X.W.hidden&&matchMedia('(pointer:fine)').matches)$('slFind').focus({preventScroll:true})});
 repaint(); /* lists drawn while the app was starting */
 window.__sndlist={tree:()=>tree(),play:x=>play(x),stop,state:()=>now&&{n:now.x.n,on:now.on},toggle}; /* test hook */
}
