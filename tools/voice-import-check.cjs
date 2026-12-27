// Voice tab: import of a finished voice (.p16voice, tools/voice/voicefile.py). Usage: node tools/voice-import-check.cjs [url]
// Starts its own voice helper with a temporary folder, so real voices are never touched. Exit code 1 on failure.
const {chromium}=require('playwright'),{spawn,spawnSync}=require('child_process'),path=require('path'),os=require('os'),fs=require('fs'),url=process.argv[2]||'http://localhost:5173/';
const py=['python3','python','py'].find(c=>spawnSync(c,['-c','import numpy']).status===0);if(!py){console.log('- voice import skipped: no python with numpy');process.exit(0)}
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'voiceimp-')),port=5800+Math.floor(Math.random()*500),bad=[],ok=(c,t)=>{console.log((c?'✓ ':'✗ ')+t);if(!c)bad.push(t)};let srv=null;
const made=spawnSync(py,['-c',`import sys,zipfile,json
sys.path.insert(0,sys.argv[1]);d=sys.argv[2];import voicefile as f
open(d+'/m.pth','wb').write(b'P'*5000);open(d+'/m.index','wb').write(b'I'*3000)
i=dict(name='Anna Åberg',owner='Anna <b>Åberg</b>',source='permission',consent=True,consent_text='Anna has said yes to this.',consent_at='2026-12-27 13:20',epochs=200)
f.write_voice(d+'/good.p16voice',i,d+'/m.pth',d+'/m.index')
open(d+'/m2.pth','wb').write(b'Q'*6000);f.write_voice(d+'/again.p16voice',dict(i,epochs=300),d+'/m2.pth')
b=bytearray(open(d+'/good.p16voice','rb').read());k=b.find(b'PPPP');b[k+100]=65;open(d+'/broken.p16voice','wb').write(b)
def raw(n,**c):
  with zipfile.ZipFile(d+'/good.p16voice') as a,zipfile.ZipFile(d+'/'+n,'w',zipfile.ZIP_DEFLATED) as z:
    v=json.loads(a.read('voice.json'));v.update(c);z.writestr('voice.json',json.dumps(v));z.writestr('model.pth',a.read('model.pth'));z.writestr('model.index',a.read('model.index'))
raw('noconsent.p16voice',consent=False);raw('evil.p16voice',name='../../x');raw('zipped.p16voice',name='Deflated')
open(d+'/junk.p16voice','wb').write(b'hello')
try: f.write_voice(d+'/x.p16voice',dict(i,consent=False),d+'/m.pth');print('wrote')
except ValueError: print('refused')`,path.join(__dirname,'voice'),dir],{env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}});
ok(String(made.stdout).trim()==='refused','a file is never written without consent '+made.stderr);
const F=n=>path.join(dir,n),base=`http://127.0.0.1:${port}/`,post=async(n,q='')=>{const r=await fetch(base+'import'+q,{method:'POST',body:fs.readFileSync(F(n))});return{s:r.status,...await r.json()}},stored=()=>{const d=path.join(dir,'data/models/Anna Åberg');return Object.fromEntries(fs.readdirSync(d).map(f=>[f,fs.readFileSync(path.join(d,f))]))};
(async()=>{srv=spawn(py,[path.join(__dirname,'voice/voice_server.py')],{env:{...process.env,VOICE_FAKE:'1',VOICE_PORT:String(port),VOICE_DIR:path.join(dir,'data'),PYTHONDONTWRITEBYTECODE:'1'},stdio:'ignore'});
 for(let i=0;i<50;i++){try{await fetch(base+'health');break}catch(e){await new Promise(r=>setTimeout(r,100))}}
 for(const [n,re] of [['broken',/damaged/],['junk',/damaged|not a/],['noconsent',/whose voice/],['evil',/usable name/]]){const r=await post(n+'.p16voice');ok(r.s===400&&re.test(r.error),n+': '+r.error)}
 ok((await (await fetch(base+'models')).json()).length===0,'nothing of the refused files was kept');
 const b=await chromium.launch(),cx=await b.newContext({viewport:{width:1500,height:1000}}),p=await cx.newPage(),errs=[],said=[];let answer=true,upOk=true;p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{said.push(d.message());answer?d.accept():d.dismiss()});
 await cx.route('**/voice-api/**',async r=>{const q=r.request();try{if(!upOk)throw 0;const x=await fetch(base+q.url().split('/voice-api/')[1],{method:q.method(),headers:{'content-type':q.headers()['content-type']||''},body:q.postDataBuffer()||undefined});
  await r.fulfill({status:x.status,contentType:x.headers.get('content-type'),body:Buffer.from(await x.arrayBuffer())})}catch(e){await r.fulfill({status:502,body:''})}});
 await p.goto(url);await p.waitForFunction(()=>window.__addTab&&document.querySelector('[data-tab=voice]'));await p.waitForTimeout(1200);await p.evaluate(()=>{if(document.getElementById('voiceUi').classList.contains('tabhide'))document.querySelector('[data-tab=voice]').click()});await p.waitForTimeout(600);
 const info=()=>p.textContent('#voInfo'),pick=async n=>{const c=p.waitForEvent('filechooser');await p.click('#voImp');await (await c).setFiles(F(n));await p.waitForTimeout(900)};
 answer=false;await pick('good.p16voice');ok(/Anna <b>Åberg/.test(said[0])&&/said yes/.test(said[0]),'it asks, showing whose voice it is');ok(await p.$eval('#voModel',e=>e.value)==='','Cancel imports nothing');
 answer=true;await pick('good.p16voice');ok(await p.$eval('#voModel',e=>e.value)==='Anna Åberg'&&/With permission from Anna <b>Åberg<\/b>.*trained \(200 rounds\)$/.test(await info()),'imported and chosen: '+await info());
 let d=stored();ok(d['Anna Åberg.pth'].equals(fs.readFileSync(F('m.pth')))&&d['Anna Åberg.index'].length===3000&&/said yes/.test(d['meta.json']),'model, index and consent note are kept as they were');
 answer=false;said.length=0;await pick('again.p16voice');ok(stored()['Anna Åberg.pth'].length===5000,'a voice with the same name is not replaced without a yes');
 answer=true;said.length=0;await pick('again.p16voice');d=stored();ok(said.length===2&&/Replace/.test(said[1])&&d['Anna Åberg.pth'].length===6000&&!d['Anna Åberg.index']&&/300 rounds.*no index/.test(await info()),'replaced after a yes, the old index is gone: '+await info());
 await pick('zipped.p16voice');ok(await p.$eval('#voModel',e=>e.value)==='Deflated','a compressed file works too');
 await pick('broken.p16voice');ok(/damaged/.test(await info()),'damaged file: '+await info());await pick('junk.p16voice');ok(/not a voice file/.test(await info()),'other file: '+await info());
 await p.setInputFiles('#voInFile',{name:'s.wav',mimeType:'audio/wav',buffer:(()=>{const n=8000,w=Buffer.alloc(44+n*2);w.write('RIFF',0);w.writeUInt32LE(36+n*2,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(8000,24);w.writeUInt32LE(16000,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(n*2,40);return w})()});
 await p.selectOption('#voModel','Anna Åberg');await p.waitForTimeout(300);await p.click('#voConv');await p.waitForSelector('#voOut audio',{timeout:15000}).catch(()=>{});ok(await p.$('#voOut audio')!==null,'the imported voice sings in step 3');
 upOk=false;await p.reload();await p.waitForTimeout(2000);await p.click('#voImp');await p.waitForTimeout(400);ok(/not running/.test(await info()),'without the voice program it says so next to the button');
 ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();srv.kill();fs.rmSync(dir,{recursive:true,force:true});process.exit(bad.length?1:0)})().catch(e=>{console.error(e);srv?.kill();process.exit(1)});
