// Memory for sounds: parts that are off are not loaded, sounds left behind are let go, everything that plays is still heard, and a sound that was let go comes back.
// node tools/letgo-check.cjs [url]
const {chromium}=require('playwright');(async()=>{const url=process.argv[2]||'http://localhost:5173/';let bad=0;const ok=(n,c,x='')=>{console.log(c?'ok  ':'FAIL',n,x);if(!c)bad++};
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']}),c=await b.newContext({viewport:{width:1500,height:950}});await c.addInitScript(()=>localStorage.setItem('p16debug','1'));
/* the cloud reaches GitHub's raw files but not their mirrors */
const rt=async(r,u)=>{for(let i=0;i<3;i++)try{const x=await r.fetch({url:u});return r.fulfill({response:x,headers:{...x.headers(),'access-control-allow-origin':'*'}})}catch(e){}return r.abort()};
await c.route(/smpldsnds\.github\.io\//,r=>{const m=r.request().url().match(/github\.io\/([^/]+)\/(.*)/);return rt(r,`https://raw.githubusercontent.com/smpldsnds/${m[1]}/main/${m[2]}`)});
const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(url);await p.waitForTimeout(2500);
const set=g=>p.evaluate(g=>{const e=document.querySelector('#preset');e.value=g;e.dispatchEvent(new Event('change',{bubbles:true}))},g),loaded=()=>p.evaluate(()=>window.__p16rest.loaded());
const has=async(re,s=45)=>{for(let i=0;i<s*2;i++){if((await loaded()).some(k=>re.test(k)))return true;await p.waitForTimeout(500)}return false};
const heard=(ids,s)=>p.evaluate(async([ids,s])=>{const MX=window.__P16.MX,ac=__p16.ctx(),an={},lv={},B=new Float32Array(2048);for(const id of ids){const a=ac.createAnalyser();a.fftSize=2048;MX[id].out.connect(a);an[id]=a}
 const T=performance.now();while(performance.now()-T<s*1000&&ids.some(i=>!lv[i])){for(const id in an){an[id].getFloatTimeDomainData(B);let m=0;for(const x of B)m=Math.max(m,Math.abs(x));if(m>.004)lv[id]=1}await new Promise(r=>setTimeout(r,30))}return ids.filter(i=>!lv[i])},[ids,s]);
const rest=ms=>p.evaluate(ms=>{const o=[];for(let i=0;i<40;i++){const k=window.__p16rest(Date.now()+ms);if(!k)break;o.push(k)}return o},ms);
await p.evaluate(()=>{__p16.init();__p16.start()});await set('Reggae');
ok('the organ that plays is in',await has(/^pk:|^ep:/));await set('Rock');await p.waitForTimeout(6000);
ok('Rock: the piano is off and not loaded',!(await loaded()).some(k=>/piano/i.test(k)),(await loaded()).join(', '));
ok('Rock is heard',!(await heard(['drums','bass','gtr','gtrb'],25)).length);
let g=await rest(60e3);ok('a sound no part has any more goes',g.length>0,g.join(', '));ok('nothing in use goes',!g.some(k=>/bassround|scrunch|sclean/.test(k)));
await p.evaluate(()=>document.querySelector('#players [data-bo="ep"]').click());ok('the piano loads when it is switched on',await has(/^ep:Grand piano/));ok('and is heard',!(await heard(['ep'],25)).length);
await p.evaluate(()=>document.querySelector('#players [data-bo="ep"]').click());g=await rest(60e3);ok('switched off it stays a while',!g.includes('ep:Grand piano'));g=await rest(200e3);ok('then it goes',g.includes('ep:Grand piano'),g.join(', '));
ok('Rock still plays',!(await heard(['drums','bass','gtr','gtrb'],20)).length);
await set('Funk');ok('Funk is heard, the bass again',!(await heard(['drums','bass','gtr','ep','harp'],40)).length);
ok('no errors',!errs.length,errs.slice(0,2).join());await b.close();console.log(bad?`letgo-check: ${bad} failed`:'letgo-check ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)})
