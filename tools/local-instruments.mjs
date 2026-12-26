// Builds ready instruments from sample libraries you downloaded (Pianobook / Decent Sampler zips, .dslibrary files
// or unpacked folders), ON THIS COMPUTER ONLY. Pianobook packs are free to play but may not be passed on, so nothing
// made here goes into git: the samples land in public/local-samples/pianobook (ignored by git) and the list of
// instruments in src/local/pianobook.json (ignored too). The app shows them in its instrument lists when they exist.
//
// Usage (from the app folder):  node tools/local-instruments.mjs [folder with the downloads]
//   default folder: %USERPROFILE%\Desktop\Musikapp\instrument
// Run it again after adding more downloads; instruments already built are kept and rebuilt.
//
// Each .dspreset becomes an .sfz next to its samples (src/sfz.js plays it): key and velocity zones, release samples,
// round robins, start points, loops, tuning and volume. Every instrument is set to the loudness of the app's
// Upright piano (-27 dB, rms of the first 0.8 s of the hard notes around middle C), so it fits the mix straight away.
import fs from 'fs';import path from 'path';import os from 'os';import zlib from 'zlib';import {spawnSync} from 'child_process';import {fileURLToPath} from 'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const SRC=path.resolve(process.argv[2]||path.join(os.homedir(),'Desktop','Musikapp','instrument'));
const OUT=path.join(ROOT,'public','local-samples','pianobook'),LIST=path.join(ROOT,'src','local','pianobook.json');
const REF=-27;
const FF=[process.env.FFMPEG,'ffmpeg',path.join(os.homedir(),'pulse16-stems-hq','ffbin','ffmpeg.exe')].filter(Boolean).find(f=>{try{return spawnSync(f,['-version']).status===0}catch(e){return false}});
/* nicer names for packs we know (the recordings really are these instruments) */
const NICE={'3832-steinway-jonmeyer-decentsampler':'Steinway Grand piano','steinway-grand':'Steinway Grand piano','nicks-lp-studio':'Les Paul Studio guitar, clean DI','lapsteel-articulations':'Lap steel guitar','lap-steel-articulations':'Lap steel guitar'}; /* the words guitar/piano put them in the right submenu */
const slug=s=>s.normalize('NFKD').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase().slice(0,60)||'instrument';
const log=(...a)=>console.log(...a);

/* ---- zip (zip64 too), read entry by entry from the file ---- */
function readZipFile(file){const fd=fs.openSync(file,'r'),size=fs.fstatSync(fd).size,rd=(pos,n)=>{const b=Buffer.alloc(n);fs.readSync(fd,b,0,n,pos);return b};
 const tl=Math.min(size,65557),T=rd(size-tl,tl);let e=-1;for(let i=tl-22;i>=0;i--)if(T.readUInt32LE(i)===0x06054b50){e=i;break}
 if(e<0){fs.closeSync(fd);throw new Error('not a zip')}
 let n=T.readUInt16LE(e+10),cs=T.readUInt32LE(e+12),co=T.readUInt32LE(e+16);
 if(co===0xffffffff||n===0xffff){const L=e-20;if(L>=0&&T.readUInt32LE(L)===0x07064b50){const z=Number(T.readBigUInt64LE(L+8)),Z=rd(z,56);n=Number(Z.readBigUInt64LE(32));cs=Number(Z.readBigUInt64LE(40));co=Number(Z.readBigUInt64LE(48))}}
 const C=rd(co,cs),list=[];let p=0;
 for(let k=0;k<n&&p+46<=C.length;k++){if(C.readUInt32LE(p)!==0x02014b50)break;const meth=C.readUInt16LE(p+10);let csz=C.readUInt32LE(p+20),usz=C.readUInt32LE(p+24);const fl=C.readUInt16LE(p+28),xl=C.readUInt16LE(p+30),cl=C.readUInt16LE(p+32);let loc=C.readUInt32LE(p+42);
  const flags=C.readUInt16LE(p+8),name=C.slice(p+46,p+46+fl).toString(flags&0x800?'utf8':'latin1').replace(/\\/g,'/');let x=p+46+fl;const xe=x+xl;
  while(x+4<=xe){const id=C.readUInt16LE(x),sz=C.readUInt16LE(x+2);if(id===1){let q=x+4;if(usz===0xffffffff){usz=Number(C.readBigUInt64LE(q));q+=8}if(csz===0xffffffff){csz=Number(C.readBigUInt64LE(q));q+=8}if(loc===0xffffffff)loc=Number(C.readBigUInt64LE(q))}x+=4+sz}
  p=xe+cl;if(!name.endsWith('/'))list.push({name,meth,csz,usz,loc})}
 return {list,read(en){const H=rd(en.loc,30),st=en.loc+30+H.readUInt16LE(26)+H.readUInt16LE(28),raw=rd(st,en.csz);if(en.meth===0)return raw;if(en.meth===8)return zlib.inflateRawSync(raw);throw new Error('compression '+en.meth+' in '+en.name)},close(){fs.closeSync(fd)}}}
