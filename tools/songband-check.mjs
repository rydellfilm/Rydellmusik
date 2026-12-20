// Band plays an imported song's chords (src/songband.js): chords read from notes, upbeat found, chord chart and MusicXML symbols.
import {readChords,findUpbeat,harmChords,chartChords,chordLabel} from '../src/songband.js';
const CH={C:[60,64,67],Am:[57,60,64],F:[53,57,60],G:[55,59,62],G7:[55,59,62,65]},prog=['C','Am','F','G7','C','F','G','C'];
const mk=(up=0)=>{const b=2,parts=[{slot:'ep',notes:[]},{slot:'bass',notes:[]},{slot:'harp',notes:[]}];
 prog.forEach((c,i)=>{const t=up+i*b;CH[c].forEach(m=>parts[0].notes.push({t,d:b,m,v:.6}));parts[1].notes.push({t,d:b,m:CH[c][0]-24,v:.8});
  [0,1,2,3].forEach(k=>parts[2].notes.push({t:t+k*.5,d:.45,m:CH[c][k%3]+12,v:.7}))});
 if(up)parts[2].notes.unshift({t:up-.5,d:.45,m:67+12,v:.7});return {bpm:120,qpb:4,parts}};
let bad=0;const eq=(name,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok){bad++;console.log('✗',name,a,'≠',b)}};
const key={k:0,minor:false};
eq('chords from notes',readChords(mk(),key,0).map(chordLabel),prog);
const s1=mk(.5);eq('upbeat found',findUpbeat(s1,key),1);eq('chords after upbeat',readChords(s1,key,1).map(chordLabel),prog);
eq('chord chart',chartChords({ch:'G|C D|Am7|D7/F#',rep:1}).map(chordLabel),['G','C','Am7','D7']);
eq('lead sheet symbols',harmChords({qpb:4,bpm:120,parts:[],harm:[{b:0,root:7,q:'maj'},{b:4,root:0,q:'maj'},{b:6,root:2,q:'7'}]},0).map(chordLabel),['G','C','D7']);
console.log(bad?`songband-check: ${bad} failed`:'songband-check ok');process.exit(bad?1:0);
