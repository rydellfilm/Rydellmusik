/* The "+ Add part" window (Dary, Dec 26: "kan du göra en funktion där det går att addera noter till en midi utifrån valt nytt instrument").
   Pick an instrument, what it should play and where in the song: src/addpart.js writes the notes and the part is in the song at once, so every change is
   heard while the song plays. The notes are shown against the rest of the song: click to add one, drag to move it. H (song.js HOST) plays and keeps the parts. */
import {mkWin} from './polish.js';
import {keyLabels} from './synth.js';
import {readSong,writePart,toNotes,fromNotes,profile,barsOf,tuneOf,STYLES,AMOUNT,chordLabel} from './addpart.js';
import './addpart.css';
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LEN=[['4','Whole bar'],['2','Half note'],['1','Quarter note'],['0.5','Eighth note'],['0.25','Sixteenth']],HR=9,TOP=20;
const WHERE=[['all','The whole song'],['full','The full parts (choruses)'],['thin','The quiet parts'],['half','The second half'],['key','From the key change on'],['bars','Bars I choose']];
const BLACK=new Set([1,3,6,8,10]),NM=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'],nn=m=>NM[m%12]+(Math.floor(m/12)-1);

const DEF={style:'double',amount:2,where:'all',from:1,to:9999,seed:1,tune:-1,oct:0};

/* the list of instruments for a song's part, and where a part with the picked one is played. Also used by the Timeline */
export function instPicker(H){
 /* every recorded instrument, sorted as in the All instruments window, then your own and (picked by hand) the synths */
 function options(){const T=window.__sndlist?.tree?.()||[],out=[];
  for(const [g,cs] of T){if(!/^(Recorded|Your own)$/.test(g))continue;for(const [c,L] of cs){const two=x=>x.k==='rec'&&L.some(y=>y!==x&&y.nm===x.nm&&(H.orch().includes(x.n)?y.role==='harp'&&x.role!=='harp':y.role==='ep'&&x.role!=='ep')),l=L.filter(x=>(x.k==='rec'||x.k==='mine'&&!x.one)&&!two(x)); /* the same recording among the keys and among the leads: once is enough here */if(l.length)out.push(`<optgroup label="${esc(c)}">${l.map(x=>`<option value="${esc(x.k==='mine'?'ep|Mine: '+x.n:x.role+'|'+x.n)}">${esc(x.nm)}</option>`).join('')}</optgroup>`)}}
  out.push(`<optgroup label="Synths">${H.synths().map(([v,l])=>`<option value="syn|${esc(v)}">${esc(l)}</option>`).join('')}</optgroup>`);return out.join('')}
 /* where a part with this instrument is played: an orchestra instrument has a player of its own, others use a band player that is free when there is one */
 function place(P,v){const [r,...x]=v.split('|'),n=x.join('|');if(r==='syn')return {slot:n};if(r==='harp'&&H.orch().includes(n))return {slot:'orch',inst:n};
  const used=new Set(H.song().parts.filter(p=>p!==P&&p.slot!=='off').map(p=>p.slot==='choir'?'vox':p.slot)),two={gtr:['gtr','gtrb'],harp:['harp','harpb']}[r]||[r],s=two.find(k=>!used.has(k))||two[0];return {slot:r==='vox'?'choir':s,snd:n}}
 const value=P=>(P.slot==='orch'?'harp|'+P.inst:H.synths().some(s=>s[0]===P.slot)?'syn|'+P.slot:({gtrb:'gtr',harpb:'harp',choir:'vox',aahs:'vox',oohs:'vox',solo:'vox'}[P.slot]||P.slot)+'|'+(P.snd||$('snd-'+({choir:'vox',aahs:'vox',oohs:'vox',solo:'vox'}[P.slot]||P.slot))?.value||''));
 return {options,place,value}}

