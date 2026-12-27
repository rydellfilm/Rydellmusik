import './filmwin.css';
import {compose,GENRES,MOODS,ENDS,MINLEN,MAXLEN} from './filmscore.js';
import {FILM} from './filmorch.js';
import {renderCue,finish,wav24} from './filmout.js';
// Film music (Dary, Dec 27: "jag vill kunna få ut nyskriven musik som jag kan använda till mina filmprojekt"): choose a genre and a length, get a newly written cue with a
// finished instrumentation, played by recorded orchestra instruments, and take it out as a WAV of exactly that length or as MIDI.
// The cue is an ordinary song of the app (src/filmscore.js writes it, window.__songFile.cue loads it), so the mixer, the Song tab's instruments and note editing work on it.
const mmss=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`,mm1=s=>{const r=Math.round(s*10)/10;return `${Math.floor(r/60)}:${String(Math.floor(r%60)).padStart(2,'0')}${r%1?'.'+Math.round(r%1*10):''}`};
/* "1:30", "90", "1:05.5", "2 min" */
export function secs(t){t=String(t||'').trim().replace(',','.');let m;if((m=/^(\d+):(\d{1,2}(?:\.\d+)?)$/.exec(t)))return +m[1]*60+ +m[2];if((m=/^(\d+(?:\.\d+)?)\s*(m|min|minutes?)$/i.exec(t)))return +m[1]*60;if((m=/^(\d+(?:\.\d+)?)\s*(s|sec|seconds?)?$/i.exec(t)))return +m[1];return NaN}
const PART={intro:'Opening',A:'Theme',A2:'Theme again',A3:'Theme grows',B:'Contrast',B2:'Contrast',C:'Climax',rise:'Build-up',outro:'Closing'};
export function initFilm(){
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),opt=(L,v)=>L.map(([a,b])=>`<option value="${a}"${String(a)===String(v)?' selected':''}>${esc(b)}</option>`).join('');
 const DEF={genre:'drama',mood:'',seconds:60,seed:1+Math.floor(Math.random()*9999),level:1,speed:0,hit:'',end:'',talk:false,lufs:-18};let R={...DEF};try{R={...DEF,...JSON.parse(localStorage.getItem('pulse16film')||'{}')}}catch(e){}
 /* Dary, Dec 27: "du får göra en dropdown under etno": one choice for music from around the world, and the countries in a list of their own beside it */
 const LANDS=GENRES.filter(g=>g[2]),top=()=>LANDS.some(g=>g[0]===R.genre)?'ethno':R.genre;let land=top()==='ethno'?R.genre:LANDS[0][0];
 const SF=()=>window.__songFile,sec=document.createElement('section');sec.className='mod fmus';sec.dataset.mod='film';
 sec.innerHTML=`<h2>Film music</h2>
 <div class="fmrow">
  <label class="fmf">Genre<select id="fmGenre" title="What kind of scene it is. The music and the instruments follow">${opt([...GENRES.filter(g=>!g[2]),['ethno','Ethno (around the world)']],top())}</select></label>
  <label class="fmf" id="fmLandF" hidden>Country or region<select id="fmLand" title="Which part of the world: its instruments, scales and rhythms">${opt(LANDS,R.genre)}</select></label>
  <label class="fmf" id="fmMoodF" hidden>Mood<select id="fmMood" title="Which side of the genre. Any: each new piece chooses for itself"></select></label>
  <label class="fmf">Length<input type="text" id="fmLen" inputmode="numeric" value="${mm1(R.seconds)}" title="Minutes and seconds, for example 1:30. The music is written to last exactly this long (${mmss(MINLEN)} to ${mmss(MAXLEN)})"></label>
  <label class="fmf">Big moment at<input type="text" id="fmHit" inputmode="numeric" value="${R.hit?mm1(R.hit):''}" placeholder="auto" title="The time in the scene where something happens, for example 0:42. The music builds up to it and lands on that second. Empty: the music decides"></label>
  <label class="fmf">Ending<select id="fmEnd" title="How the music ends">${opt([['','As the genre does'],...ENDS],R.end)}</select></label>
  <label class="fmf">Strength<select id="fmLevel" title="How much the orchestra plays out">${opt([[0,'Held back'],[1,'Normal'],[2,'Big']],R.level)}</select></label>
  <label class="fmf">Pace<select id="fmSpeed" title="Slower or faster music. The length stays the same">${opt([[-1,'Slower'],[0,'Normal'],[1,'Faster']],R.speed)}</select></label>
  <label class="fmck" title="No melody and never very loud, so it can lie under people talking"><input type="checkbox" id="fmTalk"${R.talk?' checked':''}>Under dialogue</label>
 </div>
 <div class="fmrow">
  <button type="button" class="btn" id="fmPlay" title="Plays the cue. Writes one first if there is none">▶ Play</button>
  <button type="button" class="btn" id="fmNew" title="Writes another piece with the same choices: new melody, chords and instruments in front">Write a new one</button>
  <span class="fmver"><button type="button" class="btn" id="fmPrev" aria-label="Previous version" title="The version before">◀</button><span id="fmVer">No music yet</span><button type="button" class="btn" id="fmNext" aria-label="Next version" title="The version after">▶</button></span>
  <span class="fmtime" id="fmTime"></span>
 </div>
 <canvas id="fmMap" title="The cue from start to end. Click to jump there" hidden></canvas>
 <p class="fmwho" id="fmWho">Choose a genre and a length and press Play. The music is written for you and played by recorded instruments. Every choice changes it at once.</p>
 <p class="fmwho" id="fmBy" hidden></p>
 <div class="fmrow" id="fmOut" hidden>
  <button type="button" class="btn" id="fmWav" title="A finished sound file, exactly as long as you chose: 24-bit, 48 kHz, for the film editor">Export WAV</button>
  <label class="fmf">Loudness of the file<select id="fmLufs" title="How loud the finished file is">${opt([[-14,'Loud (-14 LUFS, web)'],[-18,'Normal (-18 LUFS)'],[-23,'Broadcast (-23 LUFS)']],R.lufs)}</select></label>
  <button type="button" class="btn" id="fmMidi" title="The notes with one track per instrument, for any music program">Save as MIDI</button>
  <button type="button" class="btn" id="fmMix" title="Level, on and off, and effects for every instrument">Open in mixer</button>
  <button type="button" class="btn" id="fmSong" title="Change which instrument plays a part, and edit notes, on the Song tab">Change instruments and notes</button>
 </div>
 <progress id="fmProg" max="1000" value="0" hidden></progress>
 <p class="fmsay" id="fmSay" role="status"></p>`;
 const $=id=>sec.querySelector('#'+id),say=(t,bad)=>{$('fmSay').textContent=t;$('fmSay').classList.toggle('bad',!!bad)};
 let H=[],at=-1,SIG='',BEFORE=null,JOB=null;
 const keep=()=>{try{localStorage.setItem('pulse16film',JSON.stringify(R))}catch(e){}};
 const recipe=()=>({genre:R.genre,mood:MOODS[R.genre]?R.mood||undefined:undefined,seconds:R.seconds,seed:R.seed,level:R.level,speed:R.speed,hit:R.hit||undefined,end:R.end||undefined,talk:R.talk}),cur=()=>SF()?.film?.()||null;
 const sigOf=s=>s.parts.map(p=>p.name+p.notes.length+':'+p.notes.reduce((a,n)=>a+n.t*3+n.m+n.d,0).toFixed(2)).join('|');
 const label=s=>`${s.name} · ${'C C# D Eb E F F# G Ab A Bb B'.split(' ')[s.key0.key]} ${s.key0.minor?'minor':'major'} · ${Math.round(s.bpm)} BPM · ${mmss(s.secs)}`;
 /* what you changed by hand on the cue: instruments and levels are carried over to the same part, changed notes are kept as a version of their own */
 function mine(){const g=cur()&&SF().get()?.song;if(!g||!SIG)return null;return {song:g,notes:sigOf(g)!==SIG,by:Object.fromEntries(g.parts.map(p=>[p.name,{slot:p.slot,inst:p.inst,vol:p.vol,hush:p.hush,snd:p.snd}]))}}
 function load(s,fresh){const was=SF().playing(),t=SF().at();if(!cur()&&SF().len()>0&&!BEFORE)BEFORE={song:SF().get(),vox:SF().vox?.(),name:SF().name?.()};SF().cue(s,label(s),fresh);if(was){if(!fresh)SF().go(Math.min(t,s.secs-1));SF().play()}SIG=sigOf(s);draw();ui()}
 /* a new piece (fresh) or the same piece with another choice */
 function write(fresh){if(JOB)return;const m=mine(),s=compose(recipe());
  if(m?.notes&&H[at])H[at].song=m.song;
  if(!fresh&&m)for(const p of s.parts){const q=m.by[p.name];if(!q)continue;p.vol=q.vol??100;if(q.hush)p.hush=true;if(q.slot!=='film'||q.inst!==p.inst){p.slot=q.slot;if(q.inst)p.inst=q.inst;else delete p.inst;if(q.snd)p.snd=q.snd}}
  if(fresh||at<0||H[at].song){H=H.slice(-29);H.push({r:{...R}});at=H.length-1}else H[at].r={...R};
  load(s,fresh);say(m?.notes?'Your own note changes are kept in the version before (◀).':BEFORE?.name&&fresh?`"${BEFORE.name}" was open on the Song tab.`:'');if(BEFORE?.name&&fresh&&!m){const b=document.createElement('button');b.type='button';b.className='btn sm';b.textContent='Bring it back';b.style.marginLeft='10px';b.onclick=()=>{SF().set(BEFORE.song,BEFORE.vox);BEFORE=null;SIG='';say('');ui()};$('fmSay').append(b)}else if(m)BEFORE=null}
 function step(d){const k=at+d;if(!H[k]||JOB)return;const m=mine();if(m?.notes&&H[at])H[at].song=m.song;at=k;R={...H[k].r,lufs:R.lufs};keep();fields();const s=H[k].song?JSON.parse(JSON.stringify(H[k].song)):compose(recipe());load(s,true);if(H[k].song)SIG='kept';say('')}
 function moods(){const w=top()==='ethno';$('fmGenre').value=top();$('fmLandF').hidden=!w;if(w)$('fmLand').value=land=R.genre;const L=MOODS[R.genre];$('fmMoodF').hidden=!L;if(!L)return;if(!L.some(m=>m[0]===R.mood))R.mood='';$('fmMood').innerHTML=opt([['','Any'],...L],R.mood)}
 function fields(){moods();for(const [id,k] of [['fmEnd','end'],['fmLevel','level'],['fmSpeed','speed'],['fmLufs','lufs']])$(id).value=String(R[k]);$('fmLen').value=mm1(R.seconds);$('fmHit').value=R.hit?mm1(R.hit):'';$('fmTalk').checked=!!R.talk}
 function ui(){const f=cur(),on=!!f&&SF().playing(),t=on?'■ Stop':'▶ Play';if($('fmPlay').textContent!==t){$('fmPlay').textContent=t;$('fmPlay').classList.toggle('on',on)}$('fmOut').hidden=$('fmMap').hidden=!f;$('fmPrev').disabled=at<1;$('fmNext').disabled=at>=H.length-1;
  $('fmVer').textContent=at<0||!f?'No music yet':`Version ${at+1} of ${H.length}`;$('fmTime').textContent=f?`${mmss(SF().at())} / ${mmss(f.seconds)}`:'';if(f){const s=SF().get().song;$('fmWho').textContent='Played by: '+[...new Set(s.parts.filter(p=>!p.hush&&p.slot!=='off').map(p=>p.slot==='film'?FILM[p.inst].n.replace(/, .*/,''):p.name))].join(', ')+'.';const by=[...new Set(s.parts.filter(p=>!p.hush&&p.slot==='film'&&FILM[p.inst].by).map(p=>`${FILM[p.inst].n.replace(/ \(.*/,'')}: ${FILM[p.inst].by}`))];$('fmBy').hidden=!by.length;$('fmBy').textContent=by.length?`Name in the film's credits (CC BY 4.0): ${by.join('; ')}.`:''}}
 /* the cue as a picture: how strong it is, its parts, the big moment, where it plays */
 let PIC=null;function draw(){const f=cur();if(!f)return;const c=$('fmMap'),W=c.clientWidth,D=devicePixelRatio||1;if(!W)return;const h=92;if(c.width!==Math.round(W*D)){c.width=Math.round(W*D);c.height=Math.round(h*D)}const g=c.getContext('2d');g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,h);const S=SF().get().song,N=f.seconds,x=t=>t/N*W;
  const n=Math.max(40,Math.round(W/5)),E=new Float32Array(n);for(const p of S.parts)for(const q of p.notes){const a=Math.floor(q.t/N*n),b=Math.min(n-1,Math.floor((q.t+Math.min(q.d,1.5))/N*n)),ex=p.cc?.ex?(p.cc.ex.findLast?.(e=>e[0]<=q.t)||p.cc.ex[0])[1]:1;for(let i=a;i<=b;i++)E[i]+=(q.v*ex)**2}const mx=Math.max(...E)||1;g.fillStyle='#d29922';E.forEach((e,i)=>{const y=Math.sqrt(e/mx)*52;g.globalAlpha=.8;g.fillRect(i*W/n,84-y,W/n-1,y)});g.globalAlpha=1;g.font='11px system-ui,sans-serif';
  f.plan.forEach((s,i)=>{const X=x(s.t),X2=x(f.plan[i+1]?.t??N);g.fillStyle='#3a414b';if(i)g.fillRect(X,0,1,h);g.fillStyle='#c5cbd3';const t=PART[s.k]||s.k;if(g.measureText(t).width<X2-X-10)g.fillText(t,X+6,15)});if(f.hit!=null){g.fillStyle='#ff6b5e';g.fillRect(x(f.hit)-1,18,2,h-18)}
  PIC=g.getImageData(0,0,c.width,c.height);head()}
 function head(){const f=cur(),c=$('fmMap');if(!PIC||!f)return;const g=c.getContext('2d');g.putImageData(PIC,0,0);g.fillStyle='#fff';g.fillRect(SF().at()/f.seconds*c.clientWidth-1,0,2,92)}
 const change=o=>{Object.assign(R,o);keep();if(cur())write(false)};
 const style=g=>{R.genre=g;moods();keep();if(cur())write(true)};$('fmGenre').addEventListener('change',e=>style(e.target.value==='ethno'?land:e.target.value));$('fmLand').addEventListener('change',e=>style(e.target.value));
 for(const [id,k,num] of [['fmEnd','end'],['fmLevel','level',1],['fmSpeed','speed',1]])$(id).addEventListener('change',e=>{const v=num?+e.target.value:e.target.value;R[k]=v;keep();if(cur())write(false)});moods();
 $('fmMood').addEventListener('change',e=>{R.mood=e.target.value;keep();if(cur())write(false)});
 $('fmTalk').addEventListener('change',e=>change({talk:e.target.checked}));$('fmLufs').addEventListener('change',e=>{R.lufs=+e.target.value;keep()});
 $('fmLen').addEventListener('change',e=>{const v=secs(e.target.value);if(!(v>0)){say('Write the length as minutes and seconds, for example 1:30.',1);e.target.value=mm1(R.seconds);return}const s=Math.max(MINLEN,Math.min(MAXLEN,Math.round(v*10)/10));e.target.value=mm1(s);change({seconds:s});if(s!==v&&Math.abs(s-v)>.06)say(`The length can be ${mmss(MINLEN)} to ${mmss(MAXLEN)}.`,1)});
 $('fmHit').addEventListener('change',e=>{const t=e.target.value.trim();if(!t){change({hit:''});return}const v=secs(t);if(!(v>0)||v>=R.seconds){say(`Write a time inside the cue, for example ${mmss(R.seconds*.6)}.`,1);e.target.value=R.hit?mm1(R.hit):'';return}change({hit:v});const f=cur();e.target.value=mm1(v);if(f&&(f.hit==null||Math.abs(f.hit-v)>.2))say(f.hit==null?'That close to the end the last chord is the big moment.':`The music needs a few seconds first: the big moment is at ${mm1(f.hit)}.`,1)});
 for(const id of ['fmLen','fmHit'])$(id).addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')e.target.blur()});
 $('fmPlay').onclick=()=>{if(cur()&&SF().playing()){SF().stop();ui();return}if(!cur())write(true);SF().play();ui()};
 $('fmNew').onclick=()=>{R.seed=1+Math.floor(Math.random()*999999);keep();const was=cur()&&SF().playing();if(was)SF().stop();write(true);SF().go(0);if(was)SF().play();ui()};
 $('fmPrev').onclick=()=>step(-1);$('fmNext').onclick=()=>step(1);
 $('fmMap').addEventListener('pointerdown',e=>{const f=cur();if(!f)return;SF().go(e.offsetX/$('fmMap').clientWidth*f.seconds);head();ui()});
 const fname=ext=>{const f=cur(),g=GENRES.find(x=>x[0]===f.genre)[1].split(',')[0];return `Film music ${g} ${mm1(f.seconds).replace(':','m')}s v${at+1||1}.${ext}`};
 $('fmMidi').onclick=()=>{document.getElementById('songMidiWhich').value='all';document.getElementById('songMidi').click()};$('fmMix').onclick=()=>window.__mixer?.open({song:true});$('fmSong').onclick=()=>document.querySelector('.tabs [data-tab="song"]')?.click();
 $('fmWav').onclick=async()=>{if(JOB){JOB.cancel();return}const f=cur();if(!f)return;const P=$('fmProg'),name=fname('wav');P.hidden=false;P.value=0;$('fmWav').textContent='Stop export';say('Getting the instruments ready…');let last=-1;
  try{JOB=renderCue(f.seconds,x=>{const k=Math.round(x*100);if(k!==last){last=k;P.value=x*1000;if(k)say(`Making the sound file: ${k} %`)}});const o=finish(await JOB,f.seconds,R.lufs),a=document.createElement('a');a.href=URL.createObjectURL(wav24(o.buf));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},8000);
   say(`Saved "${name}" in Downloads: ${mm1(f.seconds)}, ${o.lufs.toFixed(1)} LUFS, 24-bit 48 kHz.${o.lufs<R.lufs-.7?' It has loud peaks, so it is a little quieter than you chose.':''}`);window.__film.last=o}
  catch(e){say(e.message==='stopped'?'The export was stopped.':'The sound file could not be made: '+(e.message||e)+'. Save as in the top bar can record it while it plays instead.',e.message!=='stopped')}
  JOB=null;P.hidden=true;$('fmWav').textContent='Export WAV'};
 let tries=0;(function put(){const rec=document.querySelector('[data-mod=rec]');if(!document.querySelector('.case')||!rec||!window.__addTab||!SF()){if(tries++<200)setTimeout(put,100);return}
  rec.after(sec);window.__addTab('film','Film music',sec,'Film music: newly written music for a scene, by genre and length, as WAV or MIDI');
  let was='';setInterval(()=>{if(document.hidden||!sec.offsetParent)return;const f=cur(),k=f?[f.genre,f.seed,f.seconds,sec.clientWidth].join():'';if(k!==was){was=k;if(f&&!H.length){Object.assign(R,{genre:f.genre,mood:f.mood||'',seconds:f.seconds,seed:f.seed,level:f.level,speed:f.speed,hit:f.hit||'',talk:f.talk});H=[{r:{...R}}];at=0;SIG=sigOf(SF().get().song);fields()}/* a saved cue was opened: its choices come back */draw();ui()}else if(f&&SF().playing()){head();$('fmTime').textContent=`${mmss(SF().at())} / ${mmss(f.seconds)}`}const p=f&&SF().playing()?'■ Stop':'▶ Play';if($('fmPlay').textContent!==p)ui()},100)})();
 window.__film={write,recipe:()=>recipe(),set:o=>{Object.assign(R,o);fields();keep()},last:null}; /* test hook */
}
