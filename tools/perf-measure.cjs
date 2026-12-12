// Pulse 16 audio-thread measurement (Chrome/Edge WebAudio render capacity). Mutes audio; never run while Dary listens.
// Usage: node tools/perf-measure.cjs http://localhost:5198/ [msedge|chrome|chromium] [latency: playback|balanced|interactive|seconds|-] [live]
// 'live' plays the Remix band live (as before Dec 12) instead of rendered ahead
let PW;try{PW=require('playwright-core')}catch(e){PW=require('playwright')}const {chromium}=PW;
(async()=>{const url=process.argv[2]||'http://localhost:5198/';
const b=await chromium.launch({...(process.argv[3]==='chromium'?{}:{channel:process.argv[3]||'msedge',headless:false}),args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});
const c=await b.newContext({viewport:{width:1500,height:950}});const LAT=process.argv[4]&&process.argv[4]!=='-'?process.argv[4]:'';await c.addInitScript(([l,lv])=>{if(l)localStorage.setItem('p16lat',l);else localStorage.removeItem('p16lat');if(lv)localStorage.setItem('p16liveband','1');else localStorage.removeItem('p16liveband')},[LAT,process.argv[5]==='live']);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const cdp=await c.newCDPSession(p);await cdp.send('WebAudio.enable');let id=null;cdp.on('WebAudio.contextCreated',e=>{if(e.context.contextType==='realtime')id=e.context.contextId});
const meas=async(label,sec=6)=>{const v=[];for(let i=0;i<sec*4;i++){await p.waitForTimeout(250);try{v.push((await cdp.send('WebAudio.getRealtimeData',{contextId:id})).realtimeData)}catch(e){}}
 const cap=v.map(x=>x.renderCapacity*100).sort((a,b)=>a-b);const r=v[v.length-1]||{};const q=k=>cap.length?cap[Math.min(cap.length-1,Math.floor(cap.length*k))].toFixed(1):'-';
 const h=await p.evaluate(()=>performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):-1);
 console.log(`${label.padEnd(22)} capacity median ${q(.5)} p90 ${q(.9)} max ${q(.999)} | cbInterval mean ${(r.callbackIntervalMean*1000||0).toFixed(1)}ms var ${(r.callbackIntervalVariance*1e6||0).toFixed(2)} | heap ${h} MB`)};
await p.goto(url);await p.waitForTimeout(8000);
await meas('idle');await p.click('#play');await p.waitForTimeout(8000);await meas('playing app');
console.log('ctx',JSON.stringify(await p.evaluate(()=>({cores:navigator.hardwareConcurrency,mem:navigator.deviceMemory,lat:localStorage.p16lat||'playback'}))));
await p.click('#play');await p.waitForTimeout(2000);
// fake separated song: 80 s stereo test signal saved as take + 4 stems, then Remix with band following
await p.evaluate(async()=>{const sr=44100,n=sr*80;const wav=(f)=>{const dv=new DataView(new ArrayBuffer(44+n*4));const w=(o,s)=>[...s].forEach((ch,i)=>dv.setUint8(o+i,ch.charCodeAt(0)));w(0,'RIFF');dv.setUint32(4,36+n*4,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,sr,true);dv.setUint32(28,sr*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,n*4,true);
  for(let i=0;i<n;i++){const t=i/sr,beat=(t*2)%1,v=f(t,beat);dv.setInt16(44+i*4,v*20000,true);dv.setInt16(46+i*4,v*19000,true)}return new Blob([dv.buffer],{type:'audio/wav'})};
 const mix=wav((t,b)=>Math.sin(2*Math.PI*110*t)*.3+(b<.05?Math.random()-.5:0)*.6+Math.sin(2*Math.PI*440*t)*.1);
 const file=new File([mix],'PerfTestSong.wav',{type:'audio/wav'});const dt=new DataTransfer();dt.items.add(file);const inp=document.getElementById('recFile');inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));
 await new Promise(r=>setTimeout(r,4000));const li=[...document.querySelectorAll('#recList .take')].find(x=>/PerfTestSong/.test(x.textContent));const tid=+li.dataset.tid;
 const stems=[['vocals','Vocals',(t,b)=>Math.sin(2*Math.PI*330*t)*.3],['drums','Drums',(t,b)=>(b<.05?Math.random()-.5:0)],['bass','Bass',(t,b)=>Math.sin(2*Math.PI*55*t)*.4],['other','Other (guitars, keys…)',(t,b)=>Math.sin(2*Math.PI*220*t)*.2]].map(([k,nm,f])=>({k,name:nm,wav:wav(f)}));
 const db=await new Promise(ok=>{const r=indexedDB.open('pulse16-stems',1);r.onupgradeneeded=()=>r.result.createObjectStore('s',{keyPath:'id'});r.onsuccess=()=>ok(r.result)});await new Promise(ok=>{const t=db.transaction('s','readwrite');t.objectStore('s').put({id:tid,name:'PerfTestSong',stems});t.oncomplete=ok})});
