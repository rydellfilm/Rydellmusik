// A whole song read from its split tracks (src/songread.js) and the band's plan for it (src/bandsong.js), on made-up songs:
// 1. drums, bass and organ, first beat at 0.37 s, a last part a semitone up: tempo, "one", key change, a chord per bar, and the band's notes in place
// 2. next to no drums, and a singer who slows down in the quiet parts: the plan must hold there and nowhere else
import {readSong,starts,sinkAt,offsetOf,centsOf} from '../src/songread.js';import {planOf,songOf,answerAt,RECIPE} from '../src/bandsong.js';import {SR} from '../src/analyze.js';import {make,ear,VERSE,CHOR,C,up,nm} from './madesong.mjs';
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(`${c?'✓':'✗'} ${n} ${x}`)};
/* 1 */
{const CH=[...VERSE,...CHOR,...VERSE,...CHOR,...CHOR.map(c=>up(c,1)),...CHOR.map(c=>up(c,1))],bpm=117,t0=.37,X=make(bpm,t0,CH),R=readSong(X.S),P=60/bpm;
 ok('tempo',Math.abs(R.bpm-bpm)<.1,R.bpm.toFixed(2));ok('bar 1 starts at the right beat',Math.abs(R.barT[0]-t0)<.04,R.barT[0].toFixed(3)+' s');
 const good=CH.filter((c,b)=>nm(R.chords[b])===nm(c)).length;ok('chords bar by bar',good>=CH.length-2,`${good} of ${CH.length}`);
 const k=R.keys.findIndex((x,i)=>i&&x!==R.keys[i-1]);ok('key change up a semitone',Math.abs(k-32)<=1&&(R.keys[40]-R.keys[0]+12)%12===1&&new Set(R.keys).size===2,`at bar ${k+1}`);
 const by=readSong(X.S,{A:R.A,shift:1});ok('"one" moved by hand',Math.abs(by.barT[0]-R.barT[0]-P)<.02||Math.abs(by.barT[0]-R.barT[0]+3*P)<.02);
 const half=readSong(X.S,{A:R.A,mul:.5});ok('half tempo by hand',Math.abs(half.bpm-R.bpm/2)<.01);
 const on=starts(X.S.vocals),plan=planOf(R,X.S,on);ok('nothing held in a song with a clear beat',!plan.hold.length);ok('the parts change at the key change',plan.cuts.includes(k));
 const take=CH.map(c=>{const {r}=ear(c);return {ev:{bass:[{s:0,n:[r],d:4,v:.8}],ep:[{s:0,n:[60],d:16,v:.7}]},dr:[[0,36,.9],[4,38,.9]]}});
 const so=songOf(R,plan,take,{on:['bass','ep'],snd:{},name:'x'}),bass=so.parts.find(p=>p.slot==='bass').notes,dr=so.parts.find(p=>p.drum).notes;
 ok('the band starts every bar where the song does',CH.every((_,b)=>bass.some(n=>Math.abs(n.t-(t0+P*4*b))<.03)),`${bass.length} bass notes`);ok('snare on 2 in every bar',dr.filter(n=>n.m===38).length===CH.length);
 ok('beats rise all the way',so.beats.every((x,i)=>!i||x>so.beats[i-1]));
 /* the singer's own file: starts somewhere else, and is a little sharp */
 const d=Math.round(.8*SR),own=X.S.vocals.slice(d),o=offsetOf(X.S.vocals,own);ok('a vocals file of its own is laid in the right place',Math.abs(o.at-.8)<.012&&o.conf>.15,JSON.stringify(o));
 const c2=new Float32Array(X.S.other.length);for(let i=0;i<c2.length;i++){const y=i*2**(20/1200),j=Math.floor(y);c2[i]=j+1<X.S.other.length?X.S.other[j]*(1-y+j)+X.S.other[j+1]*(y-j):0}
 ok('tuning in cents',Math.abs(centsOf(c2)-20)<=4&&Math.abs(centsOf(X.S.other))<=4,`${centsOf(X.S.other)} / ${centsOf(c2)}`)}

/* 2 */
{const REST=C('F F G G E'),CH=[...VERSE,...CHOR,...REST,...VERSE,...CHOR,...REST,...VERSE],q=[16,37],bpm=122,s=.024,X=make(bpm,.3,CH,{drums:.012,sing:y=>{for(const a of q)if(y>=a*4&&y<(a+5)*4)return sinkAt(y-a*4,s,20);return 0}});
 const R=readSong(X.S),on=starts(X.S.vocals),plan=planOf(R,X.S,on);ok('quiet drums: tempo',Math.abs(R.bpm-bpm)<.15,R.bpm.toFixed(2));ok('quiet drums: bar start',Math.abs(R.barT[0]-.3)<.05,R.barT[0].toFixed(3));
 ok('the slow places are found, and no others',plan.hold.length===2&&plan.hold.every((h,i)=>Math.abs(h.a-q[i])<=1&&Math.abs(h.z-q[i]-5)<=1),JSON.stringify(plan.hold));
 const take=CH.map(()=>({ev:{bass:[{s:0,n:[40],d:4,v:.8}]},dr:[[0,36,.9]]})),so=songOf(R,plan,take,{on:['bass'],snd:{},name:'x'});
 ok('the drums rest there',plan.hold.length&&so.parts.find(p=>p.drum).notes.length===CH.length-plan.hold.reduce((a,h)=>a+h.z-h.a,0))}
ok('recipe pattern is one bar',Object.values(RECIPE.pat).every(p=>p.length===16));ok('no singing, no answer',answerAt([],{bpm:120,barT:[]},{cuts:[0]})===null);
console.log(bad?`${bad} failed`:'all good');process.exit(bad?1:0);
