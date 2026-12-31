import './workflow.css';
import {SONGS} from './starters.js';
// Workflow view (Dary, Dec 21: "ux är inte optimerat till ett arbetsflöde där man skapar ett groove med trummor och bas. bygger vidare med komp melodi",
// and genre, song examples and style were unclear). A tab beside today's view, which is unchanged: Groove, Bass, Comp, Melody, Song side by side with a mixer.
//  - Every control here is a stand-in for the app's own control (the same one as in Band and drums): it sets that control and lets it do the work.
//  - Try changes one thing and plays it. Keep this keeps it, Back to mine puts that step back as it was before the first Try.
//  - A locked step is left alone when you try a genre or a song example in this view (S.wpin in main.js keeps "as the style" parts playing in their old genre).
//  - Next keeps and locks the step. Show me tries a few things by itself, tells you what it does and puts your own back.
// On a wide screen all steps show at once; on a smaller one the open step is large and the others are one line each.
const $=id=>document.getElementById(id),P=()=>window.__p16,A=()=>window.__p16ideasApi,S=()=>A().S(),clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS='pulse16wf';let st={step:'groove',lock:{},comp:'gtr'};try{st={...st,...JSON.parse(localStorage.getItem(LS)||'{}')}}catch(e){}
/* the start page: what do you want to do? Shown when the app is opened, until you have chosen (Dary, Dec 22: the order was unclear "redan från start") */
const SS='pulse16wfin';let home=true;try{home=!sessionStorage.getItem(SS)}catch(e){}
const enter=h=>{home=h;try{h?sessionStorage.removeItem(SS):sessionStorage.setItem(SS,'1')}catch(e){}};
const put=()=>{try{localStorage.setItem(LS,JSON.stringify(st))}catch(e){}};

/* ---------- what belongs to which step ---------- */
const STEPS=[['groove','Drums'],['bass','Bass'],['comp','Rhythm comp'],['melody','Melody'],['song','Song'],['save','Save']],LOCKABLE=['groove','bass','comp','melody'],NAME=Object.fromEntries(STEPS);
const BASE={gtrb:'gtr',harpb:'harp'},role=id=>P().xRoleOf?.(id)||BASE[id]||id,stepOf=id=>id==='drums'?'groove':({bass:'bass',harp:'melody'})[role(id)]||'comp';
const partsOf=k=>P().band().map(b=>b.id).filter(id=>stepOf(id)===k);
const GLOB={groove:['pat','loops','cur','chain','dlay','dpm','beatv','beatSig','vol','mute','dmx','dxt','swing','sres','human','bpm','kit','kitPin','dvol','fvol','dmute','rdrum','dfill','dvar','dstick','snoff','fat','dgate','room','tape','img','loud','dloop','dloopBeat','dlpitch','trate','dsrc','dsM','dsA','dsB','dmine','sx','fdx','splice','glead','vdlead'],
 bass:['bmode'],comp:['prog','form','thB','thC','thk','thv','bvar','blive','gmode','gmodePin','pmode','pmodePin','vmode','vstyle','vparts','vvow','gtech','strum','pcol','rot'],
 melody:['lmode','lead2','l2oct','l2part','lharm','loct','gbend','mseed','lfx']};
const PER=['bon','snd','amp','fx','bvol','sfx','nlen','rate','tfeel','tmv','soct','mx','ped','bsyn','bsynAmp','bsynLast','skey','lbars','lspd','sloop','p2','oamp','wpin'];
/* one step's settings from `from` into `to` (both whole states) */
function carry(k,from,to){for(const g of GLOB[k]){if(from[g]===undefined)delete to[g];else to[g]=clone(from[g])}
 for(const id of k==='groove'?['drums']:partsOf(k)){for(const m of PER){const v=from[m]?.[id];if(v===undefined){if(to[m])delete to[m][id]}else{to[m]=to[m]||{};to[m][id]=clone(v)}}
  if(id==='drums')continue;const sty=from.idea?.sty?.[id];if(sty===undefined){if(to.idea?.sty)delete to.idea.sty[id]}else{to.idea=to.idea||{};to.idea.sty=to.idea.sty||{};to.idea.sty[id]=sty}
  for(const L of new Set([...Object.keys(from.roll||{}),...Object.keys(to.roll||{})])){const n=from.roll?.[L]?.[id];if(n===undefined){if(to.roll?.[L])delete to.roll[L][id]}else{to.roll=to.roll||{};to.roll[L]=to.roll[L]||{};to.roll[L][id]=clone(n)}}}
 if(k==='groove'){to.pat=to.loops?.[to.cur]||to.pat}
 return to}
const PINS=k=>k==='groove'?['drums']:[...new Set(partsOf(k).map(role))];
const locked=k=>!!st.lock[k];
/* The groove leads the song (an active choice, Dary, Dec 22): then no genre, style or song example swaps the groove, in this view or any other. The step itself stays open */
const lead=()=>!!S().glead,kept=()=>LOCKABLE.filter(k=>locked(k)||k==='groove'&&lead());
window.__wfFresh=()=>{const h=$('heldBar');if(h)h.hidden=true;HR='';st.lock={};delete st.build;delete st.follow;BACK={};G0=null;st.step='groove';enter(false);put();setTimeout(sync,0)}; /* New song (src/saveas.js): nothing is locked or on trial */
/* Build a song step by step (New song; Dary, Dec 22: "jag vill bygga en ny låt från ett trumkomp, en bas, ett rythmkomp"): only the drums play, and a step stays silent until you pick something in it,
   also when you try another genre for the drums. st.build = the steps still silent */
window.__wfBuild=()=>{st.lock={};BACK={};G0=null;st.build=['bass','comp','melody'];st.step='groove';st.comp='gtr';st.follow=1;enter(false);put();quiet();window.__tab?.('workflow');hearStep();sync();play()};
const building=k=>!!st.build?.includes(k);
function quiet(){for(const k of st.build||[])for(const id of partsOf(k))partOn(id,false)}
function picked(k){if(building(k)){st.build=st.build.filter(x=>x!==k);if(!st.build.length)delete st.build;put()}}
let qT=0,qH='';window.addEventListener('change',e=>{if(st.build&&(e.target.id==='preset'||e.target.id==='style')){const s=S();if(!qT){qH=HR;for(const k of [...st.build])if(s.band&&partsOf(k).some(id=>s.bon[id]))picked(k)}clearTimeout(qT);qT=setTimeout(()=>{qT=0;if(!st.build)return;quiet();if(qH)hear(qH);sync()},0)}},true); /* switched on somewhere else in the app: then it is picked. The genre lists send a change that does not bubble, so the new genre's band is silenced from here, once the genre is in (Dary, Dec 31: Blues played organ, bas and lead in the drums step) */
window.addEventListener('change',e=>{if(st.build&&(e.target.id==='preset'||e.target.id==='style'))quiet()});
/* what makes the groove */
const FROM=[['real','Real drummer'],['beat','My beat'],['volca','Drum machine']],VD=()=>{const v=window.__p16vd;return v?.lead?v:null};
const from=()=>VD()?.leading?.()?'volca':rdOn()?'real':'beat',rdOn=()=>{const rd=$('rdrum');return !!rd&&rd.value!=='off'&&optsOf(rd).some(o=>o.v!=='off')&&!(rd.value==='auto'&&own())};
function setFrom(k){change('groove',()=>{const rd=$('rdrum'),s=S();if(k!=='volca'&&VD()?.leading?.())VD().lead(false);
  if(k==='volca')VD()?.lead(true);else if(k==='beat')setSel(rd,'off');else{const o=optsOf(rd).filter(x=>x.v!=='off');if(!o.length)say('There is no recorded drummer for this genre. Your beat plays.',1);else setSel(rd,own()?(o.find(x=>x.v!=='auto')||o[0]).v:'auto')}});play()}
/* Hear: how the groove is built, one layer at a time. It uses the app's own Solo on the drums and the parts of the steps up to there; All takes the solos away */
const HEAR=[['groove','Drums','Only the drums'],['bass','+ Bass','Drums and bass: this is the groove'],['comp','+ Comp','Drums, bass and chords'],['','All','Everything']];
function hearIds(k){const o=['groove','bass','comp'],i=o.indexOf(k);return i<0?[]:['drums',...o.slice(1,i+1).flatMap(partsOf)]}
function hear(k){const on=hearIds(k),s=S();for(const id of ['drums',...P().band().map(b=>b.id)]){const w=on.includes(id);if(!!s.mx?.[id]?.solo!==w)P().mx(id,'solo',w)}HR=k;HRN=P().band().length}
let HR='',HRN=0;
/* While you build a new song, Hear follows the step you are in: only the drums in step 1, + bass in step 2, + comp in step 3, then everything (Dary, Dec 31: "borde vara inställd på drums om det är det jag ska börja med"). Press another one and it stays until the next step */
window.__wfHear=()=>HR;const follows=()=>!!(st.follow||st.build),hearStep=()=>{if(follows()&&P())hear(['groove','bass','comp'].includes(st.step)?st.step:'')};

/* ---------- a genre or a song example that leaves locked steps alone ---------- */
let guarding=false,G0=null; /* G0 = {was, name}: the state before the genre you are trying */
function guarded(fn,name){if(guarding)return fn();const before=clone(S()),bl=A().BL(),L=kept();guarding=true;try{fn()}finally{guarding=false}
 return after(before,bl,L,name)}
