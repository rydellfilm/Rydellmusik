// The level line of a track on the Timeline (Dary, Dec 27: "lägg en ljudnivå i ljudkurvan som går att höja och sänka genom att dra eller att använda pil upp pil ned,
// sätta in och utpunkter för ljudnivån på den linjen"). One line per track says how loud it is at every moment: volume, marked stretches and fades are all drawn on it.
// A line is a list of points [bar, gain], in order; between two points it goes straight, before the first and after the last it stays as it is. Gain 1 = as it was, 2 = +6 dB, 0 = silent.
// Two points on the same bar are a step: that is how a level changes only between an in point and an out point. No points: 1 all the way.
// Nothing here changes a line that it is given: every function returns a new one.
export const TOP=2;
const E=1e-6,clamp=g=>Math.max(0,Math.min(TOP,g)),same=(a,b)=>Math.abs(a-b)<E;
export const toDb=g=>g<.01?-Infinity:20*Math.log10(g),fromDb=d=>d<=-40?0:Math.min(TOP,10**(d/20));
/* +6 dB is 1.995: say 6, and let it be the top */
export const dbText=g=>{const d=toDb(g);if(d===-Infinity)return 'silent';const r=Math.round(d*2)/2;return (r>0?'+':'')+(r===0?0:r)+' dB'};

/* the level at bar x; left: just before it (where there is a step) */
export function levelAt(P,x,left=false){if(!P?.length)return 1;let i=-1;for(let k=0;k<P.length&&(left?P[k][0]<x-E:P[k][0]<=x+E);k++)i=k;
 if(i<0)return P[0][1];if(i===P.length-1)return P[i][1];const [a,g]=P[i],[b,h]=P[i+1];return b-a<E?h:g+(h-g)*Math.max(0,Math.min(1,(x-a)/(b-a)))}
/* the point before bar x: the line from there to the next one is what you take hold of. -1: before the first point */
export function segAt(P,x){let i=-1;(P||[]).forEach((p,k)=>{if(p[0]<=x+E)i=k});return i}
const flat=(P,a,b)=>{const g=levelAt(P,a);return same(levelAt(P,b,true),g)&&!(P||[]).some(p=>p[0]>a+E&&p[0]<b-E&&!same(p[1],g))?g:null};
export const flatLevel=flat;

/* the line between bar a and bar b, counted from a; and such a piece put in at a, with everything outside it as it was. n: the song's bars */
export const cutPiece=(P,a,b)=>[[0,levelAt(P,a)],...(P||[]).filter(p=>p[0]>a+E&&p[0]<b-E).map(([x,g])=>[x-a,g]),[b-a,levelAt(P,b,true)]];
export function putPiece(P,a,b,Q,n){const first=a<=E,last=b>=n-E;if(first&&last&&Q.every(q=>same(q[1],Q[0][1])))return [[0,clamp(Q[0][1])]];
 return [...(first?[]:[...(P||[]).filter(p=>p[0]<a-E),[a,levelAt(P,a,true)]]),...Q.map(([x,g])=>[a+x,clamp(g)]),...(last?[]:[[b,levelAt(P,b)],...(P||[]).filter(p=>p[0]>b+E)])]}
/* one level from a to b (0: silent), or that stretch f times as loud as it was */
export const setLevel=(P,a,b,g,n)=>putPiece(P,a,b,[[0,g],[b-a,g]],n);
export const scaleLevel=(P,a,b,f,n)=>putPiece(P,a,b,cutPiece(P,a,b).map(([x,g])=>[x,g*f]),n);

