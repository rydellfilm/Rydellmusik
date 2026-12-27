// Removing an instrument for good (Tools > All instruments, ✕): its sound files go, shared ones and other instruments' stay, and an update doesn't bring them back.
// node tools/remove-check.mjs      everything happens in a temporary folder; no file of the app is touched
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';
import {FOLDERS,KEEP} from '../src/soundfiles.js';
const root=new URL('../',import.meta.url),rd=f=>fs.readFileSync(new URL(f,root),'utf8');let bad=0,good=0;const ok=(n,v,x='')=>{if(v)good++;else{bad++;console.error('FAIL',n,x)}};
/* the table: every sound folder that comes with the app is in it, and every instrument in it exists and really plays that folder */
const main=rd('src/main.js'),a=main.indexOf('const CAT={'),b=main.indexOf("{const MAP={'Finger'"),CAT=Function('const LOCALPB=[],RJSDATA=null;'+main.slice(a,b)+';return CAT')(),KITLIST=Function('return '+main.match(/const KITLIST=(\{[^}]*\})/)[1])();
const smp=[];{const at=new URL('public/samples/',root),go=(d,n)=>{const L=fs.readdirSync(new URL(d,at),{withFileTypes:true});const row=FOLDERS['samples/'+n];if(row!==undefined)return;if(L.some(e=>e.isFile())||!L.length)smp.push(n);else L.forEach(e=>go(d+e.name+'/',n?n+'/'+e.name:e.name))};if(fs.existsSync(at))for(const e of fs.readdirSync(at))go(e+'/',e)}
ok('every folder in public/samples is in src/soundfiles.js',!smp.length,smp.join(', '));
const src=c=>[c.jb===2?'samples/rockbass':typeof c.jb==='string'?'samples/'+c.jb:'',c.gl==='rscrunch'?'samples/gtrcrunch':c.gl==='rsclean'?'samples/gtrclean':'',/^h/.test(c.pk||'')?'samples/organ/'+c.pk:/^(bouzouki|ukulele|zither)$/.test(c.pk||'')?'samples/pluck/'+c.pk:'',c.sfz?.startsWith('samples/')?path.posix.dirname(c.sfz):''].filter(Boolean);
for(const r of Object.keys(CAT))for(const [n,c] of Object.entries(CAT[r]))if(!c.from)for(const d of src(c))ok(`${n} is listed for ${d}`,FOLDERS[d]?.includes(`rec|${r}|${n}`));
for(const [d,L] of Object.entries(FOLDERS))for(const k of L||[]){const [t,r,...n]=k.split('|');if(t==='kit')ok(k+' exists',KITLIST[r]&&(d.endsWith({acoustic:'acoustic',drs:'drs',drsst:'drsst',naked:'naked',rusty:'rusty',unruly:'unruly',virtuosity:'virt'}[KITLIST[r]]||'!')||/smd-oh|SMDrums/.test(d)&&/smdrums|heavy/.test(KITLIST[r])));else ok(k+' plays '+d,CAT[r]?.[n.join('|')]&&src(CAT[r][n.join('|')]).includes(d))}
for(const [d,L] of Object.entries(KEEP))for(const f of L)ok(`${d}/${f} is kept for something`,fs.existsSync(new URL('public/'+d+'/'+f,root))||fs.existsSync(new URL('.git',root)));
/* the files, in a small copy of the app with a remote to update from */
const T=fs.mkdtempSync(path.join(os.tmpdir(),'p16rm-')),up=path.join(T,'up'),app=path.join(T,'app');process.env.P16_REMOVED=path.join(T,'removed.json');
const g=(d,...x)=>execFileSync('git',['-C',d,'-c','user.name=t','-c','user.email=t@t',...x],{stdio:['ignore','pipe','pipe']}).toString(),put=(d,f,t='x'.repeat(1000))=>{const p=path.join(d,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,t)},has=f=>fs.existsSync(path.join(app,f));
try{fs.mkdirSync(up);g(up,'init','-q','-b','main');for(const f of ['drs/kick/1.ogg','drs/rim/1_1.ogg','drs/rim/4_1.ogg','smd-oh/1.ogg','organ/hjazz/1.ogg','organ/hrock/1.ogg','knight/1.ogg'])put(up,'public/samples/'+f);put(up,'src/a.js','1');put(up,'.gitignore','public/local-samples\nsrc/local/\n');g(up,'add','-A');g(up,'commit','-qm','1');
 execFileSync('git',['clone','-q',up,app]);const PB='public/local-samples/pianobook/';
 put(app,PB+'pack/a.wav');put(app,PB+'pack/b.wav');put(app,PB+'pack/both one.wav');put(app,PB+'pack/x.dspreset');put(app,PB+'pack/a.sfz','<global>\n<region> sample=a.wav lokey=1\n<region> sample=both one.wav lokey=2\n');put(app,PB+'pack/b.sfz','<region> sample=b.wav lokey=1\n<region> sample=both one.wav lokey=2\n');put(app,PB+'solo/s.wav');put(app,PB+'solo/s.sfz','<region> sample=../../../../src/a.js lokey=1\n');put(app,'public/local-samples/SMDrums/1.wav');
 put(app,'src/local/pianobook.json',JSON.stringify([{name:'A (Pianobook)',slots:['gtr','harp'],sfz:'local-samples/pianobook/pack/a.sfz'},{name:'B (Pianobook)',slots:['ep'],sfz:'local-samples/pianobook/pack/b.sfz'},{name:'S',slots:['ep'],sfz:'local-samples/pianobook/solo/s.sfz'},{name:'Bad',slots:['ep'],sfz:'../../src/a.js'}]));
 const {remover}=await import('./remove/remove-plugin.js');const R=remover(app);
 let p=R.plan(['kit|Rock kit (DRS)']);ok('the question knows the size',p.files===2&&p.bytes===2000,JSON.stringify(p));ok('asking deletes nothing',has('public/samples/drs/kick/1.ogg')&&!R.gone().length);
 let r=await R.remove(['kit|Rock kit (DRS)']);ok('the kit is gone',!has('public/samples/drs/kick')&&!has('public/samples/drs/rim/1_1.ogg')&&r.bytes===2000&&!r.left,JSON.stringify(r));ok('the metronome\'s click stays',has('public/samples/drs/rim/4_1.ogg'));ok('git sees nothing changed',g(app,'status','--porcelain')==='',g(app,'status','--porcelain'));
 p=R.plan(['kit|Studio drums II']);ok('shared recordings stay, and it says who uses them',p.bytes===0&&p.shared.join()==='kit|Heavy 4-piece kit',JSON.stringify(p));await R.remove(['kit|Studio drums II']);ok('still there',has('public/samples/smd-oh/1.ogg')&&has('public/local-samples/SMDrums/1.wav'));
 await R.remove(['kit|Heavy 4-piece kit']);ok('gone with the last one that plays them',!has('public/samples/smd-oh')&&!has('public/local-samples/SMDrums'));
 await R.remove(['rec|ep|Hammond M100 (jazz, percussion)']);ok('one organ of several',!has('public/samples/organ/hjazz')&&has('public/samples/organ/hrock/1.ogg')&&!has('public/samples/drs/kick'));
 /* updates: the two ways the app is updated on the PC */
 put(up,'src/a.js','2');put(up,'public/samples/drs/kick/1.ogg','new');put(up,'public/samples/knight/2.ogg');g(up,'add','-A');g(up,'commit','-qm','2');g(app,'fetch','-q','origin','main');g(app,'merge','-q','--ff-only','origin/main');
 ok('an update goes through and brings nothing back',fs.readFileSync(path.join(app,'src/a.js'),'utf8')==='2'&&has('public/samples/knight/2.ogg')&&!has('public/samples/drs/kick')&&!has('public/samples/organ/hjazz'));
 put(up,'src/a.js','3');put(up,'public/samples/organ/hjazz/2.ogg','new');g(up,'add','-A');g(up,'commit','-qm','3');g(app,'fetch','-q','origin','main');g(app,'reset','-q','--hard','origin/main');
 ok('nor does the start script\'s reset',fs.readFileSync(path.join(app,'src/a.js'),'utf8')==='3'&&!has('public/samples/drs/kick')&&!has('public/samples/organ/hjazz')&&has('public/samples/drs/rim/4_1.ogg'));
 /* files that came back some other way go at the next start */
 put(app,'public/samples/organ/hjazz/1.ogg');await remover(app).again();ok('deleted again at the next start',!has('public/samples/organ/hjazz'));
 /* downloaded instruments */
 p=R.plan(['rec|gtr|A (Pianobook)','rec|harp|A (Pianobook)']);ok('a downloaded one: only its own recordings',p.files===2,JSON.stringify(p));await R.remove(['rec|gtr|A (Pianobook)']);ok('the other one in the pack keeps its files',!has(PB+'pack/a.wav')&&!has(PB+'pack/a.sfz')&&has(PB+'pack/b.wav')&&has(PB+'pack/both one.wav'));
 await R.remove(['rec|ep|B (Pianobook)']);ok('then the whole pack',!has(PB+'pack')&&has(PB+'solo/s.wav'));await R.remove(['rec|ep|S','rec|ep|Bad']);ok('never anything outside the pack',!has(PB+'solo')&&has('src/a.js'));
 ok('unknown instruments delete nothing',R.plan(['rec|ep|../../src','kit|x']).files===0);ok('the list is kept outside the app',JSON.parse(fs.readFileSync(process.env.P16_REMOVED)).removed.length===8,fs.readFileSync(process.env.P16_REMOVED,'utf8'));
}catch(e){bad++;console.error(e)}finally{fs.rmSync(T,{recursive:true,force:true})}
console.log(bad?`remove-check: ${bad} failed`:`remove-check ok: ${good} checks`);process.exit(bad?1:0);