function after(before,bl,L,name){const now=S();
 if(L.length&&A().BL()!==bl){P().put(before,false);say(`${name} has another number of beats in the bar, so it can't share the locked steps. Unlock them first to try it.`,1);sync();return false}
 const to=clone(now);delete to.wpin;
 if(L.length){const wasBand=before.band,isBand=now.band;
  for(const k of L){carry(k,before,to);for(const id of PINS(k)){const g=before.wpin?.[id]||{style:before.style,genre:before.genre,mprof:before.mprof,mprofG:before.mprofG};to.wpin=to.wpin||{};to.wpin[id]=clone(g)}}
  const lockedParts=L.filter(k=>k!=='groove').flatMap(partsOf);
  if(lockedParts.length&&wasBand&&!isBand){to.band=true;to.tbOff=false;for(const id in to.bon)if(!lockedParts.includes(id))to.bon[id]=false}
  if(lockedParts.length&&!wasBand&&isBand)for(const id of lockedParts)to.bon[id]=false;
  if(L.length<LOCKABLE.length)to.rig='';
  P().put(to,false)}
 G0={was:G0?.was||before,name};BACK={};sync();held(name,L);return true}
/* a genre that is held back says so at the Genre list, in every view, with one click to let all of it through (Dary, Dec 22: "oavsett vilken genre och band jag väljer fortsätter den att spela bluesen") */
function held(name,L){let el=$('heldBar');const X=st.build?[]:P().leftovers?.()||[];if(!L.length&&!X.length||st.build||show){if(el)el.hidden=true;return}
 if(!el){el=document.createElement('div');el.id='heldBar';el.setAttribute('role','alert');document.body.append(el);el.addEventListener('click',e=>{const h=e.target.dataset?.h;if(!h)return;el.hidden=true;if(h==='all')letThrough(el._n);else if(h==='new')$('newSongBtn')?.click()})}
 const lk=L.filter(locked),n=[...L.map(k=>NAME[k]),...X.map(x=>x.n)],list=n.length>1?n.slice(0,-1).join(', ')+' and '+n[n.length-1]:n[0];el._n=name;
 el.innerHTML=`<p><b>${esc(name)} is chosen, but your old ${esc(list)} still play${n.length>1||n[0]==='Drums'?'':'s'}.</b> ${lk.length?`Next and Lock in Workflow lock${lk.length>1?' steps':' a step'} so you keep what you have.`:''}${lead()&&!locked('groove')?' “The groove leads the song” is on.':''}</p><div><button type="button" class="btn on" data-h="all">Play all of ${esc(name)}</button><button type="button" class="btn" data-h="new">New song…</button><button type="button" class="btn" data-h="keep">Keep the old</button></div>`;
 el.hidden=false;const r=($('pgroup')||$('preset')).getBoundingClientRect(),w=el.offsetWidth;el.style.left=Math.max(8,Math.min(document.documentElement.clientWidth-w-8,r.left))+'px';el.style.top=Math.max(8,Math.min(innerHeight-el.offsetHeight-8,r.bottom+10))+'px'}
function letThrough(name){st.lock={};BACK={};G0=null;put();const s=S(),was=clone(s),th=s.arr?.some(x=>x.th);delete s.glead;delete s.vdlead;delete s.wpin;if(s.mx)for(const k in s.mx)delete s.mx[k].solo;HR='';P().dropLeft();
 guarding=true;try{setSel($('preset'),name)}finally{guarding=false}
 const n=S();delete n.wpin;if(th){delete n.thB;delete n.thC;themeChords('B');themeChords('C')}const to=clone(n);P().put(to,false);A().save();G0={was,name};P().themesSync?.();say(`All of ${name} plays now. Every step is open.`,1);sync()}
const active=()=>root&&!root.classList.contains('tabhide');

/* ---------- Try / Keep / Back, one memory per step ---------- */
let BACK={};
const remember=k=>{if(!BACK[k])BACK[k]=clone(S())};
function change(k,fn){if(locked(k)){say(`The step ${NAME[k]} is locked. Press Locked to open it.`,1);return}remember(k);const w=S().wpin;fn();
 if(w&&!guarding)for(const id of PINS(k))if(S().wpin)delete S().wpin[id]; /* you changed the step yourself: from here it belongs to the genre you have now */
 A().refresh();later()}
function keep(k){delete BACK[k];sync()}
function back(k){const b=BACK[k];if(!b)return;delete BACK[k];P().put(carry(k,b,clone(S())));sync()}
const play=()=>{if(!A().playing()){A().ctx();A().start()}};
const setSel=(el,v)=>{if(!el)return false;el.value=v;for(const t of ['input','change'])el.dispatchEvent(new Event(t,{bubbles:true}));return true};
const partOn=(id,on)=>{const s=S();if(on&&!s.band)$('bandOn')?.click();if(!!S().bon[id]!==on)document.querySelector(`#players [data-bo="${id}"]`)?.click()};

