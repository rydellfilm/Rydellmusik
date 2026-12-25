/* Buttons in line: lists neighbouring controls in a row whose centres differ by more than 3 px or heights by more than 4 px.
   Run with the dev server on :5173: node tools/align-check.cjs [width]. Controls in different cards side by side can show up too; judge by eye. */
const {chromium}=require('playwright');
const W=+process.argv[2]||1770;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:W,height:1000}});
await p.addInitScript(()=>{localStorage.setItem('pulse16ui',JSON.stringify({look:'navy'}))});
await p.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});await p.waitForTimeout(6000);
const all={};
for(const k of ['workflow','studio','song','rec','sampler','live','voice','flow']){await p.evaluate(k=>window.__tab(k),k);await p.waitForTimeout(800);
 all[k]=await p.evaluate(()=>{const vis=e=>{const r=e.getBoundingClientRect();if(r.width<8||r.height<8)return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&!e.closest('[hidden],details:not([open])>:not(summary)')};
  const ctl=[...document.querySelectorAll('button.btn,select,input[type=number],input[type=text]')].filter(vis).filter(e=>!e.closest('#menubar,.mbpop,nav.tabs,.sy-kb,.dgrid,.cell,.vd-grid,.lvcell,.smpad'));
  // group controls by nearest common row container: parent chain up to 3 levels, line = overlapping vertical span within the same panel
  const items=ctl.map(e=>{const r=e.getBoundingClientRect();const m=e.closest('[data-mod],.mod,.win,#mixer,.zc');return {e,r,m,cy:r.top+r.height/2,h:r.height,txt:(e.tagName==='SELECT'?'['+(e.selectedOptions[0]?.text||'')+']':e.textContent.trim()).slice(0,24)||e.id}});
  const issues=[];
  const byM=new Map();items.forEach(i=>{if(!byM.has(i.m))byM.set(i.m,[]);byM.get(i.m).push(i)});
  for(const [m,L] of byM){L.sort((a,b)=>a.r.left-b.r.left);
   for(let i=0;i<L.length;i++)for(let j=0;j<L.length;j++){if(i===j)continue;const a=L[i],c=L[j];
    // neighbours on the same line: horizontally adjacent (gap<40) and vertical overlap > 40%
    const gap=c.r.left-a.r.right;if(gap<0||gap>120)continue;const ov=Math.min(a.r.bottom,c.r.bottom)-Math.max(a.r.top,c.r.top);if(ov<Math.min(a.h,c.h)*.4)continue;
    const dc=Math.abs(a.cy-c.cy),dh=Math.abs(a.h-c.h);
    if(dc>3||dh>4)issues.push({mod:(m?.dataset?.mod||m?.id||m?.className||'').toString().slice(0,20),a:a.txt,b:c.txt,dc:Math.round(dc),dh:Math.round(dh),y:Math.round(a.r.top+scrollY)});}}
  return issues});
}
for(const k in all){console.log(k,all[k].length);for(const i of all[k])console.log('  ',i.mod,'|',i.a,'<>',i.b,'centre',i.dc,'height',i.dh,'y',i.y)}await b.close()})();
