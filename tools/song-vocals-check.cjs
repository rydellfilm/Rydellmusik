// Your own vocals in a song stay when instruments are changed in the mixer (Dary, Dec 26), and come back with the song.
// node tools/song-vocals-check.cjs [url]     The vocals are a made-up tone, no real recording.
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
const wav=(sec=60,sr=22050)=>{const n=sec*sr,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(9000*Math.sin(2*Math.PI*330*i/sr)),44+i*2);return b};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const p=await b.newPage({viewport:{width:1700,height:1000}});p.setDefaultTimeout(20000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});p.on('dialog',d=>d.accept());
 /* the vocals' own way out is the delay of 35.7 ms: listen there */
 await p.addInitScript(()=>{const c=BaseAudioContext.prototype.createDelay;window.__dl=[];BaseAudioContext.prototype.createDelay=function(...a){const d=c.apply(this,a);window.__dl.push(d);return d}});
 await p.goto(url);await p.waitForTimeout(4000);await p.click('[data-tab="song"]');
 const lib=await p.evaluate(()=>[...document.querySelectorAll('#songLib option')].find(o=>/Ode to Joy/.test(o.textContent)).value);await p.selectOption('#songLib',lib);await p.waitForTimeout(500);
 await p.setInputFiles('#songVoxFile',{name:'sing.wav',mimeType:'audio/wav',buffer:wav()});await p.waitForFunction(()=>window.__songVox.has());
 await p.evaluate(()=>{const v=window.__dl.find(d=>Math.abs(d.delayTime.value-.0357)<1e-4),a=window.__va=v.context.createAnalyser();a.fftSize=8192;v.connect(a)});
 const level=()=>p.evaluate(async()=>{const d=new Float32Array(8192);let m=0;for(let i=0;i<6;i++){await new Promise(r=>setTimeout(r,60));window.__va.getFloatTimeDomainData(d);for(const v of d)m=Math.max(m,Math.abs(v))}return m});
 const on=()=>p.evaluate(()=>window.__songPlaying()),heard=async n=>{const v=await level();ok(n,await on()&&v>.01,'level '+v.toFixed(4)+' song '+await on())};
 const chans=()=>p.evaluate(()=>[...document.querySelectorAll('.mxbridge select[data-brins]')].map(s=>s.dataset.brins));
 const pick=(a,id,n=1)=>p.evaluate(([a,id,n])=>{const s=document.querySelector(`.mxbridge select[data-${a}="${id}"]`);if(!s)return null;const o=[...s.options].filter(x=>x.value!==s.value&&x.value&&!x.disabled&&!x.value.startsWith('__'))[n-1];if(!o)return null;s.value=o.value;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));return o.value},[a,id,n]);
 /* from the Studio tab, with the mixer open and everything stopped: Play plays the song */
 await p.click('[data-tab="studio"]');await p.evaluate(()=>{if(document.getElementById('mixer').hidden)document.getElementById('mixBtn').click()});await p.waitForTimeout(400);
 ok('the mixer shows the vocals and Play song while stopped',await p.evaluate(()=>!!document.querySelector('[data-mute="song:Original vocals"]')&&!!document.querySelector('[data-songp]')));
 const ids=(await chans()).filter(x=>x!=='drums'),id=ids[0];ok('an instrument to change',!!id,ids.join());
 await pick('brins',id);await p.waitForTimeout(500);await p.evaluate(()=>document.activeElement?.blur());await p.evaluate(()=>window.__mixer.close());ok('Play starts the song',await p.evaluate(()=>window.__p16transport.owner())!=='band and drums');await p.click('#play');await p.waitForFunction(()=>window.__songPlaying()&&!window.__songHeld());await p.waitForTimeout(1200); /* Play waits for the new instrument's recordings */await heard('changed while stopped, mixer closed, then the main Play: song and vocals');
 /* while it plays */
 await p.evaluate(()=>window.__mixer.open());await p.waitForTimeout(300);
 for(const [a,i] of [['brins',id],['brcat',id],['brins','drums'],['role-of',id]]){const v=await pick(a,i);await p.waitForTimeout(700);await heard(`${a} ${i} (${v}) while it plays`)}
 await p.evaluate(()=>window.__songStop());ok('stopped',!await on());
 /* the band alone is still one click away */
 await p.click('[data-bandp]');await p.waitForTimeout(700);ok('Band without the song plays the band',await p.evaluate(()=>window.__p16transport.bandOn())&&!await on());let v=await level();ok('without the vocals',v<.01,v.toFixed(4));await p.keyboard.press('Space');await p.waitForTimeout(300);ok('Space stops it',!await p.evaluate(()=>window.__p16transport.playing()));
 /* the band was started on its own: Play goes on with the band */
 await p.evaluate(()=>window.__mixer.close());ok('then Play is the band',await p.evaluate(()=>window.__p16transport.owner())==='band and drums');
 /* a part with a sound of its own follows the mixer */
 const own2=await p.evaluate(async()=>{const F=window.__songFile,o=F.get(),vox=F.vox(),i=o.song.parts.findIndex(q=>/^(ep|gtrb?|bass|harpb?|choir)$/.test(q.slot));const q=o.song.parts[i],s=document.getElementById('snd-'+(q.slot==='choir'?'vox':q.slot)),L=[...s.options].map(x=>x.value).filter(x=>x&&!x.startsWith('__'));q.snd=L[0];F.set(o,vox);await new Promise(r=>setTimeout(r,1500));window.__mixer.open();s.value=L[1];s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));return {want:L[1],got:F.get().song.parts[i].snd,vox:window.__songVox.has()}});
 ok('a sound picked in the mixer is the song part\'s sound',own2.got===own2.want,JSON.stringify(own2));ok('vocals there after opening again',own2.vox);
 /* Song list: the vocals come along */
 {await p.evaluate(()=>window.__setlist.add());await p.waitForTimeout(200);const n=await p.evaluate(()=>document.querySelectorAll('.stl ol>li').length);await p.evaluate(()=>window.__songFile.set(null));ok('no song, no vocals',!await p.evaluate(()=>window.__songVox.has()));await p.evaluate(i=>window.__setlist.go(i),n-1);await p.waitForTimeout(1500);ok('Song list: vocals back',await p.evaluate(()=>window.__songVox.own()))}
 await b.close();console.log(`song-vocals-check: ${good} ok, ${bad} failed`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