/* ---------- stand-ins: data-px = the id (or a CSS selector) of the app's own control ---------- */
const src=q=>q[0]==='#'||/[[ .]/.test(q)?document.querySelector(q):$(q);
const px=(q,label,cls='')=>`<label class="ctl wf-f ${cls}"><span>${label}</span><select data-px="${esc(q)}" aria-label="${label}"></select></label>`;
const rg=(q,label)=>`<label class="ctl wf-f"><span>${label} <b data-pv="${esc(q)}"></b></span><input type="range" data-pr="${esc(q)}" aria-label="${label}"></label>`;
const rs=id=>`<div class="wf-seg" role="group" aria-label="Recorded or synth"><button type="button" class="btn" data-rs="${id}" data-v="">Recorded</button><button type="button" class="btn" data-rs="${id}" data-v="1">Synth</button></div>`;
const tryBox=(k,title)=>`<div class="wf-try"><b class="wf-l">${title}</b><div class="wf-list" data-list="${k}"></div><div class="wf-kb2"><button type="button" class="btn" data-keep="${k}" disabled>Keep this</button><button type="button" class="btn" data-back="${k}" disabled>Back to mine</button></div></div>`;
/* a button that is another button of the app: same text, same lamp, same press */
const tap=id=>`<button type="button" class="btn" data-tap="${id}"></button>`;
const MEL=[['try','Try melodies'],['play','Play it myself'],['loop','Keyboard loop'],['seq','Step sequencer']];
const more=(k,h)=>`<div class="wf-more"><span>More:</span>${h}</div>`;
const go=(t,l,title)=>`<button type="button" class="wf-lnk" data-go="${t}"${title?` title="${title}"`:''}>${l}</button>`;

let root=null,TOOL=null,COL={},lastSig={};
function shell(k,n,name,html){const s=document.createElement('section');s.className='mod wf-col wf-'+k;s.dataset.wf=k;
 s.innerHTML=`<div class="wf-h"><button type="button" class="wf-open" data-open="${k}"><span class="wf-n">${n}</span><b>${name}</b></button><span class="wf-sum" data-sum="${k}"></span><span class="wf-hb">${k==='groove'?'<button type="button" class="psolo" data-psolo="drums" aria-pressed="false" title="Hear only the drums">Solo</button>':k==='bass'?'<button type="button" class="psolo" data-psolo="bass" aria-pressed="false" title="Hear the bass on its own (press Solo on Groove too, to hear both)">Solo</button>':''}${LOCKABLE.includes(k)?`<button type="button" class="btn wf-lock" data-lock="${k}"></button>`:''}</span></div><div class="wf-b">${html}</div>`;COL[k]=s;return s}

function build(){
 root=document.createElement('section');root.className='wf';root.dataset.wfroot='1';
 root.innerHTML=`<div class="wf-home"><h2>What do you want to do?</h2><button type="button" class="wf-go main" data-home="build"><b>Build a new song</b><span>You start with only the drums. Then you add the bass, the rhythm comp and the melody, one at a time.</span><i>Start with the drums ▶</i></button><div class="wf-2"><button type="button" class="wf-go" data-home="go"><b>Continue with this song</b><span data-note="home"></span></button><button type="button" class="wf-go" data-home="open"><b>Open a saved song</b><span>Choose from the songs you have saved.</span></button></div><ol class="wf-way">${STEPS.map(([k,n],i)=>`<li class="wf-${k}"><span class="wf-n">${i+1}</span>${n}</li>`).join('')}</ol></div><div class="wf-guide" role="status"><b class="wf-gt"></b><span class="wf-gm"></span><span class="wf-gb"><button type="button" class="btn" data-w="keepg" hidden>Keep genre</button><button type="button" class="btn" data-w="backg" hidden>Back to before</button><button type="button" class="btn" data-w="prev">◀ Back</button><button type="button" class="btn on" data-w="next">Next ▶</button><button type="button" class="btn" data-w="more" aria-expanded="false">More ▾</button></span><div class="wf-more2" hidden><button type="button" class="btn" data-w="nextg" title="Tries the next genre in the list on the steps that are not locked">Try next genre</button><span class="wf-menu"><button type="button" class="btn" data-w="start" aria-haspopup="true" aria-expanded="false">Start from… ▾</button><div class="wf-pop" data-pop="start" hidden></div></span><span class="wf-menu"><button type="button" class="btn" data-w="lay" aria-haspopup="true" aria-expanded="false" title="Save where your floating windows are, and switch between saved layouts">Layout ▾</button><div class="wf-pop" data-pop="lay" hidden></div></span></div></div><div class="wf-steps"><div class="wf-cols"></div><div class="wf-bot"><div class="wf-kbd"><button type="button" class="wf-lnk wf-kall" data-w="kall"></button></div></div></div>`;
 /* Hear and Show me stand in the step you are in */
 TOOL=document.createElement('div');TOOL.className='wf-tool';TOOL.innerHTML=`<span class="wf-hear" role="group" aria-label="Hear"><small>Hear</small>${HEAR.map(([k,l,h])=>`<button type="button" data-hear="${k}" aria-pressed="false" title="${h}">${l}</button>`).join('')}</span><button type="button" class="btn" data-w="show">▶ Show me</button>`;
 const c=root.querySelector('.wf-cols');
 c.append(shell('groove',1,'Drums',`<div class="wf-2">${px('pgroup','Genre')}${px('pgenre','Kind')}</div><div class="wf-seg wf-from" role="group" aria-label="Groove from">${FROM.map(([k,l])=>`<button type="button" class="btn" data-from="${k}">${l}</button>`).join('')}</div>${tryBox('groove','Try beats')}<div class="wf-2">${px('kit','Drum kit')}${px('dfill','Fills')}</div><div class="wf-grid"></div><p class="wf-note" data-note="groove"></p><div class="wf-3">${rg('swing','Swing')}${rg('human','Humanize')}${rg('dvol','Level')}</div><div class="wf-lead"><button type="button" class="wf-sw" data-w="glead" aria-pressed="false" aria-label="The groove leads the song"></button><div><b>The groove leads the song</b><small data-note="lead"></small></div></div>${more('groove',go('drums','Drum loop and full grid')+go('drum machine','Drum machine')+go('ideas','Vary the beat'))}`),
  shell('bass',2,'Bass',`${tryBox('bass','Try bass lines on your drums')}${rs('bass')}${px('#snd-bass','Sound')}${rg('#nlen-bass','Note length')}${rg('#bvol-bass','Level')}${more('bass',go('fx:bass','Effects')+go('roll:bass','Write own notes')+go('band','All bass settings'))}`),
  shell('comp',3,'Rhythm comp',`<div class="wf-parts"></div><div class="wf-part"></div>${px('prog','Chords')}<div class="wf-ch"></div>${more('comp',go('song','Themes A, B, C')+go('ideas','Chord assistant')+go('band','All settings'))}`),
  shell('melody',4,'Melody',`<div class="wf-seg wf-mel" role="group" aria-label="How to make the melody">${MEL.map(([k,l])=>`<button type="button" class="btn" data-mel="${k}">${l}</button>`).join('')}</div><div class="wf-melp" data-melp="try">${tryBox('melody','Try melodies on your chords')}</div><div class="wf-melp" data-melp="play" hidden><ol class="wf-how"><li>Press Play it myself. The band starts.</li><li>Play on the Keyboard, or with the keys Z X C V B N M. The notes land in a melody of 4 bars.</li><li>Press ● again to stop. Draw notes lets you move, add and remove them.</li></ol><div class="wf-2"><button type="button" class="btn" data-w="rec">● Play it myself</button><button type="button" class="btn" data-go="roll:harp">Draw notes</button><button type="button" class="btn" data-go="notes:harp" title="See the melody as notes on a staff, change them or play new ones in">Edit as sheet music</button></div><canvas class="wf-roll" height="150" title="The melody of this loop. Press Draw notes to change it"></canvas><p class="wf-note" data-note="melody"></p></div>
<div class="wf-melp" data-melp="loop" hidden><ol class="wf-how"><li>Choose what the keyboard plays and how long the loop is.</li><li>Press Record loop. It starts on the next bar and stops by itself.</li><li>The loop plays round and round. Play on top adds more to it.</li></ol><div class="wf-2">${px('syKbSnd','Sound')}${px('kbLoopBars','Length')}</div><div class="wf-sb">${tap('kbLoopRec')}${tap('kbLoopDub')}${tap('kbLoopOn')}${tap('kbLoopClr')}</div><p class="wf-note" data-same="kbLoopSt" role="status"></p><div class="wf-sb"><button type="button" class="btn" data-w="toseq">Put the loop in the sequencer</button></div></div>
<div class="wf-melp" data-melp="seq" hidden><ol class="wf-how"><li>Fill the steps: copy your keyboard loop, or press Record steps and play one key at a time.</li><li>Press Run sequencer.</li><li>Open the steps to change single notes.</li></ol><div class="wf-sb"><button type="button" class="btn" data-w="sqcopy">Copy keyboard loop</button>${tap('sqRec')}${tap('sqRest')}${tap('sqRun')}<button type="button" class="btn" data-go="sequencer">Open the steps</button></div>${px('sqKlBar','Copy from loop bar')}<p class="wf-note" data-same="sqMsg" role="status"></p></div><div class="wf-melp" data-melp="try play">${rs('harp')}${px('#snd-harp','Sound')}${rg('#bvol-harp','Level')}</div>${more('melody',go('synth','Synths')+go('sequencer','Step sequencer')+go('fx:harp','Effects')+go('band','All lead settings'))}`));
 const mx=document.createElement('section');mx.className='mod wf-col wf-mixc';mx.innerHTML='<div class="wf-h"><b>Mixer</b><span class="wf-hb"><button type="button" class="btn" data-w="mix">Open full</button></span></div><div class="wf-mx"></div>';c.append(mx);COL.mixer=mx;
 root.querySelector('.wf-bot').prepend(shell('song',5,'Song',`<div class="wf-blocks"></div><div class="wf-thr" hidden>${px('#thA','A: verse chords')}${px('#thB','B: chorus chords')}${px('#thC','C: bridge chords')}</div><div class="wf-turn">${px('#turns','Band takes turns')}<p class="wf-note">One instrument at a time steps forward with a small solo and the others play softer. <b data-turnnow role="status"></b></p></div><div class="wf-sb"><button type="button" class="btn" data-w="mk">Make a song from my groove</button><button type="button" class="btn" data-w="addp">+ Add part</button><button type="button" class="btn" data-w="songplay">Play as song</button>${go('arrange','Choose loops and chords per part')}${go('timeline','Timeline')}</div>`),
  shell('save',6,'Save',`<p class="wf-nm"><b data-note="svn"></b><small data-note="svs"></small></p><button type="button" class="btn on" data-sv="quick">Save</button><p class="wf-note">You find the song again under Open song.</p><div class="wf-sb"><button type="button" class="btn" data-sv="open" title="Under another name, also as a sound file">Save as…</button><button type="button" class="btn" data-sv="songs">Open song…</button><button type="button" class="btn" data-sv="newSong">New song…</button></div>`));
 (document.querySelector('.case [data-mod=rec]')||document.querySelector('.case').lastElementChild).after(root);
 window.__addTab('workflow','Workflow',root,'Build a song step by step: groove, bass, comp, melody, song. Band and drums is unchanged');
 const nav=document.querySelector('nav.tabs'),tb=nav.querySelector('[data-tab=workflow]');nav.prepend(tb);
 /* floats: every step, the mixer column and the step sequencer */
 const F=window.__p16float,ORD=[...STEPS.map(x=>x[0]),'mixer'],back=k=>m=>{const low=k==='song'||k==='save',box=low?root.querySelector('.wf-bot'):c;box.insertBefore(m,ORD.slice(ORD.indexOf(k)+1).map(x=>COL[x]).find(e=>e.parentElement===box)||(low?root.querySelector('.wf-kbd'):null))};
 for(const [k,n] of [...STEPS,['mixer','Mixer (small)']])F.add(COL[k],'wf-'+k,COL[k].querySelector('.wf-hb'),n,back(k));
 const sq=$('sySeq');if(sq){const row=document.createElement('div');row.className='wf-sqh';sq.before(row);const seqHome=m=>document.querySelector('[data-mod=synth] .mb')?.append(m);F.add(sq,'sequencer',row,'Step sequencer',seqHome);row.querySelector('.zfl').textContent='⧉ Float the sequencer'}
 {const m=S().mx||{},on=Object.keys(m).filter(i=>m[i]?.solo).sort().join();if(on)HR=HEAR.map(h=>h[0]).find(k=>k&&hearIds(k).sort().join()===on)||''} /* the layer you listened to when the page was closed */
 let was=active();const vis=()=>{const on=active();document.body.classList.toggle('wf-on',on);dockKb(on);if(on&&!was)hearStep();was=on;if(on)sync();else{closePops();stopShow();if(HR)hear('')}};
 new MutationObserver(vis).observe(root,{attributes:true,attributeFilter:['class']});
 new ResizeObserver(()=>{const w=root.clientWidth;if(w)root.classList.toggle('wide',w>=2100);drawRoll()}).observe(root);
 wire();vis()}

/* the app's own Keyboard sits under the steps while this tab is open (moved here and back, so it is the same keyboard with the same settings) */
let kbMark=null;
function dockKb(on){const kb=document.querySelector('[data-mod=kb]'),box=root.querySelector('.wf-kbd');if(!kb||kb.classList.contains('floated'))return;
 if(on&&kb.parentElement!==box){kbMark=document.createComment('keyboard home');kb.replaceWith(kbMark);box.append(kb)}
 else if(!on&&kb.parentElement===box&&kbMark?.isConnected){kbMark.replaceWith(kb);kbMark=null}}

/* ---------- what you can try in each step ---------- */
const optsOf=el=>el?[...el.options].filter(o=>!o.hidden&&!o.disabled).map(o=>({v:o.value,l:o.dataset.n||o.textContent.trim(),rec:+o.dataset.rec||0})):[];
const PM={gtr:'gmode',ep:'pmode',vox:'vmode'};
function tries(k){
 if(k==='groove'){const rd=$('rdrum'),D=optsOf(rd).filter(o=>o.v!=='off'),real=rd&&rd.value!=='off'&&!!D.length&&!own(),bv=$('beatVar');
  return [...(D.length?[{h:'Real drummer'}]:[]),...D.map(o=>({id:'d:'+o.v,l:o.l,sub:o.rec?`recorded at ${o.rec} BPM, plays at ${S().bpm}`:'',on:real&&rd.value===o.v,go:()=>{if(own())setSel(bv,'std');setSel(rd,o.v)}})),{h:'Programmed beat'},...optsOf(bv).map(o=>({id:'b:'+o.v,l:o.l,on:!real&&bv.value===o.v,go:()=>{const t=S().bpm;if(rd&&[...rd.options].some(x=>x.value==='off'))setSel(rd,'off');setSel(bv,o.v);if(o.v!=='rand')P().tempo(t)}}))]}
 if(k==='melody'){const N5=window.__notes?.list?.()||[],lm=$('lmode'),r=roll('harp'),g=$('idStMg'),mel=[...document.querySelectorAll('[data-smu]')].map(b=>b.dataset.smu);
  return [{id:'new',l:'New melody',go:()=>{clearRoll();if(lm&&!/^melody$/.test(lm.value))setSel(lm,'melody');$('newmel')?.click()}},...(N5.length?[{h:'Five melodies for '+S().genre},...N5.map((x,i)=>({id:'g:'+i,l:x.n,on:x.on,go:x.go}))]:[]),{h:'The band\'s own ways to play'},...optsOf(lm).map(o=>({id:'l:'+o.v,l:o.l,on:!r.length&&lm.value===o.v,go:()=>{clearRoll();setSel(lm,o.v)}})),
   ...(mel.length?[{h:'Written melodies'+(g?', '+g.value:'')+(locked('comp')?'':' (bring their own chords)')}]:[]),...mel.map(n=>({id:'m:'+n,l:n,on:!!r.length&&BACKmel===n,go:()=>{const s=S(),keepC=locked('comp')?{prog:s.prog,form:s.form}:null;if(!keepC)remember('comp');window.__ideasUse?.melody(n,'harp');BACKmel=n;if(keepC)A().setProg(keepC.prog)}}))]}
 const id=k==='bass'?'bass':st.comp,sel=$(k==='bass'?'bmode':PM[role(id)]);
 return optsOf(sel).map(o=>({id:'p:'+o.v,l:o.l,on:sel.value===o.v,go:()=>setSel(sel,o.v)}))}
let BACKmel='';
const own=()=>{const s=S();return !!s.beatSig&&JSON.stringify(s.pat)!==s.beatSig};
const roll=id=>{const s=S();return s.roll?.[s.cur]?.[id]||[]};
const clearRoll=()=>{const s=S(),L=s.roll?.[s.cur];if(L?.harp?.length){L.harp=[];A().rollDraw();A().save()}};
function doTry(k,id){const t=tries(k).find(x=>x.id===id);if(!t)return;change(k,()=>{const part=k==='bass'?'bass':k==='melody'?'harp':k==='comp'?st.comp:null;if(part){partOn(part,true);picked(k)}else hearBeat();t.go()});play();if(k==='groove'&&!locked(k))whyNot()}
/* a beat you try must be the one you hear: drums that are off come on, a drum loop or the drum machine that plays instead of the beat gives way (Back to mine brings it back) */
function hearBeat(){if(S().dmute)$('drumsTop')?.click();if(VD()?.leading?.())VD().lead(false);if(S().dloop&&!S().dloopBeat)setSel($('dloop'),'')}
/* drums chosen for a part of the song, or for a row in Live, win over step 1: say so instead of staying silent about it */
function whyNot(){const w=P().drumsFrom?.(P().pos()?.bar||0);if(w==='part')say('This part of the song has its own drums, so you hear the new beat in the parts set to "As step 1". Change that in step 5, Song.',1);else if(w==='live')say('Live chooses the drums now. Stop Live to hear the beat you picked here.',1)}

/* ---------- drawing ---------- */
const setHTML=(el,key,h)=>{if(el&&lastSig[key]!==h){lastSig[key]=h;el.innerHTML=h}};
const q=(sel)=>{const o=[];for(const e of [root,...Object.values(COL)])if(e){e.matches?.(sel)&&o.push(e);o.push(...e.querySelectorAll(sel))}return [...new Set(o)]}; /* a floating step is outside root */
let tm=0;const later=()=>{clearTimeout(tm);tm=setTimeout(sync,90)};
function sync(){if(!root||!P())return;const shown=active()||Object.values(COL).some(c=>c.classList.contains('floated'));if(!shown)return;const s=S();
 if(!STEPS.some(x=>x[0]===st.step))st.step='groove';const cp=partsOf('comp');if(!cp.includes(st.comp))st.comp=cp[0]||'gtr';
 for(const [k] of STEPS){COL[k].classList.toggle('now',st.step===k);COL[k].classList.toggle('locked',locked(k));COL[k].classList.toggle('silent',building(k));q(`.wf-${k}>.wf-b`).forEach(b=>{b.inert=locked(k)})}
 q('[data-lock]').forEach(b=>{const l=locked(b.dataset.lock);b.textContent=l?'Locked':'Lock';b.classList.toggle('on',l);b.setAttribute('aria-pressed',l);b.title=l?'Nothing changes this step. Press to open it again':'Lock this step: trying a genre or a song example then leaves it alone'});
 /* comp: one tab per instrument, then that instrument */
 const nm=Object.fromEntries(P().band().map(b=>[b.id,b.n])),on=id=>!!(s.band&&s.bon[id]);
 setHTML(q('.wf-parts')[0],'parts',cp.map(id=>`<span class="wf-pt${st.comp===id?' sel':''}"><button type="button" class="wf-sw${on(id)?' on':''}" data-sw="${id}" aria-pressed="${on(id)}" aria-label="${esc(nm[id])} on or off"></button><button type="button" data-cp="${id}">${esc(nm[id])}</button></span>`).join(''));
 {const id=st.comp,main=PM[id],ex=!main;setHTML(q('.wf-part')[0],'part',`${ex?`<p class="wf-note">${esc(nm[id]||'')} plays along with the first ${role(id)==='gtr'?'guitar':'one'}. Choose how under All settings.</p>`:tryBox('comp','Try ways to play')}${rs(id)}${px('#snd-'+id,'Sound')}${rg('#bvol-'+id,'Level')}`)}
 /* stand-ins follow their source */
 q('select[data-px]').forEach(e=>{const o=src(e.dataset.px);e.disabled=!o;if(!o||document.activeElement===e&&e.value===o.value)return;const sig=o.options.length+'|'+o.options[0]?.textContent+'|'+o.options[o.options.length-1]?.textContent+'|'+o.innerHTML.length;if(e._sig!==sig){e._sig=sig;e.innerHTML=o.innerHTML}if(e.value!==o.value)e.value=o.value});
 q('input[data-pr]').forEach(e=>{const o=src(e.dataset.pr);e.disabled=!o;if(!o)return;for(const a of ['min','max','step'])if(o[a]!==''&&e[a]!==o[a])e[a]=o[a];if(document.activeElement!==e||!e._drag)e.value=o.value});
 q('[data-pv]').forEach(e=>{const o=src(e.dataset.pv);const t=o?(/swing|human|nlen/.test(e.dataset.pv)?o.value+'%':o.value):'';if(e.textContent!==t)e.textContent=t});
 q('[data-rs]').forEach(b=>{const syn=!!(s.bsyn?.[b.dataset.rs]),me=!!b.dataset.v;b.classList.toggle('on',syn===me);b.setAttribute('aria-pressed',syn===me)});
 for(const k of LOCKABLE){const L=q(`[data-list="${k}"]`)[0];if(!L)continue;const T=tries(k),pl=A().playing();setHTML(L,'list'+k,T.map(t=>t.h?`<i class="wf-lh">${esc(t.h)}</i>`:`<button type="button" class="wf-o${t.on&&!building(k)?' on':''}" data-try="${k}" data-id="${esc(t.id)}"><span>${esc(t.l)}${t.sub?`<em>${esc(t.sub)}</em>`:''}</span><small>${t.on&&!building(k)?(pl?'playing':'chosen'):'▶ Try'}</small></button>`).join(''));
  if(L._k!==st.step+st.comp){L._k=st.step+st.comp;const c=L.querySelector('.wf-o.on');if(c)L.scrollTop=Math.max(0,c.offsetTop-L.clientHeight/2)}}
 for(const a of ['keep','back'])q(`[data-${a}]`).forEach(b=>{const h=!!BACK[b.dataset[a]];b.disabled=!h;b.classList.toggle('on',h&&a==='keep')});
 /* drum grid: the drums in use, the same steps as the big grid */
 const TR=A().TRACKS,CORE=['kick','snare','ch','oh'],bl=A().BL(),real=tries('groove').some(t=>t.on&&t.id.startsWith('d:'));
 setHTML(q('.wf-grid')[0],'grid',TR.map((t,i)=>CORE.includes(t.id)||s.pat[i].some(v=>v)?`<div class="wf-r"><button type="button" data-hit="${i}" title="Hear it">${esc(t.n)}</button>${s.pat[i].slice(0,bl).map((v,j)=>`<button type="button" class="wf-s v${v} g${j>>2&1}" data-st="${i}:${j}" aria-label="${esc(t.n)} step ${j+1}"></button>`).join('')}</div>`:'').join(''));
 q('[data-note=groove]').forEach(e=>e.textContent=real?'The real drummer plays now. Click a step to play your own beat instead.':own()?'Your own beat plays.':'Click a step: off, on, accent.');
 setHTML(q('.wf-ch')[0],'ch',A().prog().slice(0,16).map((c,i)=>`<span data-bar="${i}">${esc(P().chordOf(i)||A().chordName?.(c)||'')}</span>`).join(''));
 q('[data-note=melody]').forEach(e=>e.textContent=roll('harp').length?'Your own notes play in this loop.':on('harp')?'The band makes up the melody. Draw notes or record your own.':'The melody is off. Press Try to hear one.');drawRoll();
 {const l=lead(),f=from();q('[data-w=glead]').forEach(b=>{b.classList.toggle('on',l);b.setAttribute('aria-pressed',l)});q('[data-note=lead]').forEach(e=>{const t=l?'On: a genre or style changes the band, never this groove.':'Off: a genre brings its own beat and tempo.';if(e.textContent!==t)e.textContent=t});
  q('[data-from]').forEach(b=>{const o=b.dataset.from===f;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o);if(b.dataset.from==='volca')b.hidden=!VD()})}
 taps();q('.wf-kbd').forEach(e=>e.classList.toggle('less',!st.kall));q('.wf-kall').forEach(e=>e.textContent=st.kall?'Fewer settings':'Metronome, loop and all settings');
 mixer(s,nm);songUi(s);
 {const A=window.__saveAs,n=A?.name?.()||'',ch=!!A?.changed?.(),i=STEPS.findIndex(x=>x[0]===st.step),set=(k,t)=>q(`[data-note=${k}]`).forEach(e=>{if(e.textContent!==t)e.textContent=t}),how=n?(ch?'Changes not saved':'Saved'):'Not saved yet';
  root.classList.toggle('home',home);root.classList.toggle('kbnear',st.step==='melody');q('[data-sv=quick]').forEach(b=>b.classList.toggle('on',st.step==='save'));set('svn',n||'No name yet');set('svs',how);set('home',`${n||s.genre+', no name yet'}. ${s.bpm} BPM. You go to step ${i+1}, ${NAME[st.step]}.`);q('[data-sum=save]').forEach(e=>{const t=(n?n+' · ':'')+how;if(e.textContent!==t)e.textContent=t})}
 if(HR&&!s.mx?.drums?.solo)HR='';else if(HR&&HRN!==P().band().length)hear(HR);q('[data-hear]').forEach(b=>{const o=b.dataset.hear===HR;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)});
 /* one-line summaries (small screens) */
 const tx=id=>{const o=src(id);return o?.selectedOptions?.[0]?.textContent.trim()||''},w=(k,t)=>q(`[data-sum="${k}"]`).forEach(e=>{if(e.textContent!==t)e.textContent=t});
 const cur=k=>tries(k).find(t=>t.on)?.l||'';w('groove',[s.dmute?'off':tx('kit'),cur('groove')||'Your own beat',s.bpm+' BPM'].join(' · '));w('bass',on('bass')?[tx('#snd-bass'),cur('bass')].join(' · '):'off');w('comp',[tx('prog'),...cp.filter(on).map(id=>nm[id])].join(' · '));w('melody',on('harp')?[tx('#snd-harp'),roll('harp').length?'own notes':cur('melody')].join(' · '):'off');w('song',s.arr?.length?`${s.arr.length} parts · ${P().songBars()} bars`:'not made yet');
 guide()}

