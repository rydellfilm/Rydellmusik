// Two women who sing a written line on "aah" or "ooh" (Dary, Dec 25: "spela upp röster som ahhh eller ooohhh", "låt rösterna börja på samma ställe", "människor andas").
// Real recordings only: VocalSet 1.1 (Wilkins, Seetharaman, Wahl, Pardo 2018, zenodo.org/records/1193957), CC BY 4.0, cut and marked by tools/singer-prep.py.
// A sampler that starts a new recording for every note chops a melody up. Here a whole phrase is sung in one breath instead: the singer's own recorded periods, one after the other,
// are laid at the melody's pitch (PSOLA), so the shape of the mouth stays hers while the tone glides from note to note. phrase() is pure and tested in node.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const VOICES={aah1:'Solo singer, "aah"',aah2:'Second singer, "aah"',ooh1:'Solo singer, "ooh"',ooh2:'Second singer, "ooh"'};
const rand=seed=>{let a=seed>>>0||1;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}};
/* smooth a curve with a rounded window of n points */
function soft(x,n){const h=n>>1,w=Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*(i+.5)/n)),s=w.reduce((a,b)=>a+b,0),o=new Float32Array(x.length);for(let i=0;i<x.length;i++){let v=0;for(let j=0;j<n;j++)v+=w[j]*x[clamp(i+j-h,0,x.length-1)];o[i]=v/s}return o}

/* the notes of one breath: every note with leg:1 is sung on from the one before */
export function phrases(ns){const o=[];for(const n of ns){const p=o.at(-1);if(n.leg&&p&&n.t<p.at(-1).t+p.at(-1).d+.08)p.push(n);else o.push([n])}return o}

/* takes: [around C4, around F4], each {x: samples at sr, hz, level, on, a, z, marks, per, amp} (src/singers.json). notes: {t,d,m,v,dip,gap} -> samples, starting at the first note */
export function phrase(notes,takes,sr,seed=1){
 const rnd=rand(seed),gauss=()=>rnd()+rnd()+rnd()+rnd()-2,t0=notes[0].t,z0=notes.at(-1),end=z0.t+z0.d-t0,TAIL=.22,n=Math.ceil((end+TAIL)*1000)+1,m=new Float32Array(n),g=new Float32Array(n),w=new Float32Array(n);
 notes.forEach((z,i)=>{const a=clamp(Math.round((z.t-t0)*1000),0,n);m.fill(z.m,a);g.fill((z.v??.72)/.72,a);const p=notes[i-1];if(!p)return;
  /* a new syllable: the mouth closes for a moment. As clear as in the recording when that is known (dip dB, gap s), else a light one on a repeated tone */
  const dip=z.dip??(p.m===z.m?8:0);if(dip)g.fill(g[Math.max(0,a-1)]*10**(-clamp(dip,4,20)/20),Math.max(0,a-Math.round(clamp(z.gap||.05,.05,.24)*1000)-10),a)});
 /* a phrase has a shape: she comes in clearly, and lets the last tone go instead of cutting it off */
 const L=z0.d*1000,fall=clamp(.45*L,90,500),e=Math.round(end*1000);for(let i=0;i<n;i++){const s=i/1000;g[i]*=1+.22*Math.exp(-s/.16);if(i>e-fall)g[i]*=1-.5*clamp((i-e+fall)/fall,0,1)**1.5}
 const gs=soft(g,44),glide=soft(m,110),high=soft(m,150),dr=[];for(let i=0;i<=Math.ceil(n/300)+1;i++)dr.push(gauss()*.06);
 let since=0;const vp=rnd()*6.28;for(let i=0;i<n;i++){since=i&&m[i]!==m[i-1]?0:since+1;const q=i/300,k=Math.floor(q),drift=dr[k]+(dr[k+1]-dr[k])*(q-k);w[i]=clamp((high[i]-64)/2,0,1);
  glide[i]+=drift+.16*clamp((since/1000-.35)/.5,0,1)*Math.sin(6.283*5.1*i/1000+vp);
  if(i>e)gs[i]*=Math.cos(Math.PI/2*clamp((i-e)/(TAIL*1000-10),0,1))**2;if(i<18)gs[i]*=i/18}
 const out=new Float32Array(Math.ceil((n/1000+.05)*sr)),off=rnd()*1.5;
 /* where in the recording she is after t seconds: her own start first, then to and fro in the calm part */
 const at=(S,t)=>{if(t<S.z-S.on)return t+S.on;const L=S.z-S.a,u=(t+off-S.a)%(2*L);return S.a+(u<L?u:2*L-u)};
 for(let t=0;t<n/1000-.003;){const i=Math.floor(t*1000),step=1/(440*2**((glide[i]-69)/12)),o=Math.round(t*sr);
  for(const [S,wt] of [[takes[0],1-w[i]],[takes[1],w[i]]]){if(wt<.01)continue;const s=at(S,t)*S.sr;let a=0,b=S.marks.length-1;while(a<b){const c=(a+b)>>1;if(S.marks[c]<s)a=c+1;else b=c}if(a&&s-S.marks[a-1]<S.marks[a]-s)a--;
   const c=S.marks[a],r=S.sr/sr,h=Math.floor(S.per[a]/r),k=wt*gs[i]*.1/(t>.2?Math.max(S.amp[a],.25*S.level):S.level);
   for(let j=-h;j<h;j++){const y=o+j;if(y<0||y>=out.length)continue;const q=c+j*r,f=Math.floor(q),v=(S.x[f]||0)+((S.x[f+1]||0)-(S.x[f]||0))*(q-f);out[y]+=v*k*(.5+.5*Math.cos(Math.PI*j/h))}}
  t+=step}
 return out}

