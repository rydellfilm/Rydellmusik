// Pan for every instrument in every view of the mixer, and that it is heard: left goes left, right goes right, the middle changes nothing.
// node tools/mixer-pan-check.cjs [url] [screenshot folder]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/',shots=process.argv[3];let bad=0,good=0;
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:1770,height:950}});p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.addInitScript(()=>{localStorage.setItem('pulse16mixview','bridge');localStorage.setItem('pulse16ui',JSON.stringify({look:'navy'}));});
await p.goto(url);await p.waitForTimeout(5500);const shot=n=>shots?p.screenshot({path:`${shots}/${n}.png`}):0;
const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(window.__p16ideasApi.S())));
const view=async v=>{await p.click(`#mixer [data-view="${v}"]`);await p.waitForTimeout(200)};
const seen=(root,a)=>p.evaluate(([root,a])=>[...document.querySelectorAll(root)].filter(e=>e.offsetParent).map(e=>{const i=e.querySelector(`input[data-${a}]`);return [e.dataset.br||e.dataset.s||e.dataset.dk,!!i?.offsetParent&&i.getBoundingClientRect().width>40]}),[root,a]);
const all=L=>L.length>0&&L.every(x=>x[1]);
const put=(sel,v)=>p.evaluate(([sel,v])=>{const e=[...document.querySelectorAll(sel)].find(x=>x.offsetParent);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},[sel,v]);
const kb=v=>p.evaluate(v=>{const e=document.getElementById('syKbSnd');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},v);
await p.evaluate(()=>document.getElementById('mixBtn').click());await p.waitForTimeout(700);
/* there, on every card and strip */
for(const n of [5,8,10]){await p.click(`#mixer [data-rown="${n}"]`);await p.waitForTimeout(200);const L=await seen('#mixer .br.inst','pan');ok(`Overview, ${n} per row`,all(L)&&L.length>=4,JSON.stringify(L));ok(`Overview, ${n} per row: nothing sticks out`,await p.evaluate(()=>[...document.querySelectorAll('#mixer .br.inst')].every(c=>{const r=c.getBoundingClientRect();return [...c.querySelectorAll('.brpan *')].every(e=>{const q=e.getBoundingClientRect();return q.left>=r.left-1&&q.right<=r.right+1})})));await shot('pan-overview-'+n)}
await p.click('#mixer [data-rown="5"]');for(const v of ['mix','send','all']){await view(v);const L=await seen('#mixer .mx:not(.master)','pan');ok('every strip in '+v,all(L)&&L.length>=10,JSON.stringify(L));if(v==='mix')await shot('pan-mix')}
/* a real drag in the Overview, seen in the other views, saved, back to the middle */
await view('bridge');{const r=await p.locator('#mixer .br.inst [data-pan=gtr]').boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.mouse.move(r.x+4,r.y+r.height/2,{steps:6});await p.mouse.up();const v=(await S()).mx?.gtr?.pan;ok('drag left',v<-70,v);
 const t=await p.evaluate(()=>[...document.querySelectorAll('#mixer [data-pan=gtr]')].map(e=>e.value+e.parentElement.querySelector('b').textContent));ok('the same in every view',new Set(t).size===1&&t[0]===v+'L'+-v,JSON.stringify(t));
 await p.waitForTimeout(700);await p.locator('#mixer .br.inst [data-pan=gtr]').dblclick();ok('double-click: the middle',!(await S()).mx?.gtr?.pan)}
