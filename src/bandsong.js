// The band records a song (Dary, Dec 26: "bygg så att sången är kvar men automatisera att appens band spelar in låtens ackord").
// songread.js has read the beat, the key and the chords. Here the app's own band plays them, once, into parts that belong to the song: they can be
// edited in the mixer and the notes window, saved, and played with the original singing on top. What Dary liked and turned down for the first song
// done this way by hand (Dec 26, "72") decides the rules:
//   - never the recording's own strokes note by note: the band plays the chords in its own way, with clear drums and bass
//   - the drums keep one steady beat, no fills on a fixed count: a song's parts are seldom eight bars
//   - where only the singer sinks in tempo, the drums rest and the others hold long notes and follow the singer
//   - the guitars join in the big parts, the rest is a little softer, and nothing rings over into the next part
// Pure functions (no browser parts), so tools/songread-check.mjs can test them in node. The notes themselves come from main.js (bandTake).
import {sinkAt,sinks,bigParts} from './songread.js';

/* the sound that was approved: Rock drums and bass, Hammond, and two guitars in the choruses. `mix` goes over the genre's own settings */
export const RECIPE={genre:'Rock',on:['bass','ep','gtr','gtrb'],
 pat:{kick:'X.......X.X.....',snare:'....X.......X...',ch:'X.x.X.x.X.x.X.x.'},
 mix:{kit:'Rock studio kit (DRS)',dvol:43,human:4,vol:[66,64,80,100,80,80,80,80,80,80,80,80,80,80],snd:{bass:'Finger bass (round, soft touch)',ep:'Hammond M100 (gospel)',gtr:'Studio crunch guitar (amp capture)',gtrb:'Studio clean guitar (amp capture)'},bvol:{bass:72,ep:100,gtr:62,gtrb:54}},
 early:{bass:.023,ep:.023,gtr:.011,gtrb:.011}};
const VOL={drums:84,bass:63,ep:63,gtr:50,gtrb:50},NAME={bass:'Bass',ep:'Keys',gtr:'Guitar',gtrb:'Second guitar'},PROG={bass:33,ep:16,gtr:29,gtrb:27};
const same=(a,b)=>!!a&&!!b&&a.root===b.root&&a.q===b.q;

/* the plan of a song: which bars hold (the singer sinks), which are big, and where the parts change. R from readSong, ons = where the singer's syllables start (song time) */
export function planOf(R,S,ons){const N=R.chords.length,P=60/R.bpm,hold=R.loud<.5&&ons?.length>20?sinks(ons,R.d0,P,N,R.chords):[],H=[];
 for(const h of hold){let a=h.b,z=h.b+h.n;if(a>0&&same(R.chords[a],R.chords[a-1]))a++;for(let k=0;k<2&&z<N&&same(R.chords[z],R.chords[z-1]);k++)z++; /* a part starts and ends where the chord changes */if(H.length&&a<H.at(-1).z)continue;H.push({a,z,s:h.s})}
 let big=bigParts(S,R.barT,P);
 if(big){const o=[...big];for(const h of H){for(let b=h.a;b<h.z;b++)o[b]=false;const k=[...Array(7)].map((_,i)=>h.z-3+i).find(b=>b>0&&!big[b-1]&&big[b]);if(k!=null)for(let b=h.z;b<k;b++)o[b]=true} /* the big part starts where the slow one ends */big=o}
 const cut=new Set([0,N]);H.forEach(h=>{cut.add(h.a);cut.add(h.z)});if(big)for(let b=1;b<N;b++)if(big[b]!==big[b-1])cut.add(b);for(let b=1;b<N;b++)if(R.keys[b]!==R.keys[b-1])cut.add(b);
 return {hold:H,big,cuts:[...cut].sort((a,b)=>a-b),lag:hold.lag}}

/* the gap where a guitar's short answer fits: the quietest beat of the singing in every fourth bar of a part (the next phrase often starts before the bar line) */
export function answerAt(ons,R,plan){if(!ons?.length)return null;const P=60/R.bpm,sc=[0,0,0,0];let n=0;
 for(let i=0;i+1<plan.cuts.length;i++)for(let b=plan.cuts[i]+3;b<plan.cuts[i+1];b+=4){if(plan.big&&!plan.big[b])continue;n++;for(const [t,v] of ons){const y=(t-R.barT[b])/P;for(let k=0;k<4;k++)if(y>k-.1&&y<k+1.9)sc[k]+=v}}
 if(n<2)return null;const m=Math.min(...sc.slice(0,3)),x=Math.max(...sc);return m<.7*x?sc.indexOf(m)*4:null}

/* the recording's own balance between singer, drums, bass and the rest (L: dB of each split track while it sounds) as volumes for the app's parts.
   K: how loud each part is at volume 100 with a pattern like the ones read here, measured in the app. Together they land on the app's normal level */
