// Pedalboard check (src/pedals.js): every pedal reaches every part in every way it can be played, by the band, from the keyboard,
// on a synth, with your own instrument, and a pedal that is switched on is clearly heard.
// Usage: node tools/pedals-check.cjs [url] [1|2|3|4]   (one part of the checks, or all of them; start the app first: npm run dev). Exit code 1 on failure.
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/',G=process.argv[3]||'1234';
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const c=await b.newContext({viewport:{width:1500,height:1000}});
 const rt=async(r,u)=>{for(let i=0;i<3;i++){try{const x=await r.fetch({url:u});if(x.status()<500)return r.fulfill({response:x,headers:{...x.headers(),'access-control-allow-origin':'*'}})}catch(e){}}return r.abort()}; /* sample libraries straight from GitHub where the CDN is not reachable */
 await c.route(/smpldsnds\.github\.io\//,r=>{const m=r.request().url().match(/github\.io\/([^/]+)\/(.*)/);return rt(r,`https://raw.githubusercontent.com/smpldsnds/${m[1]}/main/${m[2]}`)});
 await c.route(/cdn\.jsdelivr\.net\/gh\//,r=>{const m=r.request().url().match(/\/gh\/([^/]+)\/([^@]+)@([^/]+)\/(.*)/);return rt(r,`https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}/${m[4]}`)});
 const pg=await c.newPage(),errs=[],bad=[];pg.on('pageerror',e=>errs.push(e.message));const ok=(x,t)=>{console.log((x?'✓ ':'✗ ')+t);if(!x)bad.push(t)},wait=ms=>pg.waitForTimeout(ms);
 await pg.goto(url);await wait(2500);
 /* two instruments of your own: a plain string-like tone, one built from a recording ('inst': skips the amp) and one from the microphone ('band') */
 await pg.evaluate(async()=>{const sr=44100,n=sr*3,x=new Float32Array(n);for(let i=0;i<n;i++){let s=0;for(let h=1;h<13;h++)s+=Math.sin(2*Math.PI*220*h*i/sr)/h;x[i]=.25*s*Math.exp(-i/sr*.5)}
  const db=await new Promise((k,no)=>{const r=indexedDB.open('pulse16-mine',1);r.onupgradeneeded=()=>r.result.createObjectStore('inst',{keyPath:'name'});r.onsuccess=()=>k(r.result);r.onerror=()=>no(r.error)});
  const t=db.transaction('inst','readwrite');for(const [name,kind] of [['Ped inst','inst'],['Ped mic','band']])t.objectStore('inst').put({name,kind,root:57,zones:null,solo:false,smp:0,loop:null,sr,ch:[x]});await new Promise(k=>{t.oncomplete=k})});
 await pg.reload();await wait(2500);
 await pg.evaluate(async()=>{__p16.init();const ac=__p16.ctx();await ac.resume();__p16.set({band:true,bon:{bass:true,gtr:true,gtrb:true,ep:true,harp:true,harpb:true,vox:true}});window.__x=__p16.xAdd?.('gtr');
  window.__S=()=>__p16ideasApi.S();
  /* level and tone (loudness in 8 octave bands) at the point where a part enters its mixer channel */
  window.__meas=(id,go,ms=900)=>new Promise(res=>{const src=__p16.mxIn(id),B=[60,120,250,500,1000,2000,4000,8000],an=[null,...B].map(f=>{const a=ac.createAnalyser();a.fftSize=2048;if(f){const q=ac.createBiquadFilter();q.type='bandpass';q.frequency.value=f;q.Q.value=1.4;src.connect(q);q.connect(a);a._q=q}else src.connect(a);return a}),E=an.map(()=>0),x=new Float32Array(2048);
   go();const t0=performance.now(),T=setInterval(()=>{an.forEach((a,i)=>{a.getFloatTimeDomainData(x);let e=0;for(const v of x)e+=v*v;E[i]+=e/2048});if(performance.now()-t0>ms){clearInterval(T);an.forEach(a=>{try{src.disconnect(a._q||a)}catch(e){}});const n=ms/40,d=E.map(e=>10*Math.log10(e/n+1e-10));res({l:d[0],b:d.slice(1)})}},40)});
  window.__board=(id,L)=>{const s=__S();s.ped=s.ped||{};s.ped[id]=L.map(([k,v],i)=>({u:'t'+id+k+i+(window.__u=(window.__u||0)+1),k,on:1,v}));const f=document.getElementById('fxPart');f.value=id;f.dispatchEvent(new Event('change',{bubbles:true}));const sl=document.querySelector('#lfx [data-lfx="comp"]');sl.dispatchEvent(new Event('input',{bubbles:true}))}});
 const t0=Date.now();while(Date.now()-t0<30000&&!(await pg.evaluate(()=>__p16.bandReady())))await wait(500);
 const N={bass:[40],gtr:[52,59,64],gtrb:[52,59,64],ep:[60,64,67],harp:[69],harpb:[69],vox:[60,64,67]},KB={bass:'bass',gtr:'guitar',ep:'piano',harp:'lead',vox:'choir'};
 const play=(id,how)=>pg.evaluate(([id,how,n])=>__meas(id,()=>{const t=__p16.ctx().currentTime+.05;if(how.kb){for(const m of n){const h=__p16ideasApi.keyPlay(m,t,.8,{snd:how.kb,raw:true,notes:[m]});h?.off?.(t+.8)}}else __p16ideasApi.playEv(id,{s:0,n,d:6,v:.8,song:1},t)}),[id,how,N[id]||N.gtr]);
 const board=async(id,L)=>{await pg.evaluate(([id,L])=>__board(id,L),[id,L]);await wait(120)};
 const boost=async(id,how,name)=>{await board(id,[]);let a=await play(id,how);for(let k=0;k<8&&a.l<-75;k++){await wait(1500);a=await play(id,how)}await wait(300);await board(id,[['micro',{gain:60}]]);const z=await play(id,how);await board(id,[]);await wait(300);ok(a.l>-75&&z.l-a.l>6.5,`${name}: a +12 dB boost pedal gives ${(z.l-a.l).toFixed(1)} dB (from ${a.l.toFixed(0)} dB)`)};
 const xid=await pg.evaluate(()=>__x);
 if(G.includes('1')){await pg.evaluate(()=>{const e=document.getElementById('snd-harpb');e.value='Clean lead guitar';e.dispatchEvent(new Event('input',{bubbles:true}))});await wait(5000)}
 if(G.includes('1'))for(const id of ['bass','gtr','gtrb','ep','harp','harpb','vox',...(xid?[xid]:[])]){await boost(id,{},'band, '+id);if(KB[id])await boost(id,{kb:KB[id]},'keyboard, '+id)}
 const as=async(id,snd,name,oamp)=>{await pg.evaluate(([id,snd])=>{const e=document.getElementById('snd-'+id);e.value=snd;for(const n of ['input','change'])e.dispatchEvent(new Event(n,{bubbles:true}))},[id,snd]);await wait(1200);const now=await pg.evaluate(id=>[__S().snd[id],__S().bsyn?.[id]].join(' '),id);if(!now.includes(snd))ok(false,name+' was not chosen: '+now);await boost(id,{},'band, '+name);if(KB[id])await boost(id,{kb:KB[id]},'keyboard, '+name)};
 if(G.includes('2')){await as('bass','Mine: Ped inst','own instrument as bass');await as('gtr','Mine: Ped mic','own recording as guitar');await as('gtr','Mine: Ped inst','own instrument as guitar');
 const syn=await pg.evaluate(()=>[...document.getElementById('snd-bass').options].find(o=>/^__syn:obx/.test(o.value))?.value);if(syn)await as('bass',syn,'synth as bass');
  /* a synth is unplugged when it has fallen silent. A note sent while its "I am silent" message is still waiting (the page was busy) must sound all the same */
  for(let k=0;k<2;k++){await play('bass',{});const z=await pg.evaluate(()=>__meas('bass',()=>{const t0=performance.now();while(performance.now()-t0<3000);__p16ideasApi.playEv('bass',{s:0,n:[40],d:6,v:.8,song:1},__p16.ctx().currentTime+.05)}));ok(z.l>-50,`synth: a note right as the synth goes to rest is heard (${z.l.toFixed(0)} dB)`)}}
 if(G.includes('3')){
 /* octave and envelope pedals follow the notes: the keyboard too */
 await pg.evaluate(()=>{const e=document.getElementById('snd-bass');e.value='Finger bass (driven, dUg pedal)';e.dispatchEvent(new Event('input',{bubbles:true}));const g=document.getElementById('snd-gtr');g.value='Studio clean guitar (amp capture)';g.dispatchEvent(new Event('input',{bubbles:true}))});await wait(6000);
 for(const how of [{},{kb:'bass'}]){N.bass=[45];await board('bass',[]);const a=await play('bass',how);await wait(300);await board('bass',[['boct',{dry:0,growl:100}]]);const z=await play('bass',how);await wait(300);const d=z.b[1]-z.b[4]-(a.b[1]-a.b[4]);ok(z.l>-50&&d>3,`${how.kb?'keyboard':'band'}: Bass Octave on the recorded bass (${d.toFixed(1)} dB more at the bottom)`)}
 for(const how of [{},{kb:'guitar'}]){const w=how.kb?'keyboard':'band';await board('gtr',[]);const a=await play('gtr',how);await wait(300);await board('gtr',[['boct',{dry:0,growl:100}]]);const z=await play('gtr',how);await wait(300);await board('gtr',[['envf',{sens:90,q:55,dec:70,dry:0,type:0}]]);const f=await play('gtr',how);await wait(300);
  ok(z.b[1]-z.b[3]-(a.b[1]-a.b[3])>4,`${w}: Bass Octave plays an octave down (${(z.b[1]-z.b[3]-(a.b[1]-a.b[3])).toFixed(1)} dB more low end)`);ok(f.b[4]-a.b[4]>-14,`${w}: Envelope Filter opens on the note (${(f.b[4]-a.b[4]).toFixed(1)} dB at 1 kHz)`)}
 /* a pedal at its own settings is heard: tone changes, loudness stays */
 }if(G.includes('4')){await pg.evaluate(()=>{const e=document.getElementById('snd-bass');e.value='Finger bass (driven, dUg pedal)';e.dispatchEvent(new Event('input',{bubbles:true}))});await wait(4000);
 for(const id of ['bass','gtr','ep'])for(const [k,v] of [['bdi',{vol:50,blend:40,dist:40,bass:50,treb:50,color:1}],['duke',{vol:50,tone:50,drive:40,mode:1}],['dyna',{out:50,sens:50}]]){await board(id,[]);const a=await play(id,{});await wait(300);await board(id,[[k,v]]);await play(id,{});await wait(200);const z=await play(id,{});await board(id,[]);await wait(300);
  const d=z.l-a.l,tone=Math.max(...z.b.slice(4,7).map((x,i)=>x-z.l-(a.b[i+4]-a.l)));ok(Math.abs(d)<(k==='bdi'?5.5:4.5)&&(k==='dyna'||id==='gtr'||tone>1.5),`${id}, ${k}: loudness ${d>0?'+':''}${d.toFixed(1)} dB, upper tones up to ${tone.toFixed(1)} dB`)}
 }
 ok(!errs.length,'no errors on the page '+errs.join(' | '));console.log(bad.length?`pedals: ${bad.length} failed`:'pedals: all ok');await b.close();process.exit(bad.length?1:0)})();
