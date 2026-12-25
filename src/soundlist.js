/* All instruments (Dary, Dec 25: "jag vill kunna lyssna på alla instrument i en lista", "sortera listan utifrån instrumentkategori med en huvudrubrik
   och drop down från huvudrubriken, dropdown kan fällas ut till höger om listan"). A floating window from Tools > All instruments:
   the headings on the left, the instruments of the open heading to the right of them. A click plays a short phrase that suits the instrument.
   Listening only: nothing in the song, the band, the mixer or the keyboard is changed (main.js HEAR plays on a channel of its own). */
import {mkWin} from './polish.js';
import {instCat} from './instcat.js';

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

export function initSoundList(api){
 const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const btn=document.createElement('button');btn.className='btn drtop';btn.type='button';btn.id='sndListBtn';btn.textContent='All instruments';btn.setAttribute('aria-pressed','false');btn.title='Listen to every instrument in the app, sorted by kind';
 {const a=$('tunerBtn')||$('setlistBtn')||$('openSongBtn');if(a)a.after(btn);else document.querySelector('.top')?.append(btn)}
 const st=document.createElement('style');st.textContent=`#sndWin{min-width:min(420px,96vw);min-height:300px}#sndWin .fxw-tabs{min-width:0}#sndWin .fxw-b{display:flex;flex-direction:column;min-height:0}
.sll{display:grid;grid-template-columns:minmax(150px,230px) minmax(0,1fr);gap:12px;flex:1;min-height:0;height:min(62vh,600px);font-size:14px}
.sll>div{overflow-y:auto;overscroll-behavior:contain;min-height:0;scrollbar-width:thin;outline:none}.sll h4{margin:10px 0 4px 10px;font-size:12px;font-weight:600;color:#aeb5bd}.sll h4:first-child{margin-top:0}
.sll button{display:flex;align-items:center;gap:9px;width:100%;box-sizing:border-box;min-height:0;margin:0;padding:7px 10px;border:0;border-radius:6px;background:transparent;box-shadow:none;color:#e8eaed;font:inherit;text-align:left;text-transform:none;letter-spacing:normal;cursor:pointer}
.sll button span{flex:1;min-width:0;overflow-wrap:anywhere}.sll button small{color:#aeb5bd;font-size:12px}.sll button:hover{background:#343941}.sll button:focus-visible,.sll>div:focus-visible{outline:2px solid #7aa2ff;outline-offset:-2px}
.sll [aria-expanded=true]{background:#39404c;font-weight:600}.sll .sli{border-left:1px solid #3d424a;padding-left:12px}.sll .sli i{flex:none;width:14px;text-align:center;font-style:normal;color:#aeb5bd}
.sll button.now{background:#3a63c4;color:#fff}.sll .now i{color:#fff}.slb{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px}.slb p{flex:1;min-width:180px;margin:0;font-size:13px;color:#cfd4da}
@media (pointer:coarse){.sll button{padding-top:11px;padding-bottom:11px}}`;document.head.append(st);
 let X=null,T=[],open='',now=null,auto=false,tok=0,timers=[];

 /* the headings with their instruments, read anew every time the window opens: your own sounds come and go */
 function tree(){
  const L=api.list(),G=new Map(),add=(c,x)=>{if(!G.has(c))G.set(c,[]);G.get(c).push({...x,cat:c})};
  for(const [role,n] of L.rec)add(instCat(n,role),{k:'rec',role,n});
  for(const n of L.kits)add(instCat(n,'kit')==='Drum machines'?'Drum machines':'Drum kits',{k:'kit',n});
  for(const n of L.volca)add('Synth drums (Volca Drum-style)',{k:'volca',n});
  for(const [v,n] of L.syn)add(window.__synCat?.(v)||'Synths',{k:'syn',v,n});
  for(const m of L.mine)add(m.loop?'My loops':'Your own',{k:'mine',n:m.n,one:m.one});
  /* the same name in two parts (a Vibraphone among the keys and among the leads): say which is which */
  for(const l of G.values()){const c={};l.forEach(x=>c[x.n]=(c[x.n]||0)+1);l.forEach(x=>{x.t=c[x.n]>1&&x.role?`${x.n} (${x.role==='harp'?'lead':x.role==='ep'?'keys':x.role==='gtr'?'rhythm':x.role==='vox'?'voices':x.role})`:x.n});l.sort((a,b)=>a.t.localeCompare(b.t,'en',{numeric:true,sensitivity:'base'}))}
  const known=GROUPS.flatMap(g=>g[1]),rest=[...G.keys()].filter(c=>!known.includes(c));
  return GROUPS.map(([t,cs],i)=>[t,[...cs,...(i?[]:rest)].filter(c=>G.has(c)).map(c=>[c,G.get(c)])]).filter(g=>g[1].length)}
 const items=()=>T.flatMap(g=>g[1]).find(c=>c[0]===open)?.[1]||[];
 const say=t=>{const e=$('slSay');if(e&&e.textContent!==t)e.textContent=t};

 function build(){
  X=mkWin({id:'sndWin',title:'All instruments',ls:'pulse16sndwin',w0:680,dx:60,dy:110,parts:false,hint:'Listening only: your song and your band keep their own sounds.'});
  X.body.innerHTML='<div class="sll"><div id="slCats" role="group" aria-label="Kinds of instruments"></div><div id="slItems" class="sli" role="group" tabindex="-1" aria-label="Instruments"></div></div><div class="slb"><button type="button" class="btn" id="slAll"></button><button type="button" class="btn" id="slStop">Stop</button><p id="slSay" role="status"></p></div>';
  $('slCats').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;open=b.dataset.c;auto=false;draw();$('slItems').scrollTop=0;$('slItems').focus({preventScroll:true})});
  $('slItems').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;auto=false;const x=items()[+b.dataset.i];$('slItems').focus({preventScroll:true});play(x)});
  $('slAll').addEventListener('click',()=>{const L=items();if(!L.length)return;auto=true;$('slItems').focus({preventScroll:true});play(L[0])});
  $('slStop').addEventListener('click',()=>{stop();$('slItems').focus({preventScroll:true})});
  X.W.addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();e.stopPropagation(); /* up and down: the next instrument, or the next heading when one of those has the focus */
   if(e.target.closest('#slCats')){const L=[...$('slCats').querySelectorAll('[data-c]')],i=L.findIndex(b=>b.dataset.c===open);const b=L[Math.max(0,Math.min(L.length-1,i+d))];open=b.dataset.c;auto=false;draw();[...$('slCats').querySelectorAll('[data-c]')].find(q=>q.dataset.c===open)?.focus();return}
   const L=items(),i=L.findIndex(same);auto=false;const x=L[i<0?(d>0?0:L.length-1):Math.max(0,Math.min(L.length-1,i+d))];if(x&&!same(x))play(x)})}
 const same=x=>!!now&&x.k===now.x.k&&x.n===now.x.n&&x.role===now.x.role&&x.v===now.x.v;
 function draw(){
  $('slCats').innerHTML=T.map(([t,cs])=>`<h4>${esc(t)}</h4>`+cs.map(([c,l])=>`<button type="button" data-c="${esc(c)}" aria-expanded="${c===open}" aria-controls="slItems"><span>${esc(c)}</span><small>${l.length}</small><small aria-hidden="true">›</small></button>`).join('')).join('');
  $('slItems').innerHTML=items().map((x,i)=>`<button type="button" data-i="${i}" tabindex="-1"><i aria-hidden="true"></i><span>${esc(x.t)}</span></button>`).join('');$('slAll').textContent='Play all under '+open;mark()}
 function mark(){const L=items();$('slItems').querySelectorAll('[data-i]').forEach(b=>{const on=same(L[+b.dataset.i]);b.classList.toggle('now',on);b.setAttribute('aria-pressed',on);b.firstChild.textContent=on&&now.on?'♪':'▶';if(on)b.scrollIntoView({block:'nearest'})})}

 function quiet(){tok++;timers.forEach(clearTimeout);timers=[];api.quiet()}
 function stop(){auto=false;quiet();if(now)now.on=false;say('');if(X)mark()}
 async function play(x){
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
  T=tree();if(!items().length)open=T[0][1][0][0];draw();say('Click an instrument to hear it.');
  X.show();X.onClose=()=>{stop();now=null;api.close();btn.classList.remove('on');btn.setAttribute('aria-pressed','false')};btn.classList.add('on');btn.setAttribute('aria-pressed','true')}
 btn.addEventListener('click',()=>{toggle();btn.blur()});
 window.__sndlist={tree:()=>tree(),play:x=>play(x),stop,state:()=>now&&{n:now.x.n,on:now.on},toggle}; /* test hook */
}
