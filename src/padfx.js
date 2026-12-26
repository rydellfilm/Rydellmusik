/* Hold-to-play effects for the Sampler (Dary, Dec 26). They sit on the whole sampler, last before its mixer channel, and work only while a button is held (or latched).
   With nothing held the sound goes straight through. The stutters need what was just played, so two short delay lines always listen; the other effects are built
   the first time one of them is used. */
export const PADFX=[['dark','Low pass','Closes a filter over one beat: the loop goes under water'],['thin','High pass','Takes the bass away: the classic build before a drop'],['st8','Stutter 1/8','Repeats the last eighth note over and over'],['st16','Stutter 1/16','Repeats the last sixteenth: a roll'],['gate','Gate','Chops the sound in sixteenths'],['echo','Echo throw','Dotted-eighth echoes that ring on after you let go'],['stop','Tape stop','Slows down and stops, like a hand on the record']];
export function makePadFx(ac,sd){
 const g=v=>{const n=ac.createGain();n.gain.value=v;return n},f=(t,fr,q)=>{const n=ac.createBiquadFilter();n.type=t;n.frequency.value=fr;n.Q.value=q;return n};
 const inp=g(1),dry=g(1),wet=g(0),out=g(1),mix=g(1);inp.connect(dry);dry.connect(mix);mix.connect(out);
 /* stutter: a delay as long as the piece; while held its input is shut and its output goes round */
 const st={};const mkSt=()=>{const i=g(1),d=ac.createDelay(2),fb=g(0),o=g(0);inp.connect(i);i.connect(d);d.connect(fb);fb.connect(d);d.connect(o);o.connect(mix);return {i,d,fb,o}};
 st.st8=mkSt();st.st16=mkSt();
 /* the chain for the others, made the first time one is used */
 let C=null;const chain=()=>{if(C)return C;const lp=f('lowpass',20000,.9),hp=f('highpass',10,.9),gt=g(1),tp=ac.createDelay(4),tg=g(1),es=g(0),ed=ac.createDelay(2),ef=g(.5),el=f('lowpass',3500,.6);
  mix.disconnect();mix.connect(lp);lp.connect(hp);hp.connect(gt);gt.connect(tp);tp.connect(tg);tg.connect(out);gt.connect(es);es.connect(ed);ed.connect(el);el.connect(ef);ef.connect(ed);el.connect(out);return C={lp,hp,gt,tp,tg,es,ed,ef}};
 const ON=new Map(),at=(p,v,t,tc=.004)=>{p.cancelScheduledValues(t);p.setTargetAtTime(v,t,tc)};let gt=0;
 const stut=()=>[...ON.keys()].filter(k=>st[k]).pop();
 function route(t){const s=stut();at(dry.gain,s?0:1,t,.002);for(const k in st){const on=k===s;at(st[k].o.gain,on?1:0,t,.002);if(!on){at(st[k].i.gain,1,t,.002);at(st[k].fb.gain,0,t,.002)}}}
 function gateRun(){const c=C;if(!ON.has('gate'))return;const now=ac.currentTime,s=sd();while(gt<now+.15){c.gt.gain.setTargetAtTime(1,gt,.002);c.gt.gain.setTargetAtTime(.02,gt+s*.5,.003);gt+=s}setTimeout(gateRun,40)}
 return {in:inp,out,held:()=>[...ON.keys()],
  on(k,t=ac.currentTime){if(ON.has(k)||!PADFX.some(x=>x[0]===k))return;t=Math.max(t,ac.currentTime);ON.set(k,t);const s=sd();
   if(st[k]){const x=st[k];x.d.delayTime.cancelScheduledValues(t);x.d.delayTime.setValueAtTime(Math.min(1.9,k==='st8'?2*s:s),t);at(x.i.gain,0,t,.001);at(x.fb.gain,1,t,.001);route(t);return}
   const c=chain();
   if(k==='dark'){c.lp.frequency.cancelScheduledValues(t);c.lp.frequency.setValueAtTime(12000,t);c.lp.frequency.exponentialRampToValueAtTime(320,t+4*s)}
   if(k==='thin'){c.hp.frequency.cancelScheduledValues(t);c.hp.frequency.setValueAtTime(40,t);c.hp.frequency.exponentialRampToValueAtTime(900,t+4*s)}
   if(k==='gate'){gt=t;gateRun()}
   if(k==='echo'){c.ed.delayTime.setValueAtTime(Math.min(1.9,3*s),t);at(c.es.gain,.7,t,.01)}
   if(k==='stop'){const T=Math.min(1.6,6*s),N=64,cv=new Float32Array(N);for(let i=0;i<N;i++){const x=i/(N-1);cv[i]=T*x*x/2}c.tp.delayTime.cancelScheduledValues(t);c.tp.delayTime.setValueCurveAtTime(cv,t,T);at(c.tg.gain,0,t+T*.8,T*.06)}}, /* the read head falls behind faster and faster: the speed goes from 1 to 0 */
  off(k,t=ac.currentTime){if(!ON.has(k))return;ON.delete(k);t=Math.max(t,ac.currentTime);if(st[k]){route(t);const s=stut();if(s)at(st[s].fb.gain,1,t,.001);return}
   const c=C;if(k==='dark')at(c.lp.frequency,20000,t,.03);if(k==='thin')at(c.hp.frequency,10,t,.03);if(k==='gate')at(c.gt.gain,1,t,.004);if(k==='echo')at(c.es.gain,0,t,.01);
   if(k==='stop'){at(c.tg.gain,0,t,.003);c.tp.delayTime.cancelScheduledValues(t);c.tp.delayTime.setValueAtTime(0,t+.03);c.tg.gain.setTargetAtTime(1,t+.04,.004)}},
  clear(){[...ON.keys()].forEach(k=>this.off(k))}}}
