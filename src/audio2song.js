// Audio or video file -> playable song (Play a song). Everything runs on this computer.
// With the stem-separation helper running, the song is split into vocals, bass, other and drums first
// and each stem is turned into notes on its own (much cleaner); without it the whole mix is transcribed.
// Notes: Spotify basic-pitch (Apache-2.0, model in public/basic-pitch). Tempo: analyze.js.
import {analyze,SR as ASR} from './analyze.js';
import {fromHeard,pickSounds,songChords,pitched,SOUND} from './wellplayed.js';
import {heldSong,stands,edge} from './held.js';
import {duo,sung} from './duet.js';
import {attacks} from './struck.js';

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

/* Saved work (Dary, Dec 20: "borde gå att återanvända om arbetet avbryts"): every finished piece of listening is kept in
   IndexedDB under the file's SHA-256, so opening the same file again, or after Stop / a closed tab, carries on where it was.
   Notes are small (a few hundred KB for a whole song); the split tracks are kept by the stems helper itself. */
const CV='v1';let DBP=null;
function db(){if(!DBP)DBP=new Promise((res,rej)=>{try{const r=indexedDB.open('pulse16-a2s',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}).catch(()=>null);return DBP}
async function cget(k){const d=await db();if(!d||!k)return undefined;return new Promise(res=>{try{const q=d.transaction('s').objectStore('s').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(undefined)}catch(e){res(undefined)}})}
async function cput(k,v){const d=await db();if(!d||!k)return;try{d.transaction('s','readwrite').objectStore('s').put(v,k)}catch(e){}}
async function fileKey(buf){try{const h=new Uint8Array(await crypto.subtle.digest('SHA-256',buf));return CV+':'+[...h].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return null}}
export async function forgetSaved(){const d=await db();if(d)try{d.transaction('s','readwrite').objectStore('s').clear()}catch(e){}}

// one audio buffer -> notes {t,d,m,v}; long sounds are listened to in 60 s pieces, each saved as soon as it is done (ck = save key)
const CH=60,PRE=1,POST=4;
async function transcribe(buf,o,prog,ck){
 const audio=(await resample(buf,BP_SR)).getChannelData(0);
 if(rmsOf(audio)<.003)return [];
 const n=Math.max(1,Math.ceil(audio.length/(CH*BP_SR))),out=[];let reused=0;
 for(let k=0;k<n;k++){const key=ck?ck+':c'+k+'/'+n:null;let ns=await cget(key);
  if(ns===undefined){const a=Math.max(0,(k*CH-PRE)*BP_SR),b=Math.min(audio.length,((k+1)*CH+POST)*BP_SR),off=a/BP_SR;
   const got=await listen(audio.slice(a,b),o,p=>prog?.((k+p)/n,reused));
   ns=got.map(x=>({...x,t:x.t+off})).filter(x=>x.t>=k*CH-.02&&(k===n-1||x.t<(k+1)*CH-.02)||(k===0&&x.t<0));await cput(key,ns)}else reused++;
  out.push(...ns);prog?.((k+1)/n,reused)}
 return out.sort((a,b)=>a.t-b.t||b.m-a.m);
}
async function listen(audio,o,prog){
 if(rmsOf(audio)<.003)return [];
 const ev=(await ask({audio,o},prog)).notes;
 return ev.filter(n=>n.a>=(o.amp??.25)).map(n=>({t:n.t,d:Math.max(.06,n.d),m:n.m,v:Math.min(1,.35+n.a*.75)}));
}
async function ask(job,prog){
 const id=++JOB,w=worker(),url=new URL(import.meta.env.BASE_URL+'basic-pitch/model.json',location.href).href;
 return guard(new Promise((res,rej)=>{
  let last=Date.now();const dog=setInterval(()=>{if(Date.now()-last>STALL){clearInterval(dog);killWorker();rej(new Error('stalled'))}},2000);
  w.onmessage=e=>{const d=e.data;if(d.id!==id)return;last=Date.now();
   if(d.prog!=null){prog?.(d.prog);return}
   clearInterval(dog);d.error?rej(new Error('listen: '+d.error)):res(d)};
  w.onerror=e=>{clearInterval(dog);killWorker();rej(new Error('listen: '+(e.message||'worker failed')))};
  w.postMessage({id,url,...job},[job.audio.buffer]);
 }));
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
export async function separate(ac,buf,say,mode){ /* mode 'hq': the cleanest split, 6 tracks (BS-RoFormer SW: + guitar, piano), slower */
 const t0=performance.now();let pr=null;const tick=setInterval(()=>say(`Splitting the song into vocals, bass, drums and other… ${pr!=null?Math.round(pr*100)+' % · ':''}${Math.round((performance.now()-t0)/1000)} s (about as long as the song; a split that was stopped carries on)`),500);
 try{const r=await (await fetch('stems-api/separate'+(mode?'?stems='+mode:''),{method:'POST',body:toWav(await resample(buf,44100,2)),headers:{'Content-Type':'audio/wav'}})).json();if(!r.job)throw new Error(r.error||'no job');if(r.cached)say('Using the split tracks saved from last time…');
  let j;for(;;){await guard(new Promise(x=>setTimeout(x,1500)));j=await (await fetch('stems-api/job/'+r.job,{cache:'no-store'})).json();pr=j.progress??null;if(j.state==='done'||j.state==='error')break}
  if(j.state==='error')throw new Error(j.error);
  const out={};for(const k of ['vocals','drums','bass','other','guitar','piano'])if(j.stems.includes(k))out[k]=await ac.decodeAudioData(await (await fetch(`stems-api/job/${r.job}/${k}.wav`)).arrayBuffer());
  return out}finally{clearInterval(tick)}
}

export function isAudio(buf,name){
 const b=new Uint8Array(buf.slice(0,16)),s=new TextDecoder('latin1').decode(b);
 if(s.startsWith('ID3')||(b[0]===0xff&&(b[1]&0xe0)===0xe0)||(s.startsWith('RIFF')&&s.slice(8,12)==='WAVE')||s.slice(4,8)==='ftyp'||s.startsWith('OggS')||s.startsWith('fLaC')||(b[0]===0x1a&&b[1]===0x45&&b[2]===0xdf&&b[3]===0xa3))return true;
 return /\.(mp3|wav|wave|mp4|m4a|aac|ogg|oga|opus|flac|webm|mov|m4v|aif|aiff)$/i.test(name||'');
}

/* the split tracks -> parts on the song's own beat, each with an instrument that suits how it sounds */
async function wellPlayed(stems,mix,K,say){
 const audio={},heard={},S={},lv={};
 for(const k of Object.keys(stems)){const x=(await resample(stems[k],BP_SR)).getChannelData(0);lv[k]=rmsOf(x);audio[k]=x}
 const top=Math.max(...Object.values(lv));for(const k of Object.keys(audio))if(lv[k]<top*.06)delete audio[k]; /* an instrument the song does not have: only leakage */
 /* a song that rests on held tones, without drums: read in another way altogether (held.js, duet.js), and its singers sing (Dary, Dec 25) */
 if(!audio.drums&&audio.other&&stands(audio.other))return heldPlayed(stems,mix,audio,lv,K,say);
 const T=Object.keys(audio).filter(k=>k!=='drums'),NM={vocals:'melody',bass:'bass',other:'the other instruments',guitar:'guitar',piano:'piano'};if(!T.length&&!audio.drums)return null;
 for(let q=0;q<T.length;q++){const k=T[q],key=K('raw:'+k);let h=await cget(key);
  if(!h){h=(await ask({audio:audio[k].slice(),o:{},raw:true},p=>say(`Listening for notes: ${NM[k]} ${Math.round((q+p)/T.length*100)}%`))).heard;await cput(key,h)}
  heard[k]={fr:Float32Array.from(h.fr,v=>v/255),on:Float32Array.from(h.on,v=>v/255)}}
 say('Reading the beat, the chords and who plays what…');await new Promise(r=>setTimeout(r,30));
 for(const k of Object.keys(audio))S[k]=(await resample(stems[k],ASR)).getChannelData(0);
 if(!S.bass||!S.drums)S.mix=(await resample(mix,ASR)).getChannelData(0); /* a song without bass or drums: the beat and the lowest notes are read from the whole song (it stopped with an error here) */
 const A=analyze(S),X=fromHeard({audio,heard,A,dur:mix.duration}),snd=pickSounds(audio,X.parts),six=!!(stems.guitar||stems.piano);
 const D=[['vocals','Melody (vocals)',{program:80,slot:'harp',fromVox:true}],['bass','Bass',{program:33,slot:'bass'}],['guitar','Guitar',{program:27,slot:'gtr'}],['piano','Piano / keys',{program:0,slot:'ep'}],['other',six?'Other instruments':'Chords (guitars, keys…)',{program:0,slot:six&&audio.piano?'gtrb':'ep'}],['drums','Drums',{program:0,drum:true,slot:'drums'}]];
 /* a chord player's few stray notes far above everything else are overtones, not music */
 for(const k of ['guitar','other']){const a=X.parts[k];if(a?.length>20){const hi=a.filter(n=>n.m>79);if(hi.length<a.length*.03)X.parts[k]=a.filter(n=>n.m<=79)}}
 const parts=D.filter(([k])=>X.parts[k]?.length).map(([k,name,o])=>({name,...o,...(snd[k]||{}),vol:100 /* 100 = as loud as in the recording, see songtone.js */,notes:X.parts[k].map(({t,d,m,v,r})=>r?{t,d,m,v,r}:{t,d,m,v}),srcKey:k}));
 /* a melody played on top of the picked chords in the same track, on its own instrument (wellplayed.js melody). It has no track of its own to be matched with, so its strength comes from the notes */
 if(X.parts.lead?.length)parts.splice(parts.findIndex(p=>p.srcKey===X.leadOf)+1,0,{name:'Second instrument (melody)',program:27,slot:'harpb',snd:'Soft lead guitar (singing)',vol:78,line:true,notes:X.parts.lead.map(({t,d,m,v})=>({t,d,m,v})),srcKey:X.leadOf});
 if(!parts.length)return null;say('');
 const vocals=stems.vocals&&audio.vocals?stems.vocals:null;
 return {bpm:Math.round(A.bpm*100)/100,pickup:Math.max(0,X.d0<-.05?X.beats[4]:X.d0)*A.bpm/60,beats:X.beats.map(t=>+t.toFixed(4)),harm:songChords(X),qpb:4,well:{key:X.key,minor:X.minor,bars:X.bars,triplets:X.div===3},parts,fromAudio:{stems:true},vocals,srcs:{...stems,mix}};
}

/* organ, strings or other held chords, perhaps a guitar, and singing. The two singers are not split into tracks, which no program can do without chopping them up: both melodies are read from the
   vocals track and sung again by two real singers (singer.js), in whole phrases */
async function heldPlayed(stems,mix,audio,lv,K,say){const rest=()=>new Promise(r=>setTimeout(r)),A0={},pct=p=>say(`Listening to the singers, both at once… ${Math.round(p*100)} %`);
 /* what little there is in the bass and piano tracks is the organ's own low and struck sound, not a player: it goes back to the organ (we wrote a bass part of 458 notes for a song without a bass) */
 const real=[];for(const k of ['bass','piano'])if(audio[k]){if(lv[k]<.22*lv.other){const x=audio.other.slice();audio[k].forEach((v,i)=>{x[i]+=v});audio.other=x;delete audio[k]}else real.push(k)}
 /* a drum machine far down in the sound was thrown away as silence, and the song lost its pulse (Dary, Dec 25: "väldigt lite kvar av tryck och rytm") */
 const faint=stems.drums&&(await resample(stems.drums,BP_SR)).getChannelData(0);
 let D=null;if(audio.vocals){const k=K('duo1');D=await cget(k);if(!D){D=await duo(audio.vocals,async p=>{pct(p);await rest()});await cput(k,D)}}
 say('Reading the beat, the harmony and the phrases…');await rest();
 for(const k of ['vocals','other','guitar'])if(audio[k])A0[k]=(await resample(stems[k],ASR)).getChannelData(0);A0.mix=(await resample(mix,ASR)).getChannelData(0);
 const X=heldSong({audio,A:analyze(A0),dur:mix.duration,faint,sing:D&&(G=>sung({...D,syl:attacks(audio.vocals).filter(a=>a.s>2.2).map(a=>a.i*220/BP_SR)},G))}),parts=[],plain=ns=>ns.map(({t,d,m,v})=>({t,d,m,v})),V=[X.parts.voice1,X.parts.voice2];
 if(V[0]?.length){ /* as loud together as the singers in the recording: both voices sing at .1 (singer.js), the second one at .6 of that, and a voice in the middle loses 3 dB in the panner */
  const e=audio.vocals.reduce((s,v)=>s+v*v,0)/22050,ours=V.reduce((s,L,i)=>s+(L||[]).reduce((q,n)=>q+n.d*(n.v/.72)**2,0)*(i?.36:1),0)*.0062/2,gain=+Math.min(8,Math.sqrt(e/(ours||1))).toFixed(3);
  V.forEach((L,i)=>L?.length&&parts.push({name:i?'Second voice':'Melody (first voice)',program:52,slot:'aah'+(i+1),fromVox:true,vol:100,gain,notes:L,srcKey:'vocals'}))}
 for(const k of real){const key=K('raw:'+k);let h=await cget(key);if(!h){h=(await ask({audio:audio[k].slice(),o:{},raw:true},p=>say(`Listening for notes: ${k} ${Math.round(p*100)}%`))).heard;await cput(key,h)}
  const ns=pitched(k,{fr:Float32Array.from(h.fr,v=>v/255),on:Float32Array.from(h.on,v=>v/255)},X,audio[k]);if(ns.length){X.parts[k]=ns;parts.push({name:k==='bass'?'Bass':'Piano / keys',program:k==='bass'?33:0,slot:k==='bass'?'bass':'ep',...pickSounds(audio,{[k]:ns})[k],vol:100,notes:plain(ns),srcKey:k})}}
 if(X.parts.other.length){const N=X.parts.other,up='Hammond M100 (rock, all drawbars)',two=!real.includes('piano');parts.push({name:'Organ',program:16,slot:two?'ep':'gtrb',snd:SOUND.organ,vol:100,touch:true,notes:plain(N),srcKey:'other'});
  /* the same keys once more with the high drawbars alone: the ballad organ has the right ground tone but nothing above 1 kHz, and the recording's edge sits there */
  if(two)parts.push({name:'Organ (upper drawbars)',program:18,slot:'gtrb',snd:up,vol:100,touch:true,edge:true,tone:{k:'gtrb|'+up,eq:[-18,-18,-18,-18,-18,-9,0,9,9],lv:+Math.max(-24,Math.min(26,edge(audio.other)+55)).toFixed(1),done:1,fix:1},notes:plain(N),srcKey:'other'})}
 if(X.parts.drums?.length)parts.push({name:'Drums',program:0,drum:true,slot:'drums',vol:100,notes:X.parts.drums,srcKey:'drums'});
 if(X.parts.guitar?.length)parts.push({name:'Guitar',program:27,slot:'harpb',snd:'Soft lead guitar (singing)',vol:100,notes:X.parts.guitar,srcKey:'guitar'});
 say('');if(!parts.length)return null;
 return {bpm:Math.round(X.bpm*100)/100,pickup:Math.max(0,X.d0<-.05?X.beats[4]:X.d0)*X.bpm/60,beats:X.beats.map(t=>+t.toFixed(4)),harm:songChords(X),qpb:4,well:{key:X.key,minor:X.minor,bars:X.bars,triplets:false},sung:!!V[0]?.length,parts,fromAudio:{stems:true},vocals:audio.vocals?stems.vocals:null,srcs:{...stems,mix}};
}

// file bytes -> {name,bpm,parts}
export async function audioToSong(ac,buf,name,say,pre){ /* pre = {stems,mix,key}: a song already separated in Record audio */
 say('Opening the sound…');
 let a;if(pre)a=pre.mix;else try{a=await ac.decodeAudioData(buf.slice(0))}catch(e){throw new Error('audio decode')}
 const H=pre?CV+':'+pre.key:await fileKey(buf),K=k=>H?H+':'+k:null,saved=async(k,fn)=>{let v=await cget(K(k));if(v===undefined){v=await fn();await cput(K(k),v)}return v};
 const pct=(what)=>(p,re)=>say(`Listening for notes: ${what} ${Math.round(p*100)}%${re?` (${re} piece${re>1?'s':''} saved from last time)`:''}`);
 let parts=[],stems=null;
 if(pre)stems=pre.stems;else if(await stemsAvailable()){try{stems=await separate(ac,a,say)}catch(e){console.warn('stems',e);stems=null}}
 /* Well played (Dary, Dec 23: "få den i midi med bra instrumentering"): everything heard is read against the song's own beat, see wellplayed.js. pre.raw = the old way, every sound as it was heard */
 if(stems&&!pre?.raw){const w=await wellPlayed(stems,a,K,say);if(w)return {name:name.replace(/\.[^.]+$/,''),...w}}
 if(stems){
  const v=stems.vocals?mono(await transcribe(stems.vocals,{onset:.45,frame:.3,minLen:8,minF:80,maxF:1400,amp:.3},pct('melody'),K('voc')),true):[];
  const b=stems.bass?mono(await transcribe(stems.bass,{onset:.45,frame:.3,minLen:8,minF:30,maxF:420,amp:.3},pct('bass'),K('bass')),false):[];
  const o=stems.other?thin(await transcribe(stems.other,{onset:.55,frame:.35,minLen:8,amp:.3},pct('chords'),K('other')),4):[];
  const d=stems.drums?await saved('sdrums',()=>drums(stems.drums)):[];
  /* the 6-track split (Dary Dec 20: "uppdelningen ... mer noggrann med fler spår"): guitar and piano get their own parts */
  const g=stems.guitar?thin(await transcribe(stems.guitar,{onset:.55,frame:.35,minLen:8,amp:.3},pct('guitar'),K('gtr')),4):null;
  const pn=stems.piano?thin(await transcribe(stems.piano,{onset:.55,frame:.35,minLen:8,amp:.3},pct('piano'),K('pno')),4):null;
  parts=[{name:'Melody (vocals)',program:80,notes:v,slot:'harp',fromVox:true,srcKey:'vocals'},{name:'Bass',program:33,notes:b,srcKey:'bass'},{name:g||pn?'Other instruments':'Chords (guitars, keys…)',program:0,notes:o,srcKey:'other'},
   ...(g?[{name:'Guitar',program:27,notes:g,srcKey:'guitar'}]:[]),...(pn?[{name:'Piano / keys',program:0,notes:pn,srcKey:'piano'}]:[]),{name:'Drums',program:0,drum:true,notes:d}];
 }else{
  const all=await transcribe(a,{onset:.55,frame:.35,minLen:8,amp:.3},pct('whole song'),K('mix'));
  const bass=mono(all.filter(n=>n.m<48),false),mel=mono(upper(all.filter(n=>n.m>=60)),true),used=new Set([...bass,...mel].map(n=>n.t.toFixed(3)+':'+n.m));
  const rest=thin(all.filter(n=>!used.has(n.t.toFixed(3)+':'+n.m)&&n.m>=43),4);
  parts=[{name:'Melody',program:80,notes:mel,slot:'harp',srcKey:'mix'},{name:'Bass',program:33,notes:bass,srcKey:'mix'},{name:'Chords',program:0,notes:rest,srcKey:'mix'},{name:'Drums (rough, from the whole mix)',program:0,drum:true,notes:await saved('mdrums',()=>drums(a)),slot:'off'}];
 }
 let bpm=120;
 try{say('Finding the tempo…');const bs=await cget(K(stems?'sbpm':'mbpm'));if(bs)bpm=bs;else{const S={};const r=async x=>x?(await resample(x,ASR)).getChannelData(0):null;
  if(stems){for(const k of ['drums','bass','other','vocals'])S[k]=await r(stems[k])}else S.mix=await r(a);
  bpm=Math.round(analyze(S).bpm||120);await cput(K(stems?'sbpm':'mbpm'),bpm)}}catch(e){console.warn('tempo',e)}
 say('');
 /* the separated vocals themselves, so the original singing can play over the band (Keep the original vocals in song.js) */
 const vocals=stems?.vocals&&rmsOf(stems.vocals.getChannelData(0))>.002?stems.vocals:null;
 return {name:name.replace(/\.[^.]+$/,''),bpm,parts:parts.filter(p=>p.notes.length),fromAudio:{stems:!!stems},vocals,srcs:{...(stems||{}),mix:a}}; /* srcs: each part's own sound, for Make my own synth version (kept in memory only) */
}