/* the app's dev server answers paths with # % ? or , with its index page instead of the file (25 Dec: Steinway_A#5...),
   so every such character in a file or folder name is replaced: # -> s, the others -> _ */
const safeSeg=x=>x.replace(/#/g,'s').replace(/[%?,]/g,'_');
function sanitizeTree(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){let p=path.join(d,e.name);const q=path.join(d,safeSeg(e.name));
  if(q!==p){if(fs.existsSync(q))fs.rmSync(p,{recursive:true,force:true});else fs.renameSync(p,q);p=q}if(e.isDirectory()&&fs.existsSync(p))sanitizeTree(p)}}
function unzipTo(file,dest){const z=readZipFile(file);let n=0;
 for(const en of z.list){if(/(^|\/)(__MACOSX|\.DS_Store)/.test(en.name))continue;const o=path.join(dest,...en.name.split('/').filter(s=>s&&s!=='..').map(safeSeg));
  if(en.usz>1e6&&fs.existsSync(o)&&fs.statSync(o).size===en.usz){n++;continue} /* big samples already unpacked are kept; presets are always rewritten */fs.mkdirSync(path.dirname(o),{recursive:true});fs.writeFileSync(o,z.read(en));n++}
 z.close();
 for(const f of walk(dest))if(/\.dslibrary$/i.test(f)){unzipTo(f,f.replace(/\.dslibrary$/i,''));fs.rmSync(f)} /* a .dslibrary inside: it is a zip too */
 return n}
function walk(d){const out=[];if(!fs.existsSync(d))return out;for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())out.push(...walk(p));else out.push(p)}return out}

