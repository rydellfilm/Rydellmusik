// Switching between the beats in Workflow step 1 while it plays (Dary, Dec 31): the new one is heard at once, in the middle of the bar, nothing of the old one
// plays on beside it, and the recorded tempo in the list is not mistaken for the song's tempo. node tools/drummer-switch-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1770,height:1000}});p.setDefaultTimeout(6000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.goto(url);await p.waitForTimeout(4500);
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++},W=t=>p.waitForTimeout(t),S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(__p16.state())));
await p.click('[data-tab=workflow]');await p.click('[data-home=go]');await W(300);
await p.evaluate(()=>{const e=document.getElementById('preset');e.value='Post-punk';e.dispatchEvent(new Event('change',{bubbles:true}))});await W(700);
const row=id=>p.$eval(`[data-try=groove][data-id="${id}"]`,e=>({l:e.querySelector('span').firstChild.textContent,sub:e.querySelector('em')?.textContent||'',s:e.querySelector('small').textContent,on:e.classList.contains('on')}));
await p.evaluate(()=>{const s=__p16ideasApi.S();s.dfill='off';s.dvar='off';s.human=0});
/* names and tempo */
const bpm=(await S()).bpm;let r=await row('d:2');ok('no loose BPM in the name',!/\d BPM/.test(r.l),r.l);ok('recorded at, plays at',r.sub===`recorded at 145 BPM, plays at ${bpm}`,r.sub);
r=await row('d:auto');ok('auto says who plays',/Drummer 1, punk/.test(r.l),r.l);
/* (the first 8 steps are left out: while the app is busy with the click it places notes up to .7 s ahead) */
/* click Try in the middle of a bar and compare every hit after it with the chosen performance (null = the programmed beat: none of the old drummer's off-grid hits) */
const sw=id=>p.evaluate(id=>new Promise(done=>{const A=__p16ideasApi;if(!A.playing())A.start();let st=0,t0=0,T=null,last=-1,n=0;const H=[],seen=new Set(),ph=[],sd=60/__p16.bpm()/4*1000,iv=setInterval(()=>{const now=performance.now(),q=__p16.pos();if(!q)return;
  if(q.step!==last){last=q.step;if(q.step>=0)ph.push(now-(q.bar*16+q.step)*sd)}
  if(!st&&q.step===6&&ph.length>5){st=1;t0=now;document.querySelector(`[data-try=groove][data-id="${id}"]`).click();ph.length=0}
  if(st)__p16.dhit().forEach((h,i)=>{if(h&&h.t>t0&&!seen.has(i+':'+h.t)){seen.add(i+':'+h.t);H.push([i,h.t])}});
  if(st&&now-t0>3000){clearInterval(iv);const z=Math.min(...ph),G=__p16.drummer(0),q0=(t0-z)/sd;
   const all=H.map(([i,t])=>[i,(t-z)/sd]),want=[];for(let b=Math.floor(q0/16)-1;b<Math.floor(q0/16)+4;b++)if(G)for(const [x,i] of G.bars[((b%16)+16)%16])want.push([i,b*16+x/25]);else __p16.partPat(b).forEach((R,i)=>R.forEach((v,s)=>v&&want.push([i,b*16+s])));
   const end=q0+3000/sd-1,near=(a,L)=>L.some(w=>w[0]===a[0]&&Math.abs(w[1]-a[1])<.6),late=all.filter(a=>a[1]>q0+8&&a[1]<end);
   const first=all.filter(a=>a[1]>q0+2.6);done({n:late.length,wrong:late.filter(a=>!near(a,want)).length,missed:want.filter(w=>w[1]>q0+8&&w[1]<end&&!near(w,all)).length,want:want.filter(w=>w[1]>q0+8&&w[1]<end).length,firstBar:first.filter(a=>a[1]<16*Math.ceil(q0/16)).length,name:G?.n||'beat',w:late.filter(a=>!near(a,want)).slice(0,6).map(a=>[a[0],+(a[1]%16).toFixed(1),Math.floor(a[1]/16)]),q:+q0.toFixed(1)})}},4)}),id);
