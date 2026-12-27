/* A new part for an opened song (Dary, Dec 26: "kan du göra en funktion där det går att addera noter till en midi utifrån valt nytt instrument").
   This file reads the song (bars, chords, key, the tune, where it is full or thin) and writes notes for one more instrument that fit it.
   No sound and no page here, so it can be tested alone: tools/addpart-check.mjs. The window is src/addpartwin.js.
   Everything is worked out in beats (quarter notes, 0 = the first beat of bar 1) and turned into seconds last, so a song that slows down keeps its beat. */
import {readChords,harmChords,findUpbeat,chordLabel} from './songband.js';

const mod=(a,n)=>((a%n)+n)%n,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const STYLES=[
 ['held','Long chords'],['line','A line of its own'],['answer','Answers to the tune'],['arp','Broken chords'],
 ['harmony','Harmony to the tune'],['double','Doubles the tune'],['comp','Rhythm chords'],['bass','Bass line'],['hits','Big accents'],['own','I write it myself']];
export const AMOUNT=[['1','A little'],['2','Normal'],['3','A lot']];

/* What suits an instrument: lo-hi = where it sounds good, poly = notes at once, st = the styles that suit it, the best first, gm = General MIDI program, dec = the note dies by itself, vel = played stronger (the choir tapes are soft) */
const I=(lo,hi,poly,st,gm,o={})=>({lo,hi,poly,st,gm,...o});
const KINDS=[
 [/glockenspiel/i,I(72,96,2,['arp','answer','double','line'],9,{dec:1,amt:1})],[/tubular/i,I(60,77,1,['hits','answer','line'],14,{dec:1})],[/timpani/i,I(41,57,1,['hits','bass'],47,{dec:1})],
 [/vibraphone|vibes/i,I(55,84,4,['arp','held','answer','line'],11,{dec:1})],[/marimba|xylophone/i,I(48,84,2,['arp','answer','comp'],12,{dec:1})],
 [/concert harp/i,I(48,88,4,['arp','answer','held'],46,{dec:1})],
 [/female|oohs|boys/i,I(57,76,3,['held','line','harmony','answer'],53,{air:1,vel:1.4})],[/male voices/i,I(45,64,3,['held','line','harmony'],52,{air:1,vel:1.4})],[/choir|voice|aahs/i,I(50,74,4,['held','line','harmony','answer'],52,{air:1,vel:1.4})],
 [/pizz|spicc/i,I(43,84,3,['arp','comp','answer','bass'],45,{dec:1})],[/mellotron strings|string orchestra|strings section|chamber|^strings/i,I(48,84,4,['held','line','answer','harmony'],48)],
 [/cello/i,I(38,64,1,['line','held','bass','harmony'],42)],[/viola/i,I(50,74,1,['line','held','harmony'],41)],[/violins/i,I(58,88,2,['line','held','harmony','answer'],48)],[/violin/i,I(57,88,1,['line','answer','harmony','double'],40)],
 [/contrabass/i,I(28,50,1,['bass','held'],43)],[/tuba/i,I(28,52,1,['bass','held'],58)],
 [/big band|horns|mellotron brass/i,I(50,77,4,['comp','held','answer','hits'],61,{air:1})],[/trombone/i,I(43,67,1,['line','held','harmony'],57,{air:1})],[/french horn/i,I(45,70,1,['held','line','harmony'],60,{air:1})],[/trumpet/i,I(57,81,1,['answer','line','harmony','double'],56,{air:1})],
 [/bagpipe/i,I(67,81,1,['double','line'],109)],[/soprano|alto sax|altosax/i,I(56,80,1,['answer','line','harmony','double'],64,{air:1})],[/sax/i,I(46,72,1,['answer','line','harmony','double'],66,{air:1})],[/clarinet/i,I(52,82,1,['line','answer','harmony'],71,{air:1})],
 [/oboe/i,I(60,84,1,['line','answer','harmony'],68,{air:1})],[/flute|recorder|ocarina|piccolo/i,I(65,91,1,['answer','line','harmony','double'],73,{air:1})],[/harmonica|accordion/i,I(60,84,1,['answer','line','harmony'],22,{air:1})],
 [/organ|hammond|tonewheel/i,I(48,76,4,['held','comp','answer'],16)],[/piano|wurlitzer|rhodes|cp80|pianet|clavinet|harpsichord/i,I(48,79,4,['comp','arp','held','answer'],0,{dec:1})],
 [/mandolin|banjo|ukulele|zither|bouzouki/i,I(55,81,4,['arp','comp','answer'],105,{dec:1})],[/lead guitar|solo guitar|slide|steel guitar/i,I(50,79,1,['answer','line','harmony','double'],27)]];
