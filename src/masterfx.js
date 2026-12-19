// Master effects (Dary, 19 Dec: "lägg till några mastereffekter i mixern som tempo, reverb, eq och kompressor").
// Sits on the whole mix, before the master headroom, glue, tape and limiter: EQ (low / mid / high), compressor,
// reverb and a tempo echo. Everything changes live while playing. A unit that is off is not in the signal path
// at all, so it costs nothing (switching is crossfaded, so it does not click).
// Settings live in S.mx.master: meqlo, meqmid, meqhi (dB), mcomp (0..100), mrev (0..100), mrevs (room size 0..100),
// mecho (0..100), mechot ('1/4' | '1/8' | '1/8d' | '1/2' | '1/4d', default '1/8d'), mechof (feedback 0..100, default 35).
export const ECHOT=[['1/8d','Dotted 1/8 (classic)'],['1/4','1/4 note'],['1/8','1/8 note'],['1/4d','Dotted 1/4'],['1/2','1/2 note']];
const BEATS={'1/4':1,'1/8':.5,'1/8d':.75,'1/4d':1.5,'1/2':2};
export function makeMasterFx(ac){
 const g=v=>{const n=ac.createGain();n.gain.value=v;return n},f=(t,fr,q)=>{const b=ac.createBiquadFilter();b.type=t;b.frequency.value=fr;b.Q.value=q;return b};
 const inp=g(1),out=g(1),bus=g(1);bus.connect(out); /* bus: the processed mix, feeding the output and the sends (the returns go to out only, so nothing loops) */
 // dry path (everything off) and the processed path, crossfaded
 const dry=g(1),wet=g(0);inp.connect(dry);dry.connect(bus);
 const lo=f('lowshelf',120,.7),mid=f('peaking',1000,.8),hi=f('highshelf',6000,.7),cp=ac.createDynamicsCompressor(),mk=g(1);
 cp.knee.value=6;cp.attack.value=.01;cp.release.value=.2;cp.threshold.value=0;cp.ratio.value=1;
 lo.connect(mid);mid.connect(hi);hi.connect(cp);cp.connect(mk);mk.connect(wet);wet.connect(bus);
 let procOn=false;
 // sends from the master output: reverb and tempo echo, returned into the output
 const rs=g(0),cv=ac.createConvolver(),rr=g(1),es=g(0),dl=ac.createDelay(2.5),fb=g(.35),elp=f('lowpass',3800,.7),ehp=f('highpass',200,.7),er=g(1);
 cv.normalize=true;rs.connect(cv);cv.connect(rr);rr.connect(out);
 es.connect(ehp);ehp.connect(dl);dl.connect(elp);elp.connect(fb);fb.connect(dl);elp.connect(er);er.connect(out);
 let revOn=false,echoOn=false,irSize=-1,bpm=100,cfg={};
 function ir(size){const sec=.8+size/100*3.6,n=Math.round(ac.sampleRate*sec),b=ac.createBuffer(2,n,ac.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0;for(let i=0;i<n;i++){const t=i/n,e=Math.pow(1-t,2.2)*Math.exp(-t*3);lp=lp*.55+(Math.random()*2-1)*.45;d[i]=lp*e*(i<ac.sampleRate*.012?i/(ac.sampleRate*.012):1)}}
  return b} /* a smooth plate/hall-like tail, a bit darker as it fades */
 const xf=(a,b,t)=>{const now=ac.currentTime;[[a,1],[b,0]].forEach(([n,v])=>{n.gain.cancelScheduledValues(now);n.gain.setValueAtTime(n.gain.value,now);n.gain.linearRampToValueAtTime(v,now+t)})};
 function plugProc(on){if(on===procOn)return;procOn=on;if(on){try{inp.connect(lo)}catch(e){}xf(wet,dry,.03)}else{xf(dry,wet,.03);setTimeout(()=>{if(!procOn)try{inp.disconnect(lo)}catch(e){}},80)}}
 function plugSend(on,send,was,src){if(on===was)return on;if(on){try{src.connect(send)}catch(e){}}else setTimeout(()=>{try{if(send.gain.value<.001)src.disconnect(send)}catch(e){}},300);return on}
 function apply(X={},b){cfg=X||{};if(b)bpm=b;const t=ac.currentTime,n=k=>+cfg[k]||0;
  lo.gain.setTargetAtTime(n('meqlo'),t,.02);mid.gain.setTargetAtTime(n('meqmid'),t,.02);hi.gain.setTargetAtTime(n('meqhi'),t,.02);
  const c=n('mcomp');cp.threshold.setTargetAtTime(-c*.3,t,.02);cp.ratio.setTargetAtTime(1+c*.05,t,.02);mk.gain.setTargetAtTime(Math.pow(10,c*.06/20),t,.05); /* 0..100: threshold 0..-30 dB, ratio 1..6, a little make-up */
  plugProc(!!(n('meqlo')||n('meqmid')||n('meqhi')||c));
  const r=n('mrev');if(r>0){const s=Math.round(cfg.mrevs!=null?+cfg.mrevs:40);if(s!==irSize){irSize=s;cv.buffer=ir(s)}}
  rs.gain.setTargetAtTime(r/100*.6,t,.03);revOn=plugSend(r>0,rs,revOn,bus);
  const e=n('mecho');es.gain.setTargetAtTime(e/100*.55,t,.03);fb.gain.setTargetAtTime(Math.min(.8,(cfg.mechof!=null?+cfg.mechof:35)/100),t,.03);tempo(bpm);echoOn=plugSend(e>0,es,echoOn,bus)}
 function tempo(b){if(b)bpm=b;const beats=BEATS[cfg.mechot]||.75;dl.delayTime.setTargetAtTime(Math.min(2.4,60/(bpm||100)*beats),ac.currentTime,.05)}
 return {in:inp,out,apply,tempo,reduction:()=>procOn?cp.reduction:0};
}
