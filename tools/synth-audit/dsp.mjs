// small analysis helpers for the synth audit (FFT, Welch spectrum, envelope, pitch track)
export function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const p=i+k,q=p+len/2,tr=re[q]*cr-im[q]*ci,ti=re[q]*ci+im[q]*cr;re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
export function welch(x,N=8192,from=0){const P=new Float64Array(N/2);let c=0;const w=Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N));
 for(let s=from;s+N<=x.length;s+=N/2){const re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<N;i++)re[i]=x[s+i]*w[i];fft(re,im);for(let k=0;k<N/2;k++)P[k]+=re[k]*re[k]+im[k]*im[k];c++}
 for(let k=0;k<N/2;k++)P[k]/=Math.max(1,c);return P}
export const db=x=>10*Math.log10(Math.max(1e-30,x));
export function bandDb(P,sr,f,N=8192){const k=Math.round(f/sr*N);let s=0,c=0;for(let i=Math.max(1,k-2);i<=k+2&&i<P.length;i++){s+=P[i];c++}return db(s/c)}
export function env(x,sr,ms=2){const h=Math.round(sr*ms/1000),o=[];for(let i=0;i+h<=x.length;i+=h){let s=0;for(let j=0;j<h;j++)s+=x[i+j]*x[i+j];o.push(Math.sqrt(s/h))}return o}
/* zero-crossing pitch track, Hz per window */
export function pitch(x,sr,win=.05){const h=Math.round(sr*win),o=[];for(let i=0;i+h<=x.length;i+=h){let first=-1,last=-1,c=0;for(let j=i+1;j<i+h;j++)if(x[j-1]<0&&x[j]>=0){const f=j-1+(-x[j-1])/(x[j]-x[j-1]);if(first<0)first=f;last=f;c++}o.push(c>1?(c-1)*sr/(last-first):0)}return o}
export function peakHz(P,sr,N=8192,lo=20){let b=0,k0=Math.ceil(lo/sr*N);for(let k=k0;k<P.length;k++)if(P[k]>P[b]||b<k0)b=k;return b*sr/N}
