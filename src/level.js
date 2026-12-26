// One normal level for everything that is recorded (Dary, Dec 27: "volymen på inspelat är väldigt låg. Du måste hitta en gemensam normal nivå"):
// a take, a song from a file, its split tracks and your own vocals are played as loud as the app's band. The files themselves are never changed.
export const NORMAL=-16; /* dB, the band's own level: loudness of the parts that sound, silence not counted */
/* how loud a recording is while it sounds, and its highest peak. ch: its channels */
export function loudness(ch,sr){const n=Math.max(1,Math.round(.4*sr)),e=[],len=ch[0].length,step=Math.max(1,Math.floor(sr/11025));let pk=0;
 for(let i=0;i<len;i+=n){let s=0,c=0;for(const d of ch)for(let j=i,z=Math.min(len,i+n);j<z;j+=step){const v=d[j];s+=v*v;c++;const a=v<0?-v:v;if(a>pk)pk=a}if(c)e.push(s/c)}
 const top=[...e].sort((a,b)=>a-b)[Math.floor(e.length*.95)]||0,on=e.filter(v=>v>top*.05);return {db:10*Math.log10(on.reduce((a,b)=>a+b,0)/(on.length||1)+1e-12),peak:pk}}
/* the gain that brings it to the normal level. Never so much that its peaks go over full scale, and never more than 30 dB (that would be noise) */
export function normGain(ch,sr,to=NORMAL){const {db,peak}=loudness(ch,sr);if(!(peak>1e-4)||db<-70)return 1;return +Math.max(.25,Math.min(32,10**((to-db)/20),Math.max(1,.97/peak))).toFixed(3)}
const mem=new WeakMap();
export function bufGain(b,to=NORMAL){if(!b)return 1;let m=mem.get(b);if(!m)mem.set(b,m={});return m[to]??=normGain(Array.from({length:b.numberOfChannels},(_,c)=>b.getChannelData(c)),b.sampleRate,to)}
