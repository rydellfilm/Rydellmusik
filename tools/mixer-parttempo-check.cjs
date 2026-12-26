// Own tempo and place in time for every channel (Dary, Dec 26: "låt mig ändra individuella instruments tempo", "flytta instrument också").
// Reads when each sound is started, for the band, the drums and a small song with known notes. node tools/mixer-parttempo-check.cjs [url] [screenshot folder]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/',shots=process.argv[3];let bad=0,good=0;
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else{good++;if(process.env.V)console.log('ok',n,x)}};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const p=await b.newPage({viewport:{width:1770,height:1000}});p.setDefaultTimeout(15000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});p.on('dialog',d=>d.accept());
await p.addInitScript(()=>{localStorage.setItem('pulse16mixview','bridge');localStorage.setItem('pulse16ui',JSON.stringify({look:'navy'}));window.__st=[];const f=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t,...a){if(this.buffer&&this.buffer.duration>.05&&!this.loop){window.__st.push(Math.max(t||0,this.context.currentTime));(window.__du=window.__du||[]).push([Math.max(t||0,this.context.currentTime),+this.buffer.duration.toFixed(4)])}return f.call(this,t,...a)}});
await p.goto(url);await p.waitForTimeout(5000);
const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(window.__p16ideasApi.S())));
const setS=o=>p.evaluate(o=>window.__p16.openState({...JSON.parse(JSON.stringify(window.__p16ideasApi.S())),...o}),o);
const near=(a,b,e=.012)=>Math.abs(a-b)<=e;
/* starts of the sounds, counted from the first; sounds that start together (a chord, two layers) count as one */
const hear=async(sec,during)=>{await p.evaluate(()=>{window.__st=[]});await p.evaluate(()=>window.__p16transport?.bandOn?.()||document.getElementById('play').click());if(during)await during();await p.waitForTimeout(sec*1000);const L=await p.evaluate(()=>window.__st.slice().sort((a,b)=>a-b));await p.evaluate(()=>window.__p16transport?.bandOn?.()&&document.getElementById('play').click());await p.waitForTimeout(500);const o=[];for(const t of L)if(!o.length||t-o.at(-1)>.06)o.push(t);return o.map(t=>t-o[0])};
/* the drums alone: a kick on every beat */
const pat=(await S()).pat.map((r,i)=>r.map((_,k)=>i===0&&k%4===0?2:0)),base={bpm:120,dmute:false,human:0,swing:50,sres:16,pat,loops:[pat,...(await S()).loops.slice(1)],song:false,rdrum:'off',dlock:false,turns:null,thi:null,dxt:null,dfill:'off',dvar:'off',tfeel:{},tmv:{},trate:{},dloop:'',dlay:[],bon:Object.fromEntries(Object.keys((await S()).bon).map(k=>[k,false]))};
await setS(base);await p.waitForTimeout(2500);
const step=(L,want,n=5,e=.015)=>L.length>=n&&L.slice(1,n).every((t,i)=>near(t-L[i],want,e)),d1=L=>JSON.stringify(L.slice(0,9).map(x=>+x.toFixed(3)));
let L=await hear(4);ok('drums as written: every half second',step(L,.5),d1(L));
await p.evaluate(()=>window.__mixer.open());await p.waitForTimeout(600);
const openTm=async id=>{await p.evaluate(id=>[...document.querySelectorAll(`#mixer [data-tm="${id}"]`)].find(e=>e.offsetParent).click(),id);await p.waitForSelector('#mixer .tmpop')},put=(sel,v)=>p.evaluate(([sel,v])=>{const e=document.querySelector('#mixer .tmpop '+sel);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,v]),press=s=>p.click('#mixer .tmpop '+s),note=()=>p.evaluate(()=>document.querySelector('#mixer .tmpop [data-tmn]').textContent),btn=id=>p.evaluate(id=>document.querySelector(`#mixer [data-tm="${id}"]`).textContent,id);
await openTm('drums');await put('[data-tmf]',80);ok('80 % saved',(await S()).tfeel.drums===.8,JSON.stringify((await S()).tfeel));ok('says it drifts',/drifts away/.test(await note()));ok('the button shows the tempo',await btn('drums')==='96 BPM',await btn('drums'));
L=await hear(5);ok('drums at 80 %',step(L,.625),d1(L));
await put('[data-tmbpm]',150);ok('BPM typed',(await S()).tfeel.drums===1.25);L=await hear(4);ok('drums at 150 BPM',step(L,.4),d1(L));
await press('[data-tms="0.5"]');ok('Half says in step',/in step/.test(await note()));L=await hear(6);ok('half time',step(L,1,4),d1(L));
await press('[data-tmr=f]');ok('Reset: nothing is left',!('drums' in (await S()).tfeel)&&/^Follows/.test(await note()));L=await hear(4);ok('back to the song',step(L,.5),d1(L));
/* while it plays */
L=await hear(3,async()=>{await p.waitForTimeout(1600);await put('[data-tmf]',80)});ok('changed while it plays: heard at once',L.length>5&&near(L.at(-1)-L.at(-2),.625,.015)&&L.slice(1).every((t,i)=>t-L[i]<.95),d1(L));await press('[data-tmr=f]');
await press('[data-tmmb="0.5"]');ok('moved half a beat',(await S()).tmv.drums===.5&&/½ beat \(250 ms\) later/.test(await p.evaluate(()=>document.querySelector('#mixer [data-tmmv]').textContent)),JSON.stringify((await S()).tmv)+await p.evaluate(()=>document.querySelector('#mixer [data-tmmv]').textContent));if(shots)await p.screenshot({path:shots+'/tempo-och-flytt.png'});
await press('[data-tmr=d]');ok('Move reset',!('drums' in (await S()).tmv));await p.keyboard.press('Escape');ok('Esc closes only the panel',await p.evaluate(()=>!document.querySelector('#mixer .tmpop')&&!document.getElementById('mixer').hidden));
/* drums and guitar told apart by the time: guitar alone first */
await setS({...base,dmute:true,bon:{...base.bon,gtr:true}});await p.waitForTimeout(4000);const G=await hear(5);ok('the guitar plays',G.length>4,d1(G));
await setS({...base,dmute:true,bon:{...base.bon,gtr:true},tfeel:{gtr:.8}});await p.waitForTimeout(500);L=await hear(6);{const n=Math.min(8,G.length);ok('guitar at 80 %: the same notes, slower',L.length>=n&&G.slice(0,n).every((t,i)=>near(t/.8,L[i],.03)),d1(G.map(t=>t/.8))+d1(L))}
/* moved: the kick on the first beat against the guitar, which stays. The kick's recordings are known by their lengths */
const one=pat.map((r,i)=>r.map((_,k)=>i===0&&k===0?2:0)),both={...base,pat:one,loops:[one,...base.loops.slice(1)]},du=()=>p.evaluate(()=>window.__du.sort((a,b)=>a[0]-b[0])),clr=()=>p.evaluate(()=>{window.__du=[]});
{const many=pat.map((r,i)=>r.map(()=>i===0?2:0));await setS({...base,pat:many,loops:[many,...base.loops.slice(1)]});await p.waitForTimeout(400);await clr();await hear(7);await setS(both)} /* many kicks, so every take of the recording is known */const K=new Set((await du()).map(x=>x[1]));ok('the kick is known',K.size>0);
let at0=0;for(const [mv,n] of [[{},'nothing moved'],[{drums:.5},'drums half a beat later'],[{drums:-.25},'drums a quarter of a beat earlier'],[{drums:-1},'drums one beat earlier'],[{gtr:.25},'guitar a quarter of a beat later'],[{gtr:-.5},'guitar half a beat earlier']]){await setS({...both,bon:{...base.bon,gtr:true},tmv:mv});await p.waitForTimeout(300);await clr();await hear(3);const X=await du(),k=X.find(x=>K.has(x[1])),g=X.find(x=>!K.has(x[1])),d0=k&&g?k[0]-g[0]:null;if(n==='nothing moved')at0=d0;const d=d0==null?null:((d0-at0+9)%2)-1,/* one bar is 2 s */w=((mv.drums||0)-(mv.gtr||0))*.5;ok(n,d!=null&&near(d,w,.03),d+' wanted '+w)}
await setS(base);
/* Undo */
await p.evaluate(()=>document.querySelector('#mixer [data-view=all]').click());await openTm('gtr');await press('[data-tmmb="1"]');await p.waitForTimeout(700);await p.keyboard.press('Control+z');await p.waitForTimeout(500);ok('Ctrl+Z',!((await S()).tmv||{}).gtr);ok('the panel follows',await p.evaluate(()=>{const e=document.querySelector('#mixer [data-tmmv]');return !e||e.textContent==='In place'}));await p.keyboard.press('Escape');
ok('every band strip has the button, nothing sticks out',await p.evaluate(()=>[...document.querySelectorAll('#mixer .mx')].filter(c=>/^(drums|bass|gtr|ep|harp|vox|gtrb|harpb)$/.test(c.dataset.s)).every(c=>{const e=c.querySelector('[data-tm]'),r=c.getBoundingClientRect(),q=e?.getBoundingClientRect();return q&&q.width>60&&q.left>=r.left&&q.right<=r.right})));
/* ---- a song: a kick on every beat, a guitar note on every beat ---- */
const song=(slots)=>({name:'Test',bpm:120,qpb:4,parts:slots.map(([slot,m,o])=>({name:slot,slot,vol:100,program:0,drum:slot==='drums',notes:Array.from({length:12},(_,i)=>({t:i*.5+(o||0),d:.3,m:slot==='drums'?36:m,v:.8}))}))});
const play=async(sl,o,sec,rate)=>{await setS({...base,dmute:false});await p.evaluate(([s,r])=>window.__songFile.set({song:s,harm:'0',rate:r||'100',label:'Test'},null),[song(sl),rate]);await p.evaluate(o=>{const S=window.__p16ideasApi.S();S.tfeel=o.f||{};S.tmv=o.d||{}},o);await p.waitForTimeout(300);
 const r=await p.evaluate(async sec=>{window.__st=[];const ac=window.__p16.ctx();document.getElementById('songPlay').click();await new Promise(r=>setTimeout(r,60));const g=window.__songGrid()?.t;await new Promise(r=>setTimeout(r,sec*1000));const still=window.__songPlaying();if(still)document.getElementById('songPlay').click();return {st:window.__st.slice().sort((a,b)=>a-b),g,still}},sec);await p.waitForTimeout(300);const u=[];for(const t of r.st)if(!u.length||t-u.at(-1)>.06)u.push(t);return {t:u.map(t=>t-r.g),still:r.still}};
