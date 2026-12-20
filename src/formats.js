// More song file formats for "Load MIDI or sheet music" (src/song.js).
// Every reader returns {name,bpm,parts:[{name,program,drum,notes:[{t,d,m,v}]}]} with times in seconds,
// the same shape as fromMidi/fromXml in song.js. The big libraries load only when such a file is opened.
//  - .mxl  compressed MusicXML (zip) -> unzipped here, read by the app's own MusicXML reader
//  - .mscz/.mscx MuseScore -> own reader below
//  - .abc  ABC notation -> abcjs makes MIDI
//  - .gp .gp3 .gp4 .gp5 .gpx Guitar Pro, .capx Capella -> alphaTab
//  - .kar karaoke MIDI and .rmi RIFF MIDI -> plain MIDI

// ---------- zip (stored or deflate) ----------
export async function unzip(buf){
 const b=new Uint8Array(buf),dv=new DataView(b.buffer,b.byteOffset,b.byteLength),files={};
 let e=b.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;
 if(e<0)throw new Error('not zip');
 let n=dv.getUint16(e+10,true),p=dv.getUint32(e+16,true);const dec=new TextDecoder();
 while(n--){
  if(dv.getUint32(p,true)!==0x02014b50)break;
  const meth=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
  const name=dec.decode(b.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
  const ds=off+30+dv.getUint16(off+26,true)+dv.getUint16(off+28,true),raw=b.subarray(ds,ds+csz);
  files[name]=meth===0?()=>Promise.resolve(raw):meth===8?()=>new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(x=>new Uint8Array(x)):null;
 }
 return files;
}
const txt=u=>{if(u[0]===0xef&&u[1]===0xbb&&u[2]===0xbf)u=u.subarray(3);
 if((u[0]===0xff&&u[1]===0xfe)||(u[0]===0xfe&&u[1]===0xff))return new TextDecoder(u[0]===0xff?'utf-16le':'utf-16be').decode(u.subarray(2));
 return new TextDecoder().decode(u)};

// the score file inside a .mxl (META-INF/container.xml names it) or a .mscz
export async function fromZip(buf){
 const z=await unzip(buf),names=Object.keys(z).filter(k=>z[k]);
 const msc=names.find(k=>/\.mscx$/i.test(k)&&!/^\.?Excerpts\//i.test(k))||names.find(k=>/\.mscx$/i.test(k));
 if(msc)return {kind:'mscx',text:txt(await z[msc]())};
 let root=null;
 if(z['META-INF/container.xml']){const c=txt(await z['META-INF/container.xml']());root=/full-path="([^"]+)"/.exec(c)?.[1]}
 root=root&&z[root]?root:names.find(k=>/\.(musicxml|xml)$/i.test(k)&&!k.startsWith('META-INF/'));
 if(!root)throw new Error('no score in zip');
 return {kind:'musicxml',text:txt(await z[root]())};
}

// ---------- tempo map helper: positions in quarter notes -> seconds ----------
function tempoMap(changes){ // changes: [{q,bpm}]
 const c=[...changes].sort((a,b)=>a.q-b.q);if(!c.length||c[0].q>0)c.unshift({q:0,bpm:c[0]?.bpm||120});
 let s=0;c.forEach((x,i)=>{x.s=s;if(c[i+1])s+=(c[i+1].q-x.q)*60/x.bpm});
 return q=>{let i=c.length-1;while(i>0&&c[i].q>q)i--;return c[i].s+(q-c[i].q)*60/c[i].bpm};
}

// ---------- MuseScore .mscx (versions 2, 3 and 4) ----------
const DUR={long:16,breve:8,whole:4,half:2,quarter:1,eighth:.5,'16th':.25,'32nd':.125,'64th':.0625,'128th':.03125,'256th':.015625};
const frac=s=>{const [a,b]=String(s||'').split('/').map(Number);return b?a/b*4:0}; // "3/4" -> quarters
export function fromMscx(text){
 const doc=new DOMParser().parseFromString(text,'application/xml');
 const sc=doc.querySelector('museScore > Score')||doc.querySelector('Score');
 if(doc.querySelector('parsererror')||!sc)throw new Error('not musescore');
 const kids=(el,tag)=>[...el.children].filter(c=>c.tagName===tag);
 const val=(el,tag)=>kids(el,tag)[0]?.textContent;
 // parts own staves (MuseScore keeps the notes in the Score's Staff elements, matched by id)
 const staffPart={},partInfo=[];
 kids(sc,'Part').forEach((pt,pi)=>{
  const ins=pt.querySelector('Instrument');
  const name=val(pt,'trackName')||ins?.querySelector('longName')?.textContent||ins?.querySelector('trackName')?.textContent||'Part '+(pi+1);
  const prog=+(ins?.querySelector('Channel program')?.getAttribute('value')||0);
  const drum=ins?.querySelector('useDrumset')?.textContent==='1'||!!pt.querySelector('StaffType[group="percussion"]');
  partInfo.push({name:name.trim(),program:prog,drum,notes:[]});
  kids(pt,'Staff').forEach(st=>{staffPart[st.getAttribute('id')]=pi});
 });
 const tempos=[];let first=true,qpb=0;const DIV=+(val(sc,'Division')||480);
 const raw=[]; // notes in quarters, per part
 kids(sc,'Staff').forEach((st,si)=>{
  const pi=staffPart[st.getAttribute('id')]??Math.min(si,partInfo.length-1);
  if(pi<0||!partInfo[pi])return;
  let mStart=0,sigLen=4;
  kids(st,'Measure').forEach(meas=>{
   const tsig=meas.querySelector('TimeSig');if(tsig){const n=+val(tsig,'sigN'),d=+val(tsig,'sigD');if(n&&d){sigLen=n*4/d;if(!qpb)qpb=sigLen}}
   let mLen=meas.getAttribute('len')?frac(meas.getAttribute('len')):sigLen,longest=0;
   const voices=kids(meas,'voice');
   (voices.length?voices:[meas]).forEach(vc=>{
    let pos=0;const tup=[];const tupDefs={};
    const walk=list=>{for(const el of list){
     const tag=el.tagName;
     if(tag==='Tempo'){const t=+val(el,'tempo');if(t&&first)tempos.push({q:mStart+pos,bpm:t*60})}
     else if(tag==='location'){const f=val(el,'fractions');if(f)pos+=frac(f)}
     else if(tag==='tick'){pos=+el.textContent/DIV-mStart} // MuseScore 2 absolute ticks
     else if(tag==='Tuplet'){
      const nn=+val(el,'normalNotes')||1,an=+val(el,'actualNotes')||1;
      if(el.getAttribute('id')!=null&&!el.querySelector('Chord,Rest'))tupDefs[el.getAttribute('id')]=nn/an; // MuseScore 2 definition
      else if(el.querySelector('Chord,Rest')){tup.push(nn/an);walk([...el.children]);tup.pop()} // nested form
      else tup.push(nn/an); // MuseScore 3/4 start marker, ended by endTuplet
     }
     else if(tag==='endTuplet')tup.pop();
     else if(tag==='Chord'||tag==='Rest'){
      const dt=val(el,'durationType');
      let d=dt==='measure'?(frac(val(el,'duration'))||mLen):(DUR[dt]||0);
      const dots=+(val(el,'dots')||0);let add=d;for(let i=0;i<dots;i++){add/=2;d+=add}
      const tref=val(el,'Tuplet');let r=tup.reduce((a,b)=>a*b,1);if(tref!=null&&tupDefs[tref])r*=tupDefs[tref];
      d*=r;
      const grace=[...el.children].some(c=>/^(acciaccatura|appoggiatura|grace\d+|grace\d+after)$/.test(c.tagName));
      if(grace)continue;
      if(tag==='Chord')kids(el,'Note').forEach(nt=>{
       const m=+val(nt,'pitch');if(!isFinite(m))return;
       const tieStart=!!nt.querySelector('Spanner[type="Tie"] > next')||kids(nt,'Tie').length>0;
       const velo=+(val(nt,'velocity')||0);
       raw.push({pi,q:mStart+pos,d,m,v:velo>0&&val(nt,'veloType')==='user'?velo/127:.75,tie:tieStart,st:si});
      });
      pos+=d;
     }
    }};
    walk([...vc.children]);
    longest=Math.max(longest,pos);
   });
   if(!meas.getAttribute('len')&&longest>mLen+1e-6&&!voices.length)mLen=longest;
   mStart+=mLen;
  });
  first=false;
 });
 // join tied notes, then convert quarters to seconds
 raw.sort((a,b)=>a.st-b.st||a.q-b.q);const open={};const joined=[];
 raw.forEach(n=>{const k=n.st+':'+n.m,o=open[k];
  if(o&&Math.abs(o.q+o.d-n.q)<1e-3){o.d+=n.d;if(!n.tie)delete open[k];return}
  joined.push(n);if(n.tie)open[k]=n;else delete open[k]});
 const sec=tempoMap(tempos.length?tempos:[{q:0,bpm:120}]);
 joined.forEach(n=>{const t=sec(n.q);partInfo[n.pi].notes.push({t,d:Math.max(.05,sec(n.q+n.d)-t),m:n.m,v:n.v})});
 const title=[...sc.querySelectorAll('metaTag')].find(x=>x.getAttribute('name')==='workTitle')?.textContent||
  sc.querySelector('VBox Text text')?.textContent||'';
 return {name:title.trim(),qpb:qpb||4,bpm:Math.round(tempos.sort((a,b)=>a.q-b.q)[0]?.bpm||120),parts:partInfo.filter(p=>p.notes.length)};
}

// ---------- ABC notation (abcjs writes MIDI, read by the MIDI reader) ----------
export async function abcToMidi(text){
 const mod=await import('abcjs');const A=mod.default||mod;
 const r=A.synth.getMidiFile(text,{midiOutputType:'binary'});
 const m=Array.isArray(r)?r[0]:r;if(!m||!m.length)throw new Error('not abc');
 return m;
}

// ---------- Guitar Pro / Capella via alphaTab ----------
export async function fromAlphaTab(buf){
 const at=await import('@coderline/alphatab/core');
 const set=new at.Settings();set.core.logLevel=at.LogLevel.None;
 const score=at.importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(buf),set);
 const ev=[],tempos=[];const Q=960;
 const h={addTickShift(){},addTimeSignature(){},addRest(){},addMetronome(){},addControlChange(){},addProgramChange(){},addBend(){},addNoteBend(){},finishTrack(){},
  addNote(tr,st,len,key,vel){ev.push({tr,q:st/Q,d:len/Q,m:key,v:Math.max(.1,Math.min(1,vel/127))})},
  addTempo(t,b){tempos.push({q:t/Q,bpm:b})}};
 new at.midi.MidiFileGenerator(score,set,h).generate();
 const sec=tempoMap(tempos.length?tempos:[{q:0,bpm:score.tempo||120}]);
 const parts=score.tracks.map(t=>({name:(t.name||t.shortName||'Track').trim(),program:t.playbackInfo?.program||0,drum:t.staves.some(s=>s.isPercussion)||t.playbackInfo?.primaryChannel===9,notes:[]}));
 ev.forEach(n=>{const p=parts[n.tr];if(!p)return;const t=sec(n.q);p.notes.push({t,d:Math.max(.05,sec(n.q+n.d)-t),m:n.m,v:n.v})});
 const mb=score.masterBars?.[0];
 return {name:score.title||'',qpb:mb?.timeSignatureNumerator&&mb?.timeSignatureDenominator?mb.timeSignatureNumerator*4/mb.timeSignatureDenominator:4,bpm:Math.round(tempos[0]?.bpm||score.tempo||120),parts:parts.filter(p=>p.notes.length)};
}

