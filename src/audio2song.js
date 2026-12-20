// Audio or video file -> playable song (Play a song). Everything runs on this computer.
// With the stem-separation helper running, the song is split into vocals, bass, other and drums first
// and each stem is turned into notes on its own (much cleaner); without it the whole mix is transcribed.
// Notes: Spotify basic-pitch (Apache-2.0, model in public/basic-pitch). Tempo: analyze.js.
import {analyze,SR as ASR} from './analyze.js';

const BP_SR=22050;
// The listening runs in a worker (bp-worker.js). If it shows no progress for a while it is stopped,
// and cancelAudio() stops everything at once, so the Load button can never stay grey.
let W=null,JOB=0,ABORT=null;const STALL=90000;
function worker(){if(!W)W=new Worker(new URL('./bp-worker.js',import.meta.url),{type:'module'});return W}
function killWorker(){if(W){W.terminate();W=null}}
export function cancelAudio(){if(ABORT){const f=ABORT;ABORT=null;f(new Error('cancelled'))}killWorker()}
const guard=p=>new Promise((res,rej)=>{ABORT=rej;p.then(res,rej)});
async function resample(buf,sr,ch=1){const len=Math.max(1,Math.ceil(buf.duration*sr)),oc=new OfflineAudioContext(ch,len,sr),s=oc.createBufferSource();s.buffer=buf;s.connect(oc.destination);s.start();return oc.startRendering()}
const rmsOf=a=>{let s=0;for(let i=0;i<a.length;i+=4)s+=a[i]*a[i];return Math.sqrt(s/(a.length/4||1))};

// one audio buffer -> notes {t,d,m,v}
async function transcribe(buf,o,prog){
 const audio=(await resample(buf,BP_SR)).getChannelData(0).slice();
 if(rmsOf(audio)<.003)return [];
 const id=++JOB,w=worker(),url=new URL(import.meta.env.BASE_URL+'basic-pitch/model.json',location.href).href;
 const ev=await guard(new Promise((res,rej)=>{
  let last=Date.now();const dog=setInterval(()=>{if(Date.now()-last>STALL){clearInterval(dog);killWorker();rej(new Error('stalled'))}},2000);
  w.onmessage=e=>{const d=e.data;if(d.id!==id)return;last=Date.now();
   if(d.prog!=null){prog?.(d.prog);return}
   clearInterval(dog);d.error?rej(new Error('listen: '+d.error)):res(d.notes)};
  w.onerror=e=>{clearInterval(dog);killWorker();rej(new Error('listen: '+(e.message||'worker failed')))};
  w.postMessage({id,url,audio,o},[audio.buffer]);
 }));
 return ev.filter(n=>n.a>=(o.amp??.25)).map(n=>({t:n.t,d:Math.max(.06,n.d),m:n.m,v:Math.min(1,.35+n.a*.75)})).sort((a,b)=>a.t-b.t||b.m-a.m);
}
// keep one note at a time: the highest (melody) or the lowest (bass); later notes cut earlier ones
function mono(ns,top){
 const s=[...ns].sort((a,b)=>a.t-b.t||(top?b.m-a.m:a.m-b.m)),out=[];
 for(const n of s){const l=out.at(-1);
  if(l&&n.t<l.t+.04){if(top?n.m>l.m:n.m<l.m)out[out.length-1]={...n};continue}
  if(l&&l.t+l.d>n.t)l.d=Math.max(.05,n.t-l.t);out.push({...n})}
 return out;
}
// the tune is the top line: drop notes far below the highest notes around them (accompaniment)
function upper(ns){return ns.filter(n=>{let top=0;for(const x of ns){if(x.t>n.t+1)break;if(x.t>=n.t-1&&x.m>top)top=x.m}return n.m>=top-7})}
// at most `max` notes sounding together (keeps the loudest)
function thin(ns,max){const out=[];for(const n of ns){const on=out.filter(x=>x.t+x.d>n.t);if(on.length<max){out.push(n);continue}
 const q=on.reduce((a,b)=>a.v<b.v?a:b);if(q.v<n.v){out.splice(out.indexOf(q),1);out.push(n)}}return out.sort((a,b)=>a.t-b.t)}

