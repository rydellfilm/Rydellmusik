// The drums of one song part (Workflow step 5; partDr, partRG and partPat in src/main.js): as step 1, another drummer, a variation, own steps, no drums, all while it plays.
// node tools/partdrums-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1770,height:1000}});p.setDefaultTimeout(6000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.goto(url);await p.waitForTimeout(4500);
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++},W=t=>p.waitForTimeout(t),S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(__p16.state()))),dr=n=>p.evaluate(n=>__p16.drummer(n)?.n||null,n),pat=n=>p.evaluate(n=>JSON.stringify(__p16.partPat(n)),n);
await p.click('[data-tab=workflow]');await p.click('[data-home=go]');await p.click('[data-open=song]');await p.click('[data-w=mk]');await W(700);
for(let i=0;i<3;i++)await p.selectOption(`[data-sbars="${i}"]`,'1');await W(300);
const base=await dr(1),beat=await pat(1),opts=await p.$$eval('[data-sdr="2"] option',o=>o.map(x=>x.value));
ok('a list in every part',(await p.$$('[data-sdr]')).length===8);ok('drummers, variations, own beats, none',['','r:1','b:half','l:0','off'].every(v=>opts.includes(v)),opts.join());
const set=async(i,v)=>{await p.selectOption(`[data-sdr="${i}"]`,v);await W(250)};
await set(2,'r:1');ok('another drummer in the chorus only',await dr(2)&&await dr(2)!==base&&await dr(1)===base,await dr(2));
await set(2,'b:half');ok('half-time in the chorus only',await dr(2)===null&&await pat(2)!==beat&&await pat(1)===beat&&await dr(1)===base);
ok('the beat of step 1 is untouched',JSON.stringify((await S()).loops[0])===beat);
/* what is really played: hits on the drums, counted bar by bar */
await set(0,'off');await p.evaluate(()=>{const e=document.getElementById('bpm');e.value=150;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});
if(await p.evaluate(()=>__p16.playing()))await p.click('#play');await W(600);
const h=await p.evaluate(()=>new Promise(done=>{const A=window.__p16ideasApi,c=[0,0,0,0];let last='';A.start();const t0=performance.now();const iv=setInterval(()=>{const q=__p16.pos();if(!q)return;const now=JSON.stringify(__p16.dhit());if(now!==last&&last&&q.bar<4&&!(q.bar===0&&(performance.now()-t0<400||q.step>13)))c[q.bar]++;last=now;if(q.bar>=3){clearInterval(iv);done(c)}},8)}));
ok('no drums in the intro, drums after it',h[0]===0&&h[1]>3&&h[2]>1,JSON.stringify(h));
await set(0,'');ok('back to step 1',await dr(0)===base&&!(await S()).arr[0].dr);
/* own steps */
await p.click('[data-sdraw="2"]');await W(900);let s=await S();ok('its own loop, a copy',s.arr[2].dr==='l'&&s.arr[2].loop!==0&&s.cur===s.arr[2].loop,JSON.stringify(s.arr[2]));
ok('only that beat plays',!s.song&&await p.evaluate(()=>__p16.playing()));ok('the grid is open',await p.isVisible('#grid [data-t="0"][data-s="6"]'));if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
await p.$eval('#grid [data-t="0"][data-s="7"]',e=>e.click());await W(300);s=await S();ok('steps land in its loop only',s.loops[s.cur][0][7]>0&&JSON.stringify(s.loops[0])===beat);
await p.evaluate(()=>window.__p16float.close('drums'));await p.evaluate(()=>{const s=window.__p16ideasApi.S();s.song=s.useArr=true});ok('right away, before the song has moved on',await dr(1)===base&&await dr(2)===null);await p.evaluate(()=>{const s=window.__p16ideasApi.S();s.song=s.useArr=false});await p.$eval('[data-w=songplay]',e=>e.click());await W(500);
ok('the chorus plays them, the verse its drummer',await dr(2)===null&&JSON.parse(await pat(2))[0][7]>0&&await dr(1)===base,await dr(1));
await set(4,'l:'+s.arr[2].loop);ok('the same beat in another chorus',JSON.parse(await pat(s.arr.slice(0,4).reduce((a,x)=>a+x.bars,0)))[0][7]>0);
if(process.env.SHOT)await p.screenshot({path:process.env.SHOT.replace('.png','-5.png')});
await set(2,'');s=await S();ok('as step 1 again',s.arr[2].loop===0&&!s.arr[2].dr&&s.arr[2].l0===undefined&&await dr(2)===base);
console.log(`partdrums-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
