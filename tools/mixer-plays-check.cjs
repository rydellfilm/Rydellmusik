// Mixer: the song's tempo in the top line, and Plays that suit the instrument (src/plays.js), also for second and extra instruments.
// node tools/mixer-plays-check.cjs [url] [screenshot folder]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/',shots=process.argv[3];let bad=0,good=0;
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:1770,height:950}});p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.addInitScript(()=>localStorage.setItem('pulse16mixview','bridge'));await p.goto(url);await p.waitForTimeout(5500);
const S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(window.__p16ideasApi.S())));
const set=(sel,v)=>p.evaluate(([sel,v])=>{const e=[...document.querySelectorAll(sel)].find(x=>x.offsetParent)||document.querySelector(sel);e.value=v;if(e.value!==v)throw Error(sel+' has no '+v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,v]);
const vis=sel=>p.evaluate(sel=>{const e=[...document.querySelectorAll(sel)].find(x=>x.offsetParent);return e?{v:e.value,g:[...e.querySelectorAll('optgroup')].map(g=>[g.label,[...g.children].map(o=>o.value)]),n:e.options.length}:null},sel);
const ev=(id,bar=0)=>p.evaluate(([id,bar])=>__p16.bandBar(bar).ev[id].map(e=>[+e.s.toFixed(2),e.n.join('/')]),[id,bar]);
await p.evaluate(()=>document.getElementById('mixBtn').click());await p.waitForTimeout(700);
/* tempo: every view, both ways, also while playing */
for(const v of ['bridge','mix','edit','send','all']){await p.click(`#mixer [data-view="${v}"]`);await p.waitForTimeout(150);ok('tempo is shown in '+v,await p.locator('#mixer .mxtp').isVisible())}
await p.click('#mixer [data-view=bridge]');await p.fill('#mixer [data-tpn]','131');await p.keyboard.press('Enter');ok('typed',(await S()).bpm===131&&await p.evaluate(()=>document.getElementById('bpmv').textContent)==='131');
await p.click('#mixer [data-tpd="1"]');ok('+ is one faster',(await S()).bpm===132);await p.evaluate(()=>document.getElementById('play').click());await p.waitForTimeout(1200);
await set('#mixer [data-tps]','90');ok('slider while playing',(await S()).bpm===90&&await p.evaluate(()=>__p16.playing()));
await set('#bpm','118');await p.waitForTimeout(700);ok('the mixer follows the top panel',await p.evaluate(()=>document.querySelector('#mixer [data-tpn]').value+document.querySelector('#mixer [data-tps]').value+document.querySelector('#mixer [data-mtempo]').value)==='118118118');
/* a grand piano as rhythm: piano ways first, nothing lost, heard in the bar */
const PL='#mixer .mxbridge [data-plays=gtr]',g0=await vis(PL);ok('guitar ways for a guitar',g0.g[0][0]==='For guitar'&&g0.g[0][1].includes('strum'),JSON.stringify(g0));
await set('#mixer .mxbridge [data-brcat=gtr]','Pianos');await p.waitForTimeout(500);await set('#mixer .mxbridge [data-brins=gtr]','Grand piano');await p.waitForTimeout(900);
let g=await vis(PL);ok('piano ways for a piano',g.g[0][0]==='For piano'&&g.g[0][1].includes('stride')&&!g.g[0][1].includes('strum'),JSON.stringify(g));ok('nothing lost',g.n===g0.n,g.n+' '+g0.n);ok('the choice stays',g.v===g0.v,g.v);
for(const m of ['half','ppop','broken','stride','woogie','montuno','bubble']){await set(PL,m);ok(m+' is what the part plays',(await S()).gmode===m);const e=[...await ev('gtr',0),...await ev('gtr',1)];ok(m+' has notes inside the bar',e.length>1&&e.every(([s,n])=>s>=0&&s<16&&n.split('/').every(x=>+x>=28&&+x<=90)),JSON.stringify(e))}
await set(PL,'stride');await p.waitForTimeout(700);ok('the band card says the same',await p.evaluate(()=>[...document.querySelectorAll('#gmode')][0]?.value)==='stride');if(shots)await p.screenshot({path:shots+'/mixer-overview.png'});
/* the same piano on the second guitar's channel and as an extra instrument */
await set('#mixer .mxbridge [data-brcat=gtrb]','Pianos');await p.waitForTimeout(900);const P2='#mixer .mxbridge [data-plays=gtrb]';g=await vis(P2);ok('second channel: Plays in the mixer, for piano',g&&g.g[1][0]==='Chords, for piano'&&g.g[0][1].includes('answer'),JSON.stringify(g));
const same=await ev('gtr');await set(P2,'p-ppop');ok('second channel plays its own way',(await S()).p2.gtrb==='p-ppop'&&(await ev('gtrb')).length===7,JSON.stringify(await ev('gtrb')));ok('the first one is untouched',JSON.stringify(await ev('gtr'))===JSON.stringify(same));
await set('#mixer .mxbridge [data-role-of=bass]','gtr');await p.waitForTimeout(900);let s=await S();ok('third rhythm player: an extra channel',s.xr.x1==='gtr');
await set('#mixer .mxbridge [data-brcat=x1]','Organs');await p.waitForTimeout(900);g=await vis('#mixer .mxbridge [data-plays=x1]');ok('extra channel: Plays for organ',g&&g.g[1][0]==='Chords, for organ',JSON.stringify(g));
await set('#mixer .mxbridge [data-plays=x1]','p-bubble');ok('extra channel plays it',(await ev('x1')).length===12);
await set('#mixer .mxbridge [data-role-of=x1]','bass');await p.waitForTimeout(900);g=await vis('#mixer .mxbridge [data-plays=x1]');ok('as bass: bass lines',g.g[1][0]==='Its own bass line'&&g.g[1][1].includes('p-walk'),JSON.stringify(g));ok('as bass it still plays',(await ev('x1')).length>0);
await set('#mixer .mxbridge [data-plays=x1]','p-quarter');ok('bass line of its own',(await ev('x1')).map(e=>e[0]).join()==='0,4,8,12');
/* undo, reload, the strips */
await p.waitForTimeout(700);await p.reload();await p.waitForTimeout(5500);s=await S();ok('survives a reload',s.gmode==='stride'&&s.p2.gtrb==='p-ppop'&&s.p2.x1==='p-quarter'&&s.bpm===118,JSON.stringify([s.gmode,s.p2,s.bpm]));
await p.evaluate(()=>{if(document.getElementById('mixer').hidden)document.getElementById('mixBtn').click()});await p.click('#mixer [data-view=all]');await p.waitForTimeout(700);g=await vis('#mixer .mxs [data-plays=gtr]');ok('strips too',g.v==='stride'&&g.g[0][0]==='For piano',JSON.stringify(g));if(shots)await p.screenshot({path:shots+'/mixer-all.png'});
await set('#snd-gtr','Clean electric');await p.waitForTimeout(900);g=await vis('#mixer .mxs [data-plays=gtr]');ok('sound changed elsewhere: the list follows',g.g[0][0]==='For guitar'&&g.v==='stride',JSON.stringify(g));
/* a ready-made song: its own tempo */
{await set('#songLib','0');await p.waitForTimeout(2500);const r=await p.evaluate(()=>window.__songBpm());ok('a ready-made song is loaded',r>0,r);
 if(r){await p.evaluate(()=>{if(!window.__songPlaying?.())document.getElementById('songPlay').click()});await p.waitForTimeout(2500);const t=await p.evaluate(()=>+document.querySelector('#mixer [data-tpn]').value);ok('a song shows its own tempo',Math.abs(t-r)<=1,[t,r].join());const b0=(await S()).bpm;await p.fill('#mixer [data-tpn]',String(Math.round(r*.8)));await p.keyboard.press('Enter');await p.waitForTimeout(400);ok('slower song, band tempo untouched',await p.evaluate(()=>document.getElementById('songRate').value)==='80'&&(await S()).bpm===b0,await p.evaluate(()=>document.getElementById('songRate').value));ok('song still plays',await p.evaluate(()=>!!window.__songPlaying()))}}
console.log(`tempo and Plays in the mixer: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e.message);process.exit(1)});
