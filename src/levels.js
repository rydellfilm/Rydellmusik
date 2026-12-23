// Even notes across a sampled instrument (23 Dec 2026, every-note sweep in docs/sound-audit.md).
// Free libraries often mix dynamics between notes (VSCO has only a soft take of some notes, e.g. the violin
// section's tremolo F#3), so one key can sound 10-20 dB softer or louder than its neighbours.
// loud(): how loud a recording is once it sounds (rms of its first 0.8 s, quiet frames left out).
// evenOut(): a gain per recording that takes away each one's step from the instrument's own line
// (its natural rise or fall over the range is kept), at most `max` dB.
export function loud(b){if(!b)return null;const sr=b.sampleRate,n=Math.min(b.length,Math.floor(sr*.8)),w=Math.max(1,Math.floor(sr*.02)),fr=[];
 for(let i=0;i+w<=n;i+=w){let e=0;for(let ch=0;ch<b.numberOfChannels;ch++){const d=b.getChannelData(ch);for(let j=i;j<i+w;j+=2)e+=d[j]*d[j]}fr.push(e/(w/2)/b.numberOfChannels)}
 if(!fr.length)return null;const top=Math.max(...fr);if(!(top>0))return null;const on=fr.filter(e=>e>top*.01); /* frames within 20 dB of the loudest */
 return 10*Math.log10(on.reduce((a,b)=>a+b,0)/on.length)}
export function evenOut(items,max=24){ /* items: [{key, db}] -> dB corrections in the same order */
 const ok=items.filter(x=>Number.isFinite(x.db)&&Number.isFinite(x.key));if(ok.length<3)return items.map(()=>0);
 const fit=P=>{const mk=P.reduce((a,x)=>a+x.key,0)/P.length,md=P.reduce((a,x)=>a+x.db,0)/P.length;let sxy=0,sxx=0;P.forEach(x=>{sxy+=(x.key-mk)*(x.db-md);sxx+=(x.key-mk)**2});
  const sl=Math.max(-.15,Math.min(.15,sxx?sxy/sxx:0));return k=>md+sl*(k-mk)}; /* the instrument's own slope over its range, at most 0.15 dB per key (10 dB over five octaves) */
 let line=fit(ok);const core=ok.filter(x=>Math.abs(x.db-line(x.key))<6);if(core.length>=3)line=fit(core); /* fitted again without the notes that step out, so they don't pull the line */
 return items.map(x=>Number.isFinite(x.db)&&Number.isFinite(x.key)?Math.max(-max,Math.min(max,line(x.key)-x.db)):0)}
export function scaleBuf(b,db){if(!b||!db)return b;const k=10**(db/20);for(let ch=0;ch<b.numberOfChannels;ch++){const d=b.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]*=k}return b}
