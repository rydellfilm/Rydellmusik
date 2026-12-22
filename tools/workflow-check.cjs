// The Workflow view (src/workflow.js) in a real browser: Try / Keep / Back per step, locked steps survive a genre or a song example,
// and in the other views a genre still replaces everything. node tools/workflow-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:3440,height:1300}});p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.goto(url);await p.waitForTimeout(4500);
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(window.__p16ideasApi.S())));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const click=async(s,t=500)=>{await p.click(s);await p.waitForTimeout(t)};
ok('default look navy',await p.evaluate(()=>document.body.classList.contains('skin-navy')));
await click('[data-tab=workflow]',900);
/* the start page: one question, nothing else, and the steps in the order they are described, at both widths */
const seen=s=>p.isVisible(s);ok('start page first',await seen('[data-home=build]')&&!await seen('.wf-guide')&&!await seen('.wf-col.wf-groove')&&!await seen('.wf-kbd'));
await click('[data-home=go]');ok('then step 1',!await seen('[data-home=build]')&&/Step 1 of 6: Drums/.test(await p.textContent('.wf-gt')));
const order=()=>p.evaluate(()=>[...document.querySelectorAll('.wf [data-wf],.wf-kbd')].map(e=>{const r=e.getBoundingClientRect();return [e.dataset.wf||'keys',Math.round((r.top+scrollY)/60),r.left]}).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).map(x=>x[0]).join()),WANT='groove,bass,comp,melody,song,save,keys';
ok('order, wide',await order()===WANT,await order());
await p.setViewportSize({width:1400,height:950});await p.waitForTimeout(500);ok('order, normal',await order()===WANT,await order());
for(const [k,n] of [['bass','Bass'],['comp','Rhythm comp'],['melody','Melody'],['song','Song'],['save','Save']]){await click('[data-w=next]',500);const h=await p.evaluate(()=>{const r=document.querySelector('.wf-col.now').getBoundingClientRect(),g=document.querySelector('.wf-guide').getBoundingClientRect();return [r.top>=g.bottom-1,r.top<innerHeight-100,g.top>=0,document.querySelectorAll('.wf-col.now').length]});ok('Next to '+n,new RegExp(': '+n+'$').test(await p.textContent('.wf-gt'))&&await seen(`.wf-${k}.now .wf-b`)&&h.slice(0,3).every(Boolean)&&h[3]===1,JSON.stringify(h))}
ok('Save in its step',await seen('.wf-save [data-sv=quick]')&&!await seen('[data-w=next]'));for(let i=0;i<5;i++)await click('[data-w=prev]',100);ok('tools stand in the step',!!await p.$('.wf-groove .wf-tool [data-w=show]'));
await click('[data-w=prev]',200);ok('back to the start page',await seen('[data-home=go]'));await click('[data-home=go]');await p.evaluate(()=>document.querySelectorAll('[data-lock][aria-pressed=true]').forEach(b=>b.click()));
await p.setViewportSize({width:3440,height:1300});await p.waitForTimeout(500);await p.evaluate(()=>{__p16float.open('wf-groove');__p16float.close('wf-groove');__p16float.open('wf-song');__p16float.close('wf-song')});await p.waitForTimeout(300);ok('order after a window was closed',await order()===WANT,await order());
let a=await S();
await p.evaluate(()=>{const s=document.querySelector('.wf-bass [data-px="#snd-bass"]');s.value='Upright';s.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(400);
let s=await S();ok('sound via stand-in',s.snd.bass==='Upright',s.snd.bass);
await click('[data-back=bass]');s=await S();ok('back restores bass',s.snd.bass===a.snd.bass);
await click('[data-try=bass][data-id="p:octave"]',900);s=await S();ok('try octave',s.bmode==='octave');ok('playing',await p.evaluate(()=>__p16.playing()));
await click('[data-try=groove][data-id="b:half"]',900);await click('[data-back=bass]');s=await S();ok('back only bass',s.bmode===a.bmode&&s.beatv==='half'&&s.rdrum==='off',s.bmode+s.beatv);
await click('[data-keep=groove]');
// step click
const pat0=(await S()).pat;await click('.wf-groove [data-st="0:2"]');s=await S();ok('grid click',s.pat[0][2]===(pat0[0][2]+1)%3);ok('still playing',await p.evaluate(()=>__p16.playing()));
// locks: groove + bass, then genre
await click('[data-lock=groove]');await click('[data-lock=bass]');a=await S();
const ev=()=>p.evaluate(()=>JSON.stringify([0,1,2,3].map(b=>__p16.bandBar(b).ev.bass)));const e0=await ev();
await p.evaluate(()=>{const e=document.getElementById('preset');e.value='Punk';e.dispatchEvent(new Event('change'))});await p.waitForTimeout(1500);s=await S();
ok('genre changed',s.genre==='Punk');for(const k of ['pat','kit','bpm','swing','rdrum','vol','dvol','room','fat','loops'])ok('locked groove '+k,eq(a[k],s[k]),k==='bpm'?s.bpm:'');
ok('locked bass',eq([a.snd.bass,a.bmode,a.bvol.bass,a.amp.bass,a.fx.bass,a.bon.bass],[s.snd.bass,s.bmode,s.bvol.bass,s.amp.bass,s.fx.bass,s.bon.bass]));ok('comp changed',s.gmode!==a.gmode,s.gmode) /* Rock and Punk share the studio guitar and the chords: what differs is how it plays */;
const e1=await ev();
await p.evaluate(pr=>__p16ideasApi.setProg(pr),a.prog);await p.waitForTimeout(300);ok('bass line same on same chords',(await ev())===e0);
ok('still playing',await p.evaluate(()=>__p16.playing()));
await p.keyboard.press('Control+z');await p.keyboard.press('Control+z');await p.waitForTimeout(500);
// meter refusal
await p.evaluate(()=>{const e=document.getElementById('preset');const o=[...e.options].find(x=>/waltz/i.test(x.value));e.value=o.value;e.dispatchEvent(new Event('change'))});await p.waitForTimeout(900);s=await S();ok('waltz refused with locks',!/waltz/i.test(s.genre),s.genre);
// example with locks
a=await S();await click('[data-w=more]',100);await click('[data-w=start]');await p.click('[data-ex="5"]');await p.waitForTimeout(2500);s=await S();ok('example loads, groove kept',eq(a.loops,s.loops)&&s.arr.length>0&&s.kit===a.kit,s.prog);ok('bass kept',s.snd.bass===a.snd.bass);
await click('[data-w=backg]',900);s=await S();ok('back to before',eq(a.prog,s.prog)&&s.genre===a.genre);
// style from other tab removes pins
await click('[data-tab=studio]',500);ok('kb home',await p.evaluate(()=>!!document.querySelector('.zwide>[data-mod=kb]')));
await p.evaluate(()=>{const e=document.getElementById('preset');e.value='Reggae';e.dispatchEvent(new Event('change'))});await p.waitForTimeout(1000);s=await S();ok('normal view: genre replaces all',!s.wpin&&s.bpm!==a.bpm&&s.kit!==undefined,s.bpm+s.kit);
await click('[data-tab=workflow]',700);
// comp voices, song, melody
await click('[data-lock=groove]');await click('[data-lock=bass]');await click('[data-cp=vox]');ok('comp tab',!!await p.$('.wf-part [data-px="#snd-vox"]'));await click('.wf-parts [data-sw=vox]');ok('vox on',(await S()).bon.vox);
await click('[data-rs=bass][data-v="1"]',900);ok('synth',!!(await S()).bsyn?.bass);await click('[data-back=bass]',500);ok('recorded again',!(await S()).bsyn?.bass);
/* the no-synth rule: a genre puts an unlocked part back to recorded; only a part you locked keeps the synth you picked for it */
const genre=async g=>{await p.evaluate(g=>{const e=document.getElementById('preset');e.value=g;e.dispatchEvent(new Event('change'))},g);await p.waitForTimeout(900)};
await click('[data-rs=bass][data-v="1"]',700);await click('[data-lock=bass]');await genre('Rock');ok('locked bass keeps its hand-picked synth',!!(await S()).bsyn?.bass);
await click('[data-lock=bass]');await genre('Reggae');ok('unlocked bass goes back to recorded',!(await S()).bsyn?.bass);

const mel=await p.$('[data-try=melody][data-id^="m:"]');ok('melodies listed',!!mel);if(mel){await mel.evaluate(e=>e.click());await p.waitForTimeout(600);ok('melody notes',(await S()).roll[(await S()).cur].harp.length>0)}
await click('[data-w=mk]');ok('song made',(await S()).arr.length===8);
await b.close();console.log(`workflow: ${good} ok, ${bad} failed`);process.exit(bad?1:0)})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
