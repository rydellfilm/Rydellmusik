// The song's own sound, rebuilt so that it can be played from notes (Dary, Dec 27: "bara härma det som spelas", "målet är att bara sången är kvar från wav").
// For every pitch that is played in a separated track the level of each overtone is measured, left and right, over all the times the note is played,
// and the lower third is kept: what belongs to the sound is there every time, what leaks in from other tracks is not. From those levels a clean,
// endless note is made, with the track's own start and ring-out. Nothing of the recording itself is played: no noise, no leftovers, any length.
import {hz} from './trackread.js';
import {fft} from './analyze.js';
const SPLIT=[700,1600],FADE=[.05,.15,.4,1,1.9]; /* the regions and moments of a note's fading */
const W=2048,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),med=(a,q=.5)=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[Math.min(s.length-1,Math.floor((s.length-1)*q+.5))]:0};
const HAN=Float64Array.from({length:W},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/W)),HS=HAN.reduce((a,b)=>a+b,0);
/* level of one overtone near f around sample c (three close pitches are tried: a synth is seldom tuned exactly) */
function level(x,c,f,sr,spread=.004){const o=c-W/2;if(o<0||o+W>x.length)return 0;let best=0;for(const d of spread?[-spread,0,spread]:[0]){const w=2*Math.PI*f*(1+d)/sr,k=2*Math.cos(w);let a=0,b=0;for(let i=0;i<W;i++){const s=x[o+i]*HAN[i]+k*a-b;b=a;a=s}best=Math.max(best,a*a+b*b-k*a*b)}return Math.sqrt(best)*2/HS}
/* lines that are no overtone of the note, as in bells, ring modulation and FM: [frequency / note, left, right]. Only what is there nearly every time the note is played.
   rows: the times the note is played, {t0,t1,e (how loud its overtones are), away(f) = far from every overtone of the other sounding notes} */
function clang(X,sr,f,rows){const N=2**Math.round(Math.log2(sr*.37)),seen=[];
 for(const r of rows){const at=[];for(let t=r.t0;t<Math.max(r.t1-N/sr,r.t0+.01)&&at.length<4;t+=.12)at.push(Math.round(t*sr));const Q=X.map(()=>new Float64Array(N/2)),w=[];for(let i=0;i<N;i++)w.push(.5-.5*Math.cos(2*Math.PI*i/N));let used=0;
  for(const o of at){if(o<0||o+N>X[0].length)continue;used++;X.forEach((x,c)=>{const re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<N;i++)re[i]=x[o+i]*w[i];fft(re,im);for(let k=0;k<N/2;k++)Q[c][k]+=(re[k]**2+im[k]**2)*(4/N)**2})}
  if(!used||r.e<1e-6)continue;const S=Q[0].map((v,k)=>v+Q[1][k]),L=[],a=Math.ceil(f*1.3*N/sr),z=Math.min(N/2-4,Math.floor(12000*N/sr));for(let k=Math.max(4,a);k<z;k++){if(S[k]<=S[k-1]||S[k]<S[k+1]||S[k]<used*(r.e*.02)**2)continue;const g=k+.5*(S[k-1]-S[k+1])/(S[k-1]-2*S[k]+S[k+1]),fr=g*sr/N;if(Math.abs(fr/f-Math.round(fr/f))<.09||!r.away(fr))continue;L.push([fr/f,Math.sqrt(Q[0][k]/used)/r.e,Math.sqrt(Q[1][k]/used)/r.e])}seen.push(L)}
 if(seen.length<2)return [];const all=seen.flat().sort((a,b)=>b[1]+b[2]-a[1]-a[2]),out=[];for(const [q] of all){if(out.length>=16)break;if(out.some(o=>Math.abs(o[0]-q)<.12))continue;const hit=seen.map(L=>L.filter(l=>Math.abs(l[0]/q-1)<.008).sort((a,b)=>b[1]+b[2]-a[1]-a[2])[0]);if(hit.filter(Boolean).length<Math.max(2,seen.length*.6))continue;out.push([q,med(hit.map(h=>h?.[1]??0)),med(hit.map(h=>h?.[2]??0))])}
 /* made by one synth voice they stand a note's distance apart, in one row or in two mirrored ones. Anything else has leaked in from another instrument */
 const pw=L=>L.reduce((a,l)=>a+l[1]**2+l[2]**2,0),near=(a,b)=>Math.abs(a-b-Math.round(a-b))<.09;let row=[];for(const [q] of out){const L=out.filter(l=>near(l[0],q)||near(l[0],-q));if(pw(L)>pw(row))row=L}
 return row.length>2&&pw(row)>pw(out)*.6&&pw(row)<1.5?row:[]}
