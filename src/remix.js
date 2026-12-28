// Remix desk for a separated song: every stem is its own track with volume, mute, solo, pan, reverb and group,
// and can play the song as it is, start somewhere else, or vamp (repeat) any bars. The app's drums and band can
// play along: they follow the song's tempo, key and chords, found by listening to the stems (analyze.js).
// Everything is heard while you change it, steered from here or from the Mixer, and can be exported as a new mix.
import {analyze,grid,SR,chordLabel,keyLabel} from './analyze.js';
import {renderBand} from './bounce.js';
const PCN=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'],QS=['maj','min','7','min7','maj7'];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const GROUPS=['A','B','C','D'];
let N=0;

function css(){if(document.getElementById('rmxCss'))return;const s=document.createElement('style');s.id='rmxCss';s.textContent=`
.rmx{background:var(--panel,#16161c);border:1px solid #2c2c35;border-radius:12px;padding:10px 12px;margin:6px 0;display:flex;flex-direction:column;gap:8px;font-size:13px;width:100%;box-sizing:border-box}
.rmx .rmxh{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.rmx .rmxh b{font-size:15px}.rmx small{color:var(--dim,#9a9aa6)}
.rmx .rr{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}.rmx .rr label{display:inline-flex;align-items:center;gap:6px}
.rmx input[type=number]{width:64px;background:var(--soft,#1f1f27);color:inherit;border:1px solid #3f3f46;border-radius:6px;padding:3px 5px}
.rmx select,.rmx input[type=text]{background:var(--soft,#1f1f27);color:inherit;border:1px solid #3f3f46;border-radius:6px;padding:3px 5px}
.rmx .chs{display:flex;flex-wrap:wrap;gap:3px;max-height:96px;overflow:auto}.rmx .chs button{font:inherit;font-size:11px;min-width:46px;padding:2px 4px;border-radius:5px;border:1px solid #33333d;background:var(--soft,#1f1f27);color:inherit;cursor:pointer;text-align:left}
.rmx .chs button i{font-style:normal;color:var(--dim,#9a9aa6);margin-right:3px}.rmx .chs button.now{background:#2f6f3f;border-color:#3fb950}.rmx .chs button.vamp{border-color:#9fb4ff}
.rmx .tw{overflow-x:auto}.rmx table{border-collapse:collapse;width:100%;min-width:860px}.rmx td,.rmx th{padding:3px 5px;text-align:left;white-space:nowrap}.rmx th{font-weight:600;color:var(--dim,#9a9aa6);font-size:12px}
.rmx tr.off td{opacity:.55}.rmx td input[type=range]{width:84px}.rmx .ms{min-width:26px;padding:2px 6px}.rmx .ms.on{background:#d29922;color:#111}.rmx .ms.s.on{background:#3fb950}
.rmx .led{will-change:transform;display:inline-block;width:8px;height:8px;border-radius:50%;background:#333;margin-right:4px;vertical-align:middle}.rmx .led.lit{background:#3fb950;box-shadow:0 0 calc(var(--l,0)*8px) #3fb950}
.rmx .pt.on{background:#3fb950;color:#111}.rmx .note{color:#d29922}`;document.head.append(s)}

