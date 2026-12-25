// The rhythm of a held part (Dary, Dec 25, on the first whole song: "väldigt lite kvar av tryck och rytm från originalet"). heldTones() in held.js knows which tones stand in each half bar,
// but an organist strikes the low tone again on the beat, lifts the hand and lets it be silent, and that is the rhythm of the song. Here every tone is followed 100 times a second:
// it starts where it rises out of the sound, is struck again where it dips and comes back, and ends where it is let go.
// Pure functions, tested by tools/wellplayed-check.mjs.
import {SR,fftReal,timeOf} from './wellplayed.js';
import {levels} from './held.js';
const H=220,DT=H/SR,Z=8192,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),quant=(a,q)=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[Math.min(s.length-1,Math.floor(q*s.length))]:0};

/* level in dB of every key, 100 times a second, only where the key has a peak of its own. win: samples, longer = surer pitch, shorter = surer time */
export function keyLevels(x,{lo=36,hi=84,win=3072}={}){const f=fftReal(Z),n=Math.floor(x.length/H),K=hi-lo+1,L=new Float32Array(n*K).fill(-120),w=new Float32Array(Z),m=new Float32Array(Z/2+1),s=new Float32Array(Z),F=SR/Z;for(let i=0;i<win;i++)w[i]=(.5-.5*Math.cos(2*Math.PI*i/win))*2/win;
 const R=Array.from({length:K},(_,k)=>{const c=440*2**((k+lo-69)/12);return [Math.max(1,Math.floor(c*2**(-.6/12)/F)),Math.ceil(c*2**(.6/12)/F)]});
 for(let i=0;i<n;i++){f(x,i*H-win/2,w,m);for(let k=0;k<K;k++){const [a,b]=R[k];let j=a;for(let q=a+1;q<=b;q++)if(m[q]>m[j])j=q;const side=Math.max(m[j-1]||0,m[j+1]||0);L[i*K+k]=20*Math.log10(m[j]+1e-6)-(m[j]>=side?0:win>2000?40:0)}}
 return {L,n,K,lo}}

/* where a hand comes down: the key click and the thump under the lowest tone, and the sound growing all over */
export function attacks(x){const N=1024,f=fftReal(N),w=new Float32Array(N).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),m=new Float32Array(N/2+1),p=new Float32Array(N/2+1),n=Math.floor(x.length/H),e=new Float32Array(n),c0=new Float32Array(n);let r=0;for(const v of x)r+=v*v;r=Math.sqrt(r/x.length)||1;
 for(let i=0;i<n;i++){f(x,i*H-N/2,w,m);let s=0,k=0;for(let b=1;b<190;b++){const v=Math.log1p(m[b]/r),d=Math.max(0,v-p[b]);s+=d*(b<5?3:1);if(b<4)k+=d;p[b]=v}e[i]=s;c0[i]=k}
 const o=[];for(let i=2;i<n-2;i++){let mx=0,av=0;for(let j=Math.max(0,i-8);j<=Math.min(n-1,i+8);j++)mx=Math.max(mx,e[j]);if(e[i]<mx)continue;let c=0;for(let j=Math.max(0,i-60);j<Math.min(n,i+60);j++){av+=e[j];c++}if(e[i]>1.6*av/c){let k=0;for(let j=i-5;j<=i+5;j++)k=Math.max(k,c0[j]||0);o.push({i,s:e[i]/(av/c),k})}}const ks=quant(o.map(a=>a.k),.85)||1;for(const a of o)a.k/=ks;return o}

/* the quick tones of the right hand: each key is followed by itself, because a riff changes tone while the rest of the chord stands. -> [{a,z (frames),m,l}] */
function quick(x,lo,hi,not,g){const V=keyLevels(x,{lo:lo-3,hi:hi+3,win:2700}),n=V.n,K=V.K,b0=V.lo,at=(i,m)=>V.L[clamp(i,0,n-1)*K+m-b0],O=not.map(([y,d])=>[keyLevels(y,{lo:lo-3,hi:hi+3,win:2700}).L,d]),T=new Float32Array(n),o=[];
 for(let i=0;i<n;i++){let t=-120;for(let m=lo;m<=hi;m++)t=Math.max(t,at(i,m));T[i]=t}const G=quant(T,.75),R=new Float32Array(n);for(let i=0;i<n;i++){let t=G-14;for(let j=Math.max(0,i-50);j<Math.min(n,i+50);j+=2)t=Math.max(t,T[j]);R[i]=t}
 for(let m=lo;m<=hi;m++)for(let i=0;i<n;i++){if(at(i,m)<R[i]-12)continue;let j=i,q=0,pk=-120;const s=i;for(;j<n&&q<5;j++){const v=at(j,m);if(v>pk)pk=v;if(v<R[j]-17||v<pk-12)q++;else q=0}const e=j-q;i=j;if(e-s<9)continue;
   /* struck again without being let go for long */let a=s;const med=(M,L,p,z)=>quant(Array.from({length:z-p},(_,k)=>L[(p+k)*K+M-b0]),.5),put=(p,z)=>{const l=med(m,V.L,p,z);if(z-p<9||O.some(([L,d])=>med(m,L,p,Math.min(z,L.length/K))+d>l)||[-2,-1,1,2].some(d=>l<med(m+d,V.L,p,z)-4)||m-12>=lo-3&&l<med(m-12,V.L,p,z)-6)return;o.push({a:p,z,m,l:l-G+g})};
   for(let k=s+9;k<e-9;k++){const v=at(k,m);if(v>at(k-1,m)||v>at(k+1,m))continue;let u=-120,w=-120;for(let c=Math.max(a,k-14);c<k;c++)u=Math.max(u,at(c,m));for(let c=k+1;c<=Math.min(e,k+14);c++)w=Math.max(w,at(c,m));if(Math.min(u,w)-v>4){put(a,k);a=k+1;k+=8}}put(a,e)}
 return o}

