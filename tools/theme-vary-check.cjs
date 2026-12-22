// Themes > Each instrument (src/thvary.js) in a real browser: one part can change more, less or not at all between A, B and C while the rest of the band
// stays as it was, every choice keeps to straight beats, and it is heard while playing. node tools/theme-vary-check.cjs [url] [screenshot folder]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/',shots=process.argv[3];let bad=0,good=0,s;
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:1600,height:1000}});p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.goto(url);await p.waitForTimeout(4500);
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
const set=(sel,v)=>p.evaluate(([s,v])=>{const e=document.querySelector(s);if(!e)throw Error('no '+s);e.value=v;if(e.value!==v)throw Error(s+' has no '+v);e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,v]);
const genre=async g=>{await set('#preset',g);await p.waitForTimeout(500)};
const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(window.__p16ideasApi.S())));
/* one bar of each theme: steps and notes per part */
const bars=()=>p.evaluate(()=>{const n=window.__p16ideasApi.prog().length,o={};for(let i=0;i<n;i++){const t=window.__p16theme(i);if(t.i===1)o[t.t]=Object.fromEntries(Object.entries(__p16.bandBar(i).ev).map(([k,v])=>[k,v.map(e=>[+e.s.toFixed(2),e.n.join('/'),+e.d.toFixed(1),+e.v.toFixed(2)])]))}return o});
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),steps=l=>l.map(e=>e[0]).join(' ');
const PART=process.env.PART;if(PART!=='play'){
for(const g of ['Blues shuffle','Rock','Punk','Funk','Reggae','March','Slow waltz','Bossa nova','Trap']){await genre(g);await p.evaluate(()=>{const s=window.__p16ideasApi.S();s.bon.gtr=s.bon.ep=s.bon.bass=true;s.band=true;document.querySelector('[data-form="A+B+C"]').click()});await set('#thB',(await S()).prog);await set('#thC',(await S()).prog);await set('[data-tiv="*"]','');
 const n=await bars();ok(g+': three themes',n.A&&n.B&&n.C);const bl=/waltz/i.test(g)?12:16;
 for(const id of ['bass','gtr','ep']){const oth=['bass','gtr','ep'].filter(x=>x!==id);
  for(const v of ['little','lot']){await set(`[data-tiv="${id}"]`,v);const c=await bars();
   ok(`${g} ${id} ${v}: A untouched`,eq(steps(c.A[id]),steps(n.A[id])));for(const o of oth)ok(`${g} ${id} ${v}: ${o} untouched`,eq(steps(c.B[o]),steps(n.B[o])));
   if(n.A[id].length){ok(`${g} ${id} ${v}: B differs from A`,!eq(c.B[id],c.A[id]),steps(c.B[id]));ok(`${g} ${id} ${v}: C differs from A`,!eq(c.C[id],c.A[id]),steps(c.C[id]));ok(`${g} ${id} ${v}: B is not busier than C`,c.B[id].length<=c.C[id].length,c.B[id].length+' '+c.C[id].length)}
   if(v==='little'){const was=new Set(n.C[id].map(e=>e[0]));for(const [s] of c.C[id])ok(`${g} ${id}: more stays on eighths`,was.has(s)||s%2===0||Math.abs(s%4-8/3)<.02,s)}
   if(v==='little')for(const t of 'ABC')for(const [s,,d] of c[t][id])ok(`${g} ${id} ${v}: inside the bar`,s>=0&&s<bl&&s+d<=bl+.6||n[t][id].some(e=>e[0]===s),[t,s,d].join());
   if(process.env.V)console.log(g,id,v,'| A',steps(c.A[id]),'| B',steps(c.B[id]),'| C',steps(c.C[id]))}
  await set(`[data-tiv="${id}"]`,'')}
 ok(g+': back to the band leaves nothing behind',!(await S()).thi)}
/* not at all: the band goes to chorus in B, the bass does not */
await genre('Rock');await p.evaluate(()=>document.querySelector('[data-form="A+B"]').click());await set('#thB',(await S()).prog);await set('#bmode','style');await set('#thvB','5');let q=await bars();ok('the band varies the bass in B',!eq(steps(q.A.bass),steps(q.B.bass)));
await set('[data-tiv=bass]','same');q=await bars();ok('not at all: bass in B as in A',eq(steps(q.A.bass),steps(q.B.bass)),steps(q.A.bass)+' / '+steps(q.B.bass));await set('#thvB','');
/* own choices, by the lists */
await p.evaluate(()=>document.querySelector('[data-tix=gtr]').click());await set('[data-tip="gtr:B"]','ring');s=await S();ok('own choice saved',s.thi.gtr.v==='own'&&s.thi.gtr.c.B.p==='ring',JSON.stringify(s.thi));
q=await bars();ok('guitar rings in B',steps(q.B.gtr)==='0',steps(q.B.gtr));ok('gmode itself unchanged',(await S()).gmode===s.gmode);
await set('[data-tia="gtr:B"]','off');q=await bars();ok('guitar rests in B',!q.B.gtr.length&&q.A.gtr.length);
}
if(PART!=='notes'){await genre('Rock');await p.evaluate(()=>document.querySelector('[data-form="A+B"]').click());
await p.evaluate(()=>{const s=window.__p16ideasApi.S();s.roll=s.roll||{};s.roll[s.cur]={...(s.roll[s.cur]||{}),ep:[0,2,4,6,8,10,12,14].flatMap(x=>[0,1,2,3].map(b=>({s:b*16+x,m:60,d:2,v:.7})))}});
/* heard while playing: only B loops, the bass is switched to rest and back, then the drums */
const lvl=(id,ms)=>p.evaluate(([id,ms])=>new Promise(r=>{const c=__p16.ctx(),a=c.createAnalyser(),src=id==='drums'?document.querySelector('x'):null;a.fftSize=8192;__p16.master().connect(a);const d=new Float32Array(8192);let m=0;const t0=performance.now(),i=setInterval(()=>{a.getFloatTimeDomainData(d);for(const v of d)m=Math.max(m,Math.abs(v));if(performance.now()-t0>ms){clearInterval(i);__p16.master().disconnect(a);r(+(20*Math.log10(m+1e-9)).toFixed(1))}},80)}),[id,ms]);
const rl=()=>p.evaluate(()=>{const s=window.__p16ideasApi.S(),L=[];for(let i=0;i<window.__p16ideasApi.prog().length;i++)L.push(window.__p16theme(i).t+(__p16.thRoll('ep',s.roll[s.cur].ep,i)?.length??'-'));return [...new Set(L)].join()});
ok('drawn part: as drawn',await rl()==='A-,B-',await rl());await p.evaluate(()=>{const s=window.__p16ideasApi.S();s.bon.ep=true;s.thi={ep:{v:'little'}}});ok('drawn part: thinned out in B',await rl()==='A-,B2',await rl());
await set('[data-tiv="*"]','');await p.evaluate(()=>{const s=window.__p16ideasApi.S();if(s.roll?.[s.cur])delete s.roll[s.cur].ep;for(const k in s.bon)s.bon[k]=k==='bass'});
for(const real of [true,false]){const n=real?'real drummer':'written beat';await set('#rdrum',real?'auto':'off');await p.evaluate(()=>{if(!__p16.playing())document.getElementById('play').click()});await p.waitForTimeout(6000);
 const full=await lvl('all',2500);ok(n+': plays',full>-30,full);
 for(const id of ['bass','drums']){if(!(await S()).thi?.[id])await set(`[data-tiv="${id}"]`,'own');for(const t of ['A','B'])await set(`[data-tia="${id}:${t}"]`,'off')}
 await p.waitForTimeout(5000);const quiet=await lvl('all',2500);ok(n+': bass and drums rest while playing',quiet<-55,quiet);
 await set('[data-tiv="*"]','');await p.waitForTimeout(3500);const back=await lvl('all',2500);ok(n+': back again',Math.abs(back-full)<6,[full,back].join());console.log(n,'plays',full,'dB, rests',quiet,'dB, back',back,'dB')}
/* which drums play per choice */
const hits=ms=>p.evaluate(ms=>new Promise(r=>{const H={},t0=performance.now(),h=()=>__p16.dhit();const L=h().map(x=>x?.t);const i=setInterval(()=>{h().forEach((x,k)=>{if(x&&x.t!==L[k]){L[k]=x.t;const id=window.__p16ideasApi.TRACKS[k].id;H[id]=(H[id]||0)+1}});if(performance.now()-t0>ms){clearInterval(i);r(H)}},8)}),ms);
if(await p.evaluate(()=>!!__p16.dhit))for(const real of ['auto','off']){await set('#rdrum',real);const R={};for(const a of ['','less','kh','more']){await set('[data-tiv=drums]','own');for(const t of ['A','B'])await set(`[data-tia="drums:${t}"]`,a);await p.waitForTimeout(2600);R[a||'usual']=await hits(5000)}
 console.log(real,JSON.stringify(R));const sum=o=>Object.values(o).reduce((x,y)=>x+y,0);ok(real+': less is less',sum(R.less)<sum(R.usual)&&R.less.kick&&R.less.snare);ok(real+': kick and hi-hat only',Object.keys(R.kh).every(k=>k==='kick'||k==='ch'));ok(real+': more has no closed hi-hat',!R.more.ch&&R.more.ride)}
/* survives a reload; a new genre keeps how much, drops the way of playing; Undo untouched */
await p.evaluate(()=>{const s=window.__p16ideasApi.S();s.bon.gtr=s.bon.ep=true;document.querySelector('[data-form="A+B+C"]').click()});await set('[data-tiv="*"]','lot');await set('[data-tiv=bass]','own');await set('[data-tip="bass:B"]','ring');await p.waitForTimeout(700);await p.reload();await p.waitForTimeout(4000);s=await S();ok('survives a reload',s.thi?.gtr?.v==='lot'&&s.thi.bass.c.B.p==='ring',JSON.stringify(s.thi));
if(shots){await p.evaluate(()=>{document.querySelector('[data-form="A+B+C"]').click();document.querySelector('[data-tab=studio]')?.click()});await p.waitForTimeout(500);await p.evaluate(()=>document.querySelector('[data-tix=gtr]')?.click());await p.waitForTimeout(500);const e=await p.$('#thInst');await e.scrollIntoViewIfNeeded();await p.waitForTimeout(400);await p.screenshot({path:shots+'/vy.png'});await (await p.$('#themes')).screenshot({path:shots+'/kort.png'})}
await genre('Funk');s=await S();ok('new genre: way of playing dropped, amounts kept',s.thi?.gtr?.v==='lot'&&!s.thi.bass.c.B.p,JSON.stringify(s.thi));
}console.log(bad?`theme-vary-check: ${bad} failed, ${good} ok`:`theme-vary-check: all ${good} ok`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
