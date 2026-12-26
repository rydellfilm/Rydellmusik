// How a song is played: which strokes the drums, the bass and the chord instruments make, how hard, how long they ring and where they rest,
// read from the split tracks and voted over all bars of a part. The band then plays the song's own rhythm instead of a genre's fixed pattern
// (Dary, Dec 27: "mesig, stirrig gitarr ur takt och med en märklig takt ... du hittar helt fel känsla i instrumenten").
// Pure functions on arrays at 22050 Hz, tested by tools/songfeel-check.mjs.
import {fft} from './analyze.js';
export const SR=22050;
const N=2048,DB=x=>10*Math.log10(x+1e-12),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),HN=n=>Float32Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/n)),W={};
const quant=(a,q)=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[clamp(Math.floor(q*s.length),0,s.length-1)]},med=a=>quant(a,.5);
/* power spectrum of len samples from i0 (zero-padded to N) */
function spec(x,i0,len){const w=W[len]||=HN(len),re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<len;i++)re[i]=(x[i0+i]||0)*w[i];fft(re,im);const m=new Float32Array(N/2);for(let k=0;k<N/2;k++)m[k]=(re[k]*re[k]+im[k]*im[k])/len;return m}
const band=(m,a,b)=>{let s=0;for(let k=Math.round(a*N/SR),e=Math.round(b*N/SR);k<e&&k<m.length;k++)s+=m[k];return s};
const rms=(x,a,b)=>{let s=0,n=0;for(let i=Math.max(0,Math.round(a*SR)),e=Math.min(x.length,Math.round(b*SR));i<e;i+=3){s+=x[i]*x[i];n++}return n?DB(s/n):-120};
export const timeAt=(B,y)=>{const k=clamp(Math.floor(y),0,B.length-2);return B[k]+(y-k)*(B[k+1]-B[k])};

/* how loud a track is in every bar, against its own strong bars (0 dB), and whether it plays at all there */
export function levels(x,B,bars){const L=Array.from({length:bars},(_,b)=>rms(x,timeAt(B,b*4),timeAt(B,b*4+4))),top=quant(L,.8);return {top,db:L.map(v=>v-top)}}

/* ---- drums: every sixteenth, what sounds there ---- */
export function drumSlots(x,B,bars){const S=[],l=Math.round(.075*SR);for(let s=0;s<bars*16;s++){const t=timeAt(B,s/4),a=spec(x,Math.round((t-.012)*SR),l),p=spec(x,Math.round((t-.07)*SR),Math.round(.05*SR)),q=spec(x,Math.round((t+.22)*SR),l);
  const f=m=>[band(m,35,75),band(m,75,130),band(m,140,300),band(m,1500,6000),band(m,7000,10900)].map(DB),A=f(a),P=f(p),Q=f(q);S.push({sub:A[0],low:A[1],body:A[2],noise:A[3],air:A[4],up:A.map((v,i)=>v-P[i]),tail:Q[4]-A[4]})}
 return S}
/* the drum pattern of some bars: [{s, m, v}] per sixteenth, by majority, and what each bar does on its own */
export function drumPart(S,cuts,on){const bars=S.length>>4,all=S.filter((_,i)=>on[i>>4]),R={low:quant(all.map(s=>s.low),.97),sub:quant(all.map(s=>s.sub),.95),body:quant(all.map(s=>s.body),.97),noise:quant(all.map(s=>s.noise),.97),air:quant(all.map(s=>s.air),.97)};
 const read=s=>{const o={};const sn=s.noise>R.noise-13&&s.body>R.body-16&&s.up[3]>7&&s.up[2]>4;if(sn)o[38]=clamp(1+(s.noise-R.noise)/36,.35,1);
  if(s.up[1]>7&&s.low>R.low-24&&(sn?s.sub>R.sub-9&&s.up[0]>8:s.low>s.body-9))o[36]=clamp(1+(s.low-R.low)/36,.35,1);
  if(!sn&&s.air>R.air-27&&s.up[4]>7&&s.air>s.noise-9)o[42]=clamp(.85+(s.air-R.air)/45,.3,.85);return o};
 const raw=S.map((s,i)=>on[i>>4]?read(s):{}),out=Array.from({length:bars},()=>[]);
 for(let c=0;c+1<cuts.length;c++){const a=cuts[c],z=cuts[c+1],L=[];for(let b=a;b<z;b++)if(on[b])L.push(b);if(!L.length)continue;const pat={};
  for(const m of [36,38,42])for(let q=0;q<16;q++){const v=L.map(b=>raw[b*16+q][m]).filter(Boolean);if(v.length>=Math.max(1,.5*L.length))(pat[m]||=[])[q]=med(v)}
  /* a tick under a kick or a snare is only heard through the pattern around it */
  if(pat[42]){const h=pat[42],n=h.filter(Boolean).length,off=[2,6,10,14].filter(q=>h[q]).length;if(off>=3||n>=6)for(let q=0;q<16;q+=n>=9?1:2)h[q]||=med(h.filter(Boolean))}
  for(const b of L){const last=b===z-1&&z<bars&&z-a>2;for(let q=0;q<16;q++)for(const m of [36,38,42]){const p=pat[m]?.[q],own=raw[b*16+q][m];if(last&&m!==42?own:p)out[b].push([q,m,+clamp((p&&own?.6*p+.4*own:own||p),.2,1).toFixed(3)])}}}
 return {bars:out,ref:R}}

