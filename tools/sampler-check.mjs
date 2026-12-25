// The Sampler tab's sums (src/smpkit.js), without a browser: node tools/sampler-check.mjs
import * as K from '../src/smpkit.js';
let bad=0;const ok=(n,v,x='')=>{console.log((v?'✓ ':'✗ ')+n+(x!==''?' ('+x+')':''));if(!v)bad++};const sr=48000;
/* a two-bar beat at 100 BPM with a ringing bass drum, soft hi-hats and a snare, some hits off the grid */
{let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647*2-1,len=Math.round(2*4*60/100*sr),x=new Float32Array(len),at=[];
 for(let s=0;s<32;s+=2){const o=s%4===2?.12:0,p=Math.round((s+o)/32*len);at.push(p);const kick=s%16===0||s%16===10,sn=s%16===4||s%16===12;for(let i=0;i<sr*.3&&p+i<len;i++){const t=i/sr;x[p+i]+=kick?.8*Math.sin(2*Math.PI*(50*t+3*(1-Math.exp(-t*40))))*Math.exp(-t*9):0;x[p+i]+=sn?.5*rnd()*Math.exp(-t*22):0;x[p+i]+=.14*rnd()*Math.exp(-t*70)}}
 const c=K.hits(x,sr,60),near=at.filter(p=>c.some(q=>Math.abs(q-p)<sr*.006)).length;ok('finds every hit of a beat, and nothing else',near===at.length&&c.length===at.length,`${near} of ${at.length}, ${c.length} cuts`);
 ok('a lower sensitivity finds fewer',K.hits(x,sr,5).length<c.length);
 const st=K.toSteps(c,len,32);ok('each piece lands on its own step and keeps its feel',st.every((e,i)=>e.s===i*2&&Math.abs(e.o-(i%2?.12:0))<.06),st.slice(0,4).map(e=>e.s+(e.o>=0?'+':'')+e.o).join(' '));
 ok('bars from the tempo and from the name',K.guessBars(4.8,104)===2&&K.guessBars(4.8,60,'loop_200bpm.wav')===4);
 const D=K.bake([x],sr,{a:c[0],b:c[1]});ok('an untouched pad is the recording itself',D[0].length===c[1]-c[0]&&Math.abs(K.peak(D)-K.peak([x],c[0],c[1]))<.01);
 const e=(d,a,b)=>{let s=0;for(let i=a;i<b;i++)s+=d[i]*d[i];return Math.sqrt(s/(b-a))},n=D[0].length;
 const C=K.bake([x],sr,{a:c[0],b:c[1],comp:80});ok('compression lifts the ring, same peak',e(C[0],n>>1,n)>e(D[0],n>>1,n)*1.3&&Math.abs(K.peak(C)-K.peak(D))<.02,(e(C[0],n>>1,n)/e(D[0],n>>1,n)).toFixed(2)+'x, peaks '+K.peak(C).toFixed(3)+' '+K.peak(D).toFixed(3));
 const R=K.bake([x],sr,{a:c[0],b:c[1],rev:1});ok('reverse',Math.abs(R[0][n>>1]-x[c[1]-1-(n>>1)])<1e-6);
 const S=K.bake([x],sr,{a:c[0],b:c[1],len:40});ok('length shortens',S[0].length<n*.3);
 const hf=d=>{let s=0;for(let i=1;i<d.length;i++)s+=(d[i]-d[i-1])**2;return s/e(d,0,d.length)**2/d.length},T=[-80,0,80].map(t=>hf(K.bake([x],sr,{a:c[0],b:c[1],tone:t})[0]));ok('tone goes from dark to bright',T[0]<T[1]&&T[1]<T[2],T.map(v=>v.toFixed(2)).join(' < '));
 for(const o of [C,R,S,K.bake([x],sr,{a:c[0],b:c[1],lofi:70}),K.bake([x],sr,{a:3,b:c[1],att:50})])if(Math.abs(o[0][0])>1e-3||Math.abs(o[0][o[0].length-1])>1e-3||o[0].some(v=>!isFinite(v))){ok('no click at the ends',false);break}}
/* names */
{const p=n=>K.parseName(n);ok('note names',p('Piano_C#3_ff_rr2.wav').note===49&&p('Bb2 soft.wav').note===46&&p('Cs4.flac').note===61&&p('gtr_E2.wav').note===40);
 ok('note numbers',p('bass 40 v2.flac').num===40&&p('bass 40 v2.flac').vel===2&&p('m60_f_rr1.ogg').num===60);ok('strengths',p('Piano_C3_ff.wav').vel===7&&p('Bb2 soft.wav').vel===2&&p('F2.wav').vel===null&&p('x_F2_f.wav').vel===6,p('F2.wav').vel+' '+p('x_F2_f.wav').vel);
 const L=K.layout([{name:'C3_p.wav',det:60.1},{name:'C3_f.wav',det:60},{name:'G3_p.wav',det:67},{name:'G3_f.wav',det:66.9}]);ok('a library that calls middle C "C3" lands right',L[0].m===60&&L[3].m===67&&Math.abs(L[0].root-60.1)<.001&&L[0].k===0&&L[1].k===1&&L[1].n===2,JSON.stringify(L[0]));
 const U=K.layout([{name:'take 1.wav',det:45.02,rms:.1},{name:'take 2.wav',det:45,rms:.102},{name:'take 3.wav',det:45,rms:.3},{name:'take 4.wav',det:52,rms:.2}]);ok('no note names: heard pitch, strengths from level, equal takes take turns',U[0].m===45&&U[0].k===0&&U[1].k===0&&U[2].k===1&&U[3].m===52&&U[3].k===1,JSON.stringify(U.map(u=>[u.m,u.k])));}
/* map */
{const Z=K.ranges([{root:48,vi:0,vn:2},{root:55,vi:0,vn:2},{root:48,vi:1,vn:2},{root:48.1,vi:1,vn:2}]),km=K.keymap(Z);
 ok('no hole and no key with two notes in a strength',Z[0].hi+1===Z[1].lo&&km.map.every(r=>r.length===km.hi-km.lo+1&&r.every(c=>c!=null)));ok('two takes on one key take turns',Array.isArray(km.map[1][48-km.lo])&&km.map[1][48-km.lo].join()==='2,3');
 const B=K.fromMap(Z.map(z=>({...z,lo:null,hi:null})),km);ok('ranges read back from a map',B[0].lo===Z[0].lo&&B[0].hi===Z[0].hi&&B[1].hi===Z[1].hi)}
/* loop */
{const n=sr*2,f=196.3,x=new Float32Array(n);for(let i=0;i<n;i++){const t=i/sr;x[i]=(Math.sin(2*Math.PI*f*t)+.4*Math.sin(4*Math.PI*f*t+1)+.2*Math.sin(6*Math.PI*f*t))*.4*Math.min(1,t*30)*(1-.15*t)}
 const L=K.findLoop(x,sr,69+12*Math.log2(f/440));ok('finds a long loop that fits',L&&L.q>.9&&L.le-L.ls>sr*.4,JSON.stringify(L));
 const d=K.blend(x.slice(),L.ls,L.le,L.xf);let step=0;for(let i=1;i<n/2;i++)step=Math.max(step,Math.abs(x[i]-x[i-1]));ok('the jump back is no bigger than the wave itself',Math.abs(d[L.ls]-d[L.le-1])<step*1.2,Math.abs(d[L.ls]-d[L.le-1]).toFixed(4)+' / '+step.toFixed(4));ok('a click gives no loop',K.findLoop(x.slice(0,4000),sr,55)===null)}
process.exit(bad?1:0);
