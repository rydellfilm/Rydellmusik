// Amps, cabinets and drum mics in a real browser: node tools/amps-mics-check.cjs [url] [out folder for screenshots]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/',shots=process.argv[3];let bad=0,good=0;
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const p=await b.newPage({viewport:{width:1600,height:950},deviceScaleFactor:shots?2:1});p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.goto(url+(url.includes('?')?'&':'?')+'debug');await p.waitForTimeout(3500);
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,typeof x==='string'?x:JSON.stringify(x))}else good++},W=ms=>p.waitForTimeout(ms);
const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(window.__p16ideasApi.S()))),set=(s,v)=>p.evaluate(([s,v])=>{const e=document.querySelector(s);if(!e)throw Error('no '+s);e.value=v;for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))},[s,String(v)]),click=s=>p.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(x=>x.offsetParent)||document.querySelector(s);if(!e)throw Error('no '+s);e.click()},s),G=id=>p.evaluate(id=>__p16.ampGet(id),id);
let s=await S();ok('nothing picked from the start',!s.acab&&!s.mic,[s.acab,s.mic]);
/* the lists: every amp once, the instrument's own first */
const lists=await p.evaluate(()=>['gtr','bass','harp'].map(id=>{const e=document.getElementById('amp-'+id);return {id,first:e.querySelector('optgroup').label,n:e.options.length,u:new Set([...e.options].map(o=>o.value)).size,all:__p16.ampGet(id).models.length}}));
for(const l of lists)ok('amp list '+l.id,l.n===l.u&&l.n===l.all&&l.first.startsWith(l.id==='bass'?'Bass':l.id==='gtr'?'Guitar':'')&&l.n>28,l);
await click('#play');await W(1500);
await p.evaluate(()=>{for(const id of ['gtr','bass','ep']){const b=document.querySelector(`[data-bo="${id}"]`);if(b.getAttribute('aria-pressed')!=='true')b.click()}});
/* the mixer's Edit has the amp, and all copies follow */
await p.keyboard.press('F2');await W(900);await p.evaluate(()=>{localStorage.setItem('pulse16edtab','amp')});await click('#mixer [data-edit="gtr"]');await W(400);
ok('Edit shows amp, cabinet and mic',await p.evaluate(()=>['model','cab','mic'].every(k=>document.querySelector(`#mixer .mxed .edp[data-p=amp] [data-am2="gtr|${k}"]`)?.offsetParent)));
await set('#mixer .mxed [data-am2="gtr|model"]','AC30 chime (Vox-style)');await W(150);await set('#mixer .mxed [data-am2="gtr|cab"]','4x12');await W(150);await set('#mixer .mxed [data-am2="gtr|mic"]','far');await W(300);
s=await S();ok('amp, cabinet and mic are saved',s.amp.gtr==='AC30 chime (Vox-style)'&&s.acab?.gtr?.c==='4x12'&&s.acab.gtr.mic==='far',s.acab);
ok('the card follows the mixer',await p.evaluate(()=>document.getElementById('amp-gtr').value==='AC30 chime (Vox-style)'));if(shots)await p.screenshot({path:shots+'/1-mixer-amp.png'});
await click('#mixer .mxed [data-ampwin="gtr"]');await W(400);ok('Amp window opens for the same instrument',await p.evaluate(()=>window.__ampWin.isOpen()&&window.__ampWin.part()==='gtr'&&!!document.querySelector('#ampWin [data-am2="gtr|cab"]')));if(shots)await p.screenshot({path:shots+'/2-amp-window.png'});
await set('#ampWin [data-am2="gtr|model"]','Rectifier (Mesa-style)');await W(200);let g=await G('gtr');ok('another amp keeps the cabinet and mic',g.cab==='4x12'&&g.mic==='far',g);await p.evaluate(()=>window.__ampWin.close());
/* the measured amps: standard for electric guitar, wired in, and another cabinet takes the real one out */
await set('#snd-gtr','Recorded solid-body crunch');await W(900);s=await S();ok('Marshall is the standard',s.amp.gtr==='Marshall crunch (JCM2000)',s.amp.gtr);const wire=()=>p.evaluate(()=>{const n=__p16.ampNode('gtr');return [n.wired.join(),n.c3?.buffer.length]});let w0=await wire();ok('measured amp is in the chain',/cg,c1,s1,c2,s2,c3/.test(w0[0])&&!/,sh,/.test(w0[0]),w0);
await set('#mixer .mxed [data-am2="gtr|cab"]','1x12');await W(700);await W(900);let w1=await wire();ok('another cabinet replaces the real one',w1[1]<w0[1]*.8&&/cb1/.test(w1[0]),[w0,w1]);await set('#mixer .mxed [data-am2="gtr|cab"]','');await W(700);
await set('#mixer .mxed [data-am2="gtr|model"]','British crunch');await W(700);w1=await wire();ok('back to a model takes the measured amp out',!/c1/.test(w1[0].replace(/cb1/,''))&&/,sh,/.test(w1[0]),w1);
/* two amps after each other are pointed out */
await set('#snd-gtr','Studio crunch guitar (amp capture)');await W(300);await set('#mixer .mxed [data-am2="gtr|model"]','British crunch');await W(400);ok('warns about two amps',await p.evaluate(()=>!!document.querySelector('#mixer .mxed .amnote.warn')?.offsetParent));
/* organ: its own rotary speaker steps aside for an organ amp */
await set('#snd-ep','Hammond M100 (gospel)');await W(2500);g=await G('ep');ok('organ: organ amps first, built-in rotary',g.kind==='Organ'&&g.rec==='rotary'&&!g.cabk,g);
await click('#mixer [data-edit="ep"]');await W(300);await set('#mixer .mxed [data-am2="ep|model"]','Rotary speaker, clean tube amp (Leslie 122-style)');await W(500);g=await G('ep');ok('rotary cabinet, speed shown',g.cabk==='rotary'&&await p.evaluate(()=>!!document.querySelector('#mixer .mxed [data-am2="ep|rot"]')),g);if(shots)await p.screenshot({path:shots+'/3-orgel.png'});
/* reset takes the cabinet and mic away */
await click('#mixer .mxed [data-reset="ep"]');await W(300);s=await S();ok('Reset clears cabinet',!s.acab?.ep);
/* drum mics */
await p.evaluate(()=>localStorage.setItem('pulse16edtab','mics'));await click('#mixer [data-edit="drums"]');await W(400);ok('drums: Mics tab',await p.evaluate(()=>!!document.querySelector('#mixer .mxed .edp[data-p=mics] [data-mic2=room]')?.offsetParent));
const kits=await p.evaluate(()=>[...document.querySelectorAll('#kit option')].map(o=>o.value)),real={'Studio drums':1,'Rock studio kit (DRS)':1,'Rock kit (DRS)':1,'Studio kit (Naked)':1,'Big Rusty rock kit':1,'Vintage kit (Unruly)':1};
for(const k of ['Rock studio kit (DRS)','Big Rusty rock kit','Studio drums','Studio drums II']){await set('#kit',k);await W(500);await set('#mixer .mxed [data-mic2=set]','live');let st;for(let i=0;i<80;i++){await W(500);st=await p.evaluate(()=>__p16.micState());if(!real[k]||st.done)break}
 const m=await p.evaluate(()=>__p16.micGet());ok(k+': mics loaded',real[k]?st.done:st.bus&&!st.q,st);ok(k+': says what is recorded',real[k]?m.caps.oh==='rec':m.caps.oh==='imi'&&/imitated/.test(m.note),m);ok(k+': both panels agree',await p.evaluate(()=>[...document.querySelectorAll('[data-micp]')].length>=2&&new Set([...document.querySelectorAll('[data-micp]')].map(x=>[...x.querySelectorAll('input')].map(i=>i.value).join())).size===1));if(shots&&(k==='Rock studio kit (DRS)'||k==='Studio drums II'))await p.screenshot({path:`${shots}/4-mikar-${real[k]?'riktiga':'imiterade'}.png`})}
