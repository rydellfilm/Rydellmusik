// Patterns and phrases on one key, the sums (src/keypat.js): every pattern can be read, one key stays in the key, phrases stay in the key and in range. node tools/keypat-check.mjs
import {PATTERNS,STEP,load,lanes,phrase,walk,snap} from '../src/keypat.js';import {MEL} from '../src/melodies.js';
let bad=0;const no=(...a)=>{bad++;console.log('FAIL',...a)},mod=(a,n)=>((a%n)+n)%n,MA=[0,2,4,5,7,9,11],MI=[0,2,3,5,7,8,10];
if(PATTERNS.length<40)no('only',PATTERNS.length,'patterns');if(new Set(PATTERNS.map(p=>p[0])).size!==PATTERNS.length)no('two patterns share a name');if(new Set(PATTERNS.map(p=>p[4]+p[2])).size!==PATTERNS.length)no('two patterns are the same');
for(const p of PATTERNS){const x=load(p);if(![4,8,12,16].includes(x.steps.length))no(p[0],'has',x.steps.length,'steps');if(!Object.keys(STEP).some(r=>Math.abs(r-p[2])<.01))no(p[0],'step length',p[2]);
 for(const s of x.steps)for(const [l,v] of s)if(!(l>=1&&l<=8&&(v===1||v===2)))no(p[0],'lane',l,v);if(!x.steps.some(s=>s.length))no(p[0],'is empty')}
for(const sc of [MA,MI])for(let key=0;key<12;key++){const inn=m=>sc.includes(mod(m-key,12));
 for(let m=36;m<85;m++){if(!inn(snap(m,key,sc))||Math.abs(snap(m,key,sc)-m)>2)no('snap',key,m);
  if(inn(m)&&walk(walk(m,5,key,sc),-5,key,sc)!==m)no('walk there and back',key,m);if(inn(m)&&walk(m,7,key,sc)!==m+12)no('seven steps is an octave',key,m);
  for(const src of ['chord','scale']){const L=lanes([m],{src,lock:true,key,sc});if(L.length!==8||!L.every(inn)||L.some((x,i)=>i&&x<=L[i-1]))no('lanes',src,key,m,L.join())}}
 const own=lanes([60,64,67,70],{src:'chord',lock:false,key,sc});if(own.join()!=='60,64,67,70,72,76,79,82')no('your own chord',own.join());
 const ch=[{r:0,ints:sc===MA?[0,4,7]:[0,3,7]},{r:5,ints:sc===MA?[0,4,7]:[0,3,7]},{r:sc===MA?9:8,ints:sc===MA?[0,3,7]:[0,4,7]},{r:0,ints:sc===MA?[0,4,7]:[0,3,7]}];
 for(const f in MEL)for(const x of MEL[f])for(const m of [48,55,60,64,72,79])for(const vary of [0,60]){const bl=f==='waltz'||f==='jig'?12:16,N=phrase(x,{m,key,sc,chords:ch,bl,vary,pass:2});
  if(N.length<3)no(f,x[0],'almost empty',N.length);for(const n of N){if(n.m<28||n.m>96||!(n.d>0)||n.s<0||n.s>=64||!Number.isInteger(n.m))no(f,x[0],JSON.stringify(n));if(!/[b#]/.test(x[2])&&!inn(n.m)&&n.s%8===0)no(f,x[0],'leaves the key',key,m,n.m)}}}
console.log(bad?`keypat: ${bad} wrong`:`keypat ok: ${PATTERNS.length} patterns, ${Object.values(MEL).flat().length} phrases in 24 keys`);process.exit(bad?1:0);
