// Render a ready-made song to a WAV file without playing anything out loud.
// Usage: node tools/render-song.cjs <app url> <song index> <seconds> <out.wav>
// Needs Playwright (npm i -D playwright, or run from a folder that has it).
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [url='http://localhost:5198/',idx='8',secs='80',out='song.wav']=process.argv.slice(2);
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const c=await b.newContext();
 await c.addInitScript(()=>{const oc=AudioNode.prototype.connect;window.__chunks=[];AudioNode.prototype.connect=function(d,...a){const r=oc.call(this,d,...a);try{if(d instanceof AudioDestinationNode){const ctx=d.context;if(!ctx.__tap){ctx.__tap=ctx.createMediaStreamDestination();const mr=new MediaRecorder(ctx.__tap.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:256000});mr.ondataavailable=e=>window.__chunks.push(e.data);mr.start(1000);window.__mr=mr;window.__stream=ctx.__tap.stream}oc.call(this,ctx.__tap)}}catch(e){}return r}});
 const p=await c.newPage();const errs=[],missing=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400)missing.push(r.status()+' '+decodeURIComponent(r.url()))});
 await p.goto(url+'?reset');await p.waitForTimeout(1500);await p.click('#play');await p.waitForTimeout(300);await p.click('#play');
 await p.selectOption('#songLib',idx);await p.click('#songPlay');await p.waitForTimeout(500);await p.click('#songPlay');
 for(let k=0;k<240;k++){await p.waitForTimeout(500);const t=await p.textContent('#sstat');if(!/Loading/.test(t))break}
 await p.waitForTimeout(4000);await p.$eval('#songPos',e=>{e.value=0;e.dispatchEvent(new Event('input'))});
 await p.evaluate(async()=>{window.__mr.stop();await new Promise(r=>setTimeout(r,300));window.__chunks.length=0;const mr=new MediaRecorder(window.__stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:256000});mr.ondataavailable=e=>window.__chunks.push(e.data);mr.start(1000);window.__mr=mr});await p.click('#songPlay');await p.waitForTimeout(+secs*1000);await p.click('#songPlay');
 const wav=await p.evaluate(async()=>{window.__mr.stop();await new Promise(r=>setTimeout(r,1200));const bl=new Blob(window.__chunks,{type:'audio/webm'});
  const ac=new AudioContext();let buf;try{buf=await ac.decodeAudioData(await bl.arrayBuffer())}catch(e){return null}
  const n=buf.length,ch=2,sr=buf.sampleRate,o=new DataView(new ArrayBuffer(44+n*ch*2)),W=(p,s)=>{for(let i=0;i<s.length;i++)o.setUint8(p+i,s.charCodeAt(i))};
  W(0,'RIFF');o.setUint32(4,36+n*ch*2,true);W(8,'WAVEfmt ');o.setUint32(16,16,true);o.setUint16(20,1,true);o.setUint16(22,ch,true);o.setUint32(24,sr,true);o.setUint32(28,sr*ch*2,true);o.setUint16(32,ch*2,true);o.setUint16(34,16,true);W(36,'data');o.setUint32(40,n*ch*2,true);
  const L=buf.getChannelData(0),R=buf.numberOfChannels>1?buf.getChannelData(1):L;let pk=0,ss=0;for(let i=0;i<n;i++){pk=Math.max(pk,Math.abs(L[i]));ss+=L[i]*L[i];o.setInt16(44+i*4,Math.max(-1,Math.min(1,L[i]))*32767,true);o.setInt16(46+i*4,Math.max(-1,Math.min(1,R[i]))*32767,true)}
  const u=new Uint8Array(o.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return {b64:btoa(s),peak:pk,rms:20*Math.log10(Math.sqrt(ss/n)+1e-9)}});
 if(wav){fs.writeFileSync(out,Buffer.from(wav.b64,'base64'));console.log('wrote',out,'peak',wav.peak.toFixed(2),'rms dB',wav.rms.toFixed(1))}else console.log('could not decode the recording');
 console.log('errors',errs.slice(0,5));console.log('404s',[...new Set(missing)].slice(0,20));await b.close()})();
