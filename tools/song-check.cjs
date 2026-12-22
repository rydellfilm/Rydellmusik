// "The groove leads the song" (src/workflow.js, secAt in src/main.js) in a real browser: off = a genre brings its own groove as before; on = the groove stays in every view,
// and a song made from it keeps the same drummer through intro, A, B, C and ending. node tools/song-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:3440,height:1300}});p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
p.setDefaultTimeout(6000);await p.goto(url);await p.waitForTimeout(4500);
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++},S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(window.__p16ideasApi.S()))),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const click=async(s,t=500)=>{await p.click(s);await p.waitForTimeout(t)},pick=async(id,v,t=1300)=>{await p.evaluate(([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[id,v]);await p.waitForTimeout(t)};
const G=['pat','kit','bpm','swing','rdrum','vol','dvol'],drummer=()=>p.evaluate(()=>__p16.drummer(0)?.n||null);
await click('[data-tab=workflow]',900);await click('[data-home=go]');const s0=await S(),d0=await drummer();
ok('starts off',!s0.glead&&await p.getAttribute('[data-w=glead]','aria-pressed')==='false');ok('a drummer plays',d0,d0);
/* off: the genre is in charge */
await pick('preset','Rock');let s=await S();ok('off: genre brings tempo',s.bpm!==s0.bpm,s.bpm);ok('off: genre brings its drummer',(await drummer())!==d0);
await pick('preset',s0.genre);s=await S();ok('back on '+s0.genre,s.bpm===s0.bpm&&(await drummer())===d0);
/* on: the groove stays, here and in the other views */
await click('[data-w=glead]');ok('on',(await S()).glead===true);const g0=await S();
await pick('preset','Rock');s=await S();ok('on: genre changed',s.genre==='Rock');ok('on: band changed',s.gmode!==g0.gmode);for(const k of G)ok('on: kept '+k,eq(s[k],g0[k]),String(JSON.stringify(s[k])).slice(0,60));ok('on: same drummer',(await drummer())===d0,await drummer());ok('on: still on',s.glead===true);
await p.evaluate(()=>document.querySelector('[data-tab=studio]')?.click());await p.waitForTimeout(400);
await pick('preset','Punk');s=await S();ok('other view: genre changed',s.genre==='Punk');for(const k of G)ok('other view: kept '+k,eq(s[k],g0[k]));ok('other view: same drummer',(await drummer())===d0);
await p.evaluate(()=>{const e=document.getElementById('style');e.value=[...e.options].find(o=>o.value&&o.value!==e.value).value;e.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(900);s=await S();for(const k of G)ok('style: kept '+k,eq(s[k],g0[k]));
await click('[data-tab=workflow]',700);await pick('preset',s0.genre);
/* a song from the groove */
await click('[data-w=mk]',800);s=await S();ok('parts',s.arr.map(x=>x.th).join('')==='AABABCBA',JSON.stringify(s.arr));ok('B and C got chords',s.thB&&s.thC&&s.thB!==s.prog,s.thB+'|'+s.thC);
ok('song on',s.song&&s.useArr&&await p.evaluate(()=>__p16.playing()));ok('chord pickers show B and C',await p.evaluate(()=>['B','C'].every(t=>document.querySelector(`.wf-song [data-px="#th${t}"]`).value)));
const starts=s.arr.reduce((a,x)=>[...a,a[a.length-1]+x.bars],[0]),ds=await p.evaluate(n=>[...Array(n)].map((_,i)=>__p16.drummer(i)?.n),starts[starts.length-1]);ok('same drummer in every bar',ds.every(x=>x===d0),[...new Set(ds)].join());
const at=(b,id)=>p.evaluate(([b,id])=>__p16.bandBar(b).ev[id]?.length||0,[b,id]),ch=b=>p.evaluate(b=>JSON.stringify(__p16.played(b)),b);
ok('intro: drums and bass',await at(1,'bass')>0&&await at(1,'gtr')===0);ok('chorus: comp',await at(starts[2]+1,'gtr')+await at(starts[2]+1,'key')+await at(starts[2]+1,'gtrb')>0);
const verse=await p.evaluate(([a,n])=>[...Array(n)].map((_,i)=>JSON.stringify(__p16.played(a+i))).join(),[starts[1],s.arr[1].bars]),ver2=await p.evaluate(([a,n])=>[...Array(n)].map((_,i)=>JSON.stringify(__p16.played(a+i))).join(),[starts[3],s.arr[3].bars]),cho=await p.evaluate(([a,n])=>[...Array(n)].map((_,i)=>JSON.stringify(__p16.played(a+i))).join(),[starts[2],s.arr[2].bars]);
ok('both verses share chords from bar one',verse===ver2);ok('chorus has other chords',verse!==cho);
/* change a part */
await click('[data-sup="1:comp"]');ok('comp rests in verse',await at(starts[1]+1,'gtr')===0&&(await S()).arr[1].off.includes('comp'));
await p.selectOption('[data-sbars="1"]','4');await p.waitForTimeout(300);ok('bars',(await S()).arr[1].bars===4);
await click('[data-smv="1:1"]');ok('move',(await S()).arr.map(x=>x.th).join('')==='ABAABCBA');
await p.selectOption('[data-sct="2"]','C');await p.waitForTimeout(300);ok('theme',(await S()).arr[2].th==='C'&&(await S()).arr[2].name==='Bridge');
await pick('preset','Rock',1500);s=await S();ok('genre keeps drummer in the song',(await drummer())===d0);ok('song survives genre',s.arr?.length===8,s.arr?.length);
await click('[data-w=addp]');s=await S();ok('add part before the ending',s.arr.length===9&&s.arr[7].th==='A'&&s.arr[8].name==='Outro');
/* where the groove comes from */
await click('[data-from=beat]',700);ok('my beat',(await S()).rdrum==='off'&&(await drummer())===null);await click('[data-from=real]',700);ok('real drummer',!!(await drummer()),await drummer());
/* off again */
await click('[data-w=glead]');await pick('preset','Punk');s=await S();ok('off again: genre in charge',!s.glead&&s.bpm!==g0.bpm&&(await drummer())!==d0,s.bpm);
if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
console.log(`song-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})();
