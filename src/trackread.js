// One split track -> the notes that are played in it, as they are played: their own times, lengths and strengths, not moved to a grid
// (Dary, Dec 27: "målet är att bara sången är kvar från wav och alla övriga instrument spelas som midi", "bara härma det som spelas").
// What was heard comes from the note listener (bp-worker.js, raw: how sure it is of every start and every sounding note); the sound itself decides
// what is a note and what is only an overtone or a leftover of another track, how strong each note is, and how much of the track the notes explain.
import {fft} from './analyze.js';
import {frameTime} from './wellplayed.js';
export const SR=22050,N=4096,HOP=512;
const HAN=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),db=v=>10*Math.log10(v+1e-14);export const hz=m=>440*2**((m-69)/12);
/* power at every pitch-sized step, 43 times a second. chans: one or two channels of the track; both count, a wide synth can vanish when they are added */
export function powers(chans){const F=Math.max(1,Math.floor((chans[0].length-N)/HOP)+1),K=N/2,o=new Float32Array(F*K),re=new Float64Array(N),im=new Float64Array(N);
 for(let i=0;i<F;i++){for(let j=0;j<N;j++){re[j]=(chans[0][i*HOP+j]||0)*HAN[j];im[j]=chans[1]?(chans[1][i*HOP+j]||0)*HAN[j]:0}fft(re,im);
  for(let k=1;k<K;k++)o[i*K+k]=(re[k]*re[k]+im[k]*im[k]+re[N-k]*re[N-k]+im[N-k]*im[N-k])/2}
 return {o,F,K,at:t=>clamp(Math.round((t*SR-N/2)/HOP),0,F-1)}}
const peak=(P,i,f)=>{const k=f*N/SR,a=Math.max(1,Math.floor(k*2**(-.4/12))),b=Math.min(P.K-1,Math.ceil(k*2**(.4/12)));let m=0;for(let q=a;q<=b;q++)m=Math.max(m,P.o[i*P.K+q]);return m};
/* fr/on: 88 values a step, 0-255 */
export function readTrack({fr,on},P,{min=.09,low=70,one=false}={}){
 const F=Math.floor(fr.length/88),T=i=>frameTime(i),raw=[];
 for(let k=3;k<80;k++){const m=k+21;let i=0;
  while(i<F){if(fr[i*88+k]<=low){i++;continue}
   let j=i,gap=0,top=0,lastOn=i;const s=i;
   for(;j<F&&gap<18;j++){const v=fr[j*88+k];if(v>low){gap=0;top=Math.max(top,v)}else gap++;
    /* struck again: a clear new start well after the last one, and the sound really rises */
    if(j>lastOn+10&&on[j*88+k]>(j-lastOn>43?200:150)&&on[j*88+k]>=(on[(j-1)*88+k]||0)&&on[j*88+k]>=(on[(j+1)*88+k]||0)){const a=peak(P,P.at(T(j)-.09),hz(m)),b=peak(P,P.at(T(j)+.12),hz(m));if(db(b)-db(a)>(j-lastOn>43?6:3))break}}
   const e=j-gap;let st=s;for(let q=Math.max(0,s-3);q<Math.min(F,s+10);q++)if(on[q*88+k]>on[st*88+k])st=q;const ons=Math.max(...[-3,-2,-1,0,1,2,3,4,5,6].map(q=>on[(s+q)*88+k]||0)),t=T(st<s+10?st:s),d=T(e)-t;
   if(d>=min&&top>95){const a=P.at(t+.06),z=Math.max(a,P.at(t+Math.min(d,1.2)));let x=0;for(let q=a;q<=z;q++)x=Math.max(x,peak(P,q,hz(m)));raw.push({t,d,m,on:ons,top,p:db(x)})}
   i=Math.max(j,s+1)}}
 if(!raw.length)return [];
 const loud=[...raw].map(n=>n.p).sort((a,b)=>a-b)[Math.floor(raw.length*.9)],over=(a,b)=>(Math.min(a.t+a.d,b.t+b.d)-Math.max(a.t,b.t))/Math.min(a.d,b.d);
 raw.sort((a,b)=>a.t-b.t||a.m-b.m);
 const L=raw.filter(n=>{if(n.p<loud-26)return false;
  for(const q of raw){if(q===n)continue;if(q.t>n.t+n.d)break;const o=over(n,q);if(o<.5)continue;const up=n.m-q.m;
   if([12,19,24,28,31,34,36,38,40].includes(up)&&(one?q.p>n.p-24:q.p>n.p-(up===12?2:up===19?0:-4)&&(n.on<200||q.on>n.on)))return false; /* an overtone of a note below */
   if(up===-12&&q.p>n.p+14&&n.on<q.on)return false} /* a shadow an octave under */
  return true});
 /* a held note that the listener loses for a moment is still the same note: joined, unless it is clearly struck again */
 {const by={};for(let i=0;i<L.length;i++){const n=L[i],a=by[n.m];if(a&&n.t-(a.t+a.d)<.35&&n.t>a.t){const x=peak(P,P.at(n.t-.09),hz(n.m)),y=peak(P,P.at(n.t+.12),hz(n.m));if(!(n.on>150&&db(y)-db(x)>6)){a.d=Math.max(a.d,n.t+n.d-a.t);a.p=Math.max(a.p,n.p);L.splice(i--,1);continue}}by[n.m]=n}}
 /* a line: one note at a time, the strongest, each held until the next one */
 const out=[];for(const n of L){const q={t:n.t,d:n.d,m:n.m,p:n.p,on:n.on};if(one){const l=out.at(-1);if(l&&q.t<l.t+l.d-.03){const ov=l.t+l.d-q.t;if(q.t-l.t<.06){if(q.p<=l.p)continue;out.pop()}else if(q.p<l.p-14&&q.d<l.d)continue;else l.d=Math.min(l.d,Math.max(.05,l.d-ov))}}out.push(q)}
 for(const n of out)n.v=+clamp(.86+(n.p-loud)*.022,.25,1).toFixed(3);
 return out}
/* how much of the track's sound the notes explain, 0..1: its power on the notes and their overtones, against everything between 80 Hz and 5 kHz */
export function explained(P,notes){let all=0,got=0;const lo=Math.ceil(80*N/SR),hi=Math.floor(5000*N/SR),S=[...notes].sort((a,b)=>a.t-b.t),ok=new Uint8Array(P.K);let per=[];
 for(let i=0;i<P.F;i+=2){const t=(i*HOP+N/2)/SR;ok.fill(0);for(const n of S){if(n.t>t+.09)break;if(n.t+n.d<t-.25)continue;for(let h=1;h<=16;h++){const k=hz(n.m)*h*N/SR;if(k>hi+2)break;for(let q=Math.floor(k*2**(-.45/12));q<=Math.ceil(k*2**(.45/12));q++)if(q<P.K)ok[q]=1}}
  let a=0,g=0,c=0;for(let k=lo;k<=hi;k++){const v=P.o[i*P.K+k];a+=v;if(ok[k])g+=v}all+=a;got+=g;per.push([a,g])}
 return {share:got/(all||1),per}}
/* one line or chords: how often more than one real note sounds */
export const together=N=>{let a=0,b=0;for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length&&N[j].t<N[i].t+N[i].d;j++)a+=Math.min(N[i].t+N[i].d,N[j].t+N[j].d)-N[j].t;for(const n of N)b+=n.d;return b?a/b:0};