/* each drum */
await p.click('#mixer [data-part="drums|kit"]');await p.waitForTimeout(400);ok('every drum',all(await seen('#mixer .br.dk','dkp')));await put('#mixer .br.dk [data-dkp=snare]','40');ok('the middle is called C',await p.evaluate(()=>document.querySelector('#mixer .br.dk [data-dkp=kick]').parentElement.querySelector('b').textContent)==='C');ok('a drum is panned',(await S()).dmx?.snare?.p===40);await shot('pan-drums');await put('#mixer .br.dk [data-dkp=snare]','0');await p.click('#mixer [data-brback]');
/* heard: each part's own channel, left and right, while the band plays */
const LR=(id,ms=1500)=>p.evaluate(async([id,ms])=>{const n=window.__p16.mxOut(id),ac=n.context,s=ac.createChannelSplitter(2),A=[0,1].map(i=>{const a=ac.createAnalyser();a.fftSize=2048;s.connect(a,i);return a});n.connect(s);const f=new Float32Array(2048),E=[0,0],t=performance.now();while(performance.now()-t<ms){A.forEach((a,i)=>{a.getFloatTimeDomainData(f);for(const x of f)E[i]+=x*x});await new Promise(r=>setTimeout(r,40))}n.disconnect(s);return E},[id,ms]);
await p.evaluate(()=>{if(!window.__p16.playing())document.getElementById('play').click()});await p.waitForTimeout(1500);
for(const id of ['drums','gtr']){await put(`#mixer .br.inst [data-pan=${id}]`,'-100');await p.waitForTimeout(200);let e=await LR(id);ok(id+' left while playing',e[0]>0&&e[1]<e[0]*.01,e.join());await put(`#mixer .br.inst [data-pan=${id}]`,'100');await p.waitForTimeout(200);e=await LR(id);ok(id+' right while playing',e[1]>0&&e[0]<e[1]*.01,e.join());await put(`#mixer .br.inst [data-pan=${id}]`,'0')}
ok('still playing',await p.evaluate(()=>window.__p16.playing()));await p.evaluate(()=>document.getElementById('play').click());
/* the keyboard: a band sound shares that part's pan, a synth has its own, the Oscillator too */
await view('mix');await kb('piano');await p.waitForTimeout(900);const K='#mixer .mx[data-s=kb] [data-pan]',kid=()=>p.evaluate(K=>document.querySelector(K).dataset.pan,K);ok('keyboard on keys shares its pan',await kid()==='ep',await kid());
for(const [snd,id] of [['juno','kb'],['osc','osc']]){await kb(snd);await p.waitForTimeout(900);ok(snd+' has a pan of its own',await kid()===id,await kid());await put(K,'-100');
 const e=await p.evaluate(async snd=>{const h=window.__p16.key(60,snd);const n=window.__p16.playPan(snd==='osc'?'osc':'kb'),ac=n.context,s=ac.createChannelSplitter(2),A=[0,1].map(i=>{const a=ac.createAnalyser();a.fftSize=2048;s.connect(a,i);return a});n.connect(s);const f=new Float32Array(2048),E=[0,0],t=performance.now();while(performance.now()-t<1500){A.forEach((a,i)=>{a.getFloatTimeDomainData(f);for(const x of f)E[i]+=x*x});await new Promise(r=>setTimeout(r,40))}n.disconnect(s);h?.off?.(ac.currentTime);return E},snd);ok(snd+' is heard on the left only',e[0]>0&&e[1]<e[0]*.01,e.join());await put(K,'0')}
/* Ctrl+Z / other places: the slider follows */
await p.evaluate(()=>window.__p16.mx('bass','pan',-35));await view('bridge');await p.waitForTimeout(900);ok('changed elsewhere: the slider follows',await p.evaluate(()=>{const e=document.querySelector('#mixer .br.inst [data-pan=bass]');return e.value+e.parentElement.querySelector('b').textContent})==='-35L35');
/* a loaded song: its own parts and an added instrument */
await p.evaluate(()=>{const e=document.getElementById('songLib');e.value='0';for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))});await p.waitForTimeout(2500);await p.evaluate(()=>{if(!window.__songPlaying?.())document.getElementById('songPlay').click()});await p.waitForTimeout(2000);
{let L=await seen('#mixer .br.inst','pan');ok('every part of a song',all(L)&&L.length>=3,JSON.stringify(L));await put('#mixer .br.inst [data-pan=bass]','60');ok('a song part is panned, the song plays on',(await S()).mx?.bass?.pan===60&&await p.evaluate(()=>!!window.__songPlaying()));
 /* a track or a voice with a channel of its own (vocals, stems, synth tracks), and an extra instrument */
 await p.evaluate(()=>{const ac=window.__p16.playPan('kb').context,o=ac.createConstantSource(),g=ac.createGain();o.offset.value=.0005;o.connect(g);o.start();window.__mixer.addStrip({id:'song:t',name:'Vocals',node:g,group:'Song'})});await p.waitForTimeout(500);L=await seen('#mixer .br.inst','pan');ok('vocals and tracks',all(L)&&L.some(x=>x[0]==='song:t'),JSON.stringify(L));
 await put('#mixer .br.inst [data-pan="song:t"]','-100');await p.waitForTimeout(200);const e=await LR('song:t',300);ok('vocals left',e[0]>0&&e[1]<e[0]*.01,e.join());await shot('pan-song')}
console.log(`pan in the mixer: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e.message);process.exit(1)});
