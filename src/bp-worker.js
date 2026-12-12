// Note listening (Spotify basic-pitch model) in its own worker, so the page and the music never freeze.
// Runs on the processor with WebAssembly (no graphics-card driver involved); plain JS as a last resort.
// Each 2-second window is computed inside tf.tidy, so memory stays flat however long the song is.
import * as tf from '@tensorflow/tfjs';
import {setWasmPaths} from '@tensorflow/tfjs-backend-wasm';
import {outputToNotesPoly,addPitchBendsToNoteEvents,noteFramesToTime} from '@spotify/basic-pitch/esm/toMidi.js';
import w1 from '@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm.wasm?url';
import w2 from '@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm-simd.wasm?url';
import w3 from '@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm-threaded-simd.wasm?url';

const SR=22050,FFT_HOP=256,N=SR*2-FFT_HOP,OVL=30*FFT_HOP,HALF=15,HOP=N-OVL,FPS=Math.floor(SR/FFT_HOP);
let ready=null;
function setup(url){
 if(!ready)ready=(async()=>{
  setWasmPaths({'tfjs-backend-wasm.wasm':w1,'tfjs-backend-wasm-simd.wasm':w2,'tfjs-backend-wasm-threaded-simd.wasm':w3});
  let ok=false;try{ok=await tf.setBackend('wasm')}catch(e){ok=false}
  if(!ok)await tf.setBackend('cpu');
  await tf.ready();
  return tf.loadGraphModel(url);
 })();
 return ready;
}

self.onmessage=async e=>{
 const {id,url,audio,o}=e.data;
 try{
  const model=await setup(url);
  const len=audio.length,pad=new Float32Array(OVL/2+len);pad.set(audio,OVL/2);
  const starts=[];for(let s=0;s<pad.length;s+=HOP)starts.push(s);
  const nOut=Math.floor(len*FPS/SR),fr=[],on=[],co=[];let done=0;
  for(let i=0;i<starts.length;i++){
   self.postMessage({id,prog:i/starts.length,backend:tf.getBackend()});
   if(done>=nOut)break;
   const win=new Float32Array(N);win.set(pad.subarray(starts[i],starts[i]+N));
   const [f,x,c]=tf.tidy(()=>{const r=model.execute(tf.tensor(win,[1,N,1]),['Identity_1','Identity_2','Identity']);
    return r.map(t=>{const u=t.slice([0,HALF,0],[-1,t.shape[1]-2*HALF,-1]);return u.reshape([u.shape[1],u.shape[2]])})});
   const take=Math.min(f.shape[0],nOut-done);
   const arr=async t=>{const a=await t.array();t.dispose();return a.slice(0,take)};
   fr.push(...await arr(f));on.push(...await arr(x));co.push(...await arr(c));done+=take;
  }
  const ev=noteFramesToTime(addPitchBendsToNoteEvents(co,outputToNotesPoly(fr,on,o.onset??.5,o.frame??.3,o.minLen??6,true,o.maxF??null,o.minF??null)));
  self.postMessage({id,notes:ev.map(n=>({t:n.startTimeSeconds,d:n.durationSeconds,m:n.pitchMidi,a:n.amplitude}))});
 }catch(err){self.postMessage({id,error:String(err?.message||err)})}
};
