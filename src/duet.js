// Two singers in one track (Dary, Dec 25: "mish mash av två röster med korta obegripliga ljud", then: "spela upp röster som ahhh eller ooohhh").
// No separation model could pull two equally loud singers in the middle of the picture apart without chopping them up, so they are not pulled apart:
//   1. duo(): for every moment, the pair of pitches whose overtones together explain what is heard, kept steady over time
//   2. sung(): those two lines against the song's own beat, as whole phrases: a consonant is no pause, a slide between two notes is no note,
//      and a second singer sings the whole phrase in the same rhythm as the first
// Pure functions, tested by tools/wellplayed-check.mjs.
import {SR,fftReal,timeOf} from './wellplayed.js';
export const FT=441/SR; /* seconds per frame */
const HOP=441,WIN=3072,N=8192,LO=45,HI=79,S=HI-LO+1,FINE=5,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const median=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]};

/* x: the singing, mono at 22050 Hz -> {hi,lo: MIDI pitch per frame (0 = nobody), lv: level in dB, cents: the tone's place inside the semitone} */
export async function duo(x,rest){
 const F=Math.floor(x.length/HOP)+1,fft=fftReal(N),w=new Float32Array(N),mag=new Float32Array(N/2+1),fr=SR/N,b0=Math.ceil(90/fr),b1=Math.floor(5200/fr);
 for(let i=0;i<WIN;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/WIN);
 const C=S*FINE,f=Float64Array.from({length:C},(_,i)=>440*2**((LO-.4+i*.2-69)/12)),mw=[1.2,1.2,1,.8,.6,.4],Q=S+1,lv=new Float32Array(F),cents=new Float32Array(F*S);
 const mvC=d=>d?.42+.025*Math.min(d,14):0,mv=new Float32Array(Q*Q);for(let a=0;a<Q;a++)for(let b=0;b<Q;b++)mv[a*Q+b]=a===b?0:a===S||b===S?.4:mvC(Math.abs(a-b));
 let D=new Float64Array(Q*Q).fill(-1e9),M=new Float64Array(Q*Q);const back=new Uint16Array(F*Q*Q),E=new Float32Array(Q*Q),ka=new Uint8Array(Q*Q);
 const legal=(a,b)=>b===S||a<S&&b<=a; /* a = the upper voice, b = the lower one (S = silent) */
 for(let t=0;t<F;t++){
  const o=t*HOP-WIN/2;let e=0;for(let i=0;i<WIN;i++){const v=x[o+i]||0;e+=v*v}lv[t]=10*Math.log10(e/WIN+1e-12);
  E.fill(-.5);E[S*Q+S]=0;
  if(lv[t]>-45){fft(x,o,w,mag);let top=0;for(let b=b0;b<b1;b++){mag[b]=Math.sqrt(mag[b]);if(mag[b]>top)top=mag[b]}
   const P=[],A=[];let tot=1e-6;for(let b=b0+1;b<b1-1;b++){const v=mag[b]/top;if(v>.05&&mag[b]>=mag[b-1]&&mag[b]>mag[b+1]){const d=(mag[b-1]-mag[b+1])/(2*(mag[b-1]-2*mag[b]+mag[b+1])||1);P.push((b+clamp(d,-.5,.5))*fr);A.push(v);tot+=v}}
   const n=P.length,cov=new Float32Array(S*n),ms=new Float32Array(S),s1=new Float32Array(S),tmp=new Float32Array(n);
   for(let p=0;p<S;p++){let best=-9;for(let q=0;q<FINE;q++){const c=p*FINE+q,f0=f[c];let sc=0,miss=0;
     for(let k=1;k<=6;k++){const b=Math.round(f0*k/fr);let m=0;for(let j=Math.max(b0,b-2);j<=b+2&&j<b1;j++)m=Math.max(m,mag[j]/top);miss+=Math.max(0,.16-m)*mw[k-1]}
     for(let i=0;i<n;i++){const r=P[i]/f0,h=Math.round(r);if(h<1||h>20){tmp[i]=0;continue}const d=1200*Math.log2(r/h)/28;tmp[i]=d*d<9?A[i]*Math.exp(-d*d):0;sc+=tmp[i]}
     sc=sc/tot-miss;if(sc>best){best=sc;cov.set(tmp,p*n);ms[p]=miss;cents[t*S+p]=(q-2)*20}}s1[p]=best}
   for(let a=0;a<S;a++){E[a*Q+S]=s1[a];E[a*Q+a]=s1[a]-.02;for(let b=0;b<a;b++){let u=0;for(let i=0;i<n;i++)u+=Math.max(cov[a*n+i],cov[b*n+i]);E[a*Q+b]=u/tot-ms[a]-ms[b]-.1}}}
  if(!t){for(let a=0;a<Q;a++)for(let b=0;b<Q;b++)if(legal(a,b))D[a*Q+b]=E[a*Q+b];continue}
  /* the best way here, one voice at a time */
  for(let b=0;b<Q;b++)for(let a=0;a<Q;a++){let m=-1e12,k=0;for(let p=0;p<Q;p++){const v=D[p*Q+b]-mv[p*Q+a];if(v>m){m=v;k=p}}M[a*Q+b]=m;ka[a*Q+b]=k}
  const D2=new Float64Array(Q*Q).fill(-1e9);
  for(let a=0;a<Q;a++)for(let b=0;b<Q;b++){if(!legal(a,b))continue;let m=-1e12,k=0;for(let p=0;p<Q;p++){const v=M[a*Q+p]-mv[p*Q+b];if(v>m){m=v;k=p}}D2[a*Q+b]=m+E[a*Q+b];back[t*Q*Q+a*Q+b]=ka[a*Q+k]*Q+k}
  D=D2;if(rest&&t%200===199)await rest(t/F)}
 let j=0;for(let i=1;i<Q*Q;i++)if(D[i]>D[j])j=i;const hi=new Uint8Array(F),lo=new Uint8Array(F),ch=new Float32Array(F),cl=new Float32Array(F);
 for(let t=F-1;t>=0;t--){const a=Math.floor(j/Q),b=j%Q;if(a<S){hi[t]=a+LO;ch[t]=cents[t*S+a]}if(b<S){lo[t]=b+LO;cl[t]=cents[t*S+b]}j=back[t*Q*Q+j]}
 return {hi,lo,lv,ch,cl}}

