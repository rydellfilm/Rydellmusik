// The line where recordings wait to be unpacked: what plays goes first, what was left goes last or is dropped. node tools/decodeline-check.mjs
import {makeLine} from '../src/decodeline.js';
let bad=0;const ok=(n,c,x='')=>{if(!c){bad++;console.error('FAIL',n,x)}};
const run=async(slots,rank,jobs)=>{const L=makeLine({slots:()=>slots,rank}),out=[];let now=0,max=0,fail=0;await Promise.all(jobs.map(([n,t])=>L.gate(async()=>{now++;max=Math.max(max,now);await null;await null;out.push(n);now--;return n},t).catch(()=>{fail++})));return {out,max,fail,busy:L.busy()}};
const R=k=>({kit:0,bass:0,piano:0,off:1}[k]??2),many=(n,k,o={})=>Array.from({length:n},(_,i)=>[k+i,{k,...o}]);
let r=await run(1,R,[...many(200,'old'),...many(5,'kit'),...many(5,'bass'),...many(5,'kit',{later:1}),...many(3,'off')]);
ok('what plays goes before what was left',r.out.slice(1,11).every(x=>/^(kit|bass)/.test(x)),r.out.slice(0,12).join());ok('then its other takes',r.out.slice(11,16).every(x=>/^kit/.test(x)));ok('then the parts that are off',r.out.slice(16,19).every(x=>/^off/.test(x)));ok('the rest still comes',r.out.length===218);
r=await run(1,R,[...many(180,'piano'),...many(20,'bass')]);ok('a big piano does not hold up the bass',r.out.lastIndexOf('bass19')<45,r.out.lastIndexOf('bass19'));
r=await run(1,R,[...many(50,'old',{gone:()=>true}),...many(2,'kit')]);ok('what nobody wants is dropped',r.out.length<=3&&r.fail>=49,r.fail);
r=await run(2,R,many(20,'kit'));ok('never more than the slots at once',r.max===2,r.max);ok('empty when done',!r.busy);
r=await run(1,R,[...many(20,'old'),['take',undefined]]);ok('your own file is not kept waiting',r.out.indexOf('take')===1);
{const L=makeLine({slots:()=>1,rank:R}),out=[];await Promise.all([L.gate(()=>{throw Error('x')},{k:'kit'}).catch(()=>out.push('err')),L.gate(async()=>out.push('next'),{k:'kit'})]);ok('a broken file does not stop the line',out.includes('next')&&out.includes('err'))}
{let on=true;const L=makeLine({slots:()=>1,rank:k=>k==='piano'&&on?3:0}),out=[],put=(n,k)=>L.gate(async()=>{out.push(n)},{k}),P=[put('b0','bass'),put('p0','piano'),put('b1','bass')];await P[0];await P[2];await new Promise(r=>setTimeout(r,20));
 ok('what the playing song does not use waits',out.join()==='b0,b1',out.join());ok('and does not count as loading',!L.busy()&&!L.first()&&L.size()===1);on=false;L.wake();await P[1];ok('it comes when the song has stopped',out.join()==='b0,b1,p0',out.join())}
console.log(bad?`decodeline-check: ${bad} failed`:'decodeline-check ok');process.exit(bad?1:0);