/* ---- strokes of a bass, a guitar, an organ ---- */
/* r: how much of the sound just after a sixteenth is new (0 = it only rings on); lv: its level */
export function strokes(x,B,bars,lo=70,hi=2500){const n=bars*16,r=new Float32Array(n),lv=new Float32Array(n),a0=Math.round(lo*N/SR),b0=Math.round(hi*N/SR);
 for(let s=0;s<n;s++){const t=timeAt(B,s/4),a=spec(x,Math.round((t-.012)*SR)-N,N),b=spec(x,Math.round((t+.02)*SR),N);let Z=0,up=0;for(let k=a0;k<b0;k++){Z+=b[k];up+=Math.max(0,b[k]-a[k])}r[s]=Z>0?up/(Z+1e-9):0;lv[s]=DB(Z)}
 return {r,lv}}
/* the rhythm of some bars: which sixteenths are struck in most of them. floor = what "nothing new" looks like there (a distorted chord is never quite still) */
export function rhythm(S,L,{min=.2}={}){if(!L.length)return [];const m=[],h=[];for(let q=0;q<16;q++)m.push(med(L.map(b=>S.r[b*16+q])));const fl=quant(m,.25),top=Math.max(...m);if(top-fl<min)return [];
 for(let q=0;q<16;q++){const nb=Math.max(m[(q+15)%16],m[(q+1)%16]),need=q%4===0?.04:q%2===0?.1:.2;if(m[q]-fl>=min&&(m[q]-nb>=need||q===0)&&m[q]-fl>=.28*(top-fl))h.push({s:q,r:m[q],lv:med(L.map(b=>S.lv[b*16+q]))})}
 const ml=Math.max(...h.map(x=>x.lv));h.forEach((x,i)=>{x.v=clamp(1+(x.lv-ml)/26,.45,1);x.d=(h[i+1]?.s??16)-x.s});return h}
/* the note a bass plays at a moment: overtones added up, MIDI 28-55 */
export function bassNote(x,t,d){const len=Math.min(N,Math.max(900,Math.round(Math.min(d,.093)*SR))),m=spec(x,Math.round((t+.025)*SR),len),b=f=>{const k=f*N/SR,i=Math.floor(k);return Math.sqrt((m[i]||0)*(1-k+i)+(m[i+1]||0)*(k-i))};let best=0,p=0,sec=0;const sc=[];
 for(let q=28;q<=55;q++){const f=440*2**((q-69)/12);let s=0;[1,.9,.7,.5,.35].forEach((g,i)=>s+=g*b(f*(i+1)));sc.push([q,s])}for(const [q,s] of sc)if(s>best){best=s;p=q}for(const [q,s] of sc)if((q-p)%12&&Math.abs(q-p)>1)sec=Math.max(sec,s);return {m:p,sure:best>0?1-sec/best:0}}

/* the whole song. au: {drums,bass,other(+guitar+piano)}, R: tempo and chords (songread.js), plan: the parts (bandsong.js) */
export function feelOf(au,B,bars,cuts0){const L={},on={};for(const k of ['drums','bass','other'])if(au[k]){L[k]=levels(au[k],B,bars);on[k]=L[k].db.map(v=>v>(k==='drums'?-20:-15)&&L[k].top>-62)}
 /* a part also starts where a player comes in or stops, or gets much louder: held for at least two bars */
 const cut=new Set(cuts0),st=k=>{const o=(L[k]?.db||[]).map((v,b)=>!on[k][b]?0:v<-7?1:2);for(let b=1;b+1<o.length;b++)if(o[b]!==o[b-1]&&o[b+1]!==o[b])o[b]=o[b-1];return o};
 for(const k of Object.keys(L)){const o=st(k);for(let b=1;b<bars;b++)if(o[b]!==o[b-1]&&(b+1>=bars||o[b+1]===o[b]))cut.add(b)}
 const cuts=[...cut].sort((a,b)=>a-b).filter((c,i,a)=>!i||c===bars||c-a[i-1]>=1),F={cuts,on,db:Object.fromEntries(Object.entries(L).map(([k,v])=>[k,v.db])),top:Object.fromEntries(Object.entries(L).map(([k,v])=>[k,v.top]))};
 if(au.drums&&on.drums.some(Boolean)){const D=drumPart(drumSlots(au.drums,B,bars),cuts,on.drums);F.drums=D.bars}
 for(const k of ['bass','other'])if(au[k]){const S=strokes(au[k],B,bars,k==='bass'?35:90,k==='bass'?900:2500);F[k]=Array.from({length:bars},()=>null);
  for(let c=0;c+1<cuts.length;c++){const l=[];for(let b=cuts[c];b<cuts[c+1];b++)if(on[k][b])l.push(b);const h=rhythm(S,l,{min:k==='bass'?.2:.16});for(const b of l)F[k][b]=h.map(x=>({...x}))}}
 return F}
