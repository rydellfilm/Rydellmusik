// "Band takes turns" in the app (S.turns, spotEv and spotOut in src/main.js): off = nothing changes; on = solos, levels, drawn parts and the written song. node tools/turns-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const p=await b.newPage({viewport:{width:1770,height:1000}});p.setDefaultTimeout(20000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.goto(url);await p.waitForFunction(()=>window.__p16&&window.__p16turns&&document.querySelector('[data-tab=workflow]'));await p.waitForTimeout(3000);
const ok=(n,v,x='')=>{if(v)good++;else{bad++;console.error('FAIL',n,x)}},W=t=>p.waitForTimeout(t),S=()=>p.evaluate(()=>__p16.state());
const pick=(q,v)=>p.evaluate(([q,v])=>{const e=document.querySelector(q);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[q,v]);
await pick('#preset','Rock');await W(1500);await p.evaluate(()=>{const s=__p16.state();s.bon={...s.bon,bass:true,gtr:true,ep:true,harp:true};s.lmode='melody';delete s.turns;s.song=false;__p16.openState(s)});await W(1200);
const at=bar=>p.evaluate(b=>{const r=__p16.bandBar(b);return {sp:r.sp?{f:r.sp.front,h:r.sp.how}:null,ev:r.ev}},bar),n=r=>Object.fromEntries(Object.entries(r.ev).map(([k,v])=>[k,v.length]));
const off=await at(9);ok('off: no turns',!off.sp&&!(await S()).turns,JSON.stringify(off.sp));ok('off: the lead plays all the time',off.ev.harp.length>0);
ok('the choice is in four places',await p.$$eval('select.bturn',e=>e.length)>=2);
await pick('#turns','clear');await W(300);ok('saved',(await S()).turns==='clear');ok('every place shows it',await p.$$eval('select.bturn',e=>e.every(x=>x.value==='clear')));
const T=[];for(let i=0;i<32;i++)T.push(await at(i));const who=T.map(x=>x.sp.h==='solo'?x.sp.f:x.sp.f==='harp'?'-':'?').join(' ');
const sol=[...new Set(T.filter(x=>x.sp.h==='solo').map(x=>x.sp.f))];ok('guitar and keys each get a solo',sol.includes('gtr')&&sol.includes('ep')&&!who.includes('?'),who);
ok('the lead rests during solos and plays between them',T.every(x=>(x.ev.harp.length===0)===(x.sp.h==='solo')),JSON.stringify(T.map(n)));
const g=T.filter(x=>x.sp.f==='gtr'&&x.sp.h==='solo');ok('the guitar solo is single notes',g.every(x=>x.ev.gtr.length&&x.ev.gtr.every(e=>e.n.length===1)));ok('the bass keeps playing',T.every(x=>x.ev.bass.length>0));
ok('solos stay on eighths',g.every(x=>x.ev.gtr.every(e=>Math.abs(e.s/2-Math.round(e.s/2))<.01)),JSON.stringify(g[0].ev.gtr.map(e=>e.s)));
ok('the same solo every time',JSON.stringify((await at(9)).ev.gtr.map(e=>e.n))===JSON.stringify((await at(9)).ev.gtr.map(e=>e.n)));
/* playing: levels follow, stop puts them back */
await p.evaluate(()=>__p16.start(8));await W(900);let o=await p.evaluate(()=>__p16turns.out());ok('playing: guitar up, keys back',o.gtr>1.2&&o.ep<.8,JSON.stringify(o));await W(400);ok('says who is in front',/solo/.test(await p.evaluate(()=>document.querySelector('[data-turnnow]')?.textContent||'')));
await pick('#turns','');await W(700);o=await p.evaluate(()=>__p16turns.out());ok('off while playing: level again',o.gtr===1&&o.ep===1&&o.swell===1,JSON.stringify(o));
await pick('#turns','lot');await W(900);o=await p.evaluate(()=>__p16turns.out());ok('on while playing',o.gtr>1.4,JSON.stringify(o));await p.evaluate(()=>__p16.stop());await W(200);o=await p.evaluate(()=>__p16turns.out());ok('stop: level again',o.gtr===1&&o.ep===1);
await pick('#preset','Blues shuffle');await W(1500);ok('a genre keeps the choice',(await S()).turns==='lot');
/* the song made in Workflow */
await p.click('[data-tab=workflow]');await p.click('[data-home=go]');await p.click('[data-open=song]').catch(()=>{});await W(400);ok('in Workflow step 5',await p.isVisible('.wf-turn select'));await p.click('[data-w=mk]');await W(700);
const st=await S(),tot=st.arr.reduce((a,x)=>a+x.bars,0),R=[];for(let i=0;i<tot;i++)R.push(await at(i));const off2=st.arr.flatMap(x=>Array(x.bars).fill(!!x.off?.includes('melody')));
ok('the song has solos',R.filter(x=>x.sp?.h==='solo').length>=8,R.map(x=>x.sp?.h?.[0]+(x.sp?.f||'')).join(' '));ok('never where Melody is switched off',R.every((x,i)=>!off2[i]||x.sp?.h!=='solo'&&!x.ev.harp.length));
if(process.env.SHOT){await W(2500);await p.screenshot({path:process.env.SHOT+'-wf.png'});}
await p.evaluate(()=>__p16.stop());await p.keyboard.press('F2');await W(900);ok('in the mixer',await p.$$eval('#mixer select.bturn',e=>e.length)===1);
if(process.env.SHOT){await p.evaluate(()=>__p16.start(20));await W(2500);await p.screenshot({path:process.env.SHOT+'-mix.png'});await p.evaluate(()=>__p16.stop())}
console.log(`turns-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})();
