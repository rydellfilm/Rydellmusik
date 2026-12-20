// Checks the sound matcher (src/synthfit.js) offline: a known patch is played, the matcher starts from the panel's
// default sound and must find its way to something that sounds close (distance falls a lot, close to the original's).
//   node --import ./tools/synth-audit/css-hook.mjs tools/synth-audit/fit-check.mjs
import {makeEngine} from './engine.mjs';
const {fitCore,FIT_INTERNALS:{fitFeat,fitDist,SPACE,junoMap,SR}}=await import('../../src/synthfit.js');
const job={note:45,vel:.8,gate:.6,len:1.1};
const ren=p=>{const e=makeEngine({voices:1,sr:SR});e.set({dly:0,...p});e.ev([{on:1,t:.01,n:job.note,v:job.vel,id:1},{on:0,t:.01+job.gate,id:1}]);const o=e.render(job.len);return o.L.map((v,i)=>v+o.R[i])};
const mkAsk=T=>async cands=>cands.map(p=>{if(!p)return 99;const x=ren(p);let s=0;for(const v of x)s+=v*v;return s>1e-9?fitDist(fitFeat(x,SR),T):99});
let bad=0;const {AUDIT:PDA}=await import('../../src/polyd.js'),{AUDIT:OBA}=await import('../../src/obx.js');
for(const [kind,A,name] of [['polyd',PDA,'Acid squelch'],['polyd',PDA,'Brass section'],['obx',OBA,'Oberheim-style brass'],['obx',OBA,'Vintage keys']]){
 const T=fitFeat(ren(SPACE[kind].map({...A.PRE[name]})),SR);const r=await fitCore(kind,mkAsk(T),{budget:300});
 const ok=r.dist<r.start*.6&&r.dist<4;if(!ok)bad++;console.log(`${ok?'ok  ':'FAIL'} ${kind} "${name}": from default ${r.start.toFixed(2)} dB -> ${r.dist.toFixed(2)} dB (avg band difference), ${r.ms} ms`)}
{const T=fitFeat(ren(junoMap('Synth Bass:Acid bass',{cut:.5,res:.5,att:.5,rel:.5})),SR);const r=await fitCore('juno',mkAsk(T),{budget:120});const ok=r.up==='syn:Synth Bass:Acid bass'||r.dist<2;if(!ok)bad++;
 console.log(`${ok?'ok  ':'FAIL'} juno "Acid bass": picked ${r.up}, ${r.dist.toFixed(2)} dB`)}
/* a lead cut from a mix (bass underneath): the matcher should not cover the bass with noise */
{const e1=ren({...SPACE.obx.map({...OBA.PRE['Big poly stab'],s1:0,p1:1,s2:0,p2:1,pw:.5})}),bj={...job};job.note=33;const e2=ren(SPACE.obx.map({...OBA.PRE['Deep bass (4-pole)']}));job.note=bj.note;
 const mix=e1.map((v,i)=>v+.5*(e2[i]||0));const T=fitFeat(mix,SR);const r=await fitCore('obx',mkAsk(T),{budget:300});const ok=r.noise<=.3;if(!ok)bad++;
 console.log(`${ok?'ok  ':'FAIL'} obx square lead over a bass: ${r.dist.toFixed(2)} dB, noise ${r.noise}, pulse ${r.p1}/${r.p2}, 2-pole mode ${r.svf}`)}
process.exit(bad?1:0);
