// What a MIDI file says about pedal (CC64), volume (CC7, CC11) and pitch bend is heard on the recorded instruments (Dary, Dec 27), and a file without them plays as before.
// node tools/midi-gestures-check.cjs [url]     Uses sounds from the app's own files only.
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,JSON.stringify(x))}else good++};
(async()=>{const {Midi}=await import('@tonejs/midi').then(m=>m.default||m);
 const file=T=>{const m=new Midi();m.header.setTempo(120);T.forEach(([name,pg,notes,cc],i)=>{const t=m.addTrack();t.name=name;t.channel=i;t.instrument.number=pg;notes.forEach(([time,midi,duration])=>t.addNote({midi,time,duration,velocity:.8}));cc?.(t)});return Buffer.from(m.toArray())};
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']}),p=await b.newPage({viewport:{width:1500,height:950}});p.setDefaultTimeout(25000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});p.on('dialog',d=>d.accept());
 await p.addInitScript(()=>{Math.random=()=>.5;window.__s=[];window.__cs=0;const S=AudioScheduledSourceNode.prototype,B=AudioBufferSourceNode.prototype,s=B.start,e=S.stop,c=BaseAudioContext.prototype.createConstantSource,k=AudioNode.prototype.connect;
  B.start=function(t=0,...a){if(!(this.context instanceof OfflineAudioContext)&&this.buffer?.duration>.1&&!this.loop){this.__r={t,at:this.context.currentTime};__s.push(this.__r)}return s.call(this,t,...a)};S.stop=function(t=0){if(this.__r)this.__r.end=t;return e.call(this,t)};
  BaseAudioContext.prototype.createConstantSource=function(){__cs++;return c.call(this)};
  AudioNode.prototype.connect=function(d,...a){if(d instanceof AudioDestinationNode&&!(d.context instanceof OfflineAudioContext)&&!window.__an){const n=window.__an=d.context.createAnalyser();n.fftSize=32768;n.smoothingTimeConstant=0;k.call(this,n);
    /* the sound itself with its own time stamps: a busy page reads an analyser too late */
    const c=d.context,u=URL.createObjectURL(new Blob([`registerProcessor('tap',class extends AudioWorkletProcessor{process(i){let s=0;for(const x of i[0]?.[0]||[])s+=x*x;this.port.postMessage([currentTime,s/128]);return true}})`],{type:'text/javascript'}));window.__lev=[];
    c.audioWorklet.addModule(u).then(()=>{const w=new AudioWorkletNode(c,'tap');w.port.onmessage=e=>__lev.push(e.data);k.call(this,w)})}return k.call(this,d,...a)}});
 await p.goto(url);await p.waitForTimeout(3000);await p.mouse.click(5,5);
 const load=async(T,snd={})=>{await p.evaluate(()=>window.__songStop?.());await p.setInputFiles('#songFile',{name:'g.mid',mimeType:'audio/midi',buffer:file(T)});await p.waitForFunction(n=>window.__songFile.get()?.song.parts.map(x=>x.name).join()===n,T.map(x=>x[0]).join());
  await p.evaluate(s=>{const d=JSON.parse(JSON.stringify(window.__songFile.get()));d.song.parts.forEach(q=>{if(s[q.name])q.snd=s[q.name]});window.__songFile.set(d)},snd)};
 const play=(sec,sample)=>p.evaluate(async([sec,sample])=>{__s.length=0;__lev.length=0;__cs=0;document.querySelector('#songPlay').click();const T=performance.now();while((window.__songHeld()||!__s.length)&&performance.now()-T<18000)await new Promise(r=>setTimeout(r,20));
  const c=__an.context,t0=__s[0]?.t,o=[];for(const [at,what] of sample){while(c.currentTime<t0+at)await new Promise(r=>setTimeout(r,5));
    if(what==='hz'){const f=new Float32Array(__an.frequencyBinCount);__an.getFloatFrequencyData(f);let i=5;for(let k=5;k<600;k++)if(f[k]>f[i])i=k;const d=(f[i-1]-f[i+1])/2/(f[i-1]-2*f[i]+f[i+1]);o.push((i+d)*c.sampleRate/__an.fftSize)}
    else{await new Promise(r=>setTimeout(r,300));const L=__lev.filter(x=>x[0]>=t0+at-.25&&x[0]<t0+at);o.push(10*Math.log10(L.reduce((a,x)=>a+x[1],0)/L.length+1e-12))}}
  while(c.currentTime<t0+sec)await new Promise(r=>setTimeout(r,20));window.__songStop();const L=__s.map(x=>({t:+(x.t-t0).toFixed(2),d:x.end?+(x.end-x.t).toFixed(2):null}));await new Promise(r=>setTimeout(r,250));return {L,o,cs:__cs}},[sec,sample||[]]);
 const PN={Piano:'Upright piano'},ped=(...L)=>t=>L.forEach(([time,v])=>t.addCC({number:64,time,value:v}));
 /* pedal: down at 0.1, up at 1.5; the key struck again at 1.0 ends its first note there */
 const N=[[0,48,.2],[.5,60,.2],[1,60,.2],[2,55,.2]];await load([['Piano',0,N]],PN);const dry=await play(2.6);await load([['Piano',0,N,ped([.1,1],[1.5,0])]],PN);const wet=await play(2.6);
 const more=i=>+(wet.L[i]?.d-dry.L[i]?.d).toFixed(2);ok('piano: a note rings until the pedal comes up',Math.abs(more(0)-1.3)<.06,[dry.L,wet.L]);ok('the same key again ends the note before',Math.abs(more(1)-.3)<.06,more(1));ok('and that one rings to the pedal too',Math.abs(more(2)-.3)<.06,more(2));ok('after the pedal: as written',Math.abs(more(3))<.03,more(3));
 ok('no controls in the file: nothing added',dry.cs===0&&dry.L.length===4,dry);
 const far=await p.evaluate(async()=>{const {pedalled}=await import('/src/song.js');const n=[{t:0,d:.2,m:40},{t:.5,d:.2,m:43}];return [pedalled(n,1,[[0,1]],'ep'),pedalled(n,0,[[0,1]],'bass'),pedalled(n,0,[[0,1]],'ep'),pedalled(n,0,[[0,1],[.1,0]],'ep')]}).catch(e=>String(e));ok('a pedal that never comes up holds 10 s; a bass holds to its next note',JSON.stringify(far)==='[10,0.5,10,0.2]',far);
 /* pitch bend: two semitones up in the middle of a held note */
 const H=[[0,57,4]];const bend=(...L)=>t=>L.forEach(([time,value])=>t.addPitchBend({time,value}));await load([['Piano',0,H,bend([1.2,8191])]],PN);let r=await play(2.6,[[1.1,'hz'],[2.4,'hz']]);const st=12*Math.log2(r.o[1]/r.o[0]);ok('piano: bend is heard on a ringing note, 2 semitones',Math.abs(st-2)<.12,[r.o,st]);
 await load([['Bass',33,[[0,45,4]],bend([1.2,-8192])]],{Bass:'Finger bass (5-string, neck pickup)'});r=await play(2.6,[[1.1,'hz'],[2.4,'hz']]);const sb=12*Math.log2(r.o[1]/r.o[0]);ok('bass: bend down',Math.abs(sb+2)<.2,[r.o,sb]);
 const rng=await p.evaluate(()=>window.__songFile.get().song.parts[0].cc.pb.at(-1)[1]);ok('2 semitones unless the file says so',rng===-2,rng);
 await load([['Piano',0,H,t=>{t.addCC({number:101,time:0,value:0});t.addCC({number:100,time:0,value:0});t.addCC({number:6,time:0,value:12/127});bend([1,8191])(t)}]],PN);const r12=await p.evaluate(()=>window.__songFile.get().song.parts[0].cc.pb.at(-1)[1]);ok('a file that sets 12 semitones',Math.abs(r12-12)<.01,r12);
 /* volume: down to half at 0.7 s = 12 dB under the same note without it (a quarter second before 0.68 s against one before 1.2 s). A steady volume changes nothing */
 const vol=(...L)=>t=>L.forEach(([time,v,n=11])=>t.addCC({number:n,time,value:v})),lev=async()=>(await play(1.4,[[.68,'db'],[1.2,'db']])).o;
 await p.waitForTimeout(3500); /* the bass has rung out */ await load([['Piano',0,H]],PN);const v0=await lev();await load([['Piano',0,H,vol([0,1],[.7,64/127])]],PN);const v1=await lev();await load([['Piano',0,H,vol([0,.5,7])]],PN);const v2=await lev();
 const drop=(v1[1]-v1[0])-(v0[1]-v0[0]);ok('volume curve: half is about 12 dB down',drop<-9&&drop>-14.5,[v0,v1,drop]);ok('a steady volume keeps the app\'s own balance',Math.abs(v2[0]-v0[0])<1.5,[v0,v2]);
 /* two parts in one channel: the curve of one must not fade the other */
 await load([['Piano',0,H],['Piano 2',0,[[0,69,.1]],vol([0,1],[.7,.1])]],{...PN,'Piano 2':'Upright piano'});const v3=await lev();ok('a part in the same channel is left alone',Math.abs((v3[1]-v3[0])-(v0[1]-v0[0]))<4,[v0,v3]);if(process.env.SHOW)console.log(v0,v1,v2,v3);
 await b.close();console.log(bad?`midi-gestures-check: ${bad} failed, ${good} ok`:`midi-gestures-check: ${good} ok`);process.exit(bad?1:0)})().catch(e=>{console.error('FAIL',e.message.slice(0,500));process.exit(1)});
