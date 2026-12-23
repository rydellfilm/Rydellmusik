// Live always says how to start, or why it is silent, with one button that helps (status and nowAct in src/live.js), and Play always starts something.
// node tools/live-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1770,height:1000}});p.setDefaultTimeout(6000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.goto(url);await p.waitForTimeout(4000);
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++},W=t=>p.waitForTimeout(t),now=()=>p.$eval('#lvNow',e=>e.innerText.replace(/\s+/g,' ')),go=()=>p.click('#lvNow .lvgo'),
 says=async(n,re)=>{for(let i=0;i<25;i++){if(re.test(await now()))break;await W(200)}const t=await now();ok(n,re.test(t),t)},hears=id=>p.evaluate(id=>!__live.off(id),id),st=f=>p.evaluate(f);
await p.click('[data-tab=workflow]');await p.click('[data-home=go]');await p.click('[data-tab=live]');await st(()=>{__p16ideasApi.S().bpm=200});
await says('stopped: how to start',/stopped.*Press the button/);ok('the start button is in view',await p.$eval('#lvNow .lvgo',e=>{const r=e.getBoundingClientRect();return r.top>0&&r.bottom<innerHeight}));
await p.click('#lvMore');await p.click('#lvOn');await says('Live on alone: still how to start',/Start the band/);
if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-1.png'});
await go();await says('one press plays',/Now playing: Intro/);ok('drums and bass play',await hears('drums')&&await hears('bass'));
await p.click('#liveUi [data-scene="4"]');await says('Breakdown',/playing: Breakdown/);ok('Breakdown in Blues has a guitar too',await hears('gtr')&&!await hears('drums'));
await p.click('#lvStopAll');await says('all clips stopped',/every clip is stopped/);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-2.png'});
await go();await says('plays again',/playing: Breakdown/);await p.click('#liveUi [data-scene="1"]');await says('Verse',/playing: Verse/);
await p.click('#liveUi [data-act="solo:L1"]');await says('solo on an empty loop',/solo \(S\) is on for Loop 1/);await go();await says('solo off',/playing: Verse/);
await st(()=>{const e=document.getElementById('master');e.value=0;e.dispatchEvent(new Event('input',{bubbles:true}))});await says('main volume 0',/main volume is at 0/);await go();await says('volume back',/playing: Verse/);
await st(()=>{const s=__p16ideasApi.S();s.mx={...s.mx,gtr:{...(s.mx?.gtr||{}),solo:true}}});await W(300);ok('a soloed part that plays is no fault',/playing: Verse/.test(await now()),await now());
await p.click('#liveUi .lvst[data-stop="gtr"]');await says('solo from the mixer on a stopped part',/Rhythm guitar is soloed in the mixer/);await go();await says('that solo off',/playing: Verse/);ok('cleared',!await st(()=>__p16ideasApi.S().mx.gtr?.solo));
/* Play starts the part from its first bar, and an instrument that is gone does not leave Live silent */
await W(3000);await p.click('#lvPlay');await says('stopped again',/stopped/);await p.keyboard.press('Space');await W(700);ok('the bar count starts at 1',/bar 1\.[1-4]/.test(await p.textContent('#lvPos')),await p.textContent('#lvPos'));
await st(()=>{const s=__p16ideasApi.S();s.bon.ep=false});await W(200);await st(()=>{__p16ideasApi.S().bon.ep=true});await W(2600);ok('an instrument switched on while it plays joins in',await hears('ep'));
await p.click('#lvOn');await says('Live off while it plays',/plays as usual/);await go();await says('into the grid',/Now playing/);
await p.click('#lvPlay');await says('stopped',/The music is stopped/);
/* every row shows the key that starts it, also one taught with Learn */
const caps=()=>p.$$eval('#liveUi .lvsc',b=>b.map(x=>x.querySelector('.lvkey')?.textContent||''));ok('rows show 1, 2, 3...',(await caps()).slice(0,6).join()==='1,2,3,4,5,6',(await caps()).join());
await p.click('#lvLearn');await p.click('#liveUi [data-scene="2"]');await p.keyboard.press('KeyQ');await p.click('#lvLearn');ok('a taught key is shown',(await caps())[2]==='Q',(await caps()).join());
await p.click('#lvLearn');await p.click('#liveUi [data-scene="3"]');await p.keyboard.press('Digit1');await p.click('#lvLearn');ok('a number that moved is shown on its new row only',(await caps())[3]==='1'&&(await caps())[0]==='',(await caps()).join());
await p.keyboard.press('KeyQ');await says('and it starts the row',/playing: Chorus/);if(process.env.SHOT)await (await p.$('#lvGrid')).screenshot({path:process.env.SHOT+'-3.png'});
await p.click('#lvMapClr');ok('Clear all brings the numbers back',(await caps())[0]==='1');await p.click('#lvPlay');
console.log(`live-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