export function initAddPart(H){
 let X=null,P=null,SG=null,S=null,o=null,pr=null,N=[],sel=-1,undo=[],v0=0,vb=8,mlo=48,mhi=84,drag=null,raf=0,alone=false,ghost=null,dirty=true,lastBar=-1,len='1',keysOn=false,cur=0,base=60,tapAt=0,wrote=[];
 const idx=()=>H.song()?.parts.indexOf(P)??-1,auto=()=>!!P?.added;
 const say=t=>{const e=$('apMsg');if(e)e.textContent=t||''};
 const {options,place:placeOf,value:valueOf}=instPicker(H),place=v=>placeOf(P,v),value=()=>P.add?.inst||valueOf(P);
 /* a volume to start from, so a new part is heard behind the song and not over it (measured in the app, Dec 26). A part that shares a player with another part shares its volume too */
 const startVol=()=>{const q=H.mate(P);if(q)return q.vol??100;return P.slot==='orch'?65:P.slot==='choir'?230:P.slot==='ep'?(pr.dec&&pr.poly<3?130:170):/^gtr/.test(P.slot)?75:/^(bass|harp)/.test(P.slot)?95:75};
 const setVol=v=>{H.vol(idx(),v);$('apVol').value=v;$('apVolL').textContent=v+'%'};
 const nameOfInst=()=>$('apInst')?.selectedOptions[0]?.textContent||value().split('|').slice(1).join('|');
 const prof=()=>{const [r,...n]=value().split('|');return profile(r==='syn'?(/bass/.test(n[0])?'bass':'ep'):r,n.join('|'))};
 const read=()=>{S=readSong(H.song(),{key:H.key(),tune:o.tune>=0&&H.song().parts[o.tune]&&H.song().parts[o.tune]!==P?o.tune:undefined})};

 /* ---------- the part in the song ---------- */
 function commit(keepUndo){if(!P.added)keep();sel=Math.min(sel,N.length-1);H.notes(idx(),toNotes(S,N));P.add={...o};dirty=true;info();if(!keepUndo)btns()}
 const mark=()=>{undo.push(JSON.stringify([N,o,cur]));if(undo.length>60)undo.shift();btns()};
 function write(fromUser=true){const had=o.hand;if(fromUser)mark();N=writePart(S,pr,o);if(o.oct)N.forEach(n=>n.m=Math.max(12,Math.min(115,n.m+12*o.oct)));o.hand=false;sel=-1;commit();fitPitch();
  const L=barsOf(S,o);say(!N.length&&o.style!=='own'?(L.some(Boolean)?'No notes came out of that. Try another way of playing, or a larger amount.':'No bars fit that choice in this song. Pick another place.'):o.style==='own'?'An empty part. Click in the picture to write your first note.':had?'New notes were written. Undo brings your own changes back.':'')}
 function edited(){o.hand=true;N.sort((a,b)=>a.b-b.b||a.m-b.m);commit()}
 function pickInst(v,first){const old=P.name,o0=pr,cur=o.inst;o.inst=v;P.add={...o};H.inst(idx(),place(v));P=H.song().parts[idx()]||P;pr=prof();P.program=pr.gm;if(auto()&&!o.volPicked)setVol(startVol());
  if(auto()){const base=($('apInst').value=v,nameOfInst());let nm=base,k=2;while(H.song().parts.some(p=>p!==P&&p.name===nm))nm=base+' '+k++;P.name=nm;$('apName').textContent=nm;H.named(P)}
  if(first||!o.hand&&auto()&&o.style!=='own'){if(first||!o.picked)o.style=pr.best[0];if(!o.amtPicked)o.amount=pr.amt||2;o.oct=0;styles();write(!first)}
  else if(N.length&&o0){/* your own notes stay; they only move by octaves when the new instrument cannot reach them */const mean=N.reduce((s,n)=>s+n.m,0)/N.length;let d=0;while(mean+d<pr.lo-2)d+=12;while(mean+d>pr.hi+2)d-=12;if(d){mark();N.forEach(n=>n.m+=d);commit();fitPitch();say(`The notes were moved ${Math.abs(d/12)} octave${Math.abs(d)>12?'s':''} ${d>0?'up':'down'}, to where this instrument plays.`)}else if(auto())commit()}}

 /* ---------- the window ---------- */
 function build(){X=mkWin({id:'apWin',title:'Add part',ls:'pulse16apwin',w0:960,dx:60,dy:70,parts:false,hint:'Click the picture to add a note, drag a note to move it, drag its right end to make it longer. Delete takes it away. Space plays and stops the song.'});
  X.body.innerHTML=`<div class="ap">
   <div class="ap-r"><label class="ap-f"><span>1. Instrument</span><select id="apInst"></select></label>
    <label class="ap-f apw"><span>2. What it plays</span><select id="apStyle"></select></label>
    <label class="ap-f apw"><span>How much</span><select id="apAmt">${AMOUNT.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label>
    <label class="ap-f apw"><span>3. Where</span><select id="apWhere"></select></label>
    <span class="ap-f apw" id="apBars"><span>From bar, to bar</span><span class="ap-n"><input type="number" id="apFrom" min="1" aria-label="From bar"><input type="number" id="apTo" min="1" aria-label="To bar"></span></span>
    <label class="ap-f apw" id="apTuneF" title="Harmony, answers and doubling follow this part. Change it when the app has picked the wrong one"><span>The tune is in</span><select id="apTune"></select></label></div>
   <div class="ap-r ap-p"><button type="button" class="btn y" id="apPlay"></button><label class="chk"><input type="checkbox" id="apAlone"> Only this part</label>
    <label class="ap-v"><span>Volume <b id="apVolL"></b></span><input type="range" id="apVol" min="0" max="250"></label>
    <span class="ap-g"><button type="button" class="btn sm apw" id="apNew" title="Write it again in another way">Another version</button><button type="button" class="btn sm" id="apDn" title="All notes one octave down">Octave −</button><button type="button" class="btn sm" id="apUp" title="All notes one octave up">Octave +</button><button type="button" class="btn sm" id="apUndo">Undo</button><button type="button" class="btn sm" id="apReset">Reset</button></span></div>
   <canvas id="apMap" class="ap-map" height="34" aria-label="The whole song: click to go to a place"></canvas>
   <div class="ap-r ap-t"><b id="apPos"></b><button type="button" class="btn sm" id="apL" aria-label="Earlier bars">◀</button><button type="button" class="btn sm" id="apR" aria-label="Later bars">▶</button><label class="ap-i"><span>Show</span><select id="apZoom"><option value="4">4 bars</option><option value="8">8 bars</option><option value="16">16 bars</option></select></label>
    <label class="ap-i"><span>New notes are</span><select id="apLen">${LEN.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label><button type="button" class="btn sm" id="apKeys" aria-pressed="false" title="Play notes in with the piano here, the computer keys, the app's Keyboard or a MIDI keyboard. Each note gets the length under New notes are">Write with the keyboard</button><button type="button" class="btn sm" id="apDel">Delete note</button><small><i class="k1"></i> this part <i class="k2"></i> the tune <i class="k3"></i> the others</small></div>
   <div class="ap-roll" id="apRollW"><canvas id="apRoll" tabindex="0" role="application" aria-label="Notes of this part. Arrow keys move the chosen note, Delete takes it away"></canvas></div>
   <div class="ap-kb" id="apKb" hidden><div class="ap-kc"><button type="button" class="btn sm" id="apKLo" title="Move the keys one octave down">Lower keys</button><button type="button" class="btn sm" id="apKHi" title="Move the keys one octave up">Higher keys</button><button type="button" class="btn sm" id="apRest" title="Leave a gap as long as the length under New notes are">Rest</button></div><div class="ap-pn" id="apPiano"></div></div>
   <p id="apMsg" class="ap-m" role="status"></p>
   <div class="ap-r"><small id="apInfo"></small><span class="ap-g ap-e"><button type="button" class="btn sm" id="apOrig">Back to the file's notes</button><button type="button" class="btn sm" id="apRm">Remove part</button><button type="button" class="btn y" id="apDone">Done</button></span></div></div>`;
  const on=(id,ev,f)=>$(id).addEventListener(ev,f);
  on('apInst','change',e=>pickInst(e.target.value));
  on('apStyle','change',e=>{o.style=e.target.value;o.picked=true;show();write();jump()});
  on('apAmt','change',e=>{o.amount=+e.target.value;o.amtPicked=true;write()});
  on('apWhere','change',e=>{o.where=e.target.value;if(o.where==='bars'){o.from=v0+1;o.to=Math.min(S.bars.length,v0+vb)}show();write();jump()});
  for(const k of ['From','To'])on('ap'+k,'change',()=>{const n=S.bars.length;let a=Math.max(1,Math.min(n,Math.round(+$('apFrom').value||1))),b=Math.max(1,Math.min(n,Math.round(+$('apTo').value||n)));if(a>b)k==='From'?b=a:a=b;o.from=a;o.to=b;$('apFrom').value=a;$('apTo').value=b;write();jump()});
  on('apTune','change',e=>{o.tune=+e.target.value;read();if(/harmony|double|answer|line/.test(o.style)&&auto())write();dirty=true});
  on('apNew','click',()=>{o.seed=(o.seed||1)+1;const was=JSON.stringify(N);mark();for(let k=0;k<6;k++){N=writePart(S,pr,o);if(o.oct)N.forEach(n=>n.m+=12*o.oct);if(JSON.stringify(N)!==was)break;o.seed++}const same=JSON.stringify(N)===was;o.hand=false;sel=-1;commit();say(same?'This way of playing has only one version for these chords. Try another choice under What it plays.':'Another version.')});
  const oct=d=>{if(!N.length)return;if(N.some(n=>n.m+d>115||n.m+d<12))return;mark();N.forEach(n=>n.m+=d);o.oct=(o.oct||0)+d/12;commit();fitPitch();const out=N.filter(n=>n.m<pr.lo-5||n.m>pr.hi+7).length;say(out>N.length/2?'Many notes are now outside where this instrument sounds its best.':'')};
  on('apDn','click',()=>oct(-12));on('apUp','click',()=>oct(12));
  on('apUndo','click',back);on('apReset','click',reset);on('apKeys','click',()=>keys(!keysOn));on('apKLo','click',()=>{base=Math.max(24,base-12);piano()});on('apKHi','click',()=>{base=Math.min(84,base+12);piano()});on('apRest','click',()=>{step(cur+lenOf(cur));$('apRoll').focus({preventScroll:true})});
  on('apPiano','pointerdown',e=>{const k=e.target.closest('[data-n]');if(!k||e.button)return;e.preventDefault();tap(+k.dataset.n)});
  for(const id of ['apLen','apZoom','apInst'])on(id,'change',()=>{if(keysOn)$('apRoll').focus({preventScroll:true})}); /* the letters play notes again after a choice in a list */on('apVol','input',e=>{o.volPicked=true;P.add={...o};H.vol(idx(),+e.target.value);$('apVolL').textContent=e.target.value+'%'});
  on('apAlone','change',e=>{alone=e.target.checked;H.alone(alone?P:null)});
  on('apPlay','click',toggle);
  on('apL','click',()=>go(v0-vb));on('apR','click',()=>go(v0+vb));on('apZoom','change',e=>{vb=+e.target.value;go(v0)});on('apLen','change',e=>{len=e.target.value;if(sel>=0){mark();N[sel].d=lenOf(N[sel].b);edited()}});
  on('apDel','click',del);on('apDone','click',()=>X.close());on('apRm','click',()=>{const p=P;H.del(idx());X.close();H.msg(`"${p.name}" was removed.`)});
  on('apOrig','click',()=>{if(!P.orig)return;mark();N=fromNotes(S,P.orig);sel=-1;H.notes(idx(),P.orig);delete P.orig;o.hand=false;dirty=true;btns();fitPitch();info();say('The part has the notes of the file again.')});
  const map=$('apMap');const mv=e=>{const r=map.getBoundingClientRect(),b=Math.floor((e.clientX-r.left)/r.width*S.bars.length);go(b-Math.floor(vb/2));if(H.playing())H.cue(secOf(S.bars[Math.max(0,Math.min(S.bars.length-1,b))].b))};
  map.addEventListener('click',mv);
  const R=$('apRoll');R.addEventListener('pointerdown',down);R.addEventListener('pointermove',move);R.addEventListener('pointerup',up);R.addEventListener('pointercancel',up);R.addEventListener('pointerleave',()=>{ghost=null;dirty=true});
  R.addEventListener('dblclick',e=>{const h=hit(e);if(h&&!h.made){sel=h.i;del()}});
  X.W.addEventListener('wheel',e=>{if(e.target===R&&Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();go(v0+Math.sign(e.deltaX))}},{passive:false});
  X.W.addEventListener('keydown',e=>{if(/^(SELECT|INPUT)$/.test(e.target.tagName)&&e.target.type!=='checkbox')return;
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.stopPropagation();back();return}
   if(e.target!==R)return;const n=N[sel],st={ArrowUp:1,ArrowDown:-1}[e.key],mvx={ArrowLeft:-1,ArrowRight:1}[e.key];
   if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();e.stopPropagation();del()}
   else if((st||mvx)&&n){e.preventDefault();e.stopPropagation();mark();if(st)n.m=Math.max(12,Math.min(115,n.m+st*(e.shiftKey?12:1)));else n.b=Math.max(-S.up,Math.min(S.end-.1,n.b+mvx*snap()));edited();sel=N.indexOf(n);see(n)}});
  new ResizeObserver(()=>{dirty=true}).observe($('apRollW'))}
 function back(){const u=undo.pop();if(!u)return;if(u.s){put(u);btns();say('Undone.');return}const [n,q,c]=JSON.parse(u),inst=o.inst;cur=c;N=n;o={...q,inst};sel=-1;read();commit(true);show();fitPitch();btns();say('Undone.')}
 /* Reset (Dary, Dec 26: "gör en reset till denna"): notes, instrument, octave and volume as they were when the song was loaded. A part added here goes back to
    how it was when it was first made; while it is being made, to the app's own notes for the instrument. One Undo brings everything back */
 const whole=()=>({s:H.snap(P),notes:P.notes,orig:P.orig,add:P.add&&{...P.add},name:P.name,N:N.map(n=>({...n})),o:{...o}});
 function put(w){const old=P.name;H.put(idx(),w.s,w.notes);for(const k of ['orig','add'])if(w[k])P[k]=w[k];else delete P[k];
  if(w.name&&w.name!==old&&!H.song().parts.some(p=>p!==P&&p.name===w.name)){P.name=w.name;H.named(P)}$('apName').textContent=P.name;
  o=w.o||{...DEF,...P.add,inst:value()};pr=prof();read();N=w.N||fromNotes(S,P.notes);sel=-1;ghost=null;showInst();$('apVol').value=P.vol??100;$('apVolL').textContent=(P.vol??100)+'%';styles();fitPitch();info();dirty=true}
 function reset(){const b=P.base,was=whole(),done=t=>{undo.push(was);if(undo.length>60)undo.shift();btns();jump();say(t+' Undo brings your changes back.')};
  if(auto()&&!b){o={...DEF,style:pr.best[0],amount:pr.amt||2,inst:o.inst};read();setVol(startVol());styles();write(false);done('The app\'s own notes for this instrument again.');return}
  const {notes,add,name,...s}=b;if(s.slot==='off')Object.assign(s,H.snap(P),{vol:s.vol}); /* the tune under the original vocals was off when the song was loaded: it keeps its instrument */
  const N0=notes||P.orig||P.notes,same=JSON.stringify([s,N0,name||P.name])===JSON.stringify([was.s,P.notes,P.name]);if(same){say('Nothing to reset: the part is as it was.');return}
  put({s,notes:N0,add,name});done(notes?'The part is as it was when you first added it.':'The part is as it was when the song was loaded.')}
 function del(){if(sel<0||!N[sel])return;mark();const [d]=N.splice(sel,1);sel=-1;edited();if(!keysOn)return;
  /* writing from the keyboard: back to where the note was, and the one written before it is next in turn */wrote=wrote.filter(n=>n!==d&&N.includes(n));sel=N.indexOf(wrote.at(-1));if(!H.playing())step(d.b)}

 /* ---------- notes from the keyboard (Dary, Dec 26: "använda klaviaturen för att lägga till noter här") ----------
    The piano in the window, the computer keys, the app's Keyboard panel and a MIDI keyboard all come to tap(). Song stopped: each key goes in at the green line, which
    then moves on by the length under "New notes are"; keys pressed together are a chord. Song playing: the note goes in where the song is. */
 function keys(on){keysOn=on;const b=$('apKeys');if(!b)return;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);$('apKb').hidden=!on;dirty=true;wrote=[];tapAt=0;if(!on)return;
  const mid=N.length?N.reduce((a,n)=>a+n.m,0)/N.length:(pr.lo+pr.hi)/2;base=Math.max(24,Math.min(84,12*Math.floor((mid-3)/12)));piano();cur=N[sel]?N[sel].b:S.bars[v0].b;$('apRoll').focus({preventScroll:true});
  say('Play a note: it goes in at the green line. Click the row of chords in the picture to move the line. Backspace takes the last note away.')}
 function piano(){const K=keyLabels(),w=[],bl=[];for(let m=base;m<=base+24;m++)(BLACK.has(m%12)?bl:w).push(m);const cell=(m,st)=>`<button type="button" tabindex="-1" data-n="${m}" class="${st?'b':'w'}"${st} aria-label="${nn(m)}"><i>${m-base<K.length?esc(K[m-base]):''}</i>${m%12?'':`<u>${nn(m)}</u>`}</button>`;
  $('apPiano').innerHTML=w.map(m=>cell(m,'')).join('')+bl.map(m=>cell(m,` style="left:${(w.filter(x=>x<m).length/w.length*100).toFixed(3)}%"`)).join('')}
 function step(b){cur=Math.max(0,Math.min(S.end,b));if(cur>=endB()-.01&&cur<S.end-.01||cur<S.bars[v0].b)go(S.barAt(cur));dirty=true}
 function tap(m,v){m=Math.max(12,Math.min(115,m));v=v?Math.max(.2,v):.75;const now=performance.now(),live=H.playing(),q=snap(),chord=now-tapAt<130&&wrote.length&&N.includes(wrote.at(-1));let b=chord?wrote.at(-1).b:live?Math.max(0,Math.round(beatOf(H.now())/q)*q):cur;
  const el=$('apPiano').querySelector(`[data-n="${m}"]`);if(el){el.classList.add('on');setTimeout(()=>el.classList.remove('on'),160)}
  if(b>=S.end-.01){say('The song ends here. Click the row of chords in the picture to move the green line.');return}
  const d=lenOf(b);H.tap(idx(),m,Math.max(.12,secOf(b+d*.97)-secOf(b))/H.rate(),v);if(!chord){mark();tapAt=now}
  let n=N.find(x=>x.m===m&&Math.abs(x.b-b)<.02);if(n)n.d=d*.97;else N.push(n={b,d:d*.97,m,v});wrote.push(n);edited();sel=N.indexOf(n);if(!live&&!chord)step(b+d);
  if(m<=mlo||m>=mhi)fitPitch();{const r=$('apRollW'),y=geo().y(m);if(y<r.scrollTop+TOP||y>r.scrollTop+r.clientHeight-3*HR)r.scrollTop=y-r.clientHeight/2}btns();dirty=true;say(`${nn(m)}, bar ${S.barAt(b)+1}`)}
 window.__keysTo=(m,v,k)=>{if(!keysOn||!P||!X||X.W.hidden||idx()<0)return false;tap(k==null?m:base+k,v);return true};
 function toggle(){if(H.playing()){H.stop();return}H.alone(alone?P:null);/* from the bars in view, or from the first bar where the part plays */
  const a=S.bars[v0].b,b=endB(),n=N.find(x=>x.b+x.d>a&&x.b<b)?null:N.find(x=>x.b>=b)||N[0];if(n)go(S.barAt(Math.max(0,n.b)));H.play(secOf(S.bars[v0].b))}
 const secOf=b=>S.clock.toSec(b+S.up),beatOf=t=>S.clock.toBeat(t)-S.up,endB=()=>{const x=S.bars[Math.min(S.bars.length,v0+vb)-1];return x.b+x.q};
 function go(b){v0=Math.max(0,Math.min(Math.max(0,S.bars.length-vb),Math.round(b)));if(keysOn&&!H.playing()&&(cur<S.bars[v0].b||cur>endB()))cur=S.bars[v0].b;dirty=true;$('apPos').textContent=`Bars ${v0+1}–${Math.min(S.bars.length,v0+vb)} of ${S.bars.length}`}
 const jump=()=>{const a=S.bars[v0].b,b=endB();if(N.length&&!N.some(n=>n.b>=a&&n.b<b))go(S.barAt(Math.max(0,N[0].b)))};
 const see=n=>{const b=S.barAt(Math.max(0,n.b));if(b<v0||b>=v0+vb)go(b);if(n.m<=mlo||n.m>=mhi)fitPitch()};
 function fitPitch(){const m=N.map(n=>n.m);mlo=Math.min(pr.lo,...m)-3;mhi=Math.max(pr.hi,...m)+3;dirty=true}
 function info(){const e=$('apInfo');if(!e)return;const k=S.keys[0];e.textContent=`${N.length} notes. The song: ${S.bars.length} bars, ${NM[k.k]} ${k.minor?'minor':'major'}${S.lift?`, new key from bar ${S.lift+1}`:''}. The notes follow its chords.`}
 function btns(){const a=auto();$('apUndo').disabled=!undo.length;$('apOrig').hidden=!P.orig;$('apRm').hidden=!a;X.body.querySelectorAll('.apw').forEach(e=>e.hidden=!a);$('apBars').hidden=!a||o.where!=='bars';$('apTuneF').hidden=!a;$('apNew').hidden=!a||/^(own|double|harmony|held|hits)$/.test(o.style)}
 function styles(){const L=pr.st,g=k=>STYLES.find(s=>s[0]===k);$('apStyle').innerHTML=`<optgroup label="Suits this instrument">${pr.best.map(k=>`<option value="${k}">${g(k)[1]}</option>`).join('')}</optgroup><optgroup label="Other ways">${L.filter(k=>!pr.best.includes(k)).map(k=>`<option value="${k}">${g(k)[1]}</option>`).join('')}</optgroup>`;if(!L.includes(o.style))o.style=L[0];show()}
 function show(){$('apStyle').value=o.style;$('apAmt').value=o.amount;$('apAmt').disabled=o.style==='own';$('apWhere').innerHTML=WHERE.filter(([v])=>v!=='key'||S.lift).map(([v,l])=>`<option value="${v}">${l}${v==='key'?` (bar ${S.lift+1})`:''}</option>`).join('');$('apWhere').value=o.where;if(!$('apWhere').value)$('apWhere').value=o.where='all';$('apFrom').value=o.from;$('apTo').value=Math.min(o.to,S.bars.length);$('apFrom').max=$('apTo').max=S.bars.length;
  const ps=H.song().parts;$('apTune').innerHTML=ps.map((p,i)=>p===P||p.drum||p.slot==='drums'||p.added?'':`<option value="${i}">${esc(p.name)}</option>`).join('');$('apTune').value=S.tuneIdx;btns()}

 /* ---------- the picture ---------- */
 const snap=()=>Math.min(.5,+len),lenOf=b=>len==='4'?S.bars[S.barAt(Math.max(0,b))].q:+len;
 const geo=()=>{const c=$('apRoll'),w=c.clientWidth||600,a=S.bars[v0].b,b=endB(),L=38;return {c,w,a,b,L,x:q=>L+(q-a)/(b-a)*(w-L),q:x=>a+(x-L)/(w-L)*(b-a),y:m=>TOP+(mhi-m)*HR,m:y=>mhi-Math.floor((y-TOP)/HR),h:TOP+(mhi-mlo+1)*HR}};
 const at=e=>{const r=$('apRoll').getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 function hit(e){const g=geo(),[x,y]=at(e);for(let i=N.length-1;i>=0;i--){const n=N[i],x0=g.x(n.b),x1=Math.max(x0+7,g.x(n.b+n.d)),y0=g.y(n.m);if(x>=x0-2&&x<=x1+3&&y>=y0-1&&y<=y0+HR+1)return {i,edge:x>x1-6&&x1-x0>12}}return null}
 function down(e){if(e.button)return;const c=$('apRoll'),g=geo(),[x,y]=at(e);c.focus({preventScroll:true});if(x<g.L)return;if(y<TOP){if(keysOn){wrote=[];step(Math.floor(g.q(x)/snap()+1e-6)*snap())}return}try{c.setPointerCapture(e.pointerId)}catch(_){}
  let h=hit(e),made=false;if(!h){mark();const q=snap(),b=Math.max(g.a,Math.floor(g.q(x)/q+1e-6)*q),n={b,d:lenOf(b)*.97,m:Math.max(12,Math.min(115,g.m(y))),v:.75};if(b>=S.end)return;N.push(n);made=true;edited();h={i:N.indexOf(n),edge:false};if(keysOn){wrote.push(n);cur=Math.min(S.end,b+lenOf(b))};if(!P.added)keep()}
  sel=h.i;const n=N[sel];drag={n,edge:h.edge,made,x,y,b:n.b,d:n.d,m:n.m,q:g.q(x),moved:made};ghost=null;dirty=true;btns();say(`${nn(n.m)}, bar ${S.barAt(Math.max(0,n.b))+1}`)}
 function move(e){const g=geo(),[x,y]=at(e),c=$('apRoll');
  if(!drag){const h=hit(e);c.style.cursor=h?(h.edge?'ew-resize':'grab'):x>g.L&&y>TOP?'crosshair':'default';const q=snap();ghost=!h&&x>g.L&&y>TOP&&e.pointerType==='mouse'?{b:Math.floor(g.q(x)/q+1e-6)*q,m:g.m(y)}:null;dirty=true;return}
  const n=drag.n,q=snap(),dq=Math.round((g.q(x)-drag.q)/q)*q;if(!drag.moved){if(Math.hypot(x-drag.x,y-drag.y)<4)return;drag.moved=true;mark()}
  if(drag.edge||drag.made){const d=Math.max(q*.9,(Math.ceil((g.q(x)-n.b)/q)*q)*.97);if(drag.edge||g.q(x)>n.b+drag.d)n.d=Math.min(S.end-n.b,d);else n.d=drag.d}
  else{n.b=Math.max(-S.up,Math.min(S.end-q,drag.b+dq))}
  if(!drag.edge)n.m=Math.max(12,Math.min(115,drag.m+Math.round((drag.y-y)/HR)));drag.ch=true;dirty=true;say(`${nn(n.m)}, bar ${S.barAt(Math.max(0,n.b))+1}`)}
 function up(){if(!drag)return;const d=drag;drag=null;if(d.ch){if(!P.added)keep();edited()}sel=N.indexOf(d.n);dirty=true}
 function keep(){if(!P.orig){P.orig=P0;btns()}}let P0=null; /* the file's own notes, so they can always come back */
 function paintMap(){const c=$('apMap'),w=c.clientWidth,dp=devicePixelRatio||1;if(!w)return;c.width=w*dp;c.height=34*dp;const x=c.getContext('2d');x.scale(dp,dp);const n=S.bars.length,u=w/n,has=Array(n).fill(0);N.forEach(k=>{for(let i=S.barAt(Math.max(0,k.b)),e=S.barAt(Math.max(0,k.b+k.d-.05));i<=e;i++)has[i]=1});
  S.bars.forEach((_,i)=>{const h=4+S.raw[i]*20;x.fillStyle='#4a515b';x.fillRect(i*u,26-h,Math.max(1,u-.6),h);if(has[i]){x.fillStyle='#f0b04a';x.fillRect(i*u,28,Math.max(1,u-.6),5)}});
  x.strokeStyle='#e9ecef';x.lineWidth=1.5;x.strokeRect(v0*u+.75,.75,Math.max(4,Math.min(n,vb)*u-1.5),32.5)}
 function paint(){const g=geo(),c=g.c,dp=devicePixelRatio||1;if(c.style.height!==g.h+'px')c.style.height=g.h+'px';if(c.width!==Math.round(g.w*dp)||c.height!==Math.round(g.h*dp)){c.width=Math.round(g.w*dp);c.height=Math.round(g.h*dp)}const x=c.getContext('2d');x.setTransform(dp,0,0,dp,0,0);x.fillStyle='#16181c';x.fillRect(0,0,g.w,g.h);
  for(let m=mlo;m<=mhi;m++){const y=g.y(m);if(BLACK.has(m%12)){x.fillStyle='#121317';x.fillRect(g.L,y,g.w-g.L,HR)}if(m%12===0){x.fillStyle='#2c3138';x.fillRect(g.L,y+HR-1,g.w-g.L,1);x.fillStyle='#aeb5bd';x.font='10px Inter,system-ui,sans-serif';x.fillText(nn(m),8,y+HR-1)}}
  /* the notes that belong to each chord are a little lighter, so it is easy to see what fits */
  for(const s of S.segs){if(s.b>=g.b||s.b+s.len<=g.a)continue;const a=Math.max(g.L,g.x(s.b)),e=Math.min(g.w,g.x(s.b+s.len));x.fillStyle='rgba(125,170,220,.10)';for(let m=mlo;m<=mhi;m++)if(s.tones.includes(m%12))x.fillRect(a,g.y(m),e-a-1,HR);x.fillStyle='#e9ecef';x.font='600 12px Inter,system-ui,sans-serif';if(e-a>22&&a<g.w)x.fillText(chordLabel(s),a+4,14)}
  for(let i=v0;i<Math.min(S.bars.length,v0+vb);i++){const b=S.bars[i];x.fillStyle='#8b939c';x.font='10px Inter,system-ui,sans-serif';x.fillText(i+1,g.x(b.b)+4,g.h-4);for(let q=0;q<b.q;q++){x.fillStyle=q?'#262a30':'#59616c';x.fillRect(Math.round(g.x(b.b+q)),q?TOP:0,1,g.h)}}
  x.save();x.beginPath();x.rect(g.L,TOP,g.w-g.L,g.h);x.clip();
  const box=(n,col,pad)=>{if(n.b>=g.b||n.b+n.d<=g.a||n.m<mlo||n.m>mhi)return;const a=g.x(n.b);x.fillStyle=col;x.fillRect(a,g.y(n.m)+pad,Math.max(3,g.x(n.b+n.d)-a-1),HR-2*pad)};
  const me=H.song().parts.indexOf(P);S.parts.forEach(p=>{if(p.drum||p.i===me||p.i===S.tuneIdx)return;p.notes.forEach(n=>box(n,'#4d555f',2.5))});if(S.tuneIdx!==me)S.tune.forEach(n=>box(n,'#5b9bd5',2));
  if(ghost)box({b:ghost.b,d:lenOf(ghost.b),m:ghost.m},'rgba(240,176,74,.35)',.5);
  N.forEach((n,i)=>box(n,i===sel?'#fff1d2':'#f0b04a',.5));
  if(keysOn&&!H.playing()&&cur>=g.a&&cur<=g.b){const q=Math.min(g.w-2,g.x(cur));x.fillStyle='rgba(110,226,122,.16)';x.fillRect(q,TOP,g.x(cur+lenOf(Math.min(cur,S.end-.1)))-q,g.h);x.fillStyle='#6ee27a';x.fillRect(q,TOP,2,g.h)}
  if(H.playing()){const q=beatOf(H.now());x.fillStyle='#6ee27a';x.fillRect(g.x(q),TOP,1.5,g.h)}x.restore()}
 function loop(){raf=0;if(!X||X.W.hidden)return;if(H.song()!==SG||idx()<0){P=null;X.close();return}
  const pl=H.playing(),b=$('apPlay'),t=pl?'■ Stop':'▶ Listen in the song';if(b.textContent!==t){b.textContent=t;dirty=true}
  if(pl){const q=S.barAt(Math.max(0,beatOf(H.now())));if(q!==lastBar){lastBar=q;if(!drag&&(q<v0||q>=v0+vb))go(q)}dirty=true}
  if(dirty){dirty=false;paint();paintMap()}raf=requestAnimationFrame(loop)}

 function showInst(label){const e=$('apInst');e.value=o.inst;if(e.value)return;const q=document.createElement('option');q.value=o.inst;q.textContent=label||o.inst.split('|').slice(1).join('|')||P.slot;e.prepend(q);q.selected=true}
 const first=()=>{P.base={...H.snap(P),notes:P.notes,add:P.add&&{...P.add},name:P.name}};
 return {open(i,want,label){if(!X)build();if(!X.W.hidden)X.close();SG=H.song();undo=[];sel=-1;keys(false);alone=false;ghost=null;H.alone(null);
   const fresh=i==null;if(fresh){P={name:'New part',program:0,slot:'orch',inst:'',notes:[],vol:90,added:true,own:true,noHarm:true};o={style:'held',amount:2,where:'all',from:1,to:9999,seed:1,tune:-1,oct:0,inst:want||localStorage.pulse16apinst||'vox|Choir (8 voices)'};Object.assign(P,place(o.inst));H.add(P)}
   else{P=SG.parts[i];if(!P)return;if(P.added&&!P.base)first();o={...DEF,...P.add,inst:value()}}
   P0=P.orig||P.notes;const t=X.W.querySelector('.fxw-t');t.innerHTML=`${fresh?'Add part':P.added?'Change part':'Notes'}: <span id="apName"></span>`;$('apName').textContent=P.name;
   $('apInst').innerHTML=options();$('apInst').value=o.inst;if(!$('apInst').value&&fresh&&!want){$('apInst').selectedIndex=0;o.inst=$('apInst').value}else showInst(want&&label);
   $('apReset').title=!P.added?'Notes, instrument, octave and volume as they were when the song was loaded':fresh?'The app\'s own notes for this instrument again':'Notes, instrument, octave and volume as they were when you first added this part';
   $('apAlone').checked=false;$('apZoom').value=vb;$('apLen').value=len;$('apVol').value=P.vol??100;$('apVolL').textContent=(P.vol??100)+'%';
   read();pr=prof();N=fromNotes(S,P.notes);v0=0;lastBar=-1;say('');X.show();styles();
   if(fresh)pickInst(o.inst,true);else{fitPitch();info()}
   go(H.playing()?S.barAt(Math.max(0,beatOf(H.now()))):N.length?S.barAt(Math.max(0,N[0].b)):0);info();btns();dirty=true;
   X.onClose=()=>{keysOn=false;H.alone(null);if(auto()&&idx()>=0){try{localStorage.pulse16apinst=o.inst}catch(e){}if(!N.length){H.del(idx());H.msg('The new part had no notes, so it was not kept.')}else{if(!P.base)first();H.msg(`"${P.name}" is in the song: ${N.length} notes. It is saved with the song and with Save as MIDI.`)}}P=null};
   if(!raf)raf=requestAnimationFrame(loop)},
  gone(p){if(p===P&&X&&!X.W.hidden){P=null;X.onClose=null;X.close()}},
  /* for tests */state:()=>P&&{cur,base,keysOn,n:N.length,o:{...o},name:P.name,slot:P.slot,snd:P.snd||P.inst,sel,bars:S.bars.length,geo:(({x,y})=>({x,y}))(geo()),notes:N.map(n=>({...n})),xy:(b,m)=>{const g=geo();return [g.x(b),g.y(m)+HR/2]}}}}
