// A flanger on a separated track (Dary, Dec 27: "saknar en gittar med flanger som finns i början"). The rebuilt sound of a part (ownsound.js) stands still; a flanger lets
// every overtone swell and fade as its comb slides. The split damages the sound too much to read the sweep straight from it, so it is matched instead: the part is played
// with its rebuilt sound, sent through flangers of different speed and width, and the one whose overtones wander most like the recording's is taken.
import {fft} from './analyze.js';
import {makeTone} from './ownsound.js';
const N=2048,HAN=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),EDGE=[500,1000,2000],BANDS=[[.2,.6],[.6,1.2],[1.2,2.4],[2.4,4.8]];
/* the passages where a chord or a note rings for more than 1.2 s before the next strong one; at most 16 s together */
function passages(notes){const S=[];for(const n of [...notes].sort((a,b)=>a.t-b.t)){const q=S.at(-1),w=n.v*Math.min(n.d,3);if(q&&n.t-q.t<.08){q.w+=w;q.e=Math.max(q.e,n.t+n.d)}else S.push({t:n.t,w,e:n.t+n.d})}
 let P=[];for(const part of [.35,.2,.1,.05]){const lim=[...S].sort((a,b)=>b.w-a.w)[Math.floor(S.length*part)]?.w||0,big=S.filter(s=>s.w>=lim);P=[];big.forEach((s,i)=>{const z=Math.min(big[i+1]?.t??1e9,s.e,s.t+4)-.12;if(z-s.t>1.3)P.push({a:s.t+.12,z,w:s.w})});if(P.reduce((a,p)=>a+p.z-p.a,0)>8)break}
 let sum=0;return P.sort((a,b)=>b.w-a.w).filter(p=>(sum+=p.z-p.a)<16).sort((a,b)=>a.a-b.a)}
/* how much and how fast the overtones wander, dB per band of pitch and speed. K: the overtones to look at, one list per passage */
function wander(x,sr,P,K){const H=Math.round(sr/40),out=EDGE.concat(0).map(()=>BANDS.map(()=>0)),c=out.map(()=>1e-9),keep=[];P.forEach((p,pi)=>{const S=[];for(let o=Math.round(p.a*sr);o<p.z*sr;o+=H){const re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<N;i++)re[i]=(x[o-N/2+i]||0)*HAN[i];fft(re,im);S.push(Float64Array.from({length:N/2},(_,k)=>re[k]**2+im[k]**2))}
  const n=S.length,mu=new Float64Array(N/2);for(const s of S)for(let k=0;k<N/2;k++)mu[k]+=Math.sqrt(s[k])/n;let L=K?.[pi];if(!L){const top=Math.max(...mu);L=[];for(let k=19;k<450;k++){let m=mu[k]>top*.006;for(let q=-4;q<5&&m;q++)if(mu[k+q]>mu[k])m=false;if(m)L.push(k)}L=L.sort((a,b)=>mu[b]-mu[a]).slice(0,50)}keep.push(L);
  const u=Float64Array.from({length:n},(_,i)=>2*i/(n-1)-1);for(const k of L){const y=S.map(s=>10*Math.log10(Math.max(s[k-1],s[k],s[k+1])+1e-9)),b=curve(u,y),w=y.map((v,i)=>Math.max(-20,Math.min(20,v-b[0]-b[1]*u[i]-b[2]*u[i]*u[i]))*(.5-.5*Math.cos(2*Math.PI*i/n)));
   let e=EDGE.findIndex(f=>k*sr/N<f);if(e<0)e=3;c[e]++;BANDS.forEach(([lo,hi],q)=>{let s=0,m=0;for(let f=lo+.1;f<hi;f+=Math.max(.1,.5*40/n)){let a=0,d=0;for(let i=0;i<n;i++){const g=2*Math.PI*f*i/40;a+=w[i]*Math.cos(g);d+=w[i]*Math.sin(g)}s+=(a*a+d*d)/n;m++}out[e][q]+=s/m})}});
 return {v:out.map((r,i)=>r.map(s=>10*Math.log10(s/c[i]+.1))),n:c,K:keep}}
