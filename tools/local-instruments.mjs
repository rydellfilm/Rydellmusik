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
import fs from 'fs';import path from 'path';import os from 'os';import zlib from 'zlib';import {spawnSync} from 'child_process';import {fileURLToPath} from 'url';import {remover} from './remove/remove-plugin.js';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const MISSING=process.argv.includes('--missing'); /* --missing: only the packs whose instruments have lost their files; the rest of the list stays as it is */
const SRC=path.resolve(process.argv.slice(2).find(a=>!a.startsWith('--'))||path.join(os.homedir(),'Desktop','Musikapp','instrument'));
const OUT=path.join(ROOT,'public','local-samples','pianobook'),LIST=path.join(ROOT,'src','local','pianobook.json');
const REF=-27;
const FF=[process.env.FFMPEG,'ffmpeg',path.join(os.homedir(),'pulse16-stems-hq','ffbin','ffmpeg.exe')].filter(Boolean).find(f=>{try{return spawnSync(f,['-version']).status===0}catch(e){return false}});
/* nicer names for packs we know (the recordings really are these instruments) */
const NICE={'3832-steinway-jonmeyer-decentsampler':'Steinway Grand piano','steinway-grand':'Steinway Grand piano','nicks-lp-studio':'Gibson Les Paul Studio guitar, clean DI','lapsteel-articulations':'Lap steel guitar','lap-steel-articulations':'Lap steel guitar','1937-dobro':'Dobro 1937 resonator guitar','dobro-slide':'Gretsch dobro resonator guitar'}; /* the words guitar/piano put them in the right submenu */
/* earlier names of the same instrument: a song or setting that picked the old name gets the new one (main.js) */
const WAS={'Gibson Les Paul Studio guitar, clean DI (Pianobook)':['Les Paul Studio guitar, clean DI (Pianobook)'],'Tenor saxophone, close mic (Pianobook)':['Tenor saxophone (roomy, multi-mic) (Pianobook)'],
 'Soft nylon guitar (Pianobook)':['4755 SoftNylonGuitarLite mikegeorgiades 20220306 113100 – MG Soft Nylon Guitar (Lite) (Pianobook)']};
/* zips named like 4755_SoftNylonGuitarLite_mikegeorgiades_2022….zip: match a part of the name. "%" = the preset's own name (packs with one preset per instrument) */
const NICERX=[[/softnylonguitar/,'Soft nylon guitar'],[/kingsupright/,"King's Upright piano (soft)"],[/micahschoir/,"Micah's choir"],[/^(\d+-)?tenor-saxophone/,'Tenor saxophone, close mic'],
 [/nfoalternativechamberstrings/,'NFO chamber strings'],[/cpstring/,'% (C&P strings and winds)']];
