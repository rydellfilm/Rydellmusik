// Listens to separated stems and finds the song's tempo, where bar 1 starts, the key and one chord per bar.
// Everything runs in the browser on mono signals at 11025 Hz (resampled by the caller).
// Input: {drums, bass, other, vocals, mix} Float32Arrays (any may be missing; mix is the fallback), sr.
export const SR=11025;
const PCN=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
export const chordLabel=c=>c?PCN[c.root]+({maj:'',min:'m','7':'7',maj7:'maj7',min7:'m7'}[c.q]):'–';
export const keyLabel=(k,minor)=>PCN[k]+(minor?' minor':' major');

function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let j=0;j<len/2;j++){const k=i+j,l=k+len/2,tr=re[l]*cr-im[l]*ci,ti=re[l]*ci+im[l]*cr;re[l]=re[k]-tr;im[l]=im[k]-ti;re[k]+=tr;im[k]+=ti;const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr}}}}
const hann=n=>{const w=new Float32Array(n);for(let i=0;i<n;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/n);return w};
/* short-time spectra, handed to f(frameIndex, magnitudes) */
function stft(x,N,hop,f){const w=hann(N),re=new Float64Array(N),im=new Float64Array(N),mag=new Float32Array(N/2+1),nf=Math.max(1,Math.floor((x.length-N)/hop)+1);
 for(let i=0;i<nf;i++){const o=i*hop;for(let j=0;j<N;j++){re[j]=(x[o+j]||0)*w[j];im[j]=0}fft(re,im);for(let b=0;b<=N/2;b++)mag[b]=Math.hypot(re[b],im[b]);f(i,mag)}return nf}

/* onset strength: how much new sound starts in each frame (all bands, and the low end for kick drums) */
const ON={N:512,hop:128};export const FPS=SR/ON.hop;
function onsets(x){const {N,hop}=ON,nb=N/2+1,prev=new Float32Array(nb),lowTop=Math.round(160*N/SR),env=[],low=[];
 stft(x,N,hop,(i,m)=>{let s=0,l=0;for(let b=1;b<nb;b++){const v=Math.log1p(1000*m[b]),d=v-prev[b];prev[b]=v;if(d>0){s+=d;if(b<=lowTop)l+=d}}env.push(i?s:0);low.push(i?l:0)});
 const clean=a=>{const n=a.length,o=new Float32Array(n),W=Math.round(FPS*.4);let acc=0;const q=[];for(let i=0;i<n;i++){acc+=a[i];q.push(a[i]);if(q.length>W)acc-=q.shift();o[i]=Math.max(0,a[i]-acc/q.length)}let m=0;for(const v of o)m=Math.max(m,v);if(m>0)for(let i=0;i<n;i++)o[i]/=m;return o};
 return {env:clean(env),low:clean(low),t0:(N/2+hop)/SR}} /* frame i is heard at t0 + i/FPS seconds */
const at=(a,p)=>{const i=Math.floor(p);if(i<0||i>=a.length-1)return 0;const f=p-i;return a[i]*(1-f)+a[i+1]*f};
const near=(a,p,r=2)=>{let m=0;for(let k=-r;k<=r;k++)m=Math.max(m,at(a,p+k));return m};

