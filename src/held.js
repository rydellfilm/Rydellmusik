// Organs, strings and other players who hold their tones, in a song without drums (Dary, Dec 25: "hela separate är ett fiasko … gå till grunden").
// The note listener (basic-pitch) hears starts. A held chord has none, and the tremble of an organ was written as the same key struck again and again: 2729 notes, half of them
// shorter than .14 s. So a held part is read the other way round: which tones really stand in the sound during each half bar, from the peaks of a long spectrum.
// Pure functions, tested by tools/wellplayed-check.mjs.
import {SR,fftReal,timeOf,beatGrid,sinks} from './wellplayed.js';
import {readChords} from './songband.js';
import {struckTones,faintDrums,faintPart} from './struck.js';
const Z=65536,F1=SR/Z,LO=36,HI=95,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const quant=(a,q)=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[Math.min(s.length-1,Math.floor(q*s.length))]:0};
let fft=null;

/* level (dB) of every key between two times. Only a real peak counts, not the slope of a neighbour */
export function levels(x,t0,t1){fft||=fftReal(Z);const a=Math.max(0,Math.round(t0*SR)),n=Math.min(Z,Math.round(t1*SR)-a),o=new Float32Array(128).fill(-180);if(n<2000)return o;
 const s=new Float32Array(Z),w=new Float32Array(Z).fill(1),m=new Float32Array(Z/2+1);for(let i=0;i<n;i++)s[i]=(x[a+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/n));fft(s,0,w,m);
 const W=Math.round(7/F1);for(let k=LO;k<=HI;k++){const c=440*2**((k-69)/12),lo=Math.floor(c*2**(-.55/12)/F1),hi=Math.floor(c*2**(.55/12)/F1);let j=lo;for(let i=lo;i<hi;i++)if(m[i]>m[j])j=i;let top=0;for(let i=Math.max(0,j-W);i<=j+W;i++)top=Math.max(top,m[i]);if(m[j]>=.999*top)o[k]=20*Math.log10(m[j]+1e-9)}
 return o}

/* A song without drums often still runs on a click ("Osa-Aikatyötön": 125.54 all the way), and then the beat must not be dragged about by soft starts the way beatGrid() follows a drummer.
   One steady pulse for the whole song is used when it fits the whole song as well as it fits any 20 seconds of it. -> beats, or null when the players really drift */
export function click(tracks,bpm,dur){const H=221,N=1024,f=fftReal(N),w=new Float32Array(N).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),m=new Float32Array(N/2+1),dt=H/SR,n=Math.floor(dur/dt),E=new Float32Array(n);
 for(const x of tracks){const p=new Float32Array(N/2+1),e=new Float32Array(n);let c=new Float64Array(n+1);for(let i=0;i<n;i++){f(x,i*H-N/2,w,m);let s=0;for(let b=3;b<400;b++){const v=Math.log1p(20*m[b]);s+=Math.max(0,v-p[b]);p[b]=v}e[i]=s;c[i+1]=c[i]+s}
  let sum=1e-9;for(let i=0;i<n;i++){const a=Math.max(0,i-40),b=Math.min(n,i+40);e[i]=Math.max(0,e[i]-(c[b]-c[a])/(b-a));sum+=e[i]}for(let i=0;i<n;i++)E[i]+=e[i]/sum}
 const wave=(per,a,b)=>{let re=0,im=0,s=1e-12;for(let i=a;i<b;i++){const q=2*Math.PI*i*dt/per;re+=E[i]*Math.cos(q);im+=E[i]*Math.sin(q);s+=E[i]}return {r:Math.hypot(re,im)/s,ph:Math.atan2(im,re)/(2*Math.PI)}};
 let best={r:-1},B=bpm;for(let b=bpm*.99;b<=bpm*1.01;b+=.01){const v=wave(30/b,0,n);if(v.r>best.r){best=v;B=b}} /* eighths: singers and organs start on them, on the beat or not */
 const W=Math.min(Math.round(20/dt),n>>1),R=[];for(let a=0;a+W<=n;a+=W)R.push(wave(30/B,a,a+W).r);const part=R.reduce((a,b)=>a+b,0)/(R.length||1);if(R.length<2||best.r<.7*part||best.r<.05)return null;
 const P=60/B,t8=((best.ph*P/2)%(P/2)+P/2)%(P/2),on=wave(P,0,n).ph*P,near=t=>{const d=((t-on)%P+P)%P;return Math.min(d,P-d)};let t=near(t8)<=near(t8+P/2)?t8:t8+P/2;while(t>.02)t-=P;const o=[];for(;o.length<8||o.at(-1)<dur+4*P;t+=P)o.push(t);o.bpm=B;o.sure=best.r/part;return o}