/* chans: the track, one or two channels at sr. notes: [{t,d,m}] in seconds. Gives {timbre, levels} or null */
export function ownSound(chans,sr,notes,{H=40,out=32000}={}){
 const by=new Map();for(const n of notes)if(n.d>=.1){if(!by.has(n.m))by.set(n.m,[]);by.get(n.m).push(n)}
 const X=chans.length>1?chans:[chans[0],chans[0]],prof=new Map(),odd=new Map();
 for(const [m,L] of by){const f=hz(m),rows=[];for(const n of [...L].sort((a,b)=>b.d-a.d).slice(0,6)){const a=n.t+Math.min(.12,n.d*.4),z=n.t+Math.min(n.d,2)-.03,ts=[];for(let t=a;t<Math.max(z,a+.01);t+=.1)ts.push(t);
   const other=notes.filter(q=>q!==n&&q.m!==m&&q.t<z&&q.t+q.d>a).map(q=>hz(q.m)),mixed=g=>other.some(q=>{const k=Math.round(g/q);return k>=1&&k<=10&&Math.abs(g/(k*q)-1)<.014}); /* an overtone that another sounding note also has says only how strong this one can be at most */
   const A=X.map(x=>Array.from({length:H},(_,h)=>f*(h+1)<sr*.47&&f*(h+1)<out*.47?med(ts.map(t=>level(x,Math.round(t*sr),f*(h+1),sr))):0)),sure=Array.from({length:H},(_,h)=>!h||!mixed(f*(h+1))),e=Math.sqrt(A.flat().reduce((s,v,i)=>s+(sure[i%H]?v*v:0),0));if(e>1e-6)rows.push({t0:n.t+Math.min(.04,n.d*.2),t1:n.t+Math.min(n.d,1.2),e,away:g=>!other.some(q=>Math.abs(g/q-Math.round(g/q))<Math.max(.06,.012*g/q)),A:A.map(r=>r.map((v,h)=>sure[h]?v/e:NaN)),B:A.map(r=>r.map(v=>v/e)),d:ts.length})}
  odd.set(m,clang(X,sr,f,rows));
  if(rows.length)prof.set(m,{most:[0,1].map(c=>Array.from({length:H},(_,h)=>med(rows.map(r=>r.B[c][h]),.35))),P:[0,1].map(c=>Array.from({length:H},(_,h)=>(v=>v.length?med(v,v.length>2?.35:.5):NaN)(rows.map(r=>r.A[c][h]).filter(v=>v>=0)))),n:L.length,s:L.reduce((a,n)=>a+n.d,0)})}
 if(!prof.size)return null;
 /* overtones never heard alone: from the same frequency region of the other pitches, relative to their own loudness; still nothing = a gentle slope */
 {const sure=[...prof].map(([m,q])=>[hz(m),q]);for(const [m,q] of prof)for(let c=0;c<2;c++)for(let h=0;h<H;h++)if(!(q.P[c][h]>=0)){const g=hz(m)*(h+1),near=[];for(const [f,o] of sure)if(o!==q)for(let k=Math.max(1,Math.floor(g/f*.84));k<=Math.min(H,Math.ceil(g/f*1.19));k++)if(o.P[c][k-1]>=0&&!o.est?.has(c*H+k-1))near.push(o.P[c][k-1]);(q.est=q.est||new Set()).add(c*H+h);q.new=q.new||[];q.new.push([c,h,near.length?med(near,.4):(q.P[c][h-1]>=0?q.P[c][h-1]*.6:0)])}
  for(const q of prof.values())q.new?.forEach(([c,h,v])=>q.P[c][h]=clamp(v,q.most[c][h]*.5,q.most[c][h]))}
 /* how loud every note is, all its overtones together, and how the notes start, fade while held and ring out */
 const S5=.012,env=(n,a,b)=>{const o=[];for(let t=a;t<b;t+=S5){let e=0;for(const x of X)for(let h=1;h<=5;h++)if(hz(n.m)*h<sr*.47)e+=level(x,Math.round(t*sr),hz(n.m)*h,sr,0)**2;o.push(Math.sqrt(e))}return o};
 const levels=notes.map(n=>{const e=[];for(let q=0;q<6;q++){const t=n.t+Math.min(.05,n.d*.3)+q/6*Math.min(.6,n.d*.6);let s=0;for(const x of X)for(let h=1;h<=8;h++)if(hz(n.m)*h<sr*.47)s+=level(x,Math.round(t*sr),hz(n.m)*h,sr)**2;e.push(Math.sqrt(s))}return med(e,.8)});
 const long=[...notes].map((n,i)=>({n,i})).filter(x=>x.n.d>.35).sort((a,b)=>b.n.d-a.n.d).slice(0,14),up=[],hold=[],down=[];
 for(const {n} of long){const e=env(n,n.t-.06,n.t+Math.min(2.4,n.d)),top=med(e.slice(9,34),.7)||1,b0=med(e.slice(0,3))/top;if(b0<.5)up.push(e.slice(0,17).map(v=>clamp((v/top-b0)/(1-b0),0,1.3)));if(n.d>1)hold.push([.5,1,1.5,2].map(s=>s<n.d-.1?(e[Math.round((s+.06)/S5)]??0)/top:null));
  if(!notes.some(q=>q!==n&&q.t>n.t+.05&&q.t<n.t+n.d+.3)){const r=env(n,n.t+n.d-.02,n.t+n.d+.5),r0=r[0]||1,k=r.findIndex(v=>v<r0*.35);down.push(k<0?.5:k*S5)}}
 const start=up.length?Array.from({length:17},(_,i)=>med(up.map(u=>u[i]))):null; /* the analysis window (93 ms) smears the start; what is quicker than that is taken as at once */
 let att=.006;if(start){const a=start.findIndex(v=>v>.1),b=start.findIndex(v=>v>.9);if(a>=0&&b>a)att=clamp((b-a)*S5-.05,.006,.4)}
 const held=[.5,1,1.5,2].map((s,i)=>{const v=hold.map(h=>h[i]).filter(v=>v!=null);return v.length>1?clamp(med(v),.02,1):null}),two=held[3]??held[2]??held[1]??1,rel=clamp((med(down)||.12)*.95,.03,.6);
 /* the bright part of a struck string dies away long before the low part: the level at five moments after the start, for three regions of pitch, against what the overtones were measured at */
 let fade=null;{const at=FADE,edge=[0,...SPLIT,99999],by=edge.slice(1).map(()=>[]);for(const {n} of long){if(n.d<1.1)continue;const f=hz(n.m),t1=n.t+Math.min(n.d,2)-.03,mid=[];for(let t=n.t+.12;t<t1;t+=.2)mid.push(t);
   by.forEach((L,b)=>{const hs=[];for(let h=1;h<=H;h++)if(f*h>=edge[b]&&f*h<edge[b+1]&&f*h<sr*.45)hs.push(h);if(!hs.length)return;const e=t=>{let s=0;for(const x of X)for(const h of hs)s+=level(x,Math.round(t*sr),f*h,sr,0)**2;return Math.sqrt(s)},m=med(mid.map(e));if(m<1e-6)return;L.push(at.map(s=>s<n.d?e(n.t+s)/m:null))})}
  const G=by.map(L=>at.map((_,i)=>{const v=L.map(r=>r[i]).filter(v=>v!=null);return v.length>1?clamp(med(v),.05,4):null}));G.forEach(g=>{for(let i=0;i<g.length;i++)if(g[i]==null)g[i]=g[i-1]??1});const drop=g=>g[0]/g.at(-1);if(drop(G[2])>3&&drop(G[1])>2)fade=G.map(g=>{let m=9;return g.map(v=>+(m=Math.min(m,v)).toPrecision(3))}) /* only for what is clearly struck: a held synth's measured wobble is not its nature */}
 /* how wide the sound is: a plain synth has one thin line per overtone, a pad with chorus or several voices a broad one; and how alike left and right are */
 let wide=0,alike=1;{const N=32768,bw=[],co=[];for(const {n} of long){if(n.d<1.1)continue;const c0=Math.round((n.t+.1)*sr);if(c0+N>X[0].length)continue;const F=X.map(x=>{const re=new Float64Array(N),im=new Float64Array(N);const l=Math.min(N,Math.round((n.d-.15)*sr));for(let i=0;i<l;i++)re[i]=x[c0+i]*(.5-.5*Math.cos(2*Math.PI*i/l));fft(re,im);return [re,im,l]});
   const others=notes.filter(q=>q!==n&&q.t<n.t+n.d&&q.t+q.d>n.t).map(q=>hz(q.m));for(let h=1;h<=6;h++){const g=hz(n.m)*h;if(g>sr*.4||others.some(q=>{const k=Math.round(g/q);return k>=1&&Math.abs(g/(k*q)-1)<.03}))continue;const a=Math.floor(g*2**(-.6/12)*N/sr),b=Math.ceil(g*2**(.6/12)*N/sr);let s=0,m1=0,xr=0,xi=0,sl=0,sr2=0;const pw=[];for(let k=a;k<=b;k++){let p=0;for(const [re,im] of F)p+=re[k]**2+im[k]**2;pw.push(p)}const top=Math.max(...pw);pw.forEach((p,i)=>{if(p<top*.02)return;const k=a+i;s+=p;m1+=p*k;const [L,R]=F;xr+=L[0][k]*R[0][k]+L[1][k]*R[1][k];xi+=L[1][k]*R[0][k]-L[0][k]*R[1][k];sl+=L[0][k]**2+L[1][k]**2;sr2+=R[0][k]**2+R[1][k]**2});m1/=s;let c=pw.indexOf(top),i=c,j=c,e=pw[c];while(e<s*.6&&(i>0||j<pw.length-1)){if((pw[i-1]??-1)>(pw[j+1]??-1))e+=pw[--i];else e+=pw[++j]} /* the band around the peak that holds 60 % of the sound */
    const sd=Math.max(0,(j-i)/2-.9*N/F[0][2])*1.15;bw.push(1200*Math.log2(1+sd/m1));co.push(Math.hypot(xr,xi)/Math.sqrt(sl*sr2+1e-20))}}
  if(bw.length){wide=clamp(med(bw),0,25);alike=clamp(med(co),0,1)}}
 {let a=0,b=0;for(const [m,q] of prof){b+=q.s;if(odd.get(m).length)a+=q.s}if(a<b*.5)odd.clear()} /* it belongs to the sound only if most of its notes have it */
 const keys=[...prof.keys()].sort((a,b)=>a-b).filter(m=>prof.get(m).s>.25||prof.get(m).n>1),use=keys.length?keys:[...prof.keys()].sort((a,b)=>a-b),r4=v=>+(v||0).toPrecision(3);
 return {timbre:{v:1,wide:r4(wide),alike:r4(alike),att:r4(att),rel:r4(rel),held:held.map(x=>x==null?null:r4(x)),...(fade?{fade}:{}),keys:use.map(m=>({m,L:prof.get(m).P[0].map(r4),R:prof.get(m).P[1].map(r4),...(odd.get(m)?.length?{X:odd.get(m).map(l=>l.map(r4))}:{})}))},levels}}

