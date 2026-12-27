// Band channels a playing song does not use rest (src/park.js, Dary, Dec 27: "mycket knaster"): the ones it uses never do, a note wakes a channel before it sounds, a sound that
// still rings is not cut, and after Stop every channel is wired as before: the same tone through each gives the same level out.
// node tools/park-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,JSON.stringify(x))}else good++};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']}),p=await b.newPage({viewport:{width:1700,height:1000}});p.setDefaultTimeout(25000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});p.on('dialog',d=>d.accept());
 await p.addInitScript(()=>localStorage.setItem('p16debug','1'));await p.goto(url);await p.waitForTimeout(3000);
 const ids=['bass','gtr','ep','harp','vox','gtrb','harpb'],W=t=>p.waitForTimeout(t),parked=()=>p.evaluate(()=>__p16.parked());
 await p.evaluate(ids=>{document.body.click();__p16.init();__p16.set({band:true,bon:Object.fromEntries(ids.map(i=>[i,true]))});const c=__p16.ctx();window.__an=c.createAnalyser();__an.fftSize=16384;__an.smoothingTimeConstant=0;__P16.out.connect(__an);
  /* the level in dB of a 5 kHz tone sent into a channel: straight, and with the room and the echo on their own ways */
  window.__sine=()=>{const n=Math.round(c.sampleRate/10),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.sin(2*Math.PI*5000*i/c.sampleRate);const s=c.createBufferSource();s.buffer=b;s.loop=true;return s}; /* a recording of a tone: the app silences plain oscillators */
  window.__tone=async id=>{const o=__sine(),g=c.createGain();g.gain.value=.05;o.connect(g);g.connect(__p16.mxIn(id));o.start();await new Promise(r=>setTimeout(r,650));const f=new Float32Array(__an.frequencyBinCount);__an.getFloatFrequencyData(f);o.stop();const k=Math.round(5000/c.sampleRate*__an.fftSize);g.disconnect();await new Promise(r=>setTimeout(r,500));return Math.max(...f.slice(k-3,k+4))}},ids);
 /* the bar has every band member's gain set once */
 await p.evaluate(()=>{__p16.start()});await W(1200);await p.evaluate(()=>__p16.stop());await W(2500);
 const levels=async()=>{const o={};for(const id of ids)o[id]=await p.evaluate(i=>__tone(i),id);return o},before=await levels();
 ok('every channel lets a tone through',ids.every(i=>before[i]>-75),before);
 const song={name:'Park test',bpm:120,qpb:4,parts:[['Bass','bass','Finger bass (driven, dUg pedal)',40],['Guitar','gtr','Studio crunch guitar (amp capture)',52]].map(([name,slot,snd,m])=>({name,slot,snd,program:0,vol:80,band:true,notes:Array.from({length:200},(_,i)=>({t:i*.5,d:.4,m,v:.8}))}))};
 await p.evaluate(s=>window.__songFile.set({song:s,label:'Park test'}),song);await W(600);ok('nothing rests before Play',!(await parked()).length);
 /* something still sounds in the keys' channel when the song starts */
 await p.evaluate(()=>{const c=__p16.ctx(),o=__sine(),g=c.createGain();g.gain.value=.01;o.connect(g);g.connect(__p16.mxIn('ep'));o.start();window.__ring=o;document.querySelector('#songPlay').click()});
 await p.waitForFunction(()=>window.__songPlaying()&&!window.__songHeld());await W(8500);let k=await parked();
 ok('channels the song does not use rest',['harp','vox','gtrb','harpb'].every(i=>k.includes(i)),k);ok('the song\'s own never do',!k.includes('bass')&&!k.includes('gtr'),k);ok('a channel that still sounds is left alone',!k.includes('ep'),k);
 await p.evaluate(()=>__ring.stop());await W(2500);k=await parked();ok('and rests when it is silent',k.includes('ep'),k);
 k=await p.evaluate(()=>{__p16ideasApi.playEv('harp',{s:0,n:[72],d:2,v:.5},__p16.ctx().currentTime+.05);return __p16.parked()});ok('a note wakes its channel at once',!k.includes('harp'),k);
 await p.evaluate(()=>window.__songStop());k=await parked();ok('Stop puts everything back',!k.length,k);await W(3500);
 /* guitar and keys are doubled by a slowly drifting copy, so theirs differ a little from time to time */
 const after=await levels();ok('and it sounds as before',ids.every(i=>Math.abs(after[i]-before[i])<(/^(gtr|ep)$/.test(i)?3:.7)),{before,after});
 await b.close();console.log(bad?`park-check: ${bad} failed, ${good} ok`:`park-check: ${good} ok`);process.exit(bad?1:0)})().catch(e=>{console.error('FAIL',e.message.slice(0,400));process.exit(1)});
