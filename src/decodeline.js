// The line where recordings wait to be unpacked (Dary, Dec 2026: no crackle while sounds load, so only one or two at a time).
// It used to be strictly first come, first served: after flipping through a few genres, hundreds of files from genres already left stood
// before the drums and bass of the one just picked, and those were silent for 9 s or more. Now the sounds that play go first:
//   1 the first takes of what plays now   2 its other strengths and takes   3 sounds picked for a part that is off   4 what was left behind
// Within a step every instrument gets its turn, so a piano of 180 files does not hold up a bass of 28.
//
// gate(f, tag): f() unpacks one file. tag: {k: whose file it is, later: not needed for the first notes, gone: () => true when nobody wants it any more}.
// rank 3 = wait for now: a song is playing that does not use it (Dary, Dec 27: a grand piano of 500 MB was unpacked while a song without piano played).
// It stays in the line; wake() when the song has stopped.
// No tag = a file someone is waiting for right now (a take, your own sample): treated as step 1.
// calm(): milliseconds to rest after a file that is not needed at once, so that a playing song is not disturbed by a long run of them.
export function makeLine({slots,rank,calm=()=>0}){
 const q=[];let busy=0,seq=0,served={};
 const step=t=>{const r=t?.k?rank(t.k):0;return r>2?9:r>1?3:r===1?2:t?.later?1:0};
 function next(){
  for(let i=q.length;i--;)if(q[i].t?.gone?.())q.splice(i,1)[0].rej(new Error('not needed any more'));
  if(!q.length){served={};return null}
  let b=0,bs=10,bn=0;q.forEach((x,i)=>{const s=step(x.t),n=served[x.t?.k||'']||0;if(s<bs||(s===bs&&(n<bn||(n===bn&&x.i<q[b].i)))){b=i;bs=s;bn=n}});if(bs===9)return null;
  const x=q.splice(b,1)[0],k=x.t?.k||'';served[k]=(served[k]||0)+1;return x}
 function pump(){while(q.length&&busy<slots()){const x=next();if(!x)return;busy++;let p;try{p=Promise.resolve(x.f())}catch(e){p=Promise.reject(e)}const w=step(x.t)>0?calm():0;p.then(x.res,x.rej).finally(()=>{const on=()=>{busy--;pump()};w?setTimeout(on,w):on()})}}
 return {gate:(f,t)=>new Promise((res,rej)=>{q.push({f,t,res,rej,i:seq++});pump()}),busy:()=>busy>0||q.some(x=>step(x.t)<9),wake:pump,first:()=>q.some(x=>step(x.t)===0),size:()=>q.length};
}