const BY={bass:I(28,50,1,['bass','held'],33),gtr:I(43,74,5,['comp','arp','held','answer'],27,{dec:1}),ep:I(48,79,4,['held','comp','arp','answer'],0),harp:I(57,81,1,['answer','line','harmony','double'],65),vox:I(50,74,4,['held','line','harmony','answer'],52,{air:1,vel:1.4})};
export function profile(role,name=''){
 name=String(name??'').replace(/,?\s*pianobook\b/ig,''); /* the library's site name is not the instrument */
 const by=BY[role]||BY.ep;let p=null;
 if(role==='bass'&&!/tuba|contrabass/i.test(name))p=by;else if(role==='gtr'&&/guitar$|electric|steel|nylon|jazz/i.test(name)&&!/lead|solo/i.test(name))p=by;else p=KINDS.find(([r])=>r.test(name))?.[1]||by;
 const st=[...p.st,...STYLES.map(s=>s[0]).filter(s=>!p.st.includes(s)&&!(s==='held'&&p.dec&&p.poly<2)&&s!=='own'),'own'];
 return {...p,st,best:p.st}}

/* ---------- reading the song ---------- */
const Q={maj:[0,4,7],min:[0,3,7],'7':[0,4,7,10],min7:[0,3,7,10],maj7:[0,4,7,11],dim:[0,3,6],sus4:[0,5,7],sus2:[0,2,7],'6':[0,4,7,9],min6:[0,3,7,9],'9':[0,4,7,10],min9:[0,3,7,10],maj9:[0,4,7,11],add9:[0,4,7,2],m7b5:[0,3,6,10],aug:[0,4,8],dim7:[0,3,6,9]};
const SCALE=k=>(k.minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]).map(i=>mod(i+k.k,12));
/* seconds <-> beats: along the song's own beats when it has them (a recording, or a file with several tempos), else one tempo */
/* a file's tempo is kept as a whole number, and half a beat per minute is half a bar at the end of a long song: the tempo whose sixteenths the notes fall on is found again */
function tempo(song){const b0=song.bpm||120,T=[];for(const p of song.parts)for(const n of p.notes)T.push(n.t);if(T.length<24||Math.abs(b0-Math.round(b0))>.001)return b0;
 const st=Math.max(1,Math.ceil(T.length/1500)),U=T.filter((_,i)=>i%st===0),f=b=>{let s=0;const w=2*Math.PI*4*b/60;for(const t of U)s+=Math.cos(w*t);return s/U.length},s0=f(b0);let best=b0,bs=s0;if(s0>.97)return b0;
 for(let d=-.5;d<=.5001;d+=.004){const s=f(b0+d);if(s>bs){bs=s;best=b0+d}}return bs>s0+.12?best:b0}
export function clock(song){const B=song.beats,P=60/(B?.length>4?song.bpm||120:tempo(song));
 if(!(B?.length>4))return {toBeat:t=>t/P,toSec:b=>b*P,warp:false};
 const n=B.length-1,d0=B[1]-B[0],d1=B[n]-B[n-1];
 return {warp:true,
  toBeat:t=>{if(t<=B[0])return (t-B[0])/d0;if(t>=B[n])return n+(t-B[n])/d1;let lo=0,hi=n;while(hi-lo>1){const m=(lo+hi)>>1;if(B[m]<=t)lo=m;else hi=m}return lo+(t-B[lo])/(B[lo+1]-B[lo])},
  toSec:b=>{if(b<=0)return B[0]+b*d0;if(b>=n)return B[n]+(b-n)*d1;const i=Math.floor(b);return B[i]+(b-i)*(B[i+1]-B[i])}}}
/* the key of every bar: a song may move to a new key, but not for a bar or two */
const MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],MIN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
const norm=a=>{const m=a.reduce((x,y)=>x+y,0)/12,d=Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0))||1;return a.map(x=>(x-m)/d)},PROF=[norm(MAJ),norm(MIN)];
function keys(H,first){const N=H.length,em=H.map(h=>{const tot=h.reduce((a,b)=>a+b,0);if(tot<.05)return Array(24).fill(0);const z=norm(h);return Array.from({length:24},(_,i)=>{const k=i%12,p=PROF[i>=12?1:0];let s=0;for(let c=0;c<12;c++)s+=z[mod(c+k,12)]*p[c];return s})});
 const COST=2.6;let V=em[0].map((x,i)=>x+(first&&i===first.k+(first.minor?12:0)?.8:0));const back=[];
 for(let b=1;b<N;b++){let bi=0;V.forEach((v,i)=>{if(v>V[bi])bi=i});const bk=[],nv=V.map((v,i)=>{const jump=V[bi]-COST;if(v>=jump){bk[i]=i;return v+em[b][i]}bk[i]=bi;return jump+em[b][i]});V=nv;back.push(bk)}
 let k=V.indexOf(Math.max(...V));const o=Array(N);for(let b=N-1;b>=0;b--){o[b]={k:k%12,minor:k>=12};if(b)k=back[b-1][k]}return o}

