// Notes read from a recording (src/wellplayed.js): a made-up performance with stray sounds, missed notes and a drifting tempo must come back as
// the notes that were played, on the beat. No sound files or listening model needed.
import fs from 'node:fs';import {fromHeard,drums,beatGrid,timeOf,balance,songChords,SOUND,SR,frameTime} from '../src/wellplayed.js';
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
/* a deep snare without a kick under it, and a clicky kick without a snare on it (Dary, Dec 25: we played a kick on every beat) */
{const D=16*2+1,x=new Float32Array(D*SR),K=[],Sn=[],B=Array.from({length:16*4+4},(_,k)=>.4+k*.5);
 for(let b=0;b<16;b++){for(const k of [0,.5,1.5]){K.push(B[b*4]+k*.5);put(x,B[b*4]+k*.5,.1,s=>(.8*Math.sin(2*Math.PI*58*s)+.12*(rnd()-.5)*Math.exp(-150*s))*Math.exp(-22*s))}
  for(const k of [1,3]){Sn.push(B[b*4+k]);put(x,B[b*4+k],.25,s=>(.75*Math.sin(2*Math.PI*105*s)+.4*Math.sin(2*Math.PI*210*s)+.35*Math.sin(2*Math.PI*480*s)+.7*(rnd()-.5)*2)*Math.exp(-14*s))}}
 const d=drums(x,{beats:B,div:4,bars:16}),k=score(K.map(t=>[t,36]),d),s=score(Sn.map(t=>[t,38]),d);const f=m=>d.filter(n=>n.m===m).length;
 ok('no kick invented under a deep snare',k[0]>=.95&&f(36)<=K.length*1.05,`${f(36)} of ${K.length}`);ok('no snare invented on a kick',s[0]>=.95&&f(38)<=Sn.length*1.05,`${f(38)} of ${Sn.length}`);
 const r=m=>d.find(n=>n.m===m)?.r||0;ok('short drums stay short',r(36)>.05&&r(36)<.2&&r(38)>.08&&r(38)<.3,`${r(36)} / ${r(38)} s`)}
/* a picked chord: one string at a time, the strings of the wrong chord never ringing on (Dary, Dec 25: "det ska inte vara strumming utan en sträng i taget") */
{const g=mk(),b0=mk(),t0=[],PAT=[0,2,1,2,0,2,1,2],at=beat,barOf=t=>{let b=0;while(b<BARS&&beat(b*4+4)<=t)b++;return b};for(let b=0;b<BARS;b++){const [r,,c]=CH[b%4];for(let k=0;k<8;k++){const t=at(b*4+k/2),m=c[PAT[k]];t0.push([t,m]);heard(g,m,t,.8,.8+.1*rnd());for(const o of c)if(o!==m)heard(g,o,t,.2,.3+.2*rnd(),.4);heard(b0,r,t,.2,.9)}
  if(b%5===2){heard(g,CH[(b+1)%4][2][1]+1,at(b*4+1.5),.5,.7);heard(g,50,at(b*4+3),.4,.75)}} /* now and then another instrument */
 const au={drums:audio.drums,bass:audio.bass,other:audio.guitar},n=fromHeard({audio:au,heard:{bass:b0,other:g},A,dur}).parts.other.sort((x,y)=>x.t-y.t),s=score(t0,n);
 ok('picked chord: right string, one at a time',s[0]>=.95&&s[1]>=.95&&n.every((x,i)=>!i||x.t-n[i-1].t>.1),pc(s));
 {const g2={fr:g.fr.slice(),on:g.on.slice()},ml=[];for(let b=0;b<4;b++)[[0,76],[1.5,74],[2.5,72],[3.5,71]].forEach(([k,m])=>{const t=at(b*4+k);ml.push([t,m]);heard(g2,m,t,.45,.8,.6)}); /* a melody over the first four bars of the picked chords */
  const mk2=h=>fromHeard({audio:au,heard:{bass:b0,other:h},A,dur}),Y=mk2(g2),q=score(ml,Y.parts.lead||[]),z=score(t0,Y.parts.other);
  ok('melody over picked chords: its own part, the chords untouched',q[0]>=.8&&q[1]>=.9&&z[0]>=.95,pc(q)+', chords '+pc(z));ok('no melody where there is none',!mk2(g).parts.lead)}
 ok('no string rings into the next chord',n.every(x=>{const b=barOf(x.t+x.d-.03);return b>=BARS||b<=barOf(x.t+.05)||CH[b%4][2].some(m=>m%12===x.m%12)}))}
