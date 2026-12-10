// A small SFZ player for full sample libraries kept on this computer (public/local-samples).
// Reads the opcodes these libraries use: #define, #include, <control> default_path, <global>/<master>/<group>/<region>
// inheritance, key and velocity ranges, round robins (seq_length/seq_position and lorand/hirand), tune, transpose,
// volume, amp_veltrack, ampeg attack/decay/sustain/release, offset, loops and release triggers.
const NOTE={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
const toKey=v=>{if(v==null)return null;if(/^-?\d+$/.test(v))return +v;const m=String(v).toLowerCase().match(/^([a-g])(#|b)?(-?\d)$/);return m?12*(+m[3]+1)+NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0):null};
const join=(a,b)=>{if(/^[a-z]+:/i.test(b)||b.startsWith('/'))return b;const p=(a+b).split('/'),o=[];for(const x of p){if(x==='..')o.pop();else if(x!=='.')o.push(x)}return o.join('/')};
const encPath=p=>p.split('/').map((s,i)=>i===0&&/^[a-z]+:$/i.test(s)?s:encodeURIComponent(s)).join('/');

async function readText(url){const r=await fetch(encPath(url));if(!r.ok)throw new Error('sfz not found: '+url);return r.text()}

// expand #include and #define into one text, relative to the file that includes it
async function expand(url,defs={},depth=0){
 let txt=await readText(url);const dir=url.slice(0,url.lastIndexOf('/')+1);
 txt=txt.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:])\/\/.*$/gm,'$1');
 const out=[];
 for(const line of txt.split(/\r?\n/)){
  let l=line;const d=l.match(/^\s*#define\s+(\$\w+)\s+(.*)$/);if(d){defs[d[1]]=d[2].trim();continue}
  for(const [k,v] of Object.entries(defs))l=l.split(k).join(v);
  const inc=l.match(/^\s*#include\s+"([^"]+)"/);
  if(inc&&depth<8){out.push(await expand(join(dir,inc[1]),defs,depth+1));continue}
  out.push(l)}
 return out.join('\n');
}

// opcodes: key=value where a value may contain spaces (sample paths), up to the next key=
function opcodes(s){const o={},re=/([A-Za-z0-9_]+)=/g;let m,last=null,lastEnd=0;
 while((m=re.exec(s))){if(last)o[last]=s.slice(lastEnd,m.index).trim();last=m[1];lastEnd=re.lastIndex}
 if(last)o[last]=s.slice(lastEnd).trim();return o}

export async function parseSfz(url,ccOver={}){
 const text=await expand(url),dir=url.slice(0,url.lastIndexOf('/')+1);
 const parts=text.split(/<(control|global|master|group|region|curve|effect)>/);
 let control={},global={},master={},group={};const regions=[];
 for(let i=1;i<parts.length;i+=2){const hdr=parts[i],o=opcodes(parts[i+1]||'');
  if(hdr==='control'){control={...control,...o}}
  else if(hdr==='global'){global=o;master={};group={}}
  else if(hdr==='master'){master=o;group={}}
  else if(hdr==='group'){group=o}
  else if(hdr==='region'){const r={...global,...master,...group,...o};if(!r.sample)continue;
   const cc=n=>+(ccOver[n]??control['set_cc'+n]??0)/127,mod=(k,base)=>{if(k==='tune'&&Object.keys(r).some(x=>x.startsWith('tune_curvecc')))return 0; /* a curved tuning knob sits at its centre: in tune */let v=r[k]!=null?+r[k]:base;for(const [kk,amt] of Object.entries(r)){const mm=kk.match(new RegExp('^'+k+'_oncc(\\d+)$'));if(mm)v+=(+amt)*cc(mm[1])}return v}; /* CC-driven defaults, at the values the instrument sets with set_cc */
   const base=join(dir,(control.default_path||'').replace(/\\/g,'/'));
   const key=toKey(r.key),pk=toKey(r.pitch_keycenter)??key??60;
   regions.push({
    url:join(base,r.sample.replace(/\\/g,'/')),
    lo:toKey(r.lokey)??key??0,hi:toKey(r.hikey)??key??127,pk,
    lv:+(r.lovel??1),hv:+(r.hivel??127),
    seqLen:+(r.seq_length??1),seqPos:+(r.seq_position??1),lr:+(r.lorand??0),hr:+(r.hirand??1),
    tune:mod('tune',0)+100*(+(r.transpose??0)),track:+(r.pitch_keytrack??100),
    vol:mod('volume',0)+20*Math.log10(Math.max(.001,mod('amplitude',Object.keys(r).some(k=>/^amplitude_oncc/.test(k))?0:100)/100)),veltrack:+(r.amp_veltrack??100),
    att:+(r.ampeg_attack??0),dec:+(r.ampeg_decay??0),sus:+(r.ampeg_sustain??100),rel:+(r.ampeg_release??.03),
    offset:+(r.offset??0),trigger:r.trigger||'attack',
    loop:/loop_(continuous|sustain)/.test(r.loop_mode||r.loopmode||'')&&r.loop_start!=null?{s:+r.loop_start,e:+r.loop_end}:null,
    group:r.group!=null?+r.group:null,offBy:r.off_by!=null?+r.off_by:null,
    pan:mod('pan',0),hold:mod('ampeg_hold',0)})}}
 return regions;
}

export function createSfzPlayer({ctx,dest}){
 const LIB={},BUF={};
 async function buf(url){if(BUF[url])return BUF[url];BUF[url]=(async()=>{for(let k=0;k<3;k++){try{const r=await fetch(encPath(url));if(r.ok)return await ctx().decodeAudioData(await r.arrayBuffer())}catch(e){}await new Promise(z=>setTimeout(z,600))}return null})();return BUF[url]}
 // load an instrument: parse it, then fetch only the samples needed (o.keys = MIDI notes to preload, o.rr = most round robins kept).
 // Big libraries stay on disk; anything else is fetched the first time it is played.
 function load(url,o={},status=()=>{}){if(LIB[url])return LIB[url];const I=LIB[url]={ready:false,regions:[],seq:{},failed:false,active:[]};
  (async()=>{try{let regs=await parseSfz(url,o.cc||{});
    if(o.rr){regs=regs.filter(r=>(r.seqLen<=1||r.seqPos<=o.rr)&&(r.hr-r.lr>=.999||r.lr<o.rr*(r.hr-r.lr)-1e-6))}
    I.regions=regs;I.ready=regs.length>0;I.failed=!I.ready;
    const want=o.keys?regs.filter(r=>o.keys.some(k=>k>=r.lo&&k<=r.hi)):regs;let n=0,i=0;const urls=[...new Set(want.map(r=>r.url))];
    await Promise.all(Array.from({length:Math.min(8,urls.length)},async()=>{while(i<urls.length){const u=urls[i++];await buf(u);n++;status(n,urls.length)}}));
    for(const r of regs)if(BUF[r.url])r.buf=await BUF[r.url]}
   catch(e){I.failed=true;console.warn('sfz',url,e.message)}})();
  return I}
 function ensure(r){if(r.buf||r.loading)return;r.loading=buf(r.url).then(b=>{r.buf=b})}
 function pick(I,m,vel,trigger){const cand=I.regions.filter(r=>r.trigger===trigger&&m>=r.lo&&m<=r.hi&&vel>=r.lv&&vel<=r.hv);if(!cand.length)return [];
  const key=`${m}:${trigger}`,c=(I.seq[key]=(I.seq[key]||0)+1),rnd=Math.random();
  let rs=cand.filter(r=>(r.seqLen<=1||((c-1)%r.seqLen)+1===r.seqPos)&&rnd>=r.lr&&rnd<r.hr);if(!rs.length)rs=[cand[0]];
  rs.forEach(ensure);const ok=rs.filter(r=>r.buf);if(ok.length)return ok;const any=cand.find(r=>r.buf);return any?[any]:[]} /* not on hand yet: fetch it, and use a loaded take of the same note meanwhile */
 function voice(r,t,m,vel,dur,out,gainMul){const ac=ctx(),s=ac.createBufferSource(),g=ac.createGain();s.buffer=r.buf;
  s.detune.value=(m-r.pk)*r.track+r.tune;
  if(r.loop&&r.loop.e>r.loop.s){s.loop=true;s.loopStart=r.loop.s/r.buf.sampleRate;s.loopEnd=r.loop.e/r.buf.sampleRate}
  const vn=vel/127,velGain=1-(r.veltrack/100)*(1-vn*vn),peak=10**(r.vol/20)*velGain*gainMul;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+Math.max(.002,r.att));
  if(r.dec>0)g.gain.setTargetAtTime(peak*r.sus/100,t+r.att,r.dec/3);
  let node=g;if(r.pan){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,r.pan/100));g.connect(p);node=p}
  s.connect(g);node.connect(out);s.start(t,(r.offset||0)/r.buf.sampleRate);
  const stopAt=t2=>{const rel=Math.max(.02,r.rel);g.gain.cancelScheduledValues(t2);g.gain.setTargetAtTime(0,t2,rel/4);try{s.stop(t2+rel*1.5+.05)}catch(e){}};
  if(dur!=null)stopAt(t+dur);else if(!r.loop)s.stop(t+r.buf.duration+.05);
  return {stop:stopAt,group:r.group,offBy:r.offBy,t}}
 // play a note: m = MIDI note, v = 0..1, dur in seconds (null = let a one-shot ring). Returns {off(t)}
 function play(url,t,m,dur,v,o={}){const I=LIB[url]||load(url,o.load||{});if(!I.ready)return null;const vel=Math.max(1,Math.min(127,Math.round(v*127))),out=o.dest||dest();
  const rs=pick(I,m,vel,'attack');if(!rs.length)return null;
  const vs=rs.map(r=>{ // choke groups: a new note in a group stops the notes it is set to stop (hi-hat open and closed)
   if(r.group!=null)I.active=I.active.filter(a=>{if(a.offBy===r.group&&a.t<t){a.stop(t);return false}return a.t>t-8});
   const x=voice(r,t,m,vel,dur,out,o.gain??1);I.active.push(x);return x});
  return {off(t2){vs.forEach(x=>x.stop(t2));const rr=pick(I,m,vel,'release');rr.forEach(r=>voice(r,t2,m,vel*.7,null,out,(o.gain??1)*.6))}}}
 return {load,play,ready:url=>!!LIB[url]?.ready,failed:url=>!!LIB[url]?.failed};
}

// Which local libraries are installed: public/local-samples/... (a folder outside the code; see LOCAL_SAMPLES.md)
export async function localLibraries(){const want={vpo:'local-samples/VPO3/',vsco:'local-samples/VSCO-2-CE/',salamander:'local-samples/SalamanderGrandPiano/',smdrums:'local-samples/SMDrums/'};
 const found={};await Promise.all(Object.entries(want).map(async([k,p])=>{try{const r=await fetch(p+'pulse16-ok.txt',{cache:'no-store'});found[k]=r.ok}catch(e){found[k]=false}}));return found}
