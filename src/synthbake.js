// Notes worked out ahead (for src/synthtracks.js). A sequencer repeats the same notes, so each one is made once by the synth's own code in a
// background worker and then played back as a recording. Four synths beside the band took the audio thread from 35 to 51 % (peaks 76 %) in the
// cloud test, and Dary's PC is two to three times slower. The synth drum machine makes its hits the same way.
// Part of the hand-picked synth island: it only serves the synth tracks. A note that is not ready yet, or that glides from the one before, plays live.
import {PROC} from './vsynth.js';
import {ICONIC_PROC} from './iconic.js';
const MAXS=12,MAXB=140e6; /* seconds per note, bytes in all */
export function makeBake(api){
 const DONE=new Map(),WAIT=new Set(),NO=new Set();let W=null,bytes=0;
 const worker=()=>{if(W!==null)return W;W=false;try{
  const wrap=c=>`(()=>{${c}\n})();\n`;
  const code='let currentTime=0,sampleRate=48000;class AudioWorkletProcessor{constructor(){this.port={postMessage(){},onmessage:null}}}const PC={};const registerProcessor=(n,c)=>{PC[n]=c};\n'+wrap(PROC)+wrap(ICONIC_PROC.code)+
   'onmessage=e=>{const {key,ic,p,n,v,d,sr,max}=e.data;sampleRate=sr;const q=new PC[ic?"p16-iconic":"p16-vsynth"]({processorOptions:{voices:8}});q.port.onmessage({data:{p}});'+
   'q.port.onmessage({data:{ev:[...n.map((m,i)=>({on:1,t:0,n:m,v,id:i+1})),...n.map((m,i)=>({on:0,t:d,id:i+1}))]}});'+
   'const N=Math.ceil(sr*max),L=new Float32Array(N+128),R=new Float32Array(N+128),o=[[new Float32Array(128),new Float32Array(128)]];let i=0,quiet=0,ok=false;'+
   'while(i<N){currentTime=i/sr;q.process([],o);L.set(o[0][0],i);R.set(o[0][1],i);let pk=0;for(let k=0;k<128;k++){const a=Math.abs(o[0][0][k])+Math.abs(o[0][1][k]);if(a>pk)pk=a}i+=128;if(pk<1e-4&&currentTime>d){if((quiet+=128)>sr*.1){ok=true;break}}else quiet=0}'+
   'if(!ok){postMessage({key});return}const l=L.slice(0,i),r=R.slice(0,i);postMessage({key,L:l,R:r,sr},[l.buffer,r.buffer])}';
  const u=URL.createObjectURL(new Blob([code],{type:'application/javascript'}));W=new Worker(u);URL.revokeObjectURL(u);
  W.onmessage=e=>{const {key,L,R,sr}=e.data;WAIT.delete(key);if(!L){NO.add(key);if(NO.size>400)NO.clear();return} /* rings longer than MAXS: stays live */
   const b=new AudioBuffer({numberOfChannels:2,length:L.length,sampleRate:sr});b.copyToChannel(L,0);b.copyToChannel(R,1);DONE.set(key,b);bytes+=L.length*8;
   while(bytes>MAXB&&DONE.size>1){const [k,o]=DONE.entries().next().value;DONE.delete(k);bytes-=o.length*8}};
  W.onerror=e=>{console.warn('Synth tracks bake',e.message);W=false;WAIT.clear()}}catch(e){console.warn('Synth tracks bake',e);W=false}return W};
 const keyOf=(ic,p,n,v,d,sr)=>JSON.stringify([ic,p,n,v,d,sr]);
 /* the finished note, or null (and then it is ordered) */
 const get=(ic,p0,n,v,d0)=>{const {vol,rev,ex,...p}=p0;if(p.mode!==2&&p.glide>0)return null; /* glides from the note before: has to be live */
  const d=Math.round(d0*1000)/1000,sr=api.ctx().sampleRate;if(d>MAXS-1)return null;const key=keyOf(ic,p,n,v,d,sr),b=DONE.get(key);if(b){DONE.delete(key);DONE.set(key,b);return b} /* used last = kept longest */
  if(!WAIT.has(key)&&!NO.has(key)&&WAIT.size<200){const w=worker();if(w){WAIT.add(key);w.postMessage({key,ic,p,n,v,d,sr,max:MAXS})}}return null};
 return {get,stats:()=>({done:DONE.size,wait:WAIT.size,no:NO.size,mb:Math.round(bytes/1e6)})};
}
