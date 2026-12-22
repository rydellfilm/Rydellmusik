// The good start (START_GENRE in main.js): once per app, a copy of what was there first, own chords and loops kept, swap back and forth; and Hear in Workflow. node tools/start-check.cjs [url]
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;const ok=(n,c,x)=>{console.log(c?'ok  ':'FAIL',n,x??'');bad+=!c};
const S=p=>p.evaluate(()=>JSON.parse(JSON.stringify(__p16ideasApi.S())));const sum=s=>[s.genre,s.kit,s.bpm,s.snd.bass,s.loud,s.rdrum].join('|');
const U=process.argv[2]||'http://localhost:5173/';
/* old settings */
const c=await b.newContext({viewport:{width:1770,height:1000}}),p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto(U);await p.waitForTimeout(3500);let s=await S(p);ok('new app starts good',s.genre==='Blues shuffle'&&s.kit==='Rock studio kit (DRS)'&&s.snd.bass==='Upright'&&s.loud===4,sum(s));ok('nothing earlier on a new app',!(await p.evaluate(()=>__p16.earlier())));
const S0=null;const old={...s,genre:'Rock',preset:'Rock',kit:'Studio drums',bpm:77,myprogs:[{n:'Mine',p:[[0,0],[5,0]]}],pv:5,loud:0};old.loops=s.loops.map(l=>l.map(r=>r.slice()));old.loops[3][0][5]=2;
await p.evaluate(o=>{localStorage.clear();localStorage.setItem('pulse16',JSON.stringify(o));localStorage.setItem('pulse16mysounds','{"sounds":[1]}');localStorage.setItem('pulse16wf','{"lock":{"bass":1}}')},old);await p.goto(U);await p.waitForTimeout(3500);s=await S(p);
ok('old settings reset',s.genre==='Blues shuffle'&&s.bpm===108&&s.loops[3][0][5]===2,sum(s));ok("own chords kept",s.myprogs?.[0]?.n==='Mine');ok('My sounds untouched',await p.evaluate(()=>localStorage.pulse16mysounds==='{"sounds":[1]}'));ok('locks opened',!/bass/.test(await p.evaluate(()=>localStorage.pulse16wf||'')));
await p.evaluate(()=>{const e=document.getElementById('bpm');e.value=101;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(500);
await p.reload();await p.waitForTimeout(3000);s=await S(p);ok('only once',s.bpm===101,s.bpm);
await p.click('#menubar [data-mi="2"]');await p.click('.mbpop >> text=My earlier settings');await p.waitForTimeout(800);s=await S(p);ok('earlier back',s.bpm===77&&s.kit==='Studio drums'&&s.loops[3][0][5]===2,sum(s));
await p.reload();await p.waitForTimeout(3000);s=await S(p);ok('earlier stays after reload',s.bpm===77,sum(s));
await p.evaluate(()=>window.__tab('workflow'));await p.waitForTimeout(500);await p.click('[data-home=go]');await p.click('[data-w=more]');await p.click('[data-w=start]');await p.waitForTimeout(200);await p.click('[data-sf=old]');await p.waitForTimeout(800);s=await S(p);ok('swap again',s.bpm===101,sum(s));
const solos=()=>p.evaluate(()=>Object.entries(__p16ideasApi.S().mx||{}).filter(e=>e[1].solo).map(e=>e[0]).sort().join());
await p.click('.wf-comp [data-open=comp]');await p.click('[data-hear=groove]');await p.waitForTimeout(400);ok('hear drums',await solos()==='drums',await solos());await p.click('[data-hear=bass]');await p.waitForTimeout(300);ok('hear + bass',await solos()==='bass,drums',await solos());await p.click('[data-hear=comp]');await p.waitForTimeout(300);console.log(await solos());await p.click('[data-hear=""]');await p.waitForTimeout(300);ok('hear all',await solos()==='',await solos());
await p.click('[data-hear=bass]');await p.evaluate(()=>window.__tab('song'));await p.waitForTimeout(400);ok('leaving clears it',await solos()==='',await solos());
await p.evaluate(()=>window.__tab('workflow'));await p.click('[data-w=start]');await p.click('[data-sf=good]');await p.waitForTimeout(800);s=await S(p);ok('good start from menu',s.genre==='Blues shuffle'&&s.bpm===108);
ok('no errors',!er.length,er.slice(0,3).join());console.log(bad?'FAILED '+bad:'all ok');await b.close();process.exit(bad?1:0)})()
