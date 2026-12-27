// Voice tab: the training panel tells the truth (src/voice.js + tools/voice/voice_server.py in test mode).
// Usage: node tools/voice-train-check.cjs [url]. Starts its own voice helper with a temporary folder behind the page's /voice-api,
// so a real helper or training on this computer is never touched. Exit code 1 on failure.
const {chromium}=require('playwright'),{spawn,spawnSync}=require('child_process'),path=require('path'),os=require('os'),fs=require('fs'),url=process.argv[2]||'http://localhost:5173/';
const py=['python3','python','py'].find(c=>spawnSync(c,['-c','import numpy']).status===0);if(!py){console.log('- voice training panel skipped: no python with numpy');process.exit(0)}
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'voice-')),port=5290+Math.floor(Math.random()*500),bad=[],ok=(c,t)=>{console.log((c?'✓ ':'✗ ')+t);if(!c)bad.push(t)},wait=ms=>new Promise(r=>setTimeout(r,ms));
let srv=null;const up=async step=>{srv=spawn(py,[path.join(__dirname,'voice/voice_server.py')],{env:{...process.env,VOICE_FAKE:'1',VOICE_FAKE_STEP:String(step),VOICE_PORT:String(port),VOICE_DIR:dir},stdio:'ignore'});
 for(let i=0;i<50;i++){try{await fetch(`http://127.0.0.1:${port}/health`);return}catch(e){await wait(100)}}throw new Error('no helper')},down=async()=>{if(srv){const s=srv;srv=null;await new Promise(r=>{s.once('exit',r);s.kill()})}};
