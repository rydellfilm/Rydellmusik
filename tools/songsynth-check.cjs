// The song synth as an instrument (src/songsynth.js, Dary, Dec 27: "ok so far, bygg synth"): picked by hand for a part, its controls, saved and used in another song,
// and back to the part's own instrument. node tools/songsynth-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
const FAT='ssyn:Fat synth (wide, driven)';
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']}),p=await b.newPage({viewport:{width:1500,height:950}});p.setDefaultTimeout(30000);
 p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});p.on('dialog',d=>d.accept());
 await p.goto(url);await p.waitForTimeout(2500);
 const beats=Array.from({length:33},(_,i)=>i*.5);
 const mk=n=>({name:n,bpm:120,qpb:4,pickup:0,beats,parts:[{name:'Lead',slot:'harp',program:40,vol:100,notes:Array.from({length:16},(_,i)=>({t:i*.9,d:.8,m:60+[0,3,7,12][i%4],v:.8}))},{name:'Bass',slot:'bass',program:33,vol:100,notes:[{t:0,d:2,m:36,v:.8}]}]});
 const open=n=>p.evaluate(s=>window.__songFile.set({song:s,label:s.name}),mk(n));
 const part=()=>p.evaluate(()=>{const q=window.__songFile.get().song.parts[0];return {slot:q.slot,n:q.synthName,t:q.timbre}});
 const opts=()=>p.$$eval('[data-sp="0"] option',o=>o.map(x=>x.value));
 const set=(k,v)=>p.$eval(`[data-ssk="${k}"][data-ssi="0"]`,(e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},v);

 await open('One');await p.click('.tabs [data-tab="song"]');await p.waitForTimeout(400);
 ok('it is in the list for a part',(await opts()).includes(FAT));ok('and nobody gets it by itself',(await part()).slot==='harp');
 await p.selectOption('[data-sp="0"]',FAT);let q=await part();
 ok('picked by hand, the part plays it',q.slot==='rebuilt'&&q.t.osc.mix===1.4&&q.t.osc.drive===.45&&q.t.mod,JSON.stringify(q).slice(0,200));
 ok('four controls on the card',(await p.$$('[data-ssi="0"]')).length===4);
 await set('osc',100);await set('drv',80);await set('mod',50);await set('len',60);q=await part();
 ok('the controls change the sound',q.t.osc.mix===1&&q.t.osc.drive===.8&&q.t.mod.depth===.7&&q.t.len===.6,JSON.stringify([q.t.osc,q.t.mod,q.t.len]));

 await p.evaluate(()=>{window.__pk=0;const c=window.__p16.ctx(),a=c.createAnalyser();window.__p16.master().connect(a);const d=new Float32Array(a.fftSize);setInterval(()=>{a.getFloatTimeDomainData(d);window.__pk=Math.max(window.__pk,...d.map(Math.abs))},50);document.getElementById('songPlay').click()});
 await p.waitForFunction(()=>window.__songPlaying()&&!window.__songHeld?.(),null,{timeout:30000});await p.waitForTimeout(1500);
 await set('drv',30);await p.waitForTimeout(1500);const pk=await p.evaluate(()=>window.__pk);
 ok('it sounds, also when a control is turned while it plays',pk>.01&&pk<1.2,pk);await p.evaluate(()=>window.__songStop());

 await p.click('[data-sssave="0"]');await p.waitForTimeout(200);const mine=(await opts()).filter(v=>v.startsWith('ssyn:')&&v!==FAT);
 ok('saved as a synth of your own',mine.length===1,mine.join());
 await open('Two');await p.waitForTimeout(300);await p.selectOption('[data-sp="0"]',mine[0]);q=await part();
 ok('and played in another song with its settings',q.slot==='rebuilt'&&q.t.osc.drive===.3&&q.t.len===.6,JSON.stringify(q.t.osc));
 await p.selectOption('[data-sp="0"]','harp');ok('back to a recorded instrument',(await part()).slot==='harp');ok('no controls left on the card',!await p.$('[data-ssi="0"]'));
 await b.close();console.log(bad?bad+' failed':good+' ok');process.exit(bad?1:0)})().catch(e=>{console.error('FAIL',e.message.slice(0,400));process.exit(1)});
