// Play waits until a song's sounds are there (Dary, Dec 27: "mycket sagg och knaster när man startar en låt i mixern"): no note before that, the clock
// stands still, the mixer says Loading, then it starts from the right place; Stop and moving the song work meanwhile; a missing sound does not stop it for ever.
// node tools/song-start-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,JSON.stringify(x))}else good++};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']}),p=await b.newPage({viewport:{width:1700,height:1000}});p.setDefaultTimeout(25000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});p.on('dialog',d=>d.accept());
 let gate=null,open=()=>{};const shut=()=>{gate=new Promise(r=>open=()=>{gate=null;r()})};await p.route(/samples\/bassfdrive\//,async r=>{if(gate)await gate;await r.continue()});
 await p.addInitScript(()=>{window.__st=[];const q=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t=0,...a){if(!(this.context instanceof OfflineAudioContext))__st.push(performance.now());return q.call(this,t,...a)}});
 await p.goto(url);await p.waitForTimeout(3000);
 /* two parts with sounds from the app's own files: a guitar, and the bass whose files are held back */
 const song={name:'Start test',bpm:120,qpb:4,parts:[['Bass','bass','Finger bass (driven, dUg pedal)',40],['Guitar','gtr','Studio crunch guitar (amp capture)',52]].map(([name,slot,snd,m])=>({name,slot,snd,program:0,vol:80,band:true,notes:Array.from({length:60},(_,i)=>({t:i*.5,d:.4,m,v:.8}))}))};
 shut();await p.evaluate(s=>window.__songFile.set({song:s,label:'Start test'}),song);
 await p.evaluate(()=>{document.body.click();window.__mixer.open({song:1})});await p.waitForTimeout(800);
 const st=()=>p.evaluate(()=>({n:__st.length,held:__songHeld(),on:__songPlaying(),btn:document.querySelector('#mixer [data-songp]')?.textContent.trim(),time:document.querySelector('#songTime').textContent}));
 await p.evaluate(()=>{__st.length=0;document.querySelector('#mixer [data-songp]').click()});await p.waitForTimeout(1500);let a=await st();
 ok('waits while a sound is missing, and plays nothing',a.on&&a.held&&a.n===0,a);ok('the mixer says it is loading',/Loading/.test(a.btn),a.btn);
 await p.evaluate(()=>document.querySelector('#mixer [data-songp]').click());await p.waitForTimeout(400);a=await st();ok('Stop works while it waits',!a.on&&!a.held&&a.n===0,a);
 await p.evaluate(()=>document.querySelector('#mixer [data-songp]').click());await p.waitForTimeout(300);await p.evaluate(()=>{const e=document.querySelector('#songPos');e.value=500;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForTimeout(300);ok('moving the song does not start it',(await st()).n===0);
 open();await p.waitForFunction(()=>!window.__songHeld());await p.waitForTimeout(700);a=await st();ok('starts when the sound is in',a.on&&a.n>1,a);const sec=+a.time.split(' / ')[0].split(':')[1];ok('from the place it was moved to',sec>=14&&sec<=18,a.time);
 await p.waitForTimeout(600);ok('the button is Stop again',/Stop/.test((await st()).btn),(await st()).btn);
 await p.evaluate(()=>window.__songStop());await p.waitForTimeout(400);const t=await p.evaluate(async()=>{__st.length=0;const T=performance.now();document.querySelector('#mixer [data-songp]').click();while(!__st.length&&performance.now()-T<5000)await new Promise(r=>setTimeout(r,10));return performance.now()-T});ok('with every sound in place it starts at once',t<900,t);
 await b.close();console.log(bad?`song-start-check: ${bad} failed, ${good} ok`:`song-start-check: ${good} ok`);process.exit(bad?1:0)})().catch(e=>{console.error('FAIL',e.message.slice(0,400));process.exit(1)});
