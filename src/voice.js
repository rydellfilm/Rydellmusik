/* Voice tab: sing new words yourself and hear them in another singer's voice (RVC voice conversion).
   Only voices the user may use: each voice keeps a consent note (whose voice, own or with permission).
   Heavy work runs in the local voice helper (tools/voice/voice_server.py + Applio) through /voice-api.
   Examples of a voice are kept in this browser (IndexedDB 'pulse16-voice') until they are sent for training. */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=t=>{t=Math.max(0,Math.round(t));const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=t%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')};
const LS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},LSset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const say=t=>{$('voMsg').textContent=t||''};

/* ---- tab: the app's shared tab bar when it exists (window.__addTab), else a small one of our own ---- */
const VUI=$('voiceUi');let tab=null;
if(window.__addTab){window.__addTab('voice','Voice',VUI,'Sing new words and hear them in another voice (one you may use)');
 document.addEventListener('click',e=>{if(e.target.closest?.('[data-tab=voice]'))setTimeout(refresh,0)})}
else{VUI.classList.add('vown');const nav=document.createElement('nav');nav.className='vtabs';nav.setAttribute('role','tablist');
 nav.innerHTML='<button type="button" role="tab" data-v="0">Band and drums</button><button type="button" role="tab" data-v="1" title="Sing new words and hear them in another voice (one you may use)">Voice</button>';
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
/* quality check of an example: clipping, too quiet, mostly silence */
function check(b){const x=b.getChannelData(0),win=Math.floor(b.sampleRate*.05);let pk=0,clip=0,sil=0,frames=0;
 for(let i=0;i<x.length;i++){const a=Math.abs(x[i]);if(a>pk)pk=a;if(a>.985)clip++}
 for(let i=0;i+win<=x.length;i+=win){let e=0;for(let j=i;j<i+win;j++)e+=x[j]*x[j];frames++;if(Math.sqrt(e/win)<.004)sil++}
 const db=pk>0?Math.round(20*Math.log10(pk)):-99,f=[];if(clip>b.sampleRate*.01)f.push('distorted (too loud when recorded)');if(db<-24)f.push('very quiet');if(frames&&sil/frames>.6)f.push('mostly silence');return{db,flags:f}}

/* ---- storage: voices (consent notes) and examples ---- */
let VOICES=LS('pulse16voices',{});const saveVoices=()=>LSset('pulse16voices',VOICES);
const vdb=()=>new Promise((ok,no)=>{const r=indexedDB.open('pulse16-voice',1);r.onupgradeneeded=()=>r.result.createObjectStore('ex',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function exAll(){const db=await vdb();return new Promise(r=>{const q=db.transaction('ex').objectStore('ex').getAll();q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])})}
async function exPut(o){const db=await vdb();return new Promise((ok,no)=>{const t=db.transaction('ex','readwrite');t.objectStore('ex').put(o);t.oncomplete=ok;t.onerror=()=>no(t.error)})}
async function exDel(id){const db=await vdb();db.transaction('ex','readwrite').objectStore('ex').delete(id)}
/* the Record audio takes (read only; same database layout as recorder.js so neither breaks the other) */
const tdb=()=>new Promise((ok,no)=>{const r=indexedDB.open('pulse16-takes',1);r.onupgradeneeded=()=>r.result.createObjectStore('t',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function takes(){try{const db=await tdb();return await new Promise(r=>{const q=db.transaction('t').objectStore('t').getAll();q.onsuccess=()=>r((q.result||[]).map(t=>t.label?{...t,name:t.label}:t));q.onerror=()=>r([])})}catch(e){return[]}} /* a renamed take is called by its new name */
async function fillTakes(){const all=(await takes()).sort((a,b)=>b.id-a.id);for(const id of['voExTake','voInTake']){const s=$(id);s.innerHTML='<option value="">Pick a take…</option>'+all.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}}

/* ---- the local helper ---- */
let HELP=null; /* null = not running, else {applio, fake} */
async function api(path,opt={}){const r=await fetch('voice-api/'+path,{cache:'no-store',...opt});const ct=r.headers.get('content-type')||'';
 if(!/json/.test(ct)){if(/wav/.test(ct)&&r.ok)return r.blob();throw new Error('The voice helper is not running')}const j=await r.json();if(!r.ok)throw new Error(j.error||'Error '+r.status);return j}
async function health(){try{HELP=await api('health')}catch(e){HELP=null}
 $('voStat').innerHTML=!HELP?'The voice helper is not running on this computer. You can still collect examples. To train and convert: run <b>Installera rostomvandling.bat</b> once (about 8 GB, 20–40 min), then start the app with <b>Starta Pulse 16.bat</b>.'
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
 $('voInfo').textContent=!n?'Make a new voice first: your own, or a singer who has said yes.':`${v?.source==='own'?'Own voice':'With permission from'} ${v?.owner||m?.owner||''}${v?.at?' · confirmed '+v.at:''} · ${m?.training?'training now':m?.ready?'trained'+(m.epochs?' ('+m.epochs+' rounds)':'')+(m.has_index?'':' (no index)'):'not trained yet'}`;
 $('voConv').disabled=!(m&&m.ready&&INBUF);$('voLyr').value=LS('pulse16vlyr',{})[n]||'';renderEx()}
$('voModel').onchange=voiceInfo;
$('voNew').onclick=()=>{$('voForm').hidden=false;$('voName').focus()};
$('voCancel').onclick=()=>{$('voForm').hidden=true};
$('voSrc').onchange=()=>{if($('voSrc').value==='own'&&!$('voOwner').value)$('voOwner').value=$('voName').value};
$('voSave').onclick=async()=>{const n=$('voName').value.trim(),o=$('voOwner').value.trim();
 if(!/^[A-Za-z0-9 _\-À-ɏ]{1,40}$/.test(n))return say('Give the voice a name (letters, digits, space, - or _).');
 if(!o)return say('Write whose voice it is.');if(!$('voOk').checked)return say('Tick the box to confirm the voice is yours or that the singer has said yes.');
 VOICES[n]={owner:o,source:$('voSrc').value,at:new Date().toISOString().slice(0,10),text:$('voOk').parentElement.textContent.trim()};saveVoices();
 if(HELP)try{await sendMeta(n)}catch(e){say(e.message)}
 $('voForm').hidden=true;$('voOk').checked=false;$('voName').value='';$('voOwner').value='';await loadModels();fillVoices();$('voModel').value=n;voiceInfo();say('Voice "'+n+'" saved. Now add examples of it.')};
$('voDel').onclick=async()=>{const n=cur();if(!n)return;if(!confirm(`Delete the voice "${n}", its examples and its trained model?`))return;
 for(const e of await exAll())if(e.voice===n)await exDel(e.id);delete VOICES[n];saveVoices();if(HELP)try{await api('models/'+encodeURIComponent(n),{method:'DELETE'})}catch(e){}
 await loadModels();fillVoices();say('Deleted.')};
/* a .p16voice from the voice training app holds the name, the consent note and the model (tools/voice/voicefile.py);
   a bare .pth has neither, so it goes into the voice chosen in the list */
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

/* ---- step 2: examples ---- */
async function addExample(buf,name){const n=cur();if(!n){$('voForm').hidden=false;return say('Make the voice first: whose voice the examples are.')}
 const m=await mono(buf);const q=check(m);await exPut({id:Date.now()+Math.random(),voice:n,name,dur:m.duration,db:q.db,flags:q.flags,wav:toWav(m)});renderEx()}
async function renderEx(){const n=cur(),box=$('voExList');const all=(await exAll()).filter(e=>e.voice===n).sort((a,b)=>a.id-b.id);
 for(const a of box.querySelectorAll('audio'))URL.revokeObjectURL(a.src);box.innerHTML='';let tot=0;
 for(const e of all){tot+=e.dur;const u=URL.createObjectURL(e.wav),li=document.createElement('div');li.className='take';
  li.innerHTML=`<b>${esc(e.name)}</b><small>${fmt(e.dur)} · ${e.db} dB peak${e.flags.length?' · <span class="warn">'+esc(e.flags.join(', '))+'</span>':''}</small><audio controls preload="none" src="${u}"></audio><button class="btn sm" type="button">Remove</button>`;
  li.querySelector('button').onclick=async()=>{await exDel(e.id);renderEx()};box.append(li)}
 $('voExBar').style.width=Math.min(100,tot/1800*100)+'%';
 $('voExSum').textContent=`${fmt(tot)} of 10–30 minutes`+(tot&&tot<600?' (more gives a better voice)':tot>=600?' (enough to train)':'');
 const est=Math.max(1,Math.round(tot/600*(+$('voEp').value/200)*16));$('voTrain').title=tot?`On this computer about ${est}–${est*2} hours. Leave it on; the app can be closed.`:'Add examples first'}
$('voEp').onchange=renderEx;
$('voExOpen').onclick=()=>{if(!cur()){$('voForm').hidden=false;return say('Make the voice first: whose voice the examples are.')}$('voExFiles').click()};
$('voExFiles').onchange=async e=>{const fs=[...e.target.files];e.target.value='';let ok=0;
 for(const f of fs){say(`Reading ${f.name}…`);try{await addExample(await decode(f),f.name.replace(/\.[^.]+$/,''));ok++}catch(x){say(f.name+' could not be read as audio. Try WAV or MP3.')}}
 if(ok)say(`${ok} file${ok>1?'s':''} added.`)};
$('voExTake').onchange=async e=>{const id=+e.target.value;e.target.value='';if(!id)return;const t=(await takes()).find(x=>x.id===id);if(t)try{await addExample(await decode(t.wav),t.name);say('Take added.')}catch(x){say(x.message)}};

/* ---- recording (examples and new words) ---- */
let REC=null;
async function mics(){try{const d=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='audioinput'&&x.deviceId&&x.deviceId!=='default');const s=$('voMic'),v=s.value;
 s.innerHTML='<option value="">Default microphone</option>'+d.map(x=>`<option value="${esc(x.deviceId)}">${esc(x.label||'Input')}</option>`).join('');s.value=v}catch(e){}}
async function recStart(btn,done){const dev=$('voMic').value;
 const st=await navigator.mediaDevices.getUserMedia({audio:{deviceId:dev?{exact:dev}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}});mics();
 const src=ac().createMediaStreamSource(st),an=ac().createAnalyser();an.fftSize=1024;src.connect(an);const d=new Float32Array(an.fftSize);
 const mr=new MediaRecorder(st),ch=[];mr.ondataavailable=e=>e.data.size&&ch.push(e.data);
 const t0=performance.now();let raf;const tick=()=>{an.getFloatTimeDomainData(d);let p=0;for(const v of d)p=Math.max(p,Math.abs(v));$('voMeter').style.width=Math.min(100,p*100)+'%';$('voLvl').textContent=p>.98?'too loud':Math.round(20*Math.log10(p||1e-5))+' dB';
  const tt=fmt((performance.now()-t0)/1000);if(btn.id==='voRec')$('voTime').textContent=tt;else btn.textContent='Stop ('+tt+')';raf=requestAnimationFrame(tick)};tick();
 let band=false;if(btn.id==='voRec'&&$('voSync').checked&&!$('play').classList.contains('on')){$('play').click();band=true}
 mr.onstop=async()=>{cancelAnimationFrame(raf);st.getTracks().forEach(t=>t.stop());src.disconnect();$('voMeter').style.width='0';if(band&&$('play').classList.contains('on'))$('play').click();
  try{done(await decode(new Blob(ch,{type:mr.mimeType})))}catch(e){say('The recording could not be read.')}};
 mr.start(250);btn.classList.add('on');REC={mr,btn}}
function recStop(){if(!REC)return;const {mr,btn}=REC;REC=null;btn.classList.remove('on');if(btn.id==='voExRec')btn.textContent='Record an example';else btn.textContent='Record singing';mr.stop()}
async function recToggle(btn,done){if(REC){const same=REC.btn===btn;recStop();if(same)return}
 if(btn.id==='voExRec'&&!cur()){$('voForm').hidden=false;return say('Make the voice first: whose voice the examples are.')}
 try{await recStart(btn,done);btn.textContent='Stop'}catch(e){say('No microphone: allow the microphone for this page, or pick another input.')}}
$('voExRec').onclick=e=>recToggle(e.currentTarget,b=>addExample(b,'Recorded '+new Date().toTimeString().slice(0,5)));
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
  li.innerHTML=`<b>${esc(nm)}</b><small>pitch ${esc($('voPitch').value)}, likeness ${$('voIdx').value}%</small><audio controls src="${u}"></audio><a class="btn sm" href="${u}" download="${esc(nm)}.wav">Save WAV</a><button class="btn sm" type="button">Remove</button>`;
  li.querySelector('button').onclick=()=>{URL.revokeObjectURL(u);li.remove()};$('voOut').prepend(li);say('Done.')}
 catch(e){say(e.message)}finally{voiceInfo()}};

/* ---- training ----
   The helper knows what runs (GET /training), so the panel is right after a reload, in another window and after a restart.
   st: idle, off (cannot start), run, quiet (runs, but no sign of life for a while, or no contact), done, bad */
const long=t=>{t=Math.max(0,t);if(t<90)return Math.round(t)+' s';if(t<5400)return Math.round(t/60)+' min';const h=t/3600;return h<36?(h<10?Math.round(h*2)/2:Math.round(h))+' hours':Math.round(h/24*2)/2+' days'};
function trShow(st,head,msg='',time='',p=null){$('voTr').dataset.st=st;const h=$('voTrHead');if(h.textContent!==head)h.textContent=head;
 $('voTrMsg').textContent=msg;$('voTrTime').textContent=time;const pc=p==null?0:Math.min(100,p*100);$('voTrPct').textContent=p==null?'':(pc<10?pc.toFixed(1):Math.floor(pc))+' %';
 $('voTrBar').style.width=pc+'%';$('voTrProg').setAttribute('aria-valuenow',Math.round(pc))}
const STEPS=['','Preparing: cutting the examples into short pieces','Preparing: listening to pitch and voice (can take a while)','Learning the voice','Finishing: building the voice index'];
const NOHELP=()=>!HELP?'The voice program is not running on this computer. If it is not installed yet: run "Installera rostomvandling.bat" once (about 8 GB, 20–40 min). Then start the app with "Starta Pulse 16.bat" and press Train the voice again.':'Applio, the program that does the training, is not installed yet. Run "Installera rostomvandling.bat" once (about 8 GB, 20–40 min), then press Train the voice again.';
let TR=null,following=false,sending=false;const trOn=t=>t?.state==='running'||t?.state==='queued';
function trainUi(t,lost=0){TR=t;const on=trOn(t);$('voStop').hidden=!on;$('voStop').disabled=!!t?.stopping;$('voTrain').disabled=on;
 if(!t||t.state==='none')return HELP?.applio?trShow('idle','Training is not running'):trShow('off','Training cannot start yet',NOHELP());
 const who=`"${t.name}"`,rounds=t.epochs&&t.epoch?`round ${t.epoch} of ${t.epochs}`:'';
 if(on){const quiet=(t.quiet||0)+lost,stuck=quiet>900;
  const what=(t.step?`Step ${t.step} of 4. ${STEPS[t.step]}`:'Waiting to begin')+(t.step===3?`: ${t.epoch?rounds:'starting, the first round takes longest'}${t.epoch&&t.batches?`, part ${t.batch} of ${t.batches}`:''}`:'');
  return trShow(lost>10||stuck?'quiet':'run',t.stopping?`Stopping the training of ${who}…`:lost>10?`No contact with the voice program for ${long(lost)}. Trying again…`:stuck?`Training ${who}: no sign of life for ${long(quiet)}, it may be stuck`:`Training ${who} is running`,what,
   `Running for ${long(t.elapsed+lost)}${t.left!=null?` · about ${long(t.left)} left`:' · time left is shown when the first rounds are measured'} · last sign of life ${long(quiet)} ago`,t.progress)}
 if(t.state==='done')return trShow('done',`${who} is trained`,`All ${t.epochs} rounds are done. Go on to step 3.`,`It took ${long(t.elapsed)}`,1);
 if(t.state==='stopped')return trShow('idle',`Training ${who} was stopped`,t.saved?`What was done is kept (${rounds}).`:'It was stopped before the first save, so there is no voice yet.','',t.progress);
 if(t.state==='interrupted')return trShow('bad',`Training ${who} was interrupted at ${rounds||'the start'}`,'The computer or the voice program was closed. Press Train the voice to go on'+(t.saved?' from the last save (every 10 rounds).':'.'),'',t.progress);
 trShow('bad',`Training ${who} stopped with an error`,t.error||'','',t.progress)}
async function follow(){if(following)return;following=true;let seen=performance.now();loadModels().then(voiceInfo);
 try{for(;;){let t=null;try{t=await api('training');seen=performance.now()}catch(e){}
   if(t){trainUi(t);if(!trOn(t)){await loadModels();fillVoices();if(t.state==='done')say('The voice is trained. Try step 3.');return}}
   else trainUi(TR,(performance.now()-seen)/1000);
   await new Promise(r=>setTimeout(r,2000))}}finally{following=false}}
$('voTrain').onclick=async()=>{if(sending||trOn(TR))return;const n=cur(),no=m=>trShow('off','Training has not started',m);if(!n)return no('Make a voice first, in step 1.');
 if(!HELP?.applio){await health();if(!HELP?.applio)return no(NOHELP())}
 const ex=(await exAll()).filter(e=>e.voice===n);if(!ex.length)return no('Add examples of the voice first.');
 const tot=ex.reduce((a,e)=>a+e.dur,0);if(tot<120&&!confirm(`Only ${fmt(tot)} of examples. The voice will sound rough (10 minutes or more is better). Train anyway?`))return;
 if(!confirm(`Train "${n}" on this computer? It takes several hours and uses the processor fully. You can keep the app closed meanwhile, but keep "Pulse 16 voice" running.`))return;
 sending=true;$('voTrain').disabled=true;
 try{trShow('run',`Starting the training of "${n}"…`);await sendMeta(n);let i=0;
  for(const e of ex){trShow('run',`Starting the training of "${n}"…`,`Sending example ${i+1} of ${ex.length}`,'',0);await api(`train/${encodeURIComponent(n)}/clip?n=${i++}`,{method:'POST',headers:{'Content-Type':'audio/wav'},body:e.wav})}
  await api('train/'+encodeURIComponent(n),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({epochs:+$('voEp').value})});follow()}
 catch(e){$('voTrain').disabled=false;trShow('bad','Training has not started',e.message)}finally{sending=false}};
$('voStop').onclick=async()=>{if(!trOn(TR)||!confirm(TR.saved?'Stop the training? What is saved so far is kept as the voice.':'Stop the training? Nothing is saved yet (the first save comes after round 10), so there will be no voice.'))return;
 $('voStop').disabled=true;try{await api('job/'+TR.id+'/stop',{method:'POST'})}catch(e){$('voStop').disabled=false;say(e.message)}};

/* ---- start ---- */
async function refresh(){await health();await loadModels();fillVoices();fillTakes();mics();
 if(!following&&!sending){let t=null;if(HELP)try{t=await api('training')}catch(e){}if(!following&&!sending){trainUi(t);if(trOn(t))follow()}}}
window.addEventListener('takenames',()=>fillTakes()); /* a take got a new name in Record audio */
if(tab&&LS('pulse16tab','main')==='voice')tab(true);else{tab?.(false);refresh()}
