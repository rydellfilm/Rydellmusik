// Decent Sampler / zip import in Sampler (src/dspreset.js + src/sampler.js). Usage: node tools/dspreset-check.cjs [url]
// (start the app first: npm run dev; needs python3). Builds a small test library the way Pianobook ships them:
// a zip holding a .dslibrary (itself a zip) with a .dspreset, two microphone groups, two strengths, release samples,
// silence before each sample's start point. Opens the zip in the app and checks the instrument it saves. Exit code 1 on failure.
const {chromium}=require('playwright'),{spawnSync}=require('child_process'),path=require('path'),os=require('os'),fs=require('fs');const url=process.argv[2]||'http://localhost:5173/';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ds-')),zip=path.join(dir,'Test Piano.zip'),bad=[],ok=(c,t)=>{console.log((c?'✓ ':'✗ ')+t);if(!c)bad.push(t)};
const py=`
import zipfile,io,math,struct,sys
SR=48000
def wav(f,amp,pre=.5,dur=1.2):
  n=int(SR*(pre+dur));b=bytearray()
  for i in range(n):
    t=i/SR-pre;v=0 if t<0 else amp*math.exp(-t*2)*(math.sin(2*math.pi*f*t)+.3*math.sin(4*math.pi*f*t))
    b+=struct.pack('<h',int(max(-1,min(1,v))*32767))
  h=b'RIFF'+struct.pack('<I',36+len(b))+b'WAVEfmt '+struct.pack('<IHHIIHH',16,1,1,SR,SR*2,2,16)+b'data'+struct.pack('<I',len(b))
  return h+bytes(b)
hz=lambda m:440*2**((m-69)/12)
inner=io.BytesIO();z=zipfile.ZipFile(inner,'w',zipfile.ZIP_DEFLATED)
xml=['<?xml version="1.0"?><DecentSampler><groups volume="-2dB">']
for mic,shift in (('Close',0),('Room',5)):
  xml.append(f'<group name="{mic}" volume="0.5" ampVelTrack="1">')
  for m in (48,60,72):
    for lay,(lv,hv,a) in enumerate(((1,80,.2),(81,127,.6))):
      p=f'Samples/{mic}_{m}_{lay}.wav';z.writestr(p,wav(hz(m+shift),a));p='../'+p
      xml.append(f'<sample path="{p}" rootNote="{m}" loNote="{m-6}" hiNote="{m+5}" loVel="{lv}" hiVel="{hv}" start="24000"/>')
  xml.append('</group>')
xml.append('<group name="rel" trigger="release">')
for m in (48,60,72):
  p=f'Samples/rel_{m}.wav';z.writestr(p,wav(2000,.05,0,.2));p='../'+p;xml.append(f'<sample path="{p}" rootNote="{m}" loNote="{m-6}" hiNote="{m+5}"/>')
xml.append('</group><group name="off" enabled="false"><sample path="Samples/missing.wav" rootNote="90"/></group></groups></DecentSampler>')
z.writestr('Presets/Test Piano.dspreset','\\n'.join(xml));z.close()
o=zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_STORED);o.writestr('Test Piano/Test Piano.dslibrary',inner.getvalue());o.writestr('__MACOSX/._x','junk');o.close()`;
if(spawnSync('python3',['-c',py,zip]).status!==0){console.log('- Decent Sampler import skipped: no python3');process.exit(0)}
(async()=>{const b=await chromium.launch({args:['--mute-audio']}),pg=await b.newPage({viewport:{width:1500,height:1000}}),errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto(url);await pg.waitForSelector('#swImpZipIn',{state:'attached'});await pg.waitForTimeout(1200);
 await pg.evaluate(()=>{document.getElementById('swName').value='My instrument'});
 await pg.setInputFiles('#swImpZipIn',zip);
 await pg.waitForFunction(()=>/^Opened|could not|No /.test(document.getElementById('swMsg').textContent),null,{timeout:20000}).catch(()=>{});
 const m=await pg.evaluate(()=>document.getElementById('swMsg').textContent);ok(/^Opened "Test Piano": 3 notes × 2 strengths/.test(m),'the zip opens as one instrument: '+m);
 const r=await pg.evaluate(()=>new Promise(res=>{const q=indexedDB.open('pulse16-mine',1);q.onsuccess=()=>{const g=q.result.transaction('inst').objectStore('inst').get('Test Piano');g.onsuccess=()=>{const v=g.result;if(!v)return res(null);
  const x=v.ch[0],sr=v.sr,out=v.zones.map(z=>{let e=0;const n=Math.round(sr*.02);for(let i=0;i<n;i++)e+=x[z.off+i]**2;let zc=0;const N=Math.round(sr*.5);for(let i=z.off+1;i<z.off+N;i++)if(x[i-1]<0&&x[i]>=0)zc++;
   return {nt:z.nt,vi:z.vi,vn:z.vn,root:z.root,start:Math.sqrt(e/n),hz:zc/.5}});res(out)}}}));
 ok(!!r&&r.length===6,'six zones saved (3 notes × 2 strengths, no room microphone, no release, no disabled group): '+(r&&r.length));
 if(r){ok(r.every(z=>z.start>.02),'each zone starts at the preset start point, not in the silence before it');
  ok(r.every(z=>Math.abs(12*Math.log2(z.hz/(440*2**((z.nt-69)/12))))<.5),'the close microphone takes are used (room takes are 5 semitones off): '+r.map(z=>z.nt+':'+Math.round(z.hz)).join(' '));
  const L={};r.forEach(z=>{(L[z.nt]=L[z.nt]||[])[z.vi]=z.start});ok(Object.values(L).every(a=>a[1]>a[0]*2),'the hard strength is louder than the soft one')}
 ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();fs.rmSync(dir,{recursive:true,force:true});process.exit(bad.length?1:0)})();
