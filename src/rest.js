// Engine care (Dary, Dec 21 2026: "ska du kanske göra en totalöversyn av appens arkitektur och motor").
// makeAhead: notes placed further ahead while a genre, kit or instrument is being changed. The band's notes are placed by the page's own
//   thread, normally 0.2 s before they sound. A genre change keeps that thread busy for 0.3-0.4 s (measured, longer on Dary's PC), which left a
//   hole in the music. Just before such a change the notes of the next moment are placed first, so the music plays on over the busy spell.
//   Only then: a knob or a step in the grid is still heard at once.
// makeRest: lets the audio engine sleep when nothing has sounded for a while. It used a quarter of the audio time doing nothing.

/* what counts as a heavy change, and how many seconds to cover */
const HEAVY=[['#preset,#rig,#spre,#style',1],['#kit,#dkit',.8],['select[data-snd]',.5]];
export function makeAhead(){
 let until=0,sec=0,placing=0;const src=[],fns=new Set();
 const extra=loading=>Math.max(performance.now()<until?sec:0,loading?.4:0); /* also a little further ahead while sounds are still loading */
 const go=s=>{sec=Math.max(extra(),s);until=performance.now()+1500;fns.forEach(f=>{try{f()}catch(e){console.warn('ahead',e)}})};
 document.addEventListener('change',e=>{const h=HEAVY.find(([q])=>e.target.matches?.(q));if(h)go(h[1])},true); /* capture: before the change itself does its work */
 document.addEventListener('input',e=>{if(e.target.matches?.('select[data-snd]'))go(.5)},true);
 /* Stop also silences the notes already placed but not yet sounding (a real drummer's bar is placed whole, so the drums used to play on for up to 2 s) */
 const place=f=>(...a)=>{placing++;try{return f(...a)}finally{placing--}};
 const watch=ac=>{const f=ac.createBufferSource.bind(ac);ac.createBufferSource=()=>{const s=f();if(placing){const st=s.start.bind(s);s.start=(t=0,...a)=>{st(t,...a);src.push({s,t});if(src.length>400){const n=ac.currentTime;src.splice(0,src.length,...src.filter(x=>x.t>n))}}}return s}};
 const drop=now=>{for(const x of src.splice(0))if(x.t>now+.02)try{x.s.stop(now);x.s.stop=()=>{}}catch(e){}}; /* final: damping the guitar strings right after would give a silenced note a new, later stop time, and it would sound */
 return {extra,go,watch,drop,place,on:f=>fns.add(f)};
}

export function makeRest(ac,{out,busy,after=20}){
 let quiet=0,asleep=false,wants=0;const an=ac.createAnalyser(),buf=new Float32Array(2048);an.fftSize=2048;out.connect(an);
 const wake=()=>{quiet=0;if(asleep){asleep=false;ac.resume()}};
 /* any sound that starts wakes it, whatever part of the app it comes from */
 const st=AudioScheduledSourceNode.prototype.start,bs=AudioBufferSourceNode.prototype.start;
 AudioScheduledSourceNode.prototype.start=function(...a){if(this.context===ac)wake();return st.apply(this,a)};
 if(bs!==st)AudioBufferSourceNode.prototype.start=function(...a){if(this.context===ac)wake();return bs.apply(this,a)};
 for(const ev of ['pointerdown','keydown','change'])document.addEventListener(ev,wake,true);
 /* an open microphone, input or recording keeps it awake: silence there is part of the take */
 const live=[];for(const k of ['createMediaStreamSource','createMediaStreamDestination']){const f=ac[k]?.bind(ac);if(f)ac[k]=(...a)=>{const n=f(...a);live.push(n.stream||n.mediaStream||a[0]);return n}}
 const open=()=>{for(let i=live.length;i--;)if(!live[i]?.getTracks?.().some(t=>t.readyState==='live'))live.splice(i,1);return live.length>0};
 const res=ac.resume.bind(ac);ac.resume=()=>{quiet=0;asleep=false;return res()}; /* the app asking for sound counts as waking it */
 setInterval(()=>{if(asleep||ac.state!=='running')return;if(busy()||open()){quiet=0;return}
  an.getFloatTimeDomainData(buf);for(let i=0;i<buf.length;i+=2)if(Math.abs(buf[i])>1e-5){quiet=0;return}
  quiet+=2;if(quiet>=after){asleep=true;ac.suspend()}},2000);
 return {wake,asleep:()=>asleep};
}
