// How loud every amp and cabinet plays: a picked-chord-like saw chord through the same filters and curves as applyAmp in main.js, worked out here in numbers.
// Prints the change to o (AMPS2) and l (CABS) in src/ampcab.js that makes them level. node tools/amp-levels.mjs
import fs from 'node:fs';import {AMPS2,CABS,ampGroups} from '../src/ampcab.js';
const src=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8'),a0=src.indexOf('const AMPS={'),A=eval('('+src.slice(a0+11,src.indexOf('};',a0)+1).replace(/\/\*[^]*?\*\//g,'')+')');
const SR=48000,N=SR,sh=[x=>x,Math.tanh,x=>x>0?Math.tanh(x):Math.tanh(1.5*x)/1.3,x=>Math.tanh(3*x)*.9+.1*Math.max(-1,Math.min(1,x)),x=>Math.sign(x)*(1-Math.exp(-4*Math.abs(x)))];
function bq(x,type,f,Q,G){const w=2*Math.PI*Math.min(f,SR*.49)/SR,c=Math.cos(w),s=Math.sin(w),a=10**(G/40);let b0,b1,b2,q0,q1,q2;const al=s/(2*Q),qd=s/(2*10**(Q/20)),S=s/2*Math.SQRT2;
 if(type==='lp'){b0=(1-c)/2;b1=1-c;b2=b0;q0=1+qd;q1=-2*c;q2=1-qd}else if(type==='hp'){b0=(1+c)/2;b1=-(1+c);b2=b0;q0=1+qd;q1=-2*c;q2=1-qd}
 else if(type==='pk'){b0=1+al*a;b1=-2*c;b2=1-al*a;q0=1+al/a;q1=-2*c;q2=1-al/a}
 else{const k=2*S*Math.sqrt(a),z=type==='ls'?1:-1;b0=a*((a+1)-z*(a-1)*c+k);b1=z*2*a*((a-1)-z*(a+1)*c);b2=a*((a+1)-z*(a-1)*c-k);q0=(a+1)+z*(a-1)*c+k;q1=-z*2*((a-1)+z*(a+1)*c);q2=(a+1)+z*(a-1)*c-k}
 const y=new Float64Array(x.length);let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=(b0*x[i]+b1*x1+b2*x2-q1*y1-q2*y2)/q0;x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v}return y}
function chord(fs){const y=new Float64Array(N);for(const f of fs)for(let h=1;h*f<9000;h++)for(let i=0;i<N;i++)y[i]+=Math.sin(2*Math.PI*h*f*i/SR+h*f)/h**1.4;let e=0;for(const v of y)e+=v*v;const g=.158/Math.sqrt(e/N);return y.map(v=>v*g)} /* -16 dBFS */
/* loudness: the ear's own weighting (K), roughly */
const lev=y=>{const k=bq(bq(y,'hs',1500,.7,4),'hp',38,0,0);let e=0;for(let i=4800;i<N;i++)e+=k[i]**2;return 10*Math.log10(e/(N-4800))};
function play(x,name,a,ck,bass){const g=a.c?a.g*2**(-10/16):1,pd=a.c>=2?Math.min(1,(a.c-1)/2):0,cab=a.cab!=null?a.cab:a.c>=2?1:a.c===1&&!/^Bass|Jazz/.test(name)?.5:0;let y=bq(x,'hp',20+pd*(bass?40:130),.7);if(pd)y=bq(y,'pk',720,.9,pd*(bass?1:4));y=y.map(v=>sh[a.c](v*g));
 y=bq(y,'hp',a.hp,.7);y=bq(y,'pk',a.mf,a.mq||1,a.mg);y=bq(y,'ls',120,1,a.lo);y=bq(y,'lp',a.lp,a.lq||.8);const B=CABS[ck||a.cabk]?.b,none=(ck||a.cabk)&&!B;
 const b=none?null:B?[[110,0]&&B[0],B[1],B[2],B[3],B[4]]:cab?[[110,cab*3],[420,-cab*4],[2400,cab*2.5],Math.max(a.lp,20000-cab*(20000-5600)),[7000,-cab*6]]:null;
 if(b){y=bq(y,'pk',b[0][0],1,b[0][1]);y=bq(y,'pk',b[1][0],1.1,b[1][1]);y=bq(y,'pk',b[2][0],1.4,b[2][1]);y=bq(y,'lp',b[3],.6);y=bq(y,'pk',b[4][0],2,b[4][1])}
 return lev(y)+20*Math.log10(a.o)}
const gtr=chord([110,164.8,220,277.2]),low=chord([55]),org=chord([130.8,164.8,196,261.6]),ALL={...A,...AMPS2},of=k=>ampGroups(Object.keys(ALL),k).filter(([l])=>l.startsWith(k)).flatMap(x=>x[1]);
const T={Guitar:gtr,Bass:low,Organ:org},ref={};
for(const k in T){const L=of(k).map(n=>[n,play(T[k],n,ALL[n],'',k==='Bass')]),old=L.filter(([n])=>A[n]);console.log('\n'+k+' (Direct '+lev(T[k]).toFixed(1)+')');
 for(const [n,v] of L)console.log('  '+n.padEnd(52)+v.toFixed(1)+(AMPS2[n]?'  new, o='+AMPS2[n].o:''));ref[k]=old.length?old.reduce((s,x)=>s+x[1],0)/old.length:null}
console.log('\ncabinets: l that keeps the level of the amp\'s own');for(const c in CABS){if(c==='rotary')continue;const k=c[0]==='b'?'Bass':'Guitar',d=of(k).map(n=>play(T[k],n,ALL[n],'',k==='Bass')-play(T[k],n,ALL[n],c,k==='Bass'));console.log('  '+c.padEnd(6),(d.reduce((a,b)=>a+b)/d.length).toFixed(1),'spread',Math.min(...d).toFixed(1),Math.max(...d).toFixed(1),' now',CABS[c].l)}
