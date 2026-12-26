// The light long reverb (src/longconv.js) must sound exactly like the browser's own convolver: same input, same room, difference at least 80 dB down.
// Also: silence out once the tail is over, and in the real app the Dream setting uses it, with a changed room swapped in. node tools/longconv-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,JSON.stringify(x))}else good++};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']}),p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/blank.html',r=>r.fulfill({contentType:'text/html',body:'x'}));await p.goto(new URL('blank.html',url).href);
for(const [sr,len,ch] of [[48000,5.55,2],[44100,5.55,2],[48000,9,1],[48000,1.5,2],[48000,.5,2]]){const r=await p.evaluate(async([sr,len,ch])=>{const {longConv}=await import('/src/longconv.js');
  const A=()=>new OfflineAudioContext(2,sr*14,sr),a=A(),I=a.createBuffer(2,len*sr|0,sr),S=a.createBuffer(ch,sr*3,sr);
  for(let c=0;c<2;c++){const d=I.getChannelData(c);for(let j=0;j<d.length;j++)d[j]=(Math.random()*2-1)*Math.exp(-j/d.length*8.3)}
  for(let c=0;c<ch;c++){const d=S.getChannelData(c);for(let j=0;j<d.length;j++)d[j]=Math.sin(j*(.03+c*.011)+Math.sin(j*.0003)*9)*.3*(Math.sin(j/9000)>0)+(Math.random()-.5)*.05}
  let tail;const go=async w=>{const a=A(),s=a.createBufferSource();s.buffer=S;s.start(.1);if(w)tail=(await longConv(a,I,s,a.destination)).tail;else{const v=a.createConvolver();v.buffer=I;s.connect(v);v.connect(a.destination)}return a.startRendering()};
  const x=await go(0),y=await go(1);let e=0,d=0,end=0;for(let c=0;c<2;c++){const X=x.getChannelData(c),Y=y.getChannelData(c);for(let i=0;i<X.length;i++){e+=X[i]**2;d+=(X[i]-Y[i])**2;if(i>(3.2+len+.4)*sr)end=Math.max(end,Math.abs(Y[i]))}}return{tail,diff:10*Math.log10(d/e+1e-20),end}},[sr,len,ch]);
 ok(`${sr} Hz, ${len} s room, ${ch} channels: same sound`,r.diff<-80,r);ok(`${len} s: worklet only for long rooms`,r.tail===(len>1),r);ok(`${len} s: silent after the tail`,r.end===0,r)}
/* a playing context with the vocal chain: Dream's hall is the light one; a new length replaces it; off and on again */
const v=await p.evaluate(async()=>{const made=[],W=window.AudioWorkletNode;window.AudioWorkletNode=class extends W{constructor(a,n,o){super(a,n,o);made.push(o.processorOptions.H.length)}};
 const {makeVocalFx}=await import('/src/vocalfx.js'),{makeStudio}=await import('/src/studio.js');const a=new AudioContext(),bplug=(X,k,on,i,o)=>{for(const [x,y] of [...i,o])try{on?x.connect(y):x.disconnect(y)}catch(e){}},V=makeVocalFx(a,{bplug});V.useIr(makeStudio(a,{bplug}).ir);
 const s=a.createOscillator(),q=a.createGain(),an=a.createAnalyser();s.connect(q);s.start();const F=V.side([q],an);an.connect(a.destination);const w=ms=>new Promise(r=>setTimeout(r,ms)),lev=()=>{const d=new Float32Array(2048);an.getFloatTimeDomainData(d);return Math.sqrt(d.reduce((x,y)=>x+y*y,0)/2048)};
 const X={vr:42,vrt:'hall',vrd:2.5};F.apply(X,100);await w(1500);const one=lev(),n1=made.length;F.apply({...X,vrd:1},100);F.apply({...X,vrd:.5},100);await w(1500);const two=lev(),n2=made.length;q.gain.value=0;await w(4500);const quiet=lev();await a.close();return{made,one,two,n1,n2,quiet}});
ok('Dream hall in the vocal chain is the light one and is heard',v.n1===1&&v.one>1e-3,v);ok('a new length is swapped in once, and heard',v.n2===2&&v.two>1e-3,v);ok('dies away',v.quiet<1e-5,v);ok('no page errors',!errs.length,errs);
await b.close();console.log(bad?`long reverb: ${bad} failed`:`long reverb: ${good} ok`);process.exit(bad?1:0)})();
