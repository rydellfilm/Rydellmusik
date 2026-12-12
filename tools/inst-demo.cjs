// Silent demo render: builds instruments from a recorded WAV (Build instrument) and plays each band slot with it, then all together.
// node tools/inst-demo.cjs <app url> <recording.wav> <out.wav> [bars per part=4]
// or one file per part: node tools/inst-demo.cjs <app url> - <out.wav> 4 --bass bass.wav --gtr other.wav --lead other.wav --ep other.wav --vox vocals.wav
// Plays nothing out loud: the browser is muted and the sound is taken from the app's own output.
const AV=process.argv.slice(2),PER={};for(let i=AV.length-2;i>=0;i--)if(/^--(bass|gtr|lead|ep|vox)$/.test(AV[i])){PER[AV[i].slice(2)]=AV[i+1];AV.splice(i,2)}
const [url,wav,outp='inst-demo.wav',barsArg='4']=AV;
let pw;const R=n=>require(require.resolve(n,{paths:[process.cwd(),__dirname]}));try{pw=R('playwright')}catch(e){pw=R('playwright-core')} /* found from the folder you run it in, too */const {chromium}=pw;const fs=require('fs');
(async()=>{const b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const c=await b.newContext();
 if(process.env.ROUTE)await require(process.env.ROUTE)(c);
 await c.addInitScript(()=>{const oc=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...a){const r=oc.call(this,d,...a);try{if(d instanceof AudioDestinationNode){const ctx=d.context;if(!ctx.__tap){ctx.__tap=ctx.createMediaStreamDestination();window.__stream=ctx.__tap.stream}oc.call(this,ctx.__tap)}}catch(e){}return r}});
 const p=await c.newPage({viewport:{width:1280,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));const W=ms=>p.waitForTimeout(ms);
 await p.goto(url+'?reset');await W(1500);
 const SL=[['lead','harp','Lead'],['gtr','gtr','Rhythm'],['ep','ep','Keys'],['bass','bass','Bass'],['vox','vox','Voices']],made=[];
 for(const [t,id,n] of SL){const f=Object.keys(PER).length?PER[t]:(t==='vox'?null:wav);if(!f)continue;const k=await p.locator('.take').count();
  await p.setInputFiles('#recFile',f);await p.waitForFunction(k=>document.querySelectorAll('.take [data-a=ed]').length>k,k,{timeout:120000});await p.locator('#recList > .take:not(.stem) [data-a=ed]').first().click();await W(800);
  await p.selectOption('#edTarget',t==='vox'?'choir':t);await p.fill('#edInst','Demo '+n);if(await p.isChecked('#edKeep'))await p.uncheck('#edKeep');
  await p.evaluate(()=>document.getElementById('edMsg').textContent='');await p.click(t==='vox'?'#edVoice':'#edInstB');
  await p.waitForFunction(()=>/Instrument with|Voice instrument with|No clear|No held/.test(document.getElementById('edMsg').textContent),null,{timeout:300000});const m=await p.textContent('#edMsg');console.log(n+' ('+f+'): '+m);if(/nstrument with/.test(m))made.push(id)}
 if(!made.length){console.log('No instrument could be built from this recording.');await b.close();return}
 const on=async(ids,drums)=>{for(const id of ['bass','gtr','ep','harp','vox']){const want=ids.includes(id),is=await p.getAttribute(`[data-bo=${id}]`,'aria-pressed')==='true';if(want!==is)await p.click(`[data-bo=${id}]`)}
  const dm=await p.getAttribute('#dmute','aria-pressed')==='true';if(dm!==!!drums)await p.click('#dmute')}; /* #dmute pressed = drums on (since PR 65) */
 for(let i=0;i<60;i++){await W(1000);const s=await p.textContent('#sstat').catch(()=>'');if(!/Loading/.test(s||''))break}
 const bar=await p.evaluate(()=>240/+document.getElementById('bpm').value),bars=+barsArg;
 await on([made[0]],false);
 await p.evaluate(()=>{const mr=new MediaRecorder(window.__stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:256000});window.__ch=[];mr.ondataavailable=e=>window.__ch.push(e.data);mr.start(500);window.__mr=mr});
 await p.click('#play');
 for(const id of made){await on([id],false);console.log('playing '+id);await W(bar*bars*1000)}
 await on(made,true);console.log('playing all + drums');await W(bar*bars*2*1000);
 await p.click('#play');await W(2000);
 const b64=await p.evaluate(async()=>{window.__mr.stop();await new Promise(r=>setTimeout(r,800));const bl=new Blob(window.__ch,{type:'audio/webm'});
  const ac=new AudioContext();const a=await ac.decodeAudioData(await bl.arrayBuffer());const ch=Math.min(2,a.numberOfChannels),len=a.length,sr=a.sampleRate,dv=new DataView(new ArrayBuffer(44+len*ch*2));
  const w=(o,s)=>[...s].forEach((c,i)=>dv.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');dv.setUint32(4,36+len*ch*2,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,ch,true);dv.setUint32(24,sr,true);dv.setUint32(28,sr*ch*2,true);dv.setUint16(32,ch*2,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,len*ch*2,true);
  const cs=[...Array(ch)].map((_,c)=>a.getChannelData(c));let o=44;for(let i=0;i<len;i++)for(let c=0;c<ch;c++){const x=Math.max(-1,Math.min(1,cs[c][i]));dv.setInt16(o,x<0?x*32768:x*32767,true);o+=2}
  const u=new Uint8Array(dv.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)});
 fs.writeFileSync(outp,Buffer.from(b64,'base64'));console.log('wrote '+outp+' · order: '+made.join(', ')+', then all with drums','errors',errs);await b.close()})();