// ---------- RIFF MIDI (.rmi) and anything with a MIDI header inside ----------
export function midiBytes(buf){
 const b=new Uint8Array(buf);
 for(let i=0;i<Math.min(b.length-4,4096);i++)if(b[i]===0x4d&&b[i+1]===0x54&&b[i+2]===0x68&&b[i+3]===0x64)return i?b.slice(i):b;
 return null;
}

// What kind of file is this? Looks at the bytes first, then the file name.
export function sniff(buf,name){
 const b=new Uint8Array(buf.slice?buf.slice(0,64):buf),s=new TextDecoder('latin1').decode(b),ext=(/\.([^.]+)$/.exec(name||'')?.[1]||'').toLowerCase();
 if(s.startsWith('MThd')||(s.startsWith('RIFF')&&s.includes('RMID')))return 'midi';
 if(/FICHIER GUITAR PRO|^.?CLIPBOARD/.test(s)||s.startsWith('BCF')||/^(gp|gp3|gp4|gp5|gpx|gp7|gp8|capx)$/.test(ext))return 'alphatab';
 if(s.startsWith('PK'))return 'zip';
 if(/^(abc)$/.test(ext))return 'abc';
 if(/^(mscx|mscz)$/.test(ext))return ext==='mscz'?'zip':'text';
 if(/^(mid|midi|kar|rmi|smf)$/.test(ext))return 'midi';
 return 'text';
}
