import './live.css';
// Live (Dary, Dec 20: "en helt ny modul för live framträdande där jag kan använda komp, loopar, byta instrument, programmera och spela i realtid").
// A stage desk in the style of Ableton Live's session view:
//  - Clip grid: one column per instrument (Drums, each band member that is on, and looper tracks), one row per song part (a scene).
//    A cell is a clip: what that instrument plays in that part. Drums: the row's drum pattern. Band: the row's variation (verse, chorus...).
//    Looper: audio you recorded into that cell.
//  - Click a clip: it starts on the next bar (or 2 / 4 bars, "Start at"). Click a playing clip, or ■ under a column: that column stops on the next bar.
//  - ▶ on a row (scene): the whole band switches to that part together, and the row's chords take over.
//  - Looper: click an empty loop cell (or ● under the column) to record your guitar or keys in time with the band, from the next bar,
//    for the chosen length. ● on a playing loop adds a layer (one pass), ↶ takes the last layer away.
// Nothing changes in the rest of the app: while Live is on, main.js asks window.__live who plays (off), which drum pattern (loop),
// which band variation (bv) and which chords (chord). Live off = the app plays exactly as before.
// Saved with the song: S.live = {rows:[{name,loop,bv,prog,cells:{id:0|1}}], nloop, q, len, clips:{'row:Lk':{bars,bpm,sr,len,layers:[ids]}}}.
// Recorded audio is kept in IndexedDB 'pulse16-live' (store 'layers'), loaded only when Live is on.

