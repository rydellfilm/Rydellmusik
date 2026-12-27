// Separated tracks -> notes with a sound of their own, instead of the recording itself (Dary, Dec 27: "målet är att bara sången är kvar från wav och alla
// övriga instrument spelas som midi"). Tracks that turn out to be the same instrument are played as one, every note is read as it is played
// (trackread.js) and the sound is rebuilt from the track's own overtones (ownsound.js).
import {powers,readTrack,explained,together,SR} from './trackread.js';
import {ownSound,twoSounds} from './ownsound.js';
import {fitNotes} from './tonefit.js';
/* how much two tracks play the same notes at the same time: the split often puts one synth in both "guitar" and "strings" */
export function alike(a,b){let ab=0,aa=0,bb=0;for(let i=0;i<Math.min(a.fr.length,b.fr.length);i++){const x=Math.max(0,a.fr[i]-70),y=Math.max(0,b.fr[i]-70);ab+=x*y;aa+=x*x;bb+=y*y}return ab/(Math.sqrt(aa*bb)||1)}
/* The split can also break one instrument in pieces that take turns: a guitar with an effect was "piano" for 7 s, then "plucked", with the rest of it in "synth" (Dary, Dec 27:
   "saknar en gittar med flanger som finns i början"). The sign is that one track stops or starts where another starts or stops, much more often than by chance */
const events=x=>{const n=SR/2,e=[];for(let i=0;i+n<=x.length;i+=n){let s=0;for(let j=i;j<i+n;j+=2)s+=x[j]*x[j];e.push(10*Math.log10(s*2/n+1e-9))}const top=[...e].sort((a,b)=>a-b)[Math.floor(e.length*.95)],o=[];let was=null;e.forEach((v,i)=>{const s=v>top-15?1:v<top-28?0:null;if(s==null||s===was)return;if(was!=null)o.push([i,s]);was=s});return {o,n:e.length}};
export function turns(A,B){const a=A.o,b=B.o,n=Math.min(A.n,B.n);if(a.length<4||b.length<4)return 0;const hit=(a,b,d)=>a.filter(([p,s])=>b.some(([q,u])=>u!==s&&Math.abs(((q+d)%n)-p)<=5)).length/a.length,at=d=>Math.min(hit(a,b,d),hit(b,a,n-d)),by=[];for(let d=14;d<n-14;d+=7)by.push(at(d));return at(0)-by.reduce((x,y)=>x+y,0)/(by.length||1)}
/* where something clearly heard in the track is not in the notes: 2 s at a time, as loud as the track mostly is, less than half of it explained. [[from,to]] in seconds */
export function holes(per){const n=Math.round(SR/512),W=[];for(let i=0;i+n<=per.length;i+=n){let a=0,g=0;for(let j=i;j<i+n;j++){a+=per[j][0];g+=per[j][1]}W.push([a,g])}const lv=W.map(w=>w[0]).sort((a,b)=>a-b),lim=lv[Math.floor(lv.length*.7)]*.25,o=[];W.forEach(([a,g],i)=>{if(a<=lim||g>a*.5)return;const q=o.at(-1);if(q&&q[1]===i*2)q[1]=i*2+2;else o.push([i*2,i*2+2])});return o}
/* T: [{k,name,chans:[L,R]}] at 22050 Hz; listen(mono,key) -> {fr,on}. Gives [{ks,name,notes,sound,share,one}] */
export async function playTracks(T,listen,say=()=>{}){
 const L=[];for(let i=0;i<T.length;i++){say(`Reading the notes of ${T[i].name}…`,i/T.length*.6);L.push({ks:[T[i].k],names:[T[i].name],chans:T[i].chans,h:await listen(T[i].chans[0],T[i].k)})}
 /* joined only when every track in the group plays the same as every other; what was heard in any of them counts */
 const H0=L.map(t=>t.h),EV=L.map(t=>events(t.chans[0])),of=L.map((_,i)=>[i]),near=(a,b)=>{const P=a.flatMap(i=>b.map(j=>[i,j]));return Math.max(Math.min(...P.map(([i,j])=>alike(H0[i],H0[j]))),...P.map(([i,j])=>turns(EV[i],EV[j])>.2?.61:0))};
 for(;;){let best=.6,p=null;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const c=near(of[i],of[j]);if(c>best){best=c;p=[i,j]}}
  if(!p)break;const [a,b]=p.map(i=>L[i]),top=q=>{const x=a.h[q],y=b.h[q],o=new Uint8Array(Math.min(x.length,y.length));for(let i=0;i<o.length;i++)o[i]=Math.max(x[i],y[i]);return o};
  L[p[0]]={ks:[...a.ks,...b.ks],names:[...a.names,...b.names],h:{fr:top('fr'),on:top('on')},chans:a.chans.map((x,q)=>{const o=x.slice(),y=b.chans[q]||b.chans[0];for(let i=0;i<Math.min(o.length,y.length);i++)o[i]+=y[i];return o})};of[p[0]].push(...of[p[1]]);L.splice(p[1],1);of.splice(p[1],1)}
 /* it is called what its loudest track is called */
 const loud=new Map(T.map(t=>{let s=0;const x=t.chans[0];for(let i=0;i<x.length;i+=9)s+=x[i]*x[i];return [t.k,s]}));for(const t of L)t.names=t.ks.map((k,i)=>[loud.get(k),t.names[i]]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
 const out=[];for(let i=0;i<L.length;i++){const t=L[i];say(`Making the sound of ${t.names.join(' + ')}…`,.6+i/L.length*.4);await new Promise(r=>setTimeout(r,0));const P=powers(t.chans);const N0=readTrack(t.h,P);if(!N0.length)continue;
  /* the tone from the first reading, the notes from the tone, and the tone once more from the better notes. Two sounds in one track become two parts */
  const S0=ownSound(t.chans,SR,N0);if(!S0)continue;const all=fitNotes(P,S0.timbre,t.h);if(!all.length)continue;const ex=explained(P,all),gaps=holes(ex.per),G=twoSounds(t.chans,SR,all),two=G.some(g=>g);
  for(const g of two?[0,1]:[0]){let N=all.filter((_,j)=>G[j]===g);const S=ownSound(t.chans,SR,N);if(!S)continue;
   const amp=N.map(n=>10**(n.mean/20)),r=N.map((n,j)=>S.levels[j]/amp[j]).sort((a,b)=>a-b),k=r[r.length>>1]*.68,top=k*[...amp].sort((a,b)=>a-b)[Math.floor(amp.length*.95)]||1,one=together(N)<.35;
   N=N.map((n,j)=>({t:+n.t.toFixed(4),d:+n.d.toFixed(4),m:n.m,v:+Math.min(1,.8*amp[j]*k/top).toFixed(3)})).filter(n=>n.v>.02);
   out.push({gaps,ks:t.ks,name:t.names[0]+(two?' '+(g+1):''),notes:N,sound:{timbre:S.timbre},level:top,one,share:ex.share})}}
 return out}
