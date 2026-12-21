// Mixer > Choose drums in a real browser: a drum taken out goes silent while playing, one taken in plays, the grid's M and the mixer agree,
// the choice survives a reload, and a new genre brings its whole kit back. node tools/drum-choice-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:1600,height:950}});p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.goto(url);await p.waitForTimeout(4500);
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(window.__p16ideasApi.S())));
/* which drums are hit during ms milliseconds, read from their meters (a meter needs about 1.5 s to fall after the last hit) */
const heard=ms=>p.evaluate(ms=>new Promise(r=>{const H=new Set(),t0=performance.now();(function f(){document.querySelectorAll('#mixer .mxbridge [data-dk]').forEach(c=>{if(parseFloat(c.querySelector('[data-dkmeter]').style.getPropertyValue('--h'))>20)H.add(c.dataset.dk)});performance.now()-t0<ms?setTimeout(f,25):r([...H])})()}),ms);
const js=s=>p.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(x=>x.offsetParent);if(!e)throw Error('no '+s);e.click()},s);
const tick=async id=>{if(!await p.$('.dkchm'))await js('#mixer [data-dkchoose]');await js(`[data-dktick=${id}]`)};
const genre=async(g,off)=>{await p.evaluate(([g,off])=>{const e=document.getElementById('preset');e.value=g;e.dispatchEvent(new Event('change',{bubbles:true}));if(off){const r=document.getElementById('rdrum');r.value='off';r.dispatchEvent(new Event('change',{bubbles:true}))}},[g,off]);await p.waitForTimeout(1200)};
await p.evaluate(()=>{localStorage.setItem('pulse16mixview','bridge');localStorage.setItem('pulse16mixkitall','1')});await p.reload();await p.waitForTimeout(4500);
await p.keyboard.press('F2');await p.waitForTimeout(500);await js('[data-part="drums|kit"]');
for(const off of [false,true]){const n=off?'programmed beat':'real drummer';await genre('Rock',off);
 if(!await p.evaluate(()=>__p16.playing()))await p.evaluate(()=>document.getElementById('play').click());await p.waitForTimeout(1500);
 let h=await heard(5000);ok(n+': kick, snare play',h.includes('kick')&&h.includes('snare'),h.join());ok(n+': no shaker',!h.includes('sh'));
 await tick('snare');await tick('sh');await p.waitForTimeout(1700);h=await heard(5000);
 ok(n+': snare out',!h.includes('snare'),h.join());ok(n+': kick still in',h.includes('kick'));ok(n+': shaker in',h.includes('sh'),h.join());
 ok(n+': menu stays open',!!await p.$('.dkchm'));
 ok(n+': beat untouched',await p.evaluate(()=>{const s=window.__p16ideasApi.S();return JSON.stringify(s.pat)===s.beatSig}));
 ok(n+': grid M lit',await p.evaluate(()=>document.querySelector('#grid [data-m="1"]').classList.contains('on')));
 await p.evaluate(()=>document.querySelector('#grid [data-m="1"]').click());await p.waitForTimeout(1500);
 ok(n+': grid M puts it back in the mixer',await p.evaluate(()=>document.querySelector('#mixer .mxbridge [data-dkon=snare]').textContent==='On'));h=await heard(3500);ok(n+': snare back',h.includes('snare'),h.join());
 await tick('sh');await p.waitForTimeout(1700);h=await heard(2500);ok(n+': shaker out again',!h.includes('sh'),h.join())}
await tick('kick');await tick('cb');await p.waitForTimeout(700);
await p.reload();await p.waitForTimeout(4500);let s=await S();ok('choice survives a reload',s.dmx?.kick?.m&&s.dxt?.cb,JSON.stringify([s.dmx,s.dxt]));
await genre('Punk');s=await S();ok('a genre brings its own kit back',!s.dmx?.kick?.m&&!s.dxt?.cb,JSON.stringify([s.dmx,s.dxt]));
console.log(`drum choice: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e.message);process.exit(1)});