const niceOf=p=>{const k=slug(p);return NICE[k]||NICERX.find(([r])=>r.test(k))?.[1]||null};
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
const safeSeg=x=>x.replace(/#/g,'s').replace(/[%?,&+;=]/g,'_'); /* Vite answers paths with these (encoded) with index.html: # %2C, and %26 for "C&P Strings and Winds" */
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
/* frames in a WAV file, from its header (null when it can't be read). An end point past the file's end is a slip in the preset (Dobro Slide: 15043855 for 1504385) */
function wavFrames(f){try{const fd=fs.openSync(f,'r'),b=Buffer.alloc(4096);const n=fs.readSync(fd,b,0,4096,0);fs.closeSync(fd);if(b.toString('ascii',0,4)!=='RIFF')return null;let p=12,ba=0;
 while(p+8<=n){const id=b.toString('ascii',p,p+4),sz=b.readUInt32LE(p+4);if(id==='fmt ')ba=b.readUInt16LE(p+20);if(id==='data')return ba?Math.floor(sz/ba):null;p+=8+sz+(sz&1)}return null}catch{return null}}
function parseDs(file){const txt=fs.readFileSync(file,'utf8').replace(/<!--[\s\S]*?-->/g,'');const dir=path.dirname(file),regs=[];let G=null,P=null,gi=-1;
 /* the knobs that set each group's volume (Dobro Slide: "Slide Up" 1.0, "Maj Chords" .5, "Finger Style" 0 ...): a label and a starting level per group */
 const knob={};for(const m of txt.matchAll(/<(?:labeled-knob|control|knob|slider)\b([^>]*)>([\s\S]*?)<\/(?:labeled-knob|control|knob|slider)>/g)){const A=attrs(m[1]);for(const b of m[2].matchAll(/<binding\b([^>]*)\/?>/g)){const B=attrs(b[1]);if(B.level==='group'&&/AMP_VOLUME|volume/i.test(B.parameter||'')&&B.position!=null&&A.label)knob[+B.position]={label:A.label,value:A.value!=null?+A.value:null}}}
 for(const m of txt.matchAll(/<(\/?)(groups|group|sample)\b([^>]*?)(\/?)>/g)){const [,close,tag,a]=m;
  if(tag==='groups'){G=close?null:attrs(a);continue}
  if(tag==='group'){if(close){P=null;continue}P=attrs(a);gi++;continue}
  if(tag==='sample'&&!close&&G&&P&&P.enabled!=='false'){const S=attrs(a);if(!S.path)continue;const r={...G,...P,...S};
   const f=path.resolve(dir,...S.path.replace(/\\/g,'/').split('/').map(x=>x==='..'||x==='.'?x:safeSeg(x)));
   regs.push({file:f,pk:key(r.rootNote)??60,lo:key(r.loNote)??0,hi:key(r.hiNote)??127,lv:Math.max(1,+(r.loVel??1)||1),hv:+(r.hiVel??127),
    tune:Math.round(100*((+(S.tuning??0)||0)+(+(P.groupTuning??P.tuning??0)||0)+(+(G.globalTuning??0)||0))),
    vol:db(G.globalVolume??G.volume)+db(P.groupVolume??P.volume)+db(S.volume),pan:(+(r.pan??0)||0)+(+(P.groupPan??0)||0)+(+(G.globalPan??0)||0),
    vt:r.ampVelTrack!=null?Math.round(100*+r.ampVelTrack):100,start:+(r.start??0)||0,end:r.end!=null?+r.end:null,
    trig:/^release$/i.test(r.trigger||'')?'release':'attack',seq:/round_robin|random/.test(r.seqMode||'')?+(r.seqPosition??1)||1:0,
    att:r.ampEnvAttack??r.attack,dec:r.ampEnvDecay??r.decay,sus:r.sustain,rel:r.ampEnvRelease??r.release,
    loop:r.loopEnabled==='true'&&r.loopStart!=null?{s:+r.loopStart,e:+(r.loopEnd??0)}:null,grp:P.name||'',gi,glabel:knob[gi]?.label||P.name||'',gknob:knob[gi]?.value??null,gvol:db(P.groupVolume??P.volume),gtag:P.tags||'',gname:P.name||''})}}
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

/* ---- Kontakt packs from Pianobook keep their samples as .ncw (NI's lossless compressed wave, not encrypted) and the key map in
   an .nki we can't read. ncw -> wav follows the open ncw crate (MIT/Apache-2.0, github.com/monomadic/ncw); the key map is rebuilt
   from the file names, with each note's real pitch measured, since names may count octaves their own way ---- */
function ncwToWav(src,dst){const b=fs.readFileSync(src);if(b.length<120)throw new Error('short ncw');const magic=b.readBigUInt64BE(0);
 if(magic!==0x01A89ED631010000n&&magic!==0x01A89ED630010000n)throw new Error('not an ncw file');
 const ch=b.readUInt16LE(8),bps=b.readUInt16LE(10),sr=b.readUInt32LE(12),ns=b.readUInt32LE(16),bo=b.readUInt32LE(20),dofs=b.readUInt32LE(24),dsz=b.readUInt32LE(28);
 const nb=Math.ceil(ns/512),offs=[];for(let i=0;i<=nb;i++)offs.push(b.readUInt32LE(bo+4*i));
 const out=new Int32Array(ns*ch);let isFloat=false;
 for(let k=0;k<nb;k++){let p=dofs+offs[k];const chans=[];let ms=false;
  for(let c=0;c<ch;c++){if(b.readUInt32BE(p)!==0x160C9A3E)throw new Error('bad block');const base=b.readInt32LE(p+4),bits=b.readInt16LE(p+8),flags=b.readUInt16LE(p+10);p+=16;
   if(c===0)ms=!!(flags&1);isFloat=!!(flags&2);const v=new Int32Array(512),ab=Math.abs(bits);
   if(bits===0){const by=bps/8;for(let i=0;i<512;i++){let r=0;for(let j=0;j<by;j++)r|=b[p+i*by+j]<<(8*j);v[i]=(r<<(32-bps))>>(32-bps)}p+=by*512}
   else{let acc=0n,av=0,q=p;const mask=(1n<<BigInt(ab))-1n;let cur=base;
    for(let i=0;i<512;i++){while(av<ab){acc|=BigInt(b[q++])<<BigInt(av);av+=8}let raw=Number(acc&mask);acc>>=BigInt(ab);av-=ab;const sv=ab===32?raw|0:(raw<<(32-ab))>>(32-ab);
     if(bits>0){v[i]=cur;cur=(cur+sv)|0}else v[i]=sv}p+=ab*512/8}
   chans.push(v)}
  if(ms){const [m,sd]=chans,F=new Float32Array(1),I=new Int32Array(F.buffer),f=x=>{I[0]=x;return F[0]},t=x=>{F[0]=x;return I[0]};for(let i=0;i<512;i++){if(isFloat){const a=f(m[i]),c=f(sd[i]);m[i]=t(a+c);sd[i]=t(a-c)}else{const l=(m[i]+sd[i])|0,r=(m[i]-sd[i])|0;m[i]=l;sd[i]=r}}}
  const fr=Math.min(512,ns-k*512);for(let i=0;i<fr;i++)for(let c=0;c<ch;c++)out[(k*512+i)*ch+c]=chans[c][i]}
 const by=bps/8,data=Buffer.alloc(ns*ch*by);for(let i=0;i<out.length;i++){const x=out[i];for(let j=0;j<by;j++)data[i*by+j]=(x>>(8*j))&255}
 const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+data.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(isFloat?3:1,20);h.writeUInt16LE(ch,22);h.writeUInt32LE(sr,24);h.writeUInt32LE(sr*ch*by,28);h.writeUInt16LE(ch*by,32);h.writeUInt16LE(bps,34);h.write('data',36);h.writeUInt32LE(data.length,40);
 fs.writeFileSync(dst,Buffer.concat([h,data]))}
/* the pitch a recording plays (MIDI number), by autocorrelation on 0.25-1.25 s */
/* f0 by harmonic sum (harmonics 1-6, log magnitudes, 1-cent steps 40-1500 Hz) on 0.6-1.6 s, refined on the harmonic peaks. Autocorrelation alone gives octave slips */
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const ur=re[i+k],ui=im[i+k],xr=re[i+k+len/2]*cr-im[i+k+len/2]*ci,xi=re[i+k+len/2]*ci+im[i+k+len/2]*cr;
  re[i+k]=ur+xr;im[i+k]=ui+xi;re[i+k+len/2]=ur-xr;im[i+k+len/2]=ui-xi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
function f0hs(file,start=0,at=.6,len=1){if(!FF)return null;const sr=srOf(file)||44100,t0=start/sr+at;const r=spawnSync(FF,['-v','quiet','-ss',String(t0),'-t',String(len),'-i',file,'-f','f32le','-ac','1','-ar','22050','-'],{maxBuffer:1<<26});
 if(r.status!==0||!r.stdout?.length)return null;const a=new Float32Array(r.stdout.buffer,r.stdout.byteOffset,r.stdout.length>>2);if(a.length<len*22050*.9)return null;
 const N=32768,re=new Float64Array(N),im=new Float64Array(N);let e=0;for(let i=0;i<a.length&&i<N;i++){const w=.5-.5*Math.cos(2*Math.PI*i/a.length);re[i]=a[i]*w;e+=a[i]*a[i]}if(e/a.length<1e-7)return null;fft(re,im);
 const M=new Float64Array(N/2);for(let i=0;i<N/2;i++)M[i]=Math.hypot(re[i],im[i]);const bin=22050/N,L=f=>{const x=f/bin,i=Math.floor(x);return i+1<N/2?Math.log(1e-9+M[i]+(M[i+1]-M[i])*(x-i)):-30};
 let best=null,bs=-1e9;for(let c=0;c<=Math.round(1200*Math.log2(1500/40));c++){const f=40*2**(c/1200);let sc=0;for(let h=1;h<=6;h++)sc+=L(f*h);if(sc>bs){bs=sc;best=f}}
 const A=f=>{let m=0;const i=Math.round(f/bin);for(let j=i-2;j<=i+2;j++)if(j>0&&j<N/2)m=Math.max(m,M[j]);return m};
 for(let k=0;k<3&&best*2<1500;k++){const odd=A(best)+A(best*3),even=A(best*2)+A(best*4);if(odd<.15*even)best*=2;else break} /* a sub-octave the harmonic sum likes when the odd partials are weak */
 let num=0,den=0;for(let h=1;h<=6;h++){const x=best*h/bin,i=Math.round(x);if(i<2||i>=N/2-2)continue;let k=i;for(let j=i-2;j<=i+2;j++)if(M[j]>M[k])k=j;const y0=M[k-1],y1=M[k],y2=M[k+1],d=(y0-2*y1+y2)?.5*(y0-y2)/(y0-2*y1+y2):0;num+=y1*((k+d)*bin/h);den+=y1}
 return den?num/den:best}
/* fixed-pitch strings (dobro, lap steel, guitars): measure each recording, fix a whole-octave slip of the pack and retune notes 6-60 cents off
   (Dary 26 Dec "dobro låter falskt": 1937 Dobro 10-37 cents flat up high, Gretsch Dobro Slide a whole octave under its keys) */
function retune(regs,label){const by=new Map();for(const r of regs)if(r.trig==='attack'&&!r.fill&&r.seq<=1&&r.pk>=r.lo&&r.pk<=r.hi){const k=r.file+'|'+r.start;if(!by.has(k))by.set(k,r)}
 const dev=new Map();for(const [k,r] of by){const f=f0hs(r.file,r.start);if(!f)continue;const f1=f0hs(r.file,r.start,.6,.5),f2=f0hs(r.file,r.start,1.1,.5);if(!f1||!f2||Math.abs(1200*Math.log2(f1/f2))>10||Math.abs(1200*Math.log2(f/f1))>15)continue; /* the pitch must hold still: a glide or slide still moving is not measured */const want=440*2**((r.pk-69)/12)*2**((r.tune||0)/1200);dev.set(k,1200*Math.log2(f/want))}
 if(!dev.size)return regs;const oct=[...dev.values()].map(d=>Math.round(d/1200)),cnt={};for(const o of oct)cnt[o]=(cnt[o]||0)+1;const [mo,mn]=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
 const shift=+mo&&oct.length>=8&&mn>=.8*oct.length?+mo:0; /* a whole octave only on clear evidence: 8+ steady recordings, 80 % agreeing */let fixed=0;
 const out=regs.map(r=>{const d=dev.get(r.file+'|'+r.start);let q={...r};if(shift){q.pk=r.pk+12*shift;q.lo=Math.max(0,r.lo+12*shift);q.hi=Math.min(127,r.hi+12*shift)} /* the keys move with the sound: each recording still plays at its own pitch, an octave lower on the keyboard */if(d!=null){const w=d-1200*Math.round(d/1200);if(Math.abs(w)>=6&&Math.abs(w)<=60){q.tune=(r.tune||0)-Math.round(w);fixed++}}return q});
 const ws=[...dev.values()].map(d=>d-1200*Math.round(d/1200)).sort((a,b)=>a-b);log(`  · ${label}: pitch measured on ${dev.size} recordings, median ${Math.round(ws[ws.length>>1])} cents${shift?`, sounds ${shift>0?'an octave above':'an octave below'} its keys: keys moved ${shift>0?'up':'down'} an octave`:''}, ${fixed} notes retuned`);return out}
function pitchOf(file){if(!FF)return null;const r=spawnSync(FF,['-v','quiet','-ss','0.25','-t','1','-i',file,'-f','f32le','-ac','1','-ar','22050','-'],{maxBuffer:1<<26});if(r.status!==0||!r.stdout?.length)return null;
 const a=new Float32Array(r.stdout.buffer,r.stdout.byteOffset,r.stdout.length>>2),N=Math.min(a.length,16384);if(N<4096)return null;const lo=Math.floor(22050/1000),hi=Math.ceil(22050/38),W=N-hi;if(W<1024)return null;
 let e0=0;for(let i=0;i<W;i++)e0+=a[i]*a[i];if(e0<1e-8)return null;const C=new Float64Array(hi+2);let bv=0;
 for(let l=lo;l<=hi;l++){let c=0,e=0;for(let i=0;i<W;i++){c+=a[i]*a[i+l];e+=a[i+l]*a[i+l]}C[l]=c/Math.sqrt(e0*e+1e-12);if(C[l]>bv)bv=C[l]}
 let bl=0;for(let l=lo+1;l<hi;l++)if(C[l]>=.88*bv&&C[l]>=C[l-1]&&C[l]>=C[l+1]){bl=l;break}if(!bl||bv<.5)return null;
 const x=C[bl-1],z=C[bl+1],den=x-2*C[bl]+z,fl=bl+(den<0?.5*(x-z)/den:0);return 69+12*Math.log2(22050/fl/440)}
const NOTE12={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
function nameNote(base){const m=base.match(/(?:^|[_\s(-])([A-Ga-g])(#|b|s|sharp)?[_\s-]?(-?\d)\)?$/);if(!m)return null;return {pc:(NOTE12[m[1].toLowerCase()]+(m[2]&&m[2]!=='b'?1:m[2]==='b'?-1:0)+12)%12,oct:+m[3]}}
/* a pack with no .dspreset: one instrument per articulation, from the note in each file name */
function buildByNames(lib,packName){
 for(const f of walk(lib))if(/\.ncw$/i.test(f)){const w=f.replace(/\.ncw$/i,'.wav');try{if(!fs.existsSync(w))ncwToWav(f,w);fs.rmSync(f)}catch(x){log('  ! '+path.basename(f)+': '+x.message)}}
 const files=walk(lib).filter(f=>/\.(flac|aiff?)$/i.test(f)?!/\.aiff?$/i.test(f)||!fs.existsSync(f.replace(/\.aiff?$/i,'.wav')):/\.wav$/i.test(f)).map(playable),arts={};
 for(const f of files){const base=path.basename(f).replace(/\.\w+$/,''),n=nameNote(base.replace(/\)$/,''));if(!n)continue;const art=(base.split('(')[0].trim()||path.basename(path.dirname(f))).replace(/[_-]+$/,'').trim();(arts[art]=arts[art]||[]).push({f,...n})}
 /* how the names count: measured on the articulation with the most notes (straight notes, not glides) */
 const ref=Object.entries(arts).filter(([a])=>!/gliss|slide|open/i.test(a)).sort((x,y)=>y[1].length-x[1].length)[0]?.[1]||[];const diffs=[];
 for(const r of ref.slice(0,24)){const p=pitchOf(r.f);if(p==null)continue;const named=12*(r.oct+1)+r.pc,d=Math.round(p)-named;if(d%12===0)diffs.push(d)}
 diffs.sort((x,y)=>x-y);const shift=diffs.length?diffs[diffs.length>>1]:0;if(diffs.length)log(`  note names are ${shift>0?'+':''}${shift} keys from their sound (${diffs.length} notes measured)`);
 const items=[];
 for(const [art,L] of Object.entries(arts)){if(L.length<5||/open string/i.test(art))continue;
  L.forEach(r=>r.pk=12*(r.oct+1)+r.pc+shift);L.sort((x,y)=>x.pk-y.pk);
  const regs=L.map((r,i)=>({file:r.f,pk:r.pk,lo:i?Math.floor((L[i-1].pk+r.pk)/2)+1:Math.max(21,r.pk-12),hi:i<L.length-1?Math.floor((r.pk+L[i+1].pk)/2):Math.min(108,r.pk+12),lv:1,hv:127,tune:0,vol:0,pan:0,vt:70,start:0,end:null,trig:'attack',seq:0,grp:art}));
  items.push(writeSfz(lib,regs,packName,art))}
 return items.filter(Boolean)}

/* what kind of instrument, and which lists it goes in */
function kindOf(name){const n=name.toLowerCase();
 if(/steel|slide|dobro|resonator/.test(n))return {kind:'steel',slots:['harp','gtr']};
 if(/guitar|gtr|les ?paul|\blp\b|strat|tele|gibson|fender/.test(n))return {kind:'guitar',slots:['gtr','harp']};
 const m=n.replace(/strings and winds|stringandwinds/g,''); /* C&P "Strings and Winds": the pack name says nothing about each preset */
 if(/choir|voices|cantores|vocal/.test(m))return {kind:'choir',slots:['vox','ep']};
 if(/sax|clarinet|flute|oboe|bassoon|horn|trumpet|trombone|tuba|winds?\b/.test(m))return {kind:'wind',slots:['harp','ep']};
 if(/strings|violin|viola|cello|contrabass|double bass/.test(m))return {kind:'strings',slots:/cello|contrabass|double bass/.test(m)?['bass','ep','harp']:['ep','harp']};
 if(/bass/.test(n))return {kind:'bass',slots:['bass']};
 if(/organ|harmonium/.test(n))return {kind:'organ',slots:['ep']};
 return {kind:'keys',slots:['ep','harp']}}

/* what the preset's knobs do by default, done once here (the app has no such knobs):
   - microphone groups (tags closeMic, midRoomMic …, Tenor Saxophone) all sound at once: keep the first microphone only, a third of the memory
   - tagged groups of sound effects on their own keys below the notes (sax "Plungers" on 37-52) are left out
   - dynamics groups named p / mp / mf / f with no velocity ranges (Micah's Choir: a knob crossfades them) get velocity zones in that order
   - pedal noises mapped as notes on the lowest keys (King's Upright: TKI_PD / TKI_PU on key 0) are left out */
function tidy(regs,label){let R=regs;const say=m=>log(`  · ${label}: ${m}`);
 const mics=[...new Set(R.map(r=>r.gtag).filter(t=>/mic/i.test(t)))];if(mics.length>1){R=R.filter(r=>!/mic/i.test(r.gtag)||r.gtag===mics[0]);say(`microphone ${mics[0]} kept, ${mics.slice(1).join(', ')} left out`)}
 const notes=R.filter(r=>r.trig==='attack'&&!r.fill&&(!r.gtag||/mic/i.test(r.gtag)));if(notes.length){const lo=Math.min(...notes.map(r=>r.lo));
  const fx=[...new Set(R.filter(r=>r.gtag&&!r.fill&&!/mic/i.test(r.gtag)&&r.hi<lo).map(r=>r.gtag))];for(const t of fx){if(R.filter(r=>r.gtag===t&&!r.fill).every(r=>r.hi<lo)){R=R.filter(r=>r.gtag!==t);say(`effects group "${t}" left out`)}}}
 const DYN=['ppp','pp','p','mp','mf','f','ff','fff'],dg=[...new Set(R.filter(r=>r.trig==='attack'&&DYN.includes(r.gname.toLowerCase())).map(r=>r.gname))].sort((a,b)=>DYN.indexOf(a.toLowerCase())-DYN.indexOf(b.toLowerCase()));
 if(dg.length>1&&R.filter(r=>dg.includes(r.gname)).every(r=>r.lv<=1&&r.hv>=127)){const w=127/dg.length;R=R.map(r=>{const i=dg.indexOf(r.gname);return i<0?r:{...r,lv:Math.round(i*w)+1,hv:i===dg.length-1?127:Math.round((i+1)*w)}});say(`dynamics ${dg.join(' / ')} as velocity zones`)}
 const tuned=R.filter(r=>r.trig==='attack'&&r.lo>=21);if(tuned.length>=.9*R.filter(r=>r.trig==='attack').length){const low=R.filter(r=>r.hi<12);if(low.length&&low.length<R.length){R=R.filter(r=>r.hi>=12);say(`${low.length} noises on the lowest keys left out`)}}
 return R}
/* Chrome can't open AIFF (C&P Strings and Winds is all .aif): a WAV copy beside it, same rate and frames, so start/end points still fit */
function playable(f){if(!/\.aiff?$/i.test(f))return f;const w=f.replace(/\.aiff?$/i,'.wav');if(fs.existsSync(w)&&fs.statSync(w).size>44)return w;if(!FF)return f;
 const r=spawnSync(FF,['-v','quiet','-y','-i',f,'-c:a','pcm_s24le',w]);return r.status===0&&fs.existsSync(w)?w:f}
function build(lib,presetFile,packName){const regs=tidy(parseDs(presetFile).filter(r=>fs.existsSync(r.file)).map(r=>({...r,file:playable(r.file)})),path.basename(presetFile));if(!regs.length)return [];
 const many=fs.readdirSync(path.dirname(presetFile)).filter(f=>/\.dspreset$/i.test(f)).length>1,pn=path.basename(presetFile,'.dspreset');
 /* groups that are different sounds on the same keys, each with its own knob (Dobro Slide: slide, finger style, harmonics, chords):
    one instrument each. Round-robin groups, release groups and microphone groups without a knob stay together (Steinway). */
 const att=regs.filter(r=>r.trig==='attack'),gs=[...new Set(att.filter(r=>r.glabel&&!r.seq).map(r=>r.gi))];
 const overlap=(a,b)=>att.some(x=>x.gi===a&&att.some(y=>y.gi===b&&x.lo<=y.hi&&y.lo<=x.hi&&x.lv<=y.hv&&y.lv<=x.hv));
 const split=gs.length>1&&gs.every(g=>att.find(r=>r.gi===g).gknob!=null)&&gs.some(g=>att.find(r=>r.gi===g).gknob===0)&&gs.some((a,i)=>gs.slice(i+1).some(b=>overlap(a,b)));
 if(!split)return [writeSfz(lib,regs,packName,pn,many)];
 const out=[];for(const g of gs){const lab=att.find(r=>r.gi===g).glabel;if(/chord/i.test(lab))continue; /* whole chords on single keys don't fit a part that plays its own chords */
  const mine=regs.filter(r=>r.gi===g||(r.trig==='release'&&!gs.includes(r.gi))).map(r=>r.gi===g?{...r,vol:r.vol-r.gvol}:r); /* on its own, a group plays at full level: its knob starting at 0 only meant "off" in the combined preset */out.push(writeSfz(lib,mine,packName,lab,true))}
 return out}
function writeSfz(lib,regs,packName,pname0,many=true){
 const pname=pname0.replace(/[_-]+/g,' ').trim(),nice=niceOf(packName);
 const pn2=nice&&!nice.includes('%')?pname.replace(new RegExp('^('+nice.toLowerCase().split(/\W+/).filter(Boolean).join('|')+')\\b\\s*','i'),'').replace(new RegExp('^('+nice.toLowerCase().split(/\W+/).filter(Boolean).join('|')+')\\b\\s*','i'),'').replace(new RegExp('^('+nice.toLowerCase().split(/\W+/).filter(Boolean).join('|')+')\\b\\s*','i'),'')||pname:pname;
 const pn3=/cpstring/.test(slug(packName))?pname.replace(/^c[ _&]?p\s+/i,''):pname; /* "C&P Cello": the pack's name is in the brackets already */
 const name=(nice?.includes('%')?`${nice.replace('%',pn3.charAt(0).toUpperCase()+pn3.slice(1))} (Pianobook)`:nice?(many?`${nice} (${pn2.toLowerCase()}, Pianobook)`:`${nice} (Pianobook)`):(pname.toLowerCase().includes(packName.toLowerCase().slice(0,6))?pname:`${packName} – ${pname}`)+' (Pianobook)').replace(/\s+/g,' ').trim();
 const K=kindOf(name+' '+packName),mid=K.kind==='guitar'||K.kind==='steel'?[45,69]:[48,72];
 if(K.kind==='guitar'||K.kind==='steel')regs=retune(regs,name);
 /* loudness: the hard notes around the middle (the top velocity zone at each key) */
 const att=regs.filter(r=>r.trig==='attack'&&r.seq<=1&&!r.fill),near=att.filter(r=>r.pk>=mid[0]&&r.pk<=mid[1]),pool=near.length?near:att,top=new Map();
 for(const r of pool){const k=r.pk+':'+r.grp;if(!top.has(k)||r.hv>top.get(k).hv)top.set(k,r)}
 const ls=[...top.values()].slice(0,16).map(r=>{const l=loud(r.file,r.start);return l==null?null:l+r.vol}).filter(v=>v!=null);
 const L=ls.length?ls.reduce((a,b)=>a+b,0)/ls.length:REF,adj=Math.max(-24,Math.min(24,REF-L));
 const sfz=path.join(lib,slug(name)+'.sfz'),rel=f=>path.relative(lib,f).split(path.sep).join('/');
 const seqLen={};for(const r of regs)if(r.seq){const k=r.grp;seqLen[k]=Math.max(seqLen[k]||1,r.seq)}
 const lines=[`// ${name}: built on this computer by tools/local-instruments.mjs from the ${packName} pack (${pname0}). Not for sharing.`,'<control>','default_path=./','<global>',`volume=${adj.toFixed(1)}`,'ampeg_release=0.3'];
 for(const r of regs){const o=[`sample=${rel(r.file)}`,`lokey=${r.lo}`,`hikey=${r.hi}`,`pitch_keycenter=${r.pk}`,`lovel=${r.lv}`,`hivel=${r.hv}`];
  if(r.tune)o.push(`tune=${r.tune}`);if(Math.abs(r.vol)>.05)o.push(`volume=${r.vol.toFixed(1)}`);if(r.pan)o.push(`pan=${r.pan}`);if(r.vt!==100)o.push(`amp_veltrack=${r.vt}`);
  if(r.start)o.push(`offset=${r.start}`);if(r.end){const L=wavFrames(r.file);if(!L||r.end<L)o.push(`end=${r.end}`)}if(r.trig==='release')o.push('trigger=release');
  if(r.seq&&seqLen[r.grp]>1)o.push(`seq_length=${seqLen[r.grp]}`,`seq_position=${r.seq}`);
  if(r.att!=null)o.push(`ampeg_attack=${+r.att}`);if(r.dec!=null)o.push(`ampeg_decay=${+r.dec}`);if(r.sus!=null)o.push(`ampeg_sustain=${Math.round(100*+r.sus)}`);if(r.rel!=null)o.push(`ampeg_release=${+r.rel}`);
  if(r.loop&&r.loop.e>r.loop.s)o.push('loop_mode=loop_continuous',`loop_start=${r.loop.s}`,`loop_end=${r.loop.e}`);
  lines.push('<region> '+o.join(' '))}
 fs.writeFileSync(sfz,lines.join('\n')+'\n');
 const ks=att.map(r=>r.pk);const was=[...(WAS[name]||[]),...(/cpstring/.test(slug(packName))?['C&P ','C P '].map(x=>x+name):[])];return {name,...(was.length?{was}:{}),kind:K.kind,slots:K.slots,sfz:'local-samples/pianobook/'+path.relative(OUT,sfz).split(path.sep).join('/'),
  lo:Math.min(...att.map(r=>r.lo)),hi:Math.max(...att.map(r=>r.hi)),keys:[...new Set(ks)].length,layers:new Set(att.map(r=>r.hv)).size,loud:+L.toFixed(1),adj:+adj.toFixed(1),from:packName}}

if(!fs.existsSync(SRC)){console.error('No folder '+SRC);process.exit(1)}
if(!FF)log('! ffmpeg not found: levels are not measured (every instrument gets the same volume)');
fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync(path.dirname(LIST),{recursive:true});
const items=[],old=MISSING?JSON.parse(fs.readFileSync(LIST,'utf8')):[],want=new Set(old.filter(it=>!fs.existsSync(path.join(ROOT,'public',it.sfz))).map(it=>it.sfz.split('/')[2]));if(MISSING)log(want.size?'Missing: '+[...want].join(', '):'Nothing is missing');
const ents=fs.readdirSync(SRC,{withFileTypes:true}),zips=new Set(ents.filter(e=>e.isFile()&&/\.(zip|dslibrary)$/i.test(e.name)).map(e=>slug(e.name.replace(/\.(zip|dslibrary)$/i,''))));
for(const e of ents){const p=path.join(SRC,e.name);let packName,lib;if(MISSING&&!want.has(slug((e.isFile()?e.name.replace(/\.(zip|dslibrary)$/i,'').replace(/[_-]+/g,' ').trim():e.name))))continue;if(e.isDirectory()&&zips.has(slug(e.name)))continue; /* already unpacked by hand: the zip is used */
 if(e.isFile()&&/\.(zip|dslibrary)$/i.test(e.name)){packName=e.name.replace(/\.(zip|dslibrary)$/i,'').replace(/[_-]+/g,' ').trim();lib=path.join(OUT,slug(packName));log(`Unpacking ${e.name}…`);try{log(`  ${unzipTo(p,lib)} files`)}catch(x){log('  could not open: '+x.message);continue}}
 else if(e.isDirectory()){packName=e.name;lib=path.join(OUT,slug(packName));log(`Copying ${e.name}…`);fs.cpSync(p,lib,{recursive:true});for(const f of walk(lib))if(/\.dslibrary$/i.test(f)){unzipTo(f,f.replace(/\.dslibrary$/i,''));fs.rmSync(f)}}
 else continue;
 sanitizeTree(lib);const presets=walk(lib).filter(f=>/\.dspreset$/i.test(f));if(!presets.length){const got=buildByNames(lib,packName);got.forEach(it=>{items.push(it);log(`  ✓ ${it.name}: ${it.keys} keys, ${it.lo}-${it.hi}, level ${it.loud} dB -> ${it.adj>0?'+':''}${it.adj} dB, lists: ${it.slots.join(', ')}`)});if(!got.length)log('  no .dspreset and no note names in the file names: nothing built');continue}
 for(const pr of presets){try{const got=build(lib,pr,packName);for(const it of got){items.push(it);log(`  ✓ ${it.name}: ${it.keys} keys, ${it.layers} strengths, ${it.lo}-${it.hi}, level ${it.loud} dB -> ${it.adj>0?'+':''}${it.adj} dB, lists: ${it.slots.join(', ')}`)}if(!got.length)log(`  - ${path.basename(pr)}: no samples found`)}catch(x){log(`  ! ${path.basename(pr)}: ${x.message}`)}}}
if(MISSING){const m=new Map(items.map(it=>[it.name,it]));items.splice(0,items.length,...old.map(it=>m.get(it.name)||it))}
if(!MISSING||JSON.stringify(items)!==JSON.stringify(old))fs.writeFileSync(LIST,JSON.stringify(items,null,1));
await remover(ROOT).again(); /* an instrument removed in Tools > All instruments stays removed: its files are set aside again */
log(`\n${items.length} instruments listed in src/local/pianobook.json. Reload Pulse 16 to see them (names end in "(Pianobook)").`);