/* where the bass comes in: the sound under 150 Hz grows quickly, although no key click is heard */
function swells(x){const n=Math.floor(x.length/H),e=new Float32Array(n);let y=0,z=0;const a=1-Math.exp(-2*Math.PI*130/SR),env=new Float32Array(n);for(let i=0;i<n;i++){let s=0;for(let j=0;j<H;j++){y+=a*(x[i*H+j]-y);z+=a*(y-z);s+=z*z}env[i]=s/H}
 for(let i=0;i<n;i++){let s=0,c=0;for(let j=Math.max(0,i-3);j<=Math.min(n-1,i+3);j++){s+=env[j];c++}e[i]=10*Math.log10(s/c+1e-9)}
 const g=quant(e,.8),o=[];for(let i=8;i<n-8;i++){const d=e[i+6]-e[i-6];if(d<5||e[i+7]<g-14)continue;let top=true;for(let j=Math.max(6,i-15);j<=i+15&&j<n-6;j++)if(e[j+6]-e[j-6]>d||e[j+6]-e[j-6]===d&&j<i){top=false;break}if(top)o.push({i,s:1.6+d/20,k:0})}return o}

/* x: mono at 22050 Hz, G: {beats}. The recording is cut where a hand comes down; which tones stand in each piece is read from a spectrum as long as the piece, and for every tone it is asked
   whether it was struck again there and when it was let go. not: [[track, dB]], tracks that leak into this one. -> notes {t,d,m,v} on the song's sixteenths */
export function struckTones(x,{beats},{lo=40,hi=74,poly=5,on=15,div=4,not=[],riff=57}={}){
 const {L:Q,n,K,lo:b0}=keyLevels(x,{hi:Math.max(84,hi),win:1300}),qk=(i,m)=>Q[clamp(i,0,n-1)*K+m-b0];
 const A=[];for(const a of [...attacks(x),...swells(x)].filter(a=>a.s>1.9||a.k>.4).sort((p,q)=>p.i-q.i)){const p=A.at(-1);if(p&&a.i-p.i<18){if(a.s+a.k>p.s+p.k)A[A.length-1]={...a};continue}A.push({...a})}
 if(!A.length||A[0].i>20)A.unshift({i:0,s:1,k:0});
 const S=A.map((a,k)=>{const z=A[k+1]?.i??n,t0=a.i*DT+.03,t1=Math.min(z*DT+.02,a.i*DT+2.6);return {a:a.i,z,k:a.k,l:levels(x,t0,t1),no:not.map(([y,d])=>levels(y,t0,t1).map(v=>v+d))}});
 const top=S.map(s=>Math.max(...s.l.subarray(lo,hi+1))),g=quant(top,.75),dn=m=>m<50?10:m<56?3:0;
 for(let k=0;k<S.length;k++){const {l,no}=S[k],mx=Math.max(top[k],g-8),c=[];for(let m=lo;m<=hi;m++){const was=k&&S[k-1].on.has(m);if(l[m]<mx-on-dn(m)-(was?4:0))continue;
   if([[12,5],[19,5],[24,7],[28,7],[31,9]].some(([d,q])=>m-d>=36&&l[m]<l[m-d]-q))continue;if([-2,-1,1,2].some(d=>l[m]<l[m+d]-5)||m<54&&[1,2,3,4,5].some(d=>l[m]<l[m+d]-9))continue;if(no.some(v=>v[m]>l[m]))continue;
   c.push([l[m]+(was?3:0)+dn(m),m])}
  S[k].on=new Set(c.sort((p,q)=>q[0]-p[0]).slice(0,poly).map(v=>v[1]))}
 /* a tone that is there before and after a short piece was there all the time; one that is only in one short piece is chance */
 for(let k=1;k<S.length-1;k++)for(const m of S[k-1].on)if(S[k+1].on.has(m)&&S[k].z-S[k].a<45&&S[k].l[m]>top[k]-24)S[k].on.add(m);
 S.forEach((s,k)=>{for(const m of [...s.on])if(s.z-s.a<30&&!S[k-1]?.on.has(m)&&!S[k+1]?.on.has(m)&&s.l[m]<g-5)s.on.delete(m)});
 const N=riff<hi?quick(x,riff,hi,not,g):[];for(let m=lo;m<Math.min(hi+1,riff);m++){let o=null;S.forEach((s,k)=>{if(!s.on.has(m)){o=null;return}
   const low=Math.min(...s.on)===m;let mn=99,mx=-120;for(let j=s.a-14;j<=s.a+3;j++)mn=Math.min(mn,qk(j,m));for(let j=s.a+3;j<=s.a+18;j++)mx=Math.max(mx,qk(j,m));
   const again=mx-mn>6||low&&(s.k>.65||mx-mn>5);if(!o||again){o={a:s.a,z:s.z,m,l:s.l[m]};N.push(o)}else o.z=s.z;
   /* let go before the next hand comes down */let pk=-120;for(let q=s.a+4;q<Math.min(s.z,s.a+24);q++)pk=Math.max(pk,qk(q,m));let e=s.a+12,c=0;for(;e<o.z&&c<6;e++)c=qk(e,m)<pk-(m<50?9:11)?c+1:0;e-=c;if(o.z-e>8){o.z=e;o=null}})}
 const nb=beats.length-1,beat=t=>{let i=0,j=nb;while(j-i>1){const c=(i+j)>>1;beats[c]<=t?i=c:j=c}return i+(t-beats[i])/(beats[i+1]-beats[i])},q=t=>timeOf(beats,Math.round(beat(t)*div)/div);
 const out=[];for(const o of N){const t=Math.max(0,q(o.a*DT)),e=q(o.z*DT-.02);out.push({t:+t.toFixed(4),d:+(Math.max(.2,e-t)-.02).toFixed(4),m:o.m,v:+clamp(.72*10**((o.l-g)/40),.12,1).toFixed(2)})}
 out.sort((p,q)=>p.m-q.m||p.t-q.t);const R=[];for(const z of out){const p=R.at(-1);if(p&&p.m===z.m){if(z.t-p.t<.1){p.d=Math.max(p.d,z.t+z.d-p.t);continue}if(p.t+p.d>z.t-.04)p.d=+(z.t-p.t-.04).toFixed(4)}R.push(z)}
 return R.sort((p,q)=>p.t-q.t||p.m-q.m)}

