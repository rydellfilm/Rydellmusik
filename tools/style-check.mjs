// No html:has(...), body:has(...) or :root:has(...) in the style sheets: with one of them the browser searches the whole page
// (20 000 elements) at every small change while the music plays, and the app lags and crackles (Dec 26). Set a class on <html> or <body> instead.
import {readFileSync,readdirSync} from 'node:fs';
const files=['index.html',...readdirSync('src').filter(f=>/\.(css|js)$/.test(f)).map(f=>'src/'+f)],bad=[];
for(const f of files)readFileSync(f,'utf8').replace(/\/\*[\s\S]*?\*\//g,c=>c.replace(/[^\n]/g,' ')).split('\n').forEach((l,i)=>{if(/(^|[\s,{}>`'"])(html|body|:root)[\w.#-]*:has\(/.test(l))bad.push(`${f}:${i+1}`)});
console.log(bad.length?'FAIL the whole page is searched because of :has() on html, body or :root: '+bad.join(', '):'style-check ok');process.exit(bad.length?1:0);
