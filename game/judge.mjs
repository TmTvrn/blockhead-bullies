// Unedited, full-viewport PNGs. Replay on a fresh page to compare game state,
// independently of Chrome's GPU driver, particle placement or elapsed time.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';

export async function runGauntlet(chromium,dir,file,continuous=false){
  const viewport={width:1152,height:720};
  const results={viewport,simulationHz:120,offline:true,
    timing:'Headless Chromium. submitMs measures synchronous HUD and render submission, excluding simulation. pngMs includes screenshot readback and encoding. Neither is FPS.',
    consoleErrors:[],pageErrors:[],failedRequests:[],captures:{},repeatable:false};
  if(continuous)results.continuous={
    renderHz:30,
    sampling:'One submission every four simulation ticks plus exact off-grid checkpoints. Peaks include the curtain call. Three.js reports resource counts. GPU bytes and hardware FPS are unmeasured.'
  };
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,
    args:['--enable-unsafe-swiftshader','--no-first-run']});
  async function run(record){
    const page=await browser.newPage({viewport,offline:true});
    page.on('pageerror',e=>results.pageErrors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')results.consoleErrors.push(m.text())});
    page.on('requestfailed',r=>results.failedRequests.push(r.url()));
    await page.goto(pathToFileURL(file).href+'?qa=1');
    if(await page.evaluate(()=>navigator.onLine))throw Error('Offline browser required');
    const log=[];
    for(let i=0;i<32;i++){
      const {continuous:report,...state}=await page.evaluate(([i,mode])=>window.qa.run(i,mode),[i,continuous]);
      const key=String(i).padStart(2,'0')+'_'+state.label;
      const {submitMs,calls,triangles,sparks,warningVertices,...simulation}=state;
      log.push(simulation);
      if(record){
        const start=performance.now();
        await page.screenshot({path:resolve(dir,key+'.png')});
        results.captures[key]={...state,pngMs:Math.round(performance.now()-start)};
        console.log(key,state.tickNumber,state.hero.hp,state.parries,calls,triangles);
      }
      if(state.last){
        if(continuous){
          const extra=new Set(log.map(s=>s.tickNumber).filter(t=>t%4)).size;
          if(report?.extraFrames!==extra||report.frames!==Math.floor(state.tickNumber/4)+1+extra)
            throw Error('Incomplete continuous rendering pass');
          results.continuous[record?'recording':'replay']=report;
        }
        break;
      }
    }
    await page.close();
    if(log.at(-1).status!=='win')throw Error('Incomplete run');
    return log;
  }
  try{
    const first=await run(true),second=await run(false);
    results.repeatable=isDeepStrictEqual(first,second);
    if(!results.repeatable)results.firstMismatch=first.findIndex((s,i)=>!isDeepStrictEqual(s,second[i]));
  }finally{
    await browser.close();
    await writeFile(resolve(dir,'telemetry.json'),JSON.stringify(results,null,2));
  }
  if(!results.repeatable||results.consoleErrors.length||results.pageErrors.length||results.failedRequests.length)
    throw Error('Gauntlet gate failed. Check telemetry.json');
  console.log('Offline replay matched all',Object.keys(results.captures).length,'checkpoints');
}
