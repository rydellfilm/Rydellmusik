/* Pitch of one plucked string, for the guitar tuner (src/tuner.js). No imports, so tools/tuner-check.mjs can run it in Node.
   1) a quarter-rate copy finds the period (normalised autocorrelation, first strong peak, so overtones do not win)
   2) the note itself and its first overtones are then measured one by one in the full-rate signal, and weighed together */
const nsdf=(x,W,L)=>{let r=0,m=0;for(let i=0;i<W;i++){const a=x[i],b=x[i+L];r+=a*b;m+=a*a+b*b}return m?2*r/m:0};
const top=(a,b,c)=>{const d=a-2*b+c;return d<0?.5*(a-c)/d:0}; /* where the peak really is, between the samples */
/* x: at least 8192 samples at 44.1 or 48 kHz. Returns {f (Hz), clear (0..1), rms} ; f is 0 when there is no clear tone */
export function pitch(x,sr,lo=50,hi=1100){
 const N=x.length;let mean=0;for(const v of x)mean+=v;mean/=N;let e=0;for(const v of x)e+=(v-mean)**2;const rms=Math.sqrt(e/N),none={f:0,clear:0,rms};if(rms<3e-4)return none;
 const D=4,n=N/D|0,y=new Float32Array(n);{let a=0,b=0,c=0;const k=1-Math.exp(-2*Math.PI*1500/sr);for(let i=0;i<n*D;i++){a+=k*(x[i]-mean-a);b+=k*(a-b);c+=k*(b-c);if(i%D===D-1)y[i/D|0]=c}} /* low-pass, then every 4th sample */
 const W=n>>1,l0=Math.max(2,Math.floor(sr/D/hi)-1),l1=Math.min(W-1,Math.ceil(sr/D/lo)+1),q=new Float32Array(l1+2);for(let L=1;L<=l1+1;L++)q[L]=nsdf(y,W,L);
 let L=1;while(L<l1&&q[L]>0)L++; /* past the peak at lag 0 */
 const pk=[];let best=0;for(L=Math.max(L,l0);L<=l1;L++)if(q[L]>0&&q[L]>q[L-1]&&q[L]>=q[L+1]){pk.push(L);best=Math.max(best,q[L])}
 if(best<.8)return none;const p=pk.find(i=>q[i]>=best*.87);
 return {f:refine(x,sr,sr/D/(p+top(q[p-1],q[p],q[p+1]))),clear:q[p],rms}}
/* strength of one frequency in the signal, soft-edged (Hann) so neighbouring strings that ring along do not disturb */
let HN=new Float32Array(0);const mag=(x,sr,f)=>{const N=x.length,w=2*Math.PI*f/sr,cr=Math.cos(w),ci=Math.sin(w);let c=1,s=0,re=0,im=0;for(let i=0;i<N;i++){const v=x[i]*HN[i];re+=v*c;im+=v*s;const t=c*cr-s*ci;s=s*cr+c*ci;c=t}return Math.sqrt(re*re+im*im)};
function refine(x,sr,f){const N=x.length,d=sr/N/2;if(HN.length!==N)HN=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N));
 const H=[1,2,3,4].filter(h=>h*f<sr*.4),A=H.map(h=>mag(x,sr,h*f)),mx=Math.max(...A);let num=0,den=0,f1=f;
 H.forEach((h,k)=>{if(A[k]<mx*.08)return;let g=h*f1,m=0;for(let n=0;n<5;n++){const a=Math.log(mag(x,sr,g-d)+1e-9),b=Math.log(m=mag(x,sr,g)+1e-9),c=Math.log(mag(x,sr,g+d)+1e-9),s=a-2*b+c<0?Math.max(-1,Math.min(1,top(a,b,c))):c>a?1:-1;g+=s*d;if(Math.abs(s)<.002)break}
  if(Math.abs(g/h/f-1)>.03)return;const w=(h*m)**2;num+=w*g/h;den+=w;f1=num/den});
 return den?f1:f}
export const NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const midi=f=>69+12*Math.log2(f/440);
export const noteName=m=>NAMES[((m%12)+12)%12]+(Math.floor(m/12)-1);
export const TUNINGS=[
 ['std','Standard (E A D G B E)',[40,45,50,55,59,64]],
 ['half','Half step down (Eb)',[39,44,49,54,58,63]],
 ['full','Whole step down (D)',[38,43,48,53,57,62]],
 ['dropd','Drop D (D A D G B E)',[38,45,50,55,59,64]],
 ['dadgad','DADGAD',[38,45,50,55,57,62]],
 ['openg','Open G (D G D G B D)',[38,43,50,55,59,62]],
 ['opend','Open D (D A D F# A D)',[38,45,50,54,57,62]],
 ['bass','Bass (E A D G)',[28,33,38,43]],
 ['any','Any note',[]]];
/* the string (or, with "Any note", the note) this pitch belongs to, and how far off it is. lock = string number picked by hand, or -1 */
export function target(f,notes,lock=-1){const m=midi(f);if(!notes.length){const t=Math.round(m);return {i:-1,t,cents:(m-t)*100}}
 let i=lock;if(!(i>=0&&i<notes.length)){i=0;notes.forEach((n,k)=>{if(Math.abs(m-n)<Math.abs(m-notes[i]))i=k})}return {i,t:notes[i],cents:(m-notes[i])*100}}
