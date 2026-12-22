// Every drop-down menu in the Workflow guide row and the top bar stays inside the window, from narrow to ultrawide. node tools/menu-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.setDefaultTimeout(6000);await p.setViewportSize({width:1770,height:1000});await p.goto(url);await p.waitForTimeout(4000);await p.click('[data-tab=workflow]');await p.click('[data-home=go]');await p.click('[data-w=more]');
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
for(const w of [420,760,1000,1200,1400,1600,1770,1920,2560,3440]){await p.setViewportSize({width:w,height:w<700?800:1000});await p.waitForTimeout(250);
 for(const [n,btn,pop] of [['Start from','[data-w=start]','[data-pop=start]'],['Layout','[data-w=lay]','[data-pop=lay]'],...await p.evaluate(()=>[...document.querySelectorAll('.vmenu')].map((m,i)=>{m.dataset.mi=i;return [m.querySelector('.vbtn')?.textContent.trim()||'menu',`.vmenu[data-mi="${i}"] .vbtn`,`.vmenu[data-mi="${i}"] > :not(.vbtn)`]}))]){
  if(!await p.isVisible(btn))continue;await p.evaluate(s=>document.querySelector(s).click(),btn);await p.waitForTimeout(120);
  const r=await p.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(x=>x.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect();return {l:Math.round(r.left),r:Math.round(r.right),w:document.documentElement.clientWidth,over:e.scrollWidth-e.clientWidth}},pop);
  ok(`${n} at ${w}`,r&&r.l>=0&&r.r<=r.w&&r.over<=1,JSON.stringify(r));if(process.env.SHOT&&n==='Start from'&&w===1400)await p.screenshot({path:process.env.SHOT});await p.keyboard.press('Escape');await p.evaluate(()=>document.body.click());await p.waitForTimeout(60)}}
console.log(`menu-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})();