/* the notes themselves, made from the measured timbre (a few KB, saved with the song): one stereo buffer, one endless note per pitch. A whole number of waves
   fits in the loop for every overtone, so it has no seam; a broad overtone is many close waves, as in a chorus */
export function makeTone(T,out=32000){const H=T.keys[0].L.length,{wide,alike,att,rel,held}=T,two=held[3]??held[2]??held[1]??1,LN=wide>2.5?131072:65536,FD=T.fade,pre=FD||two<.7?2*out:Math.round(out*.5),len=pre+LN+1,loop=LN/out,data=[new Float32Array(len*T.keys.length),new Float32Array(len*T.keys.length)],zones=[];
 let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 T.keys.forEach((K,i)=>{const m=K.m,P=[K.L,K.R],k0=Math.round(hz(m)*loop),f=k0/loop,off=i*len,re=[new Float64Array(LN),new Float64Array(LN)],im=[new Float64Array(LN),new Float64Array(LN)];
  const lines=()=>new Float64Array(LN),re3=FD?FD.map(()=>[[lines(),lines()],[lines(),lines()]]):[[re,im]];
  for(const [kc,...amp] of [...P[0].map((v,h)=>[k0*(h+1),v,P[1][h]]),...(K.X||[]).map(([q,l,r])=>[Math.round(k0*q),l,r])]){if(kc>LN*.47||Math.max(...amp)<4e-4)continue;const b=FD?SPLIT.filter(f=>kc/loop>=f).length:0,[re,im]=re3[b];const sd=wide<1.5?0:kc*(2**(wide/1200)-1),q=Math.ceil(sd*2.5);let e=0;for(let d=-q;d<=q;d++)e+=sd?Math.exp(-(d*d)/(sd*sd)):1;e=Math.sqrt(e);
   for(let d=-q;d<=q;d++){const a=(sd?Math.exp(-(d*d)/(2*sd*sd)):1)/e,p=rnd()*2*Math.PI,p2=p+(1-alike)*(rnd()*2-1)*Math.PI;[p,p2].forEach((x,c)=>{re[c][kc+d]+=a*amp[c]*Math.cos(x);im[c][kc+d]+=a*amp[c]*Math.sin(x)})}}
  if(FD){for(let c=0;c<2;c++){const o=data[c].subarray(off,off+len);FD.forEach((g,b)=>{const [re,im]=re3[b];fft(re[c],im[c]);const R=re[c];let q=0;for(let j=0;j<len;j++){const t=j/out;while(q<FADE.length-1&&t>FADE[q+1])q++;const a=t<=FADE[0]?g[0]:t>=FADE.at(-1)?g.at(-1):g[q]*(g[q+1]/g[q])**((t-FADE[q])/(FADE[q+1]-FADE[q]));o[j]+=R[(j-pre+LN*4)%LN]*a*.5*(t<att?t/att:1)}})}}
  else for(let c=0;c<2;c++){fft(re[c],im[c]);const o=data[c].subarray(off,off+len),R=re[c];for(let j=0;j<len;j++)o[j]=R[(j-pre+LN*4)%LN];
  const pts=[[0,1],[.5,held[0]??1],[1,held[1]??held[0]??1],[2,two]];for(let j=0;j<len;j++){const t=j/out;let g=1;if(two<.7){if(t>=2)g=two;else for(let q=1;q<4;q++)if(t<pts[q][0]){const [a,ga]=pts[q-1],[b,gb]=pts[q];g=ga*(gb/ga)**((t-a)/(b-a));break}}if(t<att)g*=t/att;o[j]*=g*.5}}
  zones.push({off,len,root:69+12*Math.log2(f/440),ls:off+pre,le:off+pre+LN,xf:0,rel})});
 const use=T.keys.map(k=>k.m),lo=Math.max(21,use[0]-12),hi=Math.min(108,use.at(-1)+12),row=[];for(let m=lo;m<=hi;m++){let b=0;use.forEach((k,i)=>{if(Math.abs(k-m)<Math.abs(use[b]-m))b=i});row.push(b);}
 return {sr:out,data,zones,lo,hi,row,att,rel}}