const K={drums:-21.7,bass:-16.9,ep:-28.5,gtr:-23.5,gtrb:-23.5,harpb:-33},SUM=-15.5;
/* the volume at which a part of the band sounds db strong */
export const volAt=(id,db)=>Math.round(Math.max(30,Math.min(190,100*10**((db-K[id])/32))));
export function balanceOf(L,on){const T=10*Math.log10(Object.values(L).filter(v=>v>-60).reduce((a,v)=>a+10**(v/10),0)+1e-12),at=k=>SUM+Math.max(-14,(L[k]??-99)-T),vol=volAt,o={};
 o.keep=+(10**((SUM-T)/20)).toFixed(4); /* the gain that puts the recording's own tracks at the same level as the rest */
 for(const k of ['drums','bass'])if(L[k]>-60)o[k]=vol(k,at(k));if(L.other>-60){const id=on.filter(x=>x!=='bass'),d=at('other')-10*Math.log10(id.length||1);for(const x of id)o[x]=vol(x,d);o.harpb=vol('harpb',at('other')-3.5)}
 if(L.vocals>-60)o.vox=Math.round(Math.max(30,Math.min(200,100*10**((at('vocals')+17.1)/32))));return o}

/* the song's own way of playing laid on the band's take (F from songfeel.js feelOf, note(b,s,d) = the bass note heard there {m,sure}):
   drums, bass strokes and chord strokes where the recording has them, rests where it rests. Before, a genre's pattern strummed against the song */
export function applyFeel(take,R,F,o){const N=R.chords.length,ON=(k,b)=>F.on[k]?F.on[k][b]:true,loud=Array.from({length:N},(_,b)=>F.on.drums?.some(Boolean)?ON('drums',b)&&F.db.drums[b]>-12:F.db.other?.[b]>-6);
 let ch=null,left=0;const out=take.map((T,b)=>{if(b>=N)return T;const c=R.chords[b]||ch,new1=!same(c,ch)||F.cuts.includes(b),q={ev:{},dr:F.drums?.some(x=>x.length)?F.drums[b]:T.dr};ch=c;if(!c)return {ev:{},dr:q.dr};
  /* bass: the strokes and notes of the recording; a note that is not clearly heard is the root */
  if(o.on.includes('bass')){const h=F.bass?.[b];if(!F.bass)q.ev.bass=T.ev.bass;else if(h&&ON('bass',b)){const L=h.length?h:[{s:0,d:16,v:.8}];let prev=null;const root=28+(c.root+8)%12;
    q.ev.bass=L.map(x=>{const n=o.note?.(b,x.s,x.d),pc=n&&n.sure>=.3?n.m%12:c.root;let m=root;if(pc!==c.root)m=[pc+24,pc+36,pc+48].filter(v=>v>=28&&v<=50).sort((a,z)=>Math.abs(a-(prev??root))-Math.abs(z-(prev??root)))[0]??root;prev=m;return {s:x.s,n:[m],d:Math.max(1,x.d*(x.d<=2?.92:.98)),v:.55+.4*x.v}})}else q.ev.bass=[]}
  const strum=o.on.filter(id=>id!=='bass');if(strum.length){let L=F.other?(F.other[b]||[]).map(x=>({...x})):null;if(!L){for(const id of strum)q.ev[id]=T.ev[id];return q}
   if(!ON('other',b)){for(const id of strum)q.ev[id]=[];left=0;return q}
   if(!L.length||L[0].s>0){if(new1||left<=0)L.unshift({s:0,v:.85,d:L[0]?.s??16})} /* a chord that changes is struck, one that rings on is struck again before it dies */
   const nx=b+1<N&&ON('other',b+1)&&same(R.chords[b+1]||c,c)&&!F.cuts.includes(b+1)&&!(F.other[b+1]?.[0]?.s===0);if(L.length){left=nx?16:0;if(nx)L.at(-1).d+=16}else left-=16;
   const E=c.root+(c.root<4?48:36),third=c.q==='min'?3:4,tri=T.ev.ep?.map(e=>e.n).sort((a,z)=>z.length-a.length)[0],bw=L.length>4;
   const pw=[E,E+7,E+12],open=[E,E+7,E+12,E+12+third,E+19],ev=(n,g,k)=>L.map((x,i)=>({s:x.s,n:k&&i?n.slice(1):n,d:x.d,v:Math.min(1,g*x.v),...(k&&x.s%4===2?{up:true}:{})}));
   for(const id of strum)q.ev[id]=id==='ep'?(tri?ev(tri,.5).filter((_,i)=>!bw||i===0).map((e,i,a)=>({...e,d:a.length===1?Math.max(e.d,16-e.s):e.d})):T.ev.ep):id==='gtr'?(loud[b]||o.guitars==='all'?ev(pw,.95):[]):ev(open,loud[b]?.7:.62,true)}
  return q});out.end=take.end;
 /* each player's own rise and fall, part by part, in dB */
 out.dyn={};for(const [k,ids] of [['bass',['bass']],['other',['ep','gtr','gtrb']]])if(F.db[k])for(const id of ids)out.dyn[id]=Array.from({length:N},(_,b)=>{const c=F.cuts.findLastIndex(x=>x<=b),v=F.db[k].slice(F.cuts[c],F.cuts[c+1]).filter((_,i)=>ON(k,F.cuts[c]+i)).sort((a,z)=>a-z);return v.length?Math.max(-8,Math.min(1,.8*v[v.length>>1])):0});
 out.loud=loud;out.cuts=F.cuts;return out}