/* where the bar begins: the beat where the harmony moves the most, and again two beats later. 0-7, in eighths */
export function turn(x,{beats,bars}){const n=bars*8,C=[];for(let e=0;e<n;e++){const l=levels(x,timeOf(beats,e/2),timeOf(beats,(e+1)/2)),c=new Float32Array(12);let s=1e-9;for(let k=48;k<84;k++)c[k%12]+=10**(l[k]/20);for(const v of c)s+=v*v;C.push(c.map(v=>v/Math.sqrt(s)))}
 const o=new Array(8).fill(0);for(let e=2;e+2<n;e++){let d=0;for(let i=0;i<12;i++)d+=(C[e-1][i]+C[e-2][i]-C[e][i]-C[e+1][i])**2;o[e%8]+=d}
 const h=[0,1,2,3].map(i=>o[i]+o[i+4]),a=h.indexOf(Math.max(...h));return {at:o[a]>=o[a+4]?a:a+4,all:o}}

/* how much there is between 1.9 and 3.8 kHz (dB) */
export function edge(x){const N=2048,f=fftReal(N),w=new Float32Array(N).map((_,i)=>(.5-.5*Math.cos(2*Math.PI*i/N))/N),m=new Float32Array(N/2+1);let s=0,c=0;for(let i=0;i+N<x.length;i+=4096){f(x,i,w,m);for(let b=176;b<352;b++)s+=m[b]*m[b];c++}return 10*Math.log10(s/(c||1)+1e-14)}

export const ORGAN={lo:47,hi:72,on:11,off:16,poly:4},GUITAR={lo:52,hi:79,on:9,off:15,poly:2};
/* x: mono at 22050 Hz. G: {beats,bars} -> notes {t,d,m,v} */
export function heldTones(x,{beats,bars},{lo,hi,on,off,poly}){
 const T=e=>timeOf(beats,e/2),H=[];for(let e=0;e<bars*8;e+=4)if(T(e+4)>.3&&T(e)<x.length/SR-.3)H.push(e);if(!H.length)return [];
 const L=H.map(e=>levels(x,Math.max(0,T(e)+.05),T(e+4)+.02)),top=L.map(l=>Math.max(...l)),g=quant(top,.75),A=H.map(()=>new Uint8Array(128));
 H.forEach((_,k)=>{const l=L[k],mx=Math.max(g-9,...l.subarray(lo,hi+1)),prev=k?A[k-1]:A[0],c=[];
  for(let m=lo;m<=hi;m++){const was=k&&prev[m];if(l[m]<mx-(was?off:on+(m<58?3:0)))continue;
   if([[12,5],[19,5],[24,7],[28,7],[31,9]].some(([d,z])=>m-d>=LO&&l[m]<l[m-d]-z))continue; /* an overtone */
   if([-2,-1,1,2].some(d=>l[m]<l[m+d]-7))continue;c.push([l[m]+(was?3:0),m])}
  c.sort((a,b)=>b[0]-a[0]);for(const [,m] of c.slice(0,poly))A[k][m]=1});
 /* a hole of one half bar in a held tone is no release, and one lone half bar is no tone unless it is loud */
 const n=H.length,out=[];for(let m=lo;m<=hi;m++){for(let k=1;k<n-1;k++)if(A[k-1][m]&&A[k+1][m])A[k][m]=1;for(let k=0;k<n;k++)if(A[k][m]&&!(k&&A[k-1][m])&&!(k+1<n&&A[k+1][m])&&L[k][m]<top[k]-6)A[k][m]=0;
  for(let k=0;k<n;){if(!A[k][m]){k++;continue}let j=k,s=0;while(j<n&&A[j][m])s+=L[j++][m];const t=Math.max(0,T(H[k]));out.push({t:+t.toFixed(4),d:+(T(H[j-1]+4)-t-.01).toFixed(4),m,v:+clamp(.72*10**((s/(j-k)-g)/50),.45,.85).toFixed(2)});k=j}}
 return out.sort((a,b)=>a.t-b.t||a.m-b.m)}

/* the key from held tones and the singing: how long every tone sounds (Krumhansl-Schmuckler) */
const KMA=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],KMI=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
export function keyOf(lists){const h=new Float64Array(12);for(const [L,w] of lists)for(const n of L)h[n.m%12]+=n.d*w;const cor=(a,b)=>{const p=a.reduce((x,y)=>x+y,0)/12,q=b.reduce((x,y)=>x+y,0)/12;let s=0,u=0,v=0;for(let i=0;i<12;i++){s+=(a[i]-p)*(b[i]-q);u+=(a[i]-p)**2;v+=(b[i]-q)**2}return s/Math.sqrt(u*v||1)};
 let best=[-9,0,false];for(let k=0;k<12;k++)for(const mi of [false,true]){const r=cor([...h.keys()].map(i=>h[(i+k)%12]),mi?KMI:KMA);if(r>best[0])best=[r,k,mi]}return {key:best[1],minor:best[2],fit:best[0]}}

