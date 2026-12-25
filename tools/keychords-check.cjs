// Chords on the Keyboard in a real browser: hold several keys (computer keys, mouse with Hold keys) and every note must be in the sound that comes out,
// also for one-note players (sax, lead guitar, bass). "Several keys: glide" must still give one sliding note.
// node tools/keychords-check.cjs [url] [1|2|3] [picture.png]   (1, 2 = instruments, 3 = mouse, glide, one-voice synth, loop; none = all)
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/',G=process.argv[3]||'123';let bad=0;
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const c=await b.newContext({viewport:{width:1500,height:950}});
await c.route(/smpldsnds\.github\.io\//,async r=>{const m=r.request().url().match(/github\.io\/([^/]+)\/(.*)/);try{await r.fulfill({response:await r.fetch({url:`https://raw.githubusercontent.com/smpldsnds/${m[1]}/main/${m[2]}`})})}catch(e){r.abort().catch(()=>{})}});
const p=await c.newPage();const ok=(t,v,x='')=>{console.log((v?'✓ ':'✗ ')+t+(x?'  '+x:''));if(!v)bad++};p.on('pageerror',e=>ok('page error '+e.message,false));
await p.goto(url+'?debug');await p.waitForTimeout(3000);
const set=(id,v)=>p.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[id,String(v)]);
const click=id=>p.evaluate(id=>document.getElementById(id).click(),id),wait=ms=>p.waitForTimeout(ms);
const note=(m,t)=>p.evaluate(([m,t])=>document.querySelector(`#syKb [data-m="${m}"]`).dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:1,buttons:1})),[m,t]);
/* level (dB) at the pitch of each note, +-30 cents, in what the app sends to the speakers */
const hear=(ns)=>p.evaluate(async ns=>{const P=window.__P16,ac=P.ceil.context,a=window.__an||(window.__an=(()=>{const x=ac.createAnalyser();x.fftSize=32768;x.smoothingTimeConstant=0;P.ceil.connect(x);return x})());
 const d=new Float32Array(a.frequencyBinCount);a.getFloatFrequencyData(d);return ns.map(m=>{let mx=-200;for(let c=-30;c<=30;c+=5){const i=Math.round(440*2**((m-69+c/100)/12)/ac.sampleRate*32768);mx=Math.max(mx,d[i])}return Math.round(mx)})},ns);
const K={0:'KeyZ',4:'KeyC',7:'KeyB'};
const chord=async()=>{for(const k of [0,4,7]){await p.keyboard.down(K[k]);await wait(120)}await wait(900)},up=async()=>{for(const k of [0,4,7])await p.keyboard.up(K[k]);await wait(100)};
const marked=()=>p.evaluate(()=>[...document.querySelectorAll('#syKb .k.on')].map(x=>+x.dataset.m).join());
await p.evaluate(()=>document.activeElement?.blur());await set('syOct',4);await hear([60]).catch(()=>{});
ok('chord is the standard',await p.evaluate(()=>document.getElementById('syKbMulti').value)==='chord');
const load=async o=>{for(let i=0;i<40;i++){await p.keyboard.down('KeyZ');await wait(700);const [l]=await hear([12*(o+1)]);await p.keyboard.up('KeyZ');await wait(300);if(l>-75)return true}return false};
const three=(l,q)=>Math.min(...l.slice(0,3))>-75&&Math.max(...l.slice(0,3))-Math.min(...l.slice(0,3))<30;
const ALL=[['lead','Tenor sax',4],['lead','Violins (section)',4],['lead','Clean lead guitar',4],['guitar','Recorded solid-body clean',4],['piano','Tonewheel organ (jazz)',4],['bass','Jazz bass',3],['osc','',4],['juno','',4]];
for(const [snd,inst,o] of ALL.filter((x,i)=>G.includes(i<4?'1':'2'))){
 await set('syKbSnd',snd);if(inst)await set('syKbInst',inst);await set('syOct',o);const B=12*(o+1),N=[B,B+4,B+7];if(!await load(o)){ok(`${inst||snd} loads`,false);continue}await wait(1500);
 await chord();const l=await hear(N),mk=await marked();await up();ok(`${inst||snd}: three held keys sound together`,three(l)&&mk===N.join(),l.join(' / ')+' dB');
 await wait(1800);const q=await hear(N);ok(`${inst||snd}: quiet after letting go`,Math.max(...q)<Math.max(...l)-15&&await marked()==='',q.join(' / ')+' dB')}
