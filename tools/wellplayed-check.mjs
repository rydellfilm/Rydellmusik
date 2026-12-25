// Notes read from a recording (src/wellplayed.js): a made-up performance with stray sounds, missed notes and a drifting tempo must come back as
// the notes that were played, on the beat. No sound files or listening model needed.
import fs from 'node:fs';import {fromHeard,beatGrid,timeOf,balance,songChords,SOUND,SR,frameTime} from '../src/wellplayed.js';
import {analyze} from '../src/analyze.js';
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(`${c?'✓':'✗'} ${n} ${x}`)};
let seed=7;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
const BARS=16,dur=0.4+BARS*2.03,beat=k=>.4+k*.5*(1+.0009*k/4),CH=[[45,'Am',[57,60,64]],[41,'F',[53,57,60]],[48,'C',[55,60,64]],[43,'G',[55,59,62]]];
const N=Math.floor(dur*86),mk=()=>({fr:new Float32Array(N*88),on:new Float32Array(N*88)}),H={bass:mk(),guitar:mk()},truth={bass:[],guitar:[]};
const F=t=>{const s=t*SR,w=Math.floor(s/36164);return w*142+Math.min(141,Math.round((s-w*36164)/256))};
const heard=(h,m,t,d,o,f=.8)=>{const a=F(t),b=Math.min(N-1,F(t+d));for(let i=a;i<=b;i++)h.fr[i*88+m-21]=Math.max(h.fr[i*88+m-21],f);for(const [k,g] of [[-1,.5],[0,1],[1,.5]])if(a+k>=0&&a+k<N)h.on[(a+k)*88+m-21]=Math.max(h.on[(a+k)*88+m-21],o*g)};
const audio={drums:new Float32Array(Math.ceil(dur*SR)),bass:new Float32Array(Math.ceil(dur*SR)),guitar:new Float32Array(Math.ceil(dur*SR))},dt={36:[],38:[],42:[]};
const put=(x,t,len,f)=>{const a=Math.round(t*SR);for(let i=0;i<len*SR&&a+i<x.length;i++)if(a+i>=0)x[a+i]+=f(i/SR)};
for(let b=0;b<BARS;b++){const [r,,c]=CH[b%4];
 for(let k=0;k<8;k++){const t=beat(b*4+k/2)+(rnd()-.5)*.016,d=.2;truth.bass.push([t,r]);if(!(b===5&&k===3))heard(H.bass,r,t,d,.8+.15*rnd());put(audio.bass,t,d,s=>.3*Math.sin(2*Math.PI*440*2**((r-69)/12)*s)*Math.exp(-4*s));
  dt[42].push(beat(b*4+k/2));put(audio.drums,beat(b*4+k/2),.05,s=>.12*(rnd()-.5)*2*Math.exp(-60*s)*(Math.round(s*SR)%2?1:-1))}
 for(const k of [0,2]){const t=beat(b*4+k)+(rnd()-.5)*.016;for(const m of c){truth.guitar.push([t,m]);heard(H.guitar,m,t,.9,.75+.2*rnd());put(audio.guitar,t,.9,s=>.08*Math.sin(2*Math.PI*440*2**((m-69)/12)*s)*Math.exp(-2*s))}}
 for(const k of [0,2]){dt[36].push(beat(b*4+k));put(audio.drums,beat(b*4+k),.25,s=>.8*Math.sin(2*Math.PI*(50*s+4*(1-Math.exp(-30*s))))*Math.exp(-14*s))}
 for(const k of [1,3]){dt[38].push(beat(b*4+k));put(audio.drums,beat(b*4+k),.2,s=>(.5*Math.sin(2*Math.PI*200*s)+.6*(rnd()-.5)*2+.35*Math.sin(2*Math.PI*480*s))*Math.exp(-20*s))}}
let stray=0;for(let i=0;i<160;i++){const h=rnd()<.5?H.bass:H.guitar;heard(h,Math.round(30+rnd()*(h===H.bass?28:50)),rnd()*(dur-1),.06+rnd()*.1,.3+.22*rnd(),.4);stray++} /* rattle and overtones the listener half believes in */
const half=x=>{const o=new Float32Array(x.length>>1);for(let i=0;i<o.length;i++)o[i]=(x[2*i]+x[2*i+1])/2;return o},A=analyze({drums:half(audio.drums),bass:half(audio.bass),other:half(audio.guitar)});
const X=fromHeard({audio,heard:H,A,dur});
const score=(T,G,tol=.05)=>{const u=new Set();let tp=0;for(const [t,m] of T){const i=G.findIndex((g,j)=>!u.has(j)&&g.m===m&&Math.abs(g.t-t)<tol);if(i>=0){u.add(i);tp++}}return [tp/T.length,tp/(G.length||1)]};
const pc=a=>a.map(x=>Math.round(x*100)+' %').join(' / ');
for(const k of ['bass','guitar']){const s=score(truth[k],X.parts[k]);ok(`${k}: found / not invented`,s[0]>=.97&&s[1]>=.95,pc(s))}
for(const [m,n] of [[36,'kick'],[38,'snare'],[42,'hi-hat']]){const s=score(dt[m].map(t=>[t,m]),X.parts.drums.map(d=>({...d,m:d.m>=42?42:d.m})).filter(d=>d.m===m));ok(`${n}: found / not invented`,s[0]>=.9&&s[1]>=.9,pc(s))}
ok('follows a drifting tempo',[0,8,20,33,47,60].every(k=>X.beats.some(t=>Math.abs(t-beat(k))<.03)),`beat 57 at ${beat(56).toFixed(3)} s`);
const names='C C# D Eb E F F# G Ab A Bb B'.split(' '),got=X.chords.slice(0,BARS).map(c=>c?names[c.root]+(/^min/.test(c.q)?'m':''):'-');ok('chords bar by bar',got.filter((c,i)=>c===CH[i%4][1]).length>=BARS-1,got.slice(0,8).join(' '));
{const g=X.parts.guitar,by={};g.forEach(n=>(by[Math.round(n.t/.12)]||=[]).push(n.t));ok('strings of one stroke start together',Object.values(by).every(a=>Math.max(...a)-Math.min(...a)<.001));
 const off=[...g,...X.parts.drums].map(n=>{const i=X.beats.findLastIndex(b=>b<=n.t+.03),f=(n.t-X.beats[i])/(X.beats[i+1]-X.beats[i])*4;return Math.abs(f-Math.round(f))*125});ok('guitar and drums close to the beat',Math.max(...off)<20,Math.max(...off).toFixed(0)+' ms at most')}
ok('straight beat, not triplets',X.div===4);ok('chords for the song file',songChords(X).length>=BARS-1);
ok('every part has notes in time order',Object.values(X.parts).every(p=>p.every((n,i)=>n.t>=0&&n.d>0&&n.v>0&&n.v<=1&&(!i||n.t>=p[i-1].t-.2))));
ok('balance within the volume range',Object.values(balance(audio,X.parts)).every(v=>v>=50&&v<=250));
const main=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');for(const n of Object.values(SOUND))if(!main.includes(`'${n}':{`))ok('instrument exists in the app: '+n,false);
ok('silence gives nothing',(()=>{const z=new Float32Array(SR*8);const r=fromHeard({audio:{drums:z},heard:{},A:{bpm:120,d0:0,key:0,minor:false,chords:[]},dur:8});return !r.parts.drums.length})());
console.log(bad?`wellplayed-check: ${bad} failed`:'wellplayed-check ok');process.exit(bad?1:0);
