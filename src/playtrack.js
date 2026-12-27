// Separated tracks -> notes with a sound of their own, instead of the recording itself (Dary, Dec 27: "målet är att bara sången är kvar från wav och alla
// övriga instrument spelas som midi"). Tracks that turn out to be the same instrument are played as one, every note is read as it is played
// (trackread.js) and the sound is rebuilt from the track's own overtones (ownsound.js).
import {powers,readTrack,explained,together,SR} from './trackread.js';
import {ownSound,twoSounds} from './ownsound.js';
import {fitNotes} from './tonefit.js';
/* how much two tracks play the same notes at the same time: the split often puts one synth in both "guitar" and "strings" */
export function alike(a,b){let ab=0,aa=0,bb=0;for(let i=0;i<Math.min(a.fr.length,b.fr.length);i++){const x=Math.max(0,a.fr[i]-70),y=Math.max(0,b.fr[i]-70);ab+=x*y;aa+=x*x;bb+=y*y}return ab/(Math.sqrt(aa*bb)||1)}
/* T: [{k,name,chans:[L,R]}] at 22050 Hz; listen(mono,key) -> {fr,on}. Gives [{ks,name,notes,sound,share,one}] */
export async function playTracks(T,listen,say=()=>{}){
 const L=[];for(let i=0;i<T.length;i++){say(`Reading the notes of ${T[i].name}…`,i/T.length*.6);L.push({ks:[T[i].k],names:[T[i].name],chans:T[i].chans,h:await listen(T[i].chans[0],T[i].k)})}
 /* joined only when every track in the group plays the same as every other; what was heard in any of them counts */
 const H0=L.map(t=>t.h),of=L.map((_,i)=>[i]),near=(a,b)=>Math.min(...a.flatMap(i=>b.map(j=>alike(H0[i],H0[j]))));
 for(;;){let best=.6,p=null;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const c=near(of[i],of[j]);if(c>best){best=c;p=[i,j]}}
  if(!p)break;const [a,b]=p.map(i=>L[i]),top=q=>{const x=a.h[q],y=b.h[q],o=new Uint8Array(Math.min(x.length,y.length));for(let i=0;i<o.length;i++)o[i]=Math.max(x[i],y[i]);return o};
  L[p[0]]={ks:[...a.ks,...b.ks],names:[...a.names,...b.names],h:{fr:top('fr'),on:top('on')},chans:a.chans.map((x,q)=>{const o=x.slice(),y=b.chans[q]||b.chans[0];for(let i=0;i<Math.min(o.length,y.length);i++)o[i]+=y[i];return o})};of[p[0]].push(...of[p[1]]);L.splice(p[1],1);of.splice(p[1],1)}
 const out=[];for(let i=0;i<L.length;i++){const t=L[i];say(`Making the sound of ${t.names.join(' + ')}…`,.6+i/L.length*.4);await new Promise(r=>setTimeout(r,0));const P=powers(t.chans);const N0=readTrack(t.h,P);if(!N0.length)continue;
  /* the tone from the first reading, the notes from the tone, and the tone once more from the better notes. Two sounds in one track become two parts */
  const S0=ownSound(t.chans,SR,N0);if(!S0)continue;const all=fitNotes(P,S0.timbre,t.h);if(!all.length)continue;const G=twoSounds(t.chans,SR,all),two=G.some(g=>g);
  for(const g of two?[0,1]:[0]){let N=all.filter((_,j)=>G[j]===g);const S=ownSound(t.chans,SR,N);if(!S)continue;
   const amp=N.map(n=>10**(n.mean/20)),r=N.map((n,j)=>S.levels[j]/amp[j]).sort((a,b)=>a-b),k=r[r.length>>1]*.68,top=k*[...amp].sort((a,b)=>a-b)[Math.floor(amp.length*.95)]||1,one=together(N)<.35;
   N=N.map((n,j)=>({t:+n.t.toFixed(4),d:+n.d.toFixed(4),m:n.m,v:+Math.min(1,.8*amp[j]*k/top).toFixed(3)})).filter(n=>n.v>.02);
   out.push({ks:t.ks,name:t.names[0]+(two?' '+(g+1):''),notes:N,sound:{timbre:S.timbre},level:top,one,share:explained(P,all).share})}}
 return out}