function taps(){const m=MEL.some(x=>x[0]===st.mel)?st.mel:'try',s=S(),run=$('sqRun')?.getAttribute('aria-pressed')==='true',live={try:!!(s.band&&s.bon.harp)&&!roll('harp').length,play:!!(s.band&&s.bon.harp)&&!!roll('harp').length,loop:!!(s.kl?.on&&s.kl.ev?.length),seq:run};
 q('[data-mel]').forEach(b=>{const k=b.dataset.mel,o=k===m;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o);const t=MEL.find(x=>x[0]===k)[1]+(live[k]?' ♪':'');if(b.textContent!==t)b.textContent=t;b.title=live[k]?'This one plays now':''});q('[data-melp]').forEach(e=>e.hidden=!e.dataset.melp.split(' ').includes(m));
 q('[data-tap]').forEach(b=>{const o=$(b.dataset.tap);if(!o){b.disabled=true;return}if(b.textContent!==o.textContent)b.textContent=o.textContent;b.disabled=o.disabled;b.title=o.title;const on=o.classList.contains('on');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 q('[data-same]').forEach(e=>{let x=$(e.dataset.same)?.textContent||'';if(run)x=x.replace(/\. Press Run sequencer$/,'. The sequencer plays');if(e.textContent!==x)e.textContent=x});q('[data-w=toseq],[data-w=sqcopy]').forEach(b=>b.disabled=!s.kl?.ev?.length);
 const r=$('rollRec')?.classList.contains('on');q('[data-w=rec]').forEach(b=>{const x=r?'■ Stop recording':'● Play it myself';if(b.textContent!==x)b.textContent=x;b.classList.toggle('on',!!r)})}
/* the keyboard loop moves into the steps, and the sequencer takes over from it */
function loopToSeq(){const was=S().kl?.on;st.mel='seq';put();if(was)$('kbLoopOn')?.click();$('sqKl')?.click();if(!/^Copied/.test($('sqMsg')?.textContent||'')){if(was)$('kbLoopOn')?.click()}else{if($('sqRun')?.getAttribute('aria-pressed')!=='true')$('sqRun')?.click();play();say('The sequencer plays your loop now, and the keyboard loop rests. Open the steps to change notes.',1)}sync()}
function drawRoll(){const c=q('.wf-roll')[0];if(!c)return;c.hidden=!roll('harp').length;if(!c.clientWidth)return;const N=roll('harp'),bl=A().BL(),W=c.clientWidth,H=c.clientHeight||150,d=Math.min(2,devicePixelRatio||1),sig=[W,bl,JSON.stringify(N)].join();if(c._s===sig)return;c._s=sig;c.width=W*d;c.height=H*d;const x=c.getContext('2d');x.scale(d,d);
 const n=(P().notes?.len(N)||4)*bl,X=s=>Math.floor(s/16)*bl+s%16;for(let i=0;i<=n;i+=4){x.fillStyle=i%bl?'rgba(255,255,255,.08)':'rgba(255,255,255,.28)';x.fillRect(i/n*W,0,1,H)}if(!N.length)return;const lo=Math.min(...N.map(a=>a.m))-2,hi=Math.max(...N.map(a=>a.m))+2;x.fillStyle='#b98cff';for(const a of N)x.fillRect(X(a.s)/n*W,H-(a.m-lo+1)/(hi-lo+1)*H,Math.max(3,a.d/n*W-2),Math.max(4,H/(hi-lo+1)-1))}

function mixer(s,nm){const L=[['drums','Drums','#dvol','groove'],...P().band().filter(b=>s.band&&s.bon[b.id]).map(b=>[b.id,b.n,'#bvol-'+b.id,stepOf(b.id)]),['master','Master','#master','master']];
 setHTML(q('.wf-mx')[0],'mx',L.map(([id,n,v,k])=>`<div class="wf-st wf-${k}"><b title="${esc(n)}">${esc(n)}</b><input type="range" class="wf-v" data-pr="${v}" aria-label="${esc(n)} level"><small data-pv="${v}"></small>${id==='master'?'':`<button type="button" class="wf-ms" data-mu="${id}" aria-label="Mute ${esc(n)}" title="Mute">M</button><button type="button" class="wf-ms" data-psolo="${id}" aria-label="Solo ${esc(n)}" title="Solo">S</button>`}</div>`).join(''));
 q('[data-mu]').forEach(b=>{const m=!!s.mx?.[b.dataset.mu]?.mute;b.classList.toggle('on',m);b.setAttribute('aria-pressed',m)});
 q('.wf-mx input[data-pr]').forEach(e=>{const o=src(e.dataset.pr);if(o&&!e._drag){e.min=o.min;e.max=o.max;e.value=o.value}});q('.wf-mx [data-pv]').forEach(e=>{const o=src(e.dataset.pv);if(o)e.textContent=o.value})}

/* the song step: every part plays the same groove; its theme (A, B or C) gives the chords, and Bass, Comp and Melody can rest */
const TNAME={A:'Verse',B:'Chorus',C:'Bridge'},SPARTS=[['bass','Bass'],['comp','Comp'],['melody','Melody']];
/* the drums of one part: as step 1, another real drummer or beat, your own steps, or no drums */
function drSel(x,i){const D=P().partDrums?.(i);if(!D)return '';if(D.led)return '<small class="wf-dr">The drum machine plays</small>';
 const now=!x.dr?'':x.dr==='l'?'l:'+x.loop:x.dr,o=(v,l)=>`<option value="${v}"${v===now?' selected':''}>${esc(l)}</option>`,gr=(l,h)=>h?`<optgroup label="${l}">${h}</optgroup>`:'';
 return `<div class="wf-dr"><span>Drums</span><button type="button" data-sdraw="${i}" title="Click in your own drum beat for this part">Draw…</button><select data-sdr="${i}" aria-label="Drums in ${esc(x.name)}" title="What the drums play in this part">${o('','As step 1')}${gr('Real drummer',D.real.map(g=>o(g.v,g.l)).join(''))}${gr('Variations of your beat',D.beats.map(b=>o(b.v,b.v==='b:std'?'The beat without the real drummer':b.l)).join(''))}${gr('Your own beats',D.loops.map(l=>o('l:'+l,'Beat in loop '+'ABCDEFGH'[l])).join(''))}${o('off','No drums')}</select></div>`}
function setDr(i,v){const x=S().arr?.[i];if(!x)return;remember('song');if(v.startsWith('l:')){x.l0??=x.loop;x.loop=+v.slice(2);x.dr='l'}else{if(x.l0!=null){x.loop=x.l0;delete x.l0}if(v)x.dr=v;else delete x.dr}songSave()}
function drawDr(i){const n=P().partDraw(i);if(n<0){say('All eight drum loops are in use. Choose one of your own beats in the list instead.',1);return}sync();goTo('drums');play();say(`Click in the steps for ${S().arr[i].name}. Only this beat plays while you draw, round and round. Press Play as song to hear it in the song.`)}
function songSave(){A().refresh();A().save();window.__arrRender?.();P().themesSync?.();sync()}
function setLead(on){remember('groove');if(on)S().glead=true;else delete S().glead;A().refresh();A().save();say(on?'The groove leads. Pick a genre or style to try other bands on it: the drums, tempo and swing stay.':'The genre is in charge again: picking one brings its own beat and tempo.',1);sync()}
function themeChords(t){const s=S(),k=t==='B'?'thB':'thC';if(s[k])return;const c=(P().themeProgs?.()||[]).filter(n=>n!==s.prog&&n!==s.thB&&n!==s.thC)[0];if(c)s[k]=c}
function songUi(s){const up=k=>!!s.band&&partsOf(k).some(id=>s.bon[id])||k==='melody'&&!!(s.kl?.on&&s.kl.ev?.length),a=s.arr||[],th=a.some(x=>x.th),opt=(L,v)=>L.map(o=>`<option${String(o)===String(v)?' selected':''}>${o}</option>`).join('');
 setHTML(q('.wf-blocks')[0],'song',a.length?a.map((x,i)=>x.th?`<div class="wf-sec th" style="--w:${x.bars}" data-k="${x.th}" data-i="${i}"><div class="wf-st1"><select data-sct="${i}" aria-label="Theme of ${esc(x.name)}">${opt(['A','B','C'],x.th)}</select><b>${esc(x.name)}</b><button type="button" data-delp="${i}" aria-label="Remove ${esc(x.name)}" title="Remove">✕</button></div><div class="wf-st2">${SPARTS.map(([k,l])=>`<button type="button" data-sup="${i}:${k}" class="${x.off?.includes(k)?'':up(k)?'on':'na'}" aria-pressed="${!x.off?.includes(k)}" title="${x.off?.includes(k)?`${l} rests in this part`:up(k)?`${l} plays in this part`:`${l} is off in its own step. Switch it on there to hear it here`}">${l}</button>`).join('')}</div>${drSel(x,i)}<div class="wf-st1"><button type="button" data-smv="${i}:-1" aria-label="Move ${esc(x.name)} earlier"${i?'':' disabled'}>◀</button><select data-sbars="${i}" aria-label="Bars in ${esc(x.name)}">${opt([...new Set([1,2,4,8,12,16,x.bars])].sort((p,r)=>p-r),x.bars)}</select><small>bars</small><button type="button" data-smv="${i}:1" aria-label="Move ${esc(x.name)} later"${i<a.length-1?'':' disabled'}>▶</button></div></div>`
  :`<div class="wf-sec" style="--w:${x.bars}" data-i="${i}" data-k="${/chorus/i.test(x.name)?'c':/verse/i.test(x.name)?'v':'o'}"><b>${esc(x.name)}</b><small>${x.bars} bars · loop ${'ABCDEFGH'[x.loop]}</small>${drSel(x,i)}<button type="button" data-delp="${i}" aria-label="Remove ${esc(x.name)}" title="Remove">✕</button></div>`).join(''):'<p class="wf-note">No parts yet. Your groove plays round and round. Make a song from it: the same groove all the way, and the parts change chords and who plays.</p>');
 q('.wf-thr').forEach(e=>e.hidden=!th);const n=a.reduce((m,x)=>m+x.bars,0);q('[data-note=song]').forEach(e=>e.textContent=n?`${n} bars, about ${Math.floor(n*A().BL()/4*60/s.bpm/60)} min ${Math.round(n*A().BL()/4*60/s.bpm%60)} s`:'');
 const b=q('[data-w=songplay]')[0],on=!!(s.song&&s.useArr);if(b){b.classList.toggle('on',on);b.textContent=on?'Playing as song':'Play as song';b.disabled=!a.length}q('[data-w=mk]').forEach(e=>e.textContent=a.length?'Make a new song from my groove':'Make a song from my groove')}
function makeSong(){const s=S(),l=s.cur;remember('song');s.glead=true;themeChords('B');themeChords('C');const n=A().prog().length||4,L=n>=8?Math.min(16,n):8;
 s.arr=[['Intro','A',4,'1',['comp','melody']],['Verse','A',L,'1',['melody']],['Chorus','B',L,'3'],['Verse','A',L,'1'],['Chorus','B',L,'3'],['Bridge','C',L,'1',['comp']],['Chorus','B',L,'3'],['Outro','A',4,'1',['melody']]].map(([name,th,bars,bv,off])=>({name,loop:l,bars,bv,th,...(off?{off}:{})}));
 songSave();if(!(s.song&&s.useArr)||!P().playing())src('#arrPlay')&&(s.song=false,src('#arrPlay').click());sync();say('Your groove plays all the way through. A, B and C have their own chords, and each part shows who plays: press Bass, Comp or Melody to let it rest.',1)}

/* ---------- guide ---------- */
const TXT={groove:'Pick a genre, then press ▶ Try on the beats until you nod along. A real drummer swings the most. Then press Next.',
 bass:'Press ▶ Try on the bass lines until one fits your drums, then choose its sound. + Bass plays only the two together.',
 comp:'Choose who plays, then press ▶ Try. One guitar or keys is often enough. The chords are below.',
 melody:'Choose how to make it: try a ready melody, play your own, record a loop or build it in steps. Or press Next without one.',
 song:'Press Make a song from my groove: verse, chorus and bridge from what you have built. Then choose the drums and who plays in each part.',
 save:'Press Save and give the song a name.'};
const NEWT={groove:'New song: only the drums play. Pick a genre, then press ▶ Try on the beats until you nod along. Then press Next: your drums stay.',
 bass:'The drums keep playing. Press ▶ Try on a bass line to add the bass. Nothing else plays yet.',
 comp:'Now one rhythm part on top. Choose guitar or keys, then press ▶ Try.',
 melody:'Choose how to add a melody: try a ready one, play your own, record a loop or build it in steps. Or press Next without one.'};
let MSG='',msgT=0,show=0;
function say(t,hold){MSG=t;clearTimeout(msgT);if(hold)msgT=setTimeout(()=>{MSG='';guide()},9000);guide()}
function guide(){if(!root)return;const i=STEPS.findIndex(x=>x[0]===st.step),g=s=>root.querySelector(s);
 g('.wf-gt').textContent=`Step ${i+1} of 6: ${NAME[st.step]}`;const L=kept().map(k=>NAME[k]);
 g('.wf-gm').textContent=MSG||(G0?`You are trying ${G0.name}.${L.length?` ${L.join(', ')} stayed as ${L.length>1||L[0]==='Drums'?'they were':'it was'}.`:' Nothing was locked, so everything followed.'}`:(building(st.step)||st.build?.length===3&&st.step==='groove'?NEWT:TXT)[st.step]);
 g('[data-w=keepg]').hidden=g('[data-w=backg]').hidden=!G0;g('[data-w=prev]').textContent=i?'◀ Back':'◀ Start page';const n=g('[data-w=next]');n.hidden=i===5;if(i<5)n.textContent=`Next: ${STEPS[i+1][1]} ▶`;
 {const box=COL[st.step],b=box.querySelector(':scope>.wf-b');if(TOOL.parentElement!==box)box.insertBefore(TOOL,b);TOOL.hidden=st.step==='save';const no=['groove','bass','comp'].indexOf(st.step);TOOL.querySelectorAll('[data-hear]').forEach(e=>{const j=['groove','bass','comp'].indexOf(e.dataset.hear);e.hidden=no>=0&&j>no&&e.dataset.hear!==HR})}
 const sh=TOOL.querySelector('[data-w=show]');sh.textContent=show?'■ Stop showing':'▶ Show me';sh.classList.toggle('on',!!show)}
/* the keyboard plays the instrument of the step you go to, unless you picked a synth for it: then it keeps the synth */
const KBS={bass:'bass',melody:'lead'};
function step(k,lockIt){const i=STEPS.findIndex(x=>x[0]===st.step);if(lockIt&&LOCKABLE.includes(st.step)&&!building(st.step)){delete BACK[st.step];st.lock[st.step]=1}const mv=st.step!==k;if(mv)MSG='';st.step=k;enter(false);put();if(mv)hearStep();setTimeout(()=>COL[k]?.scrollIntoView({block:'nearest'}),0);
 const kb=$('syKbSnd'),want=k==='comp'?({gtr:'guitar',ep:'piano',vox:'choir'})[role(st.comp)]:KBS[k];if(kb&&want&&kb.value!==want&&['lead','piano','guitar','bass','choir'].includes(kb.value))setSel(kb,want);sync()}

/* Show me: tries a few things in this step, says what it does, then puts yours back */
const wait=(ms,id)=>new Promise((ok,no)=>setTimeout(()=>show===id?ok():no(0),ms));
function stopShow(){if(show){show=0;guide()}}
async function showMe(){if(show){show=0;return}const id=show=Date.now(),k=st.step;if(k==='melody'){st.mel='try';put();sync()}let was=null,n=clone(st.lock);
 const undo=()=>{if(was){st.lock=n;P().put(was,false);was=null;delete BACK[k];sync()}};
 try{was=clone(S());const hadBack=BACK[k];delete st.lock[k];
  if(k==='song'){say('A song is your loop in an order. I make a verse and a chorus from what you have.');if(!S().arr?.length)makeSong();clearTimeout(msgT);await wait(5000,id);say('Each block is a part. ✕ removes one, + Add part adds one. The band plays the verse calmer and the chorus fuller.');await wait(6000,id)}
  else{play();say(`This is how it sounds now. Listen for a moment.`);await wait(4500,id);const T=tries(k).filter(t=>t.id&&!t.on&&!/^(b:(rand|gen)|p:style|new)$/.test(t.id)),pick=[T[0],T[Math.floor(T.length/3)],T[Math.floor(T.length*2/3)]].filter((t,i,a)=>t&&a.indexOf(t)===i);
   for(const t of pick){say(`Now I press Try on "${t.l}". Only the ${NAME[k].toLowerCase()} change${k==='groove'?'':'s'}.`);doTry(k,t.id);clearTimeout(msgT);await wait(6000,id)}
   if(hadBack)BACK[k]=hadBack}
  say('Now I put yours back. Press Try on the ones you liked, then Keep this and Next.');undo();if(show===id)show=0;clearTimeout(msgT);msgT=setTimeout(()=>{MSG='';guide()},8000);guide()}
 catch(e){undo();if(show===id)show=0;MSG='';guide();if(e)console.warn('Show me',e)}}

/* ---------- Start from…, layouts ---------- */
function closePops(){root?.querySelectorAll('.wf-pop').forEach(p=>{p.hidden=true;p.previousElementSibling?.setAttribute('aria-expanded','false')})}
function openPop(k){const p=root.querySelector(`[data-pop=${k}]`),o=p.hidden;closePops();if(!o)return;
 if(k==='start'){const by={};SONGS.forEach((r,i)=>(by[r[1]]=by[r[1]]||[]).push([r[0],i]));const L=LOCKABLE.filter(locked).map(x=>NAME[x]);
  p.innerHTML=`<p>${L.length?`Locked and left alone: ${L.join(', ')}.`:'Nothing is locked, so everything is replaced. Ctrl+Z brings it back.'}</p><button type="button" data-sf="good"><b>The good start</b><small>Real drummer, recorded bass and a sparse comp, ready to play or solo over</small></button>${P().earlier?.()?'<button type="button" data-sf="old"><b>My earlier settings</b><small>Swaps what you have now with what you had before. Choose it again to swap back</small></button>':''}<button type="button" data-sf="empty"><b>Empty beat</b><small>No drum hits. Build your own in the grid</small></button><button type="button" data-sf="genre"><b>A genre</b><small>Beat, chords, players and sounds that belong together. Choose it at the top</small></button><button type="button" data-sf="open"><b>A song I saved</b><small>The songs you saved, by name</small></button><button type="button" data-sf="new"><b>New song</b><small>Everything from the start. Asks you to save first</small></button><h4>Song examples: about 30 seconds, with verse, chorus and melody</h4><div class="wf-ex">${Object.keys(by).sort().map(g=>`<div><i>${esc(g)}</i>${by[g].map(([n,i])=>`<button type="button" data-ex="${i}">${esc(n)}</button>`).join('')}</div>`).join('')}</div>`}
 else{const l=layouts(),n=Object.keys(l);p.innerHTML=`<p>⧉ on any panel makes it a window you can move and resize. A layout remembers which windows are open and where.</p>${n.map(x=>`<div class="wf-lr"><button type="button" data-ly="${esc(x)}"><b>${esc(x)}</b></button><button type="button" data-lyx="${esc(x)}" aria-label="Delete layout ${esc(x)}" title="Delete">✕</button></div>`).join('')}<div class="wf-lr"><input type="text" maxlength="30" placeholder="Name, e.g. My studio" aria-label="Name of the layout"><button type="button" class="btn" data-lys="1">Save this layout</button></div><button type="button" data-ly0="1"><b>Put all windows back</b></button>`}
 p.hidden=false;p.previousElementSibling.setAttribute('aria-expanded','true');placePop(p)}
/* a menu lines up with its button, but never leaves the window: on a narrow window the buttons sit at the left (Dary, Dec 22: "kan inte läsa") */
function placePop(p){p.style.right='';p.style.maxHeight='';const w=document.documentElement.clientWidth,r=p.getBoundingClientRect(),dx=r.left<8?8-r.left:r.right>w-8?w-8-r.right:0;if(dx)p.style.right=-dx+'px';p.style.maxHeight=Math.max(220,Math.min(innerHeight*.6,innerHeight-r.top-12))+'px'}
window.addEventListener('resize',()=>root?.querySelectorAll('.wf-pop:not([hidden])').forEach(placePop));
const layouts=()=>{try{return JSON.parse(localStorage.getItem('pulse16layouts')||'{}')}catch(e){return {}}};
function saveLayout(n){const F=window.__p16float,l=layouts(),pos={};F.on().forEach(k=>{pos[k]=localStorage.getItem('pulse16fl-'+k)});l[n]={open:F.on(),pos};localStorage.setItem('pulse16layouts',JSON.stringify(l))}
function loadLayout(o){const F=window.__p16float;F.on().forEach(k=>F.close(k));if(o){for(const k in o.pos)if(o.pos[k])localStorage.setItem('pulse16fl-'+k,o.pos[k]);const has=F.keys();o.open.filter(k=>has.includes(k)).forEach(k=>F.open(k))}dockKb(active());sync()}

/* a window opens below the guide the first time, so it never covers Next and the menus; after that it opens where you left it */
function firstPlace(k,x,w){const ls='pulse16fl-'+k;if(localStorage.getItem(ls))return;const y=Math.max(60,root.querySelector('.wf-guide').getBoundingClientRect().bottom+12+30*(window.__p16float.on().length%5));localStorage.setItem(ls,JSON.stringify({x:Math.round(Math.max(8,Math.min(innerWidth-w-20,x))),y:Math.round(y),w:Math.round(w),h:0}))}
/* the big panels, from the More line: they open as a window on top, so you stay in the workflow */
function goTo(t){const F=window.__p16float;if(t==='timeline'){window.__timeline?.toggle();return}
 if(t.startsWith('fx:')){window.__fxFor?.(t.slice(3));return}
 if(t.startsWith('notes:')){window.__notes?.open();return}if(t.startsWith('roll:')){setSel($('rollPart'),t.slice(5));t='roll'}if(t==='song')t='z1';
 if(t==='drum machine')t=[...document.querySelectorAll('[data-mod]')].find(m=>/^Drum machine/.test(m.querySelector('.mh')?.textContent.trim()||''))?.dataset.mod;
 if(t&&F.keys().includes(t)){document.querySelector(`[data-mod="${t}"]`)?.classList.remove('winoff','closed');firstPlace(t,innerWidth*.3+60*F.on().length,Math.min(1000,innerWidth-40));F.open(t)}}

function wire(){
 const inWf=e=>e.target.closest?.('.wf,.wf-col');
 document.addEventListener('click',e=>{if(!e.target.closest?.('.wf-menu'))closePops();if(!inWf(e))return;const b=e.target.closest('button');if(!b)return;const d=b.dataset,k=b.closest('[data-wf]')?.dataset.wf;
  if(show&&d.w!=='show'){show=0;return}
  if(d.hear!=null){hear(d.hear);play();sync();return}
  if(d.from){setFrom(d.from);return}
  if(d.lock){if(locked(d.lock))delete st.lock[d.lock];else{st.lock[d.lock]=1;delete BACK[d.lock]}put();sync();return}
  if(d.open){step(d.open);return}
  if(d.try){doTry(d.try,d.id);return}
  if(d.keep){keep(d.keep);return}if(d.back){back(d.back);return}
  if(d.rs){change(k,()=>document.querySelector(`#players [data-rsyn="${d.rs}"][data-v="${d.v}"]`)?.click());return}
  if(d.sw){change('comp',()=>partOn(d.sw,!(S().band&&S().bon[d.sw])));picked('comp');st.comp=d.sw;put();later();return}
  if(d.cp){st.comp=d.cp;put();step('comp');return}
  if(d.st){const [i,j]=d.st.split(':').map(Number);change('groove',()=>{const rd=$('rdrum'),s=S();if(rd&&rd.value!=='off'&&rd.value!=='auto')setSel(rd,'off');const c=document.querySelector(`#grid [data-t="${i}"][data-s="${j}"]`);if(c)c.click();else{s.pat[i][j]=(s.pat[i][j]+1)%3;A().drawDrums();A().save()}});return}
  if(d.hit){A().ctx();A().trig(+d.hit,A().ctx().currentTime+.01,1);return}
  if(d.mu){P().mx(d.mu,'mute',!S().mx?.[d.mu]?.mute);sync();return}
  if(d.sup){const [i,k]=d.sup.split(':'),x=S().arr[+i];if(!x)return;const o=new Set(x.off||[]);o.has(k)?o.delete(k):o.add(k);x.off=[...o];if(!x.off.length)delete x.off;songSave();return}
  if(d.smv){const [i,j]=d.smv.split(':').map(Number),a=S().arr;if(a[i]&&a[i+j])[a[i],a[i+j]]=[a[i+j],a[i]];songSave();return}
  if(d.sdraw){drawDr(+d.sdraw);return}
  if(d.delp!=null){S().arr.splice(+d.delp,1);A().save();window.__arrRender?.();sync();return}
  if(d.go){goTo(d.go);return}
  if(d.ex!=null){closePops();const n=SONGS[+d.ex][0];guarded(()=>window.__ideasUse?.song(+d.ex),n);return}
  if(d.sf){closePops();if(d.sf==='open')window.__saveAs?.songs();else if(d.sf==='new')window.__saveAs?.newSong();else if(d.sf==='old'){st.lock={};BACK={};G0=null;put();P().swapEarlier();sync();say('Your earlier settings are back. Choose the same thing again to swap back.',1)}else if(d.sf==='good'){guarded(()=>setSel($('preset'),P().startGenre),P().startGenre)&&play()}else if(d.sf==='genre'){step('groove');q('.wf-groove [data-px=pgroup]')[0]?.focus();say('Choose a genre in the Drums step. It changes the steps that are not locked.',1)}else guarded(()=>setSel($('preset'),'Empty'),'an empty beat');return}
  if(d.ly){loadLayout(layouts()[d.ly]);closePops();return}if(d.lyx){const l=layouts();delete l[d.lyx];localStorage.setItem('pulse16layouts',JSON.stringify(l));closePops();openPop('lay');return}
  if(d.lys){const n=b.previousElementSibling.value.trim()||'My studio';saveLayout(n);closePops();say(`Layout "${n}" saved.`,1);return}if(d.ly0){loadLayout(null);closePops();return}
  if(d.home){if(d.home==='build')window.__saveAs?.build();else if(d.home==='open')window.__saveAs?.songs();else{enter(false);step(st.step)}return}
  if(d.mel){st.mel=d.mel;put();if(st.step!=='melody')step('melody');else sync();return}
  if(d.tap){$(d.tap)?.click();taps();return}
  if(d.sv){window.__saveAs?.[d.sv]();return}
  switch(d.w){case 'toseq':case 'sqcopy':loopToSeq();break;case 'more':{const m=root.querySelector('.wf-more2');m.hidden=!m.hidden;b.setAttribute('aria-expanded',!m.hidden);break}
   case 'start':case 'lay':openPop(d.w);break;case 'show':showMe();break;case 'prev':{const i=STEPS.findIndex(x=>x[0]===st.step);if(i)step(STEPS[i-1][0]);else{enter(true);sync()}break}
   case 'next':{const i=STEPS.findIndex(x=>x[0]===st.step);if(i<5)step(STEPS[i+1][0],true);break}
   case 'keepg':G0=null;sync();break;case 'backg':{const g=G0;G0=null;BACK={};P().put(g.was);sync();break}
   case 'nextg':{const o=optsOf($('preset')).filter(x=>x.v!=='Empty'),bl=A().BL();let i=o.findIndex(x=>x.v===S().genre);const g=o[(i+1)%o.length];void bl;guarded(()=>setSel($('preset'),g.v),g.v)&&play();break}
   case 'kall':st.kall=st.kall?0:1;put();sync();break;case 'mix':$('mixBtn')?.click();break;case 'mk':makeSong();break;case 'glead':setLead(!lead());break;case 'addp':{const a=S().arr||[],v=a.find(x=>x.th);if(v){a.splice(/outro/i.test(a[a.length-1].name)?a.length-1:a.length,0,{name:'Verse',loop:v.loop,bars:a.find(x=>x.th==='A'&&x.bars>4)?.bars||8,bv:'1',th:'A'});songSave()}else{$('arrAdd')?.click();sync()}break}case 'songplay':MSG='';$('arrPlay')?.click();sync();break;
   case 'rec':if($('rollRec')?.classList.contains('on')){$('rollRec').click();MSG='';sync();break}change('melody',()=>{partOn('harp',true);picked('melody');setSel($('rollPart'),'harp');const kb=$('syKbSnd');if(kb&&kb.value!=='lead')setSel(kb,'lead');$('rollRec')?.click();play()});sync();say('Play on the keyboard now. The notes land in the melody. Press Stop recording when you are done.');break}});
 document.addEventListener('change',e=>{const el=e.target,d=el.dataset;if(!inWf(e))return;if(d.sdr){setDr(+d.sdr,el.value);return}if(!(d.sct||d.sbars))return;const x=S().arr?.[+(d.sct||d.sbars)];if(!x)return;if(d.sct){x.th=el.value;if(/^(Verse|Chorus|Bridge)$/.test(x.name))x.name=TNAME[x.th];if(x.th!=='A')themeChords(x.th)}else x.bars=+el.value;songSave()});
 document.addEventListener('change',e=>{const el=e.target;if(!inWf(e)||!el.dataset.px)return;const k=el.closest('[data-wf]')?.dataset.wf,v=el.value,go=()=>{setSel(src(el.dataset.px),v);if(building(k)&&/^#snd-/.test(el.dataset.px)){partOn(el.dataset.px.slice(5),true);picked(k)}};k&&!/^(pg(roup|enre)$|syKb|kbLoop|sqKl)/.test(el.dataset.px)?change(k,go):go()});
 document.addEventListener('input',e=>{const el=e.target;if(!inWf(e)||!el.dataset.pr)return;const o=src(el.dataset.pr);if(!o)return;el._drag=1;const k=el.closest('[data-wf]')?.dataset.wf;if(k&&LOCKABLE.includes(k))remember(k);o.value=el.value;o.dispatchEvent(new Event('input',{bubbles:true}));later()});
 document.addEventListener('change',e=>{const el=e.target;if(!inWf(e)||!el.dataset.pr)return;el._drag=0;src(el.dataset.pr)?.dispatchEvent(new Event('change',{bubbles:true}));later()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closePops()});
 document.addEventListener('click',e=>{const b=e.target.closest?.('.wf-cols .zfl,.wf-bot .zfl');if(!b)return;const c=b.closest('.wf-col,.mod'),k=c?.dataset.mod||(c?.dataset.wf?'wf-'+c.dataset.wf:'wf-mixer'),r=c.getBoundingClientRect();firstPlace(k,r.left+30,Math.min(r.width+20,900))},true);
 /* the Genre list at the top: in this view locked steps stay. In every other view a genre is the whole sound, as always */
 let pre=null;const ps=$('preset');
 window.addEventListener('change',e=>{if(e.target!==ps||guarding)return;pre=active()?{was:clone(S()),bl:A().BL(),L:kept()}:lead()?{was:clone(S()),bl:A().BL(),L:['groove']}:null},true);
 ps.addEventListener('change',()=>{if(guarding)return;if(!pre){if(S().wpin){delete S().wpin;A().refresh();A().save()}held(ps.value,[]);return}const x=pre;pre=null;after(x.was,x.bl,x.L,ps.value)});
 {let ps2=null;const sy=$('style');window.addEventListener('change',e=>{if(e.target===sy&&!guarding)ps2=lead()?{was:clone(S()),bl:A().BL()}:null},true);sy?.addEventListener('change',()=>{const x=ps2;ps2=null;if(x&&!guarding)after(x.was,x.bl,['groove'],sy.value)})}
 $('style')?.addEventListener('change',()=>{if(!guarding&&!lead()&&S().wpin){delete S().wpin;A().refresh();A().save()}});
 for(const t of ['change','click','input'])document.addEventListener(t,later,{passive:true});
 let lb=-1,ls=-1;setInterval(()=>{if(document.hidden||!(active()||Object.values(COL).some(c=>c.classList.contains('floated'))))return;const p=P().pos();const s=p?p.step:-1,b=p?p.bar:-1;if(s===ls&&b===lb)return;ls=s;
  q('.wf-s.now').forEach(x=>x.classList.remove('now'));if(s>=0)q('.wf-r').forEach(r=>r.children[s+1]?.classList.add('now'));
  if(b!==lb){lb=b;{const a=S().arr||[],tot=a.reduce((m,x)=>m+x.bars,0);let c=-1;if(b>=0&&tot&&S().song&&S().useArr){let i=b%tot;c=a.findIndex(x=>(i-=x.bars)<0)}q('.wf-sec').forEach(e=>e.classList.toggle('now',+e.dataset.i===c))}const n=A().prog().length||1;q('.wf-ch span').forEach((c,i)=>c.classList.toggle('now',b>=0&&i===b%n))}},60);
 setInterval(()=>{if(!document.hidden&&active()&&st.step==='melody')taps()},250);
 setInterval(()=>{if(!document.hidden){if(active())dockKb(true);sync()}},1500)}

let n=0;(function boot(){if(window.__p16float&&window.__addTab&&window.__p16ideasApi&&window.__p16?.put&&document.querySelector('.flow3')){try{build()}catch(e){console.warn('Workflow view',e)}return}if(n++<200)setTimeout(boot,100)})();
