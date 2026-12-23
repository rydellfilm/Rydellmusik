// Mixer > Role in a real browser: an instrument moves from rhythm to lead (and back) with its sound, amp, effects and mix, plays the new part, and nothing is lost.
// node tools/role-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:1600,height:950}});p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.addInitScript(()=>localStorage.setItem('pulse16mixview','bridge'));await p.goto(url);await p.waitForTimeout(5500);
const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(window.__p16ideasApi.S())));
const set=(sel,v)=>p.evaluate(([sel,v])=>{const e=[...document.querySelectorAll(sel)].find(x=>x.offsetParent)||document.querySelector(sel);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,v]);
const role=async(id,r)=>{await set(`#mixer [data-role-of="${id}"]`,r);await p.waitForTimeout(500)};
const shown=()=>p.evaluate(()=>[...document.querySelectorAll('#mixer .mxbridge [data-role-of]')].map(e=>e.dataset.roleOf+':'+e.value).join());
const undoMix=async()=>{await p.evaluate(()=>{const s=window.__p16ideasApi.S();s.mx={...s.mx,gtr:{lo:3,pan:-40,comp:20}};s.sfx={...s.sfx,gtr:{...s.sfx.gtr,echo:35}};s.soct={...s.soct,gtr:1}})};
await undoMix();await p.evaluate(()=>document.getElementById('mixBtn').click());await p.waitForTimeout(700);
const s0=await S();ok('rhythm guitar on, lead off at the start',s0.bon.gtr&&!s0.bon.harp);
await p.evaluate(()=>document.getElementById('play').click());await p.waitForTimeout(1500);
await role('gtr','harp');let s=await S();
ok('lead is on, rhythm off',s.bon.harp&&!s.bon.gtr);ok('sound, amp, level follow',s.snd.harp===s0.snd.gtr&&s.amp.harp===s0.amp.gtr&&s.bvol.harp===s0.bvol.gtr,JSON.stringify([s.snd.harp,s.amp.harp,s.bvol.harp]));
ok('mixer, effects, octave follow',s.mx.harp?.lo===3&&s.mx.harp?.pan===-40&&s.lfx.echo===35&&s.loct==='1',JSON.stringify([s.mx.harp,s.lfx,s.loct]));
ok('the card says Lead',/harp:harp/.test(await shown())&&!/gtr:/.test(await shown().then(x=>x.replace(/gtrb:/g,''))),await shown());ok('still playing',await p.evaluate(()=>__p16.playing()));
ok('the rhythm channel keeps its own guitar',s.snd.gtr===s0.snd.gtr);
/* the moved guitar really sounds, on the lead line */
const peak=(id,ms)=>p.evaluate(([id,ms])=>new Promise(r=>{let m=-99;const t0=performance.now(),el=()=>document.querySelector(`#mixer .mxbridge [data-meter="${id}"]`);(function f(){m=Math.max(m,parseFloat(el()?.style.getPropertyValue('--h'))||0);performance.now()-t0<ms?setTimeout(f,40):r(m)})()}),[id,ms]);
const h=await peak('harp',9000);ok('the lead is heard',h>20,h);
await role('harp','gtr');s=await S();
ok('back: rhythm on, lead off',s.bon.gtr&&!s.bon.harp);ok('back: guitar settings',s.snd.gtr===s0.snd.gtr&&s.mx.gtr?.lo===3&&s.soct.gtr===1&&s.sfx.gtr?.echo===35,JSON.stringify([s.mx.gtr,s.soct]));
ok('back: the lead has its own settings again',s.snd.harp===s0.snd.harp&&s.amp.harp===s0.amp.harp&&s.bvol.harp===s0.bvol.harp&&!s.lfx.echo&&+(s.loct||0)===+(s0.loct||0)&&!s.mx.harp?.lo,JSON.stringify([s.snd.harp,s.lfx.echo,s.loct,s.mx.harp]));
/* both leads in use: an extra channel; undo takes it back */
await role('gtr','harp');await role('gtrb','harp');s=await S();ok('second guitar becomes Second lead',s.bon.harpb&&!s.bon.gtrb&&s.snd.harpb===s0.snd.gtrb,JSON.stringify(s.bon));
await role('bass','harp');s=await S();ok('third one gets an extra lead',s.xr.x1==='harp'&&s.bon.x1&&!s.bon.bass&&s.snd.x1===(s0.snd.bass),JSON.stringify([s.xr,s.snd.x1]));
await role('x1','ep');s=await S();ok('an extra instrument changes in place',s.xr.x1==='ep'&&s.bon.x1);
await p.waitForTimeout(800);await p.evaluate(()=>window.__p16.undo());await p.waitForTimeout(500);s=await S();ok('undo',s.xr.x1==='harp',JSON.stringify(s.xr));ok('the mixer follows undo',/x1:harp/.test(await shown()),await shown());
/* solo goes along and the old channel does not keep the band silent */
await set('#preset','Rock');await p.waitForTimeout(1500);await p.evaluate(()=>[...document.querySelectorAll('#mixer .mxbridge [data-solo=gtr]')][0].click());await role('gtr','ep');s=await S();ok('solo follows',s.mx.ep?.solo&&!s.mx.gtr?.solo,JSON.stringify(s.mx));await p.evaluate(()=>document.querySelector('#mixer .mxbridge [data-solo=ep]').click());
/* the driven bass only plays in the bass channel: a stand-in, and the real one comes back */
const r0=(await S()).snd.bass;await role('bass','harp');s=await S();ok('bass as lead: a recorded stand-in',s.snd.harp==='Upright'&&r0!=='Upright',s.snd.harp);ok('the mixer says so',/Upright/.test(await p.evaluate(()=>document.querySelector('.mxnote')?.textContent||'')));
await role('harp','bass');s=await S();ok('its own sound is back',s.snd.bass===r0,s.snd.bass);
/* a genre is the whole sound again, and the choice survives a reload */
await role('gtrb','vox');await p.waitForTimeout(700);await p.reload();await p.waitForTimeout(5500);s=await S();ok('survives a reload',s.bon.vox&&!s.bon.gtrb);await set('#preset','Punk');await p.waitForTimeout(1200);s=await S();ok('a genre brings its own band back',s.bon.gtr&&s.bon.gtrb&&!s.rback,JSON.stringify(s.bon));
console.log(`role in the mixer: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e.message);process.exit(1)});
