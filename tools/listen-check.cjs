// The WAV guide's Listen buttons give sound (Dary, Dec 25: "inget ljud från listen"): every split track is heard from where it plays, also when it starts late and the song ends in silence.
// node tools/listen-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
const SR=22050,LEN=40,wav=(from,to,f)=>{const n=SR*LEN,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
 for(let i=from*SR;i<to*SR;i++)b.writeInt16LE(Math.round(9000*Math.sin(2*Math.PI*f*i/SR)),44+i*2);return b};
const T={vocals:wav(25,33,440),lead:wav(25,33,440),backing:wav(28,32,550),drums:wav(4,4.2,900),bass:wav(2,35,110),other:wav(0,35,330)};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const p=await b.newPage({viewport:{width:1500,height:950}});p.setDefaultTimeout(15000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
 await p.route('**/stems-api/**',r=>{const u=r.request().url();if(/health/.test(u))return r.fulfill({json:{ok:true,hq:true,voices:true}});if(/separate/.test(u))return r.fulfill({json:{job:'t1'}});const m=/job\/t1\/(\w+)\.wav/.exec(u);if(m)return r.fulfill({body:T[m[1]],contentType:'audio/wav'});if(/job\/t1/.test(u))return r.fulfill({json:{state:'done',progress:1,stems:Object.keys(T)}});return r.fulfill({status:404,json:{}})});
 await p.goto(url);await p.waitForTimeout(3000);await p.evaluate(()=>window.__wavGuide());await p.waitForTimeout(500);await p.click('#wzWin [data-w="mode"][data-v="own"]');
 await p.setInputFiles('#wzWin input[type=file]',{name:'test.wav',mimeType:'audio/wav',buffer:T.other});await p.waitForTimeout(1200);
 for(let k=0;k<2;k++){await p.click('#wzWin [data-w="next"]');await p.waitForTimeout(400)}await p.waitForSelector('#wzWin [data-w="hearStem"]');
 await p.evaluate(()=>{const c=window.__p16.ctx(),a=window.__an=c.createAnalyser();a.fftSize=8192;window.__p16.master().connect(a)});
 const level=()=>p.evaluate(async()=>{const d=new Float32Array(8192);let m=0;for(let k=0;k<12;k++){await new Promise(r=>setTimeout(r,100));window.__an.getFloatTimeDomainData(d);for(const v of d)m=Math.max(m,Math.abs(v))}return m});
 ok('two voices instead of one',await p.locator('#wzWin [data-k="vocals"]').count()===0);ok('says which track is almost silent',await p.locator('#wzWin .wz-it small').count()===1&&/Drums/.test(await p.locator('#wzWin .wz-it:has(small)').textContent()));ok('offers more tracks',await p.locator('#wzWin [data-w="more"]').count()===1);
 for(const k of Object.keys(T).filter(x=>x!=='vocals'&&x!=='drums')){await p.click(`#wzWin [data-w="hearStem"][data-k="${k}"]`);await p.waitForTimeout(400);const v=await level();ok('Listen: '+k+' is heard',v>.02,v.toFixed(4))}
 const lab=k=>p.locator(`#wzWin [data-k="${k}"][data-w="hearStem"]`).textContent(),q='#wzWin [data-w="hearStem"][data-k="other"]';
 ok('the button says Stop',/Stop/.test(await lab('other')));ok('the others say Listen',/Listen/.test(await lab('bass')));
 await p.click(q);await p.waitForTimeout(700);let v=await level();ok('next click stops',v<.005,v.toFixed(4));ok('says Listen again',/Listen/.test(await lab('other')));
 await p.keyboard.press('Space');await p.waitForTimeout(400);v=await level();ok('Space on the button starts it',v>.02&&/Stop/.test(await lab('other')),v.toFixed(4));ok('Space does not start the song',!await p.evaluate(()=>window.__p16.playing()));
 await p.keyboard.press('Space');await p.waitForTimeout(700);v=await level();ok('Space stops it',v<.005,v.toFixed(4));
 await b.close();console.log(`listen-check: ${good} ok, ${bad} failed`);process.exit(bad?1:0)})().catch(e=>{console.error('FAIL',e.message.slice(0,400));process.exit(1)});