function curve(u,y){const s=[0,0,0,0,0],v=[0,0,0];for(let i=0;i<u.length;i++){let p=1;for(let k=0;k<5;k++){s[k]+=p;if(k<3)v[k]+=p*y[i];p*=u[i]}}
 const A=[[s[0],s[1],s[2],v[0]],[s[1],s[2],s[3],v[1]],[s[2],s[3],s[4],v[2]]];for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(j!==i){const q=A[j][i]/(A[i][i]||1e-9);for(let k=i;k<4;k++)A[j][k]-=q*A[i][k]}return A.map((r,i)=>r[3]/(r[i]||1e-9))}
/* the flanger itself, for the comparison here. The app plays it with a DelayNode (ownsound.js tonePlayer) */
export function flange(x,sr,{rate,delay,depth,mix}){const y=new Float32Array(x.length);for(let i=0;i<x.length;i++){const p=i-(delay+depth*Math.sin(2*Math.PI*rate*i/sr))*sr/1000,k=Math.floor(p),f=p-k;y[i]=x[i]+(k>=0?mix*(x[k]*(1-f)+x[k+1]*f):0)}return y}
/* chans: the track; notes and timbre: the part. Gives {rate (Hz), delay, depth (ms), mix, was, now} : how far the wander is from the recording's without and with it, dB */
export async function matchSweep(chans,sr,notes,T){const P=passages(notes);if(P.length<2)return null;const end=Math.min(chans[0].length,Math.ceil((P.at(-1).z+.3)*sr)),org=Float32Array.from({length:end},(_,i)=>chans[0][i]+(chans[1]?.[i]??0)),dry=new Float32Array(end),Z=makeTone(T);
 for(const n of notes){const i0=Math.round(n.t*sr);if(i0>=end||n.m<Z.lo||n.m>Z.hi)continue;const z=Z.zones[Z.row[n.m-Z.lo]],r=2**((n.m-z.root)/12)*Z.sr/sr,ls=z.ls-z.off,le=z.le-z.off,e=Math.round((n.d+Z.rel*4)*sr);for(let j=0;j<e&&i0+j<end;j++){let p=j*r;if(p>=le)p=ls+(p-ls)%(le-ls);const t=j/sr;dry[i0+j]+=n.v*Z.data[0][z.off+Math.floor(p)]*(t>n.d?Math.exp(-(t-n.d)/Z.rel):1)}}
 let e0=0,e1=0;for(let i=0;i<end;i+=3){e0+=org[i]**2;e1+=dry[i]**2}const g=Math.sqrt(e0/(e1||1));for(let i=0;i<end;i++)dry[i]*=g;
 const A=wander(org,sr,P),far=x=>{const B=wander(x,sr,P,A.K);let s=0,w=0;A.v.forEach((r,i)=>r.forEach((v,q)=>{const c=Math.min(8,A.n[i]);s+=c*Math.abs(v-B.v[i][q]);w+=c}));return s/w};
 const was=far(dry),RATES=[.2,.3,.4,.55,.8,1.1,1.6],WIDE=[[.4,.3],[1.2,.95],[2.5,1],[2.5,2]],D=[];for(const rate of RATES){const r=[];for(const [delay,depth] of WIDE){r.push(far(flange(dry,sr,{rate,delay,depth,mix:.8})));await new Promise(r=>setTimeout(r))}D.push(r)}
 /* speeds next to each other come out nearly alike, so each is judged together with its neighbours: a single lucky one does not win */
 let best=null;RATES.forEach((rate,i)=>WIDE.forEach(([delay,depth],q)=>{const a=D[i-1]?.[q]??D[i+1][q],b=D[i+1]?.[q]??D[i-1][q],s=(2*D[i][q]+a+b)/4;if(!best||s<best.s)best={rate,delay,depth,mix:.8,now:D[i][q],s}}));const {s,...w}=best;
 return {...w,was:+was.toFixed(2),now:+w.now.toFixed(2)}}
