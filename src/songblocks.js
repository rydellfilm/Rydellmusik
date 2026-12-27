// A loaded song on the Timeline (Dary, Dec 27: "jag vill kunna välja in valfri låt i timeline"): the blocks of a track decide which of the part's
// notes are heard, and where. A block is {s,l,o}: it starts at bar s, is l bars long and plays the music written o bars earlier (o = how far it was moved).
// The part's own notes are never changed: these functions only make the list that is played. Bars are counted from the first line of the Timeline.
const EARLY=.03; /* seconds: a player who is a hair ahead of the bar line still belongs to that bar. What sounds before the first line belongs to the first bar */

/* bar <-> second, from the times of the bar lines. Before the first and after the last line it goes on at the same speed */
export function barClock(B){const n=B.length-1,first=B[1]-B[0],last=B[n]-B[n-1];
 const T=b=>b<0?B[0]+b*first:b>=n?B[n]+(b-n)*last:B[Math.floor(b)]+(b%1)*(B[Math.floor(b)+1]-B[Math.floor(b)]);
 const at=t=>{if(t<B[0])return (t-B[0])/first;if(t>=B[n])return n+(t-B[n])/last;let a=0,z=n;while(z-a>1){const m=(a+z)>>1;if(B[m]<=t)a=m;else z=m}return a+(t-B[a])/(B[a+1]-B[a])};
 return {T,at}}

/* the blocks that are heard in a song of n bars (n = 0: as long as they like) */
const inside=(L,n)=>L.filter(r=>r.l>0&&(!n||r.s<n)).map(r=>n&&r.s+r.l>n?{...r,l:n-r.s}:r).sort((a,b)=>a.s-b.s);
/* the next block goes on with the same music: a note may ring over the cut between them */
const joined=(a,b)=>!!b&&Math.abs(a.s+a.l-b.s)<1e-6&&Math.abs((a.o||0)-(b.o||0))<1e-6;

/* how loud a block is at bar x: its volume and its fades */
export function blockGain(r,x){let g=10**((+r.v||0)/20);const p=x-r.s;if(r.fi>0)g*=Math.max(0,Math.min(1,p/r.fi));if(r.fo>0)g*=Math.max(0,Math.min(1,(r.l-p)/r.fo));return g}
export const blockAt=(L,x)=>L.find(r=>x>=r.s-1e-9&&x<r.s+r.l-1e-9)||null;

/* the notes that are heard. vel: the block's volume goes into the notes' strength (for a part that shares its mixer channel with another) */
export function cutNotes(N,L,C,n=0,vel=false){const out=[],B=inside(L,n);
 for(let i=0;i<B.length;i++){const r=B[i],o=+r.o||0,from=r.s-o<=1e-9?-Infinity:C.T(r.s-o)-EARLY,to=C.T(r.s+r.l-o)-EARLY;let j=i;while(joined(B[j],B[j+1]))j++;const end=C.T(B[j].s+B[j].l);
  for(const q of N){if(q.t<from||q.t>=to)continue;const t=o?C.T(C.at(q.t)+o):q.t,d=t+q.d>end+.05?Math.max(.05,end-t):q.d;
   if(!o&&d===q.d&&!(vel&&(r.v||r.fi||r.fo))){out.push(q);continue}
   out.push({...q,t,d,...(vel?{v:Math.max(.02,Math.min(1,q.v*Math.sqrt(blockGain(r,C.at(t)))))}:{})})}}
 return out.sort((a,b)=>a.t-b.t)}

/* a pedal, bend or volume curve [[t,v],...] that follows the blocks. rest: its value when nothing has been said yet */
export function cutCurve(A,L,C,n=0,rest=0){const B=inside(L,n);if(!B.some(r=>r.o))return A;const out=[];
 for(const r of B){const o=+r.o||0,from=C.T(r.s-o),to=C.T(r.s+r.l-o);let v=rest;for(const [t,x] of A){if(t>from)break;v=x}out.push([C.T(r.s),v]);
  for(const [t,x] of A)if(t>from&&t<to)out.push([C.T(C.at(t)+o),x])}
 return out}

