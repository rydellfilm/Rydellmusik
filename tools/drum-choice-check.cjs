// Mixer > Choose drums in a real browser: a drum taken out goes silent while playing, one taken in plays, the grid's M and the mixer agree,
// the choice survives a reload, and a new genre brings its whole kit back. node tools/drum-choice-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:1600,height:950}});p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.goto(url);await p.waitForTimeout(4500);
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(window.__p16ideasApi.S())));
/* which drums are hit during ms milliseconds, read from their meters (a meter needs about 1.5 s to fall after the last hit) */
const heard=ms=>p.evaluate(ms=>new Promise(r=>{const H=new Set(),t0=performance.now();(function f(){document.querySelectorAll('#mixer .mxbridge [data-dk]').forEach(c=>{if((c.querySelector('[data-dkmeter]')._m?.h||0)>20)H.add(c.dataset.dk)});performance.now()-t0<ms?setTimeout(f,25):r([...H])})()}),ms);
const js=s=>p.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(x=>x.offsetParent);if(!e)throw Error('no '+s);e.click()},s);
const tick=async id=>{if(!await p.$('.dkchm'))await js('#mixer [data-dkchoose]');await js(`[data-dktick=${id}]`)};
const genre=async(g,off)=>{await p.evaluate(([g,off])=>{const e=document.getElementById('preset');e.value=g;e.dispatchEvent(new Event('change',{bubbles:true}));if(off){const r=document.getElementById('rdrum');r.value='off';r.dispatchEvent(new Event('change',{bubbles:true}))}},[g,off]);await p.waitForTimeout(1200)};
await p.evaluate(()=>{localStorage.setItem('pulse16mixview','bridge');localStorage.setItem('pulse16mixkitall','1')});await p.reload();await p.waitForTimeout(4500);
await p.keyboard.press('F2');await p.waitForTimeout(500);await js('#mixer [data-more=drums]');await js('[data-part="drums|kit"]');
for(const off of [false,true]){const n=off?'programmed beat':'real drummer';await genre('Rock',off);
 if(!await p.evaluate(()=>__p16.playing()))await p.evaluate(()=>document.getElementById('play').click());await p.waitForTimeout(1500);
 let h=await heard(5000);ok(n+': kick, snare play',h.includes('kick')&&h.includes('snare'),h.join());ok(n+': no shaker',!h.includes('sh'));
 await tick('snare');await tick('sh');await p.waitForTimeout(1700);h=await heard(5000);
 ok(n+': snare out',!h.includes('snare'),h.join());ok(n+': kick still in',h.includes('kick'));ok(n+': shaker in',h.includes('sh'),h.join());
 ok(n+': menu stays open',!!await p.$('.dkchm'));
 ok(n+': beat untouched',await p.evaluate(()=>{const s=window.__p16ideasApi.S();return JSON.stringify(s.pat)===s.beatSig}));
 ok(n+': grid M lit',await p.evaluate(()=>document.querySelector('#grid [data-m="1"]').classList.contains('on')));
 await p.evaluate(()=>document.querySelector('#grid [data-m="1"]').click());await p.waitForTimeout(1500);
 ok(n+': grid M puts it back in the mixer',await p.evaluate(()=>document.querySelector('#mixer .mxbridge [data-dkon=snare]').textContent==='On'));h=await heard(3500);ok(n+': snare back',h.includes('snare'),h.join());
 await tick('sh');await p.waitForTimeout(1700);h=await heard(2500);ok(n+': shaker out again',!h.includes('sh'),h.join())}
