// A loaded song's blocks on the Timeline (src/songblocks.js): which notes are heard, where, how long, how loud.
import {barClock,cutNotes,cutCurve,gateLine,lineAt,carve,blockAt,fadeFrom,markLevel} from '../src/songblocks.js';
let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,JSON.stringify(x))}else good++};
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e;
const C=barClock([0,2,4,6,8]),N=Array.from({length:16},(_,i)=>({t:i*.5,d:.45,m:60+i,v:.64})),m=L=>L.map(n=>n.m-60).join();
ok('bar to second and back',[0,.5,3.25,4,9,-1].every(b=>near(C.at(C.T(b)),b)));
const R=barClock([0,2,4.2,6,8.4,10]);ok('also when the tempo moves',[0,.5,1.5,3.25,4.9,7].every(b=>near(R.at(R.T(b)),b)));
ok('one block over the whole song changes nothing',cutNotes(N,[{s:0,l:4}],C).every((n,i)=>n===N[i]));
ok('no blocks: silent',!cutNotes(N,[],C).length);
ok('only the bars of the block',m(cutNotes(N,[{s:1,l:1}],C))==='4,5,6,7');
{const a=cutNotes(N,[{s:2,l:1,o:2}],C);ok('a moved block brings its music along',m(a)==='0,1,2,3'&&near(a[0].t,4)&&near(a[3].t,5.5),a)}
{const a=cutNotes([{t:0,d:7,m:60,v:1}],[{s:0,l:1}],C);ok('a long note ends with its block',near(a[0].d,2),a)}
{const a=cutNotes([{t:0,d:7,m:60,v:1}],[{s:0,l:1},{s:1,l:3}],C);ok('but rings over a split',a.length===1&&a[0].d===7,a)}
{const a=cutNotes([{t:1.985,d:.4,m:60,v:1}],[{s:1,l:1}],C);ok('a note played just before the bar line belongs to the bar',a.length===1)}
ok('a song made shorter stops there',m(cutNotes(N,[{s:0,l:4}],C,1))==='0,1,2,3');
{const a=cutNotes(N,[{s:0,l:1,v:-12},{s:1,l:3}],C,0,true);ok('volume as note strength',a[0].v<.35&&a[4].v===.64,a[0])}
{const a=cutNotes([{t:4.2,d:.2,m:60,v:1}],[{s:0,l:1,o:-2}],R);ok('moved between bars of different length it stays on its beat',near(a[0].t,0),a)}
{const c=cutCurve([[0,0],[2,1],[3,0]],[{s:2,l:1,o:1}],C);ok('the pedal moves with the block',JSON.stringify(c)==='[[4,1],[5,0]]',c)}
{const P=gateLine([{s:1,l:1},{s:2,l:1,v:-6},{s:3.5,l:.5,fi:.25}],C);ok('a sound track: silent outside, on inside, its own volume, fades',lineAt(P,1)===0&&lineAt(P,3)===1&&near(lineAt(P,5),10**(-6/20))&&lineAt(P,6.5)===0&&near(lineAt(P,7.25),.5)&&lineAt(P,7.8)===1&&lineAt(P,9)===0,P);
 ok('points in order',P.every((p,i)=>!i||p[0]>=P[i-1][0]))}
{const c=carve([{s:0,l:8,fo:1}],{s:2,l:2,o:2});ok('a block put on another cuts it',JSON.stringify(c.map(r=>[r.s,r.l,r.o||0]))==='[[0,2,0],[2,2,2],[4,4,0]]'&&!c[0].fo&&c[2].fo===1,c);ok('which block plays',blockAt(c,3).o===2&&blockAt(c,4).s===4&&!blockAt(c,8))}
{const j=L=>JSON.stringify(L&&L.map(r=>[r.s,r.l,r.v||0,r.fi||0,r.fo||0])),A=[{s:0,l:16}];
 ok('fade out from the cursor, then silent',j(fadeFrom(A,true,6,2,16))==='[[0,8,0,0,2]]',j(fadeFrom(A,true,6,2,16)));
 ok('also over a cut in the same music, and what came after is silent too',j(fadeFrom([{s:0,l:7},{s:7,l:9}],true,6,2,16))==='[[0,8,0,0,2]]'&&j(fadeFrom([{s:0,l:9},{s:9,l:7}],true,6,2,16))==='[[0,8,0,0,2]]');
 ok('a later stretch is left alone',j(fadeFrom([{s:0,l:8},{s:10,l:2}],true,6,4,16))==='[[0,8,0,0,2],[10,2,0,0,0]]');
 ok('nothing plays there: nothing to fade out',fadeFrom([{s:0,l:4}],true,6,2,16)===null);
 ok('fade in: silent up to the cursor',j(fadeFrom(A,false,4,2,16))==='[[4,12,0,2,0]]');
 ok('out and in again later',j(fadeFrom(fadeFrom(A,true,4,2,16),false,10,4,16))==='[[0,6,0,0,2],[10,6,0,4,0]]');
 ok('the original is not touched',j(A)==='[[0,16,0,0,0]]');
 ok('a marked stretch gets its own volume',j(markLevel(A,4,6,-6))==='[[0,4,0,0,0],[4,2,-6,0,0],[6,10,0,0,0]]');
 ok('on top of the volume it had, over two blocks',j(markLevel([{s:0,l:4,v:-3},{s:4,l:4}],2,6,3))==='[[0,2,-3,0,0],[2,2,0,0,0],[4,2,3,0,0],[6,2,0,0,0]]');
 ok('0 dB gives it back whole',j(markLevel(A,4,6,0))===j(A));
 ok('silence',j(markLevel(A,4,6,null))==='[[0,4,0,0,0],[6,10,0,0,0]]');
 ok('a fade that is cut has no jump',j(markLevel([{s:0,l:8,fi:4,fo:4}],2,6,-6))==='[[0,2,0,2,0],[2,4,-6,0,0],[6,2,0,0,2]]')}
console.log(bad?`songblocks-check: ${bad} failed, ${good} ok`:`songblocks-check: ${good} ok`);process.exit(bad?1:0);
