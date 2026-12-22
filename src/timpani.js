// Timpani: real recordings only (Versilian Community Sample Library, CC0).
// Hits: "Timpani 2" (nine drums, three strengths: soft v2, medium v3, loud v5).
// Rolls: "Timpani 1" rolls (five drums, a soft and a loud roll each), the same recordings as VSCO 2 CE's timpani rolls.
// Pitches were measured from the recordings (principal mode, tools: /tmp/scr/tpitch.py, see docs/sound-audit.md 20 Dec):
// the hits sound about a semitone below the keys written in the VCSL sfz, so the measured pitch is used, not the sfz key.
// A timpanist tunes each drum to the note it needs; here the nearest drum is retuned by at most about two semitones.
const HOSTS=['https://smpldsnds.github.io/sgossner-vcsl/','https://raw.githubusercontent.com/smpldsnds/sgossner-vcsl/main/'];
const DIR='Membranophones/Struck Membranophones/';
const enc=p=>p.split('/').map(encodeURIComponent).join('/');
const EXT=(()=>{try{return new Audio().canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'m4a'}catch(e){return 'm4a'}})();
const HITS=[['1B',38.64],['1C',39.98],['7B',42.78],['7A',43.75],['3A',46.15],['3B',48.06],['3C',50.03],['4A',53.31],['5B',57.02]];
const LAY=['v2','v3','v5']; // soft, medium, loud
const ROLLS=[[1,41.72,'v3','v5'],[2,47.65,'v3','v5'],[3,49.13,'v3','v5'],[4,52.07,'v3','v5'],[5,54.99,'v2','v4']];
export const TIMP_LO=38,TIMP_HI=58; // the range of a set of timpani (D2 to Bb3); other notes are folded into it

export function initTimpani({ctx}){
 const H={},R={};let hitLoad=null;
 async function fetchBuf(path,keep){const ac=ctx();for(let k=0;k<3;k++){for(const h of HOSTS){try{const r=await fetch(h+enc(DIR+path)+'.'+EXT);if(!r.ok)continue;const b=await ac.decodeAudioData(await r.arrayBuffer());return trim(ac,b,keep)}catch(e){}}await new Promise(z=>setTimeout(z,1200))}return null}
 /* the recordings ring for 10 s or more (rolls 17-29 s): keep only what is played, with a soft fade at the cut, so the decoded set stays small */
 function trim(ac,b,keep){const n=Math.min(b.length,Math.floor(keep*b.sampleRate)),o=ac.createBuffer(b.numberOfChannels,n,b.sampleRate),F=Math.floor(.4*b.sampleRate);let pk=0;
  for(let c=0;c<b.numberOfChannels;c++){const s=b.getChannelData(c),d=o.getChannelData(c);for(let i=0;i<n;i++){let v=s[i];if(i>n-F)v*=(n-i)/F;d[i]=v;const a=Math.abs(v);if(a>pk)pk=a}}
  o.norm=pk>0?.5/pk:1;return o}
 function loadHits(){if(hitLoad||!ctx())return hitLoad; /* medium strength first on every drum, then soft and loud */
  hitLoad=(async()=>{for(const lay of [1,0,2])await Promise.all(HITS.map(async([n],i)=>{const b=await fetchBuf(`Timpani 2/Hit/Timpani${n}_hit_${LAY[lay]}_rr1_main`,3.6);if(b)(H[i]||(H[i]={}))[lay]=b}))})();return hitLoad}
 function loadRolls(){if(R.p||!ctx())return R.p;R.p=Promise.all(ROLLS.map(async([n,,a,b],i)=>{const [x,y]=await Promise.all([a,b].map(v=>fetchBuf(`Timpani 1/Roll/Timpani${n}_Roll_${v}_rr1_Sum`,9)));R[i]={soft:x,loud:y}}));return R.p}
 const fold=m=>{while(m>TIMP_HI)m-=12;while(m<TIMP_LO)m+=12;return m};
 function nearest(list,m,has){let j=-1;list.forEach((x,i)=>{if(has(i)&&(j<0||Math.abs(x[1]-m)<Math.abs(list[j][1]-m)))j=i});return j}
 /* one stroke: the drum nearest the note, the strength picked by velocity (a soft stroke is darker, not just quieter) */
 function hit(t,m,v,dest,o={}){loadHits();const ac=ctx();if(!ac||!dest)return null;m=fold(m);const j=nearest(HITS,m,i=>!!H[i]);if(j<0)return null;
  const want=v<.42?0:v<.78?1:2,b=H[j][want]||H[j][1]||H[j][0]||H[j][2];if(!b)return null;
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.detune.value=(m-HITS[j][1])*100+(Math.random()-.5)*6;
  const lvl=b.norm*(o.gain??1)*(.18+.82*Math.max(0,Math.min(1,v)))**1.4;g.gain.setValueAtTime(lvl,t);
  const ring=o.dur!=null?Math.max(.35,o.dur):null; /* a held note rings; a short one is damped by the hand, as timpanists do */
  if(ring!=null&&ring<3)g.gain.setTargetAtTime(0,t+ring,.18);
  s.connect(g);g.connect(dest);s.start(t);s.stop(t+(ring!=null&&ring<3?ring+1.2:3.6));
  return {off(t2){g.gain.cancelScheduledValues(t2);g.gain.setTargetAtTime(0,t2,.15)}}}
 /* a real roll: the roll recording, swelled from v0 to v1 over dur seconds; the player ends it with a stroke (call hit at the end) */
 function roll(t,m,dur,v0,v1,dest,o={}){loadRolls();const ac=ctx();if(!ac||!dest)return null;m=fold(m);const j=nearest(ROLLS,m,i=>!!(R[i]&&(R[i].soft||R[i].loud)));
  if(j<0){/* rolls still loading: single strokes instead, the way a roll is written out, never a synth */const n=Math.max(2,Math.round(dur/.09));for(let k=0;k<n;k++)hit(t+k*dur/n,m,v0+(v1-v0)*k/n*.9,dest,{dur:.12,gain:o.gain});return null}
  const loud=Math.max(v0,v1)>=.72,b=(loud?R[j].loud:R[j].soft)||R[j].soft||R[j].loud,s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.detune.value=(m-ROLLS[j][1])*100;
  const L=b.norm*(o.gain??1)*.9,a=x=>L*(.15+.85*Math.max(0,Math.min(1,x)))**1.4,off=.4+Math.random()*1.5,len=Math.min(dur,b.duration-off-.3);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a(v0),t+.05);g.gain.linearRampToValueAtTime(a(v1),t+len);g.gain.setTargetAtTime(0,t+len,o.cut?.03:.25);
  s.connect(g);g.connect(dest);s.start(t,off);s.stop(t+len+(o.cut?.3:1.5));
  return {off(t2){g.gain.cancelScheduledValues(t2);g.gain.setTargetAtTime(0,t2,.12)}}}
 return {hit,roll,load(){loadHits()},loadRolls,ready:()=>Object.keys(H).length>=HITS.length,fold}}
