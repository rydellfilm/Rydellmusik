// Linked faders in the mixer: drag one, the others follow with the same balance in dB; also at the ends, for drums, songs, undo and reload.
// node tools/mixer-link-check.cjs [url] [screenshot folder]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/',shots=process.argv[3];let bad=0,good=0;
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:1770,height:950}});p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.goto(url);await p.evaluate(()=>{localStorage.setItem('pulse16mixview','bridge');localStorage.setItem('pulse16ui',JSON.stringify({look:'navy'}))});await p.reload();await p.waitForTimeout(5000);
const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(window.__p16ideasApi.S())));const vol=async()=>{const s=await S();return {drums:s.dvol,...s.bvol}};
const at=sel=>p.evaluate(sel=>{const e=[...document.querySelectorAll('#mixer '+sel)].find(x=>x.offsetParent);return e?+e.value:null},sel);
const put=(sel,v)=>p.evaluate(([sel,v])=>{const e=[...document.querySelectorAll('#mixer '+sel)].find(x=>x.offsetParent);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,v]);
const link=async k=>{await p.locator(`#mixer [data-link="${k}"]:visible`).first().click();await p.waitForTimeout(120)};
const near=(a,b,t=.35)=>Math.abs(a-b)<=t,dB=(x,pw=1.5)=>20*pw*Math.log10(x);
await p.evaluate(()=>document.getElementById('mixBtn').click());await p.waitForTimeout(700);
const every=()=>p.evaluate(()=>[...document.querySelectorAll('#mixer .br.inst,#mixer .br.dk,#mixer .mx:not(.master)')].filter(e=>e.offsetParent&&e.querySelector('.vfader')).map(e=>{const l=e.querySelector('[data-link]'),r=l?.getBoundingClientRect(),c=e.getBoundingClientRect();return !!l?.offsetParent&&r.left>=c.left&&r.right<=c.right}));
for(const n of [10,8,5]){await p.click(`#mixer [data-rown="${n}"]`);await p.waitForTimeout(150);const L=await every();ok('a chain on every card, '+n,L.length>=4&&L.every(Boolean),L.join())}
await p.click('#mixer [data-view=mix]');await p.waitForTimeout(200);{const L=await every();ok('a chain on every strip',L.length>=10&&L.every(Boolean),L.join());if(shots)await p.screenshot({path:shots+'/link-mix.png'})}await p.click('#mixer [data-view=bridge]');await p.waitForTimeout(200);
/* not linked: alone */
let v0=await vol();await put('[data-vol=bass]',v0.bass+5);let v=await vol();ok('not linked: alone',v.bass===v0.bass+5&&v.gtr===v0.gtr);await put('[data-vol=bass]',v0.bass);
await link('bass');await put('[data-vol=bass]',v0.bass+5);v=await vol();ok('one link: still alone',v.gtr===v0.gtr&&v.drums===v0.drums);await put('[data-vol=bass]',v0.bass);
await link('gtr');await link('drums');ok('saved',(await S()).vlink.join()==='bass,gtr,drums');
/* a real drag, playing */
await p.evaluate(()=>document.getElementById('play').click());await p.waitForTimeout(800);v0=await vol();
{const r=await p.locator('#mixer .br.inst [data-vol=bass]').boundingBox(),x=r.x+r.width/2,max=await p.evaluate(()=>+document.querySelector('#mixer .br.inst [data-vol=bass]').max),th=40,y=r.y+th/2+(r.height-th)*(1-v0.bass/max);await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y+22,{steps:8});await p.mouse.up();await p.waitForTimeout(150);v=await vol();
 const d=dB(v.bass/v0.bass);ok('dragged down',v.bass<v0.bass-5,JSON.stringify([v0,v]));ok('the others follow by as many dB',near(dB(v.gtr/v0.gtr),d)&&near(dB(v.drums/v0.drums),d),[d,dB(v.gtr/v0.gtr),dB(v.drums/v0.drums)].join());ok('the unlinked one stays',v.gtrb===v0.gtrb);
 ok('their faders and numbers moved too',await at('.br.inst [data-vol=gtr]')===v.gtr&&await at('.br.inst [data-vol=drums]')===v.drums);{const t=await p.evaluate(()=>parseFloat(document.querySelector('#mixer [data-brv=bass]').textContent));ok('the number under the dragged fader follows',near(t,dB(v.bass/100),.1),t+' '+v.bass)}ok('still playing',await p.evaluate(()=>__p16.playing()));if(shots)await p.screenshot({path:shots+'/link-overview.png'})}