const pitched=p=>!p.drum&&p.slot!=='drums'&&p.slot!=='timp';
/* the part that carries the tune: named so, or high, moving and one note at a time through much of the song */
export function tuneOf(parts){let best=-1,bs=-1;parts.forEach((p,i)=>{if(!pitched(p)||p.added||p.notes.length<4)return;
  const L=p.notes,on=new Set(L.map(n=>n.t.toFixed(2))).size,mean=L.reduce((s,n)=>s+n.m,0)/L.length,kinds=new Set(L.map(n=>n.m)).size;
  let s=(mean-52)/28+on/L.length*1.3+Math.min(1,kinds/8)+Math.min(1,on/120)*.6;if(mean<50||p.slot==='bass')s-=2;
  if(p.fromVox||/melod|vocal|vox|voice|s[aå]ng|lead|tune|solist|singer/i.test(p.name||'')&&!/back|harm|choir|kör/i.test(p.name||''))s+=1.5;
  if(p.slot==='harp')s+=.3;if(s>bs){bs=s;best=i}});return best}
/* one voice out of a part: its highest note at every moment */
export function topLine(L){const o=[];for(const n of [...L].sort((a,b)=>a.b-b.b||b.m-a.m)){const z=o.at(-1);if(z&&n.b-z.b<.08)continue;if(z&&n.b<z.b+z.d-.1){if(n.m<z.m-4&&n.b+n.d<=z.b+z.d+.3)continue;z.d=n.b-z.b}o.push({...n})}return o}

