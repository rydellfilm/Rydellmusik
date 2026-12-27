// Sounds nobody uses give their memory back, the ones in use never do. node tools/letgo-check.mjs
import {letGo,REST_LEFT,REST_OFF} from '../src/letgo.js';
let bad=0;const ok=(n,c,x='')=>{if(!c){bad++;console.error('FAIL',n,x)}};
const store=o=>({o,list:()=>Object.entries(o).flatMap(([k,u])=>[].concat(u).map(used=>({k,used}))),free(k){delete o[k]}}),T=1e9;
const need=k=>/^on/.test(k)?Infinity:/^off/.test(k)?REST_OFF:REST_LEFT;
let a=store({on1:0,left1:T-REST_LEFT-1,left2:T-REST_LEFT-5000}),b=store({off1:T-REST_LEFT-1,left3:T-10});
ok('the one that rested longest goes first',letGo([a,b],need,T)==='left2');ok('one at a time',Object.keys(a.o).join()==='on1,left1');
ok('then the next',letGo([a,b],need,T)==='left1');ok('a part that is off stays a little longer, a sound just played stays',letGo([a,b],need,T)===null);
ok('later the off part goes too',letGo([a,b],need,T+REST_OFF)!==null&&letGo([a,b],need,T+REST_OFF)!==null&&!Object.keys(b.o).length);ok('what is in use never goes',letGo([a,b],need,T*9)===null&&'on1' in a.o);
const c=store({horns:[0,T-5]});ok('a section is as fresh as its last played recording',letGo([c],need,T)===null);
console.log(bad?`letgo-check: ${bad} failed`:'letgo-check ok');process.exit(bad?1:0);