/* the seven tones in use around each bar: a song may move up a step in its last chorus, so this is read from the singing itself, a dozen bars at a time */
const MAJ=[0,2,4,5,7,9,11];
function scales(H,bars){const L=Array.from({length:bars},(_,b)=>{const h=new Float32Array(12);for(let a=Math.max(0,b-6);a<=Math.min(bars-1,b+6);a++)for(let p=0;p<12;p++)h[p]+=H[a*12+p];const s=Array.from({length:12},(_,k)=>MAJ.reduce((v,i)=>v+h[(i+k)%12],0)),t=h.reduce((a,b)=>a+b,0)||1;return s.map(v=>v/t)});
 const cost=.35;let D=L[0]?.slice()||[],B=[];for(let b=1;b<bars;b++){const m=Math.max(...D),k=D.indexOf(m),n=[],w=[];for(let i=0;i<12;i++){const stay=D[i]>=m-cost;w[i]=stay?i:k;n[i]=(stay?D[i]:m-cost)+L[b][i]}B[b]=w;D=n}
 let k=D.indexOf(Math.max(...D));const o=[];for(let b=bars-1;b>=0;b--){o[b]=new Set(MAJ.map(i=>(i+k)%12));if(b)k=B[b][k]}return o}

/* the two lines -> phrases of whole notes on the song's beat. G: {beats,div,bars} from wellplayed.js. gives {upper:[notes], lower:[notes]}: t,d,m,v and leg:1 = sung on from the note before */
export function sung({hi,lo,lv,ch,cl,syl},G){
 const {beats,div,bars}=G,n=bars*4*div,F=hi.length,st=Array.from({length:n+1},(_,s)=>timeOf(beats,s/div)),fa=t=>clamp(Math.round(t/FT),0,F);
 const SY=new Map();for(const t of syl||[]){let i=0;while(i<n&&st[i+1]<=t)i++;if(t-st[i]>st[i+1]-t)i++;if(!SY.has(i))SY.set(i,t)} /* syl: when each syllable starts (s). Without words it is the syllables that carry the rhythm of the singing */
 const loud=median([...lv].filter((v,i)=>hi[i])),U=new Uint8Array(n),L=new Uint8Array(n),CU=new Float32Array(n),CL=new Float32Array(n);
 const most=(P,C,a,b)=>{const c={};let k=0,m=0;for(let i=a;i<b;i++)if(P[i])c[P[i]]=(c[P[i]]||0)+1;for(const p in c)if(c[p]>m){m=c[p];k=+p}if(m<.34*(b-a))return [0,0];let s=0;for(let i=a;i<b;i++)if(P[i]===k)s+=C[i];return [k,s/m]};
 for(let s=0;s<n;s++){const a=fa(st[s]),b=fa(st[s+1]);if(b<=a)continue;[U[s],CU[s]]=most(hi,ch,a,b);[L[s],CL[s]]=most(lo,cl,a,b)}
 const H=new Float32Array(bars*12);for(let s=0;s<n;s++){const b=Math.floor(s/(4*div));if(U[s])H[b*12+U[s]%12]++;if(L[s])H[b*12+L[s]%12]++}
 const sc=scales(H,bars),gap=Math.max(2,Math.round(.3/((st[n]-st[0])/n))); /* a consonant or a quick breath */
 const pauses=(d,n)=>{const o=[];for(let i=0;i<F;i++)if(lv[i]<loud-d){let j=i;while(j<F&&lv[j]<loud-d)j++;if(j-i>=n)o.push([i,j]);i=j}return o},quiet=pauses(14,3),thin=pauses(9,2);
 const out={upper:[],lower:[]};
 for(let s=0;s<n;){if(!U[s]){s++;continue}let e=s+1,q=0;for(let i=s+1;i<n&&q<=gap;i++){if(U[i]){e=i+1;q=0}else q++}
  if(e-s>=3){const [,w]=share(...pair(s,e)),two=w.filter(Boolean).length>=4;for(const [x,y] of airs(s,e))phrase(x,y,two)}s=e}
 return tidy(out);
 /* where the singers take a breath (Dary, Dec 25: "verseringen är lite odustinkt. människor andas"): every pause of a third of a second in the recording, and when that leaves
    more than six seconds in one go, the clearest short pause near the middle of it. The next phrase still starts on its own beat */
 function airs(a,b){const at=Q=>Q.map(([x,y])=>({w:(y-x)*FT,s:Array.from({length:b-a},(_,i)=>a+i).reduce((q,i)=>Math.abs(st[i]-y*FT)<Math.abs(st[q]-y*FT)?i:q,a),x,y})).filter(p=>p.x*FT>st[a]+.3&&p.y*FT<st[b]-.3&&p.s-a>=3&&b-p.s>=3),P=at(quiet),PT=at(thin);
  const cut=P.filter(p=>p.w>=.33).map(p=>p.s);for(;;){const E=[a,...cut,b].sort((x,y)=>x-y);let hit=0;for(let i=1;i<E.length;i++){const u=E[i-1],z=E[i];if(st[z]-st[u]<6)continue;const L=PT.filter(p=>p.s>u&&p.s<z&&st[p.s]-st[u]>1.4&&st[z]-st[p.s]>1.4).sort((p,q)=>q.w-p.w);let c=L[0]?.s;
     if(!c){let v=4;for(let i=u;i<z;i++){if(st[i]-st[u]<1.8||st[z]-st[i]<1.8)continue;const k=fa(st[i]);let mn=0,l0=-99,l1=-99;for(let j=k-4;j<=k+3;j++)mn=Math.min(mn,lv[j]);for(let j=k-14;j<k-4;j++)l0=Math.max(l0,lv[j]);for(let j=k+3;j<k+14;j++)l1=Math.max(l1,lv[j]);const d=Math.min(l0,l1)-mn;if(d>v){v=d;c=i}}} /* no real pause at all: the clearest consonant */
     if(c){cut.push(c);hit=1;break}}
   if(!hit)return E.slice(1).map((z,i)=>[E[i],z]).filter(([x,y])=>y>x)}}
 function pair(a,b){const m=b-a,u=[],l=[];for(let i=0;i<m;i++){u[i]=U[a+i]||0;l[i]=L[a+i]||0}
  for(let i=0;i<m;){if(!l[i]){i++;continue}let j=i;while(j<m&&l[j])j++;if(j-i<2)l.fill(0,i,j);i=j} /* one lone step of two tones is a slide or an overtone */
  return [u,l]}
 function phrase(a,b,both){const m=b-a,[u,l]=pair(a,b);
  /* who sings what: where only one tone is heard the other singer holds a tone or breathes, and does not jump over to the first one's note and back
     (Dary, Dec 25: "den loopar i varandra så sången känns rörig": both lines zigzagged between the two singers) */
  const [hiL,loL]=share(u,l);join(hiL,3,[]);
  /* the leading singer is there from the first tone of the phrase to the last; where only the other one is heard, that is the melody for a moment */
  for(let i=1;i<m;i++){if(hiL[i]||!hiL[i-1])continue;let j=i;while(j<m&&!hiL[j])j++;const h=hiL[i-1],z=hiL[j]||h;if(j-i<=2*div&&u.slice(i,j).every(x=>!x||x<h-3))for(let q=i;q<j;q++){const x=u[q],ok=v=>!x||![1,2,6,10,11].includes((v-x+120)%12);hiL[q]=ok(h)?h:ok(z)?z:0}i=j} /* she holds her tone while the other one moves */
  for(let i=0;i<m;i++)hiL[i]||=u[i]||hiL[i-1];for(let i=m-1;i>=0;i--)hiL[i]||=hiL[i+1];
  run('upper',hiL,0,m,u,l,a,b,m,both?loL:null)}
 function run(name,x,r0,r1,u,l,a,b,m,loL){
   let N=[];for(let i=r0;i<r1;i++){const p=N.at(-1);if(p&&p.m===x[i])p.e=i+1;else N.push({s:i,e:i+1,m:x[i]})}
   const cents=o=>{const c=[];for(let i=o.s;i<o.e;i++){if(l[i]===x[i])c.push(CL[a+i]);else if(u[i]===x[i])c.push(CU[a+i])}return median(c)},merge=()=>{const o=[];for(const y of N){const p=o.at(-1);if(p&&p.m===y.m)p.e=y.e;else o.push(y)}N=o};
   /* a tone outside the scale that is not clearly held is the scale's tone sung a little high or low, or the way between two notes */
   for(const o of N){const k=sc[Math.floor((a+o.s)/(4*div))];if(k&&!k.has(o.m%12)&&o.e-o.s<div*1.5){const c=cents(o),up=k.has((o.m+1)%12),dn=k.has((o.m+11)%12);if(up||dn)o.m+=up&&(!dn||c>0)?1:-1}}merge();
   /* one step alone between two notes: a slide. It goes to the note it is on the way to; a real quick note is a turn that comes back or stands on its own next to a rest */
   for(let ch=true;ch;){ch=false;for(let i=0;i<N.length;i++){const o=N[i],p=N[i-1],z=N[i+1];if(o.e-o.s>1||N.length<2)continue;
     const way=p&&z&&(o.m-p.m)*(z.m-o.m)>0,jump=p&&Math.abs(o.m-p.m)>7||z&&Math.abs(o.m-z.m)>7,odd=(a+o.s)%2===1;
     if(way||jump||odd||!p||!z){if(z&&(way||!p||jump&&Math.abs(o.m-z.m)<=7))z.s=o.s;else if(p)p.e=o.e;else if(z)z.s=o.s;N.splice(i,1);merge();ch=true;break}}}
   /* a tone sung again on the same pitch: the singer shut the mouth in between */
   const K=[];for(const o of N){let s0=o.s;for(let i=o.s+2;i<=o.e-2;i++){const c=fa(st[a+i]);let mn=99;for(let j=c-4;j<=c+3;j++)mn=Math.min(mn,lv[j]??0);let l0=-99,l1=-99;for(let j=c-12;j<c-3;j++)l0=Math.max(l0,lv[j]??-99);for(let j=c+3;j<c+12;j++)l1=Math.max(l1,lv[j]??-99);
      if(i-s0>=3&&o.e-i>=3&&mn<Math.min(l0,l1)-9||i-s0>=2&&SY.has(a+i)){K.push({s:s0,e:i,m:o.m});s0=i}}K.push({s:s0,e:o.e,m:o.m})}
   /* the first tone comes when the singer comes in, the last one ends when the singer stops */
   const t0=(()=>{let c=fa(st[a+r0]),k=c;while(k>c-5&&k>0&&hi[k-1])k--;while(k<c+6&&!hi[k])k++;return k*FT})(),t1=(()=>{const on=k=>hi[k]&&lv[k]>loud-13;let c=fa(st[a+r1]),k=c;while(k>c-60&&!on(k-1))k--;while(k<c+10&&k<F&&on(k))k++;return k*FT})(); /* the room rings on after the singer has stopped */
   /* the second singer starts, moves and stops together with the first, and sings the tone heard below it, or the one of the scale that sounds best there
      (Dary, Dec 25: "låt rösterna börja på samma ställe nu blir det lite som kanon"; in the recording they do come in a little after each other) */
   let was=0;const second=loL?K.map(o=>{const k=sc[Math.floor((a+o.s)/(4*div))],c={};for(let i=o.s;i<o.e;i++)for(const v of new Set([l[i],loL[i],u[i]]))if(v)c[v]=(c[v]||0)+1/(o.e-o.s);let best=-9,at=0;
     for(let q=o.m-12;q<=o.m-3;q++){const d=o.m-q;if(q<53||k&&!k.has(q%12)||d===6||d===10||d===11)continue;const v=1.6*(c[q]||0)+({3:.6,4:.6,8:.55,9:.55,5:.35,7:.3,12:.15}[d])-(was?.05*Math.abs(q-was)+.1*Math.max(0,Math.abs(q-was)-5):0);if(v>best){best=v;at=q}}
     return was=at||o.m}):null;
   K.forEach((o,i)=>{const t=i?st[a+o.s]:clamp(t0,st[a]-.08,st[a]+.09),e=i<K.length-1?st[a+o.e]:Math.max(t1,t+.15);let g=[];for(let j=fa(t);j<fa(e);j++)if(hi[j])g.push(lv[j]);const v=median(g)||loud,z={t:+t.toFixed(4),d:+(e-t).toFixed(4),m:o.m,v:+clamp(.72*10**((v-loud)/45),.4,.95).toFixed(3),...(i?{leg:1}:{})};
    if(i){const c=fa(t);let mn=0,at=c;for(let j=c-7;j<=c+4;j++)if((lv[j]??0)<mn){mn=lv[j];at=j}let l0=-99,l1=-99;for(let j=at-14;j<at;j++)l0=Math.max(l0,lv[j]??-99);for(let j=at+1;j<at+14;j++)l1=Math.max(l1,lv[j]??-99);const dip=Math.min(l0,l1)-mn;if(dip>5||SY.has(a+o.s)){const w=quiet.find(([x,y])=>x<=at+2&&y>=at-2);z.dip=+clamp(dip,SY.has(a+o.s)?9:0,24).toFixed(1);z.gap=+clamp(w?(w[1]-w[0])*FT:.05,.04,.26).toFixed(3)}} /* a new syllable: as clear a cut as the singer made there */
    out.upper.push(z);if(second){const p=out.lower.at(-1);if(i&&p.m===second[i]&&K[i-1].m!==o.m)p.d=+(e-p.t).toFixed(4);else out.lower.push({...z,m:second[i]})}})}}

