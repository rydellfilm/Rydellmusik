// Recorded electric bass: Karoryfer "Growlybass" (CC0), a Squier Jazz bass played with fingers.
// Two dynamics and two takes of every sustained note, plus real staccato notes for short ones.
// A bass player stops the old note when a new one starts, so this voice is monophonic.
const BASE='https://raw.githubusercontent.com/sfzinstruments/karoryfer.growlybass/master/';
const ROOTS={db2:25,e2:28,gb2:30,a2:33,c3:36,eb3:39,gb3:42,a3:45,c4:48,eb4:51,gb4:54,a4:57,c5:60,eb5:63}; /* Karoryfer names the files an octave above the pitch they sound (a2 = 55 Hz, A1): measured 23 Dec, before that every Jazz bass sound played an octave below the written note */
export function initJBass({ctx,dest,status,base=BASE,roots=ROOTS,file=(lay,n,rr)=>lay==='st'?`staccato/${n}_staccato_rr${rr}.wav`:`sustain/${n}_${lay}_rr${rr}.wav`,label='Jazz bass',own}){ /* base/roots/file: another sample set with the same layout (the Rock bass: one file per semitone) */
 const R=[];let loading=null,ready=false,full=false,used=0;const CUR={};
 const norm=b=>{let pk=0;const d=b.getChannelData(0);for(let i=0;i<d.length;i+=2){const a=Math.abs(d[i]);if(a>pk)pk=a}return pk>0?.5/pk:1};
 async function get(path,later){for(let k=0;k<3;k++){try{const r=await fetch(base+path);if(r.ok){const ac=ctx(),ab=await r.arrayBuffer();return await (ac.__dec?ac.__dec(ab,own&&{k:own,later}):ac.decodeAudioData(ab))}}catch(e){}await new Promise(z=>setTimeout(z,1200))}return null}
 function load(){used=Date.now();if(loading)return loading;if(!ctx())return null;const jobs=[];
  for(const [n,key] of Object.entries(roots)){const r={key,p:[],f:[],st:[]};R.push(r);
   for(const rr of [1,2]){jobs.push(['p',file('p',n,rr),r],['f',file('f',n,rr),r],['st',file('st',n,rr),r])}}
  const first=j=>j[0]==='f'&&j[1]===j[3];jobs.forEach(j=>j.push(file('f',Object.keys(roots).find(n=>roots[n]===j[2].key),1)));jobs.sort((a,b)=>first(b)-first(a)); /* one normal take of every note first: the bass plays as soon as those are in */
  let done=0;status(`Loading ${label} 0/${jobs.length}`);
  loading=(async()=>{let i=0;const worker=async()=>{while(i<jobs.length){const J=jobs[i++],[lay,path,r]=J;const b=await get(path,!first(J));if(b)r[lay].push({b,n:norm(b)});done++;status(`Loading ${label} ${done}/${jobs.length}`);if(!ready&&R.every(x=>x.f.length||x.p.length))ready=true}};
   await Promise.all(Array.from({length:6},worker));full=ready=R.some(x=>x.f.length||x.p.length);status(ready?'':`${label} could not load, retrying`);if(!ready)setTimeout(()=>{loading=null},4000)})();
  return loading}
 function play(t,m,dur,v,fx,vo=0,amp=1){ /* vo: a player of its own (0 = the bass player, others = octaves added by a pedal), amp: how loud that player is in the mix */
  let cur=CUR[vo];const ac=ctx();if(!ac)return;used=Date.now();if(!ready){load();return} // silent until recorded, never a synth stand-in
  while(m<(vo&&!/_0$/.test(vo)?16:28))m+=12;while(m>79)m-=12; /* an octave pedal may go below the lowest string */
  let r=null;for(const x of R)if((x.f.length||x.p.length)&&(!r||Math.abs(x.key-m)<Math.abs(r.key-m)))r=x;if(!r)return;
  const short=dur<.16&&r.st.length,pool=short?r.st:(v<.55&&r.p.length?r.p:r.f.length?r.f:r.p),s0=pool[Math.floor(Math.random()*pool.length)];
  if(cur&&cur.end>t){cur.g.gain.cancelScheduledValues(t);cur.g.gain.setTargetAtTime(0,t,.006);try{cur.src.stop(t+.05)}catch(e){}} // the new note mutes the old one, like a bass player's fingers
  const src=ac.createBufferSource(),g=ac.createGain();src.buffer=s0.b;src.detune.value=(m-r.key)*100;
  const lvl=s0.n*1.5*({grit:1,dist:.8,punch:2.6,warm:1.6,amped:1.6,chicago:1.7,studio:2}[fx]||2)*(.45+.55*v)*amp,L=Math.max(.06,fx==='round'?dur*.9:dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl,t+.003);g.gain.setTargetAtTime(0,t+L,.045);
  src.connect(g);g.connect(dest(fx));src.start(t);src.stop(t+L+.5);CUR[vo]={src,g,end:t+L+.3};
  return {off(t2){g.gain.cancelScheduledValues(t2);g.gain.setTargetAtTime(0,t2,.04)}}}
 return {rest:{list:()=>full?[{k:own,used}]:[],free(){R.length=0;loading=null;ready=full=false}} /* memory: src/letgo.js */,play,load,ready:()=>ready}}