await p.evaluate(()=>document.getElementById('play').click());
/* to the bottom and the top and back: the balance is still there, also in a new drag */
await put('[data-vol=bass]',v0.bass);v=await vol();ok('back where they began',JSON.stringify(v)===JSON.stringify(v0),JSON.stringify([v0,v]));
await put('[data-vol=bass]',0);v=await vol();ok('all the way down',v.gtr===0&&v.drums===0);await put('[data-vol=bass]',200);v=await vol();ok('the top is a stop',v.drums<=200&&v.gtr<=200,JSON.stringify(v));await put('[data-vol=bass]',v0.bass);v=await vol();ok('the balance comes back',JSON.stringify(v)===JSON.stringify(v0),JSON.stringify([v0,v]));
/* moved on its own elsewhere: that is the new balance */
await p.evaluate(()=>{const e=document.getElementById('bvol-gtr');e.value=60;for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))});await p.waitForTimeout(700);const b1=(await vol()).bass;await put('[data-vol=bass]',Math.round(b1*1.2));v=await vol();ok('a new balance counts from there',near(v.gtr,72,1),v.gtr);
/* undo, reload, other view, let go */
await p.waitForTimeout(700);await p.evaluate(()=>document.activeElement?.blur());await p.keyboard.press('Control+z');await p.waitForTimeout(500);v=await vol();ok('one Ctrl+Z takes them all back',v.gtr===60&&v.bass===b1,JSON.stringify(v));
await p.reload();await p.waitForTimeout(5000);await p.evaluate(()=>{if(document.getElementById('mixer').hidden)document.getElementById('mixBtn').click()});await p.waitForTimeout(500);ok('links are remembered',await p.evaluate(()=>[...document.querySelectorAll('#mixer .br.inst [data-link].on')].length)===3);
await p.click('#mixer [data-view=mix]');v0=await vol();await put('.mx [data-vol=gtr]',45);v=await vol();ok('in Mix too',near(dB(v.bass/v0.bass),dB(45/v0.gtr),.5),JSON.stringify([v0,v]));await link('drums');v0=await vol();await put('.mx [data-vol=gtr]',55);v=await vol();ok('let go: stays',v.drums===v0.drums&&v.bass!==v0.bass);
await p.click('#mixer [data-view=bridge]');
/* two drums */
await p.click('#mixer [data-more=drums]');await p.click('#mixer [data-part="drums|kit"]');await p.waitForTimeout(400);{const L=await every();ok('a chain on every drum',L.length>=5&&L.every(Boolean),L.join())}
{const dv=()=>p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#mixer .br.dk')].map(c=>[c.dataset.dk,+c.querySelector('[data-dkv]').value])));await link('dk:kick');await link('dk:snare');const a=await dv(),bv=(await vol()).bass;await put('.br.dk[data-dk=kick] [data-dkv]',Math.round(a.kick*.7));const c=await dv();ok('snare follows the kick',near(dB(c.snare/a.snare),dB(c.kick/a.kick)),JSON.stringify([a,c]));ok('other drums and the bass stay',c.ch===a.ch&&(await vol()).bass===bv);if(shots)await p.screenshot({path:shots+'/link-drums.png'});const sv=(await S()).vol;ok('it is the kit that changed',sv.includes(c.snare)&&sv.includes(c.kick),sv.join())}
await p.click('#mixer [data-brback]');
/* a song's own tracks (a stem: no fader elsewhere) together with a band part */
await p.evaluate(()=>{const ac=window.__p16.playPan('kb').context,g=ac.createGain();window.__tg=g;window.__mixer.addStrip({id:'stem:t',name:'Vocals',node:g,group:'Stems'})});await p.waitForTimeout(500);await link('stem:t');v0=await vol();const s0=await at('.br.inst [data-vol="stem:t"]');await put('.br.inst [data-vol=bass]',Math.round(v0.bass*.8));await p.waitForTimeout(300);v=await vol();const s1=await at('.br.inst [data-vol="stem:t"]'),gn=await p.evaluate(()=>window.__tg.gain.value);
ok('a track follows a band part, in dB',near(dB(s1/s0,1),dB(v.bass/v0.bass)),[s0,s1,v0.bass,v.bass].join());ok('and it is heard',near(gn*100,s1,2),gn+' '+s1);
await put('.br.inst [data-vol="stem:t"]',s0);v=await vol();ok('the band part follows the track',Math.abs(v.bass-v0.bass)<=1,v.bass+' '+v0.bass);
await p.click('#mixer .br.inst [data-rm=gtr]');await p.waitForTimeout(400);ok('a removed channel lets go',!(await S()).vlink.includes('gtr'));
console.log(`linked faders: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e.message);process.exit(1)});
