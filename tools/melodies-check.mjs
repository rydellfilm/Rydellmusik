// The five melodies per genre (src/melodies.js): five for every genre, right rhythm, chord notes on the strong beats, playable range. node tools/melodies-check.mjs
import fs from 'node:fs';import {MEL,family,parse,realise} from '../src/melodies.js';
let bad=0;const no=(...a)=>{bad++;console.log('FAIL',...a)};
const seen=new Set();for(const f in MEL){if(MEL[f].length!==5)no(f,'has',MEL[f].length);const bl=f==='waltz'||f==='jig'?12:16;
 for(const x of MEL[f]){if(seen.has(x[2]))no('same melody twice',f,x[0]);seen.add(x[2]);const B=parse(x[2]);if(B.length!==4)no(f,x[0],'bars',B.length);
  B.forEach((b,i)=>{let e=0;for(const n of b){if(!(n.s>=e&&n.d>0&&n.s+n.d<=bl)||!/^[b#]?\d+$/.test(n.deg))no(f,x[0],'bar',i+1,JSON.stringify(n));e=n.s+n.d}});
  for(const [scale,ch] of [[[0,2,4,5,7,9,11],[{r:0,ints:[0,4,7]},{r:7,ints:[0,4,7]},{r:9,ints:[0,3,7]},{r:5,ints:[0,4,7]}]],[[0,2,3,5,7,8,10],[{r:0,ints:[0,3,7]},{r:5,ints:[0,3,7,10]},{r:7,ints:[0,4,7,10]}]]])for(let key=0;key<12;key++)for(const bars of [4,8,12]){
   const N=realise(x,{bars,key,scale,chords:ch,bl});for(const n of N){const c=ch[Math.floor(n.s/16)%ch.length],pc=((n.m-key-c.r)%12+12)%12;if(n.m<48||n.m>91)no(f,x[0],'range',n.m);
    const src=B[Math.floor(n.s/16)===bars-1?3:Math.floor(n.s/16)%4].find(q=>q.s===n.s%16);if(x[1]==='k'&&n.s%8===0&&!/^[b#]/.test(src.deg)&&!c.ints.includes(pc))no(f,x[0],'not a chord note',n.s,n.m)}}}}
const pre=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8').match(/const PRESETS=\{([\s\S]*?)\n\};/);
for(const g of ['Blues shuffle','Rock','Tango','Jig 6/8, snare','whatever'])for(const bl of [12,16]){const f=family(g,bl);if(!MEL[f]||(bl===12)!==(f==='waltz'||f==='jig'))no('family',g,bl,f)}
if(!pre)no('could not read the genres in main.js');
console.log(bad?`melodies: ${bad} wrong`:`melodies ok: ${Object.keys(MEL).length} families, ${seen.size} melodies`);process.exit(bad?1:0);
