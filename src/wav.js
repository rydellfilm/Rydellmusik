/* 24-bit WAV from an AudioBuffer (Save as, Film music) */
export function wav24(b){const n=b.length,sr=b.sampleRate,dv=new DataView(new ArrayBuffer(44+n*6)),w=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');dv.setUint32(4,36+n*6,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,sr,true);dv.setUint32(28,sr*6,true);dv.setUint16(32,6,true);dv.setUint16(34,24,true);w(36,'data');dv.setUint32(40,n*6,true);
  const L=b.getChannelData(0),R=b.getChannelData(1);let o=44;for(let i=0;i<n;i++)for(const x of [L[i],R[i]]){let v=Math.round(Math.max(-1,Math.min(1,x))*8388607);if(v<0)v+=16777216;dv.setUint8(o,v&255);dv.setUint8(o+1,(v>>8)&255);dv.setUint8(o+2,(v>>16)&255);o+=3}
  return new Blob([dv.buffer],{type:'audio/wav'})}
