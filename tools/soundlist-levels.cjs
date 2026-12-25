// All instruments: how much louder or softer each sound plays in that window, so they are easy to compare (src/soundlist-levels.json, dB).
// ALL=1 OUT=a.json node tools/soundlist-check.cjs   then   node tools/soundlist-levels.cjs a.json [b.json …]
// The numbers are added to those already in use. Target -20 dB; a sound with sharp peaks (a kit, a pluck) stops at a peak of 0.9.
const fs=require('fs'),f=require('path').join(__dirname,'../src/soundlist-levels.json'),L=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):{};
for(const x of process.argv.slice(2).flatMap(a=>JSON.parse(fs.readFileSync(a,'utf8')))){if(!x.key||x.n<=5||/:(my|panel):/.test(x.key))continue;const d=Math.min(-20-x.db,20*Math.log10(.9/x.pk));L[x.key]=Math.round(Math.max(-24,Math.min(18,(L[x.key]||0)+d))*10)/10}
fs.writeFileSync(f,JSON.stringify(Object.fromEntries(Object.entries(L).sort(([a],[b])=>a<b?-1:1)),null,0).replace(/,"/g,',\n"')+'\n');console.log(Object.keys(L).length,'levels');
