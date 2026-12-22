// Guitar tuner in the app (src/tuner.js): a recorded string is fed in as the microphone. Usage: node tools/tuner-check.cjs [url]
// (start the app first: npm run dev; needs ffmpeg). Exit code 1 on failure. The pitch reading itself: tools/tuner-check.mjs
const {chromium}=require('playwright'),{spawnSync}=require('child_process'),path=require('path'),os=require('os'),fs=require('fs');const url=process.argv[2]||'http://localhost:5173/';
if(spawnSync('ffmpeg',['-version']).status!==0){console.log('- tuner in the app skipped: no ffmpeg');process.exit(0)}
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tuner-')),wav=path.join(dir,'a.wav'),bad=[],ok=(c,t)=>{console.log((c?'✓ ':'✗ ')+t);if(!c)bad.push(t)};
/* the open A string, tuned 20 cents low, plucked every 2 seconds */
spawnSync('ffmpeg',['-v','error','-i',path.join(__dirname,'../public/samples/gtrclean/m45_f_rr1.ogg'),'-af','aresample=48000,asetrate=48000*0.98851,aresample=48000,atrim=0:2,apad=whole_dur=2','-ac','1','-t','2',wav]);
(async()=>{const args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+wav],b=await chromium.launch({args});
 const pg=await b.newPage({viewport:{width:1500,height:1000}}),errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{window.__tr=[];const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async c=>{const s=await g(c);window.__tr.push(...s.getTracks());return s}});
 await pg.goto(url);await pg.waitForSelector('#tunerBtn',{state:'attached'});await pg.waitForTimeout(1500);
 ok(await pg.evaluate(()=>window.__tr.length)===0,'the microphone is not touched before the tuner is opened');
 await pg.$eval('#tunerBtn',e=>e.click());await pg.waitForFunction(()=>!document.getElementById('tunBox').classList.contains('idle'),null,{timeout:8000}).catch(()=>{});await pg.waitForTimeout(900);
 const read=()=>pg.evaluate(()=>({n:document.getElementById('tunNote').textContent,t:document.getElementById('tunTxt').textContent,near:document.querySelector('#tunStr .near')?.dataset.i,msg:document.getElementById('tunMsg').textContent}));
 let r=await read();const lowC=+(r.t.match(/^(\d+) cents low: tighten/)?.[1]||0);ok(r.n==='A2'&&lowC>=20&&lowC<=32&&r.near==='1','a low A string is recognised (made 20 low, the recording itself is 3 to 10 low): '+JSON.stringify(r));if(process.env.SHOT)await pg.screenshot({path:process.env.SHOT});
 await pg.click('#tunStr [data-i="0"]');await pg.waitForTimeout(1500);r=await read();ok(r.n==='E2'&&/high: loosen \(now A2\)/.test(r.t),'locked to the low E string: '+r.t);
 await pg.selectOption('#tunSel','any');await pg.waitForTimeout(1500);r=await read();ok(r.n==='A2'&&await pg.evaluate(()=>document.getElementById('tunStr').hidden),'Any note: '+r.n);
 await pg.keyboard.press('Escape');await pg.waitForTimeout(200);ok(await pg.evaluate(()=>document.getElementById('tunWin').hidden&&window.__tr.length>0&&window.__tr.every(t=>t.readyState==='ended')),'Esc closes it and lets go of the microphone');
 await pg.$eval('#tunerBtn',e=>e.click());await pg.waitForTimeout(300);ok(await pg.evaluate(()=>document.getElementById('tunSel').value)==='any','the tuning is remembered');await pg.$eval('#tunerBtn',e=>e.click());
 await pg.evaluate(()=>{navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('x','NotAllowedError'))});await pg.$eval('#tunerBtn',e=>e.click());await pg.waitForTimeout(300);ok(/blocks the microphone/.test((await read()).msg)&&await pg.isVisible('#tunTry'),'a blocked microphone says what to do');
 ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();fs.rmSync(dir,{recursive:true,force:true});process.exit(bad.length?1:0)})();
