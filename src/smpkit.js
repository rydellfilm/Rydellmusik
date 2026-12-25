// The sums behind the Sampler tab (src/samplerdesk.js): find the hits in a loop, cut it, shape a pad's sound,
// read note and strength from file names, lay samples out over the keyboard, find a seamless loop.
// No imports and no browser objects, so tools/sampler-check.mjs can run it in Node. Audio in = plain Float32Arrays.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const db=x=>10**(x/20);
export function mono(ch){if(ch.length===1)return ch[0];const n=ch[0].length,o=new Float32Array(n);for(const d of ch)for(let i=0;i<n;i++)o[i]+=d[i]/ch.length;return o}
export function peak(ch,a=0,b=ch[0].length){let p=0;for(const d of ch)for(let i=a;i<b;i++){const v=Math.abs(d[i]);if(v>p)p=v}return p}
/* the nearest place before (or at) i where the wave crosses zero, at most w samples back: a cut there does not click */
export function zero(x,i,w){i=clamp(Math.round(i),0,x.length-1);for(let k=i;k>Math.max(0,i-w);k--)if(x[k-1]<=0&&x[k]>=0||x[k-1]>=0&&x[k]<=0)return k;return i}

/* where the hits start (samples). sens 0..100: higher finds softer hits. Three bands, so a hi-hat over a ringing bass drum is still heard */
export function hits(x,sr,sens=72){
 const H=Math.max(32,Math.round(sr*.0027)),F=Math.floor(x.length/H);if(F<4)return [0];
 const op=f=>Math.exp(-2*Math.PI*f/sr),a1=op(200),a2=op(3500),E=[0,1,2].map(()=>new Float32Array(F));let l1=0,l2=0;
 for(let i=0;i<F*H;i++){const v=x[i];l1=v+(l1-v)*a1;l2=v+(l2-v)*a2;const f=(i/H)|0,m=l2-l1,h=v-l2;E[0][f]+=l1*l1;E[1][f]+=m*m;E[2][f]+=h*h}
 const O=new Float32Array(F);let all=0;const tot=E.map(e=>Math.sqrt(e.reduce((p,q)=>Math.max(p,q),0)));const top=Math.max(...tot,1e-9);
 E.forEach((e,k)=>{if(tot[k]<top*.02)return;for(let f=0;f<F;f++){const a=Math.sqrt(e[f])/tot[k];let p=0;for(let j=1;j<=4;j++)if(f>=j)p=Math.max(p,Math.sqrt(e[f-j])/tot[k]);O[f]+=Math.max(0,a-p)}});
 for(const v of O)if(v>all)all=v;if(!all)return [0];
 const th=all*(.02+.6*(1-clamp(sens,0,100)/100)**2),gap=Math.round(.045*sr/H),out=[];
 for(let f=0;f<F;f++){if(O[f]<th)continue;let best=true;for(let j=Math.max(0,f-gap);j<=Math.min(F-1,f+gap);j++)if(O[j]>O[f]||O[j]===O[f]&&j<f){best=false;break}if(best)out.push(f)}
 const cut=out.map(f=>zero(x,Math.max(0,(f-1)*H),H));
 return cut.filter((c,i)=>!i||c-cut[i-1]>.03*sr)}
export const even=(len,n)=>Array.from({length:n},(_,i)=>Math.round(i*len/n));
/* how many bars a loop has: from its name ("120bpm"), else the count that puts its tempo nearest the song's */
export function guessBars(sec,bpm,name='',beats=4){const m=/(\d{2,3}(?:\.\d+)?)\s*[-_ ]?bpm/i.exec(name),B=[1,2,4,8],t=b=>b*beats*60/sec;
 const want=m?+m[1]:bpm||110;return B.reduce((a,b)=>Math.abs(Math.log(t(b)/want))<Math.abs(Math.log(t(a)/want))?b:a,1)}
/* the cuts as steps: which 16th each piece belongs to and how far off it was played (its own feel) */
export function toSteps(cuts,len,steps){const used=new Set(),o=[];cuts.forEach((c,i)=>{const f=c/len*steps,s=clamp(Math.round(f),0,steps-1),d=clamp(f-s,-.5,.9);used.add(s);o.push({i,s,o:Math.round(d*1000)/1000})});return o}

