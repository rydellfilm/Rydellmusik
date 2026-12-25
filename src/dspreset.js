// Decent Sampler instruments (.dspreset), the format Pianobook and many free libraries use.
// A .dspreset is XML: <DecentSampler><groups><group><sample path rootNote loNote hiNote loVel hiVel .../>.
// Attributes set on <groups> and <group> apply to every sample inside, the sample's own win.
// parseDspreset gives the same region list as parseSfz in sfz.js, so the sampler can open either.
// Also reads zip files (a Pianobook download, or a .dslibrary, which is a zip) straight from disk, part by part.
const NOTE={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
const key=v=>{if(v==null||v==='')return null;if(/^-?\d+(\.\d+)?$/.test(v))return Math.round(+v);const m=String(v).toLowerCase().match(/^([a-g])(#|b)?(-?\d)$/);return m?12*(+m[3]+2)+NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0):null}; /* names: Decent Sampler counts C3 = 60 */
const db=v=>{if(v==null||v==='')return 0;const s=String(v).trim();if(/db$/i.test(s))return parseFloat(s)||0;const x=parseFloat(s);return isFinite(x)?20*Math.log10(Math.max(1e-4,x)):0}; /* "3dB" or linear 0..1 */
const join=(a,b)=>{b=b.replace(/\\/g,'/');if(b.startsWith('/'))return b.slice(1);const o=[];for(const x of (a+b).split('/')){if(x==='..')o.pop();else if(x!=='.'&&x!=='')o.push(x)}return o.join('/')};

export async function parseDspreset(path,read){
 const txt=await read(path),dir=path.slice(0,path.lastIndexOf('/')+1);
 const doc=new DOMParser().parseFromString(txt.replace(/^\uFEFF/,''),'application/xml');
 if(doc.getElementsByTagName('parsererror').length)throw new Error('the file is not valid XML');
 const A=el=>{const o={};if(el)for(const a of el.attributes)o[a.name]=a.value;return o};
 const regions=[];
 for(const gs of doc.getElementsByTagName('groups')){const G=A(gs);
  for(const g of gs.getElementsByTagName('group')){const P=A(g);if(P.enabled==='false')continue;
   for(const s of g.getElementsByTagName('sample')){const S=A(s);if(!S.path)continue;const r={...G,...P,...S};
    const pk=key(r.rootNote)??60,trig=(r.trigger||'attack').toLowerCase();
    regions.push({url:join(dir,S.path),pk,lo:key(r.loNote)??0,hi:key(r.hiNote)??127,lv:+(r.loVel??0)||1,hv:+(r.hiVel??127),
     tune:100*((+(S.tuning??0)||0)+(+(P.groupTuning??P.tuning??0)||0)+(+(G.globalTuning??0)||0)),
     vol:db(G.globalVolume??G.volume)+db(P.groupVolume??P.volume)+db(S.volume),
     offset:+(r.start??0)||0,end:r.end!=null?+r.end:null,
     trigger:trig==='first'||trig==='legato'||trig==='continuous'?'attack':trig,
     seqPos:+(r.seqPosition??1)||1,seqLen:+(r.seqLength??0)||1,lr:0,hr:1,
     att:+(r.ampEnvAttack??r.attack??0)||0,rel:+(r.ampEnvRelease??r.release??.03),
     loop:r.loopEnabled==='true'&&r.loopStart!=null?{s:+r.loopStart,e:+(r.loopEnd??0)}:null,
     group:P.name||null})}}}
 /* microphone groups (close / room ...) play the same notes: keep the first group of each note and strength,
    so one take per note is used instead of a mix of microphones */
 return regions;
}

/* ---- zip, read from disk part by part (a piano library can be gigabytes) ---- */
async function bytes(blob,a,n){return new DataView(await blob.slice(a,a+n).arrayBuffer())}
export async function readZip(blob){
 const tail=Math.min(blob.size,65557),T=await bytes(blob,blob.size-tail,tail);let e=-1;
 for(let i=tail-22;i>=0;i--)if(T.getUint32(i,true)===0x06054b50){e=i;break}
 if(e<0)throw new Error('not a zip file');
 let n=T.getUint16(e+10,true),cdSize=T.getUint32(e+12,true),cdOff=T.getUint32(e+16,true);
 if(cdOff===0xffffffff||n===0xffff){ /* zip64 */const L=e-20;if(L>=0&&T.getUint32(L,true)===0x07064b50){const z=Number(T.getBigUint64(L+8,true)),Z=await bytes(blob,z,56);n=Number(Z.getBigUint64(32,true));cdSize=Number(Z.getBigUint64(40,true));cdOff=Number(Z.getBigUint64(48,true))}}
 const C=await bytes(blob,cdOff,cdSize),dec=new TextDecoder(),out={};let p=0;
 for(let k=0;k<n&&p+46<=C.byteLength;k++){if(C.getUint32(p,true)!==0x02014b50)break;
  const meth=C.getUint16(p+10,true);let csz=C.getUint32(p+20,true),usz=C.getUint32(p+24,true);const fl=C.getUint16(p+28,true),xl=C.getUint16(p+30,true),cl=C.getUint16(p+32,true);let loc=C.getUint32(p+42,true);
  const name=dec.decode(new Uint8Array(C.buffer,C.byteOffset+p+46,fl));
  let x=p+46+fl;const xe=x+xl;while(x+4<=xe){const id=C.getUint16(x,true),sz=C.getUint16(x+2,true);if(id===1){let q=x+4;if(usz===0xffffffff){usz=Number(C.getBigUint64(q,true));q+=8}if(csz===0xffffffff){csz=Number(C.getBigUint64(q,true));q+=8}if(loc===0xffffffff){loc=Number(C.getBigUint64(q,true))}}x+=4+sz}
  p=xe+cl;if(name.endsWith('/'))continue;
  const entry={name,size:usz,async blob(){const H=await bytes(blob,loc,30),start=loc+30+H.getUint16(26,true)+H.getUint16(28,true),raw=blob.slice(start,start+csz);
    if(meth===0)return raw;if(meth!==8)throw new Error('unsupported zip compression in '+name);
    return new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob()},
   async text(){return (await this.blob()).text()},async arrayBuffer(){return (await this.blob()).arrayBuffer()}};
  out[name]=entry}
 return out;
}
/* every file of a zip, with a .dslibrary inside it opened too (Pianobook zips often hold one) */
export async function zipFiles(blob,prefix=''){const z=await readZip(blob),all={};
 for(const [n,f] of Object.entries(z)){if(/\.dslibrary$/i.test(n)){try{Object.assign(all,await zipFiles(await f.blob(),prefix+n.replace(/\.dslibrary$/i,'')+'/'))}catch(e){}}else if(!/(^|\/)(__MACOSX|\.)/.test(n))all[prefix+n]=f}
 return all}