// drums: onsets in three bands -> kick, snare, hi-hat
async function drums(buf){
 const sr=11025,len=Math.ceil(buf.duration*sr),bands=[[36,'lowpass',140,0],[38,'bandpass',1800,.7],[42,'highpass',6500,0]],hits=[];
 for(const [m,type,f,q] of bands){
  const oc=new OfflineAudioContext(1,len,sr),s=oc.createBufferSource(),bq=oc.createBiquadFilter();bq.type=type;bq.frequency.value=Math.min(f,sr/2-200);if(q)bq.Q.value=q;
  s.buffer=buf;s.connect(bq);bq.connect(oc.destination);s.start();const a=(await oc.startRendering()).getChannelData(0);
  const hop=128,n=Math.floor(a.length/hop),env=new Float32Array(n);
  for(let i=0;i<n;i++){let e=0;for(let j=i*hop;j<(i+1)*hop;j++)e+=a[j]*a[j];env[i]=Math.sqrt(e/hop)}
  const flux=new Float32Array(n);for(let i=1;i<n;i++)flux[i]=Math.max(0,env[i]-env[i-1]);
  let mx=0;for(let i=0;i<n;i++)if(flux[i]>mx)mx=flux[i];mx=mx||1;const W=40;let last=-1e9;
  for(let i=1;i<n-1;i++){let mean=0;for(let k=Math.max(0,i-W);k<Math.min(n,i+W);k++)mean+=flux[k];mean/=Math.min(n,i+W)-Math.max(0,i-W);
   if(flux[i]>mean*2.2+mx*.08&&flux[i]>=flux[i-1]&&flux[i]>=flux[i+1]&&i-last>(m===42?6:9)){last=i;hits.push({t:i*hop/sr-.005,d:.1,m,v:Math.min(1,.45+flux[i]/mx*.6)})}}
 }
 // a snare-band hit right on a kick is the kick's own click
 const k=hits.filter(h=>h.m===36);return hits.filter(h=>h.m!==38||!k.some(x=>Math.abs(x.t-h.t)<.03)).sort((a,b)=>a.t-b.t);
}

export async function stemsAvailable(){try{const c=new AbortController();setTimeout(()=>c.abort(),1500);const h=await fetch('stems-api/health',{cache:'no-store',signal:c.signal});return h.ok&&/json/.test(h.headers.get('content-type')||'')}catch(e){return false}}
function toWav(b){const ch=Math.min(2,b.numberOfChannels),len=b.length,dv=new DataView(new ArrayBuffer(44+len*ch*2));const w=(o,s)=>[...s].forEach((c,i)=>dv.setUint8(o+i,c.charCodeAt(0)));
 w(0,'RIFF');dv.setUint32(4,36+len*ch*2,true);w(8,'WAVE');w(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,ch,true);dv.setUint32(24,b.sampleRate,true);dv.setUint32(28,b.sampleRate*ch*2,true);dv.setUint16(32,ch*2,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,len*ch*2,true);
 const cs=[...Array(ch)].map((_,c)=>b.getChannelData(c));let o=44;for(let i=0;i<len;i++)for(let c=0;c<ch;c++){dv.setInt16(o,Math.max(-1,Math.min(1,cs[c][i]))*32767,true);o+=2}return new Blob([dv],{type:'audio/wav'})}
export async function separate(ac,buf,say){
 const t0=performance.now(),tick=setInterval(()=>say(`Splitting the song into vocals, bass, drums and other… ${Math.round((performance.now()-t0)/1000)} s (about as long as the song)`),500);
 try{const r=await (await fetch('stems-api/separate',{method:'POST',body:toWav(await resample(buf,44100,2)),headers:{'Content-Type':'audio/wav'}})).json();if(!r.job)throw new Error(r.error||'no job');
  let j;for(;;){await guard(new Promise(x=>setTimeout(x,1500)));j=await (await fetch('stems-api/job/'+r.job,{cache:'no-store'})).json();if(j.state==='done'||j.state==='error')break}
  if(j.state==='error')throw new Error(j.error);
  const out={};for(const k of ['vocals','drums','bass','other'])if(j.stems.includes(k))out[k]=await ac.decodeAudioData(await (await fetch(`stems-api/job/${r.job}/${k}.wav`)).arrayBuffer());
  return out}finally{clearInterval(tick)}
}

