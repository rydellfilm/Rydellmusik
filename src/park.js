// Band channels that rest while a song plays (Dary, Dec 27: "stora minesproblem i timeline med mycket knaster"). It was not the memory: every band member's amp, effects and mixer
// channel was worked out all the time, some 40-90 parts each, also when the song does not use that member. Onelissin kaansa has seven sounds of its own and uses only the
// bass and the drums, and still ten silent amps took a good part of the sound engine's time.
// Only while a loaded song plays, only a channel the song and the keys do not use, and only after it has been measured silent for a while: then its wires out are taken off, so
// the browser skips everything behind them. The sound of what plays is not touched. Anything that asks for the channel (bandOut) puts the wires back at once, before its note.
/* H: {ids(), needed(id), on() (a song plays, and nothing else does), wires(id) -> [[from,to],...] | null, tap(id) (a node where the channel can be heard, before mute), slow(id) (it has repeats that can come back)} */
export function makePark(ac,H){const P=new Map(),N=1024,buf=new Float32Array(N);let iv=0; /* P: id -> {off (its wires, while it rests), asked, quiet, an, tap} */
 const of=id=>{let x=P.get(id);if(!x)P.set(id,x={off:null,asked:0,quiet:0,an:null,tap:null});return x};
 const deaf=x=>{if(x.an){try{x.tap.disconnect(x.an)}catch(e){}x.an=x.tap=null}x.quiet=0};
 function wake(id){const x=of(id);x.asked=ac.currentTime;x.quiet=0;if(!x.off)return;const w=x.off;x.off=null;for(const [a,b] of w)a.connect(b)}
 function rest(id,x){const w=H.wires(id);deaf(x);if(!w)return;x.off=w.filter(([a,b])=>{try{a.disconnect(b);return true}catch(e){return false}})} /* only the wires that were there come back */
 const STEP=.25;
 function tick(){if(!H.on()){all();return}
  for(const id of H.ids()){const x=of(id);if(H.needed(id)){if(x.off)wake(id);deaf(x);continue}if(x.off)continue;
   if(x.asked&&ac.currentTime-x.asked<4){deaf(x);continue} /* notes are placed a little ahead */
   const t=H.tap(id);if(!t)continue;if(x.tap!==t){deaf(x);x.an=ac.createAnalyser();x.an.fftSize=N;x.tap=t;t.connect(x.an);continue}
   x.an.getFloatTimeDomainData(buf);let m=0;for(let i=0;i<N;i++){const v=Math.abs(buf[i]);if(v>m)m=v}
   x.quiet=m<1e-5?x.quiet+STEP:0;if(x.quiet>=(H.slow(id)?12:1))rest(id,x)}}
 /* every channel back in place, nothing measured */
 function all(){clearInterval(iv);iv=0;for(const [id,x] of P){if(x.off)wake(id);deaf(x);x.asked=0}}
 return {wake,all,start(){if(!iv)iv=setInterval(tick,STEP*1000)},resting:()=>[...P].filter(([,x])=>x.off).map(([id])=>id)}}