/* tempo: autocorrelation with a soft preference for 70-160 BPM, then a fine comb search over the whole song */
function tempo(env,low,hint){if(low){const m=new Float32Array(env.length);for(let i=0;i<m.length;i++)m[i]=env[i]+.5*low[i];env=m}const n=env.length,lo=Math.floor(FPS*60/220),hi=Math.ceil(FPS*60/48);let best=0,bl=lo;const ac=new Float32Array(hi+2);
 for(let L=lo;L<=hi+1;L++){let s=0;for(let i=0;i+L<n;i++)s+=env[i]*env[i+L];ac[L]=s/(n-L)}
 for(let L=lo;L<=hi;L++){const bpm=60*FPS/L,pr=Math.exp(-.5*(Math.log2(bpm/100)/.9)**2),sc=(ac[L]+.5*(ac[2*L]||0)+.25*(L%2?0:ac[L/2]||0))*pr;if(sc>best){best=sc;bl=L}}
 const comb=(bpm,step=.5)=>{const P=60*FPS/bpm;let bs=-1,bp=0;for(let ph=0;ph<P;ph+=step){let s=0,c=0;for(let p=ph;p<n;p+=P){s+=at(env,p);c++}s/=c;if(s>bs){bs=s;bp=ph}}return [bs,bp]};
 let b0=hint||60*FPS/bl,bb=b0,bs=-1;for(let b=b0*.96;b<=b0*1.04;b+=.05){const [s]=comb(b,1);if(s>bs){bs=s;bb=b}}
 for(let b=bb-.06;b<=bb+.06;b+=.01){const [s]=comb(b,.25);if(s>bs){bs=s;bb=b}}
 const [,ph]=comb(bb,.25);return {bpm:Math.round(bb*100)/100,phase:ph}}

/* a song without drums: soft starts, no clicks. The pace is judged in 12-second windows, each counted alike, so one loud stretch does not decide, and the pulse must hold at
   one, two and four beats' distance at once (Dary's "Osa-Aikatyötön", voices and organ only, was read as 98.7 BPM and is 125.6) */
export function softTempo(envs){const n=envs[0].length,W=Math.round(12*FPS),hop=W>>1,lo=Math.floor(FPS*60/180),hi=Math.ceil(FPS*60/60),R=new Float32Array(4*hi+3);
 for(const env of envs)for(let a=0;a===0||a+W<=n;a+=hop){const e=env.subarray(a,Math.min(n,a+W)),m=e.reduce((x,y)=>x+y,0)/e.length;let v=0;for(const x of e)v+=(x-m)**2;if(!(v>0))continue;
  for(let L=lo>>1;L<R.length&&L<e.length-50;L++){let s=0;for(let i=0;i+L<e.length;i++)s+=(e[i]-m)*(e[i+L]-m);R[L]+=s/v*e.length/(e.length-L)}}
 const pk=(L,r)=>{let b=-9;const c=Math.round(L);for(let j=c-r;j<=c+r;j++)if(j>0&&j<R.length)b=Math.max(b,R[j]);return b};let best=-9,bl=lo;
 for(let L=lo;L<=hi;L+=.25){const bpm=60*FPS/L,s=(pk(L,1)+pk(2*L,1)+pk(4*L,2)+.5*pk(L/2,0))*Math.exp(-.5*(Math.log2(bpm/112)/.7)**2);if(s>best){best=s;bl=L}}
 return 60*FPS/bl}

/* chroma: how much of each of the 12 notes sounds, per frame. Each note's overtones (octave, fifth, third above)
   are taken away first, from the lowest note up, so a bass note's overtones don't read as notes of the chord */
const PLO=28,PHI=96;
function chroma(x,fmin,fmax,N=4096,hop=512){const out=[],pl=Math.max(PLO,Math.round(12*Math.log2(fmin/440)+69)),ph=Math.min(PHI,Math.round(12*Math.log2(fmax/440)+69)),bins=[];
 for(let p=PLO;p<=PHI+28;p++){const f=440*2**((p-69)/12),lo=Math.max(1,Math.round(f*2**(-.25/12)*N/SR)),hi=Math.min(N/2,Math.max(Math.round(f*2**(.25/12)*N/SR),Math.round(f*2**(-.25/12)*N/SR)));bins.push([lo,hi])}
 const H=[2,3,4,5,6].map(h=>[Math.round(12*Math.log2(h)),.5**(h-1)]),Sx=new Float32Array(PHI+28-PLO+1);
 stft(x,N,hop,(i,m)=>{for(let k=0;k<Sx.length;k++){const [lo,hi]=bins[k];let e=0;for(let b=lo;b<=hi;b++)e=Math.max(e,m[b]);Sx[k]=e}
  for(let k=0;k<Sx.length;k++){const a=Sx[k];if(a<=0)continue;for(const [d,w] of H){const q=k+d;if(q<Sx.length)Sx[q]=Math.max(0,Sx[q]-a*w)}}
  const c=new Float32Array(12);for(let p=pl;p<=ph;p++){const v=Sx[p-PLO];c[((p%12)+12)%12]+=v*v}for(let k=0;k<12;k++)c[k]=Math.sqrt(c[k]);out.push(c)});
 return {fr:out,t0:(N/2)/SR,fps:SR/hop}}