await p.reload();await p.waitForTimeout(9000);
await p.evaluate(()=>{const li=[...document.querySelectorAll('#recList .take')].find(x=>/PerfTestSong/.test(x.textContent));li?.querySelector('[data-os]')?.click()});await p.waitForTimeout(6000);
await p.evaluate(()=>{const li=[...document.querySelectorAll('#recList .take')].find(x=>/PerfTestSong/.test(x.textContent));li?.querySelector('[data-rmx]')?.click()});await p.waitForTimeout(20000);
await meas('remix open, stopped');
await p.evaluate(()=>{const x=[...document.querySelectorAll('.rmx input[type=checkbox]')].find(x=>/play along/.test(x.closest('label')?.textContent||''));if(x&&!x.checked)x.click();document.querySelector('.rmx [data-split]')?.click()});await p.waitForTimeout(3000);
const tp=Date.now();await p.evaluate(()=>{[...document.querySelectorAll('.rmx button')].find(x=>/Play remix/.test(x.textContent))?.click()});
await p.waitForFunction(()=>/^Bar/.test(document.querySelector('.rmx [data-pos]')?.textContent||''),null,{timeout:400000});console.log('band ready and playing after',((Date.now()-tp)/1000).toFixed(1),'s',process.argv[5]==='live'?'(live band)':'(band rendered ahead)');await p.waitForTimeout(3000);
for(let i=0;i<3;i++)await meas('remix + band '+i);
await cdp.send('Performance.enable');const mt=async(l)=>{const c0=await cdp.send('Performance.getMetrics');await meas(l);const c1=await cdp.send('Performance.getMetrics');const g=(m,k)=>m.metrics.find(x=>x.name===k).value,dt=g(c1,'Timestamp')-g(c0,'Timestamp');console.log('   main thread busy '+((g(c1,'TaskDuration')-g(c0,'TaskDuration'))/dt*100).toFixed(0)+' %')};
await mt('remix + band (again)');
await p.evaluate(()=>{const M=window.__mixer;(M?.open||M?.show)?.call(M)});await p.waitForTimeout(1500);
await mt('remix + band, mixer');
// trace: which node types work hardest
const ev=[];cdp.on('Tracing.dataCollected',d=>ev.push(...d.value));const done=new Promise(r=>cdp.once('Tracing.tracingComplete',r));
await cdp.send('Tracing.start',{traceConfig:{includedCategories:['disabled-by-default-webaudio.audionode','webaudio']},transferMode:'ReportEvents'});await p.waitForTimeout(2000);await cdp.send('Tracing.end');await done;
const q=ev.filter(e=>e.name==='RealtimeAudioDestinationHandler::Render').length||1;const us={},n={};for(const e of ev){if(/Process$|ExecuteFFT/.test(e.name)&&e.name!=='AudioHandler::ProcessIfNecessary'){n[e.name]=(n[e.name]||0)+1;us[e.name]=(us[e.name]||0)+(e.dur||0)}}
const pin=ev.filter(e=>e.name==='AudioHandler::ProcessIfNecessary').length;
console.log('render calls',q,'nodes pulled per block',(pin/q).toFixed(0));console.log(Object.entries(us).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k.replace('Handler::Process','')+' '+(n[k]/q).toFixed(1)+'/block '+(v/1000).toFixed(0)+'ms').join('\n'));
await p.evaluate(()=>{[...document.querySelectorAll('.rmx button')].find(x=>/Stop/.test(x.textContent))?.click()});
console.log('page errors',JSON.stringify(errs));await b.close()})();