(async()=>{const b=await chromium.launch(),cx=await b.newContext({viewport:{width:1500,height:1000},deviceScaleFactor:process.env.SHOT?2:1}),errs=[];
 await cx.route('**/voice-api/**',async r=>{const q=r.request();try{const x=await fetch(`http://127.0.0.1:${port}/`+q.url().split('/voice-api/')[1],{method:q.method(),headers:{'content-type':q.headers()['content-type']||''},body:q.postDataBuffer()||undefined});
  await r.fulfill({status:x.status,contentType:x.headers.get('content-type'),body:Buffer.from(await x.arrayBuffer())})}catch(e){await r.fulfill({status:502,body:''})}});
 const open=async()=>{const p=await cx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());await p.goto(url);await p.waitForFunction(()=>window.__addTab&&document.querySelector('[data-tab=voice]'));await p.waitForTimeout(1500);await p.evaluate(()=>{if(document.getElementById('voiceUi').classList.contains('tabhide'))document.querySelector('[data-tab=voice]').click()}); /* the app remembers the tab */await p.waitForTimeout(700);return p};
 const read=p=>p.evaluate(()=>({st:document.getElementById('voTr').dataset.st,head:document.getElementById('voTrHead').textContent,msg:document.getElementById('voTrMsg').textContent,time:document.getElementById('voTrTime').textContent,pct:parseFloat(document.getElementById('voTrPct').textContent)||0,bar:parseFloat(document.getElementById('voTrBar').style.width)||0,stop:!document.getElementById('voStop').hidden,busy:document.getElementById('voTrain').disabled}));
 const until=(p,re,ms=30000)=>p.waitForFunction(s=>new RegExp(s).test(document.getElementById('voTrHead').textContent),re,{timeout:ms}).catch(()=>{}),shot=async(p,n)=>{if(process.env.SHOT){const h=await p.$('#voTr');await h.scrollIntoViewIfNeeded();await p.screenshot({path:`${process.env.SHOT}-${n}.png`})}};
 let p=await open(),r=await read(p);ok(r.st==='off'&&/Installera rostomvandling/.test(r.msg),'without the voice program: '+r.head);
 await p.click('#voNew');await p.fill('#voName','Test');await p.fill('#voOwner','Test');await p.check('#voOk');await p.click('#voSave');await p.waitForTimeout(400);
 await p.click('#voTrain');await p.waitForTimeout(500);r=await read(p);ok(r.head==='Training has not started'&&/Installera/.test(r.msg),'pressing Train without it says so by the button');await shot(p,'off');
 const near=await p.evaluate(()=>document.getElementById('voTr').getBoundingClientRect().top-document.getElementById('voTrain').getBoundingClientRect().bottom);ok(near>=0&&near<40,'the panel sits right under the button: '+Math.round(near)+' px');
 await up(1.8);await p.click('#voTrain');await p.waitForTimeout(700);r=await read(p);ok(/Add examples/.test(r.msg),'no examples: '+r.msg);
 const sr=8000,n=sr*3,w=Buffer.alloc(44+n*2);w.write('RIFF',0);w.writeUInt32LE(36+n*2,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(sr,24);w.writeUInt32LE(sr*2,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)w.writeInt16LE(Math.round(9000*Math.sin(i*.2)),44+i*2);
 await p.setInputFiles('#voExFiles',{name:'a.wav',mimeType:'audio/wav',buffer:w});await p.waitForSelector('#voExList .take');
 await p.click('#voTrain');await until(p,'is running');r=await read(p);ok(r.st==='run'&&r.stop&&r.busy&&/Step \d of 4/.test(r.msg),'started: '+r.head+' | '+r.msg);
 await p.waitForFunction(()=>/round \d+ of 200, part 20 of 40/.test(document.getElementById('voTrMsg').textContent),null,{timeout:20000}).catch(()=>{});const a=await read(p);await p.waitForTimeout(4500);r=await read(p);ok(/round/.test(a.msg)&&r.pct>a.pct&&Math.abs(r.bar-r.pct)<1,`the bar moves: ${a.pct} % to ${r.pct} %`);ok(/last sign of life/.test(r.time),r.time);await shot(p,'run');
 await p.close();p=await open();await until(p,'is running');r=await read(p);ok(r.st==='run'&&r.stop,'after a reload it is still followed: '+r.msg);ok(/training now/.test(await p.textContent('#voInfo')),'step 1 says training now');
 await down();await until(p,'No contact',20000);r=await read(p);ok(r.st==='quiet','helper gone: '+r.head);
 await up(.4);await until(p,'interrupted');r=await read(p);ok(r.st==='bad'&&!r.busy&&/press Train/i.test(r.msg),'after a restart: '+r.head);
 await p.click('#voTrain');await until(p,'is trained');r=await read(p);ok(r.st==='done'&&r.pct===100&&!r.stop&&!r.busy,'done: '+r.head);
 await down();await up(1.8);await p.click('#voTrain');await until(p,'is running');await p.waitForTimeout(300);await p.click('#voStop');await until(p,'was stopped');r=await read(p);ok(/was stopped/.test(r.head)&&!r.busy,'stopped: '+r.head+' '+r.msg);
 ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();await down();
 /* the lines Applio really prints: the bar names the round being worked on, not a finished one */
 const t=spawnSync(py,['-c',`import sys,json,time;sys.path.insert(0,sys.argv[1]);import voice_server as v
j=v.new_job('train','X');j.update(epochs=100,state='running',step=3)
v.train_line(j,'epoch=1 | step=0 |   0%|          | batch=0/40 [00:00<?, ?it/s]');a=j['progress']
j['first']=(time.time()-600,0);v.train_line(j,'epoch=5 | step=160 |  50%|#####     | batch=20/40 [01:00<01:00, 3.00s/it]');i=v.training_info(j)
print(json.dumps([a,j['pos'],i['left']]))`,path.join(__dirname,'voice')],{env:{...process.env,VOICE_DIR:dir,PYTHONDONTWRITEBYTECODE:'1'}}),[p0,pos,left]=JSON.parse(String(t.stdout)||'[0,0,0]');
 ok(Math.abs(p0-.08)<1e-6&&pos===4.5&&Math.abs(left-600/4.5*95.5)<20,`Applio's own lines: round 1 begins at 8 %, 4.5 of 100 rounds in 10 min leaves ${(left/3600).toFixed(1)} h`);
 fs.rmSync(dir,{recursive:true,force:true});process.exit(bad.length?1:0)})().catch(async e=>{console.error(e);await down();process.exit(1)});