export function readSong(song,opt={}){
 const C=clock(song),src=song.parts.filter(p=>!p.added),inB=(L,x)=>L.map(n=>{const b=C.toBeat(n.t)-x;return {b,d:Math.max(.05,C.toBeat(n.t+n.d)-x-b),m:n.m,v:n.v??.7}});
 const flat=x=>({bpm:60,qpb:song.qpb||4,harm:null,parts:src.map(p=>({drum:p.drum,slot:p.slot,notes:inB(p.notes,x).map(n=>({t:n.b,d:n.d,m:n.m,v:n.v}))}))});
 /* where bar 1 starts: written in the file, or bar lines of the beats; a MIDI file's own bar lines are moved only when the chords clearly fit better */
 const k0=opt.key||{k:0,minor:false};let up=C.warp?0:song.pickup||0;
 if(!C.warp&&!song.pickup&&!song.harm&&!song.chart){const F=flat(0),s=findUpbeat(F,k0);if(s&&readChords(F,k0,s).fit-readChords(F,k0,0).fit>.06)up=s}
 const F=flat(up),q0=song.qpb||4,P=src.map((p,i)=>({i:song.parts.indexOf(p),name:p.name,drum:!pitched(p),slot:p.slot,notes:F.parts[i].notes.map(n=>({b:n.t,d:n.d,m:n.m,v:n.v}))}));
 const end=Math.max(1,...P.flatMap(p=>p.notes.length?[Math.max(...p.notes.map(n=>n.b+n.d))]:[]));
 /* bars, also when the time signature changes on the way */
 const M=(song.meters?.length?song.meters:[[0,q0]]).map(([b,q])=>[b-up,q]),bars=[];M[0][0]=Math.min(0,M[0][0]);
 for(let i=0;i<M.length;i++){const to=M[i+1]?.[0]??end-.1;for(let b=i?M[i][0]:0;b<to-.05;b+=M[i][1])bars.push({b,q:Math.min(M[i][1],M[i+1]?to-b:M[i][1])})}
 if(!bars.length)bars.push({b:0,q:q0});
 const barAt=b=>{let lo=0,hi=bars.length;while(hi-lo>1){const m=(lo+hi)>>1;if(bars[m].b<=b+1e-6)lo=m;else hi=m}return lo};
 const H=bars.map(()=>Array(12).fill(0)),lev=bars.map(()=>0);
 P.forEach(p=>p.notes.forEach(n=>{const x=barAt(n.b);lev[x]+=n.v*(p.drum?.35:1);if(p.drum)return;for(let i=x;i<bars.length&&bars[i].b<n.b+n.d;i++)H[i][mod(n.m,12)]+=Math.max(0,Math.min(n.b+n.d,bars[i].b+bars[i].q)-Math.max(n.b,bars[i].b))*n.v}));
 const K=keys(H,opt.key);
 /* chords: written ones first, else heard in the notes, once per bar and in half bars where the bar clearly holds two */
 const segs=[],add=(b,len,c)=>{if(!c||len<=.05)return;const z=segs.at(-1),tones=(Q[c.q]||Q.maj).map(i=>mod(c.root+i,12));if(z&&z.root===c.root&&z.q===c.q&&Math.abs(z.b+z.len-b)<.05&&barAt(z.b)===barAt(b)){z.len+=len;return}segs.push({b,len,root:c.root,q:c.q,tones})};
 if(song.harm?.length){const lead=C.warp?song.beats[0]/((song.beats.at(-1)-song.beats[0])/(song.beats.length-1)):up,hs=[...song.harm].sort((a,b)=>a.b-b.b).map(h=>({...h,b:h.b-lead}));
  bars.forEach(({b,q})=>{const e=b+q,inn=hs.filter(h=>h.b>b+.05&&h.b<e-.05),at=hs.filter(h=>h.b<=b+.05).at(-1)||inn[0];let from=b,c=at;for(const h of inn){if(h===at)continue;add(from,h.b-from,c);from=h.b;c=h}add(from,e-from,c)})}
 else{const N=flat(up).parts.filter(p=>!p.drum),
  /* one reading per stretch of the same key and meter */
  read=(i0,i1,div)=>{const b0=bars[i0].b,b1=bars[i1-1].b+bars[i1-1].q,q=bars[i0].q;const S={bpm:60,qpb:q/div,parts:N.map(p=>({...p,notes:p.notes.filter(n=>n.t<b1-.05&&n.t+n.d>b0+.05).map(n=>{const s=Math.max(n.t,b0);return {...n,t:s-b0,d:Math.min(n.t+n.d,b1)-s}})}))};return readChords(S,K[i0],0)},
  hist=(b,e)=>{const h=Array(12).fill(0);N.forEach(p=>p.notes.forEach(n=>{const o=Math.min(e,n.t+n.d)-Math.max(b,n.t);if(o>0)h[mod(n.m,12)]+=o*n.v}));return h},cov=(c,h)=>{const t=h.reduce((a,b)=>a+b,0);return !c||t<.05?1:(Q[c.q]||Q.maj).reduce((s,i)=>s+h[mod(c.root+i,12)],0)/t};
  for(let i=0;i<bars.length;){let j=i+1;while(j<bars.length&&Math.abs(bars[j].q-bars[i].q)<.01&&K[j].k===K[i].k&&K[j].minor===K[i].minor)j++;
   const q=bars[i].q,A=read(i,j,1),two=q>=4&&Number.isInteger(q/2)?read(i,j,2):null;
   for(let x=i;x<j;x++){const b=bars[x].b,c=A[x-i]||A.at(-1),c1=two?.[2*(x-i)],c2=two?.[2*(x-i)+1];
    if(c1&&c2&&(c1.root!==c2.root||c1.q!==c2.q)){const h1=hist(b,b+q/2),h2=hist(b+q/2,b+q);if(cov(c1,h1)+cov(c2,h2)-cov(c,h1)-cov(c,h2)>.3){add(b,q/2,c1);add(b+q/2,q/2,c2);continue}}
    add(b,q,c)}
   i=j}}
 /* scale around each chord: the key's, with the chord's own notes put in and what grates against them taken out */
 for(const s of segs){s.key=K[barAt(s.b)];const sc=new Set(SCALE(s.key));for(const t of s.tones)if(!sc.has(t)){sc.add(t);for(const d of [1,11]){const x=mod(t+d,12);if(!s.tones.includes(x))sc.delete(x)}}s.scale=[...sc]}
 const ti=opt.tune??tuneOf(song.parts),tp=P.find(p=>p.i===ti),tune=tp?topLine(tp.notes):[];
 /* how full each bar is, 0-1, over four bars */
 const sm=lev.map((_,i)=>{const a=lev.slice(Math.max(0,i-1),i+3);return a.reduce((x,y)=>x+y,0)/a.length}),so=[...sm].sort((a,b)=>a-b),lo=so[Math.floor(so.length*.1)],hi=so[Math.floor(so.length*.9)];
 const level=sm.map(x=>hi>lo*1.15?clamp((x-lo)/(hi-lo),0,1):.6);
 const raw=lev.map(x=>hi>lo*1.15?clamp((x-lo)/(hi-lo),0,1):.6);
 /* swing: where the note between two beats is played */
 const off=[];P.forEach(p=>p.notes.forEach(n=>{const f=mod(n.b,1);if(f>.4&&f<.75)off.push(f)}));off.sort((a,b)=>a-b);const md=off[off.length>>1]||.5,sw=off.length>12&&md>.58?.667:.5;
 const keyMoves=[];K.forEach((k,i)=>{if(i&&(k.k!==K[i-1].k||k.minor!==K[i-1].minor))keyMoves.push(i)});
 /* the key change people hear: to a key at least two steps away on the circle of fifths (a verse in the relative minor is not one) */
 const fif=k=>mod((k.k+(k.minor?3:0))*7,12),lift=keyMoves.filter(i=>{const d=mod(fif(K[i])-fif(K[i-1]),12);return Math.min(d,12-d)>=2}).at(-1);
 return {lift,clock:C,up,bars,barAt,segs,keys:K,keyMoves,tune,tuneIdx:ti,level,raw,sw,parts:P,end:bars.at(-1).b+bars.at(-1).q,chords:bars.map(b=>segs.find(s=>s.b<b.b+b.q-.05&&s.b+s.len>b.b+.05)||null)}}

