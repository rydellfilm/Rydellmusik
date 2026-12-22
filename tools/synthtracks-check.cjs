// Synth tracks check (src/synthtracks.js, src/rig.js): starts off, notes, chords, knob locks, clock with the band and the drum machine, song file, undo.
// Usage: node tools/synthtracks-check.cjs [url] [screenshot.png]   (start the app first: npm run dev). Exit code 1 on failure.
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const pg=await b.newPage({viewport:{width:1500,height:1000},deviceScaleFactor:process.argv[3]?2:1});const errs=[],bad=[];
 pg.on('pageerror',e=>errs.push(e.message));
 /* every message to a synth engine, with the time it was sent */
 await pg.addInitScript(()=>{window.__ev=[];const o=MessagePort.prototype.postMessage;MessagePort.prototype.postMessage=function(d,...a){if(d?.ev)for(const x of d.ev){this._k??=(window.__pk=(window.__pk||0)+1);window.__ev.push({k:this._k,...x})}return o.call(this,d,...a)}});
 /* first every note live, so the messages to the engines show what plays; notes made ahead (src/synthbake.js) are checked at the end */
 await pg.addInitScript(()=>{const W=window.Worker;window.Worker=function(...a){if(!sessionStorage.stkBake&&new Error().stack.includes('synthbake'))throw new Error('live only');return new W(...a)}});
 await pg.goto(url);await pg.waitForTimeout(3000);
 const ok=(c,t)=>{console.log((c?'✓ ':'✗ ')+t);if(!c)bad.push(t)},ev=f=>pg.evaluate(f),wait=ms=>pg.waitForTimeout(ms);
 const click=s=>pg.evaluate(s=>document.querySelector(s).click(),s),st=()=>ev(()=>JSON.parse(JSON.stringify(window.__strk.state()))),msg=()=>ev(()=>document.getElementById('stkMsg').textContent);
 const set=(s,v)=>pg.evaluate(([s,v])=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[s,String(v)]);
 const synth=()=>ev(()=>window.__ev.filter(x=>x.set||'on' in x)),clear=()=>ev(()=>{window.__ev.length=0});
 await ev(()=>{const m=document.getElementById('strkUi');if(m.classList.contains('closed'))m.querySelector('.mh').click()});
 ok(!(await st()).on,'starts off');ok(await ev(()=>[...document.querySelectorAll('[data-stks]')].every(s=>s.value&&s.options.length>40)),'each track has a sound from the list');
 /* editing */
 await click('[data-stkc="1:0"]');let T=await st();ok(T.pats[0].tr[1].st[0]?.n.length===1,'a click adds a note');
 await click('[data-stkq="0,3,7"]');T=await st();const c=T.pats[0].tr[1].st[0].n;ok(c.length===3&&c[1]-c[0]===3,'minor chord on the lowest note: '+c);
 await click('#stkUndo');T=await st();ok(T.pats[0].tr[1].st[0].n.length===1,'Undo takes the chord away again');
 await ev(()=>{const k=document.querySelector('#stkKn [data-k="cut"]');k.focus();for(let i=0;i<10;i++)k.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}))});T=await st();
 ok(T.pats[0].tr[1].st[0].lk?.cut>0&&!T.trk[1].k.cut,'a knob with a step selected is locked to that step only');
 await click('#stkDone');await click('#stkRec');for(const k of ['KeyZ','KeyC']){await pg.keyboard.press(k,{delay:20});await wait(200)}await click('#stkRec');T=await st();ok(T.pats[0].tr[1].st[0].n.length&&T.pats[0].tr[1].st[1]&&!T.pats[0].tr[1].st[2],'Record steps fills one step per key');
 await click('#stkClr');await click('#stkEx');T=await st();ok(T.pats[0].tr.every(q=>q.st.some(Boolean)),'the example fills four tracks');
 await ev(()=>{window.__p16ideasApi.S().swing=50});await clear();await pg.keyboard.press('Space');await wait(2500);ok((await synth()).length===0,'switched off, the band alone plays no synth track');
 /* with the band */
 await click('#stkOn');await wait(4500);
 const r=await ev(()=>{const e=window.__ev.filter(x=>x.on===1&&x.t);return {n:e.length,ks:new Set(e.map(x=>x.k)).size,sets:window.__ev.filter(x=>x.set).length}});
 ok(r.n>10&&r.ks===4,`four engines play with the band (${r.n} notes, ${r.ks} engines)`);
 const off=await ev(()=>{const g=window.__strk.grid(),e=[...new Set(window.__ev.filter(x=>x.on===1).slice(-30).map(x=>x.t))];return e.map(t=>{const p=g.pos+(t-g.t)/g.sd;return (p-Math.round(p))*g.sd*1000}).sort((a,b)=>Math.abs(b)-Math.abs(a))[0]});
 ok(Math.abs(off)<1,`notes land on the band's grid (worst ${off?.toFixed(2)} ms)`);
 const lk=await ev(()=>{const by={};let l=null;for(const x of window.__ev){if(x.set)l=x;else if(x.on===1&&l&&l.k===x.k&&l.t===x.t)(by[x.k]||=new Set()).add(+l.set.cut.toFixed(3))}return Object.values(by).map(s=>s.size)});
 ok(lk.length===4&&lk.filter(n=>n===2).length===2,'every note brings its own knobs; the locked steps differ: '+lk);
 await pg.keyboard.press('Space');await wait(600);const n0=(await synth()).length;await wait(800);ok((await synth()).length===n0,'Stop stops the tracks');
 /* alone, together with the drum machine */
 await ev(()=>document.getElementById('vdOn').click());await click('#stkPlay');await wait(1500);
 const cl=await ev(()=>({v:document.getElementById('vdPlay').textContent,s:document.getElementById('stkPlay').textContent}));ok(/Stop/.test(cl.v)&&/Stop/.test(cl.s),'Play alone starts the drum machine too when it is on');
 const same=await ev(async()=>{const sd=60/window.__p16ideasApi.S().bpm/4,L=window.__strk.at().local,V=window.__strk.other();const d=(L.t-V.t)/sd-(L.p-V.p);return Math.abs(d*sd*1000)});ok(same<.01,`one clock for both (${same.toFixed(4)} ms apart)`);
 const lev=await ev(async()=>{const ac=window.__strk.outs()[0].context,an=window.__strk.outs().map(g=>{const a=ac.createAnalyser();a.fftSize=8192;g.connect(a);return a}),m=an.map(()=>0),B=new Float32Array(8192);for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,100));an.forEach((a,j)=>{a.getFloatTimeDomainData(B);m[j]=Math.max(m[j],Math.sqrt(B.reduce((s,x)=>s+x*x,0)/8192))})}return m.map(x=>+(20*Math.log10(x+1e-9)).toFixed(1))});
 ok(lev.every(x=>x>-50&&x<-3),'all four tracks sound (loudest moment, dB): '+lev);
 ok(await ev(()=>/Synth track 1/.test(document.getElementById('mixer')?.textContent||'')||!!window.__mixer),'mixer present');
 await click('#vdPlay');await wait(200);ok(await ev(()=>!window.__strk.at().local),'stopping one stops both');
 await click('[data-stkp="1"]');ok((await st()).pat===1,'pattern B');await click('[data-stkp="0"]');
 /* song file */
 const t0=await st(),vp=await ev(()=>document.querySelector('[data-vds="0:3"]').className);const doc=await ev(()=>window.__p16.state());ok(doc.machines?.tracks?.pats&&doc.machines.drums&&doc.machines.synths,'the song state holds tracks, drum machine and synths');
 await click('#stkClr');await click('[data-vds="0:3"]');await set('[data-stks="0"]',await ev(()=>document.querySelector('[data-stks="0"]').options[3].value));const changed=await st();
 await pg.evaluate(d=>window.__p16.openState(d),doc);await wait(400);let t1=await st();ok(JSON.stringify(t1.pats)===JSON.stringify(t0.pats)&&JSON.stringify(t1.trk)===JSON.stringify(t0.trk)&&t1.on===1,'opening the song brings the tracks back, switched on as saved');
 ok(await ev(()=>document.querySelector('[data-vds="0:3"]').className)===vp,'and the drum machine pattern');
 ok(await ev(()=>!('machines' in window.__p16ideasApi.S())),'the band\'s own settings stay clean');
 await ev(()=>document.activeElement?.blur());await pg.keyboard.press('Control+z');await wait(400);t1=await st();ok(JSON.stringify(t1.pats)===JSON.stringify(changed.pats)&&t1.trk[0].snd===changed.trk[0].snd,'Ctrl+Z brings back what was there before');
 const {machines,...old}=doc;await pg.evaluate(d=>window.__p16.openState(d),old);await wait(300);const t2=await st();ok(!t2.on&&JSON.stringify(t2.pats)===JSON.stringify(changed.pats),'a song from before this: tracks off, patterns kept');
 await pg.evaluate(d=>window.__p16.openState(d),doc);await wait(600);
 if(process.argv[3]){await click('[data-stkc="0:7"]');const e=await pg.$('#strkUi');await e.scrollIntoViewIfNeeded();await wait(300);await e.screenshot({path:process.argv[3]})}
 await pg.reload();await wait(2500);t1=await st();ok(!t1.on&&JSON.stringify(t1.pats)===JSON.stringify(t0.pats),'after a restart: patterns kept, off');
 /* notes made ahead: the same pattern, with the synths themselves asleep except on a gliding track */
 await ev(()=>{sessionStorage.stkBake=1});await pg.reload();await wait(2500);await click('#stkPlay');await wait(9000);
 const bk=await ev(async()=>{const live=[0,0,0,0];for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,100));Object.entries(window.__strk.engines()).forEach(([k,e])=>{if(e.vs?.sounding()||e.ic?.sounding())live[k]++})}return {...window.__strk.bake(),live}});
 ok(bk.done>10&&!bk.wait&&bk.live.slice(0,3).every(x=>!x),'notes are made ahead and the synths rest: '+JSON.stringify(bk));
 const bl=await ev(async()=>{const o=window.__strk.outs(),ac=o[0].context,an=o.map(g=>{const a=ac.createAnalyser();a.fftSize=8192;g.connect(a);return a}),m=an.map(()=>0),B=new Float32Array(8192);for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,100));an.forEach((a,j)=>{a.getFloatTimeDomainData(B);m[j]=Math.max(m[j],Math.sqrt(B.reduce((s,x)=>s+x*x,0)/8192))})}return m.map(x=>+(20*Math.log10(x+1e-9)).toFixed(1))});
 ok(bl.every(x=>x>-50&&x<-3),'and all four still sound: '+bl);await click('#stkPlay');
 ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();console.log(bad.length?bad.length+' failed':'all ok');process.exit(bad.length?1:0)})();
