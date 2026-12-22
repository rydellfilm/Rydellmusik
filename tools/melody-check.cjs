// Workflow step 4: the four ways to make a melody (try one, play it, keyboard loop, step sequencer), pressed the way a beginner would, and the sequencer in its own window.
// node tools/melody-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1500,height:1100}});p.setDefaultTimeout(6000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.goto(url);await p.waitForTimeout(4500);
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++},W=t=>p.waitForTimeout(t),S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(__p16.state()))),M='.wf-melody ',shot=async n=>{if(process.env.SHOT)await p.screenshot({path:process.env.SHOT.replace('.png',`-${n}.png`)})};
const keys=async ks=>{for(const k of ks){await p.keyboard.down(k);await W(140);await p.keyboard.up(k);await W(160)}},tap=(id,t=400)=>p.click(`${M}[data-tap=${id}]`).then(()=>W(t)),same=id=>p.textContent(`${M}[data-same=${id}]`);
await p.click('[data-tab=workflow]');await p.click('[data-home=go]');await p.evaluate(()=>{const e=document.getElementById('bpm');e.value=180;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});
await p.click(M+'[data-open=melody]');await W(300);
const seen=async()=>(await Promise.all(['[data-list=melody]','[data-w=rec]','[data-tap=kbLoopRec]','[data-w=sqcopy]'].map(s=>p.isVisible(M+s)))).map(Number).join('');
ok('one way at a time: try',await seen()==='1000',await seen());
ok('the keyboard is right under the step',await p.evaluate(()=>{const m=document.querySelector('.wf-col.wf-melody').getBoundingClientRect(),k=document.querySelector('.wf-kbd').getBoundingClientRect(),s=document.querySelector('.wf-col.wf-song').getBoundingClientRect();return k.top>=m.bottom&&k.top-m.bottom<30&&s.top>=k.bottom}));
/* play it yourself */
await p.click(M+'[data-mel=play]');ok('play it',await seen()==='0100',await seen());await p.click(M+'[data-w=rec]');await W(600);ok('says it records',/Stop recording/.test(await p.textContent(M+'[data-w=rec]')));await keys(['z','c','b']);await shot('play');
await p.click(M+'[data-w=rec]');await W(400);let s=await S();ok('notes in the melody',s.roll?.[s.cur]?.harp?.length===3,s.roll?.[s.cur]?.harp?.length);ok('stopped',/Play it myself/.test(await p.textContent(M+'[data-w=rec]')));
await keys(['z']);s=await S();ok('no more notes after stop',s.roll[s.cur].harp.length===3);
/* keyboard loop */
await p.click(M+'[data-mel=loop]');ok('loop',await seen()==='0010',await seen());ok('nothing to copy yet',await p.isDisabled(M+'[data-w=toseq]'));
await tap('kbLoopRec',0);await p.waitForFunction(()=>/Recording, bar 1/.test(document.querySelector('.wf-melody [data-same=kbLoopSt]').textContent),null,{timeout:4000}).catch(()=>{});ok('tells which bar',/Recording, bar 1 of 4/.test(await same('kbLoopSt')),await same('kbLoopSt'));
await keys(['z','c','b','n']);await shot('loop');await p.waitForFunction(()=>/Loop plays/.test(document.querySelector('.wf-melody [data-same=kbLoopSt]').textContent),null,{timeout:9000}).catch(()=>{});
s=await S();ok('the loop plays by itself',s.kl?.on&&s.kl.ev.length===4,await same('kbLoopSt'));
/* into the sequencer */
await p.click(M+'[data-w=toseq]');await W(500);s=await S();ok('sequencer',await seen()==='0001',await seen());ok('copied',/^Copied \d+ notes/.test(await same('sqMsg')),await same('sqMsg'));ok('it runs, the loop rests',!s.kl.on&&/Stop sequencer/.test(await p.textContent(M+'[data-tap=sqRun]')));await shot('seq');
const st=()=>p.$$eval('#sySeq .sq-g.on',e=>e.length);const n0=await st();ok('steps are filled',n0>=2&&n0<16,n0);
/* the window of its own answers */
await p.click(M+'[data-go=sequencer]');await W(500);ok('window',await p.isVisible('.flwin #sySeq, .fxwin #sySeq'));await p.click('#sySeq [data-sqg="15"]');ok('a step can be pressed there',await st()===n0+1,await st());await p.click('#sqRun');ok('stop there',await p.getAttribute('#sqRun','aria-pressed')==='false');
await p.click('#sqRec');await W(200);await p.evaluate(()=>document.activeElement?.blur());await keys(['v']);ok('record steps there',/Step 2 of/.test(await p.textContent('#sqMsg')),await p.textContent('#sqMsg'));await p.click('#sqRec');
await p.evaluate(()=>window.__p16float.close('sequencer'));await W(300);await p.evaluate(()=>document.getElementById('sqRun').click());ok('one press is one press, back in its panel',await p.getAttribute('#sqRun','aria-pressed')==='true');await p.evaluate(()=>document.getElementById('sqRun').click());
/* a song part where the melody rests rests the loop */
await p.click(M+'[data-mel=loop]');await tap('kbLoopOn');ok('loop on again',(await S()).kl.on);await p.click('.wf-song [data-open=song]');await p.click('[data-w=mk]');await W(400);ok('Melody is lit where the loop plays',await p.$eval('[data-sup="3:melody"]',e=>e.classList.contains('on')));
console.log(`melody-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