/* one track can hold two sounds, one after the other (a dark synth in the intro, a bright one later). Every note's overtones are compared: the notes are divided in two when they
   clearly sound different. Gives a group (0 or 1) per note */
export function twoSounds(chans,sr,notes){const V=notes.map(n=>{const f=hz(n.m),t=n.t+Math.min(.15,n.d*.5),e=Array.from({length:8},(_,h)=>{let s=0;for(let q=0;q<3;q++)for(const x of chans)s+=level(x,Math.round((t+q*Math.min(.3,n.d*.15))*sr),f*(h+1),sr)**2;return 10*Math.log10(s+1e-12)}),m=Math.max(...e);
  /* the colour by frequency, not by overtone number, so that a high and a low note of one sound are alike */const o=new Array(9).fill(null);for(let k=0;k<9;k++){const g=300*2**(k*.5),h=g/f;if(h<1||h>7.9)continue;const a=Math.floor(h),u=h-a;o[k]=Math.max(-40,(e[a-1]-m)*(1-u)+(e[a]-m)*u)}return o});
 const dist=(a,b)=>{let s=0,c=0;for(let k=0;k<9;k++)if(a[k]!=null&&b[k]!=null){s+=Math.abs(a[k]-b[k]);c++}return c>2?s/c:0},W=notes.map(n=>Math.min(3,n.d)),mean=(g,G)=>Array.from({length:9},(_,k)=>{const v=[];notes.forEach((n,i)=>{if(G[i]===g&&V[i][k]!=null)v.push(V[i][k])});return v.length?med(v):null});
 /* first guess: before and after the moment where the colour changes the most, looked for in windows of the song */
 let best=0,cut=0;const T=notes.map(n=>n.t),z=Math.max(0,...T);for(let t=4;t<z-4;t+=2){const G=T.map(x=>x<t?0:1);if(G.filter(g=>!g).length<4||G.filter(g=>g).length<4)continue;const d=dist(mean(0,G),mean(1,G));if(d>best){best=d;cut=t}}
 if(best<7)return notes.map(()=>0);let G=T.map(x=>x<cut?0:1);for(let r=0;r<6;r++){const a=mean(0,G),b=mean(1,G);const N=V.map((v,i)=>{let s=0;notes.forEach((q,j)=>{const g=Math.abs(q.t-notes[i].t);if(g<4)s+=(dist(V[j],a)-dist(V[j],b))*W[j]*(1-g/4)});return s>0?1:0});if(N.every((g,i)=>g===G[i]))break;G=N} /* neighbours in time vote together: a sound lasts for a while */
 const w=[0,1].map(g=>notes.reduce((a,n,i)=>a+(G[i]===g?n.d:0),0));return Math.min(...w)<4||dist(mean(0,G),mean(1,G))<6?notes.map(()=>0):G}