const norm=c=>{let s=0;for(const v of c)s+=v*v;s=Math.sqrt(s)||1;return c.map(v=>v/s)};
const sumIn=(C,a,b)=>{const o=new Float32Array(12);let n=0;const i0=Math.max(0,Math.floor((a-C.t0)*C.fps)),i1=Math.min(C.fr.length,Math.ceil((b-C.t0)*C.fps));for(let i=i0;i<i1;i++){const f=C.fr[i];for(let k=0;k<12;k++)o[k]+=f[k];n++}return {c:o,n}};

const KMAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],KMIN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
const corr=(a,b)=>{const ma=a.reduce((x,y)=>x+y)/12,mb=b.reduce((x,y)=>x+y)/12;let s=0,sa=0,sb=0;for(let i=0;i<12;i++){s+=(a[i]-ma)*(b[i]-mb);sa+=(a[i]-ma)**2;sb+=(b[i]-mb)**2}return s/Math.sqrt(sa*sb||1)};
export function findKey(c){let best=-9,k=0,mi=false;for(let r=0;r<12;r++)for(const [P,m] of [[KMAJ,false],[KMIN,true]]){const rot=P.map((_,i)=>P[(i-r+12)%12]),s=corr(c,rot);if(s>best){best=s;k=r;mi=m}}return {key:k,minor:mi,conf:best}}

const TPL=[];for(let r=0;r<12;r++)for(const q of ['maj','min']){const t=new Float32Array(12);t[r]=1;t[(r+(q==='maj'?4:3))%12]=.9;t[(r+7)%12]=.8;TPL.push({root:r,q,t:norm(t)})}
const dot=(a,b)=>{let s=0;for(let i=0;i<12;i++)s+=a[i]*b[i];return s};
const diatonic=(c,key,minor)=>{const sc=minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11],rel=(c.root-key+12)%12;if(!sc.includes(rel))return 0;const third=(rel+(c.q==='maj'?4:3))%12,fifth=(rel+7)%12;return sc.includes(third)&&sc.includes(fifth)?1:.4};

