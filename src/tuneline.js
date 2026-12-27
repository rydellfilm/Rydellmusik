// The tune's notes, read once more as one line (Dary, Dec 27: "var noga att spela melodin rätt nu missar den lite"). The first reading (trackread.js, tonefit.js) takes
// every tone on its own, so quick notes went missing, some started late and the singing that leaks into the split became notes far from the tune. Here one pitch at a
// time is followed through the whole track: a note counts by its own tone and its overtones together, and a change has to be worth it.
import {SR,HOP,N,hz} from './trackread.js';
const db=v=>10*Math.log10(v+1e-9),HS=N/2/SR,FT=HOP/SR,DEEP=30,STRUCK=5;
/* level in dB of overtone h of note m in frame f */
const part=(P,f,m,h)=>{const c=hz(m)*h*N/SR,a=Math.max(1,Math.round(c*.985)),b=Math.min(P.K-1,Math.max(a,Math.round(c*1.015)));let v=0;for(let i=a;i<=b;i++)v=Math.max(v,P.o[f*P.K+i]);return db(v)};
/* how strong the overtones of this instrument are, from the notes already found: weights for overtone 1 to 4, the note's own tone always the most */
function weights(P,notes){const L=[2,3,4].map(h=>{const d=notes.map(n=>{const f=Math.round((n.t+Math.min(.15,n.d/2)-HS)/FT);return f>=0&&f<P.F?part(P,f,n.m,h)-part(P,f,n.m,1):-40}).sort((a,b)=>a-b);return d[d.length>>1]??-40});return [2,...L.map(d=>Math.min(1.5,Math.max(0,1.5+(d+4)/16)))]}
/* notes: what tuneOf found, [{t,d,m,mean}]. Gives the line, or the same notes when it cannot be followed */
export function tuneLine(P,notes,B=null){if(notes.length<8)return notes;const M=notes.map(n=>n.m).sort((a,b)=>a-b),lo=Math.max(48,M[Math.floor(M.length*.1)]-5),hi=M[Math.floor(M.length*.9)]+5,n=hi-lo+1,W=weights(P,notes),ws=W.reduce((a,b)=>a+b,0),F=P.F;
 const top=new Float32Array(F),S=Array.from({length:n},()=>new Float32Array(F)),L=Array.from({length:n},()=>new Float32Array(F));
 for(let f=0;f<F;f++){const v=[];let t=-99;for(let i=0;i<n;i++){v.push(W.map((w,h)=>w?part(P,f,lo+i,h+1):-99));for(let h=0;h<3;h++)t=Math.max(t,v[i][h])}top[f]=t;for(let i=0;i<n;i++){let s=0,e=0;W.forEach((w,h)=>{s+=w*Math.max(v[i][h]-t,-DEEP);if(w)e+=10**(v[i][h]/10)});
  /* half: how much of the sound it accounts for, half: that all of it is there. Its own tone must be */
  S[i][f]=(s/ws+Math.max(-DEEP,Math.min(0,db(e)-t))+Math.min(0,v[i][0]-t+15))/2;L[i][f]=db(e)}}
 /* what has just been struck counts more than what still rings (or comes back as an echo): 0.25 s from the moment a pitch comes up from nearly nothing */
 const Q=Math.round(.14/FT),R=Math.round(.25/FT);for(let i=0;i<n;i++){const was=S[i].slice();let end=-1;for(let f=Q;f<F;f++){let low=99;for(let q=1;q<=Q;q++)low=Math.min(low,L[i][f-q]);if(L[i][f]-low>12&&L[i][f]>top[f]-9&&was[f]>-13)end=Math.max(end,f+R);if(f<=end&&was[f]>-15)S[i][f]+=STRUCK}}
 const all=[...top].sort((a,b)=>a-b),loud=all[Math.floor(F*.9)],floor=loud-32;
 /* the best way through: silence costs as much as a poorly heard note, a change of note as much as 50 ms of a clearly better one */
 const QUIET=-11,CHANGE=10,cost=new Float32Array(n+1),from=Array.from({length:F},()=>new Int16Array(n+1));for(let f=0;f<F;f++){let b=0;for(let i=1;i<=n;i++)if(cost[i]>cost[b])b=i;const was=cost[b];for(let i=0;i<=n;i++){const s=i<n?(top[f]<floor?-DEEP:S[i][f]):QUIET;if(cost[i]>=was-CHANGE)from[f][i]=i;else{cost[i]=was-CHANGE;from[f][i]=b}cost[i]+=s}}
 let i=0;for(let q=1;q<=n;q++)if(cost[q]>cost[i])i=q;const way=new Int16Array(F);for(let f=F-1;f>=0;f--){way[f]=i;i=from[f][i]}
 let o=[];for(let f=0;f<F;){let e=f;while(e<F&&way[e]===way[f])e++;if(way[f]<n){let s=0,l=-99;for(let j=f;j<e;j++){s+=S[way[f]][j];l=Math.max(l,L[way[f]][j])}o.push({t:Math.max(0,f*FT+HS-FT/2),d:(e-f)*FT,m:lo+way[f],s:s/(e-f),mean:l-loud})}f=e}
 o=o.filter(x=>x.d>=.07);
 /* back for a moment to the tone before, no louder than it was: its echo, and the note in between goes on */
 for(let k=o.length-1;k>1;k--){const [a,b,c]=[o[k-2],o[k-1],o[k]];if(c.m===a.m&&b.m!==a.m&&(c.d<.2&&c.t-b.t<.45||c.d<.42&&c.t-b.t<.3)&&c.t-b.t-b.d<.1&&c.mean<=a.mean){b.d=c.t+c.d-b.t;o.splice(k,1)}}
 /* the first moment of a note heard an octave wrong */
 for(let k=o.length-1;k>0;k--){const a=o[k-1],c=o[k];if(Math.abs(c.m-a.m)===12&&a.d<.3&&c.d>a.d&&c.t-a.t-a.d<.4){c.d=c.t+c.d-a.t;c.t=a.t;o.splice(k-1,1)}}
 /* a short hole in one and the same tone is the split's */
 const mend=()=>{for(let k=o.length-1;k>0;k--){const a=o[k-1],c=o[k];if(c.m===a.m&&c.t-a.t-a.d<.6&&c.mean<=a.mean+3){a.d=c.t+c.d-a.t;o.splice(k,1)}}};mend();
 /* the tune is there or it is not: single notes with silence round them are the singing or the guitar that leaked in */
 const good=o.filter(q=>q.s>-10),held=(a,b)=>{a=Math.max(0,a);b=Math.min(b,F*FT);if(b-a<2)return 0;let c=0;for(const q of good)c+=Math.max(0,Math.min(b,q.t+q.d)-Math.max(a,q.t));return c/(b-a)};
 o=o.filter(x=>Math.max(held(x.t-6,x.t+x.d),held(x.t,x.t+x.d+6))>.68);if(o.length<8)return notes;mend();
 /* the split often lets go of the first moment of a note. It is there where its overtones begin */
 o.forEach((x,k)=>{const i=x.m-lo,z=k?o[k-1].t+o[k-1].d:0;let f=Math.round((x.t-HS)/FT),g=f;const pk=x.mean+loud;while(g>0&&g*FT+HS>z+.02&&(f-g)*FT<.3&&L[i][g-1]>pk-12&&L[i][g-1]>top[g-1]-3)g--;if(g<f){x.d+=(f-g)*FT;x.t-=(f-g)*FT}});
 return onBeat(o,B).map(({t,d,m,mean})=>({t,d,m,mean,l:mean}))}
/* B: the times of the beats. When the player clearly keeps to the eighths, a note that starts between them was let in late by the split and starts where the eighth is. The rest keep their own time */
export function onBeat(o,B){if(!B||B.length<9)return o;const at=o.map(n=>{let i=0;while(i<B.length-2&&B[i+1]<=n.t)i++;const p=i+(n.t-B[i])/(B[i+1]-B[i]);return p*2}),dev=at.map(p=>p-Math.round(p));if(dev.filter(d=>Math.abs(d)<.25).length<o.length*.65)return o;
 const time=q=>{const i=Math.max(0,Math.min(B.length-2,Math.floor(q/2)));return B[i]+(q/2-i)*(B[i+1]-B[i])},to=at.map((p,k)=>{if(Math.abs(dev[k])<.25)return o[k].t;const late=p-Math.floor(p);return Math.max(0,time(late<.65?Math.floor(p):Math.ceil(p)))});
 return o.map((n,k)=>{const gap=k+1<o.length?o[k+1].t-n.t-n.d:9,e=k+1<o.length&&gap<.06?to[k+1]:Math.min(n.t+n.d,k+1<o.length?to[k+1]:1e9);return {...n,t:to[k],d:e-to[k]}}).filter(n=>n.d>.05)}
