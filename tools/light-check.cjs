// The "Light" look (src/light.css, src/light.js): panels open one by one and nothing gets lost, no heavy surfaces, other looks as before.
// node tools/light-check.cjs http://localhost:5173/
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';
(async()=>{const b=await chromium.launch({args:['--mute-audio']});let bad=0;const ok=(n,v,x='')=>{console.log(v?'ok  ':'FAIL',n,x);if(!v)bad++};
 const open=async look=>{const c=await b.newContext({viewport:{width:1500,height:950}});await c.addInitScript(l=>{if(!localStorage.getItem('pulse16ui'))localStorage.setItem('pulse16ui',JSON.stringify({look:l,look2:1,clean1:1}))},look);const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(url);await p.waitForFunction(()=>window.__light&&window.__mixer&&window.__search&&document.querySelector('#menubar'),null,{timeout:30000});await p.waitForTimeout(1200);return p};
 const vis=p=>p.evaluate(()=>[...document.querySelectorAll('.zwide>.mod[data-mod]')].filter(m=>m.offsetHeight).map(m=>m.dataset.mod).join());
 const [p,q]=await Promise.all([open('light'),open('navy')]);
 const all=await vis(q);ok('Vintage steel shows every panel, no row of tabs',all.split(',').length===8&&await q.evaluate(()=>!document.querySelector('.ltbar').offsetHeight),all);
 ok('Light starts with only the Keyboard open',await vis(p)==='kb',await vis(p));
 await p.click('[data-ltk=roll]');ok('a tab opens its panel',await vis(p)==='kb,roll',await vis(p));
 await p.click('[data-ltk=kb]');ok('and closes it',await vis(p)==='roll',await vis(p));
 await p.evaluate(()=>window.__win.show('ideas'));ok('View menu opens a panel',(await vis(p)).includes('ideas'));
 await p.evaluate(()=>document.getElementById('vdGo').click());ok('"Drum machine" in Drums opens it',(await vis(p)).includes('vdrum'));
 await p.evaluate(()=>document.querySelector('.zwide>[data-mod=roll] .zx').click());await p.waitForTimeout(50);
 ok('✕ hides a panel and its tab goes out',!(await vis(p)).includes('roll')&&await p.getAttribute('[data-ltk=roll]','aria-pressed')==='false');
 await p.click('[data-ltk=roll]');await p.waitForTimeout(100);ok('the tab brings it back after ✕',(await vis(p)).includes('roll'));
 await p.evaluate(()=>window.__search.open());await p.keyboard.type('Warp');await p.waitForTimeout(150);await p.keyboard.press('Enter');await p.waitForTimeout(400);ok('Find a setting opens a closed panel',(await vis(p)).includes('synth'),await vis(p));
 const before=await vis(p);await p.reload();await p.waitForFunction(()=>window.__light,null,{timeout:30000});await p.waitForTimeout(1000);ok('open panels are remembered',await vis(p)===before,await vis(p));
 await p.evaluate(()=>window.__mixer.open());await p.waitForTimeout(500);
 const heavy=await p.evaluate(()=>{const o=new Set();for(const e of document.querySelectorAll('.top,.mod,.pl,.chs,.btn,select,#mixer,#mixer .br,#mixer .mx')){if(!e.checkVisibility())continue;const c=getComputedStyle(e);if(/gradient|url/.test(c.backgroundImage)||/\d+px \d+px [1-9]\d*px/.test(c.boxShadow)||c.backdropFilter!=='none')o.add(e.tagName+'.'+e.className)}return [...o].slice(0,8)});ok('flat: no gradients, pictures or soft shadows on panels and buttons',!heavy.length,heavy.join(' | '));
 await p.evaluate(()=>document.querySelector('[data-skin=navy]').click());await p.waitForTimeout(200);ok('back to Vintage steel: every panel is there',(await vis(p))===all,await vis(p));
 ok('no errors on the page',!p.errs.length&&!q.errs.length,[...p.errs,...q.errs].join(' | '));
 await b.close();console.log(bad?`light-check: ${bad} failed`:'light-check ok');process.exit(bad?1:0)})()
