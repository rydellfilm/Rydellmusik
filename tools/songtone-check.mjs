// A part of a WAV song takes the tone and level of its own track (src/songtone.js): the measuring and the sums behind it, without a browser.
import {FC,trackBands,liveBands,solve} from '../src/songtone.js';
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(`${c?'✓':'✗'} ${n} ${x}`)},db=x=>10*Math.log10(x);
const sr=44100,L=sr*3,tone=(f,a)=>Float32Array.from({length:L},(_,i)=>a*Math.sin(2*Math.PI*f*i/sr));
const sum=B=>{const o=new Float64Array(FC.length);for(let i=5*FC.length;i<25*FC.length;i++)o[i%FC.length]+=B[i];return o};
for(const f of [84,670,5360]){const s=sum(await trackBands([tone(f,.3)],sr));ok(`${f} Hz is heard in its own band`,s.indexOf(Math.max(...s))===FC.indexOf(f))}
{const a=sum(await trackBands([tone(670,.3)],sr)),b=sum(await trackBands([tone(670,.15)],sr));ok('half as strong is 6 dB less',Math.abs(db(a[4]/b[4])-6.02)<.1)}
{const x=tone(670,.3),y=x.map(v=>-v),s=sum(await trackBands([x,y],sr));ok('left and right are added as the app adds them',s[4]<1e-12)}
{const spec=new Float32Array(2048).fill(-200);spec[Math.round(1340*4096/48000)]=-20;const b=liveBands(spec,48000);ok('the playing part is read in the same bands',b.indexOf(Math.max(...b))===FC.indexOf(1340)&&Math.abs(db(b[5])+20)<.1)}
const O=[1,1,1,1,1,1,1,1,1],same=solve(O,O);ok('same sound: nothing is changed',same.eq.every(x=>Math.abs(x)<.05)&&Math.abs(same.lv)<.05);
{const s=solve(O,O.map(x=>x*4));ok('only softer: only the level is raised',s.eq.every(x=>Math.abs(x)<.05)&&Math.abs(s.lv-6)<.1,s.lv+' dB')}
{const s=solve([1,1,1,1,1,1,100,1,1],O);ok('a shrill instrument is made softer there',s.eq[6]-s.eq[4]<-8,(s.eq[6]-s.eq[4]).toFixed(1)+' dB against the rest')}
{const s=solve([1e-9,1,1,1,1,1,1,1,1e-9],O);ok('a band the instrument does not have is left alone',s.eq[0]===0&&s.eq[8]===0)}
{const s=solve([1,1e4,1,1e4,1,1,1,1,1],[1e4,1,1e4,1,1,1,1,1,1]);ok('no cliffs, never more than the limits',s.eq.every((x,i)=>x>=-18&&x<=9&&(!i||Math.abs(x-s.eq[i-1])<=14.1)))}
ok('silence gives nothing',solve(O.map(()=>0),O)===null&&solve(O,O.map(()=>0))===null);
console.log(bad?`songtone-check: ${bad} failed`:'songtone-check ok');process.exit(bad?1:0);
