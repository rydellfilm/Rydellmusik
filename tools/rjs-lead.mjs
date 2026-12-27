// Builds the "real legato" lead guitar (src/rjslead.js) from RJS Classic Electric (Pianobook, Risto Sipola), ON THIS COMPUTER ONLY:
// the pack is free to play but may not be passed on, so the samples go to public/local-samples/rjslead and the map to src/local/rjslead.json,
// both ignored by git. Usage (from the app folder):  node tools/rjs-lead.mjs [unzipped pack folder]
//   default: %USERPROFILE%\pianobook-raw\rjs-classic-electric
// Uses the Decent Sampler preset's own zones: 'normal' (picked, with the player's vibrato), the four recorded legato transitions
// (semitone/wholetone up/down, with the preset's start points so only the change of note plays) and 'slide up'.
// With ffmpeg each sample is cut to 5 s after its start point and stored as mono Opus (decoded at 32 kHz in the app, memory), otherwise copied as WAV.
import fs from 'fs';import path from 'path';import os from 'os';import {spawnSync} from 'child_process';import {fileURLToPath} from 'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const SRC=path.resolve(process.argv[2]||path.join(os.homedir(),'pianobook-raw','rjs-classic-electric'));
const OUT=path.join(ROOT,'public','local-samples','rjslead'),MAP=path.join(ROOT,'src','local','rjslead.json');
const FF=[process.env.FFMPEG,'ffmpeg',path.join(os.homedir(),'pulse16-stems-hq','ffbin','ffmpeg.exe')].filter(Boolean).find(f=>{try{return spawnSync(f,['-version']).status===0}catch(e){return false}});
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const files=walk(SRC),pre=files.find(f=>/Classic Electric \(DS\)\.dspreset$/i.test(f));
if(!pre){console.error('No "Classic Electric (DS).dspreset" under '+SRC);process.exit(1)}
const base=files.find(f=>/[\\/]RJS Classic Electric Samples[\\/]/.test(f)).replace(/RJS Classic Electric Samples[\\/].*$/,'');
const xml=fs.readFileSync(pre,'utf8'),attr=(s,k)=>{const m=s.match(new RegExp('\\b'+k+'="([^"]*)"'));return m?m[1]:null};
const G={};for(const gm of xml.matchAll(/<group\b([^>]*)>([\s\S]*?)<\/group>/g)){const name=attr(gm[1],'name');G[name]=[...gm[2].matchAll(/<sample\b([^>]*)\/?>/g)].map(x=>x[1])}
const WANT={normal:'normal','semitone up':'1','semitone down':'-1','wholetone up':'2','wholetone down':'-2','slide up':'slide'};
/* 24/16-bit PCM WAV peak, to set one level for the whole guitar (every note keeps its recorded level) */
function peak(f){const b=fs.readFileSync(f);let p=12,fmt=null,pk=0;while(p+8<=b.length){const id=b.toString('ascii',p,p+4),n=b.readUInt32LE(p+4);if(id==='fmt ')fmt={bits:b.readUInt16LE(p+22),ch:b.readUInt16LE(p+10)};
  if(id==='data'&&fmt){const by=fmt.bits/8,end=Math.min(b.length,p+8+n);for(let i=p+8;i+by<=end;i+=by*fmt.ch){const v=by===3?(b.readIntLE(i,3)/8388608):by===2?b.readInt16LE(i)/32768:b.readFloatLE(i);if(Math.abs(v)>pk)pk=Math.abs(v)}break}p+=8+n+(n&1)}return pk}
fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync(path.dirname(MAP),{recursive:true});
const map={sr:48000,normal:[],leg:{},slide:[]};let n=0;const pks=[];
for(const [g,key] of Object.entries(WANT)){const list=[];
 for(const a of G[g]||[]){const rel=attr(a,'path').replace(/\\/g,'/'),src=path.join(base,rel);if(!fs.existsSync(src)){console.warn('missing',rel);continue}
  const start=+(attr(a,'start')||0),name=rel.split('/').slice(-2).join('_').replace(/\.wav$/i,'')+(FF?'.ogg':'.wav'),dst=path.join(OUT,name);
  if(!fs.existsSync(dst)){if(FF){const r=spawnSync(FF,['-v','error','-y','-i',src,'-t',String(start/48000+5),'-ac','1','-ar','48000','-c:a','libopus','-b:a','128k',dst]);if(r.status!==0){console.warn('ffmpeg failed',rel);continue}}else fs.copyFileSync(src,dst)}
  const s={f:name,root:+attr(a,'rootNote'),lo:+attr(a,'loNote'),hi:+attr(a,'hiNote'),lv:+(attr(a,'loVel')||1),hv:+(attr(a,'hiVel')||127),start,vol:parseFloat(attr(a,'volume')||'0'),tune:Math.round(parseFloat(attr(a,'tuning')||'0')*100)};
  if(g==='normal'&&s.lv>=86&&s.root>=57&&s.root<=72)pks.push(peak(src));list.push(s);n++}
 if(key==='normal')map.normal=list;else if(key==='slide')map.slide=list;else map.leg[key]=list}
pks.sort((a,b)=>a-b);const med=pks[pks.length>>1]||.5;map.gain=+(.33/med).toFixed(3); /* the hardest notes around the middle reach the amp at about the level the approved clip used */
fs.writeFileSync(MAP,JSON.stringify(map));
console.log(`${n} samples (${map.normal.length} picked, legato ${Object.values(map.leg).map(l=>l.length).join('/')}, ${map.slide.length} slides) in public/local-samples/rjslead; median hard peak ${med.toFixed(3)} -> gain ${map.gain}. Map: src/local/rjslead.json. Reload Pulse 16.`);
