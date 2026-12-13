// Regression test for the Record audio meter (promised Dec 11 after the meter moved and takes started on silence).
// Runs the app headless and muted, feeds the direct (PC helper) input with recorded-like levels through a mocked helper,
// and checks: 1) sound-card hiss at -60 dB with short driver-noise bursts to -43 dB keeps the meter at 'silent' and
//             2) never starts a take with "Start when sound begins"; 3) real music (~-16 dB) moves the meter and starts the take.
// Usage: node tools/meter-check.cjs [url]   (start the app first: npm run dev). Exit code 1 on failure.
let PW;try{PW=require('playwright')}catch(e){try{PW=require('playwright-core')}catch(e2){console.log('meter-check skipped: Playwright is not installed here');process.exit(0)}}const {chromium}=PW;
const url=process.argv[2]||'http://localhost:5173/';
const db=x=>10**(x/20);
(async()=>{const b=await chromium.launch({args:['--mute-audio','--autoplay-policy=no-user-gesture-required']});const p=await b.newPage();
 let mode='hiss',n=0,fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
 await p.route('**/stems-api/rec/devices',r=>r.fulfill({json:{ok:true,devices:[{id:7,name:'Stereo Mix (Realtek(R) Audio)',loop:true}]}}));
 await p.route('**/stems-api/rec/start**',r=>r.fulfill({json:{ok:true}}));
 await p.route('**/stems-api/rec/stop',r=>r.fulfill({status:200,headers:{'content-type':'text/plain'},body:''}));
 await p.route('**/stems-api/rec/level',r=>{n++;let rms;
  if(mode==='hiss')rms=n%9===0?db(-43):db(-60);           /* a short burst every ~0.7 s: one read long */
  else if(mode==='empty')rms=n%2?null:db(-60);              /* the helper had no new blocks: must be skipped, not read as silence or sound */
  else rms=db(-16)*(0.8+0.4*Math.random());                 /* music through Stereo Mix */
  r.fulfill({json:{peak:rms==null?0:rms*3,rms,on:true,preview:false}})});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(url);await p.waitForTimeout(3000);
 await p.evaluate(()=>{window.__tab?.('rec');localStorage.removeItem('pulse16recsrc')});
 await p.evaluate(()=>document.getElementById('recRef')?.click());await p.waitForTimeout(2500);
 const src=await p.evaluate(()=>{const s=document.getElementById('recSrc');const o=[...s.options].find(o=>o.value.startsWith('pc:'));if(o){s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}))}return s.value});
 ok(src.startsWith('pc:'),'direct Stereo Mix input listed and chosen ('+src+')');
 const sample=async(ms)=>{const v=[];for(let i=0;i<ms/100;i++){await p.waitForTimeout(100);v.push(await p.evaluate(()=>({w:parseFloat(document.getElementById('recMeter').style.width)||0,t:document.getElementById('recLvl').textContent})))}return v};
 mode='hiss';let v=await sample(2500);ok(v.every(x=>x.w===0),`hiss with short bursts: meter stays at 0 (max width ${Math.max(...v.map(x=>x.w))}%)`);
 mode='empty';v=await sample(1500);ok(v.every(x=>x.w===0),'empty helper reads are skipped (meter stays at 0)');
 // sound-activated take must not start on hiss
 mode='hiss';await p.evaluate(()=>{const a=document.getElementById('recAuto');if(!a.checked){a.checked=true;a.dispatchEvent(new Event('change',{bubbles:true}))}const s=document.getElementById('recSync');if(s?.checked){s.checked=false}document.getElementById('recGo').click()});
 await p.waitForTimeout(3000);const msg=await p.evaluate(()=>document.getElementById('recMsg').textContent);ok(/Waiting for sound/.test(msg)&&!/Sound detected/.test(msg),'Start when sound begins does not trigger on hiss: "'+msg.slice(0,60)+'"');
 mode='music';await p.waitForTimeout(1500);const msg2=await p.evaluate(()=>document.getElementById('recMsg').textContent);ok(/Sound detected/.test(msg2),'music starts the take: "'+msg2.slice(0,40)+'"');
 v=await sample(800);ok(v.some(x=>x.w>50&&/dB/.test(x.t)),`music moves the meter (max width ${Math.max(...v.map(x=>x.w)).toFixed(0)}%, ${v[v.length-1].t})`);
 await p.evaluate(()=>document.getElementById('recGo').click());await p.waitForTimeout(500);
 ok(!errs.length,'no page errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(fails?`meter-check: ${fails} failed`:'meter-check ok');process.exit(fails?1:0)})();