/* a drum machine so quiet that its track counts as almost silent still carries the song. x: the drum track, bpm: what the click says.
   -> {beats, bpm, back: 0 or 1 (the beats with the snare are back, back+2 ...; -1 = no snare), hits} or null when there is no steady drummer in there */
export function faintDrums(x,bpm,dur){const N=512,h=110,n=Math.floor(x.length/h),e=new Float32Array(n);for(let i=0;i<n;i++){let p=0;for(let j=i*h;j<i*h+h;j++)p=Math.max(p,Math.abs(x[j]));e[i]=p}
 const top=quant(e,.98);if(top<.004)return null;const H=[];for(let i=2;i<n-2;i++){let b=1e-6;for(let j=Math.max(0,i-8);j<i-1;j++)b=Math.max(b,e[j]);if(e[i]>.2*top&&e[i]>3*b){let s=i*h-h,k=0,m=0;for(let j=0;j<440;j++)m=Math.max(m,Math.abs(x[s+j]||0));while(k<440&&Math.abs(x[s+k]||0)<.35*m)k++;H.push({t:(s+k)/SR,s});i+=16}}
 if(H.length<16)return null;
 let best={r:0};for(let b=bpm*.992;b<=bpm*1.008;b+=.01){let c=0,s=0;for(const a of H){const q=2*Math.PI*a.t*b/60;c+=Math.cos(q);s+=Math.sin(q)}const r=Math.hypot(c,s)/H.length;if(r>best.r)best={r,b,ph:Math.atan2(s,c)/(2*Math.PI)}}
 const P=60/best.b;if(best.r<.6||H.length<.4*(H.at(-1).t-H[0].t)/P)return null;
 let t0=((best.ph*P)%P+P)%P;const beats=[];for(let t=t0;t<dur+4*P;t+=P)beats.push(t);
 /* the snare is the hit with more sound above the kick drum's */
 const f=fftReal(N),w=new Float32Array(N).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),m=new Float32Array(N/2+1),B=[[],[]];for(const a of H){const k=Math.round((a.t-t0)/P);if(Math.abs(a.t-t0-k*P)>.12*P)continue;f(x,a.s,w,m);let lo=1e-9,hi=1e-9;for(let i=1;i<150;i++){const v=m[i]*m[i];if(i<6)lo+=v;else hi+=v}B[((k%2)+2)%2].push(10*Math.log10(hi/lo))}
 const a=quant(B[0],.5),b=quant(B[1],.5);return {beats,bpm:best.b,back:Math.abs(a-b)<3?-1:a>b?0:1,hits:H.length,sure:best.r}}

/* the drummer, written out: kick on every beat, snare on every other, from the first hit to the last */
export function faintPart({beats,back},from,to){const o=[];beats.forEach((t,i)=>{if(t<from-.05||t>to+.05)return;const n=(m,v)=>o.push({t:+Math.max(0,t).toFixed(4),d:.1,m,v});n(36,.8);if(back>=0&&i%2===back)n(38,.75);n(42,.5)});return o}
