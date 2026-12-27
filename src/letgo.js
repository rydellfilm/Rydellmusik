// Recordings nobody plays any more give their memory back (Dary, 27 Dec 2026: after six genres 1.7 GB of unpacked sound stayed, most of it from genres left behind).
// They are let go for as long as nobody needs them, never changed: the same files are unpacked again from the browser's own store when the sound is used next.
//
// stores: [{list:()=>[{k,used}],free:k=>{}}]. used = when the sound was last loaded or played (ms).
// need(k): how long a sound may rest before it goes, in ms: Infinity = a part, the keyboard or the loaded song uses it, so it stays.
// One sound per call, the one that has rested longest: letting go is spread out and never a burst while music plays.
export const REST_LEFT=30e3,REST_OFF=120e3; /* a sound no part has any more; the sound of a part that is switched off (you may switch it on again soon) */
export function letGo(stores,need,now=Date.now()){let b=null;
 for(const s of stores){const M=new Map();for(const {k,used} of s.list())M.set(k,Math.max(M.get(k)||0,used||0)); /* a section of several recordings is as fresh as the one played last */
  for(const [k,used] of M){const over=now-used-need(k);if(over>0&&(!b||over>b.over))b={s,k,over}}}
 if(!b)return null;b.s.free(b.k);return b.k}