/* ---- .dspreset -> regions ---- */
const attrs=s=>{const o={};for(const m of s.matchAll(/([\w:.-]+)\s*=\s*("([^"]*)"|'([^']*)')/g))o[m[1]]=(m[3]??m[4]).replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'");return o};
const db=v=>{if(v==null||v==='')return 0;const s=String(v).trim();if(/db$/i.test(s))return parseFloat(s)||0;const x=parseFloat(s);return isFinite(x)?20*Math.log10(Math.max(1e-4,x)):0};
const NOTE={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
const key=v=>{if(v==null||v==='')return null;if(/^-?\d+(\.\d+)?$/.test(v))return Math.round(+v);const m=String(v).toLowerCase().match(/^([a-g])(#|b)?(-?\d)$/);return m?12*(+m[3]+2)+NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0):null};
function parseDs(file){const txt=fs.readFileSync(file,'utf8').replace(/<!--[\s\S]*?-->/g,'');const dir=path.dirname(file),regs=[];let G=null,P=null;
 for(const m of txt.matchAll(/<(\/?)(groups|group|sample)\b([^>]*?)(\/?)>/g)){const [,close,tag,a]=m;
  if(tag==='groups'){G=close?null:attrs(a);continue}
  if(tag==='group'){P=close?null:attrs(a);continue}
  if(tag==='sample'&&!close&&G&&P&&P.enabled!=='false'){const S=attrs(a);if(!S.path)continue;const r={...G,...P,...S};
   const f=path.resolve(dir,...S.path.replace(/\\/g,'/').split('/').map(x=>x==='..'||x==='.'?x:safeSeg(x)));
   regs.push({file:f,pk:key(r.rootNote)??60,lo:key(r.loNote)??0,hi:key(r.hiNote)??127,lv:Math.max(1,+(r.loVel??1)||1),hv:+(r.hiVel??127),
    tune:Math.round(100*((+(S.tuning??0)||0)+(+(P.groupTuning??P.tuning??0)||0)+(+(G.globalTuning??0)||0))),
    vol:db(G.globalVolume??G.volume)+db(P.groupVolume??P.volume)+db(S.volume),pan:(+(r.pan??0)||0)+(+(P.groupPan??0)||0)+(+(G.globalPan??0)||0),
    vt:r.ampVelTrack!=null?Math.round(100*+r.ampVelTrack):100,start:+(r.start??0)||0,end:r.end!=null?+r.end:null,
    trig:/^release$/i.test(r.trigger||'')?'release':'attack',seq:/round_robin|random/.test(r.seqMode||'')?+(r.seqPosition??1)||1:0,
    att:r.ampEnvAttack??r.attack,dec:r.ampEnvDecay??r.decay,sus:r.sustain,rel:r.ampEnvRelease??r.release,
    loop:r.loopEnabled==='true'&&r.loopStart!=null?{s:+r.loopStart,e:+(r.loopEnd??0)}:null,grp:P.name||''})}}
 /* a root note far outside its own key zone is a slip in the preset (Steinway Grand: F6 RR2 says 37): use the root another group gives the same zone */
 const zone={};for(const r of regs)if(r.pk>=r.lo-12&&r.pk<=r.hi+12)zone[r.lo+':'+r.hi]=r.pk;
 for(const r of regs)if(r.pk<r.lo-12||r.pk>r.hi+12)r.pk=zone[r.lo+':'+r.hi]??r.hi;
 /* keys no recording covers (Lap steel open: nothing under E3 or over E5, and a hole at 77): the nearest recording, retuned, at most 12 keys away */
 const sets={};for(const r of regs){const k=[r.trig,r.grp,r.lv,r.hv,r.seq].join('|');(sets[k]=sets[k]||[]).push(r)}
 for(const L of Object.values(sets)){const lo=Math.min(...L.map(r=>r.lo)),hi=Math.max(...L.map(r=>r.hi));
  for(let k=Math.max(21,lo-12);k<=Math.min(108,hi+12);k++){if(L.some(r=>k>=r.lo&&k<=r.hi))continue;let b=null;for(const r of L)if(!b||Math.abs(r.pk-k)<Math.abs(b.pk-k))b=r;
   if(b&&Math.abs(b.pk-k)<=12)regs.push({...b,lo:k,hi:k,fill:1})}}
 return regs}

/* loudness of a WAV/FLAC/AIFF: rms of the first 0.8 s (from the start point), frames within 20 dB of the loudest (like src/levels.js) */
function loud(file,start){if(!FF)return null;const r=spawnSync(FF,['-v','quiet','-i',file,'-f','f32le','-ac','1','-ar','24000','-'],{maxBuffer:1<<28});if(r.status!==0||!r.stdout?.length)return null;
 const a=new Float32Array(r.stdout.buffer,r.stdout.byteOffset,r.stdout.length>>2),s0=Math.round((start||0)*24000/srOf(file)),n=Math.min(a.length,s0+19200),w=480,fr=[];
 for(let i=s0;i+w<=n;i+=w){let e=0;for(let j=i;j<i+w;j++)e+=a[j]*a[j];fr.push(e/w)}if(!fr.length)return null;const top=Math.max(...fr);if(!(top>0))return null;const on=fr.filter(e=>e>top*.01);return 10*Math.log10(on.reduce((x,y)=>x+y,0)/on.length)}
const SR={};function srOf(f){if(SR[f])return SR[f];let sr=44100;try{const fd=fs.openSync(f,'r'),b=Buffer.alloc(4096);fs.readSync(fd,b,0,4096,0);fs.closeSync(fd);const i=b.indexOf('fmt ');if(b.toString('ascii',0,4)==='RIFF'&&i>0)sr=b.readUInt32LE(i+12)}catch(e){}return SR[f]=sr} /* from the WAV header */

/* what kind of instrument, and which lists it goes in */
function kindOf(name){const n=name.toLowerCase();
 if(/steel|slide|dobro|resonator/.test(n))return {kind:'steel',slots:['harp','gtr']};
 if(/guitar|gtr|les ?paul|\blp\b|strat|tele|gibson|fender/.test(n))return {kind:'guitar',slots:['gtr','harp']};
 if(/bass/.test(n))return {kind:'bass',slots:['bass']};
 if(/organ|harmonium/.test(n))return {kind:'organ',slots:['ep']};
 return {kind:'keys',slots:['ep','harp']}}

function build(lib,presetFile,packName){const regs=parseDs(presetFile).filter(r=>fs.existsSync(r.file));if(!regs.length)return null;
 const pname=path.basename(presetFile,'.dspreset').replace(/[_-]+/g,' ').trim(),nice=NICE[slug(packName)],many=fs.readdirSync(path.dirname(presetFile)).filter(f=>/\.dspreset$/i.test(f)).length>1;
 const name=(nice?(many?`${nice} (${pname.toLowerCase()}, Pianobook)`:`${nice} (Pianobook)`):(pname.toLowerCase().includes(packName.toLowerCase().slice(0,6))?pname:`${packName} – ${pname}`)+' (Pianobook)').replace(/\s+/g,' ').trim();
 const K=kindOf(name+' '+packName),mid=K.kind==='guitar'||K.kind==='steel'?[45,69]:[48,72];
 /* loudness: the hard notes around the middle (the top velocity zone at each key) */
 const att=regs.filter(r=>r.trig==='attack'&&r.seq<=1&&!r.fill),near=att.filter(r=>r.pk>=mid[0]&&r.pk<=mid[1]),pool=near.length?near:att,top=new Map();
 for(const r of pool){const k=r.pk+':'+r.grp;if(!top.has(k)||r.hv>top.get(k).hv)top.set(k,r)}
 const ls=[...top.values()].slice(0,16).map(r=>{const l=loud(r.file,r.start);return l==null?null:l+r.vol}).filter(v=>v!=null);
 const L=ls.length?ls.reduce((a,b)=>a+b,0)/ls.length:REF,adj=Math.max(-24,Math.min(24,REF-L));
 const sfz=path.join(lib,slug(name)+'.sfz'),rel=f=>path.relative(lib,f).split(path.sep).join('/');
 const seqLen={};for(const r of regs)if(r.seq){const k=r.grp;seqLen[k]=Math.max(seqLen[k]||1,r.seq)}
 const lines=[`// ${name}: built on this computer by tools/local-instruments.mjs from ${path.basename(presetFile)} (Pianobook / Decent Sampler). Not for sharing.`,'<control>','default_path=./','<global>',`volume=${adj.toFixed(1)}`,'ampeg_release=0.3'];
 for(const r of regs){const o=[`sample=${rel(r.file)}`,`lokey=${r.lo}`,`hikey=${r.hi}`,`pitch_keycenter=${r.pk}`,`lovel=${r.lv}`,`hivel=${r.hv}`];
  if(r.tune)o.push(`tune=${r.tune}`);if(Math.abs(r.vol)>.05)o.push(`volume=${r.vol.toFixed(1)}`);if(r.pan)o.push(`pan=${r.pan}`);if(r.vt!==100)o.push(`amp_veltrack=${r.vt}`);
  if(r.start)o.push(`offset=${r.start}`);if(r.end)o.push(`end=${r.end}`);if(r.trig==='release')o.push('trigger=release');
  if(r.seq&&seqLen[r.grp]>1)o.push(`seq_length=${seqLen[r.grp]}`,`seq_position=${r.seq}`);
  if(r.att!=null)o.push(`ampeg_attack=${+r.att}`);if(r.dec!=null)o.push(`ampeg_decay=${+r.dec}`);if(r.sus!=null)o.push(`ampeg_sustain=${Math.round(100*+r.sus)}`);if(r.rel!=null)o.push(`ampeg_release=${+r.rel}`);
  if(r.loop&&r.loop.e>r.loop.s)o.push('loop_mode=loop_continuous',`loop_start=${r.loop.s}`,`loop_end=${r.loop.e}`);
  lines.push('<region> '+o.join(' '))}
 fs.writeFileSync(sfz,lines.join('\n')+'\n');
 const ks=att.map(r=>r.pk);return {name,kind:K.kind,slots:K.slots,sfz:'local-samples/pianobook/'+path.relative(OUT,sfz).split(path.sep).join('/'),
  lo:Math.min(...att.map(r=>r.lo)),hi:Math.max(...att.map(r=>r.hi)),keys:[...new Set(ks)].length,layers:new Set(att.map(r=>r.hv)).size,loud:+L.toFixed(1),adj:+adj.toFixed(1),from:packName}}

if(!fs.existsSync(SRC)){console.error('No folder '+SRC);process.exit(1)}
if(!FF)log('! ffmpeg not found: levels are not measured (every instrument gets the same volume)');
fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync(path.dirname(LIST),{recursive:true});
const items=[];
const ents=fs.readdirSync(SRC,{withFileTypes:true}),zips=new Set(ents.filter(e=>e.isFile()&&/\.(zip|dslibrary)$/i.test(e.name)).map(e=>slug(e.name.replace(/\.(zip|dslibrary)$/i,''))));
for(const e of ents){const p=path.join(SRC,e.name);let packName,lib;if(e.isDirectory()&&zips.has(slug(e.name)))continue; /* already unpacked by hand: the zip is used */
 if(e.isFile()&&/\.(zip|dslibrary)$/i.test(e.name)){packName=e.name.replace(/\.(zip|dslibrary)$/i,'').replace(/[_-]+/g,' ').trim();lib=path.join(OUT,slug(packName));log(`Unpacking ${e.name}…`);try{log(`  ${unzipTo(p,lib)} files`)}catch(x){log('  could not open: '+x.message);continue}}
 else if(e.isDirectory()){packName=e.name;lib=path.join(OUT,slug(packName));log(`Copying ${e.name}…`);fs.cpSync(p,lib,{recursive:true});for(const f of walk(lib))if(/\.dslibrary$/i.test(f)){unzipTo(f,f.replace(/\.dslibrary$/i,''));fs.rmSync(f)}}
 else continue;
 sanitizeTree(lib);const presets=walk(lib).filter(f=>/\.dspreset$/i.test(f));if(!presets.length){log('  no .dspreset in it (only Decent Sampler packs are read)');continue}
 for(const pr of presets){try{const it=build(lib,pr,packName);if(it){items.push(it);log(`  ✓ ${it.name}: ${it.keys} keys, ${it.layers} strengths, ${it.lo}-${it.hi}, level ${it.loud} dB -> ${it.adj>0?'+':''}${it.adj} dB, lists: ${it.slots.join(', ')}`)}else log(`  - ${path.basename(pr)}: no samples found`)}catch(x){log(`  ! ${path.basename(pr)}: ${x.message}`)}}}
fs.writeFileSync(LIST,JSON.stringify(items,null,1));
log(`\n${items.length} instruments listed in src/local/pianobook.json. Reload Pulse 16 to see them (names end in "(Pianobook)").`);