await set('#mixer .mxed [data-mic2=set]','');await W(500);s=await S();ok('the standard = nothing saved, no imitated mics',!s.mic&&!(await p.evaluate(()=>__p16.micState().bus)),s.mic);
const st=()=>p.evaluate(()=>__p16.micState()),kit0=(await S()).kit;ok('standard: the kit in a real room',(await st()).room,await st());
await set('#mixer .mxed [data-mic2=set]','mix');await W(500);ok('as the kit was mixed: no room',!(await st()).room&&(await S()).mic?.set==='mix',await st());
await set('#mixer .mxed [data-mic2=set]','big');await W(500);ok('bigger room',(await st()).room);await set('#mixer .mxed [data-mic2=set]','');
await set('#kit','TR-808');await W(900);ok('a drum machine stays dry',!(await st()).room,await st());await set('#kit',kit0);await W(1500);ok('the room comes back with the kit',(await st()).room,await st());
await set('#mixer .mxed [data-mic2=room]',150);await W(800);await click('#mixer .mxed [data-reset="drums"]');await W(300);s=await S();await W(400);ok('Reset clears the mics',!s.mic&&!(await p.evaluate(()=>__p16.micState().bus)),s.mic);await p.evaluate(()=>__p16.undo());await W(500);s=await S();ok('Ctrl+Z brings them back',s.mic?.room===150&&await p.evaluate(()=>__p16.micState().room),s.mic);
/* an old song: faders from before the panel only ever worked on Studio drums */
await p.evaluate(()=>{const s=__p16ideasApi.S();s.mic={oh:40};s.kit='Rock kit (DRS)'});ok('old fader values stay out of other kits',(await p.evaluate(()=>__p16.micGet())).set==='');
/* a genre is the whole sound */
await p.evaluate(()=>{__p16.micSet('set','far');__p16.ampSet('gtr','cab','1x12')});await set('#preset','Punk');await W(800);s=await S();ok('a genre clears cabinets and mics',!s.mic&&!Object.keys(s.acab||{}).length,[s.mic,s.acab]);
console.log(bad?`amps-mics-check: ${bad} failed, ${good} ok`:`amps-mics-check ok: ${good} checks`);await b.close();process.exit(bad?1:0)})();
