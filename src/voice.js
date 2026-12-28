/* Voice tab. Step 1, src/voicemix.js: up to five voices as WAV or MIDI, mixed and exported.
   Steps 2 and 3, here: sing new words yourself and hear them in a trained voice (RVC voice conversion).
   The training itself is done in an app of its own since Dec 28; its .p16voice files are imported here.
   Only voices the user may use: each voice keeps a consent note (whose voice, own or with permission).
   Heavy work runs in the local voice helper (tools/voice/voice_server.py + Applio) through /voice-api.
   Voice examples from before that are still in this browser (IndexedDB 'pulse16-voice') and can be picked in step 1. */
import {initVoiceMix} from './voicemix.js';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=t=>{t=Math.max(0,Math.round(t));const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=t%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')};
const LS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},LSset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const say=t=>{$('voMsg').textContent=t||''};

/* ---- tab: the app's shared tab bar when it exists (window.__addTab), else a small one of our own ---- */
const VUI=$('voiceUi');let tab=null;
if(window.__addTab){window.__addTab('voice','Voice',VUI,'Import up to five voices, mix them, export WAV and MIDI, and sing in a trained voice');
 document.addEventListener('click',e=>{if(e.target.closest?.('[data-tab=voice]'))setTimeout(refresh,0)})}
else{VUI.classList.add('vown');const nav=document.createElement('nav');nav.className='vtabs';nav.setAttribute('role','tablist');
 nav.innerHTML='<button type="button" role="tab" data-v="0">Band and drums</button><button type="button" role="tab" data-v="1" title="Import up to five voices, mix them, export WAV and MIDI, and sing in a trained voice">Voice</button>';
 document.querySelector('.case .top').after(nav);
 tab=v=>{document.body.classList.toggle('vtab',v);for(const b of nav.children){const on=+b.dataset.v===+v;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)}LSset('pulse16tab',v?'voice':'main');if(v)refresh()};
 nav.onclick=e=>{const b=e.target.closest('button');if(b)tab(b.dataset.v==='1')}}

/* ---- audio helpers ---- */
let AC=null;const ac=()=>AC||(AC=new AudioContext());
const SR=44100;
async function mono(buf){const len=Math.max(1,Math.ceil(buf.duration*SR)),oc=new OfflineAudioContext(1,len,SR),s=oc.createBufferSource();s.buffer=buf;s.connect(oc.destination);s.start();return oc.startRendering()}
function toWav(b){const x=b.getChannelData(0),n=x.length,dv=new DataView(new ArrayBuffer(44+n*2));let p=0;const w=s=>{for(const c of s)dv.setUint8(p++,c.charCodeAt(0))},u32=v=>{dv.setUint32(p,v,true);p+=4},u16=v=>{dv.setUint16(p,v,true);p+=2};
 w('RIFF');u32(36+n*2);w('WAVE');w('fmt ');u32(16);u16(1);u16(1);u32(b.sampleRate);u32(b.sampleRate*2);u16(2);u16(16);w('data');u32(n*2);
 for(let i=0;i<n;i++){const v=Math.max(-1,Math.min(1,x[i]));dv.setInt16(p,v<0?v*32768:v*32767,true);p+=2}return new Blob([dv],{type:'audio/wav'})}
