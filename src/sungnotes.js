/* One singer's recording read as notes, for "Export MIDI" on the Voice tab. No imports, so tools/sungnotes-check.mjs runs it in Node; the app runs it in a worker.
   1) the pitch of every 10 ms (normalised autocorrelation, several candidates, the best way through so an octave slip or a consonant does not win)
   2) the notes: vibrato and the slide into a note stay inside one note, a new note has to be worth it; the same tone sung twice is split where the voice lets go. */
export const SR=11025;const HOP=110,W=512,LO=65,HI=1150,FT=HOP/SR;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function frames(x,onp){const l0=Math.floor(SR/HI),l1=Math.ceil(SR/LO),F=Math.max(0,Math.floor((x.length-W-l1-2)/HOP)),q=new Float32Array(l1+2),db=new Float32Array(F),C=[];
 for(let f=0;f<F;f++){if(onp&&f%500===0)onp(f/F);const s=f*HOP;let e=0;for(let i=0;i<W;i++)e+=x[s+i]*x[s+i];db[f]=10*Math.log10(e/W+1e-10);const c=[];C.push(c);if(db[f]<-62)continue;
  let m=0;for(let i=0;i<W;i++)m+=x[s+i]*x[s+i]*2;
  for(let L=1;L<=l1+1;L++){m+=x[s+W+L-1]**2-x[s+L-1]**2;let r=0;for(let i=0;i<W;i++)r+=x[s+i]*x[s+i+L];q[L]=m>0?2*r/m:0}
  let L=1;while(L<l1&&q[L]>0)L++;for(L=Math.max(L,l0);L<=l1;L++)if(q[L]>.5&&q[L]>q[L-1]&&q[L]>=q[L+1]){const a=q[L-1],b=q[L],z=q[L+1],d=a-2*b+z,p=L+(d<0?.5*(a-z)/d:0);c.push([69+12*Math.log2(SR/p/440),b-L*.0006])} /* the shorter of two equal periods: not an octave low */
  c.sort((a,b)=>b[1]-a[1]);c.length=Math.min(c.length,5)}
 return {F,db,C}}
/* pitch per frame in half steps (NaN = no tone) */
function follow({F,db,C},mid=null){const all=[...db].sort((a,b)=>a-b),loud=all[Math.floor(F*.95)]??-99,floor=Math.max(-60,loud-36);let was=[[NaN,0,-1]];const T=[];
 for(let f=0;f<F;f++){const now=[[NaN,.62,0]];if(db[f]>floor)for(const c of C[f])now.push([c[0],c[1]-(mid==null?0:Math.max((mid-c[0]-8)*.05,(c[0]-mid-14)*.03,0)),0]);
  for(const n of now){let b=-1e9,k=0;was.forEach((w,i)=>{const jump=isNaN(w[0])||isNaN(n[0])?(isNaN(w[0])&&isNaN(n[0])?0:.25):Math.min(1.2,Math.max(0,Math.abs(w[0]-n[0])-.4)*.22),v=(w[3]||0)-jump;if(v>b){b=v;k=i}});n[3]=b+n[1];n[2]=k}
  T.push(now);was=now}
 const o=new Float32Array(F).fill(NaN);if(!F)return {p:o,loud};let i=0;T[F-1].forEach((n,k)=>{if(n[3]>T[F-1][i][3])i=k});for(let f=F-1;f>=0;f--){o[f]=T[f][i][0];i=T[f][i][2]}return {p:o,loud}}
/* x: mono at SR. Gives {notes:[{t,d,m,v}], tune (cents the singer lies from 440)} */
export function sungNotes(x,onp){const G=frames(x,onp),{F,db}=G,all=follow(G).p.filter(a=>!isNaN(a)).sort();
 /* second time knowing where this singer sings: two voices together (doubled or in harmony) otherwise look like one voice an octave or two below them both */
 const {p,loud}=follow(G,all.length?all[all.length>>1]:null),v=[...p].filter(a=>!isNaN(a));if(v.length<8)return {notes:[],tune:0};
 let c=0,s=0;for(const a of v){c+=Math.cos(2*Math.PI*a);s+=Math.sin(2*Math.PI*a)}const tune=Math.hypot(c,s)/v.length>.08?Math.atan2(s,c)/2/Math.PI:0;
 const so=v.sort((a,b)=>a-b),lo=Math.floor(so[Math.floor(so.length*.005)])-1,n=Math.ceil(so[Math.floor(so.length*.995)])+1-lo+1,CH=7;
 const cost=new Float64Array(n+1),from=Array.from({length:F},()=>new Uint8Array(n+1));
 for(let f=0;f<F;f++){let b=0;for(let i=1;i<=n;i++)if(cost[i]>cost[b])b=i;const w=cost[b]-CH;for(let i=0;i<=n;i++){if(cost[i]>=w)from[f][i]=i;else{cost[i]=w;from[f][i]=b}
   if(i===n)cost[i]-=isNaN(p[f])?0:1.1;else if(isNaN(p[f]))cost[i]-=.55;else{const d=p[f]-tune-lo-i;cost[i]-=Math.min(3.2,1.9*d*d)}}}
 let i=0;for(let k=1;k<=n;k++)if(cost[k]>cost[i])i=k;const way=new Int16Array(F);for(let f=F-1;f>=0;f--){way[f]=i;i=from[f][i]}
 const o=[];for(let f=0;f<F;){let e=f;while(e<F&&way[e]===way[f])e++;if(way[f]<n){let a=f;
   /* the same tone again: the voice let go in between (a consonant, a breath) or sank clearly and came back */
   const cut=(from,to)=>{while(from<to&&isNaN(p[from]))from++;while(to>from&&isNaN(p[to-1]))to--;if((to-from)*FT<.07)return;let pk=-99;for(let j=from;j<to;j++)pk=Math.max(pk,db[j]);o.push({t:from*FT+W/2/SR,d:(to-from)*FT,m:lo+way[f],l:pk-loud})};
   for(let j=f+6;j<e-6;j++){let gap=0;while(j+gap<e&&isNaN(p[j+gap]))gap++;if(gap>=4){cut(a,j);a=j+gap;j=a+5;continue}
    if(db[j]<=db[j-1]&&db[j]<=db[j+1]&&(j-a)*FT>.09){let l=-99,r=-99;for(let k=1;k<=14;k++){if(j-k>=a)l=Math.max(l,db[j-k]);if(j+k<e)r=Math.max(r,db[j+k])}if(Math.min(l,r)-db[j]>9){cut(a,j);a=j;j+=8}}}
   cut(a,e)}f=e}
 return {notes:o.map(q=>({t:q.t,d:q.d,m:q.m,v:clamp(.85+q.l/45,.25,1)})),tune:Math.round(tune*100)}}