/* bars played by the band (take[b] = {ev:{part:[{s,n,d,v}]},dr:[[s,note,v]]}) -> parts with notes in seconds */
export function songOf(R,plan,take,o){const N=R.chords.length,P=60/R.bpm,B=R.beatT,H=plan.hold,cuts=(take.cuts||plan.cuts).map(b=>b*4),late=o.late||0;
 const beat=y=>{for(const h of H)if(y>=h.a*4&&y<h.z*4)y+=sinkAt(y-h.a*4,h.s,(h.z-h.a)*4);if(!B)return R.d0+late+P*y;const k=Math.max(0,Math.min(B.length-2,Math.floor(y)));return late+B[k]+(y-k)*(B[k+1]-B[k])};
 const holds=b=>H.find(h=>b>=h.a&&b<h.z),out={drums:[]};for(const id of o.on)out[id]=[];
 const add=(k,y,d,ms,v,up)=>{const e=Math.min(y+d,k==='drums'?1e9:cuts.find(c=>c>y+1e-6)??N*4),t=beat(y),t1=beat(e);if(t<0)return;for(const m of ms)out[k].push({t:+t.toFixed(4),d:+Math.max(.04,t1-t).toFixed(4),m,v:+Math.min(1,v).toFixed(3),...(up?{up:true}:{})})};
 const only=id=>!take.dyn&&plan.big&&(id==='gtr'||id==='gtrb')&&o.guitars!=='all'&&o.on.some(x=>x==='ep');
 let last=-1;for(let b=0;b<N;b++){if(!R.chords[b]&&!R.chords.slice(b).some(Boolean))break;last=b;const T=take[b],h=holds(b);if(!T)continue;
  if(!h)for(const [s,m,v] of T.dr)add('drums',b*4+s/4,.25,[m],v);
  for(const id of o.on){if(only(id)&&!plan.big[b]||h&&/^gtr/.test(id))continue;for(const e of T.ev[id]||[])add(id,b*4+e.s/4,e.d/4,e.n,e.v,e.up)}}
 /* the last chord rings out on the beat after the last bar, if the recording has room for it */
 {const c=R.chords[last],y=(last+1)*4;if(c&&beat(y)<R.dur+1&&take.end){for(const [s,m,v] of take.end.dr)if(s<.5)out.drums.push({t:+beat(y).toFixed(4),d:.25,m,v});for(const id of o.on){if(only(id)&&!plan.big[last])continue;const e=(take.end.ev[id]||[])[0];if(e)for(const m of e.n)out[id].push({t:+beat(y).toFixed(4),d:Math.min(4,8*P),m,v:e.v})}}}
 /* loudness: the big parts come forward by about 2 dB, gliding in over the beat before */
 const curve=(L,w=1)=>{const ex=[],g=v=>+(10**(v/20)).toFixed(3);let v0=L(0);ex.push([0,g(v0)]);for(let b=1;b<N;b++){const v=L(b);if(Math.abs(v-v0)<.3)continue;for(let k=0;k<=8;k++)ex.push([+beat(b*4-w+w*k/8).toFixed(3),g(v0+(v-v0)*k/8)]);v0=v}return ex},ex=plan.big&&!take.dyn?curve(b=>plan.big[b]?0:-2):[];
 const parts=['drums',...o.on].filter(id=>out[id].length).map(id=>{const p={name:id==='drums'?'Drums':NAME[id]||id,slot:id,program:id==='drums'?0:PROG[id]||0,notes:out[id].sort((a,b)=>a.t-b.t||a.m-b.m),vol:o.vols?.[id]??VOL[id]??60,band:true};if(id==='drums')p.drum=true;else if(o.snd?.[id])p.snd=o.snd[id];if(take.dyn?.[id])p.cc={ex:curve(b=>take.dyn[id][b],.25)};else if(ex.length&&!/^gtr/.test(id))p.cc={ex};if(o.early?.[id])p.early=o.early[id];return p});
 /* the song's own lead line, when it could be read (songfeel.js leadLine) */
 if(o.lead?.length>=6)parts.push({name:'Lead guitar',slot:'harpb',program:27,snd:'Soft lead guitar (singing)',notes:o.lead.map(n=>({t:+(n.t+late).toFixed(4),d:+Math.max(.1,n.d).toFixed(4),m:n.m,v:+n.v.toFixed(3)})),vol:o.vols?.harpb??110,line:true});
 const beats=[];for(let y=0;y<=(last+2)*4+4;y++)beats.push(+beat(y).toFixed(4));
 return {name:o.name||'Song',bpm:R.bpm,qpb:4,pickup:+(beats[0]/P).toFixed(4),beats,parts,key0:{key:R.keys[0],minor:!!R.minor},...(o.tune?{tune:o.tune}:{}),bandTake:1}}
