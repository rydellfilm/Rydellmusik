// Keyboard -> step sequencer check (src/synth.js): Record steps, Rest, Copy keyboard loop, held notes, place against the band, old buttons.
// Usage: node tools/seq-keys-check.cjs [url]   (start the app first: npm run dev). Exit code 1 on failure.
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1500,height:1000}});const errs=[],bad=[];
 pg.on('pageerror',e=>errs.push(e.message));await pg.goto(url);await pg.waitForTimeout(3000);
 const ok=(c,t)=>{console.log((c?'✓ ':'✗ ')+t);if(!c)bad.push(t)};
 const click=id=>pg.evaluate(id=>document.getElementById(id).click(),id),msg=()=>pg.evaluate(()=>document.getElementById('sqMsg').textContent);
 const set=(id,v)=>pg.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[id,String(v)]);
 const seq=()=>pg.evaluate(()=>{const q=JSON.parse(localStorage.getItem('pulse16synth')).seq;return {...q,abs:q.st.map(s=>s.g?q.root+s.n:null)}});
 const key=async k=>{await pg.keyboard.press(k,{delay:20});await pg.waitForTimeout(40)};
 await set('syOct',4);await click('sqClr');
 await key('KeyZ');ok((await seq()).abs.every(m=>m===48),'keys do nothing to the steps when Record steps is off');
 await click('sqRec');await key('KeyZ');await key('KeyC');await click('sqRest');await key('KeyB');let q=await seq();
 ok(q.abs.slice(0,4).join()==='60,64,,67','each key fills the next step, Rest leaves one silent: '+q.abs.slice(0,4));
 ok(q.abs.slice(4).every(m=>m===48),'the other steps are untouched');
 ok(await pg.evaluate(()=>document.querySelector('.sq-pad.rec')?.dataset.sqp)==='4','the next step is marked');
 await click('sqRec');await key('KeyZ');ok((await seq()).abs[4]===48,'stop recording steps');
 await set('sqLen',4);await click('sqRec');for(const k of ['KeyZ','KeyX','KeyC','KeyV','KeyB'])await key(k);q=await seq();
 ok(q.abs.slice(0,5).join()==='60,62,64,65,48'&&/All 4/.test(await msg()),'stops by itself after the last step');
 await set('sqLen',16);await set('syOct',6);await click('sqClr');await click('sqRec');await key('KeyM');const msg0=msg();await msg0;await click('sqRec');q=await seq();
 ok(q.abs[0]===83&&q.abs[1]===48&&/octave/.test(await msg0),'a very high key goes down one octave and says so, the others keep their pitch: '+q.abs[0]);ok(q.st.every(s=>s.n>=-12&&s.n<=24),'all pitches within the sliders');
 /* keyboard loop: 4 bars with known notes */
 await set('sqRoot',48);
 const kl=(ev,x={})=>pg.evaluate(([ev,x])=>{const S=window.__p16ideasApi.S();S.kl={bars:4,L:64,q:0,on:false,ph:0,ev:ev.map(([p,m,d])=>({p,m,d,v:.8,o:{snd:'lead'}})),...x}},[ev,x]);
 await kl([]);await click('sqKl');ok(/empty/.test(await msg()),'an empty loop says so and changes nothing');
 await kl([[63.8,60,1],[4.2,63,4],[7.9,67,1],[8.1,70,1],[18,72,1],[40,58,2]]);await click('sqKl');q=await seq();
 ok(q.abs[0]===60&&q.abs[4]===63&&q.abs[8]===70&&q.abs.filter(x=>x!=null).length===3,'bar 1 copied to the nearest steps, chord keeps the top note: '+q.abs);
 ok(q.st[4].d===4,'a held note is held');ok(/left out/.test(await msg()),'message: '+await msg());
 await set('sqKlBar',2);await click('sqKl');q=await seq();ok(q.abs[2]===72&&q.abs.filter(x=>x!=null).length===1&&q.o===16,'bar 2');
 await set('sqKlBar',4);const was=JSON.stringify(await seq());await click('sqKl');ok(/No notes/.test(await msg())&&JSON.stringify(await seq())===was,'empty bar: nothing is overwritten');
 await set('sqKlBar',1);await set('sqRate','4');await click('sqKl');q=await seq();ok(q.abs[0]===60&&q.abs[10]===58&&/whole loop/.test(await msg()),'1/4 takes all 4 bars: '+await msg());
 /* in place against the band */
 await set('sqRate','16');await kl([[0,60,1],[4,63,1],[8,67,1]],{ph:16});await click('sqKl');await pg.keyboard.press('Space');await pg.waitForTimeout(2300);await click('sqRun');
 const got=await pg.evaluate(async()=>{let r=[];for(let i=0;i<40;i++){await new Promise(f=>setTimeout(f,25));const n=document.querySelector('.sq-pad.now'),a=window.__p16ideasApi;if(n)r.push(+n.dataset.sqp)}return r});
 ok(new Set(got).size>4,'sequencer runs with the band');
 const ph=await pg.evaluate(()=>window.__sqAt?.());ok(ph&&ph.off===0,'step 1 falls on bar 1 of the band: '+JSON.stringify(ph));
 await click('sqRun');await pg.keyboard.press('Space');
 await click('sqRnd');q=await seq();ok(q.o===undefined&&q.st.every(s=>!s.d),'Randomize as before');await click('sqClr');ok((await seq()).abs.every(m=>m!=null),'Clear as before');
 /* sound: same as the keyboard, live, or the Oscillator. Counts notes reaching each synth's worklet node */
 const cnt=async(snd,kb)=>{await set('sqSnd',snd);await set('syKbSnd',kb);await pg.waitForTimeout(250);await pg.evaluate(()=>{window.__cnt=new Map()});await pg.waitForTimeout(700);return pg.evaluate(()=>[...window.__cnt.keys()].sort().join())};
 await pg.evaluate(()=>{window.__cnt=new Map();let n=0;const o=MessagePort.prototype.postMessage;MessagePort.prototype.postMessage=function(d,...a){if(JSON.stringify(d)?.match(/"on"/)){this._n??=++n;window.__cnt.set(this._n,1)}return o.call(this,d,...a)}});
 await click('sqRun');const pd=await cnt('kb','polyd'),jd=await cnt('kb','juno'),oo=await cnt('kb','osc'),of=await cnt('osc','polyd'),ld=await cnt('kb','lead');await click('sqRun');
 ok(pd&&jd&&oo&&new Set([pd,jd,oo]).size===3,`sequencer follows the keyboard's sound while running (Poly D ${pd}, Juno ${jd}, Oscillator ${oo})`);
 ok(of===oo,'Sound: Oscillator stays on the Oscillator');ok(ld==='','a recorded keyboard instrument uses no synth');
 if(process.argv[3]){await kl([[0,60,1],[4,63,4],[8,67,1],[12,70,2]]);await click('sqKl');await click('sqRec');await key('KeyZ');await key('KeyC');const e=await pg.$('#sySeq');await e.scrollIntoViewIfNeeded();await e.screenshot({path:process.argv[3]})}
 ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();console.log(bad.length?bad.length+' failed':'all ok');process.exit(bad.length?1:0)})();