/* one pad's sound, worked out once when a control moves, so that playing it costs next to nothing.
   p: {a,b (samples), rev, att 0-100, len 0-100, comp 0-100, tone -100..100, lofi 0-100} */
export function bake(ch,sr,p){
 const n0=ch[0].length,a=clamp(Math.round(p.a||0),0,n0-1),b=clamp(Math.round(p.b||n0),a+1,n0),full=b-a;
 let n=full;const len=clamp(p.len??100,1,100);if(len<100)n=Math.max(Math.min(full,Math.round(sr*.015)),Math.round(full*(len/100)**1.6));
 let D=ch.map(d=>{const o=new Float32Array(n);if(p.rev)for(let i=0;i<n;i++)o[i]=d[b-1-i];else o.set(d.subarray(a,a+n));return o});
 const s0=Math.min(n>>1,Math.round(sr*.0005)),fi=Math.max(s0,Math.round(sr*.12*((p.att||0)/100)**1.5)),pk0=peak(D,s0);if(pk0<1e-6)return D;
 if(p.lofi>0){const k=p.lofi/100,hold=1+k*k*7*sr/48000,q=2**(15-10*k);for(const d of D){let v=0,c=hold;for(let i=0;i<n;i++){if(++c>=hold){c-=hold;v=Math.round(d[i]/pk0*q)/q*pk0}d[i]=v}}} /* fewer samples a second and fewer bits, like the first samplers */
 if(p.tone){const t=clamp(p.tone/100,-1,1),k=1-Math.exp(-2*Math.PI*900/sr),gl=db(-14*Math.max(0,t)),gh=db(t<0?18*t:5*t);for(const d of D){let l=0,l2=0;for(let i=0;i<n;i++){l+=k*(d[i]-l);l2+=k*(l-l2);d[i]=l2*gl+(d[i]-l2)*gh}}}
 if(p.comp>0){const c=p.comp/100,th=pk0*db(-6-22*c),R=1-1/(1+6*c),at=1-Math.exp(-1/(sr*.0004)),re=1-Math.exp(-1/(sr*.09));let e=0;for(let i=0;i<n;i++){let v=0;for(const d of D){const x=Math.abs(d[i]);if(x>v)v=x}e+=(v>e?at:re)*(v-e);if(e>th){const g=(th/e)**R;for(const d of D)d[i]*=g}}}
 const pk=peak(D,s0);if(pk>0&&(p.comp>0||p.tone||p.lofi>0)){const g=pk0/pk;for(const d of D)for(let i=0;i<n;i++)d[i]*=g} /* the same peak level as before: the controls change the sound, Volume changes the volume */
 const fo=len<100?Math.max(Math.round(sr*.004),Math.round(n*.5)):Math.round(sr*.004);
 for(const d of D){for(let i=0;i<Math.min(fi,n);i++)d[i]*=fi?i/fi:1;for(let i=0;i<Math.min(fo,n);i++)d[n-1-i]*=(i/fo)**(len<100?1.5:1)}
 return D}
/* where the sound really starts, a hair before its attack (silence in front makes a pad feel late) */
export function lead(ch,sr){const pk=peak(ch),n=ch[0].length;let i=0;for(;i<n;i++){let v=0;for(const d of ch)v=Math.max(v,Math.abs(d[i]));if(v>pk*.02)break}return Math.max(0,i-Math.round(sr*.001))%n}

