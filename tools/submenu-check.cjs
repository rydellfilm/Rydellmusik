// Instrument lists open with a submenu per category, everywhere they appear, and choosing there works like choosing in the ordinary list.
// node tools/submenu-check.cjs [url]   (SHOT=dir saves pictures)
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1770,height:1000},deviceScaleFactor:process.env.SHOT?2:1});p.setDefaultTimeout(6000);
const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(url);await p.waitForTimeout(3500);
const menu=()=>p.evaluate(()=>{const c=[...document.querySelectorAll('#submenu:popover-open .smc')].filter(e=>getComputedStyle(e).visibility!=='hidden');return {n:c.length,rows:c.map(e=>e.querySelectorAll('[data-i]').length),out:c.some(e=>{const r=e.getBoundingClientRect();return r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1}),top:c.every(e=>{const r=e.getBoundingClientRect();return !!document.elementFromPoint(r.left+r.width/2,r.top+12)?.closest('#submenu')})}});
const press=async q=>{const l=p.locator(q+':visible').first();await l.evaluate(e=>e.scrollIntoView({block:innerWidth<560?'end':'center'}));await p.waitForTimeout(80);const r=await l.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,width:r.width,height:r.height}});await p.mouse.click(r.x+r.width/2,r.y+r.height/2);await p.waitForTimeout(80)};
const row=(lv,t)=>p.locator('#submenu .smc').nth(lv).locator('[data-i]').filter({has:p.locator(`span:text-is("${t}")`)});
const shot=async n=>{if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/${n}.png`})};
/* every picker the page has, wherever it is: the menu holds exactly the sounds of the list, in no category longer than 40 */
const all=await p.evaluate(async()=>{const m=await import('/src/submenu.js').catch(()=>null);if(!m)return null;const out=[];for(const s of document.querySelectorAll('select[id^="snd-"],#kit,#dkit,#lead2,#syKbInst,select[data-sti],select[data-lvsnd],select[data-stks],#jdUp,#jdLo,select[data-ptone]')){const v=[],big=[];const w=(L,t)=>{if(L.length>40)big.push(t+':'+L.length);L.forEach(n=>n.sub?w(n.sub,n.t):v.push(n.v))};w(m.treeOf(s),'top');const a=[...s.options].map(o=>o.value).sort().join('|');out.push({id:s.id||JSON.stringify({...s.dataset}),same:a===v.sort().join('|'),big})}return out});
if(all)for(const a of all){ok('same sounds '+a.id,a.same);ok('short lists '+a.id,!a.big.length,a.big.join())}
/* band card */
await p.evaluate(()=>window.__tab('flow'));await p.evaluate(()=>window.__tab('band'));await p.waitForTimeout(400);
const tabs=await p.evaluate(()=>[...document.querySelectorAll('nav.tabs [data-tab]')].map(x=>x.dataset.tab));
const seen=async q=>{for(const t of tabs){await p.evaluate(k=>window.__tab(k),t);await p.waitForTimeout(150);if(await p.locator(q+':visible').count())return t}return null};
ok('band card shown',await seen('#snd-gtr'));
await p.evaluate(()=>{window._ev=[];document.addEventListener('input',e=>window._ev.push(e.target.id+'='+e.target.value),true)});
await press('#snd-gtr');let m=await menu();ok('band: categories and the current one open',m.n===2&&!m.out&&m.top,JSON.stringify(m));ok('band: short first list',m.rows[0]<25);await shot('bandkort');
await row(0,'Strings').hover();await p.waitForTimeout(250);await row(1,'Banjo').click();await p.waitForTimeout(200);
ok('band: picked',await p.evaluate(()=>document.querySelector('#snd-gtr').selectedOptions[0].textContent==='Banjo'));ok('band: one change',await p.evaluate(()=>window._ev.filter(x=>x.startsWith('snd-gtr=')).length===1),JSON.stringify(await p.evaluate(()=>window._ev)));ok('band: closed',!(await menu()).n);
/* closes without choosing */
await press('#snd-gtr');await p.keyboard.press('Escape');ok('Esc closes',!(await menu()).n);
await press('#snd-gtr');await press('#snd-gtr');ok('a second press closes',!(await menu()).n);
await press('#snd-gtr');await p.mouse.click(5,500);ok('a press outside closes',!(await menu()).n);
ok('still the same sound',await p.evaluate(()=>document.querySelector('#snd-gtr').selectedOptions[0].textContent==='Banjo'));
/* keys: type a name, Enter */
await press('#snd-gtr');await p.keyboard.type('nylon',{delay:30});await p.keyboard.press('Enter');await p.waitForTimeout(150);ok('typing finds a sound',await p.evaluate(()=>document.querySelector('#snd-gtr').selectedOptions[0].textContent==='Nylon'));
await p.focus('#snd-gtr');await p.keyboard.press('Alt+ArrowDown');for(const k of ['ArrowLeft','Home','ArrowRight','ArrowDown'])await p.keyboard.press(k);ok('arrows move into a submenu',await p.evaluate(()=>!!document.querySelector('#submenu .smc:nth-child(2) .hot')));await p.keyboard.press('Escape');
/* other places */
for(const [n,q] of [['keyboard','#syKbInst'],['kit','#kit'],['drum editor kit','#dkit'],['parts grid','select[data-sti="bass"]'],['Live','select[data-lvsnd="gtr"]'],['synth track','select[data-stks="0"]'],['Workflow','select[data-px="#snd-bass"]']]){
 if(n==='Workflow'){await p.evaluate(()=>window.__tab('workflow'));await p.waitForTimeout(200);const go=p.locator('[data-home=go]');if(await go.isVisible().catch(()=>false))await go.click();await p.waitForTimeout(300);await p.click('[data-w=next]');await p.waitForTimeout(400)}
 else if(!await seen(q)){ok(n+' shown',false);continue}
 await press(q);m=await menu();ok(n+': submenus',m.n>=1&&!m.out&&m.top,JSON.stringify(m));await shot(n.replace(/ /g,'-'));await p.keyboard.press('Escape')}
/* Workflow choice reaches the band */
await press('select[data-px="#snd-bass"]');await p.keyboard.type('grand',{delay:30});await p.keyboard.press('Enter');await p.waitForTimeout(600);ok('Workflow choice reaches the band',await p.evaluate(()=>document.querySelector('#snd-bass').selectedOptions[0].textContent==='Grand piano'),await p.evaluate(()=>document.querySelector('#snd-bass').value));
/* mixer strip, over the mixer window and in full screen */
await p.keyboard.press('Escape');await p.keyboard.press('F2');await p.waitForTimeout(600);await p.evaluate(()=>document.querySelector('#mixer [data-view=mix],#mixer [data-setview=mix]')?.click());await p.waitForTimeout(400);
await press('#mixer .mxsnd select[data-snd="gtr"]');m=await menu();ok('mixer: on top',m.n===2&&!m.out&&m.top,JSON.stringify(m));await shot('mixer');
await p.keyboard.type('ukulele',{delay:30});await p.keyboard.press('Enter');await p.waitForTimeout(500);ok('mixer choice reaches the band',await p.evaluate(()=>document.querySelector('#snd-gtr').selectedOptions[0].textContent==='Ukulele'));
await p.keyboard.press('Shift+F2');await p.waitForTimeout(700);await press('#mixer .mxsnd select[data-snd="gtr"]');m=await menu();ok('mixer full screen: on top',m.n===2&&!m.out&&m.top,JSON.stringify(m)+await p.evaluate(()=>!!document.fullscreenElement));await p.keyboard.press('Escape');
await p.evaluate(()=>document.exitFullscreen?.().catch(()=>{}));await p.keyboard.press('Escape');
/* narrow window: the submenu takes the place of the list, with a way back */
await p.reload();await p.waitForTimeout(3000);await p.setViewportSize({width:420,height:800});await p.waitForTimeout(300);await seen('#snd-gtr');
await press('#snd-gtr');m=await menu();ok('narrow: one list',m.n===1&&!m.out,JSON.stringify(m));await row(0,'Strings').click();m=await menu();ok('narrow: submenu replaces it',m.n===1&&!m.out,JSON.stringify(m));await shot('smal');await p.locator('#submenu .smb').click();m=await menu();ok('narrow: back',m.n===1&&m.rows[0]>10,JSON.stringify(m));
ok('no page errors',!errs.length,errs.slice(0,3).join(' | '));
console.log(`submenu-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