const D=[['drums',36]],is=(r,f,n=5)=>r.t.length>=n&&r.t.slice(0,n).every((t,i)=>near(t,f(i),.015)),jr=r=>d1(r.t);
let r=await play(D,{},3);ok('song as written',is(r,i=>i*.5),jr(r));
r=await play(D,{f:{'song:@drums':.8}},4);ok('song part at 80 %',is(r,i=>i*.625),jr(r));
r=await play(D,{f:{'song:@drums':.8}},4,'80');ok('... and the song itself at 80 %',is(r,i=>i*.625/.8,4),jr(r));
r=await play(D,{d:{'song:@drums':.5}},3);ok('half a beat later',is(r,i=>i*.5+.25),jr(r));
r=await play(D,{d:{'song:@drums':-1}},3);ok('a beat earlier: its first note is played too',is(r,i=>i*.5-.5),jr(r));
r=await play(D,{d:{'song:@drums':-.02}},3);ok('10 ms earlier',is(r,i=>i*.5-.01)&&r.t[0]<-.004,jr(r));
r=await play(D,{f:{'song:@drums':.5}},5);ok('half time goes bar by bar',is(r,i=>i,4),jr(r));
r=await play(D,{f:{'song:@drums':2}},3);ok('double time',is(r,i=>i*.25,8),jr(r));
r=await play(D,{f:{'song:@drums':.8}},7.2);ok('the song waits for the slower part',r.t.length===12&&r.still,r.t.length+' '+jr(r));
r=await play(D,{f:{drums:.5}},3);ok('the band\'s own setting does not touch the song',is(r,i=>i*.5),jr(r));
/* changed while the song plays, through the mixer, and back in line after Reset */
await setS(base);await p.evaluate(s=>window.__songFile.set({song:s,harm:'0',rate:'100',label:'Test'},null),{...song(D),parts:[{...song(D).parts[0],notes:Array.from({length:40},(_,i)=>({t:i*.5,d:.3,m:36,v:.8}))}]});await p.evaluate(()=>{window.__st=[];document.getElementById('songPlay').click()});await p.waitForTimeout(700);
await p.evaluate(()=>window.__mixer.open());await p.waitForTimeout(400);await openTm('drums');await put('[data-tmf]',90);await p.waitForTimeout(2500);ok('song: saved apart from the band',(await S()).tfeel['song:@drums']===.9&&!(await S()).tfeel.drums,JSON.stringify((await S()).tfeel));
const g=await p.evaluate(()=>window.__songGrid().t);L=(await p.evaluate(()=>window.__st.slice().sort((a,b)=>a-b))).filter((t,i,a)=>!i||t-a[i-1]>.06);ok('song: 90 % while it plays',near(L.at(-1)-L.at(-2),.5/.9,.012),d1(L));
await press('[data-tmr=f]');await p.waitForTimeout(1800);L=(await p.evaluate(()=>window.__st.slice().sort((a,b)=>a-b))).filter((t,i,a)=>!i||t-a[i-1]>.06);ok('song: Reset puts it back in line',(q=>near(q,Math.round(q),.03))((L.at(-1)-g)/.5),(L.at(-1)-g)/.5);
/* another song starts clean; a saved one brings its own back */
await put('[data-tmd]',50);const lib=await p.evaluate(()=>[...document.querySelectorAll('#songLib option')].find(o=>/Ode to Joy/.test(o.textContent)).value);await p.evaluate(v=>{const e=document.getElementById('songLib');e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},lib);await p.waitForTimeout(500);ok('another song starts in place',!Object.keys((await S()).tmv).some(k=>k.startsWith('song:')),JSON.stringify((await S()).tmv));
await b.close();console.log(`mixer-parttempo-check: ${good} ok, ${bad} failed`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