if(G.includes('3')){
/* let one go, the others stay */
await set('syKbSnd','lead');await set('syKbInst','Tenor sax');await set('syOct',4);ok('sax loads',await load(4));await wait(1500);await chord();await p.keyboard.up('KeyC');await wait(1500);{const l=await hear([60,64,67]);ok('letting one key go leaves the others',l[0]-l[1]>15&&l[2]-l[1]>15,l.join(' / ')+' dB')}await up();await wait(1200);
/* mouse */
await click('syHold');for(const m of [60,64,67]){await note(m,'pointerdown');await wait(60);await note(m,'pointerup');await wait(60)}await wait(1100);{const l=await hear([60,64,67]);ok('mouse with Hold keys: three clicks make a chord',three(l)&&await marked()==='60,64,67',l.join(' / ')+' dB, lit '+await marked())}
await note(64,'pointerdown');await note(64,'pointerup');await wait(200);ok('clicking a held key lets it go',await marked()==='60,67',await marked());await click('syHold');await wait(1500);ok('Hold keys off lets go of all',await marked()===''&&Math.max(...await hear([60,67]))<-60,(await hear([60,67])).join(' / ')+' dB');
/* drag glides one note */
await set('syGlide',60);await note(60,'pointerdown');await wait(200);await p.evaluate(()=>{const r=document.querySelector('#syKb [data-m="64"]').getBoundingClientRect();window.scrollTo(0,0);const q=document.querySelector('#syKb [data-m="64"]');q.scrollIntoView({block:'center'});const z=q.getBoundingClientRect();document.querySelector('#syKb [data-m="60"]').dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:1,buttons:1,clientX:z.x+z.width/2,clientY:z.bottom-5}))});await wait(1200);{const l=await hear([60,64]);ok('dragging still glides the note',l[1]-l[0]>15&&await marked()==='64',l.join(' / ')+' dB')}await note(60,'pointerup');await wait(100);ok('and it lets go',await marked()==='');
/* the old way is still there */
await set('syKbMulti','glide');await chord();{const l=await hear([60,64,67]);ok('Several keys: glide = one sliding note',l[2]-l[0]>15&&l[2]-l[1]>15,l.join(' / ')+' dB')}await up();await wait(1200);await set('syKbMulti','chord');
/* one-voice synth */
await set('syKbSnd','polyd');await p.evaluate(()=>{const f=window.__p16fit?.('polyd');if(f)f.put({...f.get(),mode:0})});await wait(500);await chord();const tip=await p.evaluate(()=>!!document.getElementById('syPoly'));ok('Poly D on Mono: tip with a button',tip);await up();if(tip){await click('syPoly');await wait(300);await chord();const l=await hear([48,52,55,60,64,67]);const lo=l.slice(0,3),hi=l.slice(3);ok('and then it plays chords',three(lo)||three(hi),l.join(' / ')+' dB');await up()}
/* keyboard loop keeps chords */
await set('syKbSnd','lead');await p.evaluate(()=>{const S=window.__p16ideasApi.S();S.kl=null});await click('kbLoopRec');await wait(5000);await chord();await up();const ev=await p.evaluate(()=>window.__p16ideasApi.S().kl?.ev?.map(e=>[e.m,e.o.vk,e.o.poly])||[]);ok('Keyboard loop records the chord',ev.length===3&&new Set(ev.map(e=>e[1])).size===3,JSON.stringify(ev));
if(process.argv[4]){const e=await p.$('.sy-kb-wrap');await e.scrollIntoViewIfNeeded();await e.screenshot({path:process.argv[4]})}}
await b.close();console.log(bad?bad+' failed':'all ok');process.exit(bad?1:0)})();
