// A made-up song as split tracks (drums, bass, organ, a singing tone), for tools/songread-check.mjs and tools/guideband-check.cjs. No real recording.
import {SR} from '../src/analyze.js';
let seed=11;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647},hz=m=>440*2**((m-69)/12);
const put=(x,t,len,f)=>{const a=Math.round(t*SR);for(let i=0;i<len*SR&&a+i<x.length;i++)if(a+i>=0)x[a+i]+=f(i/SR)};
const tone=(x,t,d,m,g,h=[1,.5,.3,.15])=>put(x,t,d,s=>{const e=Math.min(1,s/.008)*Math.min(1,(d-s)/.02);let v=0;h.forEach((w,k)=>v+=w*Math.sin(2*Math.PI*hz(m)*(k+1)*s));return g*e*v});
export const NM='C C# D Eb E F F# G Ab A Bb B'.split(' '),nm=c=>c?NM[c.root]+(/^min/.test(c.q)?'m':''):'-';
export const up=(c,k)=>({root:(c.root+k)%12,q:c.q}),C=s=>s.split(' ').map(x=>({root:NM.indexOf(x.replace(/m$/,'')),q:/m$/.test(x)?'min':'maj'}));
export const VERSE=C('Am Am F G Am C F E'),CHOR=C('F G C Am F G E Am');
export const ear=c=>{const r=28+(c.root+8)%12,tri=[0,c.q==='min'?3:4,7].map(k=>57+(c.root+k+3)%12);return {r,tri}};
export function make(bpm,t0,chords,{drums=1,sing=()=>0}={}){const P=60/bpm,N=chords.length,n=Math.ceil((t0+P*4*N+2)*SR),S={drums:new Float32Array(n),bass:new Float32Array(n),other:new Float32Array(n),vocals:new Float32Array(n)};const sung=[];
 chords.forEach((c,b)=>{const {r,tri}=ear(c),T=k=>t0+P*(b*4+k);
  for(let k=0;k<4;k++){tone(S.bass,T(k),P*.9,r,.22);for(const m of tri)tone(S.other,T(k),P*.95,m,.05)}
  for(const k of [0,2,2.5])put(S.drums,T(k),.2,s=>drums*.7*Math.sin(2*Math.PI*(52*s+3*(1-Math.exp(-35*s))))*Math.exp(-16*s));
  for(const k of [1,3])put(S.drums,T(k),.2,s=>drums*(.35*Math.sin(2*Math.PI*190*s)+.5*(rnd()-.5)*2)*Math.exp(-20*s));
  for(let k=0;k<4;k+=.5)put(S.drums,T(k),.05,()=>drums*.05*(rnd()-.5)*2);
  for(const k of [0,1,1.5,2,3]){const t=T(k)+P*sing(b*4+k)+(rnd()-.5)*.01;sung.push(t);tone(S.vocals,t,P*.42,tri[Math.floor(rnd()*3)]+12,.16,[1,.7,.5,.3,.2])}});
 return {S,sung,P,N}}
/* one track as a 16-bit wav file */
export function wav(x){const b=Buffer.alloc(44+x.length*2);b.write('RIFF',0);b.writeUInt32LE(36+x.length*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(x.length*2,40);for(let i=0;i<x.length;i++)b.writeInt16LE(Math.round(32767*Math.max(-1,Math.min(1,x[i]))),44+i*2);return b}
