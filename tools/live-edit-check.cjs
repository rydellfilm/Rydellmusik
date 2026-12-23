// ✎ Edit on a row in Live (editor() in src/live.js): drums, chords, melody and who plays are changed in one part only, and Done puts the rest of the app back.
// node tools/live-edit-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1770,height:1000}});p.setDefaultTimeout(6000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.goto(url);await p.waitForTimeout(4000);
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++},W=t=>p.waitForTimeout(t),S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(__p16.state()))),st=(f,a)=>p.evaluate(f,a),row=async i=>(await S()).live.rows[i],shot=n=>process.env.SHOT?p.screenshot({path:`${process.env.SHOT}-${n}.png`}):0,
 play=async r=>{await p.click(`#liveUi [data-scene="${r}"]`);for(let i=0;i<40&&!(await st(r=>{const s=__live.state();return s.scene===r&&!Object.keys(s.pend).length},r));i++)await W(100)},ed=k=>p.click(`.lvedit [data-ed="${k}"]`),pick=async(k,v)=>{await p.selectOption(`.lvedit [data-ek="${k}"]`,v);await W(150)};
await p.click('[data-tab=workflow]');await p.click('[data-home=go]');await p.click('[data-tab=live]');await st(()=>{__p16ideasApi.S().bpm=200});
const s0=await S(),beat=JSON.stringify(s0.pat),cur=s0.cur;
await play(1);const verse=await st(()=>__p16.drummer(0)?.n||null);ok('the verse has its real drummer',!!verse);
await p.click('#liveUi [data-edrow="2"]');ok('the editor opens under the row',await p.isVisible('.lvedit')&&/Edit Chorus/.test(await p.textContent('.lvedit')));await shot(1);
/* who plays */
await p.click('.lvedit [data-ew="gtrb"]');ok('an instrument rests in this row only',(await row(2)).cells.gtrb===0&&!(await row(1)).cells?.gtrb&&!await p.$('.lvc.f[data-r="2"][data-c="gtrb"]')&&!!await p.$('.lvc.f[data-r="1"][data-c="gtrb"]'));await p.click('.lvedit [data-ew="gtrb"]');
/* drums from the list */
await pick('drums','b:half');await play(2);ok('half-time in the chorus',await st(()=>__p16.drummer(0))===null&&await st(()=>JSON.stringify(__p16.partPat(0)))!==beat);
await play(1);ok('the verse keeps its drummer',await st(()=>__p16.drummer(0)?.n)===verse);
await pick('drums','off');ok('no drums = an empty box',!await p.$('.lvc.f[data-r="2"][data-c="drums"]'));await pick('drums','g:Punk + down-picked eighths');await play(2);ok('a basic groove is heard instead of the real drummer',await st(()=>__p16.drummer(0))===null&&!!await st(()=>__live.groove()));await pick('drums','');ok('back to the band',await st(()=>__p16.drummer(0)?.n)===verse);
/* own chords */
await ed('chown');await pick('cr0','9');await pick('cq0','min');let r=await row(2);ok('chords bar by bar',r.prog==='~own'&&r.own[0].r===9&&r.own[0].q==='min',JSON.stringify(r.own?.[0]));
await W(200);const ch=()=>st(()=>{const b=__live.base();return JSON.stringify(__live.chord(b))});ok('heard at once in the chorus',await ch()==='{"r":9,"q":"min"}',await ch());await ed('ch-');ok('one bar less',(await row(2)).own.length===r.own.length-1);await shot(2);
/* own steps */
await ed('draw');await W(700);let s=await S();const n=s.live.rows[2].loop;ok('a loop of its own',n!=null&&n!==cur&&s.cur===cur&&s.live.rows[2].dr==='l',JSON.stringify([n,cur,s.cur]));ok('the steps are in the editor',await p.isVisible('.lvedit [data-st="0:7"]'));await shot(3);
{const v0=s.loops[n][0][7];for(let i=v0;i<2;i++)await p.click('.lvedit [data-st="0:7"]')}await W(200);s=await S();ok('steps land in this part only',s.loops[n][0][7]>0&&JSON.stringify(s.loops[cur])===beat);
await play(1);ok('the verse plays the old beat while the steps are open',await st(()=>__p16.drummer(0)?.n)===verse&&await st(()=>__live.loop())===null);
await ed('done');s=await S();ok('Done: the app is back on its loop',s.cur===cur&&!s.live.edit&&JSON.stringify(s.pat)===beat&&!await p.$('.lvedit'));
await play(2);ok('the chorus plays its own steps',await st(()=>__live.loop())===n&&await st(()=>__p16.drummer(0))===null);
/* own melody */
await p.click('#liveUi [data-edrow="1"]');await ed('notes');await W(900);s=await S();const m=s.live.rows[1].mel;ok('the verse has its own loop for notes',m!=null&&m!==cur&&m!==n&&s.cur===m,JSON.stringify([m,s.cur]));
await st(()=>__notes.list()[1].go());await W(400);s=await S();ok('the lead stays out of the chorus, the drums stay as the band',s.live.rows[2].cells.harp===0&&s.live.rows[1].loop==null&&await p.$eval('.lvedit [data-ek="drums"]',e=>e.value)==='');ok('notes in the verse only',s.roll[m]?.harp?.length>3&&!s.roll[cur]?.harp?.length&&!s.roll[n]?.harp?.length);await shot(4);
await play(1);ok('the lead plays them, with the real drummer',await st(()=>__live.loop('harp'))===m&&await st(()=>__p16.drummer(0)?.n)===verse&&!await st(()=>__live.off('harp')));
await p.click('[data-tab=song]');await W(900);s=await S();ok('leaving Live closes the editor',s.cur===cur&&!s.live.edit);await p.click('[data-tab=live]');await W(400);ok('the box shows the melody',/♪/.test(await p.textContent('.lvc[data-r="1"][data-c="harp"]')));
/* a new genre never writes into a part's own beat */
await p.click('#liveUi [data-edrow="2"]');ok('its steps are there again',await p.isVisible('.lvedit [data-st="0:7"].v2'));await ed('notes');await W(500);await st(()=>__notes.close());const own=JSON.stringify((await S()).loops[n]);await p.selectOption('#preset','Rock').catch(()=>st(()=>{const e=document.getElementById('preset');e.value='Rock';e.dispatchEvent(new Event('change',{bubbles:true}))}));await W(1500);s=await S();{const g=await st(()=>__live.loop());ok('the verse follows the new genre',s.live.rows[1].loop==null&&s.live.rows[1].mel===m,g)}ok('the own beat survives a new genre',JSON.stringify(s.loops[n])===own&&s.genre==='Rock'&&s.cur===cur,s.genre+s.cur);
await p.keyboard.press('Escape');await W(200);if(await p.$('.lvedit'))await ed('done');await p.click('#liveUi .lvrh .lvsc');await p.keyboard.press('KeyC');ok('key C opens the editor',!!await p.$('.lvedit'));await p.keyboard.press('Escape');ok('Esc closes it, the music goes on',!await p.$('.lvedit')&&await st(()=>__p16.playing()));
console.log(`live-edit-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
