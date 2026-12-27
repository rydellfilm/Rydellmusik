// The split can break one instrument in pieces that take turns, or put it in two tracks at once (src/playtrack.js). node tools/tracksplit-check.mjs
import {turns,holes,tuneOf} from '../src/playtrack.js';import {flange,matchSweep} from '../src/sweep.js';import {makeTone,trimEnds} from '../src/ownsound.js';
let bad=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}};
{const n=160,mk=f=>{const o=[];let was=null;for(let i=0;i<n;i++){const s=f(i);if(was!=null&&s!==was)o.push([i,s]);was=s}return {o,n}},sq=[14,31,52,60,83,107,121,139],on=i=>sq.filter(x=>x<=i).length%2,other=[9,24,41,70,95,101,130,150];
 ok('two tracks that take turns are pieces of one',turns(mk(i=>on(i)),mk(i=>1-on(i)))>.5);ok('two that come and go on their own are not',turns(mk(i=>on(i)),mk(i=>other.filter(x=>x<=i).length%2))<.2);
 ok('two that start and stop together are not pieces that take turns',turns(mk(i=>on(i)),mk(i=>on(i)))<.2);ok('too little to tell gives no answer',turns(mk(i=>i>80?1:0),mk(i=>i>80?0:1))===0)}
{const per=Array.from({length:43*20},(_,i)=>[1,i>=43*8&&i<43*12?.2:.9]),h=holes(per);ok('the place where something is missing is found',h.length===1&&Math.abs(h[0][0]-16)<=2&&Math.abs(h[0][1]-24)<=2,JSON.stringify(h));ok('nothing missing: nothing said',!holes(per.map(()=>[1,.9])).length);ok('silence is not missing music',!holes(per.map(([a],i)=>i>=43*8&&i<43*12?[1e-6,0]:[1,.9])).length)}
{const L=Array.from({length:40},(_,h)=>1/(h+1)),T={v:1,wide:1,alike:1,att:.006,rel:.1,held:[1,1,1,1],keys:[45,57,69].map(m=>({m,L,R:L}))},sr=22050,notes=[0,3,6,9].flatMap(t=>[45,52,57,64].map(m=>({t:t+.1,d:2.7,m,v:.6}))),x=new Float32Array(12.5*sr),Z=makeTone(T);
 for(const n of notes){const z=Z.zones[Z.row[n.m-Z.lo]],r=2**((n.m-z.root)/12)*Z.sr/sr,a=z.ls-z.off,e=z.le-z.off;for(let j=0;j<n.d*sr;j++){let p=j*r;if(p>=e)p=a+(p-a)%(e-a);x[Math.round(n.t*sr)+j]+=n.v*Z.data[0][z.off+Math.floor(p)]}}
 const slow=await matchSweep([flange(x,sr,{rate:.4,delay:2.5,depth:2,mix:.8})],sr,notes,T),fast=await matchSweep([flange(x,sr,{rate:1.6,delay:2.5,depth:2,mix:.8})],sr,notes,T);
 ok('a sweep is matched: closer than without',slow.now<slow.was*.6&&fast.now<fast.was*.6,JSON.stringify([slow,fast]));ok('a slow sweep is not taken for a fast one',slow.rate<fast.rate,JSON.stringify([slow,fast]))}
/* Dec 27: "melodin ska spelas ... av en orgel eller synth": a tune the split put among the guitar's pieces is found, and chords are not taken for one */
{const line=[76,77,76,72,71,77,76,71,72,69,77,76,72,71,67,64],N=line.flatMap((m,i)=>[{t:i*.8,d:1.1,m,mean:0,l:0,heard:230},{t:i*.8,d:.6,m:m+12,mean:-14,l:-10,heard:155},{t:i*.8+.1,d:.5,m:57,mean:-6,l:-4,heard:180}]),L=tuneOf(N);
 ok('the tune is found',L&&L.map(n=>n.m).join()===line.join(),JSON.stringify(L?.map(n=>n.m)));ok('one note at a time',L?.every((n,i)=>!L[i+1]||n.t+n.d<=L[i+1].t+1e-6));
 ok('held chords are no tune',!tuneOf(Array.from({length:16},(_,i)=>[60,64,67].map(m=>({t:i,d:.95,m,mean:0,l:0,heard:220}))).flat()))}
{const sr=22050,x=Float32Array.from({length:4*sr},(_,i)=>i<1.5*sr?.3*Math.sin(2*Math.PI*440*i/sr):0),[a,b]=trimEnds([x,x],sr,[{t:.02,d:3,m:69},{t:.02,d:1.3,m:69}]);ok('a note ends where it falls silent',Math.abs(a.d-1.5)<.12,a.d);ok('one that sounds all through keeps its length',b.d===1.3,b.d)}
console.log(bad?bad+' failed':'tracksplit-check ok');process.exit(bad?1:0);