/* a sound file's track (vocals, a track from the recording): its level over the song as straight lines, [[second,gain],...] */
export function gateLine(L,C,n=0){const B=inside(L,n),P=[[-1e3,0]],E=.006;
 for(let i=0;i<B.length;i++){const r=B[i],a=r.s<=1e-9&&!r.fi?-999:C.T(r.s),z=C.T(r.s+r.l),g=10**((+r.v||0)/20),fi=Math.min(+r.fi||0,r.l),fo=Math.min(+r.fo||0,r.l-fi),on=Math.abs((B[i-1]?.s+B[i-1]?.l||-1)-r.s)<1e-6;
  P.push([a-E,on||fi?P.at(-1)[1]:0],[a,fi?0:g]);if(fi)P.push([C.T(r.s+fi),g]);if(fo)P.push([C.T(r.s+r.l-fo),g]);P.push([z-E,fo?0:g]);if(!(B[i+1]&&Math.abs(B[i+1].s-r.s-r.l)<1e-6))P.push([z,0])}
 return P.filter((p,i)=>!i||p[0]>=P[i-1][0])}
export function lineAt(P,t){let i=P.findIndex(p=>p[0]>t);if(i<0)return P.at(-1)[1];if(!i)return P[0][1];const [a,x]=P[i-1],[b,y]=P[i];return b>a?x+(y-x)*(t-a)/(b-a):y}

/* put block nb on a track: what lay under it is cut away, like recording over tape */
export function carve(L,nb){const e=nb.s+nb.l,out=[];
 for(const q of L){const z=q.s+q.l;if(z<=nb.s+1e-9||q.s>=e-1e-9){out.push(q);continue}
  if(q.s<nb.s-1e-9){const A={...q,l:nb.s-q.s};delete A.fo;out.push(A)}
  if(z>e+1e-9){const B={...q,s:e,l:z-e};delete B.fi;out.push(B)}}
 out.push(nb);return out.sort((a,b)=>a.s-b.s)}

/* a piece of block r from bar a to bar z. A fade that is cut in two reaches its level at the cut, so there is no jump in the sound */
const piece=(r,a,z)=>{const q={...r,s:a,l:z-a};if(a>r.s+1e-9)delete q.fi;if(z<r.s+r.l-1e-9)delete q.fo;for(const k of ['fi','fo'])if(q[k]>q.l)q[k]=q.l;return q};

/* fade a track in or out from bar c, over d bars (Dary, Dec 27: "in och uttoning av ett spår utifrån var markören står"). Out: it sinks from the cursor and is then silent
   to the end of that stretch. In: silent up to the cursor, then it rises; where the track was already silent it comes in and plays to the next block. n: the song's bars.
   null: nothing plays at the cursor, so there is nothing to fade out */
export function fadeFrom(L,out,c,d,n){L=L.map(r=>({...r})).sort((a,b)=>a.s-b.s);let i=L.findIndex(r=>c>=r.s-1e-9&&c<r.s+r.l-1e-9);
 if(out){if(i<0)return null;let j=i;const r=L[i],end=()=>L[j].s+L[j].l;
  while(joined(L[j],L[j+1])&&!L[j+1].fi&&!L[j].fo&&end()<c+d-1e-9)j++; /* the fade goes on over a cut in the same music */
  const e=Math.min(c+d,end(),n);while(L[j+1]&&Math.abs(L[j].s+L[j].l-L[j+1].s)<1e-6&&!L[j+1].fi&&!L[j].fo)j++;
  const q={...r,l:e-r.s,fo:e-c};if(q.fi>c-r.s){if(c-r.s>1e-9)q.fi=c-r.s;else delete q.fi}L.splice(i,j-i+1,q);return L}
 if(i<0){const nx=L.find(r=>r.s>c),z=nx?nx.s:n;if(z<=c)return null;L.push({s:c,l:z-c,fi:Math.min(d,z-c)});return L.sort((a,b)=>a.s-b.s)}
 let j=i;while(j>0&&Math.abs(L[j-1].s+L[j-1].l-L[j].s)<1e-6&&!L[j].fi&&!L[j-1].fo)j--;
 const r=L[i],e=r.s+r.l,q={...r,s:c,l:e-c,fi:Math.min(d,e-c)};if(q.fo>q.l-q.fi){if(q.l-q.fi>1e-9)q.fo=q.l-q.fi;else delete q.fo}L.splice(j,i-j+1,q);return L}

/* a marked stretch, bar a to bar b: db louder or softer than it was (null: silent). Everything around it stays */
export function markLevel(L,a,b,db){const out=[];
 for(const r of L){const z=r.s+r.l;if(z<=a+1e-9||r.s>=b-1e-9||db===0){out.push({...r});continue}
  if(r.s<a-1e-9)out.push(piece(r,r.s,a));
  if(db!==null){const q=piece(r,Math.max(a,r.s),Math.min(b,z)),v=Math.max(-24,Math.min(6,(+r.v||0)+db));if(v)q.v=v;else delete q.v;out.push(q)}
  if(z>b+1e-9)out.push(piece(r,b,z))}
 return out.sort((x,y)=>x.s-y.s)}
