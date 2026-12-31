// The keyboard answers in time (Dary, 31 Dec: "lead på klaviatur hänger inte med när den spelas till komp"): from a note's start to the last stage of the app.
// Alone: under 32 ms (it was 51). With the band's lead playing the same part, the channel waits as every other channel does: under 44 ms.
// Also: Key response on the Keyboard is the same setting as Sound buffer. node tools/keylag-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0;
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await(await b.newContext({viewport:{width:1500,height:950}})).newPage();const ok=(t,v,x='')=>{console.log((v?'✓ ':'✗ ')+t+'  '+x);if(!v)bad++};p.on('pageerror',e=>ok('page error '+e.message,false));
await p.addInitScript(()=>{const st=AudioBufferSourceNode.prototype.start;window.__L=[];AudioBufferSourceNode.prototype.start=function(t,...a){if(this.buffer)window.__L.push(t);return st.call(this,t,...a)}});
await p.goto(url+'?debug');await p.waitForTimeout(3000);const wait=ms=>p.waitForTimeout(ms),set=(id,v)=>p.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[id,String(v)]);
await p.evaluate(async()=>{const ac=window.__P16.ceil.context,src=`class R extends AudioWorkletProcessor{constructor(){super();this.port.onmessage=()=>{this.hit=0}}process(i){const x=i[0][0];if(x&&this.hit===0)for(let k=0;k<x.length;k++)if(Math.abs(x[k])>3e-4){this.hit=1;this.port.postMessage(currentTime+k/sampleRate);break}return true}}registerProcessor('keylag',R)`;
 await ac.audioWorklet.addModule(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));const n=new AudioWorkletNode(ac,'keylag');window.__P16.ceil.connect(n);n.connect(ac.destination);n.port.onmessage=e=>window.__on=e.data;window.__R=n;document.activeElement?.blur()});
await set('syKbSnd','lead');await set('syKbInst','Banjo');await set('syOct',4);
const press=async()=>{await p.evaluate(()=>{window.__L=[];window.__on=null;window.__R.port.postMessage(0)});await wait(60);await p.keyboard.down('KeyZ');await wait(300);await p.keyboard.up('KeyZ');return p.evaluate(()=>window.__on&&window.__L.length?Math.round((window.__on-window.__L[0])*10000)/10:null)};
let r=null;for(let i=0;i<30&&r==null;i++){r=await press();await wait(500)}
const run=async()=>{const a=[];for(let i=0;i<3;i++){await wait(4600);a.push(await press())}return a};
let a=await run();ok('keyboard alone answers within 32 ms',a.every(x=>x!=null&&x<32),a.join(' / ')+' ms');
await set('syKbLat','0.03');ok('Key response = Sound buffer',await p.evaluate(()=>document.getElementById('outBuf').value==='0.03'&&localStorage.p16lat==='0.03'));
await set('outBuf','');ok('and the other way round',await p.evaluate(()=>document.getElementById('syKbLat').value===''&&!localStorage.p16lat));
/* the band's lead uses the channel: the waits come back */
const q=await p.evaluate(async()=>{const d=()=>window.__keyDelay().chain,x=d(),S=window.__p16ideasApi.S();S.bon.harp=true;S.band=true;document.getElementById('play').click();for(let i=0;i<60&&d()===x;i++)await new Promise(r=>setTimeout(r,250));const y=d();document.getElementById('play').click();return [x,y]});ok("the band's lead brings the channel back in step",q[1]>q[0],q.join(' -> '));
await b.close();console.log(bad?bad+' failed':'all ok');process.exit(bad?1:0)})();
