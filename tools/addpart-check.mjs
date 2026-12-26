// + Add part writes notes that fit the song (src/addpart.js): right chords in the ready-made songs, in range, few clashes, right bars, also when the song slows down or changes key.
import {SONGS,buildSong} from '../src/library.js';
import {readSong,writePart,toNotes,fromNotes,profile,barsOf,STYLES,clock} from '../src/addpart.js';
let bad=0,good=0;const ok=(n,v,x='')=>{if(v)good++;else{bad++;console.error('FAIL',n,x)}};
const PCN={C:0,D:2,E:4,F:5,G:7,A:9,B:11},root=c=>{const m=c.match(/^([A-G])(#|b)?/);return (PCN[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12)%12};
/* how often two notes a half step apart sound together for more than a moment */
const clash=(N,A)=>{let c=0,d=0;for(const x of N){for(const y of A){const o=Math.min(x.b+x.d,y.b+y.d)-Math.max(x.b,y.b);if(o>.3&&[1,11].includes(Math.abs(x.m-y.m)%12))c+=o}d+=x.d}return [c,d]};
let hit=0,all=0;const C={},INST=[['ep','Glockenspiel'],['vox','Choir (8 voices)'],['harp','Flute'],['ep','String orchestra (legato)'],['gtr','Nylon'],['bass','Jazz bass'],['ep','Grand piano'],['harp','Trumpet'],['ep','Tubular bells']];
for(const L of SONGS){const s=buildSong(L);s.qpb=L.meter||4;const S=readSong(s),ch=L.ch.split('|').map(b=>b.trim().split(/\s+/).map(root)),mix=S.parts.filter(p=>!p.drum).flatMap(p=>p.notes);
 if(!L.accel&&L.genre!=='Pipe band')for(let b=0;b<Math.min(S.end,ch.length*(L.rep||1)*s.qpb);b+=s.qpb/2){const c=ch[Math.floor(b/s.qpb+1e-6)%ch.length],t=c[Math.min(c.length-1,Math.floor((b%s.qpb)/(s.qpb/c.length)+1e-6))],g=S.segs.find(x=>b>=x.b-.01&&b<x.b+x.len-.01);all++;if(g?.root===t)hit++}
 for(const [r,n] of INST){const p=profile(r,n);for(const style of p.st)for(const amount of [1,2,3]){const N=writePart(S,p,{style,amount,seed:amount});
   if(style==='own'){ok('own is empty',!N.length);continue}
   const w=`${L.name}, ${n}, ${style} ${amount}`;if(!N.length&&style!=='answer')ok('writes notes: '+w,false);
   if(N.some(x=>!isFinite(x.b+x.d+x.m+x.v)||x.d<=0||x.b+x.d>S.end+.6))ok('sound notes: '+w,false);if(N.filter(x=>x.m<p.lo-3||x.m>p.hi+3).length)ok('in range: '+w,false);
   if(p.poly===1&&style!=='arp'){const T=toNotes(S,N);let e=-1;if(T.some(x=>{const o=x.t<e-.06;e=x.t+x.d;return o}))ok('one note at a time: '+w,false)}
   if(p.best.includes(style)){const [c,d]=clash(N,mix);(C[style]=C[style]||[0,0]);C[style][0]+=c;C[style][1]+=d}}}}
ok('chords right in the ready-made songs',hit/all>.9,(hit/all).toFixed(3));for(const k in C)ok('few clashes: '+k,C[k][0]/C[k][1]<(k==='harmony'?.16:.1),(C[k][0]/C[k][1]).toFixed(3));
/* a song that slows down in the middle and goes up a semitone near the end; the file says the tempo as a whole number */
const T={C:[60,64,67],G:[55,59,62],Am:[57,60,64],F:[53,57,60]},prog=['C','G','Am','F'],mk=(sec,bars=40,up=28)=>{const P=[{name:'Voice',slot:'harp',notes:[]},{name:'Piano',slot:'ep',notes:[]},{name:'Bass',slot:'bass',notes:[]}],n=(p,b,d,m)=>P[p].notes.push({t:sec(b),d:sec(b+d)-sec(b),m,v:.7});
 for(let i=0;i<bars;i++){const c=T[prog[i%4]].map(m=>m+(i>=up?1:0)),b=i*4;c.forEach(m=>n(1,b,3.9,m));n(2,b,3.9,c[0]-24);n(0,b,.9,c[2]+12);n(0,b+1,.9,c[1]+12);n(0,b+2,.5,c[0]+12)}return P};
const beats=[0];for(let i=0;i<164;i++)beats.push(beats[i]+(i>=60&&i<80?.62:.48));
const wsec=b=>{const i=Math.min(163,Math.floor(b));return beats[i]+(b-i)*(beats[i+1]-beats[i])},W={bpm:125,qpb:4,beats,parts:mk(wsec)},S=readSong(W);
ok('bars of a song that slows down',S.bars.length===40,S.bars.length);ok('chords of a song that slows down',S.bars.every((x,i)=>S.segs.find(s=>Math.abs(s.b-x.b)<.05)?.root===(T[prog[i%4]][0]+(i>=28?1:0))%12));
ok('key change found',S.lift===28&&barsOf(S,{where:'key'}).indexOf(true)===28,S.lift);ok('the tune',S.tuneIdx===0,S.tuneIdx);
{const N=toNotes(S,writePart(S,profile('vox','Choir'),{style:'held',amount:2}));ok('chords start on the song\'s own beats',N.every(n=>beats.some(b=>Math.abs(b-n.t)<.002)));const back=fromNotes(S,N);ok('beats and seconds agree',back.every(n=>Math.abs(n.b-Math.round(n.b))<.01))}
{const N=writePart(S,profile('harp','Flute'),{style:'answer',amount:2}),on=S.tune;ok('answers stay out of the tune\'s way',N.length>20&&N.every(n=>!on.some(t=>t.b>n.b-.05&&t.b<n.b+n.d-.6)),N.length)}
{const N=writePart(S,profile('ep','Glockenspiel'),{style:'arp',amount:1,where:'bars',from:5,to:8});ok('only the chosen bars',N.length&&N.every(n=>n.b>=16&&n.b<32))}
{const sec=b=>b*60/125.52,s={bpm:126,qpb:4,parts:mk(sec,140,200)};ok('a rounded tempo is found again',Math.abs(clock(s).toBeat(sec(556))-556)<.15,clock(s).toBeat(sec(556)));const q={bpm:120,qpb:4,parts:mk(b=>b*.5)};ok('a right tempo is left alone',clock(q).toBeat(80)===160)}
{const P=mk(b=>b*.5,20),q={bpm:120,qpb:4,meters:[[0,4],[32,3]],parts:P};ok('time signature change',readSong(q).bars[9].q===3)}
{const a={bpm:120,qpb:4,parts:[{name:'Drums',drum:true,slot:'drums',notes:[{t:0,d:.1,m:36,v:.8},{t:4,d:.1,m:36,v:.8}]}]},Z=readSong(a);STYLES.forEach(([k])=>writePart(Z,profile('ep','Grand piano'),{style:k,amount:2}));ok('a song with only drums does not fail',true)}
ok('every way of playing has a name',INST.every(([r,n])=>profile(r,n).st.every(k=>STYLES.some(s=>s[0]===k))));
console.log(`addpart-check: ${good} ok, ${bad} failed (chords ${(100*hit/all).toFixed(0)} %)`);process.exit(bad?1:0);