for(const [id,n] of [['d:0','Drummer 1'],['d:1','Drummer 5'],['d:2','Drummer 7'],['b:half','beat'],['d:2','Drummer 7']]){const R=await sw(id);
 ok(`${id}: the right one is chosen`,R.name.startsWith(n),R.name);ok(`${id}: heard before the bar is over`,R.firstBar>0,JSON.stringify(R));ok(`${id}: nothing left of the old one`,R.n>8&&R.wrong<=1,JSON.stringify(R));ok(`${id}: the whole new one`,R.missed<=R.want*.15,JSON.stringify(R));
 ok(`${id}: the tempo stays`,(await S()).bpm===bpm);if(process.env.LOG)console.log(id,JSON.stringify(R))}
/* a new song: Hear follows the step, and another genre for the drums does not bring the band in */
const hearOn=()=>p.$$eval('[data-hear].on',l=>l.map(e=>e.dataset.hear).join()),solos=async()=>{const m=(await S()).mx||{};return Object.keys(m).filter(k=>m[k]?.solo).join()},parts=async()=>{const s=await S();return Object.keys(s.bon).filter(k=>s.bon[k]).join()},click=async(s,t=350)=>{await p.click(s);await W(t)};
await p.evaluate(()=>window.__wfBuild());await W(400);ok('Hear stands on Drums',await hearOn()==='groove'&&await solos()==='drums',await hearOn()+' '+await solos());
const genre=async v=>{await p.evaluate(v=>{const e=document.getElementById('pgroup'),g=document.getElementById('pgenre');e.value=v[0];e.dispatchEvent(new Event('change'));g.value=v[1];g.dispatchEvent(new Event('change'))},v);await W(500)};
for(const g of [['Blues','Slow blues'],['Blues','Chicago shuffle'],['Band','Rock'],['Band','Post-punk']]){await genre(g);ok(g[1]+': only the drums',(await S()).genre===g[1]&&await parts()===''&&await hearOn()==='groove',await parts()+' '+(await S()).genre);const h=await p.evaluate(()=>__p16.dhit().filter(Boolean).length);ok(g[1]+': the drums play',h>0&&(await S()).dmute===false)}
await click('[data-w=next]');ok('step 2: + Bass',await hearOn()==='bass');await p.$eval('[data-try=bass]',e=>e.click());await W(400);ok('the bass you try is heard',/bass/.test(await parts())&&/bass/.test(await solos()),await parts()+' '+await solos());
await click('[data-w=next]');ok('step 3: + Comp',await hearOn()==='comp');await click('[data-w=next]');ok('step 4: everything',await hearOn()===''&&await solos()==='',await solos());
for(let i=0;i<3;i++)await click('[data-w=prev]',150);await click('[data-hear=""]',200);ok('All by hand stays',await solos()==='');await p.evaluate(()=>window.__tab('song'));await W(300);ok('no solo left in other views',await solos()==='');await p.evaluate(()=>window.__tab('workflow'));await W(300);
await p.evaluate(()=>{document.querySelectorAll('[data-lock][aria-pressed=true]').forEach(b=>b.click())});await W(200);
/* the tempo in the list follows the slider */
await p.evaluate(()=>{const e=document.getElementById('bpm');e.value=120;for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))});await W(400);r=await row('d:2');ok('plays at follows the tempo',/plays at 120$/.test(r.sub),r.sub);ok('and is marked as playing',r.on&&r.s==='playing',r.s);
if(process.env.SHOT){await p.$eval('[data-list=groove]',e=>e.scrollTop=0);await p.screenshot({path:process.env.SHOT})}
/* a drum loop that plays instead of the beat gives way to a beat you try */
await p.evaluate(()=>{__p16.state().dloop='x';__p16.state().dloopBeat=false});await p.$eval('[data-try=groove][data-id="d:1"]',e=>e.click());await W(300);ok('a drum loop gives way',!(await S()).dloop);
/* a song part with drums of its own says so */
await p.evaluate(()=>{const s=__p16ideasApi.S();s.arr=[{name:'V',loop:0,bars:4,dr:'r:0'}];s.song=s.useArr=true});await p.$eval('[data-try=groove][data-id="d:2"]',e=>e.click());await W(300);ok('says that the part has its own drums',/has its own drums/.test(await p.textContent('.wf-guide')));
console.log(`drummer-switch-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