export function isAudio(buf,name){
 const b=new Uint8Array(buf.slice(0,16)),s=new TextDecoder('latin1').decode(b);
 if(s.startsWith('ID3')||(b[0]===0xff&&(b[1]&0xe0)===0xe0)||(s.startsWith('RIFF')&&s.slice(8,12)==='WAVE')||s.slice(4,8)==='ftyp'||s.startsWith('OggS')||s.startsWith('fLaC')||(b[0]===0x1a&&b[1]===0x45&&b[2]===0xdf&&b[3]===0xa3))return true;
 return /\.(mp3|wav|wave|mp4|m4a|aac|ogg|oga|opus|flac|webm|mov|m4v|aif|aiff)$/i.test(name||'');
}

// file bytes -> {name,bpm,parts}
export async function audioToSong(ac,buf,name,say){
 say('Opening the sound…');
 let a;try{a=await ac.decodeAudioData(buf.slice(0))}catch(e){throw new Error('audio decode')}
 const pct=(what)=>p=>say(`Listening for notes: ${what} ${Math.round(p*100)}%`);
 let parts=[],stems=null;
 if(await stemsAvailable()){try{stems=await separate(ac,a,say)}catch(e){console.warn('stems',e);stems=null}}
 if(stems){
  const v=stems.vocals?mono(await transcribe(stems.vocals,{onset:.45,frame:.3,minLen:8,minF:80,maxF:1400,amp:.3},pct('melody')),true):[];
  const b=stems.bass?mono(await transcribe(stems.bass,{onset:.45,frame:.3,minLen:8,minF:30,maxF:420,amp:.3},pct('bass')),false):[];
  const o=stems.other?thin(await transcribe(stems.other,{onset:.55,frame:.35,minLen:8,amp:.3},pct('chords')),4):[];
  const d=stems.drums?await drums(stems.drums):[];
  parts=[{name:'Melody (vocals)',program:80,notes:v,slot:'harp',fromVox:true,srcKey:'vocals'},{name:'Bass',program:33,notes:b,srcKey:'bass'},{name:'Chords (guitars, keys…)',program:0,notes:o,srcKey:'other'},{name:'Drums',program:0,drum:true,notes:d}];
 }else{
  const all=await transcribe(a,{onset:.55,frame:.35,minLen:8,amp:.3},pct('whole song'));
  const bass=mono(all.filter(n=>n.m<48),false),mel=mono(upper(all.filter(n=>n.m>=60)),true),used=new Set([...bass,...mel].map(n=>n.t.toFixed(3)+':'+n.m));
  const rest=thin(all.filter(n=>!used.has(n.t.toFixed(3)+':'+n.m)&&n.m>=43),4);
  parts=[{name:'Melody',program:80,notes:mel,slot:'harp',srcKey:'mix'},{name:'Bass',program:33,notes:bass,srcKey:'mix'},{name:'Chords',program:0,notes:rest,srcKey:'mix'},{name:'Drums (rough, from the whole mix)',program:0,drum:true,notes:await drums(a),slot:'off'}];
 }
 let bpm=120;
 try{say('Finding the tempo…');const S={};const r=async x=>x?(await resample(x,ASR)).getChannelData(0):null;
  if(stems){for(const k of ['drums','bass','other','vocals'])S[k]=await r(stems[k])}else S.mix=await r(a);
  bpm=Math.round(analyze(S).bpm||120)}catch(e){console.warn('tempo',e)}
 say('');
 /* the separated vocals themselves, so the original singing can play over the band (Keep the original vocals in song.js) */
 const vocals=stems?.vocals&&rmsOf(stems.vocals.getChannelData(0))>.002?stems.vocals:null;
 return {name:name.replace(/\.[^.]+$/,''),bpm,parts:parts.filter(p=>p.notes.length),fromAudio:{stems:!!stems},vocals,srcs:{...(stems||{}),mix:a}}; /* srcs: each part's own sound, for Make my own synth version (kept in memory only) */
}
