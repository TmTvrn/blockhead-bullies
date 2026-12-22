// Optional development tool. Append an isolated fixed-step driver to a temporary QA build.
// No global automation API or browser dependency is included in the offline release.
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { measure } from './measure.mjs';
import { Fight, roster } from '../src/combat/fight.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src');
const require = createRequire(import.meta.url);
const USAGE = 'Usage: node scripts/capture.mjs [output-dir] [--gauntlet] [--continuous]';
const KNOWN_FLAGS = new Set(['--gauntlet', '--continuous']);

function parseArgs(argv) {
  let outDir = null;
  let gauntlet = false;
  let continuous = false;
  let help = false;
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (KNOWN_FLAGS.has(arg)) {
      if (arg === '--gauntlet') gauntlet = true;
      if (arg === '--continuous') continuous = true;
    } else if (arg.startsWith('--') || arg.startsWith('-')) {
      throw new Error(`Unknown flag: ${arg}\n${USAGE}`);
    } else if (outDir !== null) {
      throw new Error(`Unexpected extra argument: ${arg}\n${USAGE}`);
    } else {
      outDir = arg;
    }
  }
  return { dir: outDir ? resolve(outDir) : join(root, 'dist/qa'), gauntlet, continuous, help };
}

const adapter = `
import {createRun} from './qa/gauntlet.js';
import {coursePilot,alleyPilot} from './qa/coursePilot.js';
if(location.search==='?qa=1'){
  let tickNumber=0;
  function restoreState(){
    start('',true);tickNumber=0;clock=0;
  }
  function advanceTick(continuous=false){
    tick();tickNumber++;
    // Continuous frames age their effects via View.battle(dt).
    if(!continuous&&tickNumber%2===0){view.floor.reset();view.effects(2*STEP)}
  }
  function drawGame(dt){
    hud();view.render(tickNumber*STEP,dt,game,null,game.city?overview:close);
    if(view.floor.n>view.floor.pos.count||view.floor.i>view.floor.indices.count)throw Error('Warning overlay overflow');
    if(game.compact)for(const a of game.foes){
      if(!Number.isFinite(a.level))throw Error('Invalid patrol elevation for '+a.rigKey);
      if(a.dormant||!a.hp)continue;
      const root=view.actors[a.rigKey]?.root;
      if(!root?.visible||Math.abs(root.position.x-a.x)>.01||Math.abs(root.position.z-a.z)>.01)
        throw Error('Missing individual patrol rig for '+a.rigKey);
    }
  }
  function snapshot(){
    const actor=({kind,x,y,z,hp,phase,p,mode,locked,name,element,rigKey,dormant,max,enraged,deflected,level})=>({kind,name,element,rigKey,dormant,max,enraged,deflected,level:level==null?undefined:+level.toFixed(3),x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),hp,phase,p:+p.toFixed(3),mode,locked});
    return {tickNumber,hero:actor(game.hero),field:view.prism.visible,foes:game.foes.map(actor),score:game.score,stage:game.title,
      spare:game.heart,calls:view.renderer.info.render.calls,triangles:view.renderer.info.render.triangles};
  }
  function stepSim(seconds){
    const steps=Math.round(seconds/STEP);
    for(let n=0;n<steps;n++)advanceTick();
    drawGame(0);
    return snapshot();
  }
  function drive(input,continuous=false){
    keys.clear();
    touchX=input.x||0;touchZ=input.z||0;
    if(input.hit)keys.add('KeyV');
    parry=input.parry;
    jump=input.jump?STEP:0;
    advanceTick(continuous);
    touchX=touchZ=0;
  }
  window.qa={restoreState,stepSim,
    title:()=>drawTitle(0),
    valleyBest:time=>{
      if(time)save('valleyBest',time);else localStorage.removeItem('bb.valleyBest');
      select('home');
    },
    curtain:t=>{
      if(!game.short||game.status!=='win')throw Error('Curtain before victory');
      view.render(t,0,null,'alleyDawn',false);
    },
    restartIsles:()=>{tickNumber=clock=0;alley()},album:()=>view.render(2.2,0,null,'album',false),
    alley:(()=>{
      let route,owner;
      return (n,delay=0)=>{
        if(owner!==game){owner=game;route=alleyPilot(game,-1,true)}
        let wait=delay;
        for(let i=0;i<120*50&&game.city;i++){
          const reached=n==='east'?game.surface.index===2:
            n==='entry'?game.approach>=.53:n==='heart'?game.heart:n==='peak'?game.surface===game.layout.last:
            n===0?game.parries>0:game.voices>=n;
          if(reached&&!wait--)break;
          const {value:input}=route.next();
          if(!input)throw Error('Early end to Alley run');
          drive(input);
        }
        keys.clear();
        if(!game.short||unlocked||cleared||n===4&&game.city)throw Error('Slice save leak or invalid transition');
        return stepSim(0);
      };
    })(),
    loseIsles:()=>{
      for(let i=0;i<120*90&&game.status==='live';i++)advanceTick();
      if(game.status!=='lose'||!game.short)throw Error('Idle player did not lose on the islands');
      end();
    },
    checkpoint:()=>{
      const {mask,parries,kos,heart}=game;
      return {mask,parries,kos,heart,golden:game.short.golden};
    },
    // Advance with real inputs through the street. Every save is made
    // by main.tick(), including one restored from storage after a reload.
    advance:(()=>{
      let route;
      return n=>{
        if(!route)route=coursePilot(game);
        for(let i=0;i<120*55&&game.city&&(unlocked<n||n>24);i++){
          const {value:input}=route.next();
          if(!input)throw Error('Pilot stopped before '+n);
          drive(input);
        }
        keys.clear();
        if(assisted||unlocked!==Math.min(n,24)||game.city&&n===25)throw Error('Bad save at '+n);
        return stepSim(0);
      };
    })(),
    // Simulate an uninterrupted run using real inputs. This build alone can
    // drive them while checking the unassisted result and local save path.
    complete:()=>{
      for(let i=0;i<120*210&&game.status==='live';i++)game.step(demoInput(game));
      if(game.status!=='win')throw Error('Did not finish '+game.title);
      end();
      if(game.city)stepSim(.06);
      if(dawn!==null){
        view.render(.78,0,null,game.short?'alleyDawn':'dawn',false);
        if(view.singerCount!==(game.short?3:24)||!view.actors.bruiser.root.visible)throw Error('Missing curtain call');
      }
      return {unlocked,cleared,assisted};
    },
    lastHit:()=>{
      start();
      for(let i=0;game.status==='live'&&i<60*120;i++){
        advanceTick();
      }
      if(game.status!=='lose')throw Error('Idle player did not lose');
    },
    preview:()=>view.render(1.92,0,null,options[pick],false)};
  window.qa.run=createRun({current:()=>game,drive,view,drawGame,snapshot,
    reset:window.qa.restartIsles,finish:()=>{end();view.render(.78,0,null,'alleyDawn',false)}});
  drawTitle(0);
  if(!['bruiser','bonk','saw','pip'].every(name=>title.scene.getObjectByName(name)?.visible))throw Error('Wrong title cast');
}else requestAnimationFrame(frame);`;
async function main() {
  const { dir, gauntlet, continuous, help } = parseArgs(process.argv.slice(2));
  if (help) {
    console.log(USAGE);
    return;
  }
  let chromium;
  try {
    ({ chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright'));
  } catch (err) {
    throw new Error(
      `Playwright is required to run capture.mjs. Install it or set PLAYWRIGHT_PATH. (${err.message})`,
      { cause: err },
    );
  }
  await mkdir(dir, { recursive: true });
  const source = await readFile(join(srcDir, 'main.js'), 'utf8');
  const js = source.replace(/requestAnimationFrame\(frame\);\s*$/, () => adapter);
  if (js === source) throw Error('Entry point has changed');
  const opts = { bundle: true, write: false, minify: true, target: 'es2022' };
  const script = (await build({ ...opts, stdin: { resolveDir: srcDir, contents: js } })).outputFiles[0].text;
  const css = (await build({ ...opts, entryPoints: [join(root, 'src/ui/style.css')] })).outputFiles[0].text;
  const html = (await readFile(join(root, 'index.html'), 'utf8'))
    .replace('<!--STYLE-->', () => '<style>' + css + '</style>')
    .replace('<!--SCRIPT-->', () => '<script>' + script + '</script>');
  const file = resolve(dir, 'capture.html');
  await writeFile(file, html);
  if (gauntlet) {
    const { runGauntlet } = await import('./judge.mjs');
    await runGauntlet(chromium, dir, file, continuous);
    return;
  }
  const results = { ...measure(), captures: {}, consoleErrors: [], pageErrors: [], failedRequests: [] };
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--enable-unsafe-swiftshader', '--no-first-run'] });
  try {
    const p = await b.newPage({ viewport: { width: 1152, height: 720 } });
    p.on('pageerror', e => results.pageErrors.push(e.message));
    p.on('console', m => { if (m.type() === 'error') results.consoleErrors.push(m.text()); });
    p.on('requestfailed', r => results.failedRequests.push(r.url()));
    await p.goto(pathToFileURL(file).href + '?qa=1');
    await p.screenshot({ path: resolve(dir, '00_title.png') });
  await p.click('#alley');
  const captureAlley=async(label,fn)=>{
    results.captures[label]=await fn();
    await p.screenshot({path:resolve(dir,label+'.png')});
  };
  await captureAlley('alley',()=>p.evaluate(()=>window.qa.stepSim(0)));
  await p.keyboard.press('f');
  await captureAlley('alley_map',()=>p.evaluate(()=>window.qa.stepSim(0)));
  await p.keyboard.press('f');
  await p.keyboard.down('ArrowUp');
  await captureAlley('twins',()=>p.evaluate(()=>window.qa.stepSim(1.52)));
  await p.keyboard.up('ArrowUp');
  await p.evaluate(()=>window.qa.restartIsles());
  // All four edges arrive between two fixed steps, as during hitstop.
  await p.keyboard.down('d');
  await p.keyboard.press('x');
  await p.keyboard.up('d');
  await p.keyboard.press('c');
  await p.keyboard.press('v');
  await captureAlley('bank',()=>p.evaluate(()=>window.qa.stepSim(9/120)));
  await captureAlley('exit',()=>p.evaluate(()=>window.qa.stepSim(11/120)));
  const {bank,exit}=results.captures;
  if(bank.hero.phase!=='parry'||exit.hero.x!==4.2||exit.hero.y<=0||exit.hero.phase!=='fire')
    throw Error('Lost dash, jump or fire input '+JSON.stringify([bank.hero,exit.hero]));
  // Queue a second tap with 53 ms of recharge left. Release everything
  // before the next tick. A pause must discard the pending dash.
  for(const pause of [false,true]){
    await p.evaluate(()=>window.qa.restartIsles());
    await p.keyboard.press('x');
    await p.evaluate(()=>window.qa.stepSim(68/120));
    await p.keyboard.down('d');
    await p.keyboard.press('x');
    await p.keyboard.up('d');
    const queued=await p.evaluate(()=>window.qa.stepSim(1/120));
    if(queued.hero.x!==0||queued.hero.phase==='parry')throw Error('Guard bypassed recharge');
    if(pause){
      await p.keyboard.press('Escape');
      await p.keyboard.press('Escape');
    }
    const {hero}=await p.evaluate(()=>window.qa.stepSim(26/120));
    if(hero.x!==(pause?0:4.2))throw Error('Unexpected buffered guard after pause='+pause);
  }
  for(const key of ['Space','ShiftLeft']){
    await p.evaluate(()=>window.qa.restartIsles());
    await p.keyboard.down('a');
    await p.keyboard.press(key);
    await p.keyboard.up('a');
    const {hero}=await p.evaluate(()=>window.qa.stepSim(22/120));
    if(hero.x!==-4.2)throw Error('Lost '+key+' direction '+JSON.stringify(hero));
  }
  await p.evaluate(()=>window.qa.restartIsles());
  for(const [label,n,delay] of [
    ['caught',0,0],['pulse',0,21],['kit',1,0],['spring',1,265],
    ['glacier',1,327],['otto',2,0],['wheel_road',2,308],['spike_crossing',2,293],['lava',2,327],['nell',3,0],
    ['heart_hop','heart',0],['roller','peak',173],['crown_peak',4,0]
  ])await captureAlley(label,()=>p.evaluate(a=>window.qa.alley(...a),[n,delay]));
  if(results.captures.heart_hop.spare!==1||results.captures.crown_peak.spare!==1)
    throw Error('Lost the spare heart on the way into the finale');
  await p.keyboard.press('f');
  await captureAlley('crown_close',()=>p.evaluate(()=>window.qa.stepSim(2.12)));
  await p.keyboard.press('f');
  const sliceEnd=await p.evaluate(()=>window.qa.complete());
  if(sliceEnd.cleared||sliceEnd.unlocked)throw Error('Short run wrote a campaign save');
  await p.screenshot({path:resolve(dir,'alley_end.png')});
  for(const ms of [0,142,295,478,540,870]){
    await p.evaluate(ms=>window.qa.curtain(ms/1000),ms);
    await p.screenshot({path:resolve(dir,'curtain_'+ms+'.png')});
  }
  await p.click('#menu');
  // Home belongs to Spring Valley: no record until there is a best time, then
  // that time. The Isles record this run just set shows on its own button.
  const record=p.locator('#record');
  if(await record.isVisible())throw Error('Home shows a record before any Valley run: '+await record.textContent());
  await p.focus('#alley');
  if(!await record.locator('.bests').isVisible())throw Error('Missing isles record');
  await p.focus('#valley');
  await p.evaluate(()=>window.qa.valleyBest('83.50'));
  if(!await record.isVisible()||!/^Spring Valley best\s*1:23$/.test(await record.textContent()))
    throw Error('Wrong Valley record: '+await record.textContent());
  await p.evaluate(()=>window.qa.valleyBest(null));
  if(await record.isVisible())throw Error('Valley record outlived its save');
  await p.evaluate(()=>window.qa.title());
  await p.screenshot({path:resolve(dir,'title_return.png')});
  // Lose after leaving Otto. The first live tick used to wipe both saved
  // counters, so compare to the instant the bell rang, after resuming.
  await p.click('#alley');
  const banked=await p.evaluate(()=>{
    window.qa.alley(2);
    const bell=window.qa.checkpoint();
    window.qa.alley('east');
    window.qa.loseIsles();
    return bell;
  });
  await p.click('#again');
  const restored=await p.evaluate(()=>{
    window.qa.stepSim(1/120);
    return window.qa.checkpoint();
  });
  if(!banked.parries||!banked.golden||JSON.stringify(restored)!==JSON.stringify(banked))
    throw Error('Lost a bell checkpoint '+JSON.stringify({banked,restored}));
  results.retry=restored;
  await p.keyboard.press('Escape');
  await p.click('#menu');
  await p.click('#story');
  const frame=async(label,seconds=0)=>{
    results.captures[label]=await p.evaluate(s=>window.qa.stepSim(s),seconds);
    await p.screenshot({path:resolve(dir,label+'.png')});
  };
  const route=async()=>{
    await p.keyboard.press('Escape');
    await p.getByRole('button',{name:'Route'}).click();
  };
  await frame('00_city');
  await p.keyboard.press('f');
  await frame('00_map');
  await p.keyboard.press('f');
  await route();
  await p.evaluate(()=>window.qa.album());
  await p.screenshot({path:resolve(dir,'00_story.png')});
  await p.click('#listen');
  for(const [label,time] of [['first',1.64],['cross',21.86],['bell',2.44],['sing',1.09]]){
    results.captures[label]=await p.evaluate(s=>window.qa.stepSim(s),time);
    await p.screenshot({path:resolve(dir,label+'.png')});
  }
  const finish=()=>p.evaluate(()=>window.qa.complete());
  const assisted=await finish();
  if(assisted.unlocked!==0||!assisted.assisted)throw Error('A demo unlocked a stage');
  await p.click('#again');
  await p.click('#go');
  const advance=n=>p.evaluate(n=>window.qa.advance(n),n);
  await p.keyboard.down('w');
  await frame('00_call',1.55);
  await p.keyboard.up('w');
  await p.keyboard.press('v');
  await frame('00_incoming',.69);
  if(results.captures['00_incoming'].foes[0]?.kind!=='bonk')throw Error('Missing Pogo');
  await advance(1);
  await p.screenshot({path:resolve(dir,'rescue.png')});
  await p.reload();
  await p.click('#story');
  await route();
  if(await p.textContent('#goal')!=='Find Otto')throw Error('Saved voice lost on reload');
  await p.click('#go');
  for(let i=2;i<=25;i++){
    const save=await advance(i);
    if(i%4===1){
      results.captures['district_'+i]=save;
      await p.screenshot({path:resolve(dir,'district_'+i+'.png')});
    }
  }
  const final=await finish();
  if(!final.cleared)throw Error('Missing finale');
  await p.screenshot({path:resolve(dir,'dawn.png')});
  await p.click('#again');
  results.storyCleared=await p.textContent('#hour')==='12:00 AM';
  if(!results.storyCleared)throw Error('Clock still stopped');
  await p.evaluate(()=>window.qa.restoreState());
  let prev=0;
  for(const [key,tick] of Object.entries(results.attract.frames).sort((a,b)=>a[1]-b[1])){
    const state=await p.evaluate(ticks=>window.qa.stepSim(ticks/120),tick-prev);
    if(state.tickNumber!==tick)throw Error('Mismatched frame '+key);
    results.captures[key]=state;prev=tick;
    await p.screenshot({path:resolve(dir,key+'.png')});
  }
  await p.getByRole('button',{name:'Take over'}).click();
  results.takeover=await p.locator('.guide').isVisible();
  await p.keyboard.press('Escape');
  results.paused=await p.locator('#modal').isVisible();
  await p.getByRole('button',{name:'Resume'}).click();
  results.resumed=await p.locator('#hud').isVisible();
  // Compare real keyboard events processed through main.js with equivalent
  // simulation inputs, including a pulse, held attack, diagonal and a jump.
  await p.evaluate(()=>{window.qa.restoreState();});
  await p.getByRole('button',{name:'Take over'}).click();
  const sim=new Fight();
  results.keyboardParity=[];
  for(const [ticks,keys,press] of [
    [12,['d','w'],{x:1,z:-1}],
    [26,['a','Space'],{x:-1,z:0,dash:true}],
    [12,['c'],{x:0,z:0,jump:true}],
    [20,['v'],{x:0,z:0,hit:true}],
    [163,['v'],{x:0,z:0,hit:true}],
    [136,[],{x:0,z:0}],
    [25,['d','x'],{x:1,z:0,parry:true}],
    [83,[],{x:0,z:0}],
    [8,['x'],{x:0,z:0,parry:true}],
    [92,['x','v'],{x:0,z:0,parry:true,hit:true}],
  ]){
    for(const k of keys)await p.keyboard.down(k);
    // Jump after dash has ended so buffering and raw inputs are comparable.
    const r=await p.evaluate(t=>window.qa.stepSim(t/120),ticks);
    for(const k of keys)await p.keyboard.up(k);
    for(let i=0;i<ticks;i++)sim.step({...press,dash:press.dash&&i===0,jump:press.jump&&i===0,parry:press.parry&&i===0});
    const h=sim.hero;
    results.keyboardParity.push({tick:r.tickNumber,keys,actual:r.hero,expected:{x:h.x,z:h.z,hp:h.hp,phase:h.phase},match:r.hero.phase===h.phase&&Math.abs(r.hero.x-h.x)<.006&&Math.abs(r.hero.z-h.z)<.006&&r.hero.hp===h.hp&&sim.score===r.score});
  }
  const replay=await p.evaluate(n=>{window.qa.restoreState();return window.qa.stepSim(n/120);},results.attract.frames['01_wind']);
  results.repeatable=JSON.stringify(replay)===JSON.stringify(results.captures['01_wind']);
  await p.getByRole('button',{name:'Take over'}).click();
  let r=replay;
  r=await p.evaluate(hp=>{
    let state;
    for(let i=0;i<300;i++){
      state=window.qa.stepSim(.05);
      if(state.hero.hp<hp)break;
    }
    return state;
  },replay.hero.hp);
  results.captures['24_hurt']=r;
  await p.screenshot({path:resolve(dir,'24_hurt.png')});
  await p.keyboard.press('f');
  results.captures['25_close']=await p.evaluate(()=>window.qa.stepSim(.66));
  await p.screenshot({path:resolve(dir,'25_close.png')});
  // Use the actual Practice selector and controls to compare both views on
  // identical ticks. The first grounded attack must be avoidable in either view.
  await p.keyboard.press('Escape');
  await p.click('#modal .back');
  await p.click('#train');
  const step=seconds=>p.evaluate(s=>window.qa.stepSim(s),seconds);
  for(const moving of [false,true]){
    await p.click('#spar');
    const before=await step(1.19);
    if(moving)await p.keyboard.down('ArrowRight');
    await p.keyboard.press('x');
    const shield=await step(.1);
    if(!shield.field||shield.hero.phase!=='parry'||(moving?
      shield.hero.x-before.hero.x<3:shield.hero.x!==before.hero.x))throw Error('Wrong Prism response');
    if(moving)await p.keyboard.up('ArrowRight');
    for(const camera of ['close','wide']){
      results.captures[(moving?'dash_':'guard_')+camera]=await step(0);
      await p.screenshot({path:resolve(dir,(moving?'dash_':'guard_')+camera+'.png')});
      await p.keyboard.press('f');
    }
    if((await step(.21)).field)throw Error('Guard still visible');
    await p.keyboard.press('Escape');
    await p.click('#modal .back');
  }
  await p.evaluate(()=>window.qa.lastHit());
  await frame('54_fork',.32);
  await frame('55_down',.49);
  await p.keyboard.press('Escape');
  await p.click('#modal .back');
  await p.click('#train');
  results.practice={};
  const options=Object.keys(roster);
  let current=options.indexOf('wheel');
  for(const [kind,at,delay] of [
    ['wheel',2.22,.57],['bunker',2.29,.51],['vault',2.42,.93],
    ['poles',2.35,.38],['stepper',2.39,.35],['die',2.5,.32],
    ['pincer',2.52,.38],['walker',2.79,.79],['bomb',2.73,.28],['rotor',2.3,.51]
  ]){
    while(options[current]!==kind){
      await p.click('#next');
      current=(current+1)%options.length;
    }
    await p.evaluate(()=>window.qa.preview());
    await p.screenshot({path:resolve(dir,kind+'_select.png')});
    await p.click('#spar');
    const locked=await step(at);
    if(locked.foes[0].kind!==kind||!locked.foes[0].locked||locked.foes[0].phase!=='wind')throw Error('Unexpected practice pose '+kind);
    await p.screenshot({path:resolve(dir,kind+'_close.png')});
    await p.keyboard.press('f');
    await step(0);
    await p.screenshot({path:resolve(dir,kind+'_wide.png')});
    const strike=await step(delay);
    if(strike.foes[0].phase!==(kind==='bomb'?'recover':'strike'))throw Error('Unexpected release '+kind);
    await p.screenshot({path:resolve(dir,kind+'_live.png')});
    await p.keyboard.press('f');
    await step(0);
    await p.screenshot({path:resolve(dir,kind+'_action.png')});
    results.practice[kind]={locked,strike};
    await p.keyboard.press('Escape');
    await p.click('#modal .back');
  }
  const mobile = await b.newPage({ viewport: { width: 896, height: 560 }, hasTouch: true });
  mobile.on('pageerror', e => results.pageErrors.push(e.message));
  mobile.on('console', m => { if (m.type() === 'error') results.consoleErrors.push(m.text()); });
  mobile.on('requestfailed', r => results.failedRequests.push(r.url()));
  await mobile.goto(pathToFileURL(file).href + '?qa=1');
  await mobile.tap('#alley');
  await mobile.evaluate(()=>window.qa.stepSim(.06));
  await mobile.screenshot({path:resolve(dir,'touch_isles.png')});
  for(const [id,key] of [['punch','Enter'],['parry','Space'],['jump','Enter']]){
    await mobile.evaluate(()=>window.qa.restartIsles());
    await mobile.focus('#'+id);
    await mobile.keyboard.press(key);
    const {hero}=await mobile.evaluate(()=>window.qa.stepSim(.05));
    if(id==='jump'?hero.y<=0:hero.phase!==(id==='parry'?'parry':'fire'))
      throw Error('Button activation lost on '+id+' '+JSON.stringify(hero));
  }
  await mobile.evaluate(()=>window.qa.restartIsles());
  await mobile.evaluate(()=>window.qa.alley(0,8));
  if(await mobile.textContent('#punch')!==await mobile.textContent('#attackName'))throw Error('Stale touch action');
  await mobile.screenshot({path:resolve(dir,'touch_catch.png')});
  // A player can still be steering and firing as the stage unfolds. The
  // held buttons survive, but a last-moment jump belongs to the islands.
  await mobile.evaluate(()=>window.qa.alley('entry'));
  await mobile.keyboard.down('d');
  await mobile.keyboard.down('v');
  await mobile.keyboard.press('c');
  const carry=await mobile.evaluate(()=>window.qa.stepSim(.135));
  if(carry.hero.x<.15||carry.hero.y!==0||carry.hero.phase!=='fire'||carry.foes[0]?.kind!=='bruiser')
    throw Error('Lost held controls or buffered a jump at Crown Peak '+JSON.stringify(carry.hero));
  await mobile.keyboard.up('d');
  await mobile.keyboard.up('v');
  await mobile.tap('#touchMap');
  await mobile.evaluate(()=>window.qa.stepSim(.05));
  if(await mobile.textContent('#touchMap')!=='Wide')throw Error('No close touch camera');
  await mobile.screenshot({path:resolve(dir,'touch_duel.png')});
  await mobile.reload();
  await mobile.tap('#story');
  await mobile.evaluate(()=>window.qa.stepSim(.06));
  await mobile.tap('#touchMap');
  await mobile.evaluate(()=>window.qa.stepSim(0));
  if(await mobile.textContent('#touchMap')!=='Street')throw Error('No touch map');
  await mobile.screenshot({path:resolve(dir,'touch.png')});
  await mobile.tap('#touchMap');
  await mobile.evaluate(()=>window.qa.stepSim(0));
  if(await mobile.textContent('#touchMap')!=='Map')throw Error('No touch street view');
  await mobile.reload();
  await mobile.evaluate(()=>{window.qa.restoreState();window.qa.stepSim(.05);});
  const tip=await mobile.locator('#prompt').boundingBox(),bar=await mobile.locator('#demoBar').boundingBox();
  if(!tip||!bar||tip.y+tip.height>bar.y)throw Error('Demo bar covers the touch hint');
  // Watch on the home screen plays Spring Valley, and Take over hands it back.
  await mobile.reload();
  await mobile.tap('#watch');
  const watching=()=>mobile.evaluate(()=>document.body.classList.contains('stage')&&document.body.classList.contains('watching'));
  // The curtain covers the wait while the valley is built, then gets out of the way.
  if(!await mobile.locator('#curtain').isVisible())throw Error('No curtain over the wait');
  await mobile.waitForFunction(()=>document.body.classList.contains('stage'),null,{timeout:60000});
  await mobile.locator('#curtain').waitFor({state:'hidden',timeout:60000});
  if(!await watching()||!await mobile.locator('#demoBar').isVisible())throw Error('Watch does not play the valley');
  await mobile.tap('#take');
  if(await watching()||await mobile.locator('#demoBar').isVisible())throw Error('No take over in the valley');
  } finally {
    await b.close();
    await writeFile(resolve(dir, 'telemetry.json'), JSON.stringify(results, null, 2));
  }
  console.log('Captured', Object.keys(results.captures).length, 'frames, errors', results.pageErrors, results.consoleErrors, results.failedRequests);
  const failures = [];
  if (results.pageErrors.length) failures.push(`pageErrors (${results.pageErrors.length})`);
  if (results.consoleErrors.length) failures.push(`consoleErrors (${results.consoleErrors.length})`);
  if (results.failedRequests.length) failures.push(`failedRequests (${results.failedRequests.length})`);
  if (!results.repeatable) failures.push('repeatable');
  if (!results.takeover) failures.push('takeover');
  const parityFails = results.keyboardParity.filter(t => !t.match);
  if (parityFails.length) failures.push(`keyboardParity (ticks: ${parityFails.map(t => t.tick).join(', ')})`);
  if (!results.paused) failures.push('paused');
  if (!results.resumed) failures.push('resumed');
  if (failures.length) {
    console.error('Capture checks failed:', failures.join(', '));
    process.exitCode = 1;
  }
}

await main();
