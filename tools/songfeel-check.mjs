// How a recording is played, read back (src/songfeel.js), the band made to play it that way (applyFeel, balanceOf in src/bandsong.js), and the normal level (src/level.js).
import {feelOf} from '../src/songfeel.js';import {applyFeel,balanceOf} from '../src/bandsong.js';import {normGain,loudness,NORMAL} from '../src/level.js';
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(`${c?'✓':'✗'} ${n} ${x}`)};
const SR=22050,bpm=120,P=60/bpm,N=24,t0=.3,n=Math.ceil((t0+P*4*N+1)*SR),au={drums:new Float32Array(n),bass:new Float32Array(n),other:new Float32Array(n)};let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647-.5,hz=m=>440*2**((m-69)/12);
const put=(x,t,len,f)=>{const a=Math.round(t*SR);for(let i=0;i<len*SR&&a+i<n;i++)x[a+i]+=f(i/SR)},tone=(x,t,d,m,g)=>put(x,t,d,s=>g*Math.min(1,s/.005)*Math.min(1,(d-s)/.02)*[1,.5,.3,.2].reduce((a,w,k)=>a+w*Math.sin(2*Math.PI*hz(m)*(k+1)*s),0)*Math.exp(-1.5*s));
/* bars 0-7: no drums, long bass notes, long chords. Bars 8-23: kick on every beat, snare on 2 and 4, bass in eighths, chords on 1 and the "and" of 2 */
const CH=Array.from({length:N},(_,b)=>({root:[0,5,7,0][b%4],q:'maj'}));
CH.forEach((c,b)=>{const T=s=>t0+P*(4*b+s/4),r=28+(c.root+8)%12,loud=b>=8;
 if(loud){for(const s of [0,4,8,12])put(au.drums,T(s),.2,x=>.7*Math.sin(2*Math.PI*(52*x+3*(1-Math.exp(-35*x))))*Math.exp(-16*x));for(const s of [4,12])put(au.drums,T(s),.2,x=>(.35*Math.sin(2*Math.PI*190*x)+rnd())*Math.exp(-20*x));
  for(let s=0;s<16;s+=2)tone(au.bass,T(s),P*.45,r,.3);for(const s of [0,6])for(const k of [0,4,7])tone(au.other,T(s),P*(s?2.4:1.4),60+c.root+k,.12)}
 else{tone(au.bass,T(0),P*3.9,r,.2);for(const k of [0,4,7])tone(au.other,T(0),P*3.9,60+c.root+k,.06)}});
const B=Array.from({length:N*4+8},(_,i)=>t0+P*i),F=feelOf(au,B,N,[0,8,N]);
{const au2={...au,bass:au.bass.slice()},T=s=>t0+P*(32+s/4);for(let i=Math.round((T(0)-.01)*SR);i<Math.round(T(16)*SR);i++)au2.bass[i]=0;tone(au2.bass,T(0),P*3,28+(CH[8].root+8)%12,.3);const G=feelOf(au2,B,N,[0,8,N]);ok('a bass that comes in one bar later is not started early',G.bass[8].length===1&&G.bass[8][0].d<=13&&G.bass[9].length===8,JSON.stringify([G.bass[8],G.bass[9].length]))}
const kick=F.drums.map(D=>D.filter(x=>x[1]===36).map(x=>x[0]).join()),sn=F.drums.map(D=>D.filter(x=>x[1]===38).map(x=>x[0]).join());
ok('no drums where the recording has none',F.drums.slice(0,8).every(D=>!D.length));ok('kick on all four beats',kick.slice(9,22).every(x=>x==='0,4,8,12'),kick[12]);ok('snare on 2 and 4',sn.slice(9,22).every(x=>x==='4,12'),sn[12]);ok('no hi-hat made up',!F.drums.flat().some(x=>x[1]===42));
ok('bass in eighths in the loud part',F.bass.slice(9,22).filter(L=>L.length===8).length>=11,F.bass[12].map(x=>x.s).join());ok('one long bass note in the quiet part',F.bass.slice(1,7).filter(L=>L.length<=1).length>=5);
ok('chords on 1 and the "and" of 2',F.other.slice(9,22).filter(L=>L.map(x=>x.s).join()==='0,6').length>=10,F.other[12].map(x=>x.s).join());
const take=CH.map(c=>({ev:{bass:[{s:0,n:[36+c.root],d:16,v:.8}],ep:[{s:0,n:[60+c.root,64+c.root,67+c.root],d:4,v:.7}],gtr:[],gtrb:[]},dr:[[0,36,.9]]})),R={chords:CH,keys:CH.map(()=>0),bpm},A=applyFeel(take,R,F,{on:['bass','ep','gtr','gtrb'],note:()=>null});
ok('the band rests its drums in the quiet part',A.slice(0,8).every(T=>!T.dr.length));ok('the bass plays the recording\'s strokes, on the root',A[12].ev.bass.length===8&&A[12].ev.bass.every(e=>e.n[0]%12===CH[12].root));ok('the loud guitar only in the loud part',!A[2].ev.gtr.length&&A[12].ev.gtr.length===2);
/* balance and level */
const q=balanceOf({vocals:-35,drums:-38,bass:-33,other:-40},['bass','ep']);ok('the recording\'s balance as volumes',q.vox>30&&q.bass>q.drums-40&&q.ep>30&&q.keep>1,JSON.stringify(q));const lo=balanceOf({vocals:-35,drums:-48,bass:-33,other:-40},['bass','ep']);ok('weaker drums in the recording, weaker drums here',lo.drums<q.drums);
const x=Float32Array.from({length:SR*4},(_,i)=>.02*Math.sin(i*.06)),g=normGain([x],SR);ok('a quiet recording is lifted to the normal level',Math.abs(loudness([x.map(v=>v*g)],SR).db-NORMAL)<.3,g);const y=new Float32Array(SR);ok('silence is left alone',normGain([y],SR)===1);const z=x.slice();z[500]=.9;ok('never so much that a peak goes over the top',normGain([z],SR)*.9<=1);
console.log(bad?`${bad} failed`:'all ok');process.exit(bad?1:0);
