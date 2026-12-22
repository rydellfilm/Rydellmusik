// Guitar tuner check (src/pitch.js): exact on made-up strings, right string and octave on the app's own recorded guitar and bass.
// Usage: node tools/tuner-check.mjs   Exit code 1 on failure. The recordings need ffmpeg and are skipped without it.
import {spawnSync} from 'node:child_process';import {readdirSync} from 'node:fs';
import {pitch,target,midi,TUNINGS} from '../src/pitch.js';
let bad=0;const ok=(c,t)=>{console.log((c?'✓ ':'✗ ')+t);if(!c)bad++},hz=m=>440*2**((m-69)/12);
/* a string with weak fundamental, slightly sharp overtones, decay, hum-level noise */
const str=(f,sr,n=8192)=>{const x=new Float32Array(n),a=[.35,1,.7,.5,.3,.2,.12,.08];for(let i=0;i<n;i++){const t=i/sr;for(let h=1;h<=8;h++)x[i]+=.1*a[h-1]*Math.exp(-t*(1+h*.6))*Math.sin(2*Math.PI*f*h*t+h*h);x[i]+=.002*(Math.random()*2-1)}return x};
for(const sr of [44100,48000]){let w=0;for(const m of [28,33,38,39,40,43,45,50,55,59,64,76])for(const c of [-45,-20,-3,0,3,20,45]){const f=hz(m+c/100),r=pitch(str(f,sr),sr,28);w=Math.max(w,r.f?Math.abs(midi(r.f)-midi(f))*100:999)}ok(w<1,`made-up strings at ${sr} Hz: largest error ${w.toFixed(2)} cents`)}
ok(!pitch(new Float32Array(8192),48000).f,'silence shows nothing');{const x=new Float32Array(8192).map(()=>.1*(Math.random()*2-1));ok(!pitch(x,48000).f,'noise shows nothing')}
const std=TUNINGS[0][2];ok(target(hz(40)*.97,std).i===0&&target(hz(63.8),std).i===5&&target(hz(45),std,0).cents>499,'finds the nearest string, or keeps the one picked by hand');
if(spawnSync('ffmpeg',['-version']).status!==0)console.log('- recorded strings skipped: no ffmpeg');
else for(const [dir,ms] of [['gtrclean',[40,45,50,55,59,64]],['gtrcrunch',[40,45,50,55,59,64]],['bassfinger',[28,33,38,43]]]){let n=0,hit=0;const off=[],seen=new Set();
 for(const f of readdirSync(new URL(`../public/samples/${dir}/`,import.meta.url))){const m=+f.match(/^m(\d+)_/)?.[1];if(!ms.includes(m)||/_(p|st)_/.test(f)&&dir==='bassfinger')continue;
  const r=spawnSync('ffmpeg',['-v','error','-i',new URL(`../public/samples/${dir}/${f}`,import.meta.url).pathname,'-ac','1','-ar','48000','-f','f32le','-'],{maxBuffer:1<<28}).stdout,x=new Float32Array(r.buffer.slice(r.byteOffset,r.byteOffset+(r.length&~3)));
  for(let i=7200;i+8192<=Math.min(x.length,72000);i+=2880){const p=pitch(x.subarray(i,i+8192),48000,28);if(!p.f)continue;n++;seen.add(m);const c=(midi(p.f)-m)*100;if(Math.abs(c)<50){hit++;off.push(c)}else console.log('   ',f,(i/48000).toFixed(2)+' s',p.f.toFixed(1)+' Hz',c.toFixed(0))}}
 off.sort((a,b)=>a-b);ok(n>20&&seen.size===ms.length&&hit/n>.98&&off[0]>-25&&off.at(-1)<25,`${dir}: ${hit} of ${n} readings on the right string (${off[0]?.toFixed(0)} to ${off.at(-1)?.toFixed(0)} cents)`)}
process.exit(bad?1:0);