async function decode(blob){return ac().decodeAudioData(await blob.arrayBuffer())}
/* ---- storage: voices (consent notes) and examples ---- */
let VOICES=LS('pulse16voices',{});const saveVoices=()=>LSset('pulse16voices',VOICES);
const vdb=()=>new Promise((ok,no)=>{const r=indexedDB.open('pulse16-voice',1);r.onupgradeneeded=()=>r.result.createObjectStore('ex',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function exAll(){const db=await vdb();return new Promise(r=>{const q=db.transaction('ex').objectStore('ex').getAll();q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])})}
async function exDel(id){const db=await vdb();db.transaction('ex','readwrite').objectStore('ex').delete(id)}
/* the Record audio takes (read only; same database layout as recorder.js so neither breaks the other) */
const tdb=()=>new Promise((ok,no)=>{const r=indexedDB.open('pulse16-takes',1);r.onupgradeneeded=()=>r.result.createObjectStore('t',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function takes(){try{const db=await tdb();return await new Promise(r=>{const q=db.transaction('t').objectStore('t').getAll();q.onsuccess=()=>r((q.result||[]).map(t=>t.label?{...t,name:t.label}:t));q.onerror=()=>r([])})}catch(e){return[]}} /* a renamed take is called by its new name */
async function fillTakes(){const all=(await takes()).sort((a,b)=>b.id-a.id);{const s=$('voInTake');s.innerHTML='<option value="">Pick a take…</option>'+all.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}}
const MIX=initVoiceMix({sources:async()=>[...(await takes()).sort((a,b)=>b.id-a.id).map(t=>({group:'Your takes',name:t.name,blob:t.wav})),...(await exAll()).sort((a,b)=>a.id-b.id).map(e=>({group:'Earlier voice examples',name:e.name,blob:e.wav}))].filter(x=>x.blob)});window.__voiceMix=MIX;

/* ---- the local helper ---- */
let HELP=null; /* null = not running, else {applio, fake} */
async function api(path,opt={}){const r=await fetch('voice-api/'+path,{cache:'no-store',...opt});const ct=r.headers.get('content-type')||'';
 if(!/json/.test(ct)){if(/wav/.test(ct)&&r.ok)return r.blob();throw new Error('The voice helper is not running')}const j=await r.json();if(!r.ok)throw new Error(j.error||'Error '+r.status);return j}
async function health(){try{HELP=await api('health')}catch(e){HELP=null}
 $('voStat').innerHTML=!HELP?'The voice helper is not running on this computer. Step 1 works without it. To sing in a trained voice: run <b>Installera rostomvandling.bat</b> once (about 8 GB, 20–40 min), then start the app with <b>Starta Pulse 16.bat</b>.'
  :!HELP.applio?'The voice helper runs, but Applio is not installed yet. Run <b>Installera rostomvandling.bat</b> once.'
  :HELP.fake?'Voice helper in test mode (no real voice conversion).':'Voice helper ready. Everything stays on this computer.';
 return HELP}
let MODELS=[];
async function loadModels(){MODELS=[];if(!HELP)return;try{MODELS=await api('models')}catch(e){}
 /* voices made in this browser while the helper was off: give the helper their consent notes */
 for(const [n,v] of Object.entries(VOICES))if(!MODELS.some(m=>m.name===n)){try{await sendMeta(n);MODELS.push({name:n,owner:v.owner,consent:true,ready:false})}catch(e){}}
 for(const m of MODELS)if(!VOICES[m.name]&&m.consent)VOICES[m.name]={owner:m.owner,source:m.source,at:m.created};saveVoices()}
const sendMeta=n=>{const v=VOICES[n];return api('models/'+encodeURIComponent(n)+'/meta',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({owner:v.owner,source:v.source,consent:true,consent_text:v.text||''})})};

/* ---- step 1: voices ---- */
const cur=()=>$('voModel').value;
function fillVoices(){const s=$('voModel'),was=cur()||LS('pulse16voice','');const names=[...new Set([...Object.keys(VOICES),...MODELS.filter(m=>m.consent).map(m=>m.name)])].sort();
 s.innerHTML=names.length?names.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join(''):'<option value="">No voice yet</option>';if(names.includes(was))s.value=was;voiceInfo()}
function voiceInfo(){const n=cur(),v=VOICES[n],m=MODELS.find(x=>x.name===n);LSset('pulse16voice',n);
 $('voInfo').textContent=!n?'No trained voice yet: import one from the voice training app.':`${v?.source==='own'?'Own voice':'With permission from'} ${v?.owner||m?.owner||''}${v?.at?' · confirmed '+v.at:''} · ${m?.ready?'trained'+(m.epochs?' ('+m.epochs+' rounds)':'')+(m.has_index?'':' (no index)'):'no trained model yet: import one'}`;
 $('voConv').disabled=!(m&&m.ready&&INBUF);$('voLyr').value=LS('pulse16vlyr',{})[n]||''}
$('voModel').onchange=voiceInfo;
$('voNew').onclick=()=>{$('voForm').hidden=false;$('voName').focus()};
$('voCancel').onclick=()=>{$('voForm').hidden=true};
$('voSrc').onchange=()=>{if($('voSrc').value==='own'&&!$('voOwner').value)$('voOwner').value=$('voName').value};
$('voSave').onclick=async()=>{const n=$('voName').value.trim(),o=$('voOwner').value.trim();
 if(!/^[A-Za-z0-9 _\-À-ɏ]{1,40}$/.test(n))return say('Give the voice a name (letters, digits, space, - or _).');
 if(!o)return say('Write whose voice it is.');if(!$('voOk').checked)return say('Tick the box to confirm the voice is yours or that the singer has said yes.');
 VOICES[n]={owner:o,source:$('voSrc').value,at:new Date().toISOString().slice(0,10),text:$('voOk').parentElement.textContent.trim()};saveVoices();
 if(HELP)try{await sendMeta(n)}catch(e){say(e.message)}
 $('voForm').hidden=true;$('voOk').checked=false;$('voName').value='';$('voOwner').value='';await loadModels();fillVoices();$('voModel').value=n;voiceInfo();say('Voice "'+n+'" saved. Now import its trained model.')};
$('voDel').onclick=async()=>{const n=cur();if(!n)return;if(!confirm(`Delete the voice "${n}", its trained model and any older examples of it?`))return;
 for(const e of await exAll())if(e.voice===n)await exDel(e.id);delete VOICES[n];saveVoices();if(HELP)try{await api('models/'+encodeURIComponent(n),{method:'DELETE'})}catch(e){}
 await loadModels();fillVoices();say('Deleted.')};
/* a .p16voice from the voice training app holds the name, the consent note and the model (tools/voice/voicefile.py);
   a bare .pth has neither, so it goes into the voice chosen in the list (New voice…) */
$('voImp').onclick=async()=>{if(!HELP)await health();if(!HELP)return say2('Import needs the voice program, which is not running on this computer. See the note at the top.');$('voImpFile').click()};
const say2=t=>{say(t);$('voInfo').textContent=t}; /* next to the button too: the message line is at the bottom of the page */
async function impVoice(f){let info;try{info=await peek(f)}catch(e){throw new Error(f.name+' is not a voice file from the voice training app.')}
 if(!confirm(`Import the voice "${info.name}"?\n\n${info.source==='own'?'Own voice':'With permission from'}: ${info.owner}\nConfirmed ${info.consent_at}: ${info.consent_text}\n\nPress OK only if this is right.`))return null;
 const send=q=>api('import'+q,{method:'POST',body:f});
 say2('Importing '+f.name+'…');try{return await send('')}catch(e){if(!/already a voice/.test(e.message)||!confirm(e.message+'. Replace it with the one in the file?'))throw e;return send('?replace=1')}}
/* reads voice.json out of the ZIP without loading the big model: the list at the end of the file says where it is */
async function peek(f){const tail=new DataView(await f.slice(Math.max(0,f.size-65557)).arrayBuffer());let e=tail.byteLength-22;while(e>=0&&tail.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw 0;
 const n=tail.getUint16(e+10,true),dir=new DataView(await f.slice(tail.getUint32(e+16,true),tail.getUint32(e+16,true)+tail.getUint32(e+12,true)).arrayBuffer());let p=0;
 for(let i=0;i<n;i++){const nl=dir.getUint16(p+28,true),name=new TextDecoder().decode(new Uint8Array(dir.buffer,p+46,nl));
  if(name==='voice.json'){const size=dir.getUint32(p+20,true),at=dir.getUint32(p+42,true);if(size>1<<20)throw 0;const h=new DataView(await f.slice(at,at+30).arrayBuffer()),from=at+30+h.getUint16(26,true)+h.getUint16(28,true);let b=f.slice(from,from+size);
   if(dir.getUint16(p+10,true)===8)b=await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();const v=JSON.parse(await b.text());if(v.format!=='pulse16-voice')throw 0;return v}
  p+=46+nl+dir.getUint16(p+30,true)+dir.getUint16(p+32,true)}throw 0}
$('voImpFile').onchange=async e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length)return;const n=cur();let last='';
 try{for(const f of fs){if(/\.p16voice$/i.test(f.name)){const r=await impVoice(f);if(r)last=r.name;continue}
   const k=/\.index$/i.test(f.name)?'index':/\.pth$/i.test(f.name)?'pth':null;if(!k)continue;if(!n){$('voForm').hidden=false;throw new Error('A .pth file does not say whose voice it is: make the voice first, then import it.')}
   await sendMeta(n);say2('Copying '+f.name+'…');await api(`models/${encodeURIComponent(n)}/${k}`,{method:'POST',body:f});last=n}
  if(!last)return voiceInfo();await loadModels();const m=MODELS.find(x=>x.name===last);if(m)VOICES[last]={...VOICES[last],owner:m.owner,source:m.source};saveVoices();fillVoices();$('voModel').value=last;voiceInfo();say('The voice "'+last+'" is imported. Go on to step 3.')}
 catch(x){voiceInfo();say2(x.message)}};

/* ---- recording the new words ---- */
let REC=null;
async function mics(){try{const d=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='audioinput'&&x.deviceId&&x.deviceId!=='default');const s=$('voMic'),v=s.value;
 s.innerHTML='<option value="">Default microphone</option>'+d.map(x=>`<option value="${esc(x.deviceId)}">${esc(x.label||'Input')}</option>`).join('');s.value=v}catch(e){}}
async function recStart(btn,done){const dev=$('voMic').value;
 const st=await navigator.mediaDevices.getUserMedia({audio:{deviceId:dev?{exact:dev}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}});mics();
 const src=ac().createMediaStreamSource(st),an=ac().createAnalyser();an.fftSize=1024;src.connect(an);const d=new Float32Array(an.fftSize);
 const mr=new MediaRecorder(st),ch=[];mr.ondataavailable=e=>e.data.size&&ch.push(e.data);
 const t0=performance.now();let raf;const tick=()=>{an.getFloatTimeDomainData(d);let p=0;for(const v of d)p=Math.max(p,Math.abs(v));$('voMeter').style.width=Math.min(100,p*100)+'%';$('voLvl').textContent=p>.98?'too loud':Math.round(20*Math.log10(p||1e-5))+' dB';
  const tt=fmt((performance.now()-t0)/1000);$('voTime').textContent=tt;raf=requestAnimationFrame(tick)};tick();
 let band=false;if($('voSync').checked&&!$('play').classList.contains('on')){MIX.hush=true;$('play').click();MIX.hush=false;band=true}
 mr.onstop=async()=>{cancelAnimationFrame(raf);st.getTracks().forEach(t=>t.stop());src.disconnect();$('voMeter').style.width='0';if(band&&$('play').classList.contains('on'))$('play').click();
  try{done(await decode(new Blob(ch,{type:mr.mimeType})))}catch(e){say('The recording could not be read.')}};
 mr.start(250);btn.classList.add('on');REC={mr,btn}}
function recStop(){if(!REC)return;const {mr,btn}=REC;REC=null;btn.classList.remove('on');btn.textContent='Record singing';mr.stop()}
async function recToggle(btn,done){if(REC){const same=REC.btn===btn;recStop();if(same)return}
 try{await recStart(btn,done);btn.textContent='Stop'}catch(e){say('No microphone: allow the microphone for this page, or pick another input.')}}
$('voRec').onclick=e=>recToggle(e.currentTarget,b=>setInput(b,'Your singing '+new Date().toTimeString().slice(0,5)));

/* ---- step 3: new words -> the voice ---- */
let INBUF=null,INNAME='';
function setInput(b,name){INBUF=b;INNAME=name;const u=URL.createObjectURL(toWav(b.numberOfChannels===1&&b.sampleRate===SR?b:monoSync(b)));
 for(const a of $('voIn').querySelectorAll('audio'))URL.revokeObjectURL(a.src);
 $('voIn').innerHTML=`<div class="take"><b>${esc(name)}</b><small>${fmt(b.duration)}</small><audio controls src="${u}"></audio></div>`;voiceInfo()}
function monoSync(b){/* quick mono mix for the preview only */const c=new AudioBuffer({length:b.length,sampleRate:b.sampleRate,numberOfChannels:1}),o=c.getChannelData(0);for(let k=0;k<b.numberOfChannels;k++){const x=b.getChannelData(k);for(let i=0;i<x.length;i++)o[i]+=x[i]/b.numberOfChannels}return c}
$('voInOpen').onclick=()=>$('voInFile').click();
$('voInFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{setInput(await decode(f),f.name.replace(/\.[^.]+$/,''))}catch(x){say('That file could not be read as audio.')}};
$('voInTake').onchange=async e=>{const id=+e.target.value;e.target.value='';if(!id)return;const t=(await takes()).find(x=>x.id===id);if(t)try{setInput(await decode(t.wav),t.name)}catch(x){say(x.message)}};
{const s=$('voPitch');for(let i=-24;i<=24;i++)s.add(new Option((i>0?'+':i<0?'−':'')+Math.abs(i)+(Math.abs(i)===12?' (octave)':''),i));s.value='0'}
for(const [id,v] of [['voIdx','voIdxV'],['voProt','voProtV']]){const f=()=>{$(v).textContent=$(id).value+'%'};$(id).oninput=f;f()}
$('voLyr').oninput=()=>{const l=LS('pulse16vlyr',{});l[cur()]=$('voLyr').value;LSset('pulse16vlyr',l)};
async function poll(id,onp){for(;;){await new Promise(r=>setTimeout(r,1500));const j=await api('job/'+id);onp(j);if(j.state==='done'||j.state==='error')return j}}
$('voConv').onclick=async()=>{const n=cur(),b=$('voConv');if(!INBUF||!n)return;b.disabled=true;const t0=performance.now();
 try{if(!HELP?.applio)throw new Error('The voice helper is not ready. See the note at the top.');
  const q=`pitch=${$('voPitch').value}&index_rate=${$('voIdx').value/100}&protect=${$('voProt').value/100}&f0=rmvpe`;
  const r=await api(`convert/${encodeURIComponent(n)}?${q}`,{method:'POST',headers:{'Content-Type':'audio/wav'},body:toWav(await mono(INBUF))});
  const j=await poll(r.job,()=>say(`Singing it in the voice "${n}"… ${fmt((performance.now()-t0)/1000)} (on this PC roughly as long as the song)`));
  if(j.state==='error')throw new Error(j.error);
  const w=await api('job/'+r.job+'/out.wav'),u=URL.createObjectURL(w),li=document.createElement('div'),nm=`${INNAME} – in ${n}'s voice`;li.className='take';
  li.innerHTML=`<b>${esc(nm)}</b><small>pitch ${esc($('voPitch').value)}, likeness ${$('voIdx').value}%</small><audio controls src="${u}"></audio><a class="btn sm" href="${u}" download="${esc(nm)}.wav">Save WAV</a><button class="btn sm add" type="button">Add to step 1</button><button class="btn sm rm" type="button">Remove</button>`;
  li.querySelector('.add').onclick=()=>{MIX.add(w,nm);$('vmStep').scrollIntoView({block:'nearest'})};li.querySelector('.rm').onclick=()=>{URL.revokeObjectURL(u);li.remove()};$('voOut').prepend(li);say('Done.')}
 catch(e){say(e.message)}finally{voiceInfo()}};

/* ---- start ---- */
async function refresh(){MIX.fill();await health();await loadModels();fillVoices();fillTakes();mics()}
if(tab&&LS('pulse16tab','main')==='voice')tab(true);else{tab?.(false);refresh()}