/* which bars the part plays in. where: all | full | thin | key (after the last key change) | half | bars (from-to, 1-based) */
export function barsOf(S,{where='all',from=1,to=9999}={}){const N=S.bars.length,o=Array(N).fill(false);
 if(where==='bars'){for(let i=Math.max(0,from-1);i<Math.min(N,to);i++)o[i]=true;return o}
 if(where==='half')return o.map((_,i)=>i>=4*Math.round(N/8));
 if(where==='key')return o.map((_,i)=>i>=(S.lift??0));
 if(where==='full'||where==='thin'){const L=S.raw;let V=[0,0];const back=[];/* full or thin, bar by bar, but it takes more than a bar or two to change */
  for(let i=0;i<N;i++){const e=[.5-L[i],L[i]-.5],bk=[0,1].map(k=>V[k]>=V[1-k]-1.1?k:1-k);V=[0,1].map(k=>Math.max(V[k],V[1-k]-1.1)+e[k]);back.push(bk)}
  let k=V[1]>V[0]?1:0;for(let i=N-1;i>=0;i--){o[i]=(k===1)===(where==='full');k=back[i][k]}return o}
 return o.fill(true)}

/* ---------- writing ---------- */
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const inRange=(pcs,lo,hi)=>{const o=[];for(let m=lo;m<=hi;m++)if(pcs.includes(mod(m,12)))o.push(m);return o};
/* n notes of a chord, as close as possible to the ones before */
export function voicing(s,n,lo,hi,prev,mid){const T=inRange(s.tones.length>3&&n<4?s.tones.filter((_,i)=>i!==2):s.tones,lo,hi),third=s.tones[1];let best=null,bc=1e9;
 const rec=(i,a)=>{if(a.length===n){const pcs=new Set(a.map(m=>mod(m,12)));let c=Math.abs(a.reduce((x,y)=>x+y,0)/n-mid)*.35;if(pcs.size<Math.min(n,3))c+=6;if(!pcs.has(third)&&n>1)c+=5;if(!pcs.has(s.root)&&n>2)c+=1.5;
   if(prev)for(let k=0;k<n;k++)c+=Math.abs(a[k]-(prev[k]??prev.at(-1)));if(c<bc){bc=c;best=a.slice()}return}
  for(let j=i;j<T.length;j++){const g=a.length?T[j]-a.at(-1):0;if(a.length&&(g<3||g>12))continue;a.push(T[j]);rec(j+1,a);a.pop()}};
 rec(0,[]);return best||(T.length?T.slice(0,n):[])}
const stepIn=(m,d,sc)=>{let x=m;do x+=d;while(!sc.includes(mod(x,12)));return x};
const tuneAt=(S,b)=>S.tune.find(n=>n.b<=b+.02&&n.b+n.d>b+.02);
/* a whole line moved by octaves to where the instrument sounds good */
function octave(L,p){if(!L.length)return 0;let best=0,bc=1e9;for(let o=-48;o<=48;o+=12){const c=L.reduce((s,n)=>s+Math.max(0,p.lo-n.m-o,n.m+o-p.hi)*3+Math.abs(n.m+o-(p.lo+p.hi)/2)*.06,0)/L.length+Math.abs(o)*.01;if(c<bc){bc=c;best=o}}return best}
const fold=(m,p)=>{while(m<p.lo)m+=12;while(m>p.hi+2)m-=12;return m};

