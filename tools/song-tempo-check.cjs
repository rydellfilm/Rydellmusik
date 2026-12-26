// Your own vocals follow the song's tempo and keep their pitch (Dary, Dec 26). node tools/song-tempo-check.cjs [url]
// The "vocals" are a 330 Hz tone with a click-like gap every half second of the file, so both pitch and place in the song can be read from the sound.
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else{good++;if(process.env.V)console.log('ok',n,x)}};
const wav=(sec=90,sr=44100)=>{const n=sec*sr,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++){const t=i/sr,g=t%1<.75?1:0;b.writeInt16LE(Math.round(9000*g*Math.sin(2*Math.PI*330*t)),44+i*2)}return b};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const p=await b.newPage({viewport:{width:1700,height:1000}});p.setDefaultTimeout(20000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});p.on('dialog',d=>d.accept());
 await p.addInitScript(()=>{const c=BaseAudioContext.prototype.createDelay;window.__dl=[];BaseAudioContext.prototype.createDelay=function(...a){const d=c.apply(this,a);window.__dl.push(d);return d}});
 await p.goto(url);await p.waitForTimeout(4000);await p.click('[data-tab="song"]');
 const lib=await p.evaluate(()=>[...document.querySelectorAll('#songLib option')].find(o=>/Ode to Joy/.test(o.textContent)).value);await p.selectOption('#songLib',lib);await p.waitForTimeout(500);
 await p.setInputFiles('#songVoxFile',{name:'sing.wav',mimeType:'audio/wav',buffer:wav()});await p.waitForFunction(()=>window.__songVox.has());
 /* a recorder on the vocals' way out, with the audio clock */
 await p.evaluate(async()=>{const v=window.__dl.find(d=>Math.abs(d.delayTime.value-.0357)<1e-4),ac=v.context;await ac.audioWorklet.addModule(URL.createObjectURL(new Blob([`registerProcessor('tcrec',class extends AudioWorkletProcessor{process(i){const x=i[0][0];this.port.postMessage([currentTime,x?x.slice():new Float32Array(128)]);return true}})`],{type:'text/javascript'})));const n=new AudioWorkletNode(ac,'tcrec');v.connect(n);const z=ac.createGain();z.gain.value=0;n.connect(z);z.connect(ac.destination);window.__r=[];n.port.onmessage=e=>window.__r.push(e.data)});
 /* listens s seconds: frequency (zero crossings), longest silence, and the place in the vocal file that sounds against the place the song is at (ms) */
 const hear=(s,bpm)=>p.evaluate(async([s,bpm])=>{window.__r=[];const G0=window.__songGrid();await new Promise(r=>setTimeout(r,s*1000));const G=window.__songGrid(),R=window.__r,sr=window.__p16.ctx().sampleRate,t0=R[0][0],x=new Float32Array(R.length*128);R.forEach((q,i)=>x.set(q[1],i*128));
  let hole=0,run=0,mx=0;for(const v of x){mx=Math.max(mx,Math.abs(v));if(Math.abs(v)<.004){run++;hole=Math.max(hole,run)}else run=0}
  const on=[],off=[];let q=0,snd=false;for(let i=0;i<x.length;i++){if(Math.abs(x[i])>mx*.5){if(!snd){on.push(i);snd=true}q=i}else if(snd&&i-q>sr*.03){off.push(q);snd=false}}
  let c=[];for(const a of on){const e=off.find(o=>o>a);if(!e||e-a<sr*.3)continue;let z=0,f=0,l=0;for(let i=a+Math.floor(sr*.05);i<e-Math.floor(sr*.05);i++)if(x[i]<=0&&x[i+1]>0){const y=i-x[i]/(x[i+1]-x[i]);if(!z++)f=y;l=y}c.push((z-1)*sr/(l-f))}
  const rate=60/bpm/4/G.sd,pos=k=>((t0+k/sr-.0357)-G.t)*rate; /* song time that this sample belongs to (the pickup is 0 here) */
  const err=on.slice(1).map(k=>{const y=pos(k);return Math.round((y-Math.round(y))*1000/rate)});return {f:c.map(v=>+v.toFixed(2)),hole:Math.round(hole/sr*1000),rate:+rate.toFixed(4),err,mx:+mx.toFixed(3)}},[s,bpm]);
 const bpm=await p.evaluate(()=>window.__songBpm()),pick=await p.evaluate(()=>window.__songFile.get().song.pickup||0);
 await p.click('#songPlay');await p.waitForTimeout(1500);ok('at 100 % the file plays untouched',!await p.evaluate(()=>window.__songVox.stretched()));let h=await hear(2.5,bpm);const base=h.err[0]||0;
 const good1=(n,h,r)=>{ok(n+': pitch kept',h.f.length&&h.f.every(f=>Math.abs(f-330)<1),JSON.stringify(h.f));ok(n+': tempo',Math.abs(h.rate-r)<.006,h.rate);ok(n+': in time with the song',h.err.length&&h.err.every(e=>Math.abs(e-base)<=15),JSON.stringify(h.err)+' base '+base)};good1('100 %',h,1);
 const slide=v=>p.evaluate(v=>{const e=document.getElementById('songRate');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v);
 /* slower and faster while it plays: nothing stops */
 const pos0=await p.evaluate(()=>+document.getElementById('songPos').value);await slide(80);h=await hear(2.5,bpm);ok('80 %: the song did not stop',await p.evaluate(()=>window.__songPlaying())&&h.hole<450,h.hole+' ms');await p.waitForTimeout(300);good1('80 %',await hear(4,bpm),.8);ok('80 %: through the stretcher',await p.evaluate(()=>window.__songVox.stretched()));
 await slide(120);await p.waitForTimeout(700);good1('120 %',await hear(3,bpm),1.2);
 /* dragging: many small steps, no hole */
 const drag=hear(2.6,bpm);for(let v=120;v>=88;v-=2){await slide(v);await p.waitForTimeout(60)}h=await drag;ok('dragging leaves no hole',h.hole<420,h.hole+' ms');await p.waitForTimeout(500);good1('after dragging, 88 %',await hear(3,bpm),.88);
 /* the mixer's Song tempo and Tempo at the top are the same setting */
 const want=Math.round(bpm*.9);await p.evaluate(()=>window.__mixer.open());await p.evaluate(v=>{const e=document.querySelector('[data-tpn]');e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},want);await p.waitForTimeout(700);good1('mixer '+want+' BPM',await hear(3,bpm),want/bpm);ok('Tempo at the top shows it',await p.evaluate(()=>+document.getElementById('bpm').value)===want,want);await p.evaluate(()=>window.__mixer.close());
 const w2=Math.round(bpm*1.1);await p.evaluate(v=>{const e=document.getElementById('bpm');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},w2);await p.waitForTimeout(700);good1('Tempo at the top '+w2+' BPM',await hear(3,bpm),w2/bpm);
 /* stop, start again, back to 100 % */
 await p.click('#songPlay');await p.waitForTimeout(400);await p.click('#songPlay');await p.waitForTimeout(400);good1('stopped and started',await hear(3,bpm),w2/bpm);
 await slide(100);await p.waitForTimeout(700);h=await hear(2.5,bpm);good1('back to 100 %',h,1);ok('untouched again',!await p.evaluate(()=>window.__songVox.stretched()));
 /* saved with the song */
 const back=await p.evaluate(async v=>{window.__songTempo(v);const F=window.__songFile,o=F.get(),x=F.vox();F.set(o,x);await new Promise(r=>setTimeout(r,2500));return Math.round(window.__songRate()*window.__songBpm())},w2);ok('the tempo is saved with the song',back===w2,back+' '+w2);
 await b.close();console.log(`song-tempo-check: ${good} ok, ${bad} failed`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