/* api: {ctx, out, toWav(buf)->Blob, addTake(buf,name), takes()->[{id,name,buf}]} */
export function remixDesk(box,stems,song,api){css();const P=window.__p16||null,ac=api.ctx(),id='rmx'+(++N),key='pulse16rmx:'+song,title=()=>api.title?.()||song; /* title: the name the song has now, if it was renamed */
 const saved=JSON.parse(localStorage.getItem(key)||'null')||{};
 const ST={tr:saved.tr||{},groups:saved.groups||{A:{n:'Vocals',v:100},B:{n:'Group B',v:100},C:{n:'Group C',v:100},D:{n:'Group D',v:100}},an:saved.an||null,len:saved.len||0,loop:!!saved.loop,from:saved.from||1,
  follow:saved.follow||{on:false,src:'song'},split:!!saved.split,added:saved.added||[],snap:saved.snap||null,edits:saved.edits||{},efmt:saved.efmt||'wav'};
 const store=()=>{try{localStorage.setItem(key,JSON.stringify(ST))}catch(e){}};
 /* the tracks: the stems, the vocal split, and any takes added */
 const T=stems.map(s=>({k:s.k,g:s.g,name:s.name,buf:s.buf,mx:s.mx}));
 /* what the song is read from: drums, bass, vocals and the rest. Tracks of one group (kick, snare...; lead and backing vocals) are added up */
 const SIG=['drums','bass','other','vocals'],signals=async()=>{const sig={};for(const t of T){const g=SIG.includes(t.k)?t.k:t.g==='guitar'||t.g==='piano'?'other':t.g;if(!SIG.includes(g))continue;const m=await mono(t.buf);if(!sig[g])sig[g]=m;else for(let i=0;i<Math.min(m.length,sig[g].length);i++)sig[g][i]+=m[i]}if(!Object.keys(sig).length)sig.mix=await mono(T[0].buf);return sig};
 const trS=k=>ST.tr[k]||(ST.tr[k]={v:100,p:50,r:0,m:false,s:false,g:'',mode:'song',a:1,b:0,at:1});
 /* Dary (Dec 12): with the band, usually only the singing plays; the other tracks are for sampling. So the first time the band
    plays along with a song, every track except the vocals starts muted (once per song; un-mute any track to bring it back) */
 function vocalOnly(){if(ST.vo)return;ST.vo=1;if(!T.some(t=>/^(vocals|lead|back)$/.test(t.k)))return;T.forEach(t=>{if(!/^(vocals|lead|back)$/.test(t.k)&&!t.k.startsWith('take:'))trS(t.k).m=true});
  if(ST.split)trS('vocals').m=true;apply()}
 function splitVocals(){const v=T.find(t=>t.k==='vocals');if(!v||T.some(t=>t.k==='lead'))return;const b=v.buf,n=b.length,L=b.getChannelData(0),R=b.getChannelData(b.numberOfChannels>1?1:0);
  const mid=new AudioBuffer({numberOfChannels:1,length:n,sampleRate:b.sampleRate}),side=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:b.sampleRate});
  const m0=mid.getChannelData(0),s0=side.getChannelData(0),s1=side.getChannelData(1);
  for(let i=0;i<n;i++){const M=(L[i]+R[i])*.5,S=(L[i]-R[i])*.5;m0[i]=M;s0[i]=S;s1[i]=-S}
  T.push({k:'lead',name:'Lead vocal (middle)',buf:mid},{k:'back',name:'Backing vocals (sides)',buf:side});
  if(!ST.split){ST.split=true;trS('lead').g='A';trS('back').g='A';trS('vocals').m=true;ST.groups.A.n=ST.groups.A.n||'Vocals'}}
 if(ST.split)splitVocals();
 ST.added.forEach(a=>{const t=api.takes().find(x=>x.name===a);if(t&&t.buf)T.push({k:'take:'+a,name:t.label||a,buf:t.buf})});

 /* ---------- audio graph: track gain (volume, mute, solo, its group) > pan > out, with a reverb send.
    When the Mixer offers strips (window.__mixer.addStrip), each track is a strip there and the Mixer takes it on to the output ---------- */
 const NODES={};
 function nodes(t){if(NODES[t.k])return NODES[t.k];const g=ac.createGain(),p=ac.createStereoPanner(),snd=ac.createGain();g.channelCount=2;g.channelCountMode='explicit';g.gain.value=0;g.connect(p);snd.gain.value=0;p.connect(snd);try{const v=P?.verb?.();if(v)snd.connect(v)}catch(e){}
  if(t.mx){p.connect(t.mx);return NODES[t.k]={g,p,snd,mx:t.mx}} /* the stem already has its channel in the Mixer (made by the stem player) */
  const mx=ac.createGain();p.connect(mx); /* the Mixer's own fader works on this node (EQ, pan, mute and solo there come after it) */
  let strip=false;try{const M=window.__mixer;if(M?.addStrip){M.addStrip({id:pid(t.k,'mx'),name:t.name,node:mx,group:'Stems'});strip=true}}catch(e){}if(!strip)mx.connect(api.out());
  return NODES[t.k]={g,p,snd,mx}}
 const anySolo=()=>T.some(t=>trS(t.k).s)||GROUPS.some(g=>T.some(t=>trS(t.k).g===g)&&ST.groups[g].s);
 const level=t=>{const s=trS(t.k),gr=s.g?ST.groups[s.g]:null,so=anySolo();if(s.m||gr?.m)return 0;if(so&&!s.s&&!gr?.s)return 0;return (s.v/100)**1.6*(gr?(gr.v/100)**1.6:1)*stemLv(t.k)};
 const stemLv=k=>{try{const v=api.stemOn?.(k==='lead'||k==='back'?'vocals':k);return v==null?1:v}catch(e){return 1}}; /* the stem player's own on/off and volume (Vocals, Drums…) count here too */
 function apply(){const now=ac.currentTime;T.forEach(t=>{const n=nodes(t),s=trS(t.k);n.g.gain.setTargetAtTime(level(t),now,.02);n.p.pan.setTargetAtTime((s.p-50)/50,now,.02);n.snd.gain.setTargetAtTime((s.r/100)**1.5*.8,now,.03)});store();lights()}

 /* ---------- song facts: tempo, bar 1, key, chords ---------- */
 let A=ST.an,FEAT=null;
 const bars=()=>A?.nBars||1,barDur=()=>A?.barDur||2,chordOf=b=>{const e=ST.edits[b];if(e!==undefined)return e;return A?.chords?.[b]??null};
 async function mono(buf){const n=Math.ceil(buf.duration*SR),oc=new OfflineAudioContext(1,n,SR),s=oc.createBufferSource();s.buffer=buf;s.connect(oc.destination);s.start();return (await oc.startRendering()).getChannelData(0)}
 async function listen(){info.textContent='Listening to the song: tempo, bar 1, key and chords…';await new Promise(r=>setTimeout(r,30));
  const sig=await signals();
  const r=analyze(sig);FEAT=r.feat;A={bpm:r.bpm,d0:r.d0,barDur:r.barDur,nBars:r.nBars,key:r.key,minor:r.minor,chords:r.chords,auto:{bpm:r.bpm,d0:r.d0}};ST.an=A;ST.edits={};if(!ST.len)ST.len=0;store();render()}
 async function regrid(bpm,d0){if(!FEAT){info.textContent='Listening again…';await new Promise(r=>setTimeout(r,30));const sig=await signals();FEAT=analyze(sig).feat}
  const was=E.on;if(was)stopPlay();const g=grid(FEAT,bpm,d0);A={...A,bpm:g.bpm,d0:g.d0,barDur:g.barDur,nBars:g.nBars,key:g.key,minor:g.minor,chords:g.chords};ST.an=A;ST.edits={};store();render();if(was)play()}

 /* ---------- which bar of the song each track plays in each bar of the remix ---------- */
 const len=()=>ST.len>0?ST.len:bars();
 function srcBar(t,b){const s=trS(t.k);if(s.mode==='off')return null;const a=Math.max(1,s.a)-1,z=(s.b>0?Math.min(s.b,bars()):bars())-1,at=Math.max(1,s.at)-1,k=b-at;if(k<0||z<a)return null;
  if(s.mode==='vamp')return a+(k%(z-a+1));const sb=a+k;return sb<=z?sb:null}
 const songBar=b=>{const src=ST.follow.src,t=T.find(x=>x.k===src);if(!t)return b<bars()?b:null;return srcBar(t,b)};
 function chordAtRemix(b){for(let k=b;k>=0;k--){const sb=songBar(k);if(sb!=null){for(let j=sb;j>=0;j--){const c=chordOf(j);if(c)return c}}}for(let j=0;j<bars();j++){const c=chordOf(j);if(c)return c}return null}

 /* ---------- the player: schedules each bar of each track a little ahead, so every change is heard at the next bar ---------- */
 const E={on:false,T0:0,next:0,start:0,timer:0,cur:{},rec:null,end:Infinity};
 const remixBar=b=>{const L=len();return ST.loop&&!E.rec?((b%L)+L)%L:b};
 function setFollow(on){window.__p16chord=on&&E.on&&A?(bar=>{const c=chordAtRemix(remixBar(bar+E.start));return c?{r:(c.root-A.key+12)%12,q:c.q}:null}):null;window.__p16chordSig=on?id+':'+JSON.stringify([ST.tr,ST.edits,ST.from,ST.follow.src]).length+':'+Date.now():'';P?.refresh?.()}
 function play(){if(!A)return;api.ctx().resume();stopPlay(true);E.start=Math.max(0,Math.min(len()-1,(ST.from||1)-1));
  if(bounceOn()){P.set({bpm:A.bpm,key:A.key,minor:A.minor});P.stop?.();
   if(!(BN.res&&BN.key===bandKey())){BN.want=true;E.T0=Infinity;playB.textContent='■ Stop';playB.classList.add('on');prepare().then(()=>{if(BN.want){BN.want=false;play()}},()=>{BN.want=false;playB.textContent='▶ Play remix';playB.classList.remove('on')});return}
   E.on=true;E.pre=true;E.T0=ac.currentTime+.15;startBand()}
  else if(ST.follow.on&&P){P.set({bpm:A.bpm,key:A.key,minor:A.minor});E.on=true;E.pre=false;setFollow(true);E.T0=P.start()}else{P?.stop?.();E.on=true;E.pre=false;E.T0=ac.currentTime+.12}
  E.next=0;E.cur={};E.end=Infinity;pump();lights();E.timer=setInterval(pump,40);playB.textContent='■ Stop';playB.classList.add('on');tick()}
 function stopPlay(quiet){const t=ac.currentTime;Object.values(E.cur).forEach(c=>c&&fade(c,t));E.cur={};clearInterval(E.timer);BN.want=false;stopBand(t);const was=E.on,pre=E.pre;E.on=false;E.pre=false;if(!pre)setFollow(false);
  if(pre&&!quiet){playB.textContent='▶ Play remix';playB.classList.remove('on');pos.textContent='';markNow(-1);return}
  if(was&&!quiet&&ST.follow.on)P?.stop?.();playB.textContent='▶ Play remix';playB.classList.remove('on');pos.textContent='';markNow(-1)}
 function fade(c,t){try{c.g.gain.setValueAtTime(c.g.gain.value,t);c.g.gain.linearRampToValueAtTime(0,t+.012);c.src.stop(t+.02)}catch(e){}}
 function pump(){if(!E.on)return;if(!E.pre&&ST.follow.on&&P&&!P.playing()&&ac.currentTime>E.T0+.3){stopPlay(true);return}if(E.pre)bandWatch(); /* the app's Stop stops the remix too */
  const bd=barDur();
  while(E.T0+E.next*bd<ac.currentTime+.35){const b=E.next+E.start,t=E.T0+E.next*bd;
   if(!ST.loop||E.rec){if(b>=len()){if(E.end===Infinity){E.end=t;Object.values(E.cur).forEach(c=>c&&fade(c,t));E.cur={};if(E.rec)setTimeout(()=>E.rec?.done(),(t-ac.currentTime+2.5)*1000);else setTimeout(()=>{if(E.on&&E.end===t)stopPlay()},(t-ac.currentTime+.1)*1000)}break}}
   const rb=remixBar(b);
   T.forEach(tr=>{const sb=level(tr)>0?srcBar(tr,rb):null,c=E.cur[tr.k];
    if(sb==null){if(c){fade(c,t);E.cur[tr.k]=null}return}
    if(c&&c.sb+1===sb){c.sb=sb;return} /* the same stretch of the song goes on: the sound keeps running */
    if(c)fade(c,t);const n=nodes(tr),src=ac.createBufferSource(),g=ac.createGain();src.buffer=tr.buf;src.connect(g);g.connect(n.g);
    const off=A.d0+sb*bd;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.006);
    if(off>=0)src.start(t,off);else src.start(t-off,0);E.cur[tr.k]={src,g,sb}});
   E.next++}}
 function tick(){if(!E.on)return;const b=Math.floor((ac.currentTime-E.T0)/barDur());if(b>=0){const rb=remixBar(b+E.start),tx=`Bar ${rb+1} of ${len()}`,sb=songBar(rb);if(pos.textContent!==tx)pos.textContent=tx;if(E.mk!==sb){E.mk=sb;markNow(sb)}}requestAnimationFrame(tick)}

 /* ---------- the band, rendered ahead (src/bounce.js) ----------
    Played live, the band (drums, bass, guitar, keys with their amps and effects) was more audio work than Dary's PC could do
    next to the song's tracks. So it is rendered first, in the background, exactly as it would play, and the Remix plays that
    recording into each part's mixer channel: levels, EQ, compressor, pan and echo in the mixer stay live. When the band's
    sound, the chords or the tempo change, it is rendered again and swapped in at the next bar. */
 const BN={key:'',res:null,job:null,want:false,pct:-1,err:'',cand:''};
 function bounceOn(){return !!(ST.follow.on&&P&&P.sig&&P.renderTaps&&A&&!window.__p16isRender&&localStorage.getItem('p16liveband')!=='1')}
 function bandChords(){return [...Array(len())].map((_,b)=>{const c=chordAtRemix(remixBar(b));return c?{r:(c.root-A.key+12)%12,q:c.q}:null})}
 function bandKey(){return JSON.stringify([P.sig(),A.bpm,A.key,A.minor,len(),bandChords(),P.parts()])}
 function showPrep(){const e=el.querySelector('[data-prep]');if(!e)return;e.textContent=BN.job?(BN.pct<0?'Getting the band ready: loading its sounds…':`Getting the band ready… ${Math.round(BN.pct*100)} %`):BN.err?`The band could not be prepared (${BN.err}).`:''}
 function prepare(){const k=bandKey();if(BN.res&&BN.key===k)return Promise.resolve(BN.res);if(BN.job&&BN.job.k===k)return BN.job;BN.job?.cancel?.();BN.err='';BN.pct=-1;
  const parts=P.parts();if(!parts.length){BN.key=k;BN.res={parts:{},T0:0};return Promise.resolve(BN.res)}
  const j=renderBand({ac,bars:len(),barDur:barDur(),bpm:A.bpm,key:A.key,minor:A.minor,chords:bandChords(),parts,onPct:(x,ph)=>{BN.pct=ph==='load'?-1:x;showPrep()}});
  const job=j.then(r=>{if(BN.job===job){BN.job=null;BN.key=k;BN.res=r}showPrep();return r},e=>{if(BN.job===job){BN.job=null;BN.err=e.message||String(e)}showPrep();throw e});
  job.k=k;job.cancel=()=>j.cancel?.();BN.job=job;showPrep();return job}
 function startBand(at,bar){const bd=barDur(),r=BN.res;if(!r)return;at=at??E.T0;bar=bar??0;const L=len();E.bsrc=E.bsrc||[];
  for(const [pid,buf] of Object.entries(r.parts)){const dst=P.mxIn(pid);if(!dst)continue;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf;s.connect(g);g.connect(dst);
   let rb=bar+E.start;if(ST.loop&&!E.rec){s.loop=true;s.loopStart=r.T0;s.loopEnd=r.T0+L*bd;rb=((rb%L)+L)%L}
   const off=r.T0+rb*bd;if(off>=buf.duration)continue;if(bar>0){g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(1,at+.01)}s.start(at,Math.max(0,off));E.bsrc.push({s,g})}}
 function stopBand(t,keep){(E.bsrc||[]).forEach(x=>{if(keep&&keep.includes(x))return;try{x.g.gain.setValueAtTime(x.g.gain.value,t);x.g.gain.linearRampToValueAtTime(0,t+.012);x.s.stop(t+.03)}catch(e){}});E.bsrc=keep?[...keep]:[]}
 let bwT=0;
 function bandWatch(){const now=performance.now();if(now-bwT<1000)return;bwT=now;if(BN.job)return;const k=bandKey();if(k===BN.key)return;
  if(BN.cand!==k){BN.cand=k;return} /* wait until it has stayed the same for a second: no render for every step of a knob */
  prepare().then(()=>{if(!E.on||!E.pre)return;const bd=barDur(),n=Math.ceil((ac.currentTime+.4-E.T0)/bd),at=E.T0+n*bd,old=[...(E.bsrc||[])];stopBand(at);startBand(at,n)}).catch(()=>{})}
 setInterval(()=>{if(E.on||BN.job||!el.isConnected||document.hidden||!bounceOn()||P.playing?.())return;const k=bandKey();if(k===BN.key){BN.cand='';return}if(BN.cand!==k){BN.cand=k;return}prepare().catch(()=>{})},2000); /* ready before you press Play */

 /* ---------- export: plays the remix from bar 1 and records the app's output, lossless ---------- */
 const FMT={wav:'WAV',mp3:'MP3',m4a:'MP4 audio (M4A)',webm:'WebM (Opus)',mid:'MIDI (drums and band)'};
 const dlBlob=(blob,fn)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn.replace(/[–—]/g,'-');document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000)};
 async function toMp3(b){const {Mp3Encoder}=await import('@breezystack/lamejs');const ch=Math.min(2,b.numberOfChannels),enc=new Mp3Encoder(ch,b.sampleRate,192),out=[],N=1152*64;
  const L=b.getChannelData(0),R=b.getChannelData(ch>1?1:0),i16=x=>{const o=new Int16Array(x.length);for(let i=0;i<x.length;i++){const v=Math.max(-1,Math.min(1,x[i]));o[i]=v<0?v*32768:v*32767}return o};
  for(let i=0;i<b.length;i+=N){const l=i16(L.subarray(i,i+N)),r=i16(R.subarray(i,i+N)),d=ch>1?enc.encodeBuffer(l,r):enc.encodeBuffer(l);if(d.length)out.push(new Uint8Array(d));if(i/N%8===7){expMsg.textContent=`Making the MP3… ${Math.round(i/b.length*100)} %`;await new Promise(r=>setTimeout(r,0))}}
  const e=enc.flush();if(e.length)out.push(new Uint8Array(e));return new Blob(out,{type:'audio/mpeg'})}
 function wav24(b){const n=b.length,dv=new DataView(new ArrayBuffer(44+n*6)),w=(o,s)=>[...s].forEach((c,i)=>dv.setUint8(o+i,c.charCodeAt(0))),sr=b.sampleRate; /* 24-bit WAV: the export keeps the mix's full resolution */
  w(0,'RIFF');dv.setUint32(4,36+n*6,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,sr,true);dv.setUint32(28,sr*6,true);dv.setUint16(32,6,true);dv.setUint16(34,24,true);w(36,'data');dv.setUint32(40,n*6,true);
  const L=b.getChannelData(0),R=b.getChannelData(b.numberOfChannels>1?1:0);let o=44;for(let i=0;i<n;i++)for(const x of [L[i],R[i]]){let v=Math.round(Math.max(-1,Math.min(1,x))*8388607);if(v<0)v+=16777216;dv.setUint8(o,v&255);dv.setUint8(o+1,(v>>8)&255);dv.setUint8(o+2,(v>>16)&255);o+=3}return new Blob([dv.buffer],{type:'audio/wav'})}
 function recType(f){const c=f==='m4a'?['audio/mp4;codecs=mp4a.40.2','audio/mp4','video/mp4']:['audio/webm;codecs=opus','audio/webm'];return c.find(t=>window.MediaRecorder?.isTypeSupported?.(t))||null}
 /* MIDI: the app's drums and band over the remix's bars, on the song's chords */
 function exportMidi(){if(!A||!P)return;const prev=window.__p16chord,ps=window.__p16chordSig,was=E.start;E.start=0;
  window.__p16chord=bar=>{const c=chordAtRemix(remixBar(bar));return c?{r:(c.root-A.key+12)%12,q:c.q}:null};window.__p16chordSig='midi'+Date.now();
  const keep=P.get();P.set({bpm:A.bpm,key:A.key,minor:A.minor});window.__p16midi={bars:len(),name:`${title()} – remix`};
  try{document.getElementById('expMidi')?.click()}finally{window.__p16midi=null;window.__p16chord=prev;window.__p16chordSig=ps;E.start=was;if(!E.on)P.set({bpm:keep.bpm,key:keep.key,prog:keep.prog});P.refresh?.()}
  expMsg.textContent=`Saved "${title()} – remix.mid": ${len()} bars of drums and band at ${A.bpm} BPM. The song's own tracks are sound, not notes, so they are not in the MIDI file.`}
 async function exportMix(fmt){if(!A)return;if(E.rec){E.rec.done();return}if(bounceOn()&&!(BN.res&&BN.key===bandKey())){expMsg.textContent='Getting the band ready for the export…';try{await prepare()}catch(e){expMsg.textContent='The band could not be prepared: '+(e.message||e);return}}fmt=fmt||el.querySelector('[data-efmt]')?.value||'wav';if(fmt==='mid')return exportMidi();
  const M=P?.master?.()||api.out(),sp=ac.createScriptProcessor(4096,2,2),z=ac.createGain();z.gain.value=0;const L=[],R=[];let go=false;
  const rt=fmt==='m4a'||fmt==='webm'?recType(fmt):null;if((fmt==='m4a'||fmt==='webm')&&!rt){expMsg.textContent=`This browser cannot write ${FMT[fmt]}: choose WAV or MP3.`;return}
  let mr=null,msd=null,parts=[];if(rt){msd=ac.createMediaStreamDestination();M.connect(msd);mr=new MediaRecorder(msd.stream,{mimeType:rt,audioBitsPerSecond:256000});mr.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}}
  if(!rt){sp.onaudioprocess=e=>{if(!go&&ac.currentTime<E.T0-.05)return;go=true;L.push(new Float32Array(e.inputBuffer.getChannelData(0)));R.push(new Float32Array(e.inputBuffer.getChannelData(1)))};M.connect(sp);sp.connect(z);z.connect(ac.destination)}
  const keepFrom=ST.from;ST.from=1;const nm=`${title()} – remix`;
  E.rec={done:async()=>{if(!E.rec)return;E.rec=null;try{M.disconnect(sp)}catch(e){}try{sp.disconnect()}catch(e){}stopPlay();ST.from=keepFrom;expB.textContent='Export new mix';
   if(mr){const fin=new Promise(r=>mr.onstop=r);mr.stop();await fin;try{M.disconnect(msd)}catch(e){}const blob=new Blob(parts,{type:rt}),ext=fmt==='m4a'?(/mp4/.test(rt)?'m4a':'webm'):'webm';dlBlob(blob,`${nm}.${ext}`);expMsg.textContent=`Saved "${nm}.${ext}" (${(blob.size/1e6).toFixed(1)} MB).`;return}
   const n=L.reduce((a,x)=>a+x.length,0);if(!n){expMsg.textContent='Nothing was recorded.';return}const b=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:ac.sampleRate});let o=0;L.forEach((x,i)=>{b.copyToChannel(x,0,o);b.copyToChannel(R[i],1,o);o+=x.length});L.length=R.length=0;
   if(fmt==='mp3'){try{dlBlob(await toMp3(b),nm+'.mp3');expMsg.textContent=`Saved "${nm}.mp3" (${Math.round(b.duration)} s, 192 kbit/s). It is also first in the takes list.`}catch(e){expMsg.textContent='The MP3 could not be made: '+(e.message||e)}}
   else{dlBlob(wav24(b),nm+'.wav');expMsg.textContent=`Saved "${nm}.wav" (${Math.round(b.duration)} s, 24-bit ${Math.round(b.sampleRate/100)/10} kHz). It is also first in the takes list.`}
   api.addTake(b,nm)}};
  expB.textContent='■ Stop and save';expMsg.textContent=`Recording ${len()} bars as ${FMT[fmt]} (about ${Math.round(len()*barDur())} s). You hear it while it records.`;play();mr?.start(1000)}

 /* ---------- the desk ---------- */
 const el=document.createElement('div');el.className='rmx';el.id=id;box.append(el);
 const pid=(k,x)=>`${id}-${x}-${String(k).replace(/\W+/g,'_')}`;
 let info,playB,pos,expB,expMsg;
 function render(){const nb=bars(),keys=[...Array(24)].map((_,i)=>[i%12,i>=12]);
  el.innerHTML=`<div class="rmxh"><b>Remix</b><small data-info></small></div>
  ${A?`<div class="rr"><label>Tempo <input type="number" step="0.01" min="40" max="240" data-bpm value="${A.bpm}"> BPM</label><button class="btn sm" type="button" data-half title="The beat was counted twice too fast">½ tempo</button><button class="btn sm" type="button" data-dbl title="The beat was counted twice too slow">2× tempo</button>
   <span>Bar 1 starts</span><button class="btn sm" type="button" data-sh="-1" title="One beat earlier">◀ beat</button><button class="btn sm" type="button" data-sh="1" title="One beat later">beat ▶</button><label title="Fine-tune where the bars start, if the band is a little early or late against the song">Fine <input type="range" min="-120" max="120" value="0" data-nudge><b data-nv>0 ms</b></label>
   <label>Key <select data-key>${keys.map(([k,m])=>`<option value="${k}:${m?1:0}"${k===A.key&&m===A.minor?' selected':''}>${keyLabel(k,m)}</option>`).join('')}</select></label><button class="btn sm" type="button" data-ana title="Find tempo, bar 1, key and chords again">Listen again</button></div>
  <div class="chs" data-chs title="One chord per bar. Click a chord to correct it.">${[...Array(nb)].map((_,b)=>`<button type="button" data-cb="${b}"><i>${b+1}</i>${esc(chordLabel(chordOf(b)))}</button>`).join('')}</div>
  <div class="rr"><button class="btn sm" type="button" data-play>▶ Play remix</button><label>From bar <input type="number" min="1" max="${len()}" value="${ST.from}" data-from></label><label>Length <input type="number" min="1" max="999" value="${len()}" data-len> bars</label><label><input type="checkbox" data-loop ${ST.loop?'checked':''}> Loop</label><b data-pos></b><small data-prep></small>
   <select data-efmt aria-label="Export format" title="File format of the new mix">${Object.entries(FMT).map(([k,n])=>`<option value="${k}"${(ST.efmt||'wav')===k?' selected':''}>${n}</option>`).join('')}</select><button class="btn sm" type="button" data-exp title="Plays the remix from bar 1 and saves what you hear in the chosen format (MIDI: the drums and band as notes)">Export new mix</button><small data-expmsg></small></div>
  <div class="rr"><label title="The drums and band play at the song's tempo, in its key, on its chords"><input type="checkbox" data-follow ${ST.follow.on?'checked':''}> Drums and band play along with the song</label>${ST.follow.on&&ST.vo?'<small>Only the vocals play with the band at first: un-mute (M) any track to hear it too. Muted tracks use no audio work.</small>':''}
   <label>Chords from <select data-cfrom><option value="song">the song as it is</option>${T.map(t=>`<option value="${esc(t.k)}"${ST.follow.src===t.k?' selected':''}>${esc(t.name)} (as remixed)</option>`).join('')}</select></label>
   <span>Add:</span>${[['drums','Drums'],['bass','Bass'],['ep','Keys / piano'],['harp','Lead'],['gtr','Rhythm guitar'],['vox','Voices']].map(([k,n])=>`<button class="btn sm pt" type="button" data-part="${k}">${n}</button>`).join('')}
   ${ST.snap?'<button class="btn sm" type="button" data-back title="Tempo, key and chords go back to what they were before the band followed the song">Band\'s own settings back</button>':''}</div>`
  :`<div class="rr"><button class="btn sm" type="button" data-ana>Find tempo, key and chords</button></div>`}
  <div class="tw"><table><thead><tr><th>Track</th><th></th><th>Volume</th><th>Pan</th><th>Reverb</th><th>Group</th><th>Plays</th><th>Song bars</th><th>Starts at bar</th></tr></thead><tbody>
  ${T.map(t=>{const s=trS(t.k);return `<tr data-t="${esc(t.k)}"><td><i class="led" data-l="${esc(t.k)}"></i>${esc(t.name)}</td>
   <td><button class="btn sm ms${s.m?' on':''}" type="button" data-m title="Mute">M</button><button class="btn sm ms s${s.s?' on':''}" type="button" data-s title="Solo">S</button></td>
   <td><input type="range" min="0" max="150" value="${s.v}" id="${pid(t.k,'v')}" data-f="v" aria-label="${esc(t.name)} volume"></td>
   <td><input type="range" min="0" max="100" value="${s.p}" id="${pid(t.k,'p')}" data-f="p" aria-label="${esc(t.name)} pan"></td>
   <td><input type="range" min="0" max="100" value="${s.r}" id="${pid(t.k,'r')}" data-f="r" aria-label="${esc(t.name)} reverb"></td>
   <td><select id="${pid(t.k,'g')}" data-f="g" aria-label="${esc(t.name)} group"><option value="">–</option>${GROUPS.map(g=>`<option value="${g}"${s.g===g?' selected':''}>${esc(ST.groups[g].n)}</option>`).join('')}</select></td>
   <td><select data-f="mode"><option value="song"${s.mode==='song'?' selected':''}>As in the song</option><option value="vamp"${s.mode==='vamp'?' selected':''}>Vamp (repeat)</option><option value="off"${s.mode==='off'?' selected':''}>Not at all</option></select></td>
   <td><input type="number" min="1" max="${nb}" value="${s.a}" data-f="a" aria-label="from bar"> – <input type="number" min="0" max="${nb}" value="${s.b||nb}" data-f="b" aria-label="to bar"></td>
   <td><input type="number" min="1" max="999" value="${s.at}" data-f="at" aria-label="starts at remix bar"></td></tr>`}).join('')}
  </tbody></table></div>
  <div class="rr">${T.some(t=>t.k==='vocals')&&!T.some(t=>t.k==='lead')?'<button class="btn sm" type="button" data-split title="Lead vocals usually sit in the middle and backing vocals out to the sides: this splits the Vocals stem that way, as two tracks grouped together">Split vocals: lead + backing</button>':''}
   <label>Add a take as a track <select data-addt><option value="">choose…</option>${api.takes().filter(x=>!T.some(t=>t.k==='take:'+x.name)).map(x=>`<option value="${esc(x.name)}">${esc(x.label||x.name)}</option>`).join('')}</select></label></div>
  <div class="rr">${GROUPS.filter(g=>T.some(t=>trS(t.k).g===g)).map(g=>{const q=ST.groups[g];return `<span><b>Group</b> <input type="text" value="${esc(q.n)}" data-gn="${g}" aria-label="Group name" size="10"><button class="btn sm ms${q.m?' on':''}" type="button" data-gm="${g}">M</button><button class="btn sm ms s${q.s?' on':''}" type="button" data-gs="${g}">S</button><input type="range" min="0" max="150" value="${q.v}" id="${id}-gv-${g}" data-gv="${g}" aria-label="${esc(q.n)} volume"></span>`}).join('')}</div>
  <small>Tracks in the same group move together: volume, mute and solo for the group, and changing what one of them plays changes all of them. Changes are heard from the next bar. "Vamp" repeats the song bars you pick, starting at the remix bar you pick. Tempo, bar 1, key and chords are found by listening; correct them here if they are off. The band follows one steady tempo, so songs that speed up or slow down drift apart over time.</small>`;
  info=el.querySelector('[data-info]');playB=el.querySelector('[data-play]')||document.createElement('button');pos=el.querySelector('[data-pos]')||document.createElement('b');expB=el.querySelector('[data-exp]')||document.createElement('button');expMsg=el.querySelector('[data-expmsg]')||document.createElement('small');
  info.textContent=A?`${A.bpm} BPM · ${keyLabel(A.key,A.minor)} · ${A.nBars} bars`:'';if(E.on){playB.textContent='■ Stop';playB.classList.add('on')}parts();apply()}
 function markNow(sb){E.mk=sb;el.querySelectorAll('.chs button.now').forEach(b=>b.classList.remove('now'));if(sb!=null&&sb>=0)el.querySelector(`[data-cb="${sb}"]`)?.classList.add('now')}
 function parts(){el.querySelectorAll('[data-part]').forEach(b=>{const k=b.dataset.part,on=k==='drums'?document.getElementById('drumsTop')?.getAttribute('aria-pressed')!=='false':!!P?.bon?.(k);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
 const grouped=(t,f)=>{const g=trS(t).g;return g?T.filter(x=>trS(x.k).g===g).map(x=>x.k):[t]};
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const tr=b.closest('[data-t]')?.dataset.t;
  if(b.dataset.ana!=null){FEAT=null;listen()}
  else if(b.dataset.play!=null){E.on||BN.want?stopPlay():play()}
  else if(b.dataset.exp!=null)exportMix();
  else if(b.dataset.half!=null)regrid(A.bpm/2,A.d0);else if(b.dataset.dbl!=null)regrid(A.bpm*2,A.d0);
  else if(b.dataset.sh)regrid(A.bpm,A.d0+(+b.dataset.sh)*60/A.bpm);
  else if(b.dataset.split!=null){splitVocals();render()}
  else if(b.dataset.back!=null){if(ST.snap){P?.set?.(ST.snap);ST.snap=null;store();render()}}
  else if(b.dataset.part){const k=b.dataset.part;if(k==='drums')document.getElementById('drumsTop')?.click();else document.querySelector(`[data-bo="${k}"]`)?.click();setTimeout(parts,80)}
  else if(b.dataset.cb!=null){const bar=+b.dataset.cb,s=document.createElement('select'),cur=chordOf(bar);s.innerHTML='<option value="">– (no chord)</option>'+PCN.map((n,r)=>QS.map(q=>{const c={root:r,q};return `<option value="${r}:${q}"${cur&&cur.root===r&&cur.q===q?' selected':''}>${chordLabel(c)}</option>`}).join('')).join('');
   b.replaceWith(s);s.focus();const done=()=>{const v=s.value;ST.edits[bar]=v?{root:+v.split(':')[0],q:v.split(':')[1]}:null;store();setFollow(ST.follow.on);render()};s.addEventListener('change',done);s.addEventListener('blur',()=>{if(s.isConnected)render()})}
  else if(tr&&(b.dataset.m!=null||b.dataset.s!=null)){const f=b.dataset.m!=null?'m':'s';trS(tr)[f]=!trS(tr)[f];b.classList.toggle('on',trS(tr)[f]);apply()}
  else if(b.dataset.gm||b.dataset.gs){const g=b.dataset.gm||b.dataset.gs,f=b.dataset.gm?'m':'s';ST.groups[g][f]=!ST.groups[g][f];b.classList.toggle('on',ST.groups[g][f]);apply()}});
 el.addEventListener('input',e=>{const x=e.target,tr=x.closest('[data-t]')?.dataset.t;
  if(tr&&['v','p','r'].includes(x.dataset.f)){trS(tr)[x.dataset.f]=+x.value;apply()}
  else if(x.dataset.gv){ST.groups[x.dataset.gv].v=+x.value;apply()}
  else if(x.dataset.nudge!=null){el.querySelector('[data-nv]').textContent=x.value+' ms'}});
 el.addEventListener('change',e=>{const x=e.target,tr=x.closest('[data-t]')?.dataset.t,f=x.dataset.f;
  if(tr&&f==='g'){trS(tr).g=x.value;apply();render()}
  else if(tr&&['mode','a','b','at'].includes(f)){const v=f==='mode'?x.value:Math.max(0,Math.round(+x.value||0));grouped(tr).forEach(k=>{trS(k)[f]=v});if(f!=='mode')grouped(tr).forEach(k=>{});store();setFollow(ST.follow.on&&E.on);if(grouped(tr).length>1)render();else markNow(-1)}
  else if(x.dataset.bpm!=null){const v=+x.value;if(v>=40&&v<=240)regrid(v,A.d0)}
  else if(x.dataset.nudge!=null){const ms=+x.value;x.value=0;regrid(A.bpm,A.d0+ms/1000)}
  else if(x.dataset.key!=null){const [k,m]=x.value.split(':');A.key=+k;A.minor=m==='1';ST.an=A;store();info.textContent=`${A.bpm} BPM · ${keyLabel(A.key,A.minor)} · ${A.nBars} bars`;if(E.on&&ST.follow.on)P?.set?.({key:A.key,minor:A.minor})}
  else if(x.dataset.from!=null){ST.from=Math.max(1,+x.value||1);store()}
  else if(x.dataset.len!=null){ST.len=Math.max(1,+x.value||bars());if(ST.len===bars())ST.len=0;store()}
  else if(x.dataset.loop!=null){ST.loop=x.checked;store()}
  else if(x.dataset.follow!=null){ST.follow.on=x.checked;if(x.checked&&P&&!ST.snap)ST.snap=P.get();if(x.checked)vocalOnly();if(!x.checked&&E.on)stopPlay();store();render()}
  else if(x.dataset.efmt!=null){ST.efmt=x.value;store()}
  else if(x.dataset.cfrom!=null){ST.follow.src=x.value;store();setFollow(ST.follow.on&&E.on)}
  else if(x.dataset.gn){ST.groups[x.dataset.gn].n=x.value||('Group '+x.dataset.gn);store();render()}
  else if(x.dataset.addt!=null&&x.value){const t=api.takes().find(y=>y.name===x.value);if(t)(t.buf?Promise.resolve(t.buf):t.load()).then(buf=>{if(T.some(q=>q.k==='take:'+t.name))return;T.push({k:'take:'+t.name,name:t.label||t.name,buf});ST.added.push(t.name);store();render()}).catch(()=>{})}}); /* a saved take is unpacked when it is first used */
 /* lights on the tracks */
 const AN={},fb=new Float32Array(512);let raf=0;
 function lights(){if(raf||!el.isConnected)return;const go=()=>{raf=0;if(!el.isConnected)return;const all={...taps()};let any=false;const LS={};el.querySelectorAll('[data-l]').forEach(x=>{if(!LS[x.dataset.l])LS[x.dataset.l]=x});
   for(const [k,n] of Object.entries(all)){if(!AN[k]){const a=ac.createAnalyser();a.fftSize=512;n.connect(a);AN[k]=a}AN[k].getFloatTimeDomainData(fb);let s=0;for(let i=0;i<fb.length;i+=2)s+=fb[i]*fb[i];const db=10*Math.log10(s/(fb.length/2)+1e-12),l=LS[k];if(l){const lit=db>-58,v=Math.max(0,Math.min(1,(db+60)/50)).toFixed(2);if(l._lit!==lit){l._lit=lit;l.classList.toggle('lit',lit)}if(l._v!==v){l._v=v;l.style.setProperty('--l',v)}} /* only what changed is touched: less repainting while it plays */if(db>-80)any=true}
   if(E.on||any)raf=requestAnimationFrame(go);else for(const k of Object.keys(AN)){try{all[k]?.disconnect(AN[k])}catch(e){}delete AN[k]}};raf=requestAnimationFrame(go)} /* lights off: the analysers let go of the tracks, so a stopped remix costs the audio thread nothing */
 function taps(){const o={};T.forEach(t=>{if(NODES[t.k])o[t.k]=NODES[t.k].p});return o}
 render();if(!A)listen();
 const R={quiet:()=>stopPlay(true),stop:()=>stopPlay(),el,apply,export:f=>exportMix(f),play:()=>{if(!E.on&&!BN.want)play()},playing:()=>E.on||BN.want,ready:()=>!!A,follow(on){const f=el.querySelector('[data-follow]');if(f&&f.checked!==on){f.checked=on;f.dispatchEvent(new Event('change',{bubbles:true}))}},following:()=>!!ST.follow.on,tracks:()=>T.map(t=>({k:t.k,name:t.name}))};(window.__p16desks=window.__p16desks||new Set()).add(R);return R} /* quiet(): the song's stems stop, the band plays on (a band style asks for it) */
