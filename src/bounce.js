// Band rendered ahead for the Remix (Dec 12): Dary's PC could not play a split song with the live band without crackle,
// because the band (drums, bass, guitar, keys, their amps and effects) is a lot of audio work, played live.
// Here the whole app runs once more in a hidden frame on an offline audio context (public/p16render.js), plays the band
// over the remix's bars and chords there, and hands back one recording per part, taken where the part enters its
// mixer channel. The Remix then plays those recordings: the mixer (levels, EQ, compressor, pan, echo, room) stays live.

export function renderBand({ac,bars,barDur,bpm,key,minor,chords,parts,onPct,prep,raw,sr}){ /* prep(w): change the frame's settings first; raw: hand back the whole recording (no copies); sr: a lower sample rate for overviews */
 const id='r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),sec=bars*barDur+3.5;
 (window.__p16rcfg||(window.__p16rcfg={}))[id]={sr:sr||ac.sampleRate,sec,ch:parts.length*2};
 const f=document.createElement('iframe');f.setAttribute('aria-hidden','true');f.tabIndex=-1;
 f.style.cssText='position:fixed;left:-10000px;top:0;width:1280px;height:900px;border:0;visibility:hidden;pointer-events:none';
 const done=()=>{try{f.remove()}catch(e){}delete window.__p16rcfg[id]};let stop=false;
 const p=new Promise((res,rej)=>{
  f.onload=async()=>{try{const w=f.contentWindow;const t0=Date.now();
    /* wait for the frame's app, then for every recording its band uses */
    while(!(w.__p16&&w.__p16renderGo)){if(stop||Date.now()-t0>30000)throw new Error('the band could not start');await new Promise(r=>setTimeout(r,200))}
    w.__p16.init();let ok=0;
    while(ok<4){if(stop||Date.now()-t0>180000)throw new Error('the band\'s sounds did not load');await new Promise(r=>setTimeout(r,250));ok=w.__p16.bandReady()?ok+1:0;onPct?.(0,'load')}
    let T0=0;
    const buf=await w.__p16renderGo(()=>{w.__p16.set({bpm,key,minor});w.__p16chord=b=>chords[b]||null;w.__p16chordSig='bounce:'+id;try{prep?.(w)}catch(e){}w.__p16.refresh();w.__p16.renderTaps(parts);T0=w.__p16.start()},.02,x=>onPct?.(x,'render'));
    w.__p16.stop?.();
    if(raw){done();res({buf,T0,sec});return}
    /* one stereo recording per part; parts that stayed silent are left out */
    const out={};parts.forEach((pid,k)=>{const L=buf.getChannelData(2*k),R=buf.getChannelData(2*k+1);let pk=0;for(let i=0;i<L.length;i+=16){const a=Math.abs(L[i])+Math.abs(R[i]);if(a>pk)pk=a}
     if(pk<1e-5)return;const b=new AudioBuffer({numberOfChannels:2,length:buf.length,sampleRate:buf.sampleRate});b.copyToChannel(L,0);b.copyToChannel(R,1);out[pid]=b});
    done();res({parts:out,T0,sec})}catch(e){done();rej(e)}};
  f.onerror=()=>{done();rej(new Error('the band could not start'))}});
 f.src='/?p16render='+id;document.body.append(f);
 p.cancel=()=>{stop=true;done()};return p} /* removing the frame stops its work at once */
