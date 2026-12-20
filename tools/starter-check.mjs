// Checks the starter melodies (src/starters.js): notes inside their bar, no overlaps, held notes (a quarter or longer)
// and the last note are tones of their chord, verse and chorus of a song starter share major/minor. node tools/starter-check.mjs
import {STARTERS,SONGS,SINST,starter,idea} from '../src/starters.js';
const Q={maj:[0,4,7],min:[0,3,7],'7':[0,4,7,10],maj7:[0,4,7,11],min7:[0,3,7,10],dim:[0,3,6],aug:[0,4,8],sus2:[0,2,7],sus4:[0,5,7],add9:[0,4,7,14],madd9:[0,3,7,14],'6':[0,4,7,9],min6:[0,3,7,9],'9':[0,4,7,10,14],maj9:[0,4,7,11,14],min9:[0,3,7,10,14],m7b5:[0,3,6,10],dim7:[0,3,6,9],'7sus4':[0,5,7,10]};
let bad=0;const fail=(...a)=>{bad++;console.error('✗',...a)};
for(const row of STARTERS){const x=starter(row);if(x.ch.length!==4)fail(x.n,'needs 4 chords');
 x.ch.forEach(c=>{if(!Q[c.q])fail(x.n,'unknown chord',c.q)});
 let end=-1;x.mel.forEach((n,i)=>{const bar=Math.floor(n.s/16);if(n.s%16+n.d>16)fail(x.n,'note crosses bar',n);if(n.s<end)fail(x.n,'overlap at',n.s);end=n.s+n.d;
  const c=x.ch[bar],tones=Q[c.q].map(v=>(v+c.r)%12);const pc=((n.m%12)+12)%12;
  if((n.d>=4||i===x.mel.length-1)&&!tones.includes(pc))fail(x.n,'bar',bar+1,'held note not in chord',n,c);
  if(n.m<53||n.m>89)fail(x.n,'out of range',n)});}
for(const [n,g,dg,bpm,v,c] of SONGS){const a=idea(v),b=idea(c);if(a.minor!==b.minor)fail(n,'verse and chorus differ in major/minor')}
for(const k of Object.keys(SINST))if(!SONGS.some(r=>r[0]===k))fail(k,'own instruments for a starter that does not exist');
const names=STARTERS.map(r=>r[1]);if(new Set(names).size!==names.length)fail('duplicate idea names');
console.log(bad?bad+' problems':`starters ok: ${STARTERS.length} melodies, ${SONGS.length} song starters`);process.exit(bad?1:0)