/* the calmest way to share the heard tones between two singers, the upper one never below the lower */
function share(u,l){const O0=[...new Set([...u,...l].filter(Boolean))],top=Math.max(...O0),T=[...new Set(O0.flatMap(o=>o+12<=top?[o,o+12]:[o]))].sort((a,b)=>a-b),n=u.length,P=[[0,0]];for(const a of T){P.push([a,0],[0,a]);for(const b of T)if(b<=a)P.push([a,b])}
 const step=(a,b)=>a===b?0:!a||!b?.5:.5+.06*Math.abs(a-b)+.15*Math.max(0,Math.abs(a-b)-5),rough=new Set([1,2,6,10,11]),K=P.length,mv=P.map(p=>P.map(q=>step(p[0],q[0])+step(p[1],q[1])));
 let D=P.map(([a,b])=>a&&!b||a?0:.3);const B=[];
 for(let i=0;i<n;i++){const O=[u[i],l[i]].filter(Boolean),E=P.map(([a,b])=>{let c=0;for(const o of O)if(o!==a&&o!==b)c+=o+12===a?.3:1; /* a tone heard an octave down */for(const v of [a,b])if(v&&!O.includes(v)&&!(v===a&&O.includes(v-12)))c+=O.some(o=>rough.has(Math.abs(o-v)%12))?.5:O.length?.2:.05;return c+(a&&a===b?.12:0)}),w=[],N=[];
  for(let j=0;j<K;j++){let m=1e9,k=0;for(let p=0;p<K;p++){const v=D[p]+mv[p][j];if(v<m){m=v;k=p}}w[j]=k;N[j]=m+E[j]}B.push(w);D=N}
 let k=D.indexOf(Math.min(...D));const hi=[],lo=[];for(let i=n-1;i>=0;i--){[hi[i],lo[i]]=P[k];k=B[i][k]}
 return [hi,lo]}