/* the whole analysis. Returns bar grid, key and chords per bar. */
export function analyze(S){
 const len=Math.max(...Object.values(S).filter(Boolean).map(a=>a.length)),dur=len/SR;
 const mixOf=ks=>{const o=new Float32Array(len);let any=false;ks.forEach(([k,g])=>{const a=S[k];if(!a)return;any=true;for(let i=0;i<a.length;i++)o[i]+=a[i]*g});return any?o:null};
 const rhythm=S.drums&&rms(S.drums)>.004?mixOf([['drums',1],['bass',.5]]):(S.mix||mixOf([['bass',1],['other',1],['vocals',.6]]));
 const beat=S.drums&&rms(S.drums)>.004,soft=beat?0:softTempo(['mix','other','guitar','piano','vocals'].filter(k=>S[k]).map(k=>onsets(S[k]).env)),O=onsets(rhythm),T=tempo(O.env,O.low,soft),P=60*FPS/T.bpm,beatDur=60/T.bpm;
 const harm=mixOf([['other',1],['bass',.35],['vocals',.25]])||S.mix,bassSig=S.bass||S.mix;
 const C=chroma(harm,90,1700,4096,512),CB=chroma(bassSig,38,260,8192,1024);
 /* beat times over the whole song */
 const beats=[];for(let p=T.phase-P*Math.floor((T.phase+.1*FPS)/P);p<O.env.length;p+=P)beats.push(O.t0+p/FPS);
 /* which beat is "one": kick drums and chord changes land there */
 const bc=beats.map((t,i)=>{const n=norm(sumIn(C,t,t+beatDur).c),b=norm(sumIn(CB,t,t+beatDur).c);return {n,b}});
 const sc=[0,0,0,0],K4=[0,0,0,0],C4=[0,0,0,0];
 beats.forEach((t,i)=>{const f=(t-O.t0)*FPS,k=near(O.low,f,2)*1+near(O.env,f,1)*.3;let ch=0;if(i>0&&i<bc.length){ch=(1-dot(bc[i-1].n,bc[i].n))+(1-dot(bc[i-1].b,bc[i].b))*.7}K4[i%4]+=k;C4[i%4]+=ch});
 /* chord changes are the surest sign of "one"; kick drums help where the harmony stands still */
 {const mk=Math.max(1e-9,...K4),mc=Math.max(...C4),nb=Math.max(1,beats.length/4),useC=mc>.08*nb;for(let p=0;p<4;p++)sc[p]=.6*K4[p]/mk+(useC?1.2*C4[p]/mc:0)}
 const down=sc.indexOf(Math.max(...sc)),d0=beats[down]??0;if(globalThis.__DBG)void("beats",beats.slice(0,6).map(v=>v.toFixed(3)).join(" "),"sc",sc.map(v=>v.toFixed(2)).join(" "));
 /* the key, from everything harmonic */
 const tot=new Float32Array(12),totB=new Float32Array(12);C.fr.forEach(f=>f.forEach((v,k)=>tot[k]+=v));CB.fr.forEach(f=>f.forEach((v,k)=>totB[k]+=v));
 const tn=norm(tot),tb=norm(totB),K0=findKey(tn.map((v,i)=>v+.6*tb[i]));
 const F={C,CB,dur,bpm:T.bpm,d0,K0,bw:S.bass?.35:.12,O}; /* without a bass stem the lowest note is often not the root */
 let G=grid(F,T.bpm,d0);
 /* double-time check: when the chords only ever change every second bar, the beat is probably twice too fast */
 if(G.bpm>=135){const ch=G.chords,chg=k=>ch[k]&&ch[k-1]&&ch[k].root!==ch[k-1].root;let ev=[0,0],n=[0,0];
  for(const ph of [0,1]){for(let k=1;k<ch.length;k++){if(!ch[k]||!ch[k-1])continue;const p=k%2===ph?0:1;n[p]++;if(chg(k))ev[p]++}
   const fe=ev[0]/(n[0]||1),fo=ev[1]/(n[1]||1);if(fe>.2&&fo<.1){G=grid(F,G.bpm/2,G.d0+(ph?G.barDur:0));break}ev=[0,0];n=[0,0]}}
 return {...G,feat:F,down,beat0:beats[0]??0}}

/* bars and chords for a given tempo and bar-1 position (also used when the player corrects them) */
export function grid(F,bpm,d0){const {C,CB,dur,K0}=F,bw=F.bw??.35,barDur=240/bpm;
 while(d0-barDur>-.05)d0-=barDur;while(d0<-.05-1e-9&&d0+barDur<dur)d0+=barDur;if(d0>barDur-.05)d0-=barDur;
 const nBars=Math.max(1,Math.ceil((dur-d0)/barDur-.02));
 const bars=[];for(let b=0;b<nBars;b++){const a=d0+b*barDur,{c,n}=sumIn(C,a,a+barDur),cb=sumIn(CB,a,a+barDur).c;let e=0;for(const v of c)e+=v;bars.push({c:norm(c),b:norm(cb),e:n?e/n:0})}
 const run=K=>chordPath(bars,K,bw);
 /* a major key and its relative minor share their notes: the tonic chord decides (how often, first and last) */
 const rel=K0.minor?{key:(K0.key+3)%12,minor:false}:{key:(K0.key+9)%12,minor:true};
 const score=(K,ch)=>{const q=K.minor?['min','min7']:['maj','maj7','7'],nn=ch.filter(Boolean),is=c=>c&&c.root===K.key&&q.includes(c.q);return nn.filter(is).length+(is(nn[0])?2:0)+(is(nn[nn.length-1])?2:0)};
 const c0=run(K0),c1=run(rel),useRel=score(rel,c1)>score(K0,c0);const K=useRel?rel:K0,chords=useRel?c1:c0;
 return {bpm,d0,barDur,nBars,dur,key:K.key,minor:K.minor,keyConf:K0.conf,chords}}