/* a point put on the line, without changing it: a step of no height, so the two sides can be moved apart */
export function addPoint(P,x){if((P||[]).some(p=>Math.abs(p[0]-x)<1e-4))return P;const g=levelAt(P,x);return [...(P||[]).filter(p=>p[0]<x),[x,g],[x,g],...(P||[]).filter(p=>p[0]>x)]}
export const dropPoint=(P,x)=>{const Q=P.filter(p=>Math.abs(p[0]-x)>1e-4);return Q.length?Q:[[0,levelAt(P,x)]]};
/* the point at bar x moved to bar z (between its neighbours) and, when g is given, to that level */
export function movePoint(P,x,z,g){const at=p=>Math.abs(p[0]-x)<1e-4,i=P.findIndex(at),k=P.findLastIndex(at);if(i<0)return P;z=Math.max(i?P[i-1][0]+.01:0,Math.min(k<P.length-1?P[k+1][0]-.01:Infinity,z));return P.map(p=>at(p)?[z,g==null?p[1]:clamp(g)]:p)}
/* the stretch after point i (see segAt) moved by the same amount at both its ends; a line without points moves as a whole */
export function moveSeg(P,i,dg){if(!P?.length)return [[0,clamp(1+dg)]];return P.map((p,k)=>k===i||k===i+1?[p[0],clamp(p[1]+dg)]:p)}

/* fade in or out from bar c over d bars. Out: silent after it, up to where the track fades in again. In: silent before it, back to where it faded out. null: silent there already */
export function fadeLine(P,out,c,d,n){P=P||[];const e=Math.min(c+d,n);if(e-c<E)return null;
 if(out){const g=levelAt(P,c,c>E);if(g<E)return null;const j=P.findIndex(p=>p[0]>=c-E&&p[1]<E);return [...P.filter(p=>p[0]<c-E),[c,g],[e,0],...(j<0?[]:P.slice(j).filter(p=>p[0]>e+E))]}
 if(levelAt(P,c)>E){const j=P.findLastIndex(p=>p[0]<=c+E&&p[1]<E);return [...(j<0?[]:P.slice(0,j+1).filter(p=>p[0]<c-E)),[c,0],[e,levelAt(P,e)||1],...P.filter(p=>p[0]>e+E)]}
 const was=P.filter(p=>p[0]<c-E),up=[...was].reverse().find(p=>p[1]>E)?.[1]??1,j=P.findIndex(p=>p[0]>c+E&&p[1]>E);return [...was,[c,0],[e,up],...(j<0?[]:P.slice(j).filter(p=>p[0]>e+E))]}

/* volume and fades that were set on the blocks themselves (songs saved before the line came), as points on the line: it sounds the same */
export const onBlocks=L=>(L||[]).some(r=>r.v||r.fi||r.fo);
export function fromBlocks(P,L,n){for(const r of L||[]){if(!(r.v||r.fi||r.fo))continue;const g=10**((+r.v||0)/20),fi=Math.min(+r.fi||0,r.l),fo=Math.min(+r.fo||0,r.l-fi),e=Math.min(r.l,n-r.s);if(e<=0)continue;
  const Q=[[0,fi?0:g]];if(fi)Q.push([fi,g]);if(fo){if(r.l-fo>fi+E)Q.push([r.l-fo,g]);Q.push([r.l,0])}else if(fi<r.l-E)Q.push([r.l,g]);P=putPiece(P,r.s,r.s+r.l,Q.map(([x,q])=>[x,q*levelAt(P,r.s+x)]),n)}
 return P}

/* two lines of [second, gain] played one on top of the other: the level line on top of a sound file's blocks. T: bar -> second */
export function timed(P,T){return (P||[]).map(([x,g],i)=>[T(x)-(P[i+1]&&P[i+1][0]-x<1e-4?.006:0),g])}
export function times(A,B,at){const t=[...new Set([...A,...B].map(p=>p[0]))].sort((a,b)=>a-b),out=[];t.forEach((x,i)=>{if(i&&x-t[i-1]>.02)for(const q of [.33,.67]){const y=t[i-1]+(x-t[i-1])*q;out.push([y,at(A,y)*at(B,y)])}out.push([x,at(A,x)*at(B,x)])});return out}
