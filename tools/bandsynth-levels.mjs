// Makes every synth sound a band part can pick (src/bandsynth.js) play about equally loud: renders a short phrase with the real synth
// engines offline, measures its loudness (ffmpeg ebur128) and writes the gain in dB per sound to src/bandsynth-levels.json.
// Run after changing a synth's presets or its DSP:  node tools/bandsynth-levels.mjs
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';import {register} from 'node:module';
import {makeEngine,wav} from './synth-audit/engine.mjs';
globalThis.window=globalThis.window||{};globalThis.document=globalThis.document||{getElementById:()=>null,addEventListener(){}};
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){if(s.endsWith('.css'))return {url:'data:text/javascript,',shortCircuit:true};return n(s,c)}
export async function load(u,c,n){if(u.endsWith('.json')){const fs=await import('node:fs');return {format:'module',source:'export default '+fs.readFileSync(new URL(u),'utf8'),shortCircuit:true}}return n(u,c)}`));
const {CATALOG}=await import('../src/bandsynth.js'),{ICON_SOUNDS}=await import('../src/iconic.js');
const TARGET=+(process.argv[2]||-24); /* LUFS of the phrase at the part's input */
const PH={bass:[[33],[33],[40],[36]],lead:[[69],[72],[76],[74]],pad:[[57,60,64],[53,57,60],[60,64,67],[55,59,62]]};
const icon=new URL('../src/iconic.js',import.meta.url),tmp=path.join(os.tmpdir(),'bandsynth-level.wav'),out={},kinds={};
for(const [v,s] of CATALOG){const ph=PH[s.g]||PH.pad,p=s.patch();if(!p)throw new Error('no patch: '+v);const len=s.g==='bass'?.45:s.g==='lead'?.6:1.2;
 if(p.lhzSync!=null){p.lhz=2;delete p.lhzSync}if(ph===PH.pad)Object.assign(p,{mode:2,glide:0});
 const on=(p.on||[]).map((x,i)=>x?i:-1).filter(i=>i>=0),m=on.reduce((a,i)=>p.l[i]>p.l[a]?i:a,on[0]??0),oct=on.length&&p.r?.[m]===1?12:0;
 const e=makeEngine({voices:8,file:ICON_SOUNDS[s.kind]?icon:undefined});e.set({...p,bend:0,modw:0});let id=0;const ev=[];
 for(let r=0;r<2;r++)ph.forEach((ns,i)=>ns.forEach(n=>{const k=++id,t=.05+(r*4+i)*len;ev.push({on:1,t,n:n+oct,v:.7*(ns.length>2?.75:1),id:k},{on:0,t:t+len*.9,id:k})}));e.ev(ev);
 const {L,R}=e.render(8*len+.3);let pk=0,bad=0;for(const x of L){if(!Number.isFinite(x))bad++;pk=Math.max(pk,Math.abs(x))}if(bad)throw new Error('NaN in '+v);
 const g0=.5/Math.max(pk,1e-6);wav(tmp,[L.map(x=>x*g0),R.map(x=>x*g0)]);
 const l=+(/I:\s+(-?[\d.]+) LUFS\s+Threshold/.exec(spawnSync('ffmpeg',['-nostats','-i',tmp,'-af','ebur128','-f','null','-'],{encoding:'utf8'}).stderr)||[])[1]-20*Math.log10(g0);
 out[v]=Math.round(Math.min(TARGET-l,-6-20*Math.log10(pk))*10)/10; /* plucks: never above -6 dBFS peak */ (kinds['*'+s.kind]=kinds['*'+s.kind]||[]).push(out[v]);console.log(v.padEnd(44),s.g.padEnd(6),'loudness',l.toFixed(1),'gain',out[v],'peak after',(20*Math.log10(pk)+out[v]).toFixed(1))}
for(const [k,a] of Object.entries(kinds))out[k]=Math.round(a.reduce((x,y)=>x+y,0)/a.length*10)/10; /* your own saved sounds: the average of that synth */
fs.writeFileSync(new URL('../src/bandsynth-levels.json',import.meta.url),JSON.stringify(out,null,1)+'\n');fs.rmSync(tmp,{force:true});
