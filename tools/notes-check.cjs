// Lead melody as sheet music (src/notes.js): the band's melody is shown, notes can be added, moved, changed and deleted, written and recorded from the keyboard, five melodies per genre, 12 bars play as 12 bars.
// node tools/notes-check.cjs [url]
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});let bad=0;const ok=(n,c,x)=>{console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x)??'');bad+=!c};
const p=await b.newPage({viewport:{width:1600,height:1000}});const er=[];p.on('pageerror',e=>er.push(e.message));const wait=ms=>p.waitForTimeout(ms);
await p.goto(process.argv[2]||'http://localhost:5173/');await wait(3500);
const st=()=>p.evaluate(()=>{const s=window.__notes.state(),S=__p16ideasApi.S();return {own:s.own.map(n=>({...n})),shown:s.shown.length,sel:s.sel&&{...s.sel},cur:s.cur,bars:s.bars,write:s.write,on:S.bon.harp,blank:__p16.notes.blank(),bpm:S.bpm}});
const genre=g=>p.evaluate(g=>{const s=document.getElementById('preset');s.value=g;s.dispatchEvent(new Event('change',{bubbles:true}))},g);
/* where a bar / step / staff place is on screen */
const xy=(bar,step,pl)=>p.evaluate(([bar,step,pl])=>{const g=window.__notes.state().geo,r=document.getElementById('nwSvg').getBoundingClientRect(),k=r.width/g.W;return [r.left+(g.XX(bar,step)+4.5)*k,r.top+g.Y(Math.floor(bar/g.per),pl)*k]},[bar,step,pl]);
const click=async(...a)=>{const [x,y]=await xy(...a);await p.mouse.click(x,y);await wait(120)};
await genre('Pop');await wait(500);await p.click('#notesBtn');await wait(400);let s=await st();
ok("the band's melody is shown",s.shown>5&&!s.own.length,s);ok('looking changes nothing',!(await p.evaluate(()=>__p16ideasApi.S().roll?.[0]?.harp?.length)));
await p.click('#nwNew');await wait(300);s=await st();ok('empty sheet, the lead rests',!s.shown&&s.blank===0,s);
await click(0,0,32);s=await st();ok('click writes a G4 quarter',s.own.length===1&&s.own[0].m===67&&s.own[0].s===0&&s.own[0].d===4,s.own);
await click(0,4,34);await click(1,8,35);s=await st();ok('three notes, B and C',s.own.map(n=>[n.s,n.m]).join()==='0,67,4,71,24,72',s.own);
await p.keyboard.press('ArrowDown');await wait(100);s=await st();ok('arrow: half a step down',s.own[2].m===71,s.own);
await p.keyboard.press('Delete');await wait(100);s=await st();ok('Delete takes the note away, not the drums',s.own.length===2&&await p.evaluate(()=>__p16ideasApi.S().pat.some(r=>r.some(v=>v))),s.own);
{const [x,y]=await xy(0,4,34),[x2,y2]=await xy(0,8,36);await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move((x+x2)/2,y2,{steps:4});await p.mouse.move(x2,y2,{steps:4});await p.mouse.up();await wait(150);s=await st();ok('drag moves the note in time and pitch',s.own.length===2&&s.own[1].s===8&&s.own[1].m===74,s.own)}
await p.click('[data-val="8"]');await wait(100);s=await st();ok('length button changes the chosen note',s.own[1].d===8,s.own);
await click(0,4,33);s=await st();ok('a new note stops where the next starts',s.own.find(n=>n.s===4)?.d===4,s.own);
await wait(800);await p.click('#nwUndo');await wait(300);s=await st();ok('undo',s.own.length===2,s.own);
/* writing with the keyboard */
await p.click('#nwNew');await p.click('[data-val="4"]');await p.click('#nwWrite');for(const m of [60,64,67]){await p.evaluate(m=>window.__sqRec(m),m);await wait(60)}await p.click('#nwRest');await p.evaluate(()=>window.__sqRec(72));await wait(100);s=await st();
ok('keys become notes one after another, with a rest',s.own.map(n=>[n.s,n.m]).join()==='0,60,4,64,8,67,16,72',s.own);
{const [x,y]=await xy(0,4,30);await p.mouse.click(x,y);await wait(100);await p.evaluate(()=>window.__sqRec(65));await wait(100);s=await st();ok('click a note, press a key: that note changes',s.own.map(n=>[n.s,n.m]).join()==='0,60,4,65,8,67,16,72',s.own)}
await p.evaluate(()=>{const a=document.activeElement;a?.blur?.()});await p.click('#nwWrite');
/* recording in time */
await p.click('#nwNew');await p.click('#nwRec');await wait(700);ok('recording plays the band',await p.evaluate(()=>__p16.playing()&&__p16.notes.rec()));
for(const m of [62,65]){await p.evaluate(async m=>{const c=__p16.ctx(),h=__p16ideasApi.keyPlay(m,c.currentTime+.005,.8,{snd:'lead'});await new Promise(r=>setTimeout(r,300));h?.off?.(c.currentTime)},m);await wait(200)}
await p.click('#nwRec');await wait(200);s=await st();ok('recorded notes are in the sheet',s.own.length===2&&s.own.map(n=>n.m).sort().join()==='62,65'&&s.own.every(n=>n.d>=1),s.own);await p.evaluate(()=>__p16.stop());
/* five melodies for every genre, on its chords, played for as many bars as the chords have */
const gs=await p.evaluate(()=>[...document.querySelectorAll('#preset option')].map(o=>o.value));let few=[],names={};
for(const g of gs){await genre(g);await wait(260);const n=await p.$$eval('[data-pre]',e=>e.map(x=>x.textContent));if(new Set(n).size!==5)few.push(g);names[g]=n.join()}ok(`five melodies in all ${gs.length} genres`,!few.length,few);ok('genres get their own',new Set(Object.values(names)).size>=20,new Set(Object.values(names)).size);
await genre('Blues shuffle');await wait(300);await p.click('#nwBand');await wait(200);await p.click('[data-pre="2"]');await wait(300);s=await st();ok('a 12-bar blues gets 12 bars',s.bars===12&&Math.max(...s.own.map(n=>n.s))>=176&&s.on,s.bars);ok('the chosen melody is marked',await p.$eval('[data-pre="2"]',e=>e.classList.contains('on')));
ok('bar 6 plays bar 6, bar 13 plays bar 1',await p.evaluate(()=>__p16.notes.bar(5,12)===5&&__p16.notes.bar(12,12)===0&&__p16.notes.bar(5,4)===1));
{const ph=await p.evaluate(()=>new Promise(r=>setTimeout(()=>r(document.getElementById('nwPh').getAttribute('d')),500)));ok('the green line follows the music',/^M/.test(ph||''),ph)}await p.evaluate(()=>__p16.stop());
await genre('Slow waltz');await wait(300);await p.click('#nwBand');await wait(200);await p.click('[data-pre="0"]');await wait(200);s=await st();ok('waltz: three beats, eight bars',s.bars===8&&s.own.every(n=>n.s%16<12),s.bars);await p.evaluate(()=>__p16.stop());
await p.click('#nwBand');await wait(200);await p.click('#ntWin .fxw-x');s=await st();ok("closed: the band's own melody is back",s.blank===-1&&!s.own.length,s);
/* Workflow step 4: the same five under Try, and the way into the sheet */
await genre('Reggae');await p.click('[data-tab=workflow]');await p.click('[data-home=go]');await p.click('.wf-melody [data-open=melody]');await wait(400);const five=await p.$$eval('[data-try=melody][data-id^="g:"] span',e=>e.map(x=>x.textContent));ok('Workflow lists the five',five.length===5&&five.includes('Trombone walk'),five);
await p.click('[data-try=melody][data-id="g:1"]');await wait(500);s=await st();ok('Workflow: Try writes the melody and turns the lead on',s.own.length>4&&s.on,s.own.length);ok('and plays it',await p.evaluate(()=>__p16.playing()));
await p.click('.wf-melody [data-mel=play]');await wait(200);await p.click('.wf-melody [data-go="notes:harp"]');await wait(400);ok('Edit as sheet music opens the sheet',await p.isVisible('#nwSvg'));if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});await p.evaluate(()=>__p16.stop());
ok('no errors',!er.length,er.slice(0,3));console.log(bad?'FAILED '+bad:'all ok');await b.close();process.exit(bad?1:0)})()