/* does this track stand still like an organ, or is it struck and plucked? Its loud moments hardly sink within .6 s, and a new tone comes in little louder than the sound that already is there
   (measured: Dary's organ 2.1, other organs 1.5-2.5, guitars and pianos 3.1 and up) */
export function stands(x){if(sinks(x)>=9)return false;const H=221,N=1024,f=fftReal(N),w=new Float32Array(N).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),m=new Float32Array(N/2+1),p=new Float32Array(N/2+1),n=Math.min(Math.floor(x.length/H),18000),e=[];let r=0;for(const v of x)r+=v*v;r=Math.sqrt(r/x.length)||1;
 for(let i=0;i<n;i++){f(x,i*H-N/2,w,m);let s=0;for(let b=3;b<200;b++){const v=Math.log1p(m[b]/r);s+=Math.max(0,v-p[b]);p[b]=v}e.push(s)}
 const pk=[];for(let i=0;i+50<n;i+=50){let q=0;for(let j=i;j<i+50;j++)q=Math.max(q,e[j]);pk.push(q)}return quant(pk,.5)<2.8*(quant(e,.5)||1e-9)}

/* a whole song of held tones. audio: {other, guitar?, singing...} mono at 22050 Hz, voices: sung() with its duo already heard. -> the same shape as fromHeard() in wellplayed.js */
export function heldSong({audio,A,dur,sing,faint}){const tr=['vocals','other','guitar'].map(k=>audio[k]).filter(Boolean),PC=click(tr.slice(0,2),A.bpm,dur),FD=faint&&faintDrums(faint,PC?.bpm||A.bpm,dur),P0=FD?FD.beats:PC,bpm=FD?.bpm||PC?.bpm||A.bpm;let beats=P0||beatGrid(audio,A.bpm,A.d0,dur),bars=Math.floor((beats.length-1)/4);
 let at=turn(audio.other,{beats,bars}),o8=at.all;at=at.at;if(FD){const c=(FD.back<0?[0,1,2,3]:[1-FD.back,3-FD.back]).map(b=>b*2);at=c.reduce((p,q)=>o8[q]>o8[p]?q:p)} /* with a drummer, however faint, the bar starts on one of the kick drum's beats */if(at){const P=60/bpm;beats=Array.from(beats,(_,i)=>timeOf(beats,i+at/2>beats.length-1?beats.length-1:i+at/2));for(let i=1;i<=4;i++)beats.unshift(beats[0]-P);const n=beats.length;while(beats[n-1]-beats[n-2]<.5*P){beats.pop();if(beats.length<n)break}while(beats.at(-1)<dur+2*P)beats.push(beats.at(-1)+P);bars=Math.floor((beats.length-1)/4)}
 beats=Array.from(beats);const G={beats,bars,div:4},leak=(...L)=>L.filter(([y])=>y),parts={other:struckTones(audio.other,G,{not:leak([audio.vocals,2],[faint,-3],[audio.guitar,3])})};if(audio.guitar)parts.guitar=struckTones(audio.guitar,G,{lo:52,hi:79,poly:2,on:12,riff:99,not:leak([audio.vocals,2],[audio.other,-6])});
 if(FD)parts.drums=faintPart(FD,0,dur-.5);
 const S=sing?sing(G):{upper:[],lower:[]};if(S.upper.length)parts.voice1=S.upper;if(S.lower.length)parts.voice2=S.lower;
 const K=keyOf([[parts.other,1],[parts.guitar||[],.3],[S.upper,.6],[S.lower,.4]]);
 const beat=t=>{let i=0;while(i<beats.length-2&&beats[i+1]<=t)i++;return i+(t-beats[i])/(beats[i+1]-beats[i])},c=readChords({bpm:60,qpb:4,parts:[parts.other,parts.guitar||[]].map(ns=>({slot:'gtr',notes:ns.map(n=>({t:beat(n.t),d:Math.max(.1,beat(n.t+n.d)-beat(n.t)),m:n.m,v:n.v}))}))},{k:K.key,minor:K.minor});
 return {...G,bpm,d0:beats[0],key:K.key,minor:K.minor,chords:Array.from({length:bars},(_,b)=>c[b]||null),parts,steady:!!P0}}