/* plays a song part with its rebuilt sound, through the part's own mixer channel */
export function tonePlayer(ctx){const C=new WeakMap();
 const load=T=>{let b=C.get(T);if(!b){const S=makeTone(T),ac=ctx();b=S.zones.map(z=>{const o=ac.createBuffer(2,z.len,S.sr);for(let c=0;c<2;c++)o.copyToChannel(S.data[c].subarray(z.off,z.off+z.len),c);return {b:o,root:z.root,a:(z.ls-z.off)/S.sr,e:(z.le-z.off)/S.sr}});b.S={lo:S.lo,hi:S.hi,row:S.row,att:S.att,rel:S.rel};C.set(T,b)}return b};
 const live=new Set(),FX=new Map();
 /* a flanger on the part (src/sweep.js): the sound and a copy a moment later, the moment sliding slowly back and forth */
 const through=(T,dest)=>{const w=T.sweep;if(!w)return dest;let f=FX.get(T);if(f&&f.dest===dest&&f.w===w)return f.in;f?.end();const ac=ctx(),i=ac.createGain(),d=ac.createDelay(.03),m=ac.createGain(),o=ac.createOscillator(),k=ac.createGain();d.delayTime.value=w.delay/1000;k.gain.value=w.depth/1000;o.frequency.value=w.rate;m.gain.value=w.mix;i.gain.value=1/Math.sqrt(1+w.mix*w.mix);o.connect(k);k.connect(d.delayTime);i.connect(dest);i.connect(d);d.connect(m);m.connect(dest);o.start();f={in:i,dest,w,o,end(){try{o.stop()}catch(e){}[i,d,m,k].forEach(n=>n.disconnect())}};FX.set(T,f);return i};
 return {load,/* another speed for the flanger, heard at once */sweepRate(T,r){if(!T.sweep)return;T.sweep.rate=r;const f=FX.get(T);if(f)f.o.frequency.value=r},play(T,m,t,d,v,dest,cents=0){const Z=load(T),S=Z.S,z=Z[S.row[Math.max(0,Math.min(S.row.length-1,Math.round(m)-S.lo))]],ac=ctx(),s=ac.createBufferSource(),g=ac.createGain();s.buffer=z.b;s.loop=true;s.loopStart=z.a;s.loopEnd=z.e;s.playbackRate.value=2**((m-z.root+cents/100)/12);
   const l=v*(T.gain??1);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(l,t+Math.min(.004,d/2));g.gain.setValueAtTime(l,t+d);g.gain.setTargetAtTime(0,t+d,S.rel);s.connect(g);g.connect(through(T,dest));s.start(t);s.stop(t+d+S.rel*7);live.add(s);s.onended=()=>{live.delete(s);g.disconnect()}},
  stop(){for(const s of live)try{s.stop()}catch(e){}live.clear();for(const f of FX.values())f.end();FX.clear()}}}
