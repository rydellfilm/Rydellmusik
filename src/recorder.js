// Record audio, like Audacity: the sound the computer is playing (loopback) or an input
// (audio interface, mic, guitar, turntable). Takes are kept in the list and saved as WAV.
// Computer sound: the browser's own "share system audio" (Windows; Chrome/Edge), or a
// loopback input device: "Stereo Mix" on Windows, "Monitor of ..." on Linux (PipeWire/PulseAudio).
export function initRecorder(api){
 const $=id=>document.getElementById(id);const ui=$('recUi');if(!ui)return;
 const auto=$('recAuto'),lvl=$('recLvl'),src=$('recSrc'),btn=$('recGo'),meter=$('recMeter'),time=$('recTime'),msg=$('recMsg'),list=$('recList'),mon=$('recMon');
 let heard=0,lastSound=0,stream=null,node=null,an=null,mr=null,chunks=[],t0=0,raf=0,monG=null,n=0;
 const say=t=>{msg.textContent=t};
 const isLoop=()=>src.value==='sys'||/^Computer sound/.test(src.selectedOptions[0]?.textContent||''); /* never route computer sound back out: it would howl */

 async function devices(){
  let ds=[];try{ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId!=='communications')}catch(e){}
  const loop=d=>/stereo mix|stereomix|what u hear|wave out|loopback|monitor of|monitor/i.test(d.label);
  const keep=src.value;
  src.innerHTML='<option value="sys">Computer sound (share screen or tab with audio)</option>'+
   ds.filter(loop).map(d=>`<option value="${d.deviceId}">Computer sound: ${esc(d.label)}</option>`).join('')+
   ds.filter(d=>!loop(d)).map((d,i)=>`<option value="${d.deviceId}">Input: ${esc(d.label||(d.deviceId==='default'?'Default input':'Input '+(i+1)))}</option>`).join('')+
   (ds.some(d=>d.label)?'':'<option value="?names">Show input names…</option>');
  if([...src.options].some(o=>o.value===keep))src.value=keep;
 }
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

 async function open(){
  close();const v=src.value;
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
  draw();
 }
 function close(){cancelAnimationFrame(raf);try{node?.disconnect();monG?.disconnect()}catch(e){}stream?.getTracks().forEach(t=>t.stop());stream=node=an=monG=null;meter.style.width='0%';meter.classList.remove('hot');lvl.textContent=''}
 function draw(){if(!an)return;const a=new Float32Array(an.fftSize);an.getFloatTimeDomainData(a);let p=0;for(const x of a)p=Math.max(p,Math.abs(x));
  const db=20*Math.log10(p+1e-6);meter.style.width=(db<-50?0:Math.min(100,(db+50)/50*100))+'%';lvl.textContent=db<-50?'silent':db.toFixed(0)+' dB'; /* hiss and hum from the sound card below -50 dB is not shown as signal */meter.classList.toggle('hot',p>.98);
  if(mr?.state==='recording'){const now=performance.now(),thr=+$('recThr').value,loud=db>thr;
   if(loud){lastSound=now;if(!heard){heard=now;if(auto.checked)say('Sound detected: recording.')}}
   if(!auto.checked||heard)time.textContent=fmt((now-(auto.checked?heard:t0))/1000);
   const sil=+$('recSil').value;if(sil&&heard&&now-lastSound>sil*1000){say('Silence: the take stopped by itself.');stopRec()}} /* sound-activated, like Audacity */
  raf=requestAnimationFrame(draw)}
 const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

 async function startRec(){
  try{if(!stream)await open()}catch(e){say(e.message||'Recording could not start. Allow access when the browser asks.');return}
  const type=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus',''].find(t=>!t||MediaRecorder.isTypeSupported(t));
  chunks=[];mr=new MediaRecorder(new MediaStream(stream.getAudioTracks()),type?{mimeType:type,audioBitsPerSecond:320000}:{});
  mr.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};mr.onstop=done;mr.start(1000);t0=performance.now();heard=0;lastSound=0;time.textContent='0:00';
  btn.textContent='Stop recording';btn.classList.add('on');say(auto.checked?'Waiting for sound… Start playing, and the take begins when the sound comes.':isLoop()?'Recording the computer sound. Start playing what you want to record.':'Recording.');
 }
 function stopRec(){if(mr?.state==='recording')mr.stop();btn.textContent='Record';btn.classList.remove('on')}
 async function done(){
  const blob=new Blob(chunks,{type:mr.mimeType||'audio/webm'});say('Preparing the take…');
  let buf;try{buf=await api.ctx().decodeAudioData(await blob.arrayBuffer())}catch(e){say('The take could not be read.');return}
  if(auto.checked)buf=trim(buf,+$('recThr').value,!!+$('recSil').value);if(!buf){say('No sound was heard, so no take was kept.');if(src.value==='sys')close();return}
  const wav=toWav(buf),url=URL.createObjectURL(wav),name=`Take ${++n} ${new Date().toLocaleTimeString().replace(/:/g,'.')}`;
  const li=document.createElement('div');li.className='take';
  li.innerHTML=`<b>${esc(name)}</b><small>${fmt(buf.duration)} · ${peakDb(buf)} dB peak</small><audio controls src="${url}"></audio><a class="btn sm" href="${url}" download="${esc(name)}.wav">Save WAV</a><button class="btn sm" type="button">Remove</button>`;
  li.querySelector('button').onclick=()=>{URL.revokeObjectURL(url);li.remove()};list.prepend(li);say('');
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

 btn.addEventListener('click',()=>{mr?.state==='recording'?stopRec():startRec()});
 src.addEventListener('change',async()=>{if(src.value==='?names'){try{const s=await navigator.mediaDevices.getUserMedia({audio:true});s.getTracks().forEach(t=>t.stop())}catch(e){say('Without that permission the browser only shows the default input.')}await devices();return}
  if(mr?.state==='recording')return;close();if(src.value!=='sys')open().catch(e=>say(e.message||'That input could not be opened.'))}); /* an input shows its level right away; computer sound asks first when you press Record */
 mon.addEventListener('change',()=>{if(monG)monG.gain.value=mon.checked&&!isLoop()?1:0});
 navigator.mediaDevices?.addEventListener?.('devicechange',devices);
 devices();
}
