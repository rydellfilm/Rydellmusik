import {initSampler} from './sampler.js';
import {remixDesk} from './remix.js';
import {bufGain,NORMAL} from './level.js';
import {slim} from './bed.js';
// Record audio, like Audacity: the sound the computer is playing (loopback) or an input
// (audio interface, mic, guitar, turntable). Takes are kept in the list and saved as WAV.
// Computer sound: the browser's own "share system audio" (Windows; Chrome/Edge), or a
// loopback input device: "Stereo Mix" on Windows, "Monitor of ..." on Linux (PipeWire/PulseAudio).
export function initRecorder(api){
 const $=id=>document.getElementById(id);const ui=$('recUi');if(!ui)return;
 const sync=$('recSync'),auto=$('recAuto'),lvl=$('recLvl'),src=$('recSrc'),btn=$('recGo'),meter=$('recMeter'),time=$('recTime'),msg=$('recMsg'),list=$('recList'),mon=$('recMon');
 let heard=0,lastSound=0,stream=null,node=null,an=null,mr=null,chunks=[],t0=0,raf=0,monG=null,n=0;
 const say=t=>{msg.textContent=t};
 let WZ={on:false,lvl(){},got(){}}; /* the sampling assistant (sampler.js): hears each note while recording */
 const isLoop=()=>src.value==='sys'||/^Computer sound/.test(src.selectedOptions[0]?.textContent||''); /* never route computer sound back out: it would howl */

 async function devices(){
  let ds=[];try{ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId!=='communications')}catch(e){}
  const loop=d=>/stereo mix|stereomix|what u hear|wave out|loopback|monitor of|monitor/i.test(d.label);
  const keep=src.value;
  src.innerHTML='<option value="sys">Computer sound (share screen or tab with audio)</option>'+
   ds.filter(loop).map(d=>`<option value="${d.deviceId}">Computer sound: ${esc(d.label)}</option>`).join('')+
   ds.filter(d=>!loop(d)).map((d,i)=>`<option value="${d.deviceId}">Input: ${esc(d.label||(d.deviceId==='default'?'Default input':'Input '+(i+1)))}</option>`).join('')+
   (ds.some(d=>d.label)?'':'<option value="?names">Show input names…</option>');
  const pcs=await pcDevices();if(pcs.length)src.insertAdjacentHTML('beforeend','<optgroup label="Recorded by this PC directly (no browser permission needed)">'+pcs.map(d=>`<option value="pc:${d.id}">${d.loop?'Computer sound':'Input'}: ${esc(d.name)} (direct)</option>`).join('')+'</optgroup>');
  const saved=localStorage.getItem('pulse16recsrc'),has=v=>[...src.options].some(o=>o.value===v),pcLoop=pcs.find(d=>d.loop);
  if(saved&&has(saved))src.value=saved;else if(pcLoop&&(!saved||saved.startsWith('pc:')))src.value='pc:'+pcLoop.id;else if(has(keep))src.value=keep; /* Stereo Mix recorded directly is the default: no share dialog. The share option is used only when you pick it */
  const nb=$('recNames');if(nb)nb.hidden=ds.some(d=>d.label)||pcs.length>0; /* names hidden by the browser: show the button that asks for them */
  if(isPc()&&!PC&&mr?.state!=='recording')pcPreview(); /* a direct input shows its level as soon as it is selected, before Record */
 }
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 /* the real input names (Stereo Mix, audio interface, microphone) need the browser's microphone permission:
    ask for it the first time you touch the source list, so the full list is there without hunting for a menu item */
 let asked=false;async function names(){if(asked)return;asked=true;try{const st=await navigator.permissions?.query({name:'microphone'});if(st?.state==='denied'){say('The browser blocks the microphone for this page, so input names are hidden. Click the lock icon left of the address, allow Microphone, then reload.');return}}catch(e){}
  let ds=[];try{ds=await navigator.mediaDevices.enumerateDevices()}catch(e){}if(ds.some(d=>d.kind==='audioinput'&&d.label)){await devices();return}
  try{const x=await navigator.mediaDevices.getUserMedia({audio:true});x.getTracks().forEach(t=>t.stop())}catch(e){}await devices()}
 /* no automatic permission prompts: Chrome blocks a site's prompt after a few unanswered ones. Only the button asks. */
 $('recNames')?.addEventListener('click',async()=>{asked=false;say('Chrome asks to use the microphone: press Allow. That only lets the app see the input names (Stereo Mix, microphones).');try{const x=await navigator.mediaDevices.getUserMedia({audio:true});x.getTracks().forEach(t=>t.stop());say('')}catch(e){say('Chrome did not ask or did not allow it. Click the icon left of the address (localhost:5173), set Microphone to Allow, then reload.')}await devices()});
 navigator.permissions?.query({name:'microphone'}).then(st=>{st.onchange=()=>devices()}).catch(()=>{});navigator.mediaDevices?.addEventListener?.('devicechange',()=>devices());
 devices().catch(()=>{});$('recRef')?.addEventListener('click',async()=>{try{const x=await navigator.mediaDevices.getUserMedia({audio:true});x.getTracks().forEach(t=>t.stop())}catch(e){}devices()}); /* the source list comes first, whatever else fails */

 /* native recording through the local helper (Python on this PC): every Windows input, Stereo Mix included, without the browser's permission */
 async function pcDevices(){try{const c=new AbortController();setTimeout(()=>c.abort(),1500);const r=await fetch('stems-api/rec/devices',{signal:c.signal});if(!r.ok)return[];const j=await r.json();return j.ok?j.devices||[]:[]}catch(e){return[]}}
 const isPc=()=>src.value.startsWith('pc:');let PC=null;
 let pcSeq=0;async function pcStart(preview){const my=++pcSeq;const r=await fetch('stems-api/rec/start?dev='+src.value.slice(3)+(preview?'&preview=1':''),{method:'POST'});const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw new Error('The input could not be opened: '+(j.error||r.status));
  if(my!==pcSeq)return; /* a newer start (Record pressed while the meter was still opening) wins: a late preview answer must not turn a recording back into a preview */
  if(PC)clearTimeout(PC.t);pcH=[];PC={state:preview?'preview':'recording',t:0};const me=PC;
  const poll=async()=>{if(PC!==me)return;try{const l=await (await fetch('stems-api/rec/level',{cache:'no-store'})).json();const r0=l.rms;
    if(PC===me&&r0!=null&&!(r0===0&&!l.peak))pcLevel(r0,l.peak||0)}catch(e){} /* an empty read (no new sound blocks yet) is skipped, not taken as silence */
   if(PC===me)me.t=setTimeout(poll,80)};poll()} /* one read at a time, so reads never overtake each other */
 async function pcPreview(){if(!isPc()||mr?.state==='recording'||PC?.state==='recording')return;try{await pcStart(true)}catch(e){}}
 function pcOff(){if(PC?.state!=='preview')return;clearTimeout(PC.t);PC=null;meter.style.width='0%';lvl.textContent='';fetch('stems-api/rec/stop',{method:'POST'}).catch(()=>{})}
 addEventListener('pagehide',()=>{if(PC)navigator.sendBeacon?.('stems-api/rec/stop')});
 let pcH=[];function pcLevel(r0,p){pcH.push(r0);if(pcH.length>3)pcH.shift();const r=pcH.length<3?0:Math.min(...pcH),db=20*Math.log10(r+1e-6)+3; /* must last 3 reads (~250 ms): Stereo Mix's short bursts of driver noise stay off the meter */ /* loudness (RMS), not single clicks: the sound card's own hiss no longer moves the meter */meter.style.width=(db<-50?0:Math.min(100,(db+50)/50*100))+'%';lvl.textContent=db<-50?'silent':db.toFixed(0)+' dB';meter.classList.toggle('hot',p>.98);
  if(PC?.state==='recording'){const now=performance.now(),thr=+$('recThr').value;if(db>thr){lastSound=now;if(!heard){heard=now;if(auto.checked)say('Sound detected: recording.')}}
   if(!auto.checked||heard)time.textContent=fmt((now-(auto.checked?heard:t0))/1000);WZ.lvl(db,now);const sil=+$('recSil').value;if(sil&&!WZ.on&&heard&&now-lastSound>sil*1000){say('Silence: the take stopped by itself.');stopRec()}}}
 async function pcStop(){if(!PC||PC.state!=='recording')return;clearTimeout(PC.t);PC=null;btn.textContent='Record';btn.classList.remove('on');meter.style.width='0%';lvl.textContent='';say('Preparing the take…');
  let buf;try{const r=await fetch('stems-api/rec/stop',{method:'POST'});if(!/wav/.test(r.headers.get('content-type')||''))throw 0;buf=await api.ctx().decodeAudioData(await r.arrayBuffer())}catch(e){say('No sound was recorded.');pcPreview();return}
  const wz=WZ.on;if(SYNC.on)buf=syncCut(buf);else if(auto.checked&&!wz)buf=trim(buf,+$('recThr').value,!!+$('recSil').value);if(!buf){say('No sound was heard, so no take was kept.');pcPreview();return}
  addTake(buf,`Take ${++n} ${new Date().toLocaleTimeString().replace(/:/g,'.')}`);say('');if(wz)WZ.got(buf);pcPreview()}
 async function open(){
  close();const v=src.value;if(isPc()){await pcPreview();return} /* direct PC inputs: the helper opens them; the meter runs right away */
  pcOff();
  if(v==='sys'){ // the browser asks what to share; tick "Share system audio" (Windows) or "Share tab audio"
   if(!navigator.mediaDevices?.getDisplayMedia)throw new Error('This browser cannot record the computer sound. Use Chrome or Edge, or pick a Stereo Mix / Monitor input.');
   stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},systemAudio:'include',windowAudio:'system',selfBrowserSurface:'exclude'});
   stream.getVideoTracks().forEach(t=>t.stop()); /* only the sound is kept */
   if(!stream.getAudioTracks().length){close();throw new Error('No sound was shared. Try again and tick "Share system audio" (or "Share tab audio") in the box the browser shows.')}
  }else stream=await navigator.mediaDevices.getUserMedia({audio:{deviceId:v&&v!=='default'?{exact:v}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:2,sampleRate:48000}});
  stream.getAudioTracks()[0].addEventListener('ended',()=>{if(mr?.state==='recording')stopRec();close()});
  api.init();const ac=api.ctx();ac.resume();
  node=ac.createMediaStreamSource(stream);an=ac.createAnalyser();an.fftSize=1024;node.connect(an);
  monG=ac.createGain();monG.gain.value=mon.checked&&!isLoop()?1:0;node.connect(monG);monG.connect(api.out()); /* listen to the input through the app (never for computer sound: that would echo) */
  draw();bgOn();
 }
 function close(){cancelAnimationFrame(raf);clearInterval(bgT);try{node?.disconnect();monG?.disconnect()}catch(e){}stream?.getTracks().forEach(t=>t.stop());stream=node=an=monG=null;meter.style.width='0%';meter.classList.remove('hot');lvl.textContent=''}
 function draw(){level();raf=requestAnimationFrame(draw)}
 /* Dary 19 Dec "ingen inspelning startas": the level was only read on screen frames, and a hidden tab gets none (sharing a tab or window jumps to it), so the sound never "began". A timer reads it too while the tab is hidden */
 let bgT=0;const bgOn=()=>{clearInterval(bgT);bgT=setInterval(()=>{if(document.hidden&&an)level()},100)};
 function level(){if(!an)return;const a=new Float32Array(an.fftSize);an.getFloatTimeDomainData(a);let p=0,e=0;for(const x of a){p=Math.max(p,Math.abs(x));e+=x*x}
  const db=20*Math.log10(Math.sqrt(e/a.length)+1e-6)+3; /* loudness (RMS), so hiss and clicks stay below the gate */meter.style.width=(db<-50?0:Math.min(100,(db+50)/50*100))+'%';lvl.textContent=db<-50?'silent':db.toFixed(0)+' dB'; /* hiss and hum from the sound card below -50 dB is not shown as signal */meter.classList.toggle('hot',p>.98);
  if(mr?.state==='recording'){const now=performance.now(),thr=+$('recThr').value,loud=db>thr;
   if(loud){lastSound=now;if(!heard){heard=now;if(auto.checked)say('Sound detected: recording.')}}
   if(!auto.checked||heard)time.textContent=fmt((now-(auto.checked?heard:t0))/1000);
   WZ.lvl(db,now);const sil=+$('recSil').value;if(sil&&!WZ.on&&heard&&now-lastSound>sil*1000){say('Silence: the take stopped by itself.');stopRec()}}} /* sound-activated, like Audacity */
 const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

 /* In time with the band (promised Dec 11): Record starts the app with one bar of count-in; the take is then cut to start exactly
    on bar 1 (allowing for the sound card's delay) and to end on the last whole bar, so it loops in time with the beat */
 const SYNC={on:false,bar1:0,bd:0,t0:0};
 function syncStart(){const P=window.__p16;SYNC.on=false;if(!sync?.checked||!P)return;api.init();const ac=api.ctx();ac.resume();
  const T0=P.start(),bd=P.barDur?.()||2,bar1=T0+bd; /* the band starts again from its bar 1: one bar to count in, then the take's bar 1 */
  SYNC.on=true;SYNC.bd=bd;SYNC.bar1=bar1;SYNC.t0=ac.currentTime;
  if(bar1!=null)say('Count-in: one bar, then play. The take is cut to start on bar 1.');else say('The band is playing: the take is cut to whole bars from where you start.')}
 function syncCut(b){if(!SYNC.on)return b;SYNC.on=false;const ac=api.ctx(),sr=b.sampleRate,lat=(ac.baseLatency||0)+(ac.outputLatency||0); /* what you hear comes out late by the output delay, and you play to what you hear */
  let a=SYNC.bar1!=null?Math.round((SYNC.bar1-SYNC.t0+lat)*sr):0;a=Math.max(0,Math.min(b.length-1,a));
  const bars=Math.floor((b.length-a)/(SYNC.bd*sr)+.02);if(bars<1)return b;const len=Math.min(b.length-a,Math.round(bars*SYNC.bd*sr));
  const o=new AudioBuffer({numberOfChannels:b.numberOfChannels,length:len,sampleRate:sr});for(let c=0;c<b.numberOfChannels;c++)o.copyToChannel(b.getChannelData(c).subarray(a,a+len),c);
  say(`Cut to ${bars} bar${bars>1?'s':''} from bar 1.`);return o}
 sync?.addEventListener('change',()=>{if(sync.checked&&auto.checked){auto.checked=false;auto.dispatchEvent(new Event('change',{bubbles:true}))}}); /* a sound-activated start would move bar 1 */
 async function startRec(){
  if(isPc()){close();api.init();try{await pcStart(false)}catch(e){say(e.message);return}syncStart();t0=performance.now();heard=0;lastSound=0;time.textContent='0:00';btn.textContent='Stop recording';btn.classList.add('on');if(!SYNC.on)say(auto.checked?'Waiting for sound… Start playing, and the take begins when the sound comes.':'Recording.');return}
  try{if(!stream)await open()}catch(e){say(e.message||'Recording could not start. Allow access when the browser asks.');return}
  const type=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus',''].find(t=>!t||MediaRecorder.isTypeSupported(t));
  chunks=[];mr=new MediaRecorder(new MediaStream(stream.getAudioTracks()),type?{mimeType:type,audioBitsPerSecond:320000}:{});
  mr.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};mr.onstop=done;mr.start(1000);syncStart();t0=performance.now();heard=0;lastSound=0;time.textContent='0:00';
  btn.textContent='Stop recording';btn.classList.add('on');if(!SYNC.on)say(auto.checked?'Waiting for sound… Start playing, and the take begins when the sound comes.':isLoop()?'Recording the computer sound. Start playing what you want to record.':'Recording.');
 }
 function stopRec(){if(PC?.state==='recording'){pcStop();return}if(mr?.state==='recording')mr.stop();btn.textContent='Record';btn.classList.remove('on')}
 async function done(){
  const blob=new Blob(chunks,{type:mr.mimeType||'audio/webm'});say('Preparing the take…');
  let buf;try{buf=await api.ctx().decodeAudioData(await blob.arrayBuffer())}catch(e){say('The take could not be read.');return}
  const wz=WZ.on;if(SYNC.on)buf=syncCut(buf);else if(auto.checked&&!wz)buf=trim(buf,+$('recThr').value,!!+$('recSil').value);if(!buf){say('No sound was heard, so no take was kept.');if(src.value==='sys')close();return}
  addTake(buf,`Take ${++n} ${new Date().toLocaleTimeString().replace(/:/g,'.')}`);say('');if(wz)WZ.got(buf);
  if(src.value==='sys')close(); /* stop sharing when the take is done */
 }
 function trim(b,thr,tail){const lim=10**(thr/20),sr=b.sampleRate,cs=[...Array(b.numberOfChannels)].map((_,c)=>b.getChannelData(c)),hot=i=>cs.some(d=>Math.abs(d[i])>lim);
  let a=0;while(a<b.length&&!hot(a))a++;if(a>=b.length)return null;let e=b.length-1;if(tail)while(e>a&&!hot(e))e--;
  a=Math.max(0,a-Math.round(sr*.05));e=Math.min(b.length,e+Math.round(sr*(tail?.8:0))+1); /* keep a breath before the first sound and the ring-out after the last */
  const o=new AudioBuffer({numberOfChannels:cs.length,length:e-a,sampleRate:sr});cs.forEach((d,c)=>o.copyToChannel(d.subarray(a,e),c));return o}
 function peakDb(b){let p=0;for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i+=4)p=Math.max(p,Math.abs(d[i]))}return (20*Math.log10(p+1e-9)).toFixed(1)}
 function toWav(b){const ch=Math.min(2,b.numberOfChannels),len=b.length,sr=b.sampleRate,dv=new DataView(new ArrayBuffer(44+len*ch*2));
  const w=(o,s)=>[...s].forEach((c,i)=>dv.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');dv.setUint32(4,36+len*ch*2,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,ch,true);dv.setUint32(24,sr,true);dv.setUint32(28,sr*ch*2,true);dv.setUint16(32,ch*2,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,len*ch*2,true);
  const cs=[...Array(ch)].map((_,c)=>b.getChannelData(c));let o=44;for(let i=0;i<len;i++)for(let c=0;c<ch;c++){const x=Math.max(-1,Math.min(1,cs[c][i]));dv.setInt16(o,x<0?x*32768:x*32767,true);o+=2}
  return new Blob([dv],{type:'audio/wav'})}


 // ---- takes: play, save, separate into stems, cut out a piece and use it as an instrument ----
 /* takes and opened files stay after a reload: kept in this browser (IndexedDB), newest 20 */
 const tdb=()=>new Promise((ok,no)=>{const r=indexedDB.open('pulse16-takes',1);r.onupgradeneeded=()=>r.result.createObjectStore('t',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 async function tPut(o){try{const db=await tdb();const st=db.transaction('t','readwrite').objectStore('t');st.put(o);const all=await new Promise(r=>{const q=st.getAllKeys();q.onsuccess=()=>r(q.result)});all.sort();while(all.length>20)st.delete(all.shift())}catch(e){}}
 async function tDel(id){try{const db=await tdb();db.transaction('t','readwrite').objectStore('t').delete(id)}catch(e){}}
 async function tLoad(){try{const db=await tdb();const all=await new Promise(r=>{const q=db.transaction('t').objectStore('t').getAll();q.onsuccess=()=>r(q.result||[])});all.sort((a,b)=>a.id-b.id);
  for(const o of all){try{if(o.wav instanceof Blob)addTake(null,o.name,list,null,o.id,o)}catch(e){}}if(all.some(o=>o.label))window.dispatchEvent(new Event('stemsrc'))}catch(e){}} /* saved takes are listed at once but only unpacked the first time they are used: a song is ~90 MB once unpacked, and unpacking them all at start made the sound stutter */
 async function wavMeta(o){if(o.dur!=null&&o.peak!=null)return o;const w=o.wav,h=new DataView(await w.slice(0,44).arrayBuffer()),ch=h.getUint16(22,true)||1,sr=h.getUint32(24,true)||44100,bits=h.getUint16(34,true);
  if(h.getUint32(0,false)!==0x52494646||bits!==16||h.getUint32(36,false)!==0x64617461)return null; /* not our own 16-bit WAV: unpack to find out */
  const n=Math.floor((w.size-44)/(2*ch));let p=0;for(let s=0;s<n;s+=1<<20){const d=new Int16Array(await w.slice(44+s*2*ch,44+Math.min(n,s+(1<<20))*2*ch).arrayBuffer());for(let i=0;i<d.length;i+=4*ch)for(let c=0;c<ch;c++)p=Math.max(p,Math.abs(d[i+c]/(d[i+c]<0?32768:32767)));await new Promise(r=>setTimeout(r,0))}
  o.dur=n/sr;o.peak=(20*Math.log10(p+1e-9)).toFixed(1);tPut(o);return o} /* length and peak read straight from the saved WAV, then kept with it */
 /* separated stems stay too (newest 4 songs), so a song is separated only once */
 const sdb=()=>new Promise((ok,no)=>{const r=indexedDB.open('pulse16-stems',1);r.onupgradeneeded=()=>r.result.createObjectStore('s',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 async function sPut(o){try{const db=await sdb();const st=db.transaction('s','readwrite').objectStore('s');o.at=Date.now();st.put(o);const all=await new Promise(r=>{const q=st.getAll();q.onsuccess=()=>r(q.result)});all.sort((a,b)=>(a.at||a.id)-(b.at||b.id));while(all.length>4)st.delete(all.shift().id)}catch(e){}} /* newest by when it was split, not by when it was recorded: splitting an old take must not throw its new split away */
 async function sGet(id){try{const db=await sdb();return await new Promise(r=>{const q=db.transaction('s').objectStore('s').get(id);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)})}catch(e){return null}}
 async function sDel(id){try{const db=await sdb();db.transaction('s','readwrite').objectStore('s').delete(id)}catch(e){}}
 const TAKES=[]; /* every take and stem with its sound, for the Remix desk */
 /* separated songs as sources for the Mixer: pick one and its stems are the Mixer's Stems channels */
 const SONGS={};let CUR=null;
 /* the Remix tab (src/flow.js) works on the same songs and stems as this module */
 /* the same sound in two saved WAVs. A take saved as a file and opened again is a rounding step off, so 2 steps of 65536 still count as the same */
 async function sameWav(a,b){if(!a||!b||a.size!==b.size)return false;if(a===b)return true;const N=1<<20;
  for(let p=44;p<a.size;p+=N){const [x,y]=(await Promise.all([a,b].map(w=>w.slice(p,p+N).arrayBuffer()))).map(z=>new Int16Array(z,0,z.byteLength>>1));for(let i=0;i<x.length;i++)if(Math.abs(x[i]-y[i])>2)return false}return true}
 const splitOf=async(wav,not)=>{for(const li of list.querySelectorAll(':scope > .take'))if(li!==not&&(li._sp||li._openStems)&&await sameWav(wav,li._wav))return li;return null}; /* the take with this sound that is already split */
 window.__rec={songs:()=>[...list.querySelectorAll(':scope > .take')],open:(f,reuse)=>openFile(f,reuse),
  splitTwin:li=>splitOf(li._wav,li),current:()=>[...list.querySelectorAll(':scope > .take')].find(li=>li._sp&&li.dataset.tid===CUR)||null, /* the split song that is open now */
  separate:async(li,six)=>{li.dataset.six=/^(all|hq)$/.test(six)?six:six?'1':'';const b=li.querySelector('[data-a=sep]');if(!b)return;return sepOnce(li,b)},
  openStems:li=>li._openStems?.(),
  async addSong(name,stems,mix){api.init();const ac=api.ctx();if(!mix){const n=Math.max(...stems.map(s=>s.buf.length)),sr=stems[0].buf.sampleRate;mix=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:sr});for(let c=0;c<2;c++){const o=mix.getChannelData(c);stems.forEach(s=>{const d=s.buf.getChannelData(Math.min(c,s.buf.numberOfChannels-1));for(let i=0;i<d.length;i++)o[i]+=d[i]})}}
   const li=addTake(mix,name);if(li.dataset.tid)await sPut({id:+li.dataset.tid,name,stems:stems.map(s=>({k:s.k,name:s.name,wav:toWav(s.buf)}))});const bx=li.querySelector('.stems');bx.innerHTML='';stemPlayer(bx,stems,name);return li},
  toWav,
  /* for "Make an instrument from a track" (src/stem2inst.js) */
  useSample:(t,b,r,k)=>api.useSample(t,b,r,k),mine:()=>api.mine?.()||[],mineBuf:n=>api.mineBuf?.(n),ctx:()=>{api.init();return api.ctx()}};
 window.__stemSrc={
  async list(){const out=[],seen=new Set();try{const db=await sdb();const all=await new Promise(r=>{const q=db.transaction('s').objectStore('s').getAll();q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])});all.forEach(o=>{const id=String(o.id);seen.add(id);out.push({id,name:labelOf(id)||o.name,open:id===CUR})})}catch(e){}
   Object.entries(SONGS).forEach(([id,x])=>{if(!seen.has(id))out.push({id,name:x.name,open:id===CUR})});return out},
  async pick(id){id=id==null?'app':String(id);Object.entries(SONGS).forEach(([k,x])=>{if(k!==id)x.hide()});CUR=id==='app'?null:id;if(!CUR)return;
   if(!SONGS[id]){const li=[...list.querySelectorAll(':scope > .take')].find(x=>x.dataset.tid===id);if(li?._openStems)await li._openStems()}
   SONGS[id]?.show();window.dispatchEvent(new Event('stemsrc'))},
  /* a separated song's own tracks as sound, for Play a song: notes are made from these instead of splitting the file again (Dary, Dec 20) */
  async data(id){const o=await sGet(+id);if(!o?.stems?.length)return null;api.init();const ac=api.ctx(),st={};
   for(const s of o.stems){const b=await ac.decodeAudioData(await (s.wav instanceof Blob?s.wav.arrayBuffer():new Blob([s.wav]).arrayBuffer()));const k=['vocals','drums','bass'].includes(s.g||s.k)?s.g||s.k:'other';
    if(!st[k])st[k]=b;else{const a=st[k],n=Math.max(a.length,b.length),m=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:a.sampleRate});for(let c=0;c<2;c++){const o2=m.getChannelData(c);for(const x of [a,b]){const d=x.getChannelData(Math.min(c,x.numberOfChannels-1));for(let i=0;i<d.length;i++)o2[i]+=d[i]}}st[k]=m}}
   const all=Object.values(st),n=Math.max(...all.map(b=>b.length)),mix=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:all[0].sampleRate});
   for(let c=0;c<2;c++){const o2=mix.getChannelData(c);for(const x of all){const d=x.getChannelData(Math.min(c,x.numberOfChannels-1));for(let i=0;i<d.length;i++)o2[i]+=d[i]}}
   return {name:labelOf(id)||o.name,key:o.name,stems:st,mix}},
  current:()=>CUR,play(){SONGS[CUR]?.play()},stop(){SONGS[CUR]?.stop()},playing:()=>!!SONGS[CUR]?.playing()};
 const labelOf=id=>[...list.querySelectorAll(':scope > .take')].find(x=>x.dataset.tid===String(id))?._name; /* the name a take has now */
 /* name is what the take was called when it was made. Everything saved for it (remix, karaoke words, mixer channels) is found by that name, so a new
    name (rec.label) is only what is shown and what files are called: nothing saved is lost by renaming (Dary, Dec 28: "möjlighet att döpa om inspelade klipp") */
 function addTake(buf,name,into=list,stemOf=null,keepId=null,rec=null){
  const wav=rec?rec.wav:toWav(buf),url=URL.createObjectURL(wav),li=document.createElement('div');let tid=keepId;if(!stemOf&&!keepId){tid=Date.now()+Math.random();rec={id:tid,name,wav};tPut(rec)}const shown=rec?.label||name;li.className='take'+(stemOf?' stem':'');
  let dec=null;const load=()=>buf?Promise.resolve(buf):dec||(dec=(async()=>{api.init();const b=await api.ctx().decodeAudioData(await wav.arrayBuffer());buf=reg.buf=li._buf=b;const m=li.querySelector('small[data-meta]');if(m&&!m.textContent)m.textContent=`${fmt(b.duration)} · ${peakDb(b)} dB peak`;return b})().catch(e=>{dec=null;throw e}));
  const reg={name,label:shown,buf,load};TAKES.push(reg);if(tid)li.dataset.tid=tid;
  li.innerHTML=`<b${stemOf?'':' title="Double-click to rename"'}>${esc(shown)}</b>${stemOf?'':'<button class="btn sm" data-a="ren" type="button" title="Rename" aria-label="Rename">✎</button>'}<small data-meta>${buf?`${fmt(buf.duration)} · ${peakDb(buf)} dB peak`:''}</small><audio controls src="${url}"></audio>
   <a class="btn sm" href="${url}" download="${esc(shown)}.wav">Save WAV</a>${stemOf?'':'<button class="btn sm" data-a="sep" type="button" title="Split into vocals, drums, bass and other">Separate</button>'}<button class="btn sm" data-a="ed" type="button">Cut / sample</button><button class="btn sm" data-a="rm" type="button">Remove</button><div class="stems"></div>`;
  /* a quiet take is heard at the normal level (src/level.js); the file you save stays as it was recorded */
  {const au=li.querySelector(':scope > audio');let g=null;au?.addEventListener('play',async()=>{try{const b=await load(),v=bufGain(b,NORMAL+2.5) /* this player goes straight to the speakers, so it takes the app's 2.5 dB lift here (LIFT in main.js) */;if(!g){if(v<=1.1)return;const ac=api.ctx();ac.resume();g=ac.createGain();g.gain.value=1;ac.createMediaElementSource(au).connect(g);g.connect(ac.destination)}g.gain.setTargetAtTime(Math.max(1,v),api.ctx().currentTime,.03)}catch(e){}})}
  li.querySelector('[data-a=rm]').onclick=()=>{URL.revokeObjectURL(url);li.remove();setTimeout(fillFiles,0);if(tid){tDel(tid);sDel(tid)}const i=TAKES.indexOf(reg);if(i>=0)TAKES.splice(i,1);if(ED.li===li)edClose()};
  li.querySelector('[data-a=ed]').onclick=async()=>edOpen(await load(),li._name,li);li._buf=buf;li._wav=wav;li._load=load;li._name=shown;li._key=name;
  li._show=t=>{li._name=reg.label=t;li.querySelector(':scope > b').textContent=t;li.querySelector(':scope > a[download]').download=t+'.wav';if(ED.li===li&&ED.buf){ED.name=t;$('edName').textContent=t}};
  if(!stemOf){const rn=()=>renTake(li,t=>{li._show(t);li._sp?.relabel(t);rec.label=t;fillFiles();window.dispatchEvent(new Event('stemsrc'));tPut(rec).then(()=>window.dispatchEvent(new Event('takenames')))});li.querySelector('[data-a=ren]').onclick=rn;li.querySelector(':scope > b').ondblclick=rn}setTimeout(fillFiles,0);
  li.querySelector('[data-a=sep]')?.addEventListener('click',e=>sepOnce(li,e.target));
  if(!buf&&rec)wavMeta(rec).then(o=>{const m=li.querySelector('small[data-meta]');if(o&&m&&!m.textContent)m.textContent=`${fmt(o.dur)} · ${o.peak} dB peak`;else if(!o)load().catch(()=>{})}).catch(()=>load().catch(()=>{}));
  if(tid&&!stemOf)sGet(tid).then(o=>{if(!o||!li.isConnected)return;const bx=li.querySelector('.stems');if(bx.childElementCount)return;bx.innerHTML='<div class="stembar"><button class="btn sm" type="button" data-os>Open the stems (separated before)</button></div>';
   const b0=bx.querySelector('[data-os]');let opening=null;
   li._openStems=()=>opening||(opening=(async()=>{b0.disabled=true;b0.textContent='Opening the stems…';try{api.init?.();const ac=api.ctx();const st=await Promise.all(o.stems.map(async s=>({k:s.k,g:s.g,name:s.name,buf:slim(await ac.decodeAudioData(await s.wav.arrayBuffer()),ac)})));bx.innerHTML='';stemPlayer(bx,st,name)}catch(x){b0.textContent='The saved stems could not be opened';opening=null}})());
   b0.onclick=()=>li._openStems();sepName()});
  stemOf?into.append(li):into.prepend(li);return li}

 $('recOpen').addEventListener('click',()=>$('recFile').click());
 /* the three steps at the top of Record audio jump to the Remix tab: step 2 split, step 7 make an instrument */
 const toFlow=(sel)=>{window.__tab?.('flow');window.__flowAuto?.($('recSepSong')?._L?.[+$('recSepSong').value]);setTimeout(()=>{const el0=document.querySelector(sel);if(!el0)return;const el=el0.closest('.fst')||el0;const cs=getComputedStyle(document.documentElement),hb=(parseFloat(cs.getPropertyValue('--toph'))||0)+(parseFloat(cs.getPropertyValue('--tabh'))||44); /* the docked top panel + tabs, as they are once scrolled */
  scrollTo({top:Math.max(0,el.getBoundingClientRect().top+scrollY-hb-16),behavior:'smooth'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1400)},120)};
 $('recToSplit')&&($('recToSplit').onclick=()=>toFlow('.flow .fst[data-s="1"]'));
 /* step 2 right here: split the chosen song without leaving Record audio; its tracks appear under the song */
 if($('recSepGo')){const ss=$('recSepSong'),takes=()=>[...list.querySelectorAll(':scope > .take')].filter(li=>!li.classList.contains('stem')),fm=x=>`${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,'0')}`;
  const sfill=()=>{const L=takes(),keep=ss._L?.[+ss.value],h=L.length?L.map((li,i)=>`<option value="${i}">${esc(li._name||li.querySelector('b')?.textContent||'Song')}</option>`).join(''):'<option value="">Record or open a song first</option>';if(ss._h!==h){ss.innerHTML=h;ss._h=h}ss._L=L;if(document.activeElement!==ss){const i=keep?L.indexOf(keep):0;ss.value=L.length?String(Math.max(0,i)):''}
   const li=L[+ss.value];{const a=$('recSepAud'),u=li?.querySelector('audio')?.src||'';if(a.dataset.u!==u){a.pause();a.dataset.u=u;if(u)a.src=u;else a.removeAttribute('src')}a.hidden=!u}const busy=li&&/Separating/.test(li.querySelector('.stems')?.textContent||'');let sp0=null;try{sp0=JSON.parse(li?.dataset.sep||'null')}catch(e){}
   $('recSepGo').disabled=!li||!!busy;{const t=li?._sp?'Separate again':li?._openStems?'Open the saved split':'Separate';if($('recSepGo').textContent!==t)$('recSepGo').textContent=t}$('recSepSt').textContent=!li?'':busy?(sp0?(sp0.q?`Waiting… ${fm(sp0.el)}`:`${Math.floor(sp0.pct*100)} % · ${fm(sp0.el)} gone${sp0.pct>.03?` · about ${fm(sp0.el*(1-sp0.pct)/sp0.pct)} left`:''}`):'Separating…'):li._sp?`Done: ${li._sp.stems.length} tracks, below. Now step 3.`:li._openStems?'Already split.':''};
  ss.onchange=sfill;$('recSepGo').onclick=async()=>{const li=ss._L?.[+ss.value];if(!li)return;const m=$('recSepMode').value;await window.__rec.separate(li,/^(all|hq)$/.test(m)?m:m==='6');sfill()};
  setInterval(()=>{if(ui.offsetParent!==null)sfill()},1000);sfill()}$('recToInst')&&($('recToInst').onclick=()=>toFlow('#siTrack'));
 for(const k of ['recOpts','recMore']){const d=$(k);if(!d)continue;try{d.open=localStorage.getItem('pulse16'+k)==='1'}catch(e){}d.addEventListener('toggle',()=>{try{localStorage.setItem('pulse16'+k,d.open?'1':'0')}catch(e){}})}
 $('recFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  await openFile(f)});
 let OPENED=null;
 async function openFile(f,reuse){api.init();say('Reading '+f.name+'…');
  try{const buf=await api.ctx().decodeAudioData(await f.arrayBuffer()),old=reuse?await splitOf(toWav(buf)):null;if(old){say('');return old}const li=addTake(buf,f.name.replace(/\.[^.]+$/,''));OPENED=li;say(`Opened "${f.name}" (${fmt(buf.duration)}). It is first in the list below: play it, Cut / sample it, or Separate it.`);li.scrollIntoView({block:'center',behavior:'smooth'});li.classList.add('flash');setTimeout(()=>li.classList.remove('flash'),2500);return li}catch(x){say(`"${f.name}" could not be read as audio. Try WAV, MP3, FLAC or OGG.`)}} /* says where the file went, so it is never lost far down the list */
 ui.addEventListener('dragover',e=>{if([...(e.dataTransfer?.items||[])].some(i=>i.kind==='file')){e.preventDefault();ui.classList.add('drop')}});ui.addEventListener('dragleave',()=>ui.classList.remove('drop'));
 ui.addEventListener('drop',async e=>{const fs=[...(e.dataTransfer?.files||[])].filter(f=>/^audio\/|\.(wav|mp3|flac|ogg|m4a|aif+)$/i.test(f.type+' '+f.name));if(!fs.length)return;e.preventDefault();ui.classList.remove('drop');for(const f of fs)await openFile(f)}); /* drop audio files on the Record module to open them */

 async function to44k(buf){const sr=44100,len=Math.ceil(buf.duration*sr),oc=new OfflineAudioContext(2,len,sr),s=oc.createBufferSource();s.buffer=buf;s.connect(oc.destination);s.start();return oc.startRendering()}
 /* a song that is already split is never split again by itself, whatever it is called now: its saved tracks are opened, also when this is a renamed
    copy of it. Only "Separate again", which shows once the tracks are open, makes a new split (Dary, Dec 28) */
 async function sepOnce(li,b){if(li._sepWait)return;li._sepWait=true;
  try{if(!li._sp){const old=li._openStems?li:await splitOf(li._wav,li).catch(()=>null);
    if(old){if(!old._sp)await old._openStems();if(old._sp){say(old===li?`"${li._name}" was already split: its tracks are open. "Separate again" makes a new split.`:`"${li._name}" is the same recording as "${old._name}", which is already split: its tracks are open there.`);if(old!==li&&ui.offsetParent!==null)old.scrollIntoView({block:'center',behavior:'smooth'});return}}}
   /* always from the saved WAV: the sound still in memory right after recording is a rounding step off it, so the stem helper, which knows a song by its
      exact sound, took the same take for a new song after a restart and split it once more (Dary's Koulema, Dec 28) */
   const buf=await new OfflineAudioContext(2,1,44100).decodeAudioData(await li._wav.arrayBuffer()).catch(()=>li._load());separate(buf,li._key,li,b)}finally{li._sepWait=false}}
 const sepName=()=>list.querySelectorAll(':scope > .take > [data-a=sep]').forEach(b=>{const li=b.parentElement,t=li._sp?'Separate again':li._openStems?'Open the saved split':'Separate';if(b.textContent!==t)b.textContent=t});window.addEventListener('stemsready',sepName);
 async function separate(buf,name,li,b){
  const box=li.querySelector('.stems');let HJ=null;
  try{const h=await fetch('stems-api/health',{cache:'no-store'});if(!h.ok||!/json/.test(h.headers.get('content-type')||''))throw 0;HJ=await h.json()}
  catch(e){box.innerHTML='<p class="edited">Stem separation is not running on this computer. Run "Installera stem-separering.bat" once, then start the app with "Starta Pulse 16.bat". On Linux: tools/stems/install-linux.sh.</p>';return}
  let how=li.dataset.six??'all'; /* the Separate button on a take: every instrument the song has (Dary, Dec 26) */if(how==='all'&&!(HJ?.all))how=HJ?.hq?'hq':'1';const all=how==='all',hq=how==='hq',six=how==='1'||hq;b.disabled=true;const t0=performance.now();let pct=0;let q=false;const tick=setInterval(()=>{const el=(performance.now()-t0)/1000,left=pct>.03?el*(1-pct)/pct:null;li.dataset.sep=JSON.stringify({el,pct,q});box.innerHTML=`<p class="edited">${q?'Waiting for the split before it to finish, then ':''}Separating into ${all?'all its instruments':`vocals, drums, bass${six?', guitar, piano':''} and other${hq?' (cleanest)':''}`}… <b>${Math.floor(pct*100)} %</b> · ${fmt(el)} gone${left!=null?` · about ${fmt(left)} left`:q||pct?'':all?' · getting ready (the first time the model is fetched, 1.4 GB)':hq?' · getting ready (the cleanest split takes several times the song\'s length)':' · getting ready (the first time with 6 tracks the model is fetched)'}</p><progress max="100" value="${Math.floor(pct*100)}" style="width:100%;max-width:420px"></progress>`},500); /* time gone and how far, so a long split never looks stuck (Dary) */
  try{const wav=toWav(await to44k(buf));const rr=await fetch('stems-api/separate'+(all?'?stems=all':hq?'?stems=hq':six?'?stems=6':''),{method:'POST',body:wav,headers:{'Content-Type':'audio/wav'}});const r=await rr.json().catch(()=>({error:'Error '+rr.status}));if(!r.job)throw new Error(r.error||'no job');
   let j;for(;;){await new Promise(x=>setTimeout(x,1500));j=await (await fetch('stems-api/job/'+r.job,{cache:'no-store'})).json();if(j.progress!=null)pct=+j.progress||0;q=j.state==='queued';if(j.state==='done'||j.state==='error')break}delete li.dataset.sep;
   if(j.state==='error')throw new Error(j.error);
   const ac=api.ctx(),order=['vocals','drums','bass','guitar','piano','other'],names={vocals:'Vocals',drums:'Drums',bass:'Bass',guitar:'Guitar',piano:'Piano',other:j.stems.includes('guitar')?'Other':'Other (guitars, keys…)'};
   const stems=[],main={'lead vocals':'vocals',bass:'bass'}; /* the lead singer is "vocals" and the bass is "bass" to the rest of the app; the other tracks have names of their own and know their group (g) */
   for(const [k,file,name,g] of j.tracks?.length?j.tracks.map(t=>[main[t.name]||t.k,t.k,t.name[0].toUpperCase()+t.name.slice(1)+(t.db<-24?' (weak)':''),t.g]):order.filter(k=>j.stems.includes(k)).map(k=>[k,k,names[k]]))stems.push({k,name,...(g?{g}:{}),buf:slim(await ac.decodeAudioData(await (await fetch(`stems-api/job/${r.job}/${file}.wav`)).arrayBuffer()),ac)});
   clearInterval(tick);box.innerHTML='';stemPlayer(box,stems,name);if(j.note)box.insertAdjacentHTML('afterbegin',`<p class="edited">${esc(j.note)}</p>`);
   if(li.dataset.tid)sPut({id:+li.dataset.tid,name,stems:stems.map(s=>({k:s.k,g:s.g,name:s.name,wav:toWav(s.buf)}))}).then(()=>window.dispatchEvent(new Event('stemsrc')));
  }catch(e){clearInterval(tick);box.innerHTML=`<p class="edited">The separation failed: ${esc(e.message||e)}</p>`}finally{b.disabled=false}}

 function stemPlayer(box,stems,song){ // play the stems together; mute the vocals and play along
  const ac=api.ctx(),bar=document.createElement('div');bar.className='stembar';
  bar.innerHTML=`<button class="btn sm" data-p type="button">Play stems</button><button class="btn sm" data-k type="button" title="The song without the vocals, with the lyrics on screen">Karaoke</button><button class="btn sm" data-rmx type="button" title="Remix the song: each stem as its own track, vamp any bars, add drums, bass, keys and lead that follow the song, export a new mix">Remix</button><label class="chk"><input type="checkbox" data-loop> Loop</label>`+stems.map((s,i)=>`<label class="sv"><input type="checkbox" data-on="${i}" checked> ${esc(s.name)}<input type="range" min="0" max="150" value="100" data-v="${i}" aria-label="${esc(s.name)} volume"></label>`).join('');
  const host=box.closest('.take'),label=()=>host?._name||song;box.append(bar);const rows=stems.map(s=>addTake(s.buf,`${song} – ${s.name}`,box,true)),relabel=t=>rows.forEach((r,i)=>r._show(`${t} – ${stems[i].name}`));if(label()!==song)relabel(label());
  /* each stem is its own channel in the Mixer right away (fader, EQ, pan, mute, solo), for Play stems and the Remix desk alike */
  const sid='stem-'+[...song].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7).toString(36)+'-';
  stems.forEach(s=>{if(s.mx)return;s.mx=ac.createGain();let ok=false;try{const M=window.__mixer;if(M?.addStrip){M.addStrip({id:sid+s.k,name:s.name.replace(/ \(.*\)$/,''),node:s.mx,group:'Stems'});ok=true}}catch(e){}if(!ok)s.mx.connect(api.out())});
  const skey=host?.dataset.tid||sid;
  const hideS=()=>stems.forEach(s=>{try{window.__mixer?.removeStrip?.(sid+s.k)}catch(e){}}),showS=()=>stems.forEach(s=>{try{window.__mixer?.addStrip?.({id:sid+s.k,name:s.name.replace(/ \(.*\)$/,''),node:s.mx,group:'Stems'})}catch(e){}});
  host?.querySelector(':scope > [data-a=rm]')?.addEventListener('click',()=>{stopP();hideS();delete SONGS[skey];window.dispatchEvent(new Event('stemsrc'))});
  let srcs=[],gs=stems.map(s=>{const g=ac.createGain();g.connect(s.mx);return g});
  const lift=Math.max(1,Math.min(...stems.map(s=>bufGain(s.buf)))),level=i=>bar.querySelector(`[data-on="${i}"]`).checked?lift*(bar.querySelector(`[data-v="${i}"]`).value/100)**1.6:0; /* a quiet recording at the band's level, its own balance kept */
  const stopP=()=>{srcs.forEach(x=>{try{x.stop()}catch(e){}});srcs=[];bar.querySelector('[data-p]').textContent='Play stems'};
  bar.querySelector('[data-p]').onclick=()=>{if(srcs.length)return stopP();ac.resume();const t=ac.currentTime+.1;srcs=stems.map((s,i)=>{const x=ac.createBufferSource();x.buffer=s.buf;x.loop=bar.querySelector('[data-loop]').checked;gs[i].gain.value=level(i);x.connect(gs[i]);x.start(t);return x});srcs[0].onended=()=>{if(!srcs[0]?.loop)stopP()};bar.querySelector('[data-p]').textContent='Stop stems'};
  bar.querySelector('[data-k]').onclick=()=>{stopP();karaoke(stems,song,label())};
  SONGS[skey]={get name(){return label()},show:showS,hide:()=>{stopP();hideS()},play:()=>{if(!srcs.length)bar.querySelector('[data-p]').click()},stop:stopP,playing:()=>srcs.length>0};Object.entries(SONGS).forEach(([k,x])=>{if(k!==skey)x.hide()});CUR=skey;window.dispatchEvent(new Event('stemsrc')); /* the newest song is the Mixer's stems source */
  let desk=null;bar.querySelector('[data-rmx]').onclick=e=>{stopP();if(desk){desk.el.hidden=!desk.el.hidden;if(desk.el.hidden)desk.stop();e.target.classList.toggle('on',!desk.el.hidden);return}
   const tb=e.target;tb.classList.add('on');const holder=document.createElement('div');bar.after(holder);const pend=desk={el:{hidden:false},stop(){}};let added=[];try{added=JSON.parse(localStorage.getItem('pulse16rmx:'+song)||'{}').added||[]}catch(x){}
   Promise.all(TAKES.filter(t=>!t.buf&&added.includes(t.name)).map(t=>t.load().catch(()=>{}))).then(()=>{desk=remixDesk(holder,stems,song,{title:label,ctx:api.ctx,out:api.out,toWav,addTake:(b,n)=>addTake(b,n),takes:()=>TAKES.filter(t=>!t.buf||!stems.some(s=>s.buf===t.buf)),stemOn:k=>{const i=stems.findIndex(s=>s.k===k);return i<0?null:level(i)}});desk.el.hidden=pend.el.hidden})}; /* takes the saved remix uses are unpacked first */
  bar.addEventListener('input',()=>{stems.forEach((s,i)=>gs[i].gain.setTargetAtTime(level(i),ac.currentTime,.02));desk?.apply?.()});
  const sp={stems,song,get label(){return label()},relabel,desk:()=>desk,remix:()=>{if(!desk||desk.el.hidden)bar.querySelector('[data-rmx]').click()}};box._sp=sp;if(host)host._sp=sp;window.dispatchEvent(new Event('stemsready'))} /* the Remix tab (src/flow.js) finds the stems and the desk here */


 /* type the new name where the old one stands: Enter or a click elsewhere keeps it, Esc or an empty name leaves it as it was */
 function renTake(li,set){const b=li.querySelector(':scope > b'),p=li.querySelector(':scope > [data-a=ren]');if(b.hidden)return;
  const i=document.createElement('input');i.type='text';i.maxLength=80;i.className='tkren';i.value=li._name;i.setAttribute('aria-label','New name for '+li._name);b.hidden=p.hidden=true;b.after(i);i.focus();i.select();
  let over=false;const end=keep=>{if(over)return;over=true;const t=i.value.trim().replace(/\s+/g,' '),was=li._name;i.remove();b.hidden=p.hidden=false;if(keep&&t&&t!==was){set(t);say(`Renamed "${was}" to "${t}".`)}};
  i.addEventListener('keydown',e=>{e.stopPropagation();if(e.isComposing)return;if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();end(e.key==='Enter');p.focus()}});i.addEventListener('blur',()=>end(true))}

 // ---- karaoke: the backing without the vocals, the lyrics on screen ----
 function phrases(buf){ // where the singer sings, from the vocal stem: [start,end] in seconds
  const d=buf.getChannelData(0),d2=buf.numberOfChannels>1?buf.getChannelData(1):d,sr=buf.sampleRate,hop=Math.round(sr*.05),e=[];
  for(let i=0;i+hop<=d.length;i+=hop){let x=0;for(let k=0;k<hop;k+=4){const v=(d[i+k]+d2[i+k])/2;x+=v*v}e.push(Math.sqrt(x/(hop/4)))}
  const pk=e.slice().sort((a,b)=>a-b)[Math.floor(e.length*.95)]||0,thr=Math.max(.004,pk*.12),out=[];let st=-1,last=-1;
  e.forEach((v,i)=>{if(v>thr){if(st<0)st=i;last=i}else if(st>=0&&i-last>14){if(last-st>=6)out.push([st*.05,(last+1)*.05]);st=-1}}); /* a gap of 0.7 s ends a phrase */
  if(st>=0&&last-st>=6)out.push([st*.05,(last+1)*.05]);return out}
 function fitLines(lines,ph,len){ // one lyric line per sung phrase; if the counts differ, share the singing time out by line length
  if(!ph.length)return lines.map((l,i)=>[i*len/lines.length,(i+1)*len/lines.length]);
  if(ph.length===lines.length)return ph;
  const tot=ph.reduce((a,[s,e])=>a+e-s,0),w=lines.map(l=>Math.max(4,l.length)),W=w.reduce((a,b)=>a+b,0);let acc=0;
  const at=x=>{let r=x;for(const [s,e] of ph){if(r<=e-s)return s+r;r-=e-s}return ph[ph.length-1][1]};
  return lines.map((l,i)=>{const a=at(acc/W*tot);acc+=w[i];return [a,at(acc/W*tot)]})}
 function karaoke(stems,song,title=song){
  const ac=api.ctx(),key='pulse16kar:'+song,saved=JSON.parse(localStorage.getItem(key)||'null'),voc=stems.find(s=>s.k==='vocals');
  const ov=document.createElement('div');ov.className='kar';ov.innerHTML=`<div class="karbar"><b>${esc(title)}</b><button class="btn sm" data-play type="button">Play</button><label class="chk"><input type="checkbox" data-guide> Guide vocals (quiet)</label><button class="btn sm" data-tap type="button" title="Play and press the space bar (or this button) when each line starts">Tap the timing</button><button class="btn sm" data-edit type="button">Lyrics</button><button class="btn sm" data-tr type="button" title="Listen to the vocals and write the sung words with their timing (on this PC, nothing is sent anywhere)"${voc?'':' disabled'}>Transcribe</button><span class="edited" data-t>0:00</span><button class="btn sm" data-x type="button">Close</button></div>
   <div class="karlyr"><div class="kprev"></div><div class="kcur"><span class="kdone"></span><span class="krest"></span></div><div class="knext"></div></div>
   <div class="kared" hidden><textarea placeholder="Paste or type the lyrics here, one line per sung line. Empty lines are ignored."></textarea><button class="btn" data-ok type="button">Use these lyrics</button></div>`;
  document.body.append(ov);const q=x=>ov.querySelector(x),ta=q('textarea');
  let lines=saved?.lines||[],times=saved?.times||null,srcs=[],t0=0,raf=0,tap=null;
  const ph=voc?phrases(voc.buf):[],len=stems[0].buf.duration,store=()=>localStorage.setItem(key,JSON.stringify({lines,times}));
  const timing=()=>times&&times.length===lines.length?times:fitLines(lines,ph,len);
  const edit=()=>{q('.kared').hidden=false;ta.value=lines.join('\n');ta.focus()};
  q('[data-edit]').onclick=edit;
  q('[data-tr]').onclick=async()=>{const b=q('[data-tr]');if(!voc)return;b.disabled=true;const was=b.textContent;b.textContent='Listening to the words…';
   try{const r=await fetch('stems-api/transcribe',{method:'POST',body:toWav(voc.buf)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('Error '+r.status));
    if(!j.lines?.length)throw new Error('No sung words were found.');lines=j.lines.map(x=>x.text);times=j.lines.map(x=>[x.start,x.end]);store();show(now());b.textContent='Transcribed: '+lines.length+' lines'}
   catch(e){b.textContent=was;alertK(e.message==='Failed to fetch'?'The local helper does not answer. Start Pulse 16 with "Starta Pulse 16.bat".':e.message)}finally{b.disabled=false;setTimeout(()=>{if(!b.disabled)b.textContent=was},4000)}};
  const alertK=m=>{q('.kcur .krest').textContent=m;q('.kcur .kdone').textContent=''};q('[data-ok]').onclick=()=>{const nl=ta.value.split('\n').map(x=>x.trim()).filter(Boolean);if(nl.join('\n')!==lines.join('\n'))times=null;lines=nl;store();q('.kared').hidden=true;show(now())};
  const now=()=>srcs.length?ac.currentTime-t0:0;
  function stop(){srcs.forEach(x=>{try{x.stop()}catch(e){}});srcs=[];cancelAnimationFrame(raf);q('[data-play]').textContent='Play';if(tap){if(tap.length===lines.length){times=tap.map((s,i)=>[s,i+1<tap.length?tap[i+1]-.05:Math.min(len,s+6)]);store()}tap=null;q('[data-tap]').textContent='Tap the timing'}}
  function play(){stop();ac.resume();t0=ac.currentTime+.1;const guide=q('[data-guide]').checked;srcs=stems.filter(s=>(s.g||s.k)!=='vocals'||guide).map(s=>{const x=ac.createBufferSource(),g=ac.createGain();g.gain.value=(s.g||s.k)==='vocals'?.18:1;x.buffer=s.buf;x.connect(g);g.connect(api.out());x.start(t0);return x});
   srcs[0].onended=()=>stop();q('[data-play]').textContent='Stop';const f=()=>{show(now());raf=requestAnimationFrame(f)};f()}
  function show(t){q('[data-t]').textContent=fmt(Math.max(0,t))+' / '+fmt(len);if(!lines.length){q('.kcur .krest').textContent='Press "Lyrics" and paste the words.';q('.kcur .kdone').textContent='';q('.kprev').textContent=q('.knext').textContent='';return}
   const T=tap?null:timing();let i=0;if(tap)i=Math.max(0,tap.length-1);else{while(i<T.length-1&&t>=T[i+1][0])i++}
   const cur=lines[i]||'',p=tap||!T?0:Math.max(0,Math.min(1,(t-T[i][0])/Math.max(.3,T[i][1]-T[i][0]))),cut=t<(T?.[i]?.[0]??0)?0:Math.round(cur.length*p);
   q('.kprev').textContent=lines[i-1]||'';q('.kdone').textContent=cur.slice(0,cut);q('.krest').textContent=cur.slice(cut);q('.knext').textContent=lines[i+1]||''}
  q('[data-play]').onclick=()=>srcs.length?stop():play();
  q('[data-tap]').onclick=()=>{if(!lines.length)return edit();if(!tap){play();tap=[];q('[data-tap]').textContent='Tap: next line';return}tap.push(now());if(tap.length>=lines.length)q('[data-tap]').textContent='Last line: stop when done'};
  const kd=e=>{if(e.code==='Space'&&tap&&!/TEXTAREA|INPUT/.test(e.target.tagName)){e.preventDefault();e.stopPropagation();q('[data-tap]').click()}if(e.key==='Escape')close()};document.addEventListener('keydown',kd,true);
  const close=()=>{stop();document.removeEventListener('keydown',kd,true);ov.remove()};q('[data-x]').onclick=close;
  show(0);if(!lines.length)edit()}

 // ---- the cutting table: pick a piece of a take or stem and turn it into an instrument ----
 const ED={buf:null,name:'',li:null,a:0,b:0,src:null};const cv=$('edWave');
 function edOpen(buf,name,li){ED.buf=buf;ED.name=name;ED.li=li;ED.a=0;ED.b=buf.length;$('recEd').hidden=false;$('edName').textContent=name;$('edInst').value=name.replace(/^.*– /,'').slice(0,30);fillTargets();draw2();$('recEd').scrollIntoView({block:'nearest',behavior:'smooth'})}
 function edClose(){$('recEd').hidden=true;ED.buf=null}
 function fillTargets(){const t=$('edTarget'),keep=t.value;t.innerHTML='<option value="lead">Keyboard / Lead</option><option value="solo">Solo voice (one dry voice on the chords)</option><option value="choir">Choir (Voices: sings the chords)</option><option value="ep">Keys slot</option><option value="gtr">Rhythm guitar slot</option><option value="bass">Bass slot</option>'+(api.tracks?.()||[]).map((n,i)=>`<option value="d:${i}">Drum track: ${esc(n)}</option>`).join('');if(keep)t.value=keep}
 function draw2(){const b=ED.buf;if(!b)return;const w=cv.width=cv.clientWidth*devicePixelRatio,h=cv.height=cv.clientHeight*devicePixelRatio,g=cv.getContext('2d'),d=b.getChannelData(0),per=Math.max(1,Math.floor(d.length/w));
  let pk=1e-4;for(let i=0;i<d.length;i+=16)pk=Math.max(pk,Math.abs(d[i]));const sc=.48/pk; /* scaled to the loudest point, so quiet stems are visible too */
  g.clearRect(0,0,w,h);g.fillStyle='rgba(120,160,255,.18)';g.fillRect(ED.a/d.length*w,0,(ED.b-ED.a)/d.length*w,h);g.fillStyle='#9fb4ff';
  for(let x=0;x<w;x++){let mx=0;const o=x*per;for(let i=0;i<per;i+=4)mx=Math.max(mx,Math.abs(d[o+i]||0));const y=Math.min(.5,mx*sc)*h;g.fillRect(x,h/2-y,1,Math.max(1,2*y))}
  $('edSel').textContent=`${(ED.a/b.sampleRate).toFixed(2)} – ${(ED.b/b.sampleRate).toFixed(2)} s (${((ED.b-ED.a)/b.sampleRate).toFixed(2)} s)`}
 let drag=null;const pos=e=>{const r=cv.getBoundingClientRect();return Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*ED.buf.length)};
 cv.addEventListener('pointerdown',e=>{if(!ED.buf)return;cv.setPointerCapture(e.pointerId);drag=pos(e);ED.a=ED.b=drag;draw2()});
 cv.addEventListener('pointermove',e=>{if(drag==null)return;const p=pos(e);ED.a=Math.min(drag,p);ED.b=Math.max(drag,p);draw2()});
 cv.addEventListener('pointerup',()=>{if(drag==null)return;drag=null;if(ED.b-ED.a<ED.buf.sampleRate*.02){ED.a=0;ED.b=ED.buf.length}draw2();playSel()});
 addEventListener('resize',()=>{if(!$('recEd').hidden)draw2()});
 function piece(){trimLead();const b=ED.buf,len=ED.b-ED.a,sr=b.sampleRate,o=new AudioBuffer({numberOfChannels:b.numberOfChannels,length:Math.max(1,len),sampleRate:sr}),f=Math.min(Math.round(sr*.006),len>>2);let pk=0;
  for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c).slice(ED.a,ED.b);for(let i=0;i<f;i++){d[i]*=i/f;d[d.length-1-i]*=i/f}for(const x of d)pk=Math.max(pk,Math.abs(x));o.copyToChannel(d,c)}
  const k=pk>0?.9/pk:1;for(let c=0;c<o.numberOfChannels;c++){const d=o.getChannelData(c);for(let i=0;i<d.length;i++)d[i]*=k}return o} /* short fades so it never clicks, and normalised */
 function trimLead(){const b=ED.buf,d=b.getChannelData(0);let pk=0;for(let i=ED.a;i<ED.b;i+=8)pk=Math.max(pk,Math.abs(d[i]));const lim=pk*.03;let i=ED.a;while(i<ED.b&&Math.abs(d[i])<lim)i++;ED.a=Math.max(ED.a,i-Math.round(b.sampleRate*.01));draw2()} /* the sample starts where the sound starts, so a key press is heard at once */
 function playSel(){stopSel();const ac=api.ctx();ac.resume();const s=ac.createBufferSource();s.buffer=piece();s.connect(api.out());s.start();ED.src=s}
 function stopSel(){try{ED.src?.stop()}catch(e){}ED.src=null}
 function rootOf(b){ // the sung or played pitch, so the keyboard plays it in tune
  const d=b.getChannelData(0),sr=b.sampleRate,N=Math.min(d.length,4096);if(N<1024)return 60;let best=0,o=0;for(let i=0;i+N<=d.length;i+=N>>1){let e=0;for(let k=0;k<N;k+=8)e+=d[i+k]*d[i+k];if(e>best){best=e;o=i}}
  const lo=Math.floor(sr/1000),hi=Math.floor(sr/70);let bl=0,bv=0;const e0=(()=>{let e=0;for(let k=0;k<N;k++)e+=d[o+k]*d[o+k];return e})();
  for(let l=lo;l<=hi&&l<N/2;l++){let c=0;for(let k=0;k+l<N;k++)c+=d[o+k]*d[o+k+l];c/=e0||1;if(c>bv){bv=c;bl=l}}
  if(bv<.5||!bl)return 60;return Math.round(69+12*Math.log2(sr/bl/440))}
 async function buildVoice(inst){ /* inst: any played instrument (plucked, struck, blown): keeps the attack and the natural ring-out */ // many sung notes from the recording, each kept near its own pitch: a real voice instrument
  const b=ED.buf,sr=b.sampleRate,a0=ED.a,a1=Math.min(ED.b,a0+sr*240),src=b.getChannelData(0),src2=b.numberOfChannels>1?b.getChannelData(1):src,f=4,dsr=sr/f,N=Math.floor((a1-a0)/f),x=new Float32Array(N);
  for(let i=0;i<N;i++){let v=0;for(let k=0;k<f;k++){const j=a0+i*f+k;v+=(src[j]+src2[j])/2}x[i]=v/f}
  const W=inst?1536:1024,H=256,lo=Math.floor(dsr/1000),hi=Math.ceil(dsr/(inst?38:75)),fr=[]; /* instruments reach down to the bass (about D1) */let t0=performance.now();
  for(let o=0;o+W+hi<N;o+=H){let e=0;for(let k=0;k<W;k++)e+=x[o+k]*x[o+k];const rms=Math.sqrt(e/W);let bl=0,bv=0;
   const C=[];if(rms>1e-3){for(let l=lo;l<=hi;l++){let c=0,e2=0;for(let k=0;k<W;k+=2){c+=x[o+k]*x[o+k+l];e2+=x[o+k+l]*x[o+k+l]}c/=Math.sqrt(e/2*e2+1e-12);C[l]=c;if(c>bv)bv=c}for(let l=lo+1;l<hi;l++)if(C[l]>=.93*bv&&C[l]>=C[l-1]&&C[l]>=C[l+1]){bl=l;break}} /* the shortest lag that repeats well is the pitch, not an octave below */
   let midi=null;if(bl&&bv>.8){const a=C[bl-1]??C[bl],c2=C[bl+1]??C[bl],den=a-2*C[bl]+c2,fl=bl+(den<0?Math.max(-.5,Math.min(.5,.5*(a-c2)/den)):0);midi=69+12*Math.log2(dsr/fl/440)} /* between-sample lag (parabolic): pitch exact to a few cents, so notes play in tune */fr.push({rms,midi});
   if(performance.now()-t0>40){$('edMsg').textContent=`Listening for sung notes… ${Math.round(o/N*100)}%`;await new Promise(r=>setTimeout(r));t0=performance.now()}}
  const R=fr.map(z=>z.rms).sort((a,b)=>a-b),thr=(R[Math.floor(R.length*.9)]||0)*.15,segs=[];let cur=null;
  const end=()=>{if(cur&&cur.n.length>=(inst?5:10)){const ms=cur.n.slice().sort((a,b)=>a-b),med=ms[ms.length>>1];if(inst){let e=cur.e;while(e+1<fr.length&&e-cur.s<Math.round(4*dsr/H)&&fr[e+1].rms>thr*.3&&(fr[e+1].midi==null||Math.abs(fr[e+1].midi-med)<.8))e++;cur.e=e}segs.push({s:inst?Math.max(0,cur.s-1):cur.s+2,e:cur.e,root:med,len:cur.e-cur.s-2,loud:cur.l/cur.n.length})}cur=null};
  fr.forEach((z,i)=>{const ok=z.midi!=null&&z.rms>thr&&z.midi>=(inst?26:36)&&z.midi<=96;if(ok&&cur&&Math.abs(z.midi-cur.c)<.8){cur.n.push(z.midi);cur.e=i;cur.l+=z.rms;cur.med=(cur.med*7+z.midi)/8;cur.c=cur.n.reduce((a,q)=>a+q,0)/cur.n.length}else{end();if(ok)cur={s:i,e:i,n:[z.midi],med:z.midi,c:z.midi,l:z.rms}}});end();
  const by={};segs.forEach(g=>{const k=Math.round(g.root);(by[k]=by[k]||[]).push(g)});let pick=[];Object.values(by).forEach(a=>pick.push(...a.sort((p,q)=>q.len*q.loud-p.len*p.loud).slice(0,inst?2:3)));pick=pick.sort((p,q)=>p.root-q.root).slice(0,90);
  if(!pick.length){$('edMsg').textContent=inst?'No clear single notes were found. Record one note at a time and let each ring, low to high.':'No held sung notes were found. Use a recording with clear singing (the Vocals stem works best).';return null}
  const pre=Math.round(sr*(inst?.01:.02)),zl=pick.map(g=>{const s0=a0+g.s*H*f-pre,len=Math.min(Math.round(sr*(inst?4:1.6)),(g.e-g.s+1)*H*f+pre);return {s0:Math.max(0,s0),len}}),tot=zl.reduce((a,z)=>a+z.len,0);
  const out=new AudioBuffer({numberOfChannels:b.numberOfChannels,length:tot,sampleRate:sr}),zones=[];let off=0;const fd=Math.round(sr*.01);
  for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c),o=out.getChannelData(c);let p2=0;zl.forEach(z=>{for(let i=0;i<z.len;i++){let v=d[z.s0+i]||0;if(i<fd)v*=i/fd;else if(z.len-i<fd*(inst?8:4))v*=(z.len-i)/(fd*(inst?8:4));o[p2+i]=v}p2+=z.len})}
  zl.forEach((z,i)=>{zones.push({off,len:z.len,root:Math.round(pick[i].root*100)/100});off+=z.len});out._zones=zones;if(inst)out._kind='inst';return out}
 $('edVoice').onclick=async()=>{const t=$('edTarget').value;if(t.startsWith('d:')){$('edMsg').textContent='Pick Solo voice, Choir, Keyboard / Lead or a band slot for a voice instrument.';return}
  $('edVoice').disabled=true;try{const v=await buildVoice();if(!v)return;const nm=($('edInst').value||'My voice').trim().slice(0,40),N=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],nn=m=>N[Math.round(m)%12]+(Math.floor(Math.round(m)/12)-1),rs=v._zones.map(z=>z.root);
   const where=await api.useSample(t,v,null,$('edKeep').checked?nm:null);$('edMsg').textContent=`Voice instrument with ${v._zones.length} sung notes, ${nn(Math.min(...rs))} to ${nn(Math.max(...rs))}. Now playing on: ${where}${$('edKeep').checked?` · saved as "${nm}"`:''}`}finally{$('edVoice').disabled=false}};
 $('edInstB')&&($('edInstB').onclick=async()=>{const t=$('edTarget').value;if(t.startsWith('d:')){$('edMsg').textContent='Pick a band slot (Rhythm, Lead, Keys, Bass) or Keyboard for an instrument.';return}
  $('edInstB').disabled=true;try{let v=null;const H=window.__stem2inst;if(H&&await H.helperOk()){try{v=await H.buildFrom(piece(),[],'other',p=>{$('edMsg').textContent=`Finding clean single notes, strengths and the whole range… ${p} %`})}catch(x){v=null}} /* the better note finder on this PC (src/stem2inst.js); without it the one in the browser */if(!v)v=await buildVoice(true);if(!v)return;const nm=($('edInst').value||'My instrument').trim().slice(0,40),N=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],nn=m=>N[Math.round(m)%12]+(Math.floor(Math.round(m)/12)-1),rs=v._zones.map(z=>z.root);
   const where=await api.useSample(t,v,null,$('edKeep').checked?nm:null);$('edMsg').dataset.roots=rs.join(',');const R2=v._report;$('edMsg').textContent=(R2?`Instrument with ${R2.realCount} real notes (${R2.real[0]} to ${R2.real[R2.real.length-1]}) in ${R2.strengths} strength${R2.strengths>1?'s':''}; ${R2.range[0]} to ${R2.range[1]} plays, ${R2.filled} keys from the nearest real note.`:`Instrument with ${v._zones.length} recorded notes, ${nn(Math.min(...rs))} to ${nn(Math.max(...rs))}: every pitch plays from its nearest real note.`)+` Now playing on: ${where}${$('edKeep').checked?` · saved as "${nm}"`:''}`}finally{$('edInstB').disabled=false}}); /* a real instrument from your own recorded notes */
 const ev=$('edVow');if(ev){ev.value=api.vowel?.()||'a';ev.onchange=()=>api.vowel?.(ev.value);document.getElementById('vvow')?.addEventListener('change',e=>{ev.value=e.target.value})}
 /* sample an opened file: the same note finder as "Build instrument" in Cut / sample, run on the whole file */
 function fillFiles(){const sel=$('swFileSel');if(!sel)return;const L=[...document.querySelectorAll('#recList .take')].filter(li=>li._buf||li._load),keep=sel.value;sel.innerHTML=L.length?L.map((li,i)=>`<option value="${i}">${esc(li._name)}</option>`).join(''):'<option value="">(open or record a file first)</option>';if(keep&&L[+keep])sel.value=keep;$('swFileGo').disabled=!L.length;sel._L=L}
 $('swFileGo')&&($('swFileGo').onclick=async()=>{const sel=$('swFileSel'),li=sel._L?.[+sel.value];if(!li)return;if(!li._buf)await li._load();edOpen(li._buf,li._name,li);ED.a=0;ED.b=li._buf.length;draw2();const t=$('swUse')?.value||'lead';if([...$('edTarget').options].some(o=>o.value===t))$('edTarget').value=t;$('edInst').value=($('swName')?.value||li._name).slice(0,40);$('edKeep').checked=true;$('edMsg').textContent='Finding the notes in "'+li._name+'"…';$('edInstB').click()});
 fillFiles();
 $('edPlay').onclick=playSel;$('edStop').onclick=stopSel;$('edAll').onclick=()=>{ED.a=0;ED.b=ED.buf.length;draw2()};$('edClose').onclick=edClose;
 $('edSave').onclick=()=>{const p=piece(),u=URL.createObjectURL(toWav(p)),a=document.createElement('a');a.href=u;a.download=(ED.name||'piece')+' (cut).wav';a.click();setTimeout(()=>URL.revokeObjectURL(u),4000)};
 $('edUse').onclick=async()=>{const p=piece(),root=$('edTarget').value.startsWith('d:')?60:rootOf(p),nm=($('edInst').value||'My sound').trim().slice(0,40);
  const where=await api.useSample($('edTarget').value,p,root,$('edKeep').checked?nm:null);$('edMsg').textContent=`Now playing on: ${where}${$('edKeep').checked?` · saved as "${nm}"`:''}${$('edTarget').value.startsWith('d:')?'':' · pitch '+['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][root%12]+(Math.floor(root/12)-1)}`}
 let mineCur=''; /* a drop-down list: pick one, then Rename or Delete (Dary, Dec 20: "drop down") */
 function mineUi(){const box=$('recMine');if(!box)return;const all=(api.mine?.()||[]).sort((a,b)=>a.name.localeCompare(b.name));
  if(!all.length){box.innerHTML='';return}if(!all.some(m=>m.name===mineCur))mineCur=all[0].name;const c=esc(mineCur);
  box.innerHTML=`<b>My instruments and loops</b><select id="recMineSel" aria-label="My instruments and loops">${all.map(m=>`<option value="${esc(m.name)}"${m.name===mineCur?' selected':''}>${esc(m.name)} · ${m.dur.toFixed(1)} s</option>`).join('')}</select><button class="btn sm" type="button" data-ren="${c}">Rename</button><button class="btn sm" type="button" data-del="${c}">Delete</button>`}
 $('recMine')?.addEventListener('change',e=>{if(e.target.id!=='recMineSel')return;mineCur=e.target.value;const box=$('recMine');box.querySelectorAll('[data-ren]').forEach(b=>b.dataset.ren=mineCur);box.querySelectorAll('[data-del]').forEach(b=>{b.dataset.del=mineCur;delete b.dataset.sure;b.textContent='Delete';b.classList.remove('on')})});
 $('recMine')?.addEventListener('click',e=>{const r=e.target.closest('[data-ren]');if(r){window.__p16renameInline?.(r,r.dataset.ren,say);return}const b=e.target.closest('[data-del]');if(!b)return;
  if(b.dataset.sure){api.mineDelete(b.dataset.del);say('Deleted "'+b.dataset.del+'".');return}
  b.dataset.sure=1;b.textContent='Sure? Delete';b.classList.add('on');setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Delete';b.classList.remove('on')}},4000)}); /* a second press deletes, so nothing goes by mistake */
 btn.addEventListener('click',()=>{(mr?.state==='recording'||PC?.state==='recording')?stopRec():startRec()});
 src.addEventListener('change',()=>{if(!src.value.startsWith('?'))localStorage.setItem('pulse16recsrc',src.value)});
 src.addEventListener('change',async()=>{if(src.value==='?names'){try{const s=await navigator.mediaDevices.getUserMedia({audio:true});s.getTracks().forEach(t=>t.stop())}catch(e){say('Without that permission the browser only shows the default input.')}await devices();return}
  if(mr?.state==='recording'||PC?.state==='recording')return;close();if(src.value!=='sys')open().catch(e=>say(e.message||'That input could not be opened.'));else pcOff()}); /* an input shows its level right away; computer sound asks first when you press Record */
 mon.addEventListener('change',()=>{if(monG)monG.gain.value=mon.checked&&!isLoop()?1:0});
 navigator.mediaDevices?.addEventListener?.('devicechange',devices);
 WZ=initSampler({api,$,start:startRec,stop:stopRec,recording:()=>mr?.state==='recording'||PC?.state==='recording',thr:()=>+$('recThr').value,t0:()=>t0,say,toWav});
 mineUi();
 setTimeout(tLoad,700);
 return {mineUi:()=>{mineUi();WZ.fillExp?.()}};
}
