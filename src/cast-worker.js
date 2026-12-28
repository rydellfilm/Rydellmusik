// Packs the app's sound as MP3 (320 kbit/s) for "Cast the sound only" and sends it to the app's own server, a quarter of a second at a time.
// It gets the sound straight from the audio engine, not through the page, so a busy page makes no hole in what is cast.
import {Mp3Encoder} from '@breezystack/lamejs';
let on=true;const later=[];
onmessage=({data:{port,rate}})=>{
 const div=rate>48000?Math.round(rate/(rate%44100?48000:44100)):1,enc=new Mp3Encoder(2,Math.round(rate/div),320);let L=[],R=[],busy=false,fails=0;
 const i16=f=>{const n=Math.floor(f.length/div),o=new Int16Array(n);for(let i=0;i<n;i++){let v=0;for(let k=0;k<div;k++)v+=f[i*div+k];v=Math.max(-1,Math.min(1,v/div));o[i]=v<0?v*32768:v*32767}return o};
 const send=async()=>{if(busy)return;busy=true;while(on&&later.length){const n=later.length,b=new Blob(later);
   try{const r=await fetch('/p16-cast/push',{method:'POST',headers:{'x-pulse16':'1'},body:b});if(r.status===409)throw 0;if(!r.ok)throw 1;later.splice(0,n);fails=0;postMessage(await r.json())}
   catch(e){if(e===0||++fails>8){on=false;postMessage({lost:true});break}await new Promise(r=>setTimeout(r,400))}}busy=false};
 port.onmessage=({data})=>{if(!on)return;if(data==='end'){on=false;port.close();return}
  L.push(data[0]);R.push(data[1]);if(L.length<6)return; /* 6 x 2048 samples, about a quarter of a second */
  const join=a=>{const o=new Float32Array(a.length*2048);a.forEach((x,i)=>o.set(x,i*2048));return i16(o)},m=enc.encodeBuffer(join(L),join(R));L=[];R=[];if(m.length)later.push(new Uint8Array(m));send()};
};
