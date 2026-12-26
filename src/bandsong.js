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
 mix:{kit:'Rock studio kit (DRS)',dvol:43,human:4,vol:[66,64,80,100,80,80,80,80,80,80,80,80,80,80],snd:{bass:'Finger bass (driven, dUg pedal)',ep:'Hammond M100 (gospel)',gtr:'Studio crunch guitar (amp capture)',gtrb:'Studio clean guitar (amp capture)'},bvol:{bass:72,ep:100,gtr:62,gtrb:54}},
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

/* bars played by the band (take[b] = {ev:{part:[{s,n,d,v}]},dr:[[s,note,v]]}) -> parts with notes in seconds */
export function songOf(R,plan,take,o){const N=R.chords.length,P=60/R.bpm,B=R.beatT,H=plan.hold,cuts=plan.cuts.map(b=>b*4),late=o.late||0;
 const beat=y=>{for(const h of H)if(y>=h.a*4&&y<h.z*4)y+=sinkAt(y-h.a*4,h.s,(h.z-h.a)*4);if(!B)return R.d0+late+P*y;const k=Math.max(0,Math.min(B.length-2,Math.floor(y)));return late+B[k]+(y-k)*(B[k+1]-B[k])};
 const holds=b=>H.find(h=>b>=h.a&&b<h.z),out={drums:[]};for(const id of o.on)out[id]=[];
 const add=(k,y,d,ms,v,up)=>{const e=Math.min(y+d,k==='drums'?1e9:cuts.find(c=>c>y+1e-6)??N*4),t=beat(y),t1=beat(e);if(t<0)return;for(const m of ms)out[k].push({t:+t.toFixed(4),d:+Math.max(.04,t1-t).toFixed(4),m,v:+Math.min(1,v).toFixed(3),...(up?{up:true}:{})})};
 const only=id=>plan.big&&(id==='gtr'||id==='gtrb')&&o.guitars!=='all'&&o.on.some(x=>x==='ep');
 let last=-1;for(let b=0;b<N;b++){if(!R.chords[b]&&!R.chords.slice(b).some(Boolean))break;last=b;const T=take[b],h=holds(b);if(!T)continue;
  if(!h)for(const [s,m,v] of T.dr)add('drums',b*4+s/4,.25,[m],v);
  for(const id of o.on){if(only(id)&&!plan.big[b]||h&&/^gtr/.test(id))continue;for(const e of T.ev[id]||[])add(id,b*4+e.s/4,e.d/4,e.n,e.v,e.up)}}
 /* the last chord rings out on the beat after the last bar, if the recording has room for it */
 {const c=R.chords[last],y=(last+1)*4;if(c&&beat(y)<R.dur+1&&take.end){for(const [s,m,v] of take.end.dr)if(s<.5)out.drums.push({t:+beat(y).toFixed(4),d:.25,m,v});for(const id of o.on){if(only(id)&&!plan.big[last])continue;const e=(take.end.ev[id]||[])[0];if(e)for(const m of e.n)out[id].push({t:+beat(y).toFixed(4),d:Math.min(4,8*P),m,v:e.v})}}}
 /* loudness: the big parts come forward by about 2 dB, gliding in over the beat before */
 const ex=[];if(plan.big){const g=v=>+(10**(v/20)).toFixed(3),L=b=>plan.big[b]?0:-2;let v0=L(0);ex.push([0,g(v0)]);for(let b=1;b<N;b++){const v=L(b);if(v===v0)continue;for(let k=0;k<=8;k++)ex.push([+beat(b*4-1+k/8).toFixed(3),g(v0+(v-v0)*k/8)]);v0=v}}
 const parts=['drums',...o.on].filter(id=>out[id].length).map(id=>{const p={name:id==='drums'?'Drums':NAME[id]||id,slot:id,program:id==='drums'?0:PROG[id]||0,notes:out[id].sort((a,b)=>a.t-b.t||a.m-b.m),vol:VOL[id]||60,band:true};if(id==='drums')p.drum=true;else if(o.snd?.[id])p.snd=o.snd[id];if(ex.length&&!/^gtr/.test(id))p.cc={ex};if(o.early?.[id])p.early=o.early[id];return p});
 const beats=[];for(let y=0;y<=(last+2)*4+4;y++)beats.push(+beat(y).toFixed(4));
 return {name:o.name||'Song',bpm:R.bpm,qpb:4,pickup:+(beats[0]/P).toFixed(4),beats,parts,key0:{key:R.keys[0],minor:!!R.minor},...(o.tune?{tune:o.tune}:{}),bandTake:1}}