/* voices and organ only (Dary, Dec 25, "Osa-Aikatyötön"): the pace is found without drums, and held keys that tremble come back as held chords */
{const og=mk(),x=new Float32Array(Math.ceil(dur*SR)),gt=audio.guitar;for(let b=0;b<BARS;b++){const c=CH[b%4][2];for(const m of c){for(let k=0;k<8;k++)heard(og,m,beat(b*4+k/2)+(rnd()-.5)*.05,.2,.5+.3*rnd());put(x,beat(b*4),beat(b*4+4)-beat(b*4),s=>.08*Math.min(1,s*30)*(1+.2*Math.sin(2*Math.PI*6*s))*Math.sin(2*Math.PI*440*2**((m-69)/12)*s))}}
 const A2=analyze({other:half(x),guitar:half(gt),mix:half(x.map((v,i)=>v+gt[i]))});ok('pace without drums',Math.abs(A2.bpm-A.bpm)<1.5,`${A2.bpm} (with drums ${A.bpm})`);
 const o=fromHeard({audio:{other:x,guitar:gt},heard:{other:og,guitar:H.guitar},A,dur}).parts.other,d=o.map(n=>n.d).sort((a,b)=>a-b);ok('held organ chords are held',o.held&&o.length<=BARS*3*1.4&&d[d.length>>1]>1.2,`${o.length} notes, median ${d[d.length>>1]?.toFixed(2)} s`)}
{const T=JSON.parse(fs.readFileSync(new URL('../src/guitartune.json',import.meta.url),'utf8'));ok('guitar tuning table covers every note',['black','green'].every(g=>['mf1','f1','mf2','p1'].every(k=>T[g][k].length===47&&T[g][k].every(c=>Math.abs(c)<30))))}
/* a song that rests on an organ and two singers: click, held chords, both melodies, phrases that breathe (held.js, duet.js, singer.js; Dary, Dec 25) */
{const {heldSong,stands}=await import('../src/held.js'),{duo,sung}=await import('../src/duet.js'),{phrase,phrases}=await import('../src/singer.js');const P=60/118,D=16*4*P+1,o=new Float32Array(D*SR),v=new Float32Array(D*SR),hz=m=>440*2**((m-69)/12);
 const org=[[48,55,64],[45,52,60],[53,57,60],[55,59,62]],UP=[[72,4],[71,2],[69,2],[69,4],[67,3],[0,1]].map(([m,d])=>[m&&m-7,d]),want=[];
 const tone=(x,t,d,m,a,H,vib=0)=>{const i0=Math.round(t*SR);for(let i=0;i<d*SR&&i0+i<x.length;i++){const s=i/SR,e=Math.min(1,s/.05,(d-s)/.05),ph=2*Math.PI*hz(m)*s+vib*Math.sin(2*Math.PI*5*s);let y=0;H.forEach((h,k)=>y+=h*Math.sin((k+1)*ph));x[i0+i]+=a*e*y}};
 for(let b=0;b<16;b++)for(const m of org[b%4])tone(o,b*4*P,4*P,m,.05,[1,.5,.25,.1],.4);for(let i=0;i<o.length;i++)o[i]=o[i]*(1+.15*Math.sin(2*Math.PI*6*i/SR))+.004*(rnd()-.5);
 for(let r=0,t=0;r<4;r++)for(const [m,d] of UP){if(m){want.push([t,m]);tone(v,t,d*P-.03,m,.06,[1,.7,.5,.4,.3,.2,.1],.06);tone(v,t,d*P-.03,m-(m===60?3:4),.05,[1,.7,.5,.4,.3,.2,.1],.05)}t+=d*P}
 const S={other:half(o),vocals:half(v),mix:half(o.map((x,i)=>x+v[i]))},A=analyze(S),Du=await duo(v),X=heldSong({audio:{other:o,vocals:v},A,dur:D,sing:G=>sung(Du,G)});
 ok('organ stands still, a picked guitar does not',stands(o)&&!stands(audio.guitar));ok('steady click without drums',X.steady&&(Math.abs(X.bpm-118)<.3||Math.abs(X.bpm-59)<.3||Math.abs(X.bpm-236)<.3),String(X.bpm));
 const hs=X.parts.other,tt=[];for(let b=0;b<16;b++)for(const m of org[b%4])tt.push([b,m]);const at=(t,m,L)=>L.some(n=>n.m===m&&n.t<=t&&n.t+n.d>=t),hit=tt.filter(([b,m])=>at((b*4+2)*P,m,hs)).length/tt.length;let ex=0,tot=0;for(let b=0;b<16;b++)for(let m=40;m<80;m++)if(at((b*4+2)*P,m,hs)){tot++;if(!org[b%4].includes(m))ex++}
 ok('held chords: found / not invented',hit>=.9&&ex/tot<=.1,`${(hit*100).toFixed(0)} % / ${(100-100*ex/tot).toFixed(0)} %`);
 const U=X.parts.voice1,L=X.parts.voice2,f=want.filter(([t,m])=>at(t+.4,m,U)).length/want.length;ok('melody of the upper singer',f>=.9,(f*100).toFixed(0)+' %');const st=new Set(U.map(n=>n.t));ok('the second singer starts with the first',L.length>8&&L.every(n=>st.has(n.t)),L.length+' notes');
 const ph=phrases(U);ok('phrases end and breathe',ph.length>=4&&ph.every((p,i)=>!i||p[0].t-ph[i-1].at(-1).t-ph[i-1].at(-1).d>=.3)&&ph.every(p=>p.at(-1).t+p.at(-1).d-p[0].t<9),ph.length+' phrases');
 const per=SR/hz(60),T={x:Float32Array.from({length:SR*2},(_,i)=>.3*Math.cos(2*Math.PI*i/per)),sr:SR,hz:hz(60),level:.21,on:0,a:.2,z:1.8,marks:Array.from({length:460},(_,k)=>Math.round((k+2)*per)),per:Array(460).fill(per),amp:Array(460).fill(.21)},y=phrase([{t:3,d:.8,m:62,v:.72},{t:3.8,d:.8,m:65,v:.72,leg:1}],[T,T],SR);
 const pit=(a,b)=>{let z=0;for(let i=Math.round(a*SR);i<b*SR;i++)if(y[i-1]<0&&y[i]>=0)z++;return z/(b-a)};ok('a phrase is sung in tune, without a hole',Math.abs(12*Math.log2(pit(.2,.7)/hz(62)))<.5&&Math.abs(12*Math.log2(pit(1,1.5)/hz(65)))<.5&&Math.max(...y.slice(.79*SR,.83*SR))>.05,`${pit(.2,.7).toFixed(0)} and ${pit(1,1.5).toFixed(0)} Hz`)}
ok('silence gives nothing',(()=>{const z=new Float32Array(SR*8);const r=fromHeard({audio:{drums:z},heard:{},A:{bpm:120,d0:0,key:0,minor:false,chords:[]},dur:8});return !r.parts.drums.length})());
console.log(bad?`wellplayed-check: ${bad} failed`:'wellplayed-check ok');process.exit(bad?1:0);