/* o: {style, amount 1-3, seed, where, from, to}, p: profile(). Returns [{b,d,m,v}] in beats */
export function writePart(S,p,o){
 const A=+o.amount||2,R=rng((o.seed||1)*7919+13),pickOne=a=>a[Math.floor(R()*a.length)],ON=barsOf(S,o),on=b=>b>=-.01&&b<S.end&&ON[S.barAt(b)],out=[],mid=(p.lo+p.hi)/2;
 const lv=b=>.52+.22*(S.level[S.barAt(Math.max(0,b))]??.6),put=(b,d,m,v)=>{if(d>.04&&m>=0&&m<=127)out.push({b,d,m,v:clamp(v*(p.vel||1),.2,1)})};
 const seg=b=>S.segs.find(s=>b>=s.b-.01&&b<s.b+s.len-.01)||S.segs.filter(s=>s.b<=b).at(-1)||S.segs[0],eighth=x=>x%1?Math.floor(x)+S.sw:x;
 const segs=S.segs.filter(s=>on(s.b)),adj=(a,b)=>Math.abs(a.b+a.len-b.b)<.05,secs=(b,e)=>S.clock.toSec(e+S.up)-S.clock.toSec(b+S.up);
 if(o.style==='own'||!S.segs.length&&o.style!=='double')return [];

 if(o.style==='held'){const n=p.poly===1?1:Math.min(p.poly,A+1);let prev=null,open=[];
  const close=(h,e)=>{const air=p.air?Math.min(.3,(e-h.b)*.12):.04;put(h.b,e-h.b-air,h.m,lv(h.b)*(n>2?.92:1))};
  segs.forEach((s,i)=>{const V=voicing(s,n,p.lo,p.hi,prev,mid);const keep=prev&&adj(segs[i-1],s)?open.filter(h=>V.includes(h.m)&&s.b+s.len-h.b<=8.1&&secs(h.b,s.b+s.len)<7):[]; /* a note both chords share is held over, but not longer than a breath or a tape */
   open.filter(h=>!keep.includes(h)).forEach(h=>close(h,h.e));open=V.map(m=>keep.find(h=>h.m===m)||{b:s.b,m});open.forEach(h=>h.e=s.b+s.len);prev=V});
  open.forEach(h=>close(h,h.e));
  if(p.dec||secs(0,4)>5){/* notes that die away, or a very slow song: struck again every bar */const L=out.splice(0);for(const h of L){let b=h.b,e=h.b+h.d;while(e-b>.1){const x=S.bars[S.barAt(b)],to=Math.min(e,x.b+x.q);put(b,to-b,h.m,h.v);b=to+1e-3}}}}

 else if(o.style==='line'){/* long chord notes that move against the tune, and steps between them where the tune rests */
  const T=[];for(const s of segs){const half=A>1&&s.len>=3.9&&!S.tune.some(n=>n.b>s.b+s.len/2-.1&&n.b<s.b+s.len/2+.6);T.push({s,b:s.b,len:half?s.len/2:s.len});if(half)T.push({s,b:s.b+s.len/2,len:s.len/2})}
  let m=null,tp=null;T.forEach(x=>{const tn=tuneAt(S,x.b),c=inRange(x.s.tones,p.lo,p.hi);let best=c[0]??Math.round(mid),bc=1e9;
   for(const q of c){let k=Math.abs(q-mid)*.12+R()*.8;if(m!=null){const d=q-m;k+=d===0?(x.b===x.s.b?2:3):Math.abs(d)<=2?0:Math.abs(d)*.55;if(tn&&tp&&d&&Math.sign(d)===Math.sign(tn.m-tp.m))k+=.7}
    if(tn){const i=mod(q-tn.m,12);if(i===1||i===11)k+=6;if(i===0)k+=2;if(i===2||i===10)k+=1}if(mod(q,12)===x.s.tones[1])k-=.6;if(k<bc){bc=k;best=q}}
   x.m=best;m=best;if(tn)tp=tn});
  for(let i=T.length-1;i>0;i--)if(T[i].m===T[i-1].m&&T[i].s===T[i-1].s){T[i-1].len+=T[i].len;T.splice(i,1)}
  T.forEach((x,i)=>{const nx=T[i+1],e=x.b+x.len,go=nx&&Math.abs(nx.b-e)<.05?nx.m-x.m:0,room=x.len;let tail=0;
   const busy=(a,b)=>S.tune.some(n=>n.b>a-.1&&n.b<b-.1);
   if(go&&A>=2&&room>=2){const want=Math.min(A===2?2:3,Math.max(1,Math.abs(go)>4?2:1)),u=A===3?.5:1;const st=[];let y=nx.m;for(let k=0;k<want;k++){y=stepIn(y,-Math.sign(go),x.s.scale);if(y===x.m)break;st.unshift(y)}
     const a=e-st.length*u;if(st.length&&(!busy(a,e)||A===3)&&room-st.length*u>=1){tail=st.length*u;st.forEach((q,k)=>put(eighth(+(a+k*u).toFixed(3)),u*.95,q,lv(a)*.9))}}
   put(x.b,room-tail-(p.air?.12:.03),x.m,lv(x.b)*1.05)})}

 else if(o.style==='answer'){/* the same little figure comes back every time the tune rests or holds a note, on the chord that sounds there */
  const G=[],tn=S.tune,min=[0,2,1.5,1][A];let e=0;for(const n of tn){if(n.b-e>=min)G.push([e,n.b]);e=Math.max(e,n.b+Math.min(n.d,1))}if(S.end-e>=min)G.push([e,S.end]);
  if(A>1||!G.length)for(let i=3;i<S.bars.length;i+=4){const x=S.bars[i],a=S.bars[i-3].b;if(!G.some(g=>g[1]>a+.5&&g[0]<x.b+x.q-.5))G.push([x.b+x.q/2-.25,x.b+x.q+.3])}G.sort((a,b)=>a[0]-b[0]); /* the tune never rests here: the last half of the fourth bar */
  const FIG=[[[0,0],[.5,1],[1,2]],[[0,2],[.5,1],[1,0]],[[0,0],[.5,1],[1,2],[1.5,1]],[[.5,0],[1,1],[1.5,2]],[[0,1],[.5,2],[1,0]],[[0,0],[.5,2],[1,1]]],F1=pickOne(FIG),F2=pickOne(FIG);let c=0,last=mid;
  for(const [a0,b0] of G){let a=Math.ceil((a0+.2)*2)/2;const lim=b0-.3;let cnt=0;
   for(;lim-a>=.7&&cnt<(A===1?1:A===2?2:4);cnt++){if(!on(a)){a=S.bars[Math.min(S.bars.length-1,S.barAt(Math.max(0,a))+1)].b+(a<0?0:0);if(!on(a))break;if(a>=lim)break}
    const f=(c++%4===3?F2:F1).filter(([x])=>a+x<lim-.15);if(!f.length)break;const s=seg(a),t=inRange(s.tones,p.lo,p.hi),i0=t.reduce((b,m,i)=>Math.abs(m-(last*.5+mid*.5))<Math.abs(t[b]-(last*.5+mid*.5))?i:b,0),base=clamp(i0-1,0,Math.max(0,t.length-3));
    f.forEach(([x,k],i)=>{const at=eighth(a+x),s2=seg(at),t2=inRange(s2.tones,p.lo,p.hi),m0=t[Math.min(t.length-1,base+k)],m=s2===s?m0:t2.reduce((b,q)=>Math.abs(q-m0)<Math.abs(b-m0)?q:b,t2[0]);const z=i===f.length-1,to=z?Math.min(lim+.1,at+(A===3?1:2)):eighth(a+f[i+1][0]);put(at,(to-at)*.95,m,lv(at)*(z?1.02:.94));last=m});
    a=Math.ceil((a+f.at(-1)[0]+(A===3?1.5:2.5))*2)/2}}}

 else if(o.style==='arp'){const SH=[[0,1,2,3,2,1],[0,2,1,2,3,2],[0,1,2,3],[3,2,1,0],[0,2,1,3],[0,1,2,1,3,2,1,2]],sh=pickOne(SH);let prev=null,k=0;const u=A===1?1:.5;
  for(const s of segs){const V=voicing(s,4,Math.max(p.lo,Math.round(mid-12)),Math.min(p.hi,Math.round(mid+12)),prev,mid);prev=V;if(!V.length)continue;if(A>1&&Math.abs(s.b-S.bars[S.barAt(s.b)].b)<.05)k=0; /* the figure starts over with the bar */
   for(let x=0;x<s.len-.05;x+=u){const b=eighth(+(s.b+x).toFixed(3));if(A===1&&x%2&&p.lo>=67)continue;const m=V[Math.min(V.length-1,sh[k++%sh.length])];put(b,p.dec?Math.min(2,s.b+s.len-b):u*.95,m,lv(b)*(x%2===0?1:.84))}}
  if(A===3&&p.poly>1)segs.forEach(s=>{const V=voicing(s,2,p.lo,p.hi,null,p.lo+8);if(V[0]!=null&&s.len>=2)put(s.b,Math.min(2,s.len),V[0],lv(s.b)*.9)})}

 else if(o.style==='double'||o.style==='harmony'){const T=S.tune.filter(n=>on(n.b));let L=T.map(n=>({b:n.b,d:n.d,m:n.m,v:n.v*.88}));
  if(o.style==='harmony'){const up=(p.lo+p.hi)/2>(T.reduce((s,n)=>s+n.m,0)/(T.length||1))+5,sg=up?1:-1;let pv=null;
   L=T.map(n=>{const s=seg(n.b),long=n.d>=.9||Math.abs(n.b-Math.round(n.b))<.08,pc=long&&s.tones.includes(mod(n.m,12))?s.tones:s.scale;let best=null,bc=1e9;
    for(let i=3;i<=9;i++){const q=n.m+sg*i;if(!pc.includes(mod(q,12)))continue;const c=Math.abs(i-(i>=8?8.5:3.5))*.6+(i>=8?1:0)+(i>4&&i<8?i===6?4:1.4:0)+(pv!=null?Math.abs(q-pv)*.12:0);if(c<bc){bc=c;best=q}}
    pv=best??n.m+sg*12;return {b:n.b,d:n.d,m:pv,v:n.v*.82}})}
  const oc=octave(L,p);let c=0;L.forEach(n=>{if(A===1&&n.d<.45&&Math.abs(n.b-Math.round(n.b))>.1&&L.length>8)return;put(n.b,n.d,fold(n.m+oc,p),n.v);c++});
  if(A===3&&p.poly>1)L.forEach(n=>{const m=n.m+oc-12;if(n.d>=.9&&m>=p.lo)put(n.b,n.d,m,n.v*.75)})}

 else if(o.style==='comp'){const n=Math.min(p.poly,A===1?3:4);let prev=null;const P4=A===1?[[0,2],[2,1.8]]:A===2?pickOne([[[0,1.4],[1.5,.45],[2.5,1.3]],[[1,.45],[3,.45],[3.5,.4]],[[0,.9],[1,.9],[2,.9],[3,.9]],[[0,1.4],[1.5,1.4],[3,.9]]]):[0,1,2,3,4,5,6,7].map(i=>[i/2,i%2?.4:.46]);
  let was=null,V=[];S.bars.forEach((x,i)=>{if(!ON[i])return;const H=x.q===4?P4:Array.from({length:Math.ceil(x.q*(A===3?2:1))},(_,k)=>[k/(A===3?2:1),A===3?.42:k?.45:.9]).filter(([b])=>A>1||b===0);
   for(const [a,d] of H){const b=eighth(+(x.b+a).toFixed(3));const s=seg(b);if(!s)continue;if(s!==was){V=voicing(s,n,p.lo,p.hi,prev,mid-2);prev=V;was=s}V.forEach(m=>put(b,Math.min(d,s.b+s.len-b),m,lv(b)*(a%2===0?1:.86)))}})}

 else if(o.style==='bass'){const kick=new Set();S.parts.filter(q=>q.drum).forEach(q=>q.notes.forEach(n=>{if(n.m===35||n.m===36)kick.add(Math.round(n.b*2))}));let prev=null;
  segs.forEach((s,i)=>{const c=inRange([s.root],p.lo,Math.min(p.hi,p.lo+16)),r=c.reduce((b,m)=>prev==null?b:Math.abs(m-prev)<Math.abs(b-prev)?m:b,c[0]);prev=r;const nx=segs[i+1],five=r+7<=p.hi?r+7:r-5>=p.lo?r-5:r;
   if(A===1){put(s.b,s.len*.96,r,lv(s.b)*1.1);return}const u=A===3?.5:1,H=[];for(let x=0;x<s.len-.05;x+=u){const b=s.b+x;if(x===0||A===3||x%2===0||kick.has(Math.round(b*2)))H.push(x)}
   if(A===2&&kick.size)for(let x=.5;x<s.len-.05;x+=1)if(kick.has(Math.round((s.b+x)*2))&&R()<.7)H.push(x);H.sort((a,b)=>a-b);
   H.forEach((x,k)=>{let m=x>=2&&x%4===2&&A===2?five:r;const last=k===H.length-1&&nx&&adj(s,nx)&&nx.root!==s.root&&s.len>=3.9&&x>=s.len-1.01;if(last){const t=inRange([nx.root],p.lo,p.hi).reduce((b,q)=>Math.abs(q-r)<Math.abs(b-r)?q:b,99),st=stepIn(t,t>r?-1:1,s.scale);if(st>=p.lo&&st<=p.hi)m=st}
    const b=eighth(s.b+x),e=k<H.length-1?eighth(s.b+H[k+1]):s.b+s.len;put(b,(e-b)*(A===3?.88:.93),m,lv(b)*(x%2===0?1.12:1))})})}

 else if(o.style==='hits'){const ev=A===1?8:A===2?4:2;let run=0;S.bars.forEach((x,i)=>{if(!ON[i]){run=0;return}const s=seg(x.b),c=inRange([s.root],p.lo,p.hi),r=c[c.length>>1]??fold(s.root+48,p),V=p.poly>1?voicing(s,Math.min(p.poly,3),p.lo,p.hi,null,mid):[r];
   if(run%ev===0)V.forEach(m=>put(x.b,Math.min(4,x.q),m,.86));
   if(run%ev===ev-1&&i+1<S.bars.length&&ON[i+1]&&A>1&&p.dec){const f=fold(s.root+7+48,p);for(const [k,v] of [[x.q-1,.6],[x.q-.5,.72]])put(x.b+k,.5,mod(f,12)&&f>=p.lo&&f<=p.hi?f:r,v)}
   run++})}
 /* nothing sounds outside the chosen bars, no note runs into the same note */
 out.sort((a,b)=>a.b-b.b||a.m-b.m);const lastOf={};const res=[];for(const n of out){const z=lastOf[n.m];if(z&&n.b-z.b<.06)continue;if(z&&z.b+z.d>n.b)z.d=Math.max(.05,n.b-z.b-.01);lastOf[n.m]=n;res.push(n)}
 if(p.poly===1&&o.style!=='arp')res.forEach((n,i)=>{const x=res[i+1];if(x&&n.b+n.d>x.b)n.d=Math.max(.05,x.b-n.b-.01)});
 return res}

/* beats -> the song's own notes. vk: which of the players plays the note, when several notes sound at once on an instrument that plays one at a time */
export function toNotes(S,L){const N=L.map(n=>{const t=Math.max(0,S.clock.toSec(n.b+S.up)),e=S.clock.toSec(n.b+n.d+S.up);return {t:+t.toFixed(4),d:Math.max(.05,+(e-t).toFixed(4)),m:n.m,v:+n.v.toFixed(3)}}).sort((a,b)=>a.t-b.t||a.m-b.m),end=[];
 N.forEach(n=>{let k=end.findIndex(e=>e<=n.t+.03);if(k<0)k=end.length;end[k]=n.t+n.d;if(k)n.vk=k});return N}
export const fromNotes=(S,N)=>N.map(n=>{const b=S.clock.toBeat(n.t)-S.up;return {b,d:S.clock.toBeat(n.t+n.d)-S.up-b,m:n.m,v:n.v}});
export {chordLabel,harmChords};