function chordPath(bars,K,bw=.35){const eMax=Math.max(1e-9,...bars.map(x=>x.e));
 const em=bars.map(B=>TPL.map(T=>dot(B.c,T.t)+bw*B.b[T.root]+.08*diatonic(T,K.key,K.minor)));
 const CHG=.12,nT=TPL.length;let V=em[0].slice(),bk=[];
 for(let b=1;b<bars.length;b++){const m=Math.max(...V),mi=V.indexOf(m),nv=[],pb=[];for(let j=0;j<nT;j++){const stay=V[j],sw=m-CHG,best=stay>=sw?[stay,j]:[sw,mi];nv.push(best[0]+em[b][j]);pb.push(best[1])}V=nv;bk.push(pb)}
 let s=V.indexOf(Math.max(...V));const path=[s];for(let b=bk.length-1;b>=0;b--){s=bk[b][s];path.unshift(s)}
 return path.map((j,b)=>{const T=TPL[j],B=bars[b];if(B.e<eMax*.04)return null; /* silence: no chord */
  const tri=(B.c[T.root]+B.c[(T.root+(T.q==='maj'?4:3))%12]+B.c[(T.root+7)%12])/3,b7=B.c[(T.root+10)%12],m7=B.c[(T.root+11)%12];
  let q=T.q;if(T.q==='maj'&&b7>.8*tri&&b7>1.5*m7)q='7';return {root:T.root,q}})} /* only a clear dominant seventh: other sevenths clash when guessed wrong */
function rms(a){let s=0,n=0;for(let i=0;i<a.length;i+=7){s+=a[i]*a[i];n++}return Math.sqrt(s/(n||1))}

/* the feel: how late the off-beat 8ths (and 16ths) land, as the app's swing (50 = straight, 67 = triplet shuffle) */
export function feel(F,bpm,d0){const O=F.O;if(!O)return null;const bd=60/bpm,env=O.env,fr=t=>(t-O.t0)*FPS;
 const peak=(a,b)=>{let m=0,at=-1;for(let p=fr(a);p<=fr(b);p+=.25){const v=at0(env,p);if(v>m){m=v;at=p}}return [m,at<0?0:O.t0+at/FPS]};
 const h8=[],h16=[];let on8=0,n=0;
 for(let t=d0;t+bd<F.dur;t+=bd){if(t<0)continue;n++;const [m8,t8]=peak(t+bd*.44,t+bd*.8);if(m8>.12){h8.push([(t8-t)/bd,m8]);on8+=m8}
  const [m16,t16]=peak(t+bd*.2,t+bd*.42);if(m16>.12)h16.push([(t16-t)/(bd/2),m16])}
 const med=h=>{if(h.length<3)return null;const a=h.slice().sort((x,y)=>x[0]-y[0]),tot=a.reduce((s,x)=>s+x[1],0);let c=0;for(const x of a){c+=x[1];if(c>=tot/2)return x[0]}return a[a.length-1][0]};
 const s8=med(h8),s16=med(h16),cl=v=>v==null?null:Math.round(Math.max(50,Math.min(75,v*100)));
 return {sw8:cl(s8),sw16:cl(s16),busy8:n?h8.length/n:0,busy16:n?h16.length/n:0}}
const at0=(a,p)=>{const i=Math.floor(p);if(i<0||i>=a.length-1)return 0;const f=p-i;return a[i]*(1-f)+a[i+1]*f};
