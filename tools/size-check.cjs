// Size menu (window.__size in index.html): Normal, Small, Smallest for the whole app: page, mixer, Timeline, windows and menus; clicks land where you point.
// node tools/size-check.cjs http://localhost:5173/
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';
(async()=>{const b=await chromium.launch({args:['--mute-audio']});let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':x)};
 const open=async(stored,look='navy')=>{const c=await b.newContext({viewport:{width:1500,height:950}});await c.addInitScript(([s,l])=>{if(s&&!localStorage.getItem('pulse16size'))localStorage.setItem('pulse16size',s);if(!localStorage.getItem('pulse16ui'))localStorage.setItem('pulse16ui',JSON.stringify({look:l,look2:1,clean1:1}))},[stored,look]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(url);await ready(p);return p};
 const ready=async p=>{await p.waitForFunction(()=>window.__mixer&&window.__timeline&&document.querySelector('#menubar'),null,{timeout:60000});await p.waitForTimeout(800)};
 const pick=async(p,name)=>{await p.click('#menubar >> text="Size"');await p.click(`.mbpop [data-k] >> text="${name}"`);await p.waitForTimeout(250)};
 /* boxes as the screen shows them (Playwright measures outside the page's own code) */
 const box=async(p,s)=>{for(let i=0;;i++){const r=await p.locator(s).first().boundingBox();if(r||i>9)return r;await p.waitForTimeout(100)}} /* the Timeline draws itself again now and then */,near=(a,c,d=3)=>Math.abs(a-c)<=d;
 const run=async(z,name,look)=>{const T=`${name}${look?' in '+look:''}: `,p=await open(null,look),m0=(await box(p,'#menubar')).height;
  await p.evaluate(()=>{window.__same=1});await pick(p,name);
  ok(T+'the page follows, without loading again',near((await box(p,'#menubar')).height,m0*z,1.5)&&await p.evaluate(()=>window.__same===1));
  await p.click('#menubar >> text="Tools"');const mb=await box(p,'#menubar >> text="Tools"'),pop=await box(p,'.mbpop');ok(T+'a menu opens under its name',near(pop.x,mb.x,8)&&near(pop.y,mb.y+mb.height,8),JSON.stringify([mb,pop]));await p.keyboard.press('Escape');
  await p.evaluate(()=>document.getElementById('tlBtn').click());await p.waitForTimeout(700);
  const tl=await box(p,'#timeline');ok(T+'the Timeline stays inside the window',tl.x>=0&&tl.x+tl.width<=1500&&tl.y+tl.height<=950&&tl.width>1300,JSON.stringify(tl));
  const r=await box(p,'#timeline .tlrul'),g=await p.evaluate(()=>{const N=[...document.querySelectorAll('#timeline .tlrul *')].find(e=>e.textContent.trim()==='5');return !!N});
  const five=g?await box(p,'#timeline .tlrul >> text="5"'):null;if(five)await p.mouse.click(five.x+2,r.y+r.height/2);await p.waitForTimeout(400);
  const ph=await box(p,'#timeline .tlph');ok(T+'a click on bar 5 puts the cursor there',five&&ph&&near(ph.x,five.x,6),JSON.stringify([five,ph]));
  await p.evaluate(()=>document.getElementById('tlBtn').click());
  await p.evaluate(()=>window.__mixer.open());await p.waitForTimeout(700);const mx=await box(p,'#mixer');ok(T+'the mixer fits the window',mx.y>=0&&mx.y+mx.height<=951&&mx.height>850&&mx.x>=0&&mx.x+mx.width<=1500,JSON.stringify(mx));
  await p.evaluate(()=>window.__mixer.full?.(true,false));await p.evaluate(()=>window.__mixer.close?.());
  const keys=await p.evaluate(()=>{document.querySelector('#syKb').scrollIntoView({block:'center'});return !!document.querySelector('#syKb [data-m]')});await p.waitForTimeout(300);
  if(keys){const el=await p.evaluate(()=>{const k=[...document.querySelectorAll('#syKb [data-m]')][4],r=k.getBoundingClientRect();return document.elementFromPoint(r.left+r.width/2,r.bottom-6)?.closest('[data-m]')===k});ok(T+'the piano finds the key under the pointer',el)}
  await p.reload();await ready(p);ok(T+'remembered after loading again',await p.evaluate(()=>window.__size.get())===z);
  for(const w of [420,1000,1366,2560]){await p.setViewportSize({width:w,height:900});await p.waitForTimeout(200);const o=await p.evaluate(()=>{const c=document.querySelector('.case').getBoundingClientRect();return [c.left,c.right,innerWidth]});ok(T+`the page fits a ${w} px window`,o[0]>=0&&o[1]<=o[2]+1,o.join())}
  ok(T+'no errors on the page',!p.errs.length,p.errs.join(' | '));await p.context().close()};
 await Promise.all([run(1,'Normal'),run(.85,'Small'),run(.7,'Smallest')]);
 await Promise.all([run(.7,'Smallest','light'),(async()=>{const p=await open('.8');ok('the earlier Smallest (80 %) becomes the new one',await p.evaluate(()=>window.__size.get())===.7);
  await p.click('#menubar >> text="View"');ok('the size is chosen in one place only',!/Smallest/.test(await p.textContent('.mbpop')));await p.keyboard.press('Escape');
  await pick(p,'Normal');ok('Normal leaves no zoom behind',await p.evaluate(()=>getComputedStyle(document.documentElement).zoom)==='1')})()]);
 await b.close();console.log(bad?`size-check: ${bad} failed`:'size-check ok');process.exit(bad?1:0)})()
