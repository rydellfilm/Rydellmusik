// A loaded song's blocks on the Timeline (src/songblocks.js): which notes are heard, where, how long, how loud.
import {barClock,cutNotes,cutCurve,gateLine,lineAt,carve,blockAt,blockGain} from '../src/songblocks.js';
import {levelAt,segAt,setLevel,scaleLevel,addPoint,dropPoint,movePoint,moveSeg,fadeLine,fromBlocks,cutPiece,putPiece,timed,times} from '../src/levelline.js';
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
{const j=P=>JSON.stringify(P&&P.map(([x,g])=>[+x.toFixed(3),+g.toFixed(3)])),is=(n,P,w)=>ok(n,j(P)===w,j(P)),n=16;
 ok('no line: as it was',levelAt(undefined,3)===1&&levelAt([],3)===1);
 is('fade out from the cursor, silent after it',fadeLine([],true,6,2,n),'[[6,1],[8,0]]');
 is('fade in: silent up to the cursor',fadeLine([],false,4,2,n),'[[4,0],[6,1]]');
 const o=fadeLine([],true,4,2,n);is('out and in again later',fadeLine(o,false,10,4,n),'[[4,1],[6,0],[10,0],[14,1]]');
 is('a new fade out earlier leaves the later fade in',fadeLine(fadeLine(o,false,10,4,n),true,2,1,n),'[[2,1],[3,0],[6,0],[10,0],[14,1]]');
 ok('nothing to fade out where it is silent',fadeLine(o,true,8,2,n)===null);
 is('in and out points: only the piece between them',setLevel([],4,6,.5,n),'[[4,1],[4,0.5],[6,0.5],[6,1]]');
 {const P=setLevel([],4,6,.5,n);ok('a step at each end',levelAt(P,3.99)===1&&levelAt(P,4)===.5&&levelAt(P,5.99)===.5&&levelAt(P,6)===1&&levelAt(P,6,true)===.5);
  is('louder and softer on top of what is there',scaleLevel(P,5,8,2,n),'[[4,1],[4,0.5],[5,0.5],[5,1],[6,1],[6,2],[8,2],[8,1]]')}
 {let P=addPoint(addPoint([],4),8);is('two points change nothing',P,'[[4,1],[4,1],[8,1],[8,1]]');P=moveSeg(P,segAt(P,5),-.4);is('the line between them dragged',P,'[[4,1],[4,0.6],[8,0.6],[8,1]]');is('before them',moveSeg(P,segAt(P,1),.5),'[[4,1.5],[4,0.6],[8,0.6],[8,1]]');is('a point dragged along the song',movePoint(P,8,10),'[[4,1],[4,0.6],[10,0.6],[10,1]]');is('and to a level',movePoint(P,8,8,.2),'[[4,1],[4,0.6],[8,0.2],[8,0.2]]');is('never past its neighbour',movePoint(P,8,2),'[[4,1],[4,0.6],[4.01,0.6],[4.01,1]]');is('taken away',dropPoint(P,8),'[[4,1],[4,0.6]]')}
 is('a line without points moves as a whole',moveSeg([],-1,-.5),'[[0,0.5]]');
 {const L=[{s:0,l:8,v:-6,fo:2},{s:10,l:6,fi:4}],P=fromBlocks([],L,n);ok('volume and fades from the blocks of an older song sound the same on the line',[.5,3,6.5,7.9,10.5,13,15].every(x=>near(levelAt(P,x),blockGain(blockAt(L,x),x),1e-3)),P)}
 {const P=setLevel([],2,4,.5,n);is('a piece of the line put in another place',putPiece(P,8,12,cutPiece(P,1,5),n),'[[2,1],[2,0.5],[4,0.5],[4,1],[8,1],[8,1],[9,1],[9,0.5],[11,0.5],[11,1],[12,1],[12,1]]')}
 {const a=cutNotes(N,[{s:0,l:4}],C,0,true,x=>x<2?.25:1);ok('the line as note strength',near(a[0].v,.32)&&near(a[15].v,.64),a[0].v)}
 {const G=gateLine([{s:0,l:4}],C),P=times(G,timed(setLevel([],1,2,.5,4),C.T),lineAt);ok('the line on a sound track',near(lineAt(P,1),1)&&near(lineAt(P,3),.5)&&near(lineAt(P,5),1),P)}}
console.log(bad?`songblocks-check: ${bad} failed, ${good} ok`:`songblocks-check: ${good} ok`);process.exit(bad?1:0);
