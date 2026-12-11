// Silent test render of your own voice instrument: node tools/voice-render.cjs <url> <file.wav> <build|use> <solo|choir> <parts> <a|o|any> <out.webm>
const [url,wav,how='build',as='solo',parts='1',vow='a',outp='voice.webm']=process.argv.slice(2);
let pw;try{pw=require('playwright')}catch(e){pw=require('playwright-core')}const {chromium}=pw;const fs=require('fs');(async()=>{const b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const c=await b.newContext();
await c.addInitScript(()=>{const oc=AudioNode.prototype.connect;window.__chunks=[];AudioNode.prototype.connect=function(d,...a){const r=oc.call(this,d,...a);try{if(d instanceof AudioDestinationNode){const ctx=d.context;if(!ctx.__tap){ctx.__tap=ctx.createMediaStreamDestination();window.__stream=ctx.__tap.stream}oc.call(this,ctx.__tap)}}catch(e){}return r}});
const p=await c.newPage({viewport:{width:1280,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(url+'?reset');await p.waitForTimeout(1000);
await p.setInputFiles('#recFile',wav);await p.waitForTimeout(1000);
await p.click('.take [data-a=ed]');await p.selectOption('#edTarget',as==='solo'?'solo':'choir');await p.fill('#edInst','Test');await p.click(how==='build'?'#edVoice':'#edUse');await p.waitForTimeout(3000);
await p.click('#drumsTop');await p.evaluate(([parts,vow])=>{const S=JSON.parse(localStorage.getItem('pulse16'));for(const k of ['bass','gtr','ep','harp'])S.bon[k]=false;S.vparts=parts;S.vvow=vow;localStorage.setItem('pulse16',JSON.stringify(S))},[parts,vow]);await p.reload();await p.waitForTimeout(2000);
await p.evaluate(()=>{const mr=new MediaRecorder(window.__stream||new MediaStream());window.__mr=mr;window.__chunks=[];mr.ondataavailable=e=>window.__chunks.push(e.data);});
await p.click('#play');await p.waitForTimeout(300);await p.evaluate(()=>{const mr=new MediaRecorder(window.__stream);window.__mr=mr;window.__chunks=[];mr.ondataavailable=e=>window.__chunks.push(e.data);mr.start(500)});
await p.waitForTimeout(12000);await p.click('#play');await p.waitForTimeout(1500);
const b64=await p.evaluate(async()=>{window.__mr.stop();await new Promise(r=>setTimeout(r,600));const bl=new Blob(window.__chunks);const buf=new Uint8Array(await bl.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));return btoa(s)});
fs.writeFileSync(outp,Buffer.from(b64,'base64'));console.log('edMsg',await p.textContent('#edMsg').catch(()=>''),'errors',errs);await b.close()})()