/* solo on one drum: with that drum's own level at 0 the whole mix must be silent, whatever else plays (band and a held keyboard note); solo off brings all back */
const peak=ms=>p.evaluate(ms=>new Promise(r=>{const c=__p16.ctx(),a=c.createAnalyser();a.fftSize=8192;__p16.master().connect(a);const d=new Float32Array(8192);let m=0;const t0=performance.now(),i=setInterval(()=>{a.getFloatTimeDomainData(d);for(const v of d)if(Math.abs(v)>m)m=Math.abs(v);if(performance.now()-t0>ms){clearInterval(i);__p16.master().disconnect(a);r(+(20*Math.log10(m+1e-9)).toFixed(1))}},100)}),ms);
const tone=on=>p.evaluate(on=>{const c=__p16.ctx();if(on){const o=window.__t=c.createOscillator(),g=c.createGain();g.gain.value=.2;o.connect(g);g.connect(__p16.out());g.connect(__p16.verb());o.start()}else window.__t.stop()},on); /* stands in for a synth, a song or a loop that plays straight into the mix and the shared reverb */
await p.evaluate(()=>document.querySelector('.dkchm')?.remove());await tone(true);const full=await peak(2500);
/* the comp alone, drums muted: it must be clearly heard before the solo, or the silence below proves nothing */
await tone(false);const mute=v=>p.evaluate(v=>{const s=window.__p16ideasApi.S();if(v){window.__v=s.vol.slice();s.vol.fill(0)}else s.vol.splice(0,99,...window.__v)},v);await mute(true);await p.waitForTimeout(2500);const comp=await peak(4000);ok('the comp plays before the solo',comp>-35,comp);console.log('comp alone',comp,'dB, on:',await p.evaluate(()=>{const s=window.__p16ideasApi.S();return Object.keys(s.bon).filter(k=>s.bon[k]).map(k=>k+' '+s.snd[k]).join(', ')}));await mute(false);await tone(true);const s0=JSON.stringify((await S()).bon);
await js('#mixer .mxbridge [data-dks=kick]');await p.waitForTimeout(1900);let h=await heard(3000);ok('solo: only the kick of the drums',h.join()==='kick',h.join());
ok('solo: the button says so',(await p.evaluate(()=>[...document.querySelectorAll('[data-dkcount]')].find(e=>e.offsetParent).textContent))==='Solo: Kick');
const kick=await peak(2500);ok('solo: the kick is heard',kick>-40,kick);
const kv=await p.evaluate(()=>{const s=window.__p16ideasApi.S(),v=s.vol[0];s.vol[0]=0;return v});await p.waitForTimeout(3500);const rest=await peak(2500);ok('solo: every other instrument is silent',rest<-55,rest);console.log('everything but the soloed drum',rest,'dB');await p.evaluate(v=>{window.__p16ideasApi.S().vol[0]=v},kv);
await js('#mixer .mxbridge [data-dks=kick]');await p.waitForTimeout(1200);const back=await peak(2500);await tone(false);ok('solo off: all back',Math.abs(back-full)<6&&s0===JSON.stringify((await S()).bon),[full,back].join());
/* a drum outside the beat comes in only while its solo lasts */
await js('#mixer .mxbridge [data-dks=cb]');await p.waitForTimeout(300);ok('solo brings the cowbell in',!!(await S()).dxt?.cb);await js('#mixer .mxbridge [data-dks=cb]');await p.waitForTimeout(300);ok('and out again',!(await S()).dxt?.cb&&!(await S()).dmx?.cb);
/* the view stays where it is when a drum is switched, in a low window */
await p.setViewportSize({width:1400,height:620});for(const v of ['bridge','edit','all']){await p.evaluate(v=>{localStorage.setItem('pulse16edtab','amp');document.querySelector(`#mixer [data-view=${v}]`).click();if(v==='edit')document.querySelector('.mxtabs [data-edit=drums]').click();if(v==='all'&&![...document.querySelectorAll('.mxkitg')].length)document.querySelector('.mxs [data-kitx]').click()},v);await p.waitForTimeout(500);
 for(const id of ['conga','cb']){const y=()=>p.evaluate(id=>{const r=[...document.querySelectorAll(`#mixer [data-dkon=${id}]`)].find(e=>e.offsetParent).getBoundingClientRect();return [Math.round(r.left),Math.round(r.top)]},id);await p.evaluate(id=>[...document.querySelectorAll(`#mixer [data-dkon=${id}]`)].find(e=>e.offsetParent).scrollIntoView({block:'end',inline:'end'}),id);await p.waitForTimeout(200);
  for(const w of ['on','off']){const a=await y();await js(`#mixer [data-dkon=${id}]`);await p.waitForTimeout(400);const c=await y();ok(`${v}: ${id} ${w} stays in place`,Math.abs(a[0]-c[0])<3&&Math.abs(a[1]-c[1])<3,a+' -> '+c)}}}
ok('the view is not switched',await p.evaluate(()=>document.getElementById('mixer').dataset.view)==='all');await p.setViewportSize({width:1600,height:950});await js('#mixer [data-view=bridge]');
await tick('kick');await tick('cb');await p.waitForTimeout(700);
await p.reload();await p.waitForTimeout(4500);let s=await S();ok('choice survives a reload',s.dmx?.kick?.m&&s.dxt?.cb,JSON.stringify([s.dmx,s.dxt]));
await genre('Punk');s=await S();ok('a genre brings its own kit back',!s.dmx?.kick?.m&&!s.dxt?.cb,JSON.stringify([s.dmx,s.dxt]));
console.log(`drum choice: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e.message);process.exit(1)});