/* ---- in the browser. api: ctx() ---- */
export function initSinger(api){
 const T={},live=new Set(),EQ=new Map();let room=null,DATA=null,BR=null;
 const get=async f=>api.ctx().decodeAudioData(await (await fetch(`${import.meta.env.BASE_URL}samples/singers/${f}`)).arrayBuffer());
 function load(v){if(T[v])return T[v].p;const e=T[v]={ready:null};
  e.p=(async()=>{DATA||=(await import('./singers.json')).default;BR||=Promise.all(DATA.breath.map(b=>get(b.file)));const L=await Promise.all(DATA[v].map(async d=>{const b=await get(d.file),k=b.sampleRate/44100;return {...d,x:b.getChannelData(0),sr:b.sampleRate,marks:k===1?d.marks:d.marks.map(q=>q*k),per:k===1?d.per:d.per.map(q=>q*k)}}));e.breath=await BR;e.ready=L})().catch(x=>{delete T[v];BR=null;throw x});return e.p}
 /* a small room, so the voices do not stand inside the listener's head; the second singer a little further back and to the side */
 function bus(v,dest){const ac=api.ctx();if(!room){const n=Math.round(.75*ac.sampleRate),b=ac.createBuffer(2,n,ac.sampleRate),r=rand(3);for(let c=0;c<2;c++){const d=b.getChannelData(c);let lo=0,hp=0,e=0;for(let i=Math.round(.018*ac.sampleRate);i<n;i++){const x=(r()*2-1)*Math.exp(-i/ac.sampleRate/.15);lo+=.42*(x-lo);hp+=.035*(lo-hp);d[i]=lo-hp;e+=d[i]**2}for(let i=0;i<n;i++)d[i]/=Math.sqrt(e)}room=b}
  /* one place on the stage per singer and mixer channel */
  const M=EQ.get(dest)||EQ.set(dest,{}).get(dest);if(M[v])return M[v];const i=ac.createGain(),p=ac.createStereoPanner(),c=ac.createConvolver(),w=ac.createGain(),two=/2$/.test(v);i.gain.value=two?.6:1;p.pan.value=two?.3:-.1;c.normalize=false;c.buffer=room;w.gain.value=.2;i.connect(p);p.connect(dest);p.connect(c);c.connect(w);w.connect(dest);return M[v]=i}
 /* sing one phrase: notes in seconds of the song, when = the moment its first note starts, from = how far into it to begin */
 function sing(v,notes,when,rate,dest,{from=0,air=9,gain=1}={}){const e=T[v];if(!e?.ready){load(v).catch(()=>{});return false}
  const ac=api.ctx(),i=bus(v,dest),N=rate===1?notes:notes.map(z=>({...z,t:z.t/rate,d:z.d/rate,gap:z.gap&&z.gap/rate})),seed=Math.round(notes[0].t*1000)+(/2$/.test(v)?7:1),x=phrase(N,e.ready,ac.sampleRate,seed),b=ac.createBuffer(1,x.length,ac.sampleRate);b.copyToChannel(x,0);
  const go=(buf,t,o,g,r=1)=>{const s=ac.createBufferSource(),k=ac.createGain();s.buffer=buf;s.playbackRate.value=r;k.gain.value=g;s.connect(k);k.connect(i);s.start(t,o);const h={s,k,t};live.add(h);s.onended=()=>{live.delete(h);k.disconnect()}};
  if(from>=b.duration)return true;const t=Math.max(ac.currentTime+.005,when+from/rate);go(b,t,from/rate,gain);
  /* she takes a breath first, when there is time for one */
  const br=e.breath[seed%e.breath.length],r=/2$/.test(v)?1.07:1,room=br.duration/r+.03;if(!from&&air/rate>.33&&when-room>ac.currentTime){const cut=Math.max(0,room-air/rate+.02);go(br,when-room+cut,cut*r,gain*.035*(/2$/.test(v)?.8:1),r)}
  return true}
 function stop(){const ac=api.ctx();if(!ac)return;for(const h of live){try{h.k.gain.setTargetAtTime(0,ac.currentTime,.015);h.s.stop(ac.currentTime+.08)}catch(x){}}live.clear()}
 return {load,sing,stop,ready:v=>!!T[v]?.ready,playing:()=>live.size}}
