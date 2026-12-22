// What ties the hand-picked synth machines together as one rig (Dary, Dec 21 2026: synths, drum machine and sequencer that work together).
// ALONE: machines playing without the band share one clock, so the drum machine and the synth tracks start, run and stop together.
// PARTS: what each machine wants kept in a saved song (src/main.js puts it in the song's state, so Save as, Open song and the song list all have it).
const M=new Map();
export const ALONE={
 /* m = {on(): switched on, clock(): {p,t} while playing alone or null, start({p,t}), stop()} */
 reg(name,m){M.set(name,m)},
 clock(me){for(const [n,m] of M)if(n!==me){const c=m.clock();if(c)return {...c}}return null},
 start(me,c){for(const [n,m] of M)if(n!==me&&m.on()&&!m.clock())m.start({...c})},
 stop(me){for(const [n,m] of M)if(n!==me&&m.clock())m.stop()}};
const P=new Map();
export const PARTS={
 reg(name,get,set){P.set(name,{get,set})},
 /* full = also what is untouched (for undo); a song file only gets what was used */
 get(full){const o={};for(const [n,p] of P)try{const v=p.get(full);if(v!=null)o[n]=JSON.parse(JSON.stringify(v))}catch(e){console.warn('rig save',n,e)}return o},
 /* a song saved before this existed has no rig: each part decides what that means (null) */
 set(o){for(const [n,p] of P)try{p.set(o?.[n]!=null?JSON.parse(JSON.stringify(o[n])):null)}catch(e){console.warn('rig open',n,e)}}};
