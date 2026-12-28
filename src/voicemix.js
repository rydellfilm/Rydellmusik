/* Voice tab, step 1: up to five voices (WAV or MIDI) mixed before they go on, and saved as one WAV and one MIDI file.
   Kept in this browser (IndexedDB 'pulse16-voicemix'), files as they were. Only the recordings that play are unpacked in memory, and they are let go a minute after Stop.
   A MIDI voice is sung by the app's recorded choir tapes (never a synth). A WAV voice becomes notes only when MIDI is exported (src/sungnotes.js). No compression anywhere. */
import {Midi} from '@tonejs/midi';
import {Mellotron,Scheduler} from 'smplr';
import {wav24} from './wav.js';
import {lufs} from './filmout.js';
import {SR as NSR} from './sungnotes.js';
import {isGone} from './names.js';
import TUNE from './choirtune.json';
const $=id=>document.getElementById(id),MAX=5,SR=48000,LOW=-40,TOP=12,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lin=d=>d<=LOW?0:10**(d/20);
const SND=[['Female voices','CHMB FEMALE',2,53],['Male voices','CHMB MALE VC',1,53],['Choir (8 voices)','8VOICE CHOIR',1,52],['Boys choir','BOYS CHOIR',2,52]]; /* name, tape, octaves the tape is labelled low, General MIDI number in the saved file */
const fmt=t=>{t=Math.max(0,t);return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')},dbt=d=>d<=LOW?'off':(d>0?'+':d<0?'−':'')+Math.abs(d).toFixed(1)+' dB';
let V=[],say=()=>{},AC=null,PLAY=null,pos=0,busy=false,idle=0;const BUF=new Map();
let M=(()=>{try{return {db:0,...JSON.parse(localStorage.pulse16voicemix||'{}')}}catch(e){return {db:0}}})();
/* ---- kept in the browser ---- */
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('pulse16-voicemix',1);r.onupgradeneeded=()=>r.result.createObjectStore('v',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
let DB=null;const db=()=>DB||(DB=open());
const tx=async(m,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('v',m),q=f(t.objectStore('v'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error||new Error('The browser could not save the voice. Is the disk full?'))})};
const late=new Map(),keep=v=>{clearTimeout(late.get(v.id));late.set(v.id,setTimeout(()=>{late.delete(v.id);if(V.includes(v))tx('readwrite',s=>s.put(v)).catch(e=>say(e.message))},250))};
addEventListener('pagehide',()=>{for(const [id,t] of late){clearTimeout(t);const v=V.find(x=>x.id===id);if(v)tx('readwrite',s=>s.put(v)).catch(()=>{})}late.clear()});
/* ---- sound of one voice ---- */
const decode=async b=>new OfflineAudioContext(1,1,SR).decodeAudioData(await b.arrayBuffer());
function tidy(b){const n=b.numberOfChannels;if(n===1)return b;const L=b.getChannelData(0),R=b.getChannelData(1);let same=true;for(let i=0;i<L.length;i+=7)if(Math.abs(L[i]-R[i])>1e-4){same=false;break} /* most vocals are the same in both channels: half the memory */
 if(!same&&n===2)return b;const o=new AudioBuffer({numberOfChannels:same?1:2,length:b.length,sampleRate:b.sampleRate});o.copyToChannel(L,0);if(!same)o.copyToChannel(R,1);return o}
async function choir(v){const [,tape,oct]=SND.find(s=>s[0]===v.snd)||SND[0],end=Math.max(...v.notes.map(n=>n.t+n.d)),oc=new OfflineAudioContext(2,Math.ceil((end+.5)*SR),SR);let inst;
 try{inst=Mellotron(oc,{instrument:tape,destination:oc.destination,scheduler:Scheduler(oc,{lookaheadMs:1e9})});await Promise.race([inst.ready,new Promise((_,no)=>setTimeout(no,45000,0))])}catch(e){throw new Error('The recorded singers could not load. Check the internet connection.')}
 for(const n of v.notes)inst.start({note:n.m-12*oct,velocity:Math.round(35+n.v*70),time:n.t,duration:n.d+.04,ampRelease:.25,detune:-(TUNE[tape]?.[Math.round(n.m)]||0)});
 return oc.startRendering()}
async function bufOf(v){const k=v.kind==='midi'?v.snd:'';let h=BUF.get(v.id);if(h&&h.k===k)return h.b;const p=v.kind==='midi'?choir(v):decode(v.file).then(tidy);h={k,b:p};BUF.set(v.id,h);try{return await p}catch(e){if(BUF.get(v.id)===h)BUF.delete(v.id);throw e}}
const letGo=()=>{clearTimeout(idle);idle=setTimeout(()=>{if(!PLAY&&!busy)BUF.clear()},60000)};
/* ---- the mix: the same wiring for Play and for the file ---- */
const heard=()=>{const s=V.some(v=>v.solo);return V.filter(v=>s?v.solo&&!v.mute:!v.mute)},total=()=>Math.max(0,...V.map(v=>v.at+v.dur));
function wire(ac,out){const m=ac.createGain();m.gain.value=lin(M.db);m.connect(out);return {m,add(v,b){const g=ac.createGain(),p=ac.createStereoPanner();g.channelCount=2;g.channelCountMode='explicit'; /* mono in the middle keeps its level */
  g.gain.value=heard().includes(v)?lin(v.db):0;p.pan.value=v.pan;g.connect(p);p.connect(m);const s=ac.createBufferSource();s.buffer=b;s.connect(g);return {s,g,p}}}}
const go=(s,v,b,t,from)=>{const o=from-v.at;if(o<b.duration)s.start(t+Math.max(0,-o),Math.max(0,o))};
async function play(){if(PLAY||busy||!V.length)return;const list=[...V];lock('Getting the voices ready…');let L;
 try{AC=AC||new AudioContext();AC.resume();const sink=localStorage.getItem('pulse16sink');if(sink&&AC.setSinkId)AC.setSinkId(sink).catch(()=>{});L=[];for(const v of list)L.push([v,await bufOf(v)])}catch(e){say(e.message);return}finally{lock()}
 if(pos>=total()-.05)pos=0;const W=wire(AC,AC.destination),t=AC.currentTime+.08,mm=meterOn(W.m),N=new Map();for(const [v,b] of L){if(!V.includes(v))continue;const n=W.add(v,b);go(n.s,v,b,t,pos);n.a=meterOn(n.p);N.set(v.id,n)}
 PLAY={t,from:pos,N,W,mm};say('');btn();tick()}
const meterOn=n=>{const a=AC.createAnalyser();a.fftSize=1024;n.connect(a);return a},now=()=>PLAY?Math.max(PLAY.from,PLAY.from+AC.currentTime-PLAY.t):pos;
function stop(at){if(!PLAY)return;const p=PLAY;pos=at??now();PLAY=null;p.W.m.gain.setTargetAtTime(0,AC.currentTime,.008);setTimeout(()=>{for(const n of p.N.values()){try{n.s.stop()}catch(e){}n.s.disconnect()}p.W.m.disconnect();if(!PLAY)AC.suspend()},60);btn();head();for(const e of document.querySelectorAll('#vmList .vm-met i,#vmMet i'))e.style.transform='scaleX(0)';letGo()}
const again=async()=>{if(PLAY){stop();await play()}};
function seek(t){const on=!!PLAY;if(on)stop();pos=clamp(t,0,total());head();if(on)play()}
/* a control turned while it plays is heard at once */
function live(){if(!PLAY)return;const H=heard(),t=AC.currentTime;for(const v of V){const n=PLAY.N.get(v.id);if(n){n.g.gain.setTargetAtTime(H.includes(v)?lin(v.db):0,t,.015);n.p.pan.setTargetAtTime(v.pan,t,.015)}}PLAY.W.m.gain.setTargetAtTime(lin(M.db),t,.015)}
const D=new Float32Array(1024),bar=(a,el)=>{if(!el)return;a.getFloatTimeDomainData(D);let p=0;for(const x of D)p=Math.max(p,Math.abs(x));const d=20*Math.log10(p+1e-5);el.style.transform=`scaleX(${clamp((d+48)/48,0,1).toFixed(3)})`;el.classList.toggle('hot',d>-.3)};
function tick(){if(!PLAY)return;if(now()>=total()){stop(0);return}if($('vmList').offsetParent){head();for(const [id,n] of PLAY.N)bar(n.a,document.querySelector(`#vmList [data-id="${id}"] .vm-met i`));bar(PLAY.mm,document.querySelector('#vmMet i'))}requestAnimationFrame(tick)}
/* ---- bringing voices in ---- */
function peaks(b){const n=400,o=new Uint8Array(n),x=b.getChannelData(0),y=b.numberOfChannels>1?b.getChannelData(1):x,w=x.length/n;for(let i=0;i<n;i++){let p=0;for(let j=Math.floor(i*w);j<Math.floor((i+1)*w);j+=4)p=Math.max(p,Math.abs(x[j]),Math.abs(y[j]));o[i]=Math.round(Math.min(1,p)*255)}return o}
let last=0;const NEW=(name,o)=>({id:last=Math.max(Date.now(),last+1,...V.map(v=>v.id+1)) /* in the order they came */,name:name.slice(0,60),db:0,pan:0,mute:false,solo:false,at:0,...o});
async function put(v){await tx('readwrite',s=>s.put(v));V.push(v);pos=Math.min(pos,total())}
/* a MIDI file can hold several voices: each track with notes is one */
function fromMidi(buf,name){let m;try{m=new Midi(buf)}catch(e){throw new Error(name+' is not a MIDI file that can be read.')}const T=m.tracks.filter(t=>t.notes.length&&t.channel!==9);if(!T.length)throw new Error(name+' has no sung or played notes (only drums, or empty).');
 const hdr={ppq:m.header.ppq,tempos:m.header.tempos.map(t=>({ticks:t.ticks,bpm:t.bpm})),sigs:m.header.timeSignatures.map(t=>({ticks:t.ticks,timeSignature:t.timeSignature}))};
 return T.map((t,i)=>{const notes=t.notes.map(n=>({t:n.time,d:Math.max(.04,n.duration),m:n.midi,v:n.velocity})),mid=notes.map(n=>n.m).sort((a,b)=>a-b)[notes.length>>1];return NEW(T.length>1?(t.name.trim()||`${name} ${i+1}`):name,{kind:'midi',notes,hdr,snd:(mid<57?['Male voices','Female voices']:['Female voices','Male voices']).concat(SND.map(s=>s[0])).find(s=>!isGone('rec|vox|'+s))||'Female voices',dur:Math.max(...notes.map(n=>n.t+n.d))})})}
async function add(files){files=[...files];if(!files.length||busy)return;const was=V.length,out=[];let left=0;stop();
 for(const f of files){const name=(f.name||'Voice').replace(/\.[^.]+$/,'');if(V.length>=MAX){left++;continue}lock(`Reading ${f.name||name}…`);
  try{const head=new Uint8Array(await f.slice(0,4).arrayBuffer());
   if(String.fromCharCode(...head)==='MThd'||/\.midi?$/i.test(f.name||''))for(const v of fromMidi(await f.arrayBuffer(),name)){if(V.length>=MAX)left++;else await put(v)}
   else{let b;try{b=await decode(f)}catch(e){throw new Error((f.name||name)+' could not be read. Use WAV or MIDI.')}await put(NEW(name,{kind:'wav',file:f instanceof File?new Blob([f],{type:f.type}):f,dur:b.duration,peaks:peaks(b)}))}}
  catch(e){out.push(e.message)}}
 lock();render();const n=V.length-was;if(n)out.unshift(`${n} voice${n>1?'s':''} added.`);if(left)out.push(`There is room for ${MAX} voices: ${left} ${left>1?'were':'was'} left out. Remove one to make room.`);say(out.join(' '));letGo()}
/* ---- the files ---- */
const dl=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)};
const fname=()=>(heard().length===1?heard()[0].name:'Voices '+heard().map(v=>v.name).join(' + ')).replace(/[\\/:*?"<>|]+/g,'-').slice(0,80);
async function mixdown(){const H=heard(),sec=Math.max(...H.map(v=>v.at+v.dur)),oc=new OfflineAudioContext(2,Math.max(1,Math.ceil(sec*SR)),SR),W=wire(oc,oc.destination);for(const v of H){const b=await bufOf(v),n=W.add(v,b);go(n.s,v,b,0,0)}
 const o=await oc.startRendering();let pk=0;for(const c of [0,1]){const x=o.getChannelData(c);for(let i=0;i<x.length;i++)pk=Math.max(pk,Math.abs(x[i]))}const top=10**(-1/20);let down=0;if(pk>top){const g=top/pk;down=-20*Math.log10(g);for(const c of [0,1]){const x=o.getChannelData(c);for(let i=0;i<x.length;i++)x[i]*=g}}return {b:o,pk,down}}
async function saveWav(){if(!ready())return;lock('Making the WAV file…');try{const r=await mixdown();if(r.pk<1e-5)throw new Error('The mix is silent: turn a voice up first.');dl(wav24(r.b),fname()+'.wav');say(`Saved as WAV: ${heard().length} voice${heard().length>1?'s':''}, ${fmt(r.b.duration)}, 24-bit stereo.`+(r.down>.05?` The mix was too loud for a file, so all of it was turned down ${r.down.toFixed(1)} dB.`:''))}catch(e){say(e.message)}finally{lock();letGo()}}
let WK=null,JOB=0;function listen(x,onp){WK=WK||new Worker(new URL('./sungnotes-worker.js',import.meta.url),{type:'module'});const id=++JOB;return new Promise((ok,no)=>{const h=e=>{const q=e.data;if(q.id!==id)return;if(q.p!=null)return onp(q.p);WK.removeEventListener('message',h);q.err?no(new Error(q.err)):ok(q.r)};WK.addEventListener('message',h);WK.onerror=()=>{WK=null;no(new Error('The notes could not be read.'))};WK.postMessage({id,x},[x.buffer])})}
async function notesOf(v,onp){if(v.kind==='midi')return v.notes;if(v.heard)return v.heard;const b=await bufOf(v),oc=new OfflineAudioContext(1,Math.max(1,Math.ceil(b.duration*NSR)),NSR),s=oc.createBufferSource();s.buffer=b;s.connect(oc.destination);s.start();const r=await listen((await oc.startRendering()).getChannelData(0).slice(),onp);v.heard=r.notes;keep(v);return r.notes}
const bpmNow=()=>{const b=window.__songPlaying&&window.__songBpm?.()||window.__p16?.state?.()?.bpm;return b>=20&&b<=400?b:120};
async function saveMidi(){if(!ready())return;const H=heard();lock('Making the MIDI file…');
 try{const m=new Midi(),src=H.find(v=>v.kind==='midi'&&!v.at)?.hdr,none=[];if(src?.tempos.length){m.header.tempos=src.tempos.map(t=>({ticks:Math.round(t.ticks*m.header.ppq/src.ppq),bpm:t.bpm}));m.header.timeSignatures=src.sigs.map(t=>({ticks:Math.round(t.ticks*m.header.ppq/src.ppq),timeSignature:t.timeSignature}))}else m.header.setTempo(Math.round(bpmNow()*100)/100);m.header.update();m.header.name='Voices';
  const all=[];for(const v of H){const N=await notesOf(v,p=>lock(`Reading the notes in "${v.name}"… ${Math.round(p*100)} %`));if(!N.some(n=>n.t+v.at>=0))none.push(v.name);else all.push([v,N])}
  if(!all.length)throw new Error('No sung notes were found in '+(none.length>1?'these voices.':`"${none[0]}".`));
  all.forEach(([v,N],i)=>{const t=m.addTrack();t.name=v.name;t.channel=i;t.instrument.number=v.kind==='midi'?SND.find(s=>s[0]===v.snd)?.[3]??52:53;t.addCC({number:7,value:clamp(100/127*10**((v.db+M.db)/40),0,1),time:0});t.addCC({number:10,value:clamp((v.pan+1)/2,0,1),time:0});for(const n of N)if(n.t+v.at>=0)t.addNote({midi:n.m,time:n.t+v.at,duration:n.d,velocity:n.v})});
  dl(new Blob([m.toArray()],{type:'audio/midi'}),fname()+'.mid');const w=all.filter(([v])=>v.kind==='wav');say(`Saved as MIDI: ${all.length} voice${all.length>1?'s':''}, one track each, ${all.reduce((a,[,N])=>a+N.length,0)} notes, ${Math.round(m.header.tempos[0].bpm)} BPM.`+(w.length?' The notes from recordings were listened out: check them by ear.':'')+(none.length?` No notes found in ${none.join(', ')}.`:''))}
 catch(e){say(e.message)}finally{lock();letGo()}}
const ready=()=>{if(busy)return false;if(!V.length){say('Import a voice first.');return false}if(!heard().length){say('Every voice is muted.');return false}return true};
/* the same loudness for all, measured the way broadcasters do; the faders move, the recordings are untouched */
async function match(){if(!ready())return;lock('Measuring the voices…');try{const L=[];for(const v of V){const b=await bufOf(v),x=b.getChannelData(0);L.push(lufs(x,b.numberOfChannels>1?b.getChannelData(1):x,b.sampleRate))}const s=L.filter(l=>l>-60).sort((a,b)=>a-b);if(!s.length)throw new Error('The voices are silent.');const to=s[(s.length-1)>>1];
  V.forEach((v,i)=>{if(L[i]>-60){v.db=clamp(Math.round((to-L[i])*10)/10,LOW+1,TOP);keep(v)}});render();live();say('The faders are set so that all voices are equally loud.')}catch(e){say(e.message)}finally{lock();letGo()}}
/* ---- on screen ---- */
function lock(t){busy=!!t;if(t)say(t);btn()}
function btn(){const p=$('vmPlay');p.textContent=PLAY?'Stop':'Play the voices';p.classList.toggle('on',!!PLAY);const full=V.length>=MAX;p.disabled=!PLAY&&(busy||!V.length);for(const id of ['vmWav','vmMid','vmMatch'])$(id).disabled=busy||!V.length;$('vmMatch').disabled=busy||V.length<2;$('vmOpen').disabled=busy||full;$('vmTake').disabled=busy||full;$('vmCount').textContent=`${V.length} of ${MAX} voices`}
function head(){const T=total()||1,t=now();for(const e of document.querySelectorAll('#vmList .vm-at'))e.style.left=t/T*100+'%';$('vmTime').textContent=fmt(t)+' / '+fmt(total())}
function draw(){const T=total()||1,css=getComputedStyle($('voiceUi'));for(const el of document.querySelectorAll('#vmList [data-id]')){const v=V.find(x=>String(x.id)===el.dataset.id),c=el.querySelector('canvas');if(!v||!c.clientWidth)continue;const r=Math.min(2,devicePixelRatio||1),w=c.width=c.clientWidth*r,h=c.height=c.clientHeight*r,g=c.getContext('2d'),x0=v.at/T*w,ww=v.dur/T*w;g.fillStyle=css.getPropertyValue('--acc').trim()||'#c8f56a';g.globalAlpha=heard().includes(v)?.85:.25;
  if(v.kind==='wav')for(let i=0;i<400;i++){const a=Math.max(1,v.peaks[i]/255*h*.92);g.fillRect(x0+i/400*ww,(h-a)/2,Math.max(1,ww/400),a)}else{const lo=Math.min(...v.notes.map(n=>n.m))-1,hi=Math.max(...v.notes.map(n=>n.m))+1;for(const n of v.notes)g.fillRect(x0+n.t/T*w,h-(n.m-lo)/(hi-lo)*(h-4*r)-4*r,Math.max(r,n.d/T*w),3*r)}}head()}
const el=(t,o={},...k)=>{const e=document.createElement(t);for(const [a,b] of Object.entries(o))a in e&&a!=='list'?e[a]=b:e.setAttribute(a,b);e.append(...k);return e};
function card(v){const set=(k,x)=>{v[k]=x;keep(v);live();draw()},val=el('b',{},dbt(v.db)),f=el('input',{type:'range',min:LOW,max:TOP,step:.5,value:v.db,title:'Double-click: 0 dB','aria-label':'Level of '+v.name}),pt=()=>v.pan?(v.pan<0?'L ':'R ')+Math.round(Math.abs(v.pan)*100):'middle',pv=el('b',{},pt()),p=el('input',{type:'range',min:-1,max:1,step:.05,value:v.pan,title:'Double-click: middle','aria-label':'Pan of '+v.name});
 f.oninput=()=>{set('db',+f.value);val.textContent=dbt(v.db)};f.ondblclick=()=>{f.value=0;f.oninput()};p.oninput=()=>{set('pan',Math.abs(+p.value)<.03?0:+p.value);pv.textContent=pt()};p.ondblclick=()=>{p.value=0;p.oninput()};
 const tog=(k,t,title)=>{const b=el('button',{type:'button',className:'btn sm'+(v[k]?' on':''),title,'aria-pressed':String(v[k])},t);b.onclick=()=>{set(k,!v[k]);b.classList.toggle('on',v[k]);b.setAttribute('aria-pressed',v[k])};return b};
 const nm=el('input',{type:'text',className:'vm-name',value:v.name,maxLength:60,'aria-label':'Name of the voice'});nm.onchange=()=>{v.name=nm.value.trim()||v.name;nm.value=v.name;keep(v)};
 const at=el('input',{type:'number',min:-600,max:600,step:.05,value:v.at,title:'Where this voice starts, in seconds. Below 0 cuts the beginning.'});at.onchange=()=>{v.at=clamp(+at.value||0,-v.dur+.1,600);at.value=v.at;keep(v);draw();again()};
 const rm=el('button',{type:'button',className:'btn sm'},'Remove');rm.onclick=async()=>{if(!confirm(`Remove "${v.name}" from the mix? Your own file on the computer is not touched.`))return;stop();clearTimeout(late.get(v.id));late.delete(v.id);V=V.filter(x=>x!==v);BUF.delete(v.id);await tx('readwrite',s=>s.delete(v.id));pos=Math.min(pos,total());render()};
 const row=el('div',{className:'vo-row'},el('label',{className:'ctl inl vm-nm'},el('span',{},`${v.kind==='midi'?`MIDI · ${v.notes.length} notes`:'WAV'} · ${fmt(v.dur)}`),nm),el('label',{className:'ctl'},el('span',{},'Level ',val),f),el('label',{className:'ctl'},el('span',{},'Pan ',pv),p),tog('mute','Mute','Silence this voice'),tog('solo','Solo','Hear only this voice (and others on Solo). The files get what you hear.'),el('label',{className:'ctl inl'},el('span',{},'Starts at, s'),at));
 if(v.kind==='midi'){const s=el('select',{},...SND.filter(x=>x[0]===v.snd||!isGone('rec|vox|'+x[0])).map(x=>el('option',{value:x[0],selected:x[0]===v.snd},x[0])));s.onchange=()=>{v.snd=s.value;keep(v);again()};row.append(el('label',{className:'ctl inl'},el('span',{},'Sung by'),s))}row.append(rm);
 const lane=el('div',{className:'vm-lane',title:'Click to play from here'},el('canvas'),el('i',{className:'vm-at'}));lane.onclick=e=>{const r=lane.getBoundingClientRect();seek((e.clientX-r.left)/r.width*total())};
 return el('div',{className:'vm-card','data-id':String(v.id)},row,el('span',{className:'vm-met','aria-hidden':'true'},el('i')),lane)}
function render(){$('vmList').replaceChildren(...V.map(card));btn();draw()}
/* sources: () => [{group,name,get:()=>Blob}], the takes and older voice examples kept in this browser */
export function initVoiceMix({sources}){const msg=$('vmMsg');say=t=>{msg.textContent=t||''};let S=[];
 $('vmOpen').onclick=()=>$('vmFile').click();$('vmFile').onchange=e=>{const f=[...e.target.files];e.target.value='';add(f)};
 const step=$('vmStep'),over=e=>[...e.dataTransfer?.types||[]].includes('Files');step.addEventListener('dragover',e=>{if(over(e)){e.preventDefault();e.stopPropagation();step.classList.add('drop')}});step.addEventListener('dragleave',e=>{if(!step.contains(e.relatedTarget))step.classList.remove('drop')});step.addEventListener('drop',e=>{if(!over(e))return;e.preventDefault();e.stopPropagation();step.classList.remove('drop');add(e.dataTransfer.files)});
 $('vmTake').onchange=e=>{const s=S[e.target.value];e.target.value='';if(s)add([new File([s.blob],s.name+'.wav',{type:'audio/wav'})])};
 $('vmPlay').onclick=()=>PLAY?stop():play();$('vmStart').onclick=()=>seek(0);$('vmWav').onclick=()=>{stop();saveWav()};$('vmMid').onclick=()=>{stop();saveMidi()};$('vmMatch').onclick=match;
 const m=$('vmMaster'),mt=()=>{$('vmMasterV').textContent=dbt(M.db)};m.value=M.db;mt();m.oninput=()=>{M.db=+m.value;mt();live();localStorage.pulse16voicemix=JSON.stringify(M)};m.ondblclick=()=>{m.value=0;m.oninput()};
 new ResizeObserver(()=>{if($('vmList').offsetParent)draw()}).observe($('vmList'));
 const loaded=tx('readonly',s=>s.getAll()).then(l=>{V=(l||[]).sort((a,b)=>a.id-b.id).slice(0,MAX);render()}).catch(()=>{say('This browser window cannot keep voices (private window?).');render()});
 const A={hush:false,has:()=>V.length>0&&!A.hush /* hush: Play means the band while you sing along with it */,loaded,add:async(b,name)=>{await loaded;await add([new File([b],name+'.wav',{type:'audio/wav'})])},async fill(){S=await sources();const g={};S.forEach((s,i)=>(g[s.group]=g[s.group]||[]).push([i,s.name]));$('vmTake').replaceChildren(el('option',{value:''},'Pick one…'),...Object.entries(g).map(([k,l])=>el('optgroup',{label:k},...l.map(([i,n])=>el('option',{value:i},n)))))},
  test:{mixdown,V:()=>V,buf:()=>BUF.size,pos:now}};return A}