/* a short silence inside a phrase is a consonant: the tone before it goes on, unless it would rub against the other singer */
function join(x,max,other){for(let i=1;i<x.length;i++){if(x[i]||!x[i-1])continue;let j=i;while(j<x.length&&!x[j])j++;if(j<x.length&&j-i<=max){const ok=(v,k)=>!other[k]||![1,2,10,11].includes(Math.abs(other[k]-v)%12)&&other[k]>=v;
  let c=i;while(c<j&&ok(x[i-1],c))c++;let d=j;while(d>c&&ok(x[j],d-1))d--;if(c>=d){x.fill(x[i-1],i,c);x.fill(x[j],c,j)}}i=j}}
/* singers breathe: a phrase that follows right after another leaves four tenths of a second of air */
function tidy(o){for(const k of ['upper','lower']){const L=o[k];for(let i=L.length-2;i>=0;i--){const n=L[i],z=L[i+1];if(z.leg||z.t-n.t-n.d>=.4)continue;const d=z.t-n.t-.4;
  if(d<.26&&n.leg){const p=L[i-1];p.d=+(n.t+Math.max(0,d)-p.t).toFixed(4);L.splice(i,1)}else n.d=+Math.max(.2,Math.min(n.d,d)).toFixed(4)}}return o} /* no tiny note right before the breath: the one before it is held */