export function initLive(api){
 const $=id=>document.getElementById(id);
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const COL={drums:'#f0b429',bass:'#9b7bff',gtr:'#ff7a45',gtrb:'#ff9f6e',ep:'#35b8ad',harp:'#4da3ff',harpb:'#79bbff',vox:'#e76fb3'},XC=['#8bc34a','#c0ca33','#26c6da','#ab47bc','#ffa726','#78909c'],LC='#e5534b';
 const BV={1:'Original',2:'Verse',3:'Chorus',4:'Groove',5:'Breakdown'};
 const DEF=[['Intro',2,['drums','bass','ep']],['Verse',2,null],['Chorus',3,null],['Bridge',4,null],['Breakdown',5,['ep','vox','bass']],['Outro',2,['drums','ep']]];
 const LS=()=>{const S=api.S();let L=S.live;if(!L||!Array.isArray(L.rows)){L=S.live={rows:DEF.map(([name,bv,only])=>({name,loop:null,bv,prog:'',cells:only?{_only:1,...Object.fromEntries(only.map(i=>[i,1]))}:{}})),nloop:2,q:1,len:4,clips:{}}}
  L.clips=L.clips||{};L.nloop=Math.max(1,Math.min(8,+L.nloop||2));L.q=+L.q||1;L.len=L.len==null?4:+L.len;return L};

 /* ---------- engine state (not saved): who plays now, what is waiting for the next bar ---------- */
 const E={on:false,cur:{},pend:{},scene:-1,sceneBar:0,pendScene:null,fresh:true,bar:-1,barT:0,at:{},startBar:{}};
 const cols=()=>{const L=LS(),o=[{id:'drums',n:'Drums',k:'d',on:api.drumsOn()}];let xi=0;
  api.band().forEach(b=>{if(b.on)o.push({id:b.id,n:b.n,k:'b',on:true,c:COL[b.id]||XC[xi++%XC.length]});else if(!COL[b.id])xi++});
  for(let i=1;i<=L.nloop;i++)o.push({id:'L'+i,n:'Loop '+i,k:'l',on:true,c:LC});o[0].c=COL.drums;return o};
 const ckey=(r,id)=>r+':'+id;
 const filled=(r,c)=>{const L=LS(),row=L.rows[r];if(!row)return false;if(c.k==='l')return !!L.clips[ckey(r,c.id)];const v=row.cells?.[c.id];if(v!=null)return !!v;return !row.cells?._only};

 const live=window.__live={
  get on(){return E.on},
  off(id){const r=E.cur[id];return !(r>=0||r===-2)}, /* -2: plays as set (Live switched on while the music played) */
  loop(){const r=E.cur.drums;if(!(r>=0))return null;const v=LS().rows[r]?.loop;return v==null||v===''?null:+v},
  bv(id){const r=id?E.cur[id]:E.scene;if(!(r>=0))return id?live.bv():null;const v=LS().rows[r]?.bv;return v?+v:null},
  chord(bar){const r=E.scene;if(!(r>=0))return null;const k=LS().rows[r]?.prog;if(!k)return null;const p=api.chords(k);if(!p?.length)return null;const i=bar-E.sceneBar;return p[((i%p.length)+p.length)%p.length]},
  bar(B,t){onBar(B,t)},stopped(){onStop()}};

 function commit(B,t){const L=LS();let any=false;
  for(const id in E.pend){const r=E.pend[id];any=true;const was=E.cur[id];E.cur[id]=r;E.at[id]=t;if(r>=0&&(was!==r||id[0]==='L'))E.startBar[id]=B;if(id[0]==='L')loopLaunch(id,r,B,t)}
  E.pend={};if(E.pendScene!=null){E.scene=E.pendScene;E.sceneBar=B;E.pendScene=null;any=true}
  if(any){api.refresh();dirty=true}}
 function onBar(B,t){E.bar=B;E.barT=t;const L=LS();
  if(E.fresh){E.fresh=false;if(!Object.values(E.cur).some(r=>r>=0)&&!Object.values(E.pend).some(r=>r>=0)&&E.pendScene==null)sceneLaunch(E.scene>=0?E.scene:0,true);
   for(const id in E.cur)if(id[0]==='L'&&E.cur[id]>=0&&E.pend[id]==null)E.pend[id]=E.cur[id];commit(B,t)} /* Play: the clips that played before start again from their beginning */
  else if((Object.keys(E.pend).length||E.pendScene!=null)&&B%Math.max(1,L.q)===0)commit(B,t);
  recBar(B,t);loopBar(B,t)}
 function onStop(){E.fresh=true;Object.keys(SRC).forEach(k=>srcStop(k,api.ctx()?.currentTime||0));if(REC&&REC.st!=='fin')recCancel('Recording stopped with the music.');dirty=true}

 /* ---------- launching ---------- */
 function turnOn(){if(E.on)return;api.init();E.on=true;if(api.playing())cols().forEach(c=>{if(c.k!=='l'&&E.cur[c.id]==null)E.cur[c.id]=-2});else E.fresh=true;preloadAll();api.refresh();dirty=true} /* while the music plays nothing stops: each column goes on as set until you launch something */
 function ensureOn(){turnOn();if(!api.playing()){E.fresh=true;api.start()}dirty=true}
 function cellLaunch(r,id){const c=cols().find(x=>x.id===id);if(!c)return;
  if(!filled(r,c)){if(c.k==='l'){recArm(id,r);return}colStop(id);return}
  if(E.on&&api.playing()&&E.cur[id]===r&&E.pend[id]==null){colStop(id);return} /* a playing clip: click again stops it */
  E.pend[id]=r;ensureOn()}
 function colStop(id){if(!E.on)return;E.pend[id]=-1;if(REC&&REC.id===id&&REC.st==='arm')recCancel('');dirty=true}
 function sceneLaunch(r,noStart){const L=LS();if(!L.rows[r])return;cols().forEach(c=>{if(REC&&REC.id===c.id&&REC.st!=='fin')return;E.pend[c.id]=filled(r,c)?r:-1});E.pendScene=r;if(!noStart)ensureOn();dirty=true}
 function stopAll(){if(!E.on)return;cols().forEach(c=>{E.pend[c.id]=-1});dirty=true}

 /* ---------- looper: playback ---------- */
 const SRC={},OUT={},BUF={};let busy=0;
 const actx=()=>api.ctx();
 function outFor(id){if(OUT[id])return OUT[id];const ac=actx();const g=ac.createGain();g.gain.value=1;let ok=false;try{const M=window.__mixer;if(M?.addStrip){M.addStrip({id:'live'+id,name:'Loop '+id.slice(1),node:g,group:'Live'});ok=true}}catch(e){}if(!ok)g.connect(api.out());OUT[id]=g;return g}
 const rate=cl=>api.bpm()/(cl.bpm||api.bpm());
 function srcStop(id,t){const s=SRC[id];if(!s)return;delete SRC[id];const ac=actx();t=Math.max(t,ac.currentTime);try{s.g.gain.setTargetAtTime(0,t,.004);s.n.stop(t+.05)}catch(e){}setTimeout(()=>{try{s.g.disconnect()}catch(e){}},Math.max(0,(t-ac.currentTime)*1000)+400)}
 function srcPlay(id,buf,cl,t,off){const ac=actx();const n=ac.createBufferSource(),g=ac.createGain();n.buffer=buf;n.playbackRate.value=rate(cl);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.004);n.connect(g);g.connect(outFor(id));
  off=Math.max(0,off||0);n.start(t,off);const dur=buf.duration-off;n.stop(t+dur/rate(cl)+.01);SRC[id]={n,g,t0:t-off/rate(cl),buf,key:null};return SRC[id]}
 function loopLaunch(id,r,B,t){srcStop(id,t);E.ph=E.ph||{};if(r>=0)E.ph[id]=B}
 function loopBar(B,t){const L=LS();for(let i=1;i<=L.nloop;i++){const id='L'+i,r=E.cur[id];if(!(r>=0))continue;const k=ckey(r,id),cl=L.clips[k];if(!cl)continue;const b=BUF[k];if(!b){loadClip(k);continue}
  const ph=E.ph?.[id]??B,bars=Math.max(1,cl.bars);if((B-ph)%bars===0||!SRC[id]){if(SRC[id])srcStop(id,t);const off=((B-ph)%bars)*api.barDur()*rate(cl);if(off<b.duration-.05){const s=srcPlay(id,b,cl,t,off);s.key=k}}}}

 /* ---------- looper: recorded audio kept in IndexedDB ---------- */
 let DBP=null;const db=()=>DBP||(DBP=new Promise((res,rej)=>{const q=indexedDB.open('pulse16-live',1);q.onupgradeneeded=()=>q.result.createObjectStore('layers',{keyPath:'id'});q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}));
 const dbDo=(mode,fn)=>db().then(d=>new Promise((res,rej)=>{const tx=d.transaction('layers',mode),st=tx.objectStore('layers');const q=fn(st);tx.oncomplete=()=>res(q?.result);tx.onerror=()=>rej(tx.error)}));
 const putLayer=o=>dbDo('readwrite',st=>st.put(o)),getLayer=id=>dbDo('readonly',st=>st.get(id)),delLayer=id=>dbDo('readwrite',st=>st.delete(id)).catch(()=>{});
 const LAY={}; /* layer id -> {sr,ch:[Float32Array]} in memory once loaded */
 const loading={};
 function loadClip(k){if(loading[k]||BUF[k])return loading[k];const cl=LS().clips[k];if(!cl||!actx())return null;
  loading[k]=Promise.all(cl.layers.map(id=>LAY[id]?Promise.resolve(LAY[id]):getLayer(id).then(o=>{if(o)LAY[id]=o;return o}))).then(()=>{delete loading[k];mixClip(k)}).catch(e=>{delete loading[k];console.warn('live load',e)});return loading[k]}
 function mixClip(k){const cl=LS().clips[k];if(!cl){delete BUF[k];return null}const ac=actx(),n=cl.len,ls=cl.layers.map(id=>LAY[id]).filter(Boolean);if(!ls.length){delete BUF[k];return null}
  const b=ac.createBuffer(2,n,cl.sr||ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);ls.forEach(l=>{const s=l.ch[Math.min(c,l.ch.length-1)];const m=Math.min(n,s.length);for(let i=0;i<m;i++)d[i]+=s[i]})}BUF[k]=b;return b}
 function preloadAll(){const L=LS();Object.keys(L.clips).forEach(loadClip)}
 /* swap the playing loop for a new mix without a gap (after recording or a new layer) */
 function swapPlaying(k){const L=LS();for(const id in SRC){const s=SRC[id];if(s.key!==k)continue;const cl=L.clips[k],b=BUF[k];if(!cl||!b){srcStop(id,actx().currentTime);continue}
  const ac=actx(),t=ac.currentTime+.06,off=(t-s.t0)*rate(cl);srcStop(id,t);if(off>=0&&off<b.duration-.05){const n=srcPlay(id,b,cl,t,off);n.key=k}}}

 /* ---------- looper: recording ---------- */
 let STREAM=null,INS=null,CAP=null,ZERO=null,MON=null,CH=[],REC=null,WK=false;
 const PROC=`class C extends AudioWorkletProcessor{constructor(){super();this.on=true;this.n=0;this.b=[[],[]];this.f=-1;this.port.onmessage=e=>{if(e.data==='stop')this.on=false}}
 process(ins){const x=ins[0];if(x&&x.length){if(this.f<0)this.f=currentFrame;for(let c=0;c<2;c++)this.b[c].push((x[c]||x[0]).slice());this.n+=x[0].length;
  if(this.n>=2048){const ch=this.b.map(a=>{const o=new Float32Array(this.n);let p=0;a.forEach(s=>{o.set(s,p);p+=s.length});return o});this.port.postMessage({f:this.f,ch},ch.map(a=>a.buffer));this.b=[[],[]];this.n=0;this.f=-1}}return this.on}}
 registerProcessor('p16-live-cap',C)`;
 const inDev=()=>localStorage.getItem('pulse16liveinput')||'';
 async function openInput(){const ac=actx();if(STREAM&&STREAM.active&&INS)return true;
  const dev=inDev();STREAM=await navigator.mediaDevices.getUserMedia({audio:{deviceId:dev&&dev!=='default'?{exact:dev}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:2,latency:0}});
  INS=ac.createMediaStreamSource(STREAM);monitor();devices();return true}
 function closeInput(){capOff();try{INS?.disconnect()}catch(e){}INS=null;STREAM?.getTracks().forEach(t=>t.stop());STREAM=null}
 function monitor(){const on=$('lvMon')?.checked&&INS;if(on&&!MON){MON=actx().createGain();INS.connect(MON);MON.connect(api.out())}else if(!on&&MON){try{INS?.disconnect(MON)}catch(e){}try{MON.disconnect()}catch(e){}MON=null}}
 async function capOn(){const ac=actx();if(CAP)return;if(!WK){const u=URL.createObjectURL(new Blob([PROC],{type:'text/javascript'}));await ac.audioWorklet.addModule(u);URL.revokeObjectURL(u);WK=true}
  CAP=new AudioWorkletNode(ac,'p16-live-cap',{numberOfInputs:1,numberOfOutputs:1,channelCount:2,channelCountMode:'explicit'});CH=[];CAP.port.onmessage=e=>{CH.push(e.data);if(REC)recPoll()};
  ZERO=ac.createGain();ZERO.gain.value=0;INS.connect(CAP);CAP.connect(ZERO);ZERO.connect(ac.destination)} /* the capture runs only while a loop is recorded (keeps the audio thread light) */
 function capOff(){if(!CAP)return;try{CAP.port.postMessage('stop')}catch(e){}try{INS?.disconnect(CAP)}catch(e){}try{CAP.disconnect()}catch(e){}try{ZERO.disconnect()}catch(e){}CAP=null;ZERO=null;CH=[]}
 const latency=()=>{const ac=actx(),tr=STREAM?.getAudioTracks?.()[0],il=+(tr?.getSettings?.().latency||0);return (ac.outputLatency||0)+(ac.baseLatency||0)+il+(+localStorage.getItem('pulse16livelat')||0)/1000}; /* what you play reaches the app this much after the beat you heard */
 function grab(t0,t1){const ac=actx(),sr=ac.sampleRate,f0=Math.round(t0*sr),n=Math.max(1,Math.round((t1-t0)*sr)),o=[new Float32Array(n),new Float32Array(n)];let last=f0;
  CH.forEach(c=>{const a=c.f,len=c.ch[0].length;const s=Math.max(f0,a),e=Math.min(f0+n,a+len);if(e>s){for(let k=0;k<2;k++)o[k].set(c.ch[k].subarray(s-a,e-a),s-f0);last=Math.max(last,e)}});return {ch:o,got:last-f0,n}}
 async function recArm(id,r,dub){const L=LS();if(REC&&REC.st!=='fin'){if(REC.id===id&&REC.st==='rec'&&!REC.bars){REC.stopAsk=true;dirty=true;return}say('A loop is already being recorded. Wait for it to finish.');return}
  api.init();const ac=actx();try{await ac.resume()}catch(e){}
  try{await openInput()}catch(e){say('The input could not be opened: '+(e.message||e)+'. Allow the microphone for this page, or pick another input below.');return}
  const k=ckey(r,id),cl=L.clips[k];if(dub&&!cl)dub=false;
  REC={id,r,k,dub,st:'arm',bars:dub?cl.bars:(+L.len||0),bpm:api.bpm(),cnt:!api.playing()};
  if(!dub){E.pend[id]=-1}
  try{await capOn()}catch(e){REC=null;say('Recording is not possible here: '+(e.message||e));return}
  ensureOn();say(dub?'Adding a layer from the next bar, one pass.':api.playing()?'Recording starts on the next bar.':'One bar to count in, then recording starts.');dirty=true}
 function recBar(B,t){const R=REC;if(!R)return;const L=LS();
  if(R.st==='arm'){if(E.fresh)return;if(R.dub){const ph=E.ph?.[R.id]??B,bars=Math.max(1,L.clips[R.k]?.bars||1);R.off=((B-ph)%bars+bars)%bars}
   if(R.cnt){R.cnt=false;return} /* one bar to count in when the music was stopped */R.st='rec';R.startBar=B;R.t0=t+latency();R.barT=t;dirty=true;return}
  if(R.st==='rec'){if(R.stopAsk&&!R.bars)R.bars=Math.max(1,B-R.startBar);if(R.bars&&B>=R.startBar+R.bars){R.st='fin';R.t1=R.t0+(B-R.startBar)*api.barDur();R.endBar=B;R.endT=t;
    if(!R.dub){const ac=actx(),g=grab(R.t0,R.t1),b=ac.createBuffer(2,g.n,ac.sampleRate);b.copyToChannel(g.ch[0],0);b.copyToChannel(g.ch[1],1); /* the first pass plays what is there already; the rest follows in a moment */
     L.clips[R.k]={bars:R.bars,bpm:R.bpm,sr:ac.sampleRate,len:g.n,layers:[]};BUF[R.k]=b;srcStop(R.id,t);E.cur[R.id]=R.r;E.at[R.id]=t;E.ph=E.ph||{};E.ph[R.id]=B;E.startBar[R.id]=B}
    dirty=true}}}
 function recPoll(){const R=REC;if(!R||R.st!=='fin')return;const ac=actx(),sr=ac.sampleRate;const lastF=CH.length?CH[CH.length-1].f+CH[CH.length-1].ch[0].length:0;if(lastF<Math.round(R.t1*sr))return;recDone()}
 async function recDone(){const R=REC;if(!R||R.done)return;R.done=true;const L=LS(),g=grab(R.t0,R.t1);capOff();
  const id='lv'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),sr=actx().sampleRate;let ch=g.ch;
  if(R.dub){const cl=L.clips[R.k];if(!cl){REC=null;dirty=true;return}const n=cl.len,o=[new Float32Array(n),new Float32Array(n)],sh=Math.round((R.off||0)*n/Math.max(1,cl.bars)),rt=rate(cl),m=Math.min(n,Math.floor(g.n*rt));
   for(let c=0;c<2;c++){const s=ch[c];for(let j=0;j<m;j++)o[c][(sh+j)%n]+=s[Math.min(g.n-1,Math.floor(j/rt))]}ch=o} /* the new layer lines up with the loop wherever you started it */
  const lay={id,sr,ch};LAY[id]=lay;try{await putLayer(lay)}catch(e){say('The take could not be stored on this PC: '+(e.message||e))}
  const cl=L.clips[R.k];if(cl){cl.layers.push(id);mixClip(R.k);swapPlaying(R.k)}
  REC=null;api.save();say(R.dub?'Layer added. ↶ takes it away again.':'Loop recorded. It plays on; click it to stop, ● to add a layer.');dirty=true;render()}
 function recCancel(msg){const R=REC;REC=null;capOff();if(R&&!R.dub&&R.st==='fin'){const L=LS();const cl=L.clips[R.k];if(cl&&!cl.layers.length){delete L.clips[R.k];delete BUF[R.k];srcStop(R.id,actx()?.currentTime||0)}}if(msg)say(msg);dirty=true;render()}
 async function undoLayer(id){const L=LS(),r=E.cur[id]>=0?E.cur[id]:lastRow(id);if(r==null)return;const k=ckey(r,id),cl=L.clips[k];if(!cl)return;const lid=cl.layers.pop();if(lid){delLayer(lid);delete LAY[lid]}
  if(!cl.layers.length){delete L.clips[k];delete BUF[k];if(E.cur[id]===r){srcStop(id,actx()?.currentTime||0);E.cur[id]=-1}}else{mixClip(k);swapPlaying(k)}api.save();render();say(cl.layers.length?'Last layer taken away.':'Loop removed.')}
 function clearClip(r,id){const L=LS(),k=ckey(r,id),cl=L.clips[k];if(!cl)return;cl.layers.forEach(l=>{delLayer(l);delete LAY[l]});delete L.clips[k];delete BUF[k];if(E.cur[id]===r){srcStop(id,actx()?.currentTime||0);E.cur[id]=-1}api.save();render()}
 const lastRow=id=>{const L=LS();for(let r=L.rows.length-1;r>=0;r--)if(L.clips[ckey(r,id)])return r;return null};

 /* ---------- UI ---------- */
 let dirty=true,EDIT=false;
 const sec=document.createElement('section');sec.className='mod live';sec.dataset.mod='live';sec.id='liveUi';
 sec.innerHTML=`<div class="dhead"><h2><span class="mh" style="cursor:default">Live</span></h2></div><div class="mb">
 <div class="lvbar">
  <button class="btn" type="button" id="lvOn" aria-pressed="false" title="Live on: the grid below decides who plays. Off: the app plays as before">Live off</button>
  <button class="btn" type="button" id="lvPlay" title="Start or stop the music (Space does the same)">▶ Play</button>
  <button class="btn" type="button" id="lvStopAll" title="Every column stops on the next bar; the music keeps time">■ Stop all clips</button>
  <label class="lvl">Start at <select id="lvQ" title="When a clip or row you click starts"><option value="1">Next bar</option><option value="2">Next 2 bars</option><option value="4">Next 4 bars</option></select></label>
  <span class="lvpos" id="lvPos" aria-live="off">—</span>
  <span class="lvsp"></span>
  <button class="btn" type="button" id="lvEdit" aria-pressed="false" title="Edit grid: click a cell to give that instrument a part in that row, or to leave it out">Edit grid</button>
  <button class="btn" type="button" id="lvAddRow" title="Add a row (song part)">+ Row</button>
  <button class="btn" type="button" id="lvFromSong" title="Make the rows from your Song parts (Song tab)">Rows from Song</button>
 </div>
 <div class="lvgrid" id="lvGrid"></div>
 <div class="lvbar lvlp">
  <b class="lvt">Looper</b>
  <label class="lvl">Input <select id="lvIn" title="Your guitar, keyboard or microphone (the audio interface input)"></select></label>
  <label class="lvl">Length <select id="lvLen" title="How long a new loop is. Free: press ● again to end it on the next bar"><option value="1">1 bar</option><option value="2">2 bars</option><option value="4">4 bars</option><option value="8">8 bars</option><option value="0">Free</option></select></label>
  <label class="chk" title="Hear the input through the app. Leave off if your amp or audio interface already lets you hear yourself"><input type="checkbox" id="lvMon"> Hear input</label>
  <label class="lvl" title="If your loops come in late or early, move them here (milliseconds; minus = earlier)">Timing fix <input type="number" id="lvLat" step="5" min="-200" max="200" style="width:64px"> ms</label>
  <button class="btn" type="button" id="lvLoopMore" title="Another looper track">+ Loop track</button>
 </div>
 <p class="lvmsg" id="lvMsg"></p>
 <p class="lvhint">Click a clip to start it on the next bar, click it again to stop. ▶ on a row switches the whole band to that part. Empty loop cells: click to record from the next bar. <b>Edit grid</b> shows each row's beat, band and chords, and lets you choose who plays in each row.</p>
 </div>`;
 const say=t=>{const m=$('lvMsg');if(m)m.textContent=t||''};

 function rowHead(r,row){const L=LS(),has=api.loops(),cur=api.cur(),pats=has.map((h,i)=>h||i===cur?`<option value="${i}"${+row.loop===i&&row.loop!==null&&row.loop!==''?' selected':''}>${'ABCDEFGH'[i]}</option>`:'').join('');
  const po=api.progOpts().replace(/ selected(="")?/g,'');
  return `<div class="lvrh"><button class="lvsc" type="button" data-scene="${r}" title="Play this row: the whole band switches to ${esc(row.name)} together">▶</button>
   <input class="lvnm" data-rk="name" data-r="${r}" value="${esc(row.name)}" aria-label="Row name" maxlength="24">
   <button class="lvx" type="button" data-delrow="${r}" title="Remove this row (click twice)" aria-label="Remove row">✕</button>
   <div class="lvrs"><label title="Drum pattern in this row">Beat <select data-rk="loop" data-r="${r}"><option value="">Now</option>${pats}</select></label>
   <label title="How the band plays in this row">Band <select data-rk="bv" data-r="${r}"><option value="">As set</option>${Object.entries(BV).map(([k,v])=>`<option value="${k}"${+row.bv===+k?' selected':''}>${v}</option>`).join('')}</select></label>
   <label title="Chords in this row">Chords <select data-rk="prog" data-r="${r}" class="lvpr"><option value="">As set</option>${po}</select></label></div></div>`}
 function render(){const g=$('lvGrid');if(!g)return;const L=LS(),C=cols();
  let h=`<div class="lvtable" style="--cols:${C.length}"><div class="lvcorner"></div>`+C.map(c=>`<div class="lvch" style="--c:${c.c}" title="${esc(c.n)}${c.on?'':' (switched off)'}">${esc(c.n)}</div>`).join('');
  L.rows.forEach((row,r)=>{h+=rowHead(r,row)+C.map(c=>`<button type="button" class="lvc${filled(r,c)?' f':''}${c.k==='l'?' lp':''}" data-r="${r}" data-c="${c.id}" style="--c:${c.c}" aria-label="${esc(c.n)}, ${esc(row.name)}"><i></i><span>${c.k==='l'?(L.clips[ckey(r,c.id)]?L.clips[ckey(r,c.id)].bars+(L.clips[ckey(r,c.id)].bars>1?' bars':' bar'):'●'):!filled(r,c)?'':c.k==='d'?'Beat '+(row.loop!=null&&row.loop!==''?'ABCDEFGH'[+row.loop]:''):(row.bv?BV[row.bv]:'Plays')}</span></button>`).join('')});
  h+=`<div class="lvrh lvft"><span class="lvftl">Stop</span></div>`+C.map(c=>`<div class="lvf"><button type="button" class="lvst" data-stop="${c.id}" title="Stop ${esc(c.n)} on the next bar" aria-label="Stop ${esc(c.n)}">■</button>${c.k==='l'?`<button type="button" class="lvrec" data-rec="${c.id}" title="Record: adds a layer to the playing loop (one pass), or a new loop in the row that plays" aria-label="Record ${esc(c.n)}">●</button><button type="button" class="lvun" data-undo="${c.id}" title="Take the last layer away" aria-label="Undo last layer">↶</button>`:''}</div>`).join('')+'</div>';
  g.innerHTML=h;g.querySelectorAll('select[data-rk="prog"]').forEach(s=>{s.value=L.rows[+s.dataset.r]?.prog||''});dirty=true;paint()}
 /* the state of each cell: playing, waiting for the bar, recording */
 let lastSig='';function paint(){if(!dirty&&!(REC||Object.keys(E.pend).length||E.on&&api.playing()))return;dirty=false;const g=$('lvGrid');if(!g)return;const ac=actx(),now=ac?.currentTime||0,L=LS(),pl=api.playing();
  $('lvOn').textContent=E.on?'Live on':'Live off';$('lvOn').setAttribute('aria-pressed',E.on);$('lvOn').classList.toggle('on',E.on);$('lvPlay').textContent=pl?'■ Stop':'▶ Play';
  const pos=api.pos();const p=$('lvPos');if(p){if(E.on&&pos!=null&&E.scene>=0){const b=pos-E.sceneBar,beats=api.beats();const bi=Math.max(0,Math.floor(b));p.textContent=`${L.rows[E.scene]?.name||''} · bar ${bi+1}.${Math.floor((b-bi)*beats)+1}`}else p.textContent=E.on?(pl?'Live':'Live · stopped'):'Off: the app plays as usual'}
  g.querySelectorAll('.lvc').forEach(b=>{const r=+b.dataset.r,id=b.dataset.c,cur=E.cur[id]===r,heard=cur&&(E.at[id]||0)<=now+.02,pend=E.pend[id];
   const playing=E.on&&pl&&cur&&heard,q=E.on&&pend===r,qs=E.on&&pl&&cur&&pend!=null&&pend!==r;
   const rc=REC&&REC.id===id&&REC.r===r?REC.st:'';
   b.classList.toggle('p',playing);b.classList.toggle('q',!!q);b.classList.toggle('qs',!!qs);b.classList.toggle('rec',rc==='rec'||rc==='fin'&&REC.dub);b.classList.toggle('arm',rc==='arm');
   if(rc==='rec'&&pos!=null&&REC.bars){b.style.setProperty('--pr',Math.max(0,Math.min(1,(pos-REC.startBar)/REC.bars)).toFixed(2))}else if(playing&&id[0]==='L'){const cl=L.clips[ckey(r,id)];const ph=E.ph?.[id];if(cl&&ph!=null&&pos!=null)b.style.setProperty('--pr',((((pos-ph)%cl.bars)+cl.bars)%cl.bars/cl.bars).toFixed(2))}else b.style.removeProperty('--pr')});
  g.querySelectorAll('.lvsc').forEach(b=>{const r=+b.dataset.scene;b.classList.toggle('p',E.on&&pl&&E.scene===r&&E.pendScene==null);b.classList.toggle('q',E.on&&E.pendScene===r)})}
 setInterval(()=>{if(sec.offsetParent!==null)paint();if(REC?.st==='fin'&&!REC.done)recPoll()},90);

 sec.addEventListener('click',e=>{const t=e.target.closest('button');if(!t||!sec.contains(t))return;const L=LS(),ds=t.dataset;
  if(t.id==='lvOn'){if(E.on){E.on=false;Object.keys(SRC).forEach(k=>srcStop(k,actx()?.currentTime||0));if(REC)recCancel('');E.cur={};E.pend={};E.scene=-1;E.pendScene=null;api.refresh()}else turnOn();dirty=true;paint();return}
  if(t.id==='lvPlay'){if(api.playing())api.stop();else{api.init();if(E.on)E.fresh=true;api.start()}dirty=true;return}
  if(t.id==='lvStopAll'){stopAll();return}
  if(t.id==='lvEdit'){EDIT=!EDIT;t.setAttribute('aria-pressed',EDIT);t.classList.toggle('on',EDIT);sec.classList.toggle('lvediting',EDIT);return}
  if(t.id==='lvAddRow'){L.rows.push({name:'Part '+(L.rows.length+1),loop:null,bv:null,prog:'',cells:{}});api.save();render();return}
  if(t.id==='lvFromSong'){const A=api.S().arr;if(!A?.length){say('There are no Song parts yet (Song tab). The rows stay as they are.');return}
   const old=L.rows;L.rows=A.map(x=>({name:x.name,loop:x.loop??null,bv:x.bv?+x.bv:null,prog:x.prog||'',cells:{}}));
   if(Object.keys(L.clips).length){/* loops stay in their row numbers */}api.save();render();say(`${A.length} rows made from your Song parts.`+(old.length>L.rows.length&&Object.keys(L.clips).some(k=>+k.split(':')[0]>=L.rows.length)?' Some loops are in rows that no longer exist; add rows to get them back.':''));return}
  if(t.id==='lvLoopMore'){if(L.nloop>=8)return;L.nloop++;api.save();render();return}
  if(ds.scene!=null){sceneLaunch(+ds.scene);return}
  if(ds.delrow!=null){const r=+ds.delrow;if(t.dataset.arm!=='1'){t.dataset.arm='1';t.classList.add('arm');t.title='Click again to remove';setTimeout(()=>{t.dataset.arm='';t.classList.remove('arm')},2500);return}
   if(L.rows.length<=1)return;Object.keys(L.clips).forEach(k=>{const [rr,id]=k.split(':');if(+rr===r)clearClip(r,id)});const nc={};Object.entries(L.clips).forEach(([k,v])=>{const [rr,id]=k.split(':');nc[(+rr>r?+rr-1:+rr)+':'+id]=v});
   Object.keys(BUF).forEach(k=>delete BUF[k]);L.clips=nc;L.rows.splice(r,1);for(const id in E.cur){if(E.cur[id]===r)E.cur[id]=-1;else if(E.cur[id]>r)E.cur[id]--}if(E.scene===r)E.scene=-1;else if(E.scene>r)E.scene--;E.pend={};preloadAll();api.save();render();return}
  if(ds.stop){colStop(ds.stop);return}
  if(ds.rec){const id=ds.rec,r=E.cur[id];if(r>=0&&L.clips[ckey(r,id)]){recArm(id,r,true);return}
   const row=E.scene>=0?E.scene:0;let rr=row;if(L.clips[ckey(rr,id)]){rr=L.rows.findIndex((_,i)=>!L.clips[ckey(i,id)]);if(rr<0){say('Every row already has a loop on this track. Clear one first (Edit grid, then click it).');return}}recArm(id,rr);return}
  if(ds.undo){undoLayer(ds.undo);return}
  if(t.classList.contains('lvc')){const r=+ds.r,id=ds.c,c=cols().find(x=>x.id===id);if(!c)return;
   if(EDIT){if(c.k==='l'){if(!L.clips[ckey(r,id)])return;if(t.dataset.arm!=='1'){t.dataset.arm='1';say('Click the loop again to delete it.');setTimeout(()=>{t.dataset.arm=''},2500);return}clearClip(r,id);say('Loop deleted.');return}
    const row=L.rows[r];row.cells=row.cells||{};const was=filled(r,c);if(row.cells._only){C0(row)}row.cells[id]=was?0:1;api.save();render();return}
   cellLaunch(r,id)}});
 const C0=row=>{const only=row.cells;delete only._only;cols().forEach(c=>{if(c.k!=='l'&&only[c.id]==null)only[c.id]=0})}; /* a row made for a few instruments: the rest are written out as empty before you edit it */
 sec.addEventListener('change',e=>{const t=e.target,L=LS();if(t.dataset.rk){const r=+t.dataset.r,row=L.rows[r];if(!row)return;const k=t.dataset.rk;row[k]=k==='name'?t.value:k==='bv'?(t.value?+t.value:null):k==='loop'?(t.value===''?null:+t.value):t.value;api.refresh();api.save();if(k!=='name')render();return} /* heard at once while playing (Dary: every change in real time) */
  if(t.id==='lvQ'){L.q=+t.value;api.save();return}if(t.id==='lvLen'){L.len=+t.value;api.save();return}
  if(t.id==='lvIn'){localStorage.setItem('pulse16liveinput',t.value);if(STREAM){const was=!!REC;if(!was){closeInput();openInput().catch(err=>say('The input could not be opened: '+err.message))}}return}
  if(t.id==='lvMon'){localStorage.setItem('pulse16livemon',t.checked?'1':'');monitor();return}
  if(t.id==='lvLat'){localStorage.setItem('pulse16livelat',String(+t.value||0));return}});
 sec.addEventListener('keydown',e=>{if(e.target.classList?.contains('lvnm')&&e.key==='Enter')e.target.blur()});
 async function devices(){const s=$('lvIn');if(!s)return;let ds=[];try{ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId!=='communications')}catch(e){}
  const v=inDev();s.innerHTML='<option value="">Default input</option>'+ds.filter(d=>d.deviceId!=='default').map((d,i)=>`<option value="${esc(d.deviceId)}">${esc(d.label||'Input '+(i+1))}</option>`).join('');if([...s.options].some(o=>o.value===v))s.value=v}

 function setup(){const L=LS();$('lvQ').value=String(L.q);$('lvLen').value=String(L.len);$('lvMon').checked=localStorage.getItem('pulse16livemon')==='1';$('lvLat').value=+localStorage.getItem('pulse16livelat')||0;devices();render()}
 const place=()=>{const cs=document.querySelector('.case'),rec=document.querySelector('[data-mod=rec]');if(!cs||!rec||!window.__addTab){setTimeout(place,300);return}
  rec.after(sec);setup();window.__addTab('live','Live',sec,'Live: launch clips and song parts on the beat, loop your own playing');
  new MutationObserver(()=>{clearTimeout(place._t);place._t=setTimeout(()=>{if(sec.offsetParent!==null)render()},200)}).observe($('players')||document.body,{childList:true}); /* a band member switched on or off: the columns follow */
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-tab="live"]'))setTimeout(render,0)})};
 place();
 /* a song opened or Undo: the grid follows the saved rows */
 live.render=render;live.state=()=>({on:E.on,cur:{...E.cur},pend:{...E.pend},scene:E.scene,rec:REC?{id:REC.id,r:REC.r,st:REC.st,bars:REC.bars}:null,clips:Object.keys(LS().clips)}); /* test hook */
 live.launch=(r,id)=>id?cellLaunch(r,id):sceneLaunch(r);live.stopCol=colStop;live.stopAll=stopAll;live.setOn=v=>{if(!!v!==E.on)$('lvOn').click()};
 live.record=(id,r,dub)=>recArm(id,r,dub);live.rms=k=>{const b=BUF[k];if(!b)return null;const d=b.getChannelData(0);let q=0;for(let i=0;i<d.length;i++)q+=d[i]*d[i];return Math.sqrt(q/d.length)};live.src=()=>Object.keys(SRC);live.undo=undoLayer;
}
