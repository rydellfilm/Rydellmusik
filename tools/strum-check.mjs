// A strummed guitar is read by its strokes, not as long chords (src/strum.js). node tools/strum-check.mjs
import {powers} from '../src/trackread.js';import {strengths} from '../src/tonefit.js';import {strummed,pulsed,strum,follows,besides} from '../src/strum.js';import {makeTone} from '../src/ownsound.js';
let bad=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}};
const sr=22050,bpm=120,B=Array.from({length:49},(_,i)=>.1+i*60/bpm),L=Array.from({length:40},(_,h)=>1/(h+1)**1.2),T={v:1,wide:1,alike:1,att:.004,rel:.08,held:[.5,.3,.2,.1],keys:[45,52,57,60,64,69].map(m=>({m,L,R:L}))},Z=makeTone(T);
const play=N=>{const x=new Float32Array(Math.ceil(26*sr));for(const n of N){const z=Z.zones[Z.row[n.m-Z.lo]],r=2**((n.m-z.root)/12)*Z.sr/sr,a=z.ls-z.off,e=z.le-z.off;for(let j=0;j<(n.d+.3)*sr;j++){let p=j*r;if(p>=e)p=a+(p-a)%(e-a);x[Math.round(n.t*sr)+j]+=n.v*Z.data[0][z.off+Math.floor(p)]*(j<n.d*sr?1:Math.exp(-(j/sr-n.d)/.04))}}return x};
const am=[45,52,57,60,64],em=[52,55,59,64],F=[],H=[],W=[];for(let i=0;i<96;i++){if(i%16===6)continue;const c=(i>>4)%2?em:am;c.forEach((m,k)=>F.push({t:B[0]+i*.25+(i%2?c.length-1-k:k)*.004,d:.22,m,v:i%4?.2:.3}))} /* eighths, one of them rests in every other bar */
for(let b=0;b<12;b++)for(const m of b%2?em:am){H.push({t:B[b*4],d:1.95,m,v:.25})} for(let i=0;i<48;i++)W.push({t:B[i],d:.45,m:[69,71,72,76,74,71,67,64][i%8],v:.3}); /* held chords, and a tune */
const rd=N=>{const x=[play(N)],X=strengths(powers(x),T);return {x,X,s:strummed(x,sr,B,X)}},f=rd(F);
ok('a strummed guitar is found',f.s);ok('held chords are not strummed',!rd(H).s);ok('a tune is not strummed',!rd(W).s);
if(f.s){const N=strum(f.s,f.s,B),st=[...new Set(N.map(n=>Math.round((n.t-B[0])/.25)))],real=[...new Set(F.map(n=>Math.round((n.t-B[0])/.25)))];
 ok('every stroke is there',real.filter(i=>st.includes(i)).length>=real.length*.95,real.length+' missing '+real.filter(i=>!st.includes(i)).join());ok('where the hand rests there is no stroke',st.filter(i=>!real.includes(i)).length<=1,st.filter(i=>!real.includes(i)).join());
 ok('the strokes are on the beat',N.every(n=>{const g=(n.t-B[0])/.25;return Math.abs(g-Math.round(g))*.25<.04}));
 const at=i=>N.filter(n=>Math.round((n.t-B[0])/.25)===i);ok('down starts with the low string, up with the high one',at(0)[0]?.m<at(0).at(-1)?.m&&at(1)[0]?.m>at(1).at(-1)?.m,JSON.stringify([at(0),at(1)].map(a=>a.map(n=>n.m))));
 let hit=0,all=0;for(const i of st){const c=(i>>4)%2?em:am;for(const n of at(i)){all++;if(c.some(m=>(m-n.m)%12===0))hit++}}ok('the strokes play the chord',hit>all*.95,hit+' of '+all);
 ok('held chords do not follow the hand',!follows(rd(H).x,sr,B,rd(H).X,f.s));const half=play(F.map(n=>({...n,v:n.v*.3})));ok('a weaker copy of the same guitar does',follows([half],sr,B,strengths(powers([half]),T),f.s));
 const q=besides([{t:.2,d:3,m:60}],{bars:[false,true,false]},B);ok('a read note stops where the strumming begins',q.length===1&&Math.abs(q[0].t+q[0].d-B[4])<.001,JSON.stringify(q))}
/* a synth's fast line: held for four bars, then an arpeggio in eighths for eight */
{const A=[60,67,72,75],N=[];for(let b=0;b<4;b++)for(const m of [60,67])N.push({t:B[b*4],d:1.9,m,v:.25});for(let i=0;i<64;i++)N.push({t:B[16]+i*.25,d:.2,m:A[i%4],v:.3});const x=[play(N)],X=strengths(powers(x),T),p=pulsed(x,sr,B,X);
 ok('the bars with a fast line are found, the held ones not',p&&p.bars.slice(4,11).every(Boolean)&&!p.bars.slice(0,3).some(Boolean),p?.bars.map(Number).join(''));
 if(p){const S=strum(p,p,B),at=i=>S.filter(n=>Math.abs(n.t-B[16]-i*.25)<.06).sort((a,b)=>b.a-a.a)[0]?.m;let h=0;for(let i=4;i<56;i++)if(at(i)===A[i%4])h++;ok('every note of the line in its place',h>=48,h+' of 52')}
 ok('held chords have no fast line',!pulsed([play(H)],sr,B,strengths(powers([play(H)]),T)))}
/* Dec 27: "det spelas med arpeggio istället för en sträng i taget": a held chord of which one string is picked at a time, and one that is strummed */
{const {picked}=await import('../src/strum.js'),sr=22050,B=Array.from({length:49},(_,i)=>i*.48),pat=i=>[[57,60],[55,59]][(i>>4)&1][i%2],n=80,x=new Float32Array(26*sr),y=new Float32Array(26*sr),
 hit=(o,t,m)=>{const f=440*2**((m-69)/12)*2*Math.PI/sr,a=Math.round(t*sr);for(let i=0;i<sr*1.4&&a+i<o.length;i++){const e=Math.min(1,i/60)*Math.exp(-i/sr*2.2)*.2;for(let h=1;h<=4;h++)o[a+i]+=e/h*Math.sin(f*h*i)}},all=[];
 for(let i=0;i<n;i++){const c=[[45,52,57,60,64],[43,50,55,59,62]][(i>>4)&1];hit(x,i*.24,pat(i));c.forEach((m,k)=>{hit(y,i*.24+k*.003,m);all.push({t:i*.24+k*.004,d:.23,m,a:.5,mean:-6})})}
 const R=picked([x,x],sr,all,B),by=Array.from({length:n},(_,i)=>R.filter(q=>Math.abs(q.t-i*.24)<.05));ok('a picked chord is played one string at a time, the right one',by.filter((l,i)=>l.length===1&&l[0].m===pat(i)).length>=n*.92,by.slice(0,20).map(l=>l.map(q=>q.m).join('+')).join(' '));
 const Y=picked([y,y],sr,all,B);ok('a strummed chord stays a chord',Y.length>=all.length*.8,Y.length+' of '+all.length)}
console.log(bad?bad+' failed':'strum-check ok');process.exit(bad?1:0);
