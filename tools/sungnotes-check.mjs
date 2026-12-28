// Singing to notes (src/sungnotes.js): made-up singers with vibrato, slides into notes, consonants, breath noise and an off tuning; the notes sung are known.
import {sungNotes,SR} from '../src/sungnotes.js';
let bad=0;const ok=(c,t)=>{console.log((c?'✓ ':'✗ ')+t);if(!c)bad++};
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function sing(N,{tune=0,vib=.35,noise=.004,F=[650,1100,2600]}){const end=N.at(-1).t+N.at(-1).d+.6,x=new Float32Array(Math.ceil(end*SR));let ph=0,prev=N[0].m;
 for(const n of N){const a=Math.round(n.t*SR),k=Math.round(n.d*SR);for(let i=0;i<k;i++){const t=i/SR,glide=Math.exp(-t/.035)*(n.slide?clampS(prev-n.m):-.8),m=n.m+tune+glide+(n.d>.35?vib*Math.min(1,Math.max(0,(t-.15)/.2))*Math.sin(2*Math.PI*5.6*t):0),f=440*2**((m-69)/12);ph+=2*Math.PI*f/SR;
   const env=Math.min(1,t/.03,(n.d-t)/.04)*(n.v||1);let y=0;for(let h=1;h*f<SR*.45&&h<24;h++){let g=0;for(const c of F)g+=1/(1+((h*f-c)/160)**2);y+=Math.sin(ph*h)*(g+.08)/h**.6}x[a+i]+=y*env*.12}prev=n.m}
 for(let i=0;i<x.length;i++)x[i]+=(rnd()-.5)*noise;return x}
const clampS=v=>Math.max(-2,Math.min(2,v));
const score=(N,o)=>{const used=new Set();let hit=0;for(const n of N){const k=o.findIndex((q,i)=>!used.has(i)&&q.m===n.m&&Math.abs(q.t-n.t)<.09);if(k>=0){used.add(k);hit++}}return {r:hit/N.length,p:hit/(o.length||1)}};
const tune=(lo,len,mode)=>{const S=[0,2,4,5,7,9,11,12,14],o=[];let t=.4,i=3;for(let k=0;k<len;k++){i=Math.max(0,Math.min(8,i+Math.round((rnd()-.5)*5)));const d=[.2,.3,.45,.9][Math.floor(rnd()*4)],leg=rnd()<.4;o.push({t,d,m:lo+S[i],slide:leg&&k&&o[k-1].m!==lo+S[i]&&o[k-1].t+o[k-1].d>t-.011,v:.5+rnd()*.5});t+=d+(leg?0:.07+rnd()*.15)}return o.map((n,k)=>k&&n.m===o[k-1].m&&n.t-o[k-1].t-o[k-1].d<.02?{...n,m:n.m+2}:n)};
for(const [name,lo,o] of [['a man, low',45,{}],['a woman',60,{tune:.2}],['a high voice, wide vibrato',69,{vib:.6,F:[800,1300,2900]}],['a woman, 40 cents flat, noisy room',57,{tune:-.4,noise:.02}]]){const N=tune(lo,60),t0=Date.now(),q=sungNotes(sing(N,o)),s=score(N,q.notes);ok(s.r>.88&&s.p>.88,`${name}: ${Math.round(s.r*100)} % of the notes found, ${Math.round(s.p*100)} % of the found ones right, tuning ${q.tune} cents, ${Date.now()-t0} ms`)}
{const N=Array.from({length:8},(_,k)=>({t:.3+k*.4,d:.33,m:62}));const q=sungNotes(sing(N,{})).notes;ok(q.length===8&&q.every(n=>n.m===62),'the same tone sung eight times stays eight notes: '+q.length)}
ok(sungNotes(new Float32Array(SR*3)).notes.length===0&&sungNotes(new Float32Array(100)).notes.length===0&&sungNotes(Float32Array.from({length:SR*3},()=>(rnd()-.5)*.1)).notes.length<3,'silence, a very short file and plain noise give no notes');
process.exit(bad?1:0);
