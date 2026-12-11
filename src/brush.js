// Brushes and snares-off: real recordings, played on top of whatever kit is chosen.
// Brushes: Karoryfer "Big Rusty Drums" (CC0) - brush hits on snare, toms, hi-hat, ride, crash, and brush stirs (sweeps).
// Snares off: VCSL legacy snare 1 with the snare wires off (CC0, Versilian Studios).
const BR='https://raw.githubusercontent.com/sfzinstruments/karoryfer.big-rusty-drums/main/Samples/';
const VC='https://raw.githubusercontent.com/sgossner/VCSL/master/Membranophones/Struck%20Membranophones/Legacy%20Snares/drum1/';
const rr=n=>Array.from({length:n},(_,i)=>i+1);
const bset=(dir,pre,vls,rrs=2)=>rr(vls).map(v=>rr(rrs).map(r=>BR+dir+'/'+pre+'_vl'+v+'_rr'+r+'.flac'));
const SETS={
 brush:{snare:bset('snare_14/brush/top','sn_b',8),ht:bset('tom_14/brush/cl','t14_b',5),lt:bset('tom_18/brush/cl','t18_b',5),
  ch:bset('hihat_14/tc_brush/cl','ht_tc_b',5),oh:bset('hihat_14/open_brush/cl','ht_open_b',4),ride:bset('ride_22/brush/cl','rd_b',4),crash:bset('crash_17/brush/cl','cr_b',4)},
 off:{snare:['ppp_rr1','pp_rr1','mp_rr1','mf_rr1','f_rr2','ff_rr1','fff_rr1'].map(x=>[VC+'snare1_nosnare_'+x+'.wav'])}};
const STIR=rr(4).map(d=>BR+'snare_14/bstir/top/sn_stir_dl'+d+'_rr1.wav');
const BUF={},LOAD={};let ac=null;
async function get(u){if(BUF[u])return BUF[u];if(!LOAD[u])LOAD[u]=(async()=>{for(let k=0;k<3;k++){try{const r=await fetch(u);if(!r.ok)throw new Error(r.status);BUF[u]=await ac.decodeAudioData(await r.arrayBuffer());return BUF[u]}catch(e){await new Promise(s=>setTimeout(s,800*(k+1)))}}LOAD[u]=null})();return LOAD[u]}
export function init(ctx){ac=ctx}
export function load(mode){if(!ac||!SETS[mode])return;const all=Object.values(SETS[mode]).flat(2);if(mode==='brush')all.push(...STIR);all.forEach(u=>get(u))}
export function has(mode,tid){return !!SETS[mode]?.[tid]}
// returns true when it played (or the recording is still loading: stay silent rather than switch sound mid-groove)
export function hit(mode,tid,t,vel,dest){const L=SETS[mode]?.[tid];if(!L)return false;const li=Math.max(0,Math.min(L.length-1,Math.round(Math.min(1,vel)*(L.length-1)))),row=L[li];
 const u=row[Math.floor(Math.random()*row.length)],b=BUF[u];if(!b){get(u);return true}
 const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=(mode==='brush'?1.5:1.1)*(.55+.45*Math.min(1,vel));s.connect(g);g.connect(dest);s.start(t);
 if(tid==='oh'){chk=g}if(tid==='ch'&&chk){chk.gain.setTargetAtTime(0,t,.02);chk=null}return true}
let chk=null;
// a brush stir: the brush swept round on the snare head for the length of a bar (or half)
export function sweep(t,dur,vel,dest){const u=STIR[Math.floor(Math.random()*STIR.length)],b=BUF[u];if(!b){get(u);return}
 const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;const L=Math.min(dur,b.duration-.05),st=Math.max(0,Math.min(b.duration-L-.05,Math.random()*(b.duration-L)));
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1.2*vel,t+.06);g.gain.setValueAtTime(1.2*vel,t+L-.12);g.gain.linearRampToValueAtTime(0,t+L);s.connect(g);g.connect(dest);s.start(t,st);s.stop(t+L+.02)}
