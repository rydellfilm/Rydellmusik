// Guard against losing features: every control id that has existed in index.html must still exist.
// node tools/ui-guard.cjs          -> checks, exits 1 if an id went missing
// node tools/ui-guard.cjs --accept -> records the current ids as the baseline (only after Dary asked for a removal)
const fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');
const ids=[...new Set([...fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/\bid="([^"$]+)"/g)].map(m=>m[1]))].sort();
const bf=path.join(__dirname,'ui-ids.txt');
if(process.argv.includes('--accept')||!fs.existsSync(bf)){const old=fs.existsSync(bf)?fs.readFileSync(bf,'utf8').split('\n').filter(Boolean):[];fs.writeFileSync(bf,[...new Set([...(process.argv.includes('--accept')?[]:old),...ids])].sort().join('\n')+'\n');console.log('baseline',ids.length,'ids');process.exit(0)}
const base=fs.readFileSync(bf,'utf8').split('\n').filter(Boolean),gone=base.filter(i=>!ids.includes(i)),added=ids.filter(i=>!base.includes(i));
if(added.length){fs.writeFileSync(bf,[...base,...added].sort().join('\n')+'\n')}
if(gone.length){console.error('MISSING controls (were there before):',gone.join(', '));process.exit(1)}console.log('ui-guard ok:',ids.length,'controls,',added.length,'new')
