// Offline runner for the keyboard synth worklet (src/vsynth.js PROC), used by the synth audit (docs/sound-audit.md, 20 Dec 2026).
// Runs the exact DSP code outside the browser: render(params, events, seconds) -> {L,R} Float32Arrays at 48 kHz.
import fs from 'node:fs';
const SRC=new URL('../../src/vsynth.js',import.meta.url);
export function loadProc(file=SRC){const t=fs.readFileSync(file,'utf8');const m=t.match(/const PROC=`([\s\S]*?)`;/);if(!m)throw new Error('PROC not found');return m[1]}
export function makeEngine({voices=1,sr=48000,file}={}){
 let Cls=null;const g={sampleRate:sr,currentTime:0};
 const AWP=class{constructor(){this.port={postMessage:()=>{},onmessage:null}}};
 const fn=new Function('AudioWorkletProcessor','registerProcessor','sampleRate','__g',loadProc(file).replace(/\bcurrentTime\b/g,'__g.currentTime'));
 fn(AWP,(n,c)=>{Cls=c},sr,g);
 const node=new Cls({processorOptions:{voices}});
 const send=d=>node.port.onmessage({data:d});
 return {sr,set:p=>send({p}),ev:e=>send({ev:e}),node,
  render(sec){const n=Math.round(sec*sr),L=new Float32Array(n),R=new Float32Array(n);
   for(let i=0;i<n;i+=128){const a=new Float32Array(128),b=new Float32Array(128);g.currentTime=i/sr;node.process([],[[a,b]]);L.set(a.subarray(0,Math.min(128,n-i)),i);R.set(b.subarray(0,Math.min(128,n-i)),i)}
   return {L,R}}};
}
/* one call: params, notes [{n,t,d,v}], length -> stereo */
export function render(params,notes,sec,{voices=1,file,cv}={}){const e=makeEngine({voices,file});e.set({dly:0,chorus:0,...params});let id=0;const ev=[];
 for(const x of notes){const k=++id;ev.push({on:1,t:x.t,n:x.n,v:x.v??.75,id:k});ev.push({on:0,t:x.t+x.d,id:k})}
 if(cv)ev.push(...cv);e.ev(ev);return e.render(sec)}
export function wav(file,ch,sr=48000){const n=ch[0].length,c=ch.length,b=Buffer.alloc(44+n*c*2);b.write('RIFF',0);b.writeUInt32LE(36+n*c*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(c,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*c*2,28);b.writeUInt16LE(c*2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*c*2,40);
 for(let i=0;i<n;i++)for(let k=0;k<c;k++){const v=Math.max(-1,Math.min(1,ch[k][i]));b.writeInt16LE(Math.round(v*32767),44+(i*c+k)*2)}fs.writeFileSync(file,b)}
