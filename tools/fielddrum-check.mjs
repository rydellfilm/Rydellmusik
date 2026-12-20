// Solo march snare beats (src/fielddrum.js): every bar has the right number of beats, uses only known marks and gives hits inside the bar
import {FD,fdBar} from '../src/fielddrum.js';
let bad=0;const need=['slow4','slow3','reveille','quick','tattoo','exec'];
for(const k of need)if(!FD[k]){console.log('missing beat',k);bad++}
for(const [k,P] of Object.entries(FD)){P.bars.forEach((s,i)=>{const n=s.trim().split(/\s+/).length;if(n!==P.meter){console.log(k,'bar',i+1,'has',n,'beats, not',P.meter);bad++}});
 for(let b=0;b<P.bars.length;b++){const beat=60/90,h=fdBar(P,b,beat);if(!h.length&&b===0){console.log(k,'first bar is empty');bad++}
  for(const [t,tid,v] of h)if(t<-.1||t>=P.meter*beat||!(v>0&&v<=1)||!['snare','rim'].includes(tid)){console.log(k,'bar',b+1,'bad hit',t,tid,v);bad++;break}}}
console.log(bad?`fielddrum-check: ${bad} problems`:`fielddrum-check ok: ${Object.keys(FD).length} solo snare beats`);process.exit(bad?1:0);