/* ---- file names: "Piano_C#3_ff_rr2.wav", "bass 40 v2.flac" ---- */
const PC={c:0,d:2,e:4,f:5,g:7,a:9,b:11},DYN={ppp:1,pp:2,p:3,mp:4,mf:5,f:6,ff:7,fff:8,soft:2,quiet:2,med:4.5,medium:4.5,mid:4.5,hard:7,loud:7};
export function parseName(file){const s=file.replace(/\.[a-z0-9]+$/i,''),r={note:null,num:null,vel:null};
 const ns=[...s.matchAll(/(?<![a-z])([a-g])(#|♯|s|b|♭)?(-?[0-9])(?![0-9a-z])/gi)];if(ns.length){const [,l,ac,o]=ns[ns.length-1];r.note=12*(+o+1)+PC[l.toLowerCase()]+(/[#♯s]/i.test(ac||'')?1:/[b♭]/i.test(ac||'')?-1:0)}
 const nm=[...s.matchAll(/(?<![0-9a-z.])(?:n|m|note|midi)?[-_ ]?(\d{2,3})(?![0-9])/gi)].map(m=>+m[1]).filter(v=>v>=21&&v<=108);if(nm.length)r.num=nm[0];
 const v=/(?<![a-z])(?:v|vel|vl|velocity|layer|lay|dyn)[-_ ]?(\d{1,3})(?![0-9])/i.exec(s);if(v)r.vel=+v[1];else for(const t of s.toLowerCase().split(/[^a-z]+/))if(t in DYN&&!(t==='f'&&r.note!=null&&/(?<![a-z])f(#|s|b)?-?[0-9]/i.test(s)&&!/(?<![a-z])f(?![a-z0-9#-])/i.test(s)))r.vel=DYN[t];
 return r}
/* files: [{name, det (heard pitch as a note number, or null), rms}] -> [{m, root, k, n}] : key, exact pitch, strength (0 = softest) of n */
export function layout(files){
 const P=files.map(f=>({...parseName(f.name),det:f.det,rms:f.rms||1e-4}));
 const near=(a,b)=>{const d=((a-b)%12+12)%12;return Math.min(d,12-d)<=1.2};
 const nums=P.filter(p=>p.note==null&&p.num!=null&&(p.det==null||near(p.num,p.det))).length,useNum=nums>=.7*P.filter(p=>p.note==null).length;
 /* some libraries call middle C "C3", others "C4": the heard pitch decides for the whole set */
 const off=P.filter(p=>p.note!=null&&p.det!=null&&near(p.note,p.det)).map(p=>Math.round((p.det-p.note)/12)).sort((a,b)=>a-b),oct=off.length?12*off[off.length>>1]:0;
 let next=60;P.forEach(p=>{p.m=p.note!=null?p.note+oct:useNum&&p.num!=null?p.num:p.det!=null?Math.round(p.det):null;p.lost=p.m==null;if(p.m==null)p.m=next++;p.m=clamp(p.m,0,127);
  const d=p.det==null?null:p.det-p.m-12*Math.round((p.det-p.m)/12);p.root=d!=null&&Math.abs(d)<.6?p.m+Math.round(d*100)/100:p.m});
 const lv=[...new Set(P.map(p=>p.vel).filter(v=>v!=null))].sort((a,b)=>a-b);
 if(lv.length>1){const n=Math.min(8,lv.length);P.forEach(p=>{p.n=n;p.k=p.vel==null?n-1:Math.round(lv.indexOf(p.vel)*(n-1)/(lv.length-1))})}
 else{ /* no strengths in the names: takes of one note that clearly differ in level are strengths, equal ones take turns */
  const G={};P.forEach(p=>(G[p.m]=G[p.m]||[]).push(p));let n=1;for(const g of Object.values(G)){g.sort((a,b)=>a.rms-b.rms);let k=0;g.forEach((p,i)=>{if(i&&p.rms>g[i-1].rms*db(4))k++;p.k=k});n=Math.max(n,k+1)}
  n=Math.min(8,n);for(const g of Object.values(G)){const top=g[g.length-1].k;g.forEach(p=>{p.n=n;p.k=top?Math.round(p.k*(n-1)/top):n-1})}}
 return P.map(p=>({m:p.m,root:p.root,k:p.k,n:p.n,lost:p.lost}))}

/* ---- the keyboard map: every key plays the zone that covers it; two zones on one key take turns ---- */
export function ranges(zones){const by={};zones.forEach(z=>(by[z.vi||0]=by[z.vi||0]||[]).push(z));
 for(const L of Object.values(by)){const R=[...new Set(L.map(z=>Math.round(z.root)))].sort((a,b)=>a-b);
  L.forEach(z=>{if(z.lo!=null&&z.hi!=null)return;const r=Math.round(z.root),i=R.indexOf(r);z.lo=i?Math.floor((R[i-1]+r)/2)+1:Math.max(0,r-12);z.hi=i<R.length-1?Math.floor((r+R[i+1])/2):Math.min(127,r+12)})}
 return zones}
export function keymap(zones){const n=Math.max(1,...zones.map(z=>z.vn||1)),lo=Math.min(...zones.map(z=>z.lo)),hi=Math.max(...zones.map(z=>z.hi)),map=[],shift=[];
 for(let k=0;k<n;k++){const row=[],sh=[];for(let m=lo;m<=hi;m++){
   let c=zones.map((z,i)=>i).filter(i=>(zones[i].vi||0)===k&&m>=zones[i].lo&&m<=zones[i].hi);
   if(!c.length){const cost=z=>Math.abs((z.vi||0)-k)*4+(m<z.lo?z.lo-m:m>z.hi?m-z.hi:0)*3+Math.abs(z.root-m)*.1;const best=Math.min(...zones.map(cost));c=zones.map((z,i)=>i).filter(i=>cost(zones[i])<=best+1e-9)}
   row.push(c.length===1?c[0]:c);sh.push(Math.round((m-zones[c[0]].root)*100)/100)}map.push(row);shift.push(sh)}
 return {lo,hi,map,shift}}
/* an instrument that already has a map (made from a song): read each zone's range back from it */
export function fromMap(zones,km){zones.forEach((z,i)=>{let best=null;km.map.forEach((row,k)=>{let s=-1;for(let j=0;j<=row.length;j++){const on=j<row.length&&(Array.isArray(row[j])?row[j].includes(i):row[j]===i);if(on&&s<0)s=j;if(!on&&s>=0){const own=k===(z.vi||0)?1000:0;if(!best||own+j-s>best.w)best={w:own+j-s,lo:km.lo+s,hi:km.lo+j-1};s=-1}}});const r=Math.round(z.root);z.lo=best?best.lo:r;z.hi=best?best.hi:r});return zones}

/* ---- a loop inside a note, so that it holds as long as the key is down. Long on purpose: a short loop sounds metallic ---- */
export function findLoop(x,sr,root){
 const n=x.length,H=Math.round(sr*.02),R=[];for(let i=0;i+H<=n;i+=H){let e=0;for(let k=i;k<i+H;k+=2)e+=x[k]*x[k];R.push(Math.sqrt(e/(H/2)))}
 if(R.length<15)return null;let p=0;R.forEach((v,i)=>{if(v>R[p])p=i});let end=R.length-1;while(end>p&&R[end]<R[p]*.12)end--; /* the part that still sounds */
 const s0=Math.min(p+4,R.length-1)*H,e0=Math.max(s0,(end-1)*H),P=sr/(440*2**((root-69)/12));if(e0-s0<Math.max(.2*sr,8*P))return null;
 const W=Math.round(clamp(4*P,sr*.012,sr*.04)),le=zero(x,e0,Math.ceil(P)),min=Math.max(.15*sr,(le-s0)*.35),st=Math.max(1,Math.round(W/400));let best=null;
 const corr=ls=>{let a=0,b=0,c=0;for(let i=-W;i<W;i+=st){const u=x[ls+i]||0,v=x[le+i]||0;a+=u*v;b+=u*u;c+=v*v}return b&&c?a/Math.sqrt(b*c)-.25*Math.abs(Math.log(b/c)):-1};
 for(let k=Math.ceil(min/P);le-k*P>=s0;k+=Math.max(1,Math.floor((le-s0)/P/160))){const c=Math.round(le-k*P);for(const d of [-.06,0,.06]){const ls=Math.round(c+d*P);if(ls<W)continue;const q=corr(ls);if(!best||q>best.q)best={ls,q}}}
 if(!best)return null;for(let d=-Math.ceil(P*.05);d<=Math.ceil(P*.05);d++){const q=corr(best.ls+d);if(q>best.q)best={ls:best.ls+d,q}}
 return {ls:best.ls,le,xf:Math.round(Math.min(best.ls-1,(le-best.ls)*.4,sr*.12)),q:Math.round(best.q*100)/100}}
/* blends the sound just before the loop's start into its end, so the jump back is not heard. d: the note's own samples (changed in place) */
export function blend(d,ls,le,xf){xf=Math.min(xf,ls,le-ls);for(let i=0;i<xf;i++){const w=(i+1)/(xf+1),a=le-xf+i,b=ls-xf+i;d[a]=d[a]*(1-w)+d[b]*w}return d}
