// New arrangements (src/arrange.js): every style on every ready-made song keeps the tune, the chords and the length, stays playable, and never touches the song itself.
import {SONGS,buildSong} from '../src/library.js';
import {ARR,INST,arrange,shape,tempoFor} from '../src/arrange.js';
import {readSong,clock} from '../src/addpart.js';
let bad=0,good=0;const ok=(n,v,x='')=>{if(v)good++;else{bad++;if(bad<40)console.error('FAIL',n,x)}};
const pc=m=>((m%12)+12)%12;let clash=0,dur=0;const per={};
for(const L of SONGS){const s=buildSong(L);s.qpb=L.meter||4;const before=JSON.stringify(s),end=Math.max(...s.parts.flatMap(p=>p.notes.map(n=>n.t+n.d)));
 for(const id of Object.keys(ARR)){const w=`${L.name}, ${id}`;let r;try{r=arrange(s,id)}catch(e){ok('writes '+w,false,e.stack.slice(0,300));continue}
  const all=r.parts.flatMap(p=>p.notes);ok('the song itself is untouched: '+w,JSON.stringify(s)===before);
  ok('several players: '+w,r.parts.length>=(ARR[id].parts.length>2?2:1),r.parts.map(p=>p.name).join());
  ok('sound notes: '+w,all.every(n=>isFinite(n.t+n.d+n.m+n.v)&&n.d>0&&n.v>0&&n.v<=1&&n.t>=0),JSON.stringify(all.find(n=>!isFinite(n.t+n.d+n.m+n.v)||n.d<=0||n.t<0)));
  ok('same length: '+w,Math.abs(Math.max(...all.map(n=>n.t+n.d))-end)<4*60/s.bpm+.6,Math.max(...all.map(n=>n.t+n.d)).toFixed(1)+' '+end.toFixed(1));
  ok('in range: '+w,r.parts.every(p=>{const I=Object.values(INST).find(i=>i.slot===p.slot&&(i.snd||i.inst)===(p.snd||p.inst));return p.drum||p.notes.every(n=>n.m>=Math.min(I.lo,p.slot==='ep'||p.slot==='gtr'?21:I.lo)-5&&n.m<=I.hi+(I.slot==='ep'?24:6))}),r.parts.map(p=>p.name+' '+Math.min(...p.notes.map(n=>n.m))+'-'+Math.max(...p.notes.map(n=>n.m))).join());
  /* the tune is there: its pitch classes sound where they did (the swing may move an off-beat) */
  const S=readSong(s),P=60/s.bpm,T=S.tune.map(n=>({t:S.clock.toSec(n.b+S.up),m:n.m})),pit=r.parts.filter(p=>!p.drum).flatMap(p=>p.notes),hit=T.filter(n=>pit.some(q=>pc(q.m)===pc(n.m)&&Math.abs(q.t-n.t)<.2*P+.02)).length/(T.length||1);(per[id]??=[]).push(hit);ok('the tune is played: '+w,hit>.93,hit.toFixed(2));
  if(JSON.stringify(arrange(s,id,{seed:1}).parts)!==JSON.stringify(r.parts))ok('the same every time: '+w,false);
  /* half steps that rub for more than a moment, against all sounding time */
  const N=pit.filter(n=>n.d>.3).slice(0,500);for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length&&N[j].t<N[i].t+6;j++){const a=N[i],b=N[j],o=Math.min(a.t+a.d,b.t+b.d)-Math.max(a.t,b.t);if(o>.3&&[1,13].includes(Math.abs(a.m-b.m)))clash+=o}dur+=N.reduce((a,n)=>a+n.d,0)}}
ok('few clashes',clash/dur<.05,(clash/dur).toFixed(3));
/* a song with sung notes: with the singing on, no instrument doubles it; the intro line is still played. The song slows down on the way */
const beats=[0];for(let i=0;i<180;i++)beats.push(beats[i]+(i>=80&&i<96?.6:.5));const sec=b=>{const i=Math.min(179,Math.floor(b));return beats[i]+(b-i)*(beats[i+1]-beats[i])},n=(b,d,m,v=.7)=>({t:sec(b),d:sec(b+d)-sec(b),m,v});
const CH=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],W={bpm:120,qpb:4,beats,parts:[{name:'Melody (vocals)',slot:'off',fromVox:true,notes:[]},{name:'Synth',slot:'harp',notes:[]},{name:'Chords',slot:'ep',notes:[]},{name:'Bass',slot:'bass',notes:[]}]};
for(let i=0;i<40;i++){const c=CH[i%4],b=i*4;c.forEach(m=>W.parts[2].notes.push(n(b,3.9,m)));W.parts[3].notes.push(n(b,3.9,c[0]-24));if(i<8)[0,1,2,3].forEach(k=>W.parts[1].notes.push(n(b+k,.9,c[k%3]+24)));else[0,1.5,2].forEach((k,j)=>W.parts[0].notes.push(n(b+k,.9,c[j]+12)))}
for(const id of Object.keys(ARR)){const r=arrange(W,id,{vocals:true});ok('knows it is sung: '+id,r.sung);const first=ARR[id].parts.find(p=>p.w==='tune'||p.w==='ballad').n,intro=W.parts[1].notes.filter(x=>r.parts.some(p=>!p.drum&&p.notes.some(q=>pc(q.m)===pc(x.m)&&Math.abs(q.t-x.t)<.12))).length/32;ok('the intro line stays: '+id,intro>.9,intro);
 const T=r.parts.find(p=>p.name===first)?.notes.filter(q=>q.t>sec(32))||[];if(ARR[id].parts[0].w==='tune')ok('the singer is left alone: '+id,W.parts[0].notes.filter(x=>T.some(q=>q.m%12===x.m%12&&Math.abs(q.t-x.t)<.03)).length/96<.5);
 const C=clock(W),dr=r.parts.find(p=>p.drum);if(dr)ok('drums on the song\'s own beats: '+id,dr.notes.filter(q=>q.m===36).every(q=>{const f=(C.toBeat(q.t)*4)%1;return ARR[id].sw||Math.min(f,1-f)<.03}))}
ok('another version differs',JSON.stringify(arrange(W,'jazz',{seed:2}).parts)!==JSON.stringify(arrange(W,'jazz',{seed:1}).parts));
ok('three beats in the bar',arrange({...W,beats:null,qpb:3},'rock').parts.length>3);
for(const id in ARR)for(const b of [60,90,125,180])for(const v of [true,false]){const r=tempoFor(id,b,v);ok('tempo',r>=(v?.919:.54)&&r<=(v?1.081:1.46),id+' '+b+' '+r)}
console.log(`arrange-check: ${good} ok, ${bad} failed (${Object.keys(ARR).length} styles, ${SONGS.length} songs, clashes ${(100*clash/dur).toFixed(1)} %)`);process.exit(bad?1:0);
