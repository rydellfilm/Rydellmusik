// Scrolling must not make the browser redraw the whole page or restyle it: that steals time from a playing song, which then stutters (Dary, Dec 27).
// Counts the tiles redrawn and the elements restyled during 14 scroll steps, in every look. node tools/scroll-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0;
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1720,height:800}}),cdp=await p.context().newCDPSession(p);await p.goto(url);await p.waitForTimeout(5000);
for(const look of ['navy','metal','plain','vintage','tubes','redmetal','reggae','hiphop','clean']){
 await p.evaluate(k=>{document.querySelector(`[data-skin="${k}"]`).click();scrollTo(0,300)},look);await p.waitForTimeout(700);
 const ev=[],h=d=>ev.push(...d.value);cdp.on('Tracing.dataCollected',h);const done=new Promise(r=>cdp.once('Tracing.tracingComplete',r));
 await cdp.send('Tracing.start',{traceConfig:{includedCategories:['devtools.timeline','cc']},transferMode:'ReportEvents'});
 for(let i=0;i<14;i++){await p.evaluate(i=>scrollTo(0,i===6?0:300+i%2*100),i);await p.waitForTimeout(60)}
 await cdp.send('Tracing.end');await done;cdp.off('Tracing.dataCollected',h);
 const tiles=ev.filter(e=>e.name==='RasterTask').length,most=Math.max(0,...ev.filter(e=>e.name==='UpdateLayoutTree').map(e=>e.args.elementCount||0)),ok=tiles<350&&most<400;if(!ok)bad++;
 console.log(ok?'ok  ':'FAIL',look,'tiles redrawn',tiles,'most elements restyled at once',most)}
console.log(bad?`scroll-check: ${bad} failed`:'scroll-check ok');await b.close();process.exit(bad?1:0)})()
