// Imported only by capture.mjs. A continuous run driven by the same buttons
// and simulation as play. Each sample is the first match after the last one.
import {alleyPilot} from './coursePilot.js';
import {demoInput} from '../combat/demo.js';
import {finale} from '../world/song.js';
import {catchIn} from '../core/timing.js';
import {STEP} from '../combat/fight.js';

const boss=f=>!f.city&&f.foes.find(a=>a.kind==='bruiser');
const samples=[
  ['beach',()=>true],
  ['locked',f=>f.foes.some(a=>a.locked&&a.phase==='wind'&&a.p>=.84)],
  ['ready',f=>f.lesson?.label&&!f.lesson.ready&&f.lesson.rate<.79],
  ['mint',f=>f.lesson?.ready],
  ['catch',f=>f.parries>0,13],
  ['kit',f=>f.voices===1,45],
  ['glacier',f=>f.surface?.index===1,122],
  ['return_hit',f=>f.surface?.index===1&&f.ringing(1),6],
  ['otto',f=>f.voices===2,40],
  ['crossing',f=>f.voices===2&&Math.abs(f.hero.x)<3],
  ['salvo',f=>f.voices===2&&f.foes.some(a=>a.shots?.filter(b=>b.launched&&!b.landed).length>=2),6],
  ['flight',()=>true,30],
  ['third_voice',f=>f.voices===3,52],
  ['heart',f=>f.heart>0],
  ['island_hit',f=>f.city&&f.kos>0],
  ['island_split',f=>f.city&&f.foes.some(a=>a.phase==='die'&&a.p>=.44)],
  ['advance',f=>f.city&&!f.foes.some(a=>a.phase==='die'),7],
  ['conductor',f=>f.foes.some(a=>a.mode==='conductor'&&a.phase==='strike'&&a.p>.22)],
  ['duel',f=>f.city&&f.bell?.index===finale,8],
  ['ding',f=>f.city&&f.approach>.092],
  ['seating',f=>f.city&&f.approach>.288],
  ['changeover',f=>f.city&&f.approach>.42],
  ['champion',f=>boss(f)?.phase==='enter'&&boss(f).p>=.51],
  ['windup',f=>boss(f)?.phase==='wind'&&boss(f).locked],
  ['jab',f=>boss(f)?.phase==='jab'&&boss(f).p>.07],
  ['reply',f=>!f.city&&f.parries>0,26],
  ['hook',f=>boss(f)?.phase==='wind'&&boss(f).mode==='hook'&&boss(f).locked],
  ['duet',f=>f.hero.chord===2,16],
  ['counter',f=>f.hands.some(h=>h.phase==='out'&&h.chord===2),4],
  ['contact',f=>boss(f)?.duetAt!=null,3],
  ['recoil',f=>f.time-boss(f)?.duetAt>=.123],
  ['opening',f=>boss(f)?.phase==='recover',8],
  ['slip',f=>f.hero.counter>0&&f.hero.y>.42,6],
  ['fury',f=>boss(f)?.phase==='roar'&&boss(f).p>=.62],
  ['bound',f=>boss(f)?.phase==='bound'&&boss(f).p>=.47],
  ['spin_lock',f=>boss(f)?.enraged&&boss(f).phase==='wind'&&boss(f).mode==='spin'&&boss(f).locked&&boss(f).p>.81],
  ['spin_live',f=>boss(f)?.phase==='spin'&&boss(f).p>.016&&!boss(f).contacts.has(f.hero)],
  ['fury_attack',f=>boss(f)?.enraged&&['spin','flat','hook','jab'].includes(boss(f).phase)&&boss(f).p>.24],
  ['clearance',f=>boss(f)?.phase==='spin'&&boss(f).contacts.has(f.hero),8],
  ['first_bell',f=>f.crownEcho?.phase==='cue'&&f.crownEcho.beat===1,12],
  ['count_in',f=>f.crownEcho?.phase==='cue'&&f.crownEcho.beat===3,9],
  ['echo',f=>f.crownEcho?.wave?.r>1.25],
  ['echo_edge',f=>f.crownEcho?.wave?.r>3.1],
  ['echo_return',f=>f.parries>=3&&!f.crownEcho,16],
  ['organ_leap',f=>f.backbeat&&boss(f)?.y>1.4],
  ['organ_lift',f=>f.backbeat&&f.time-f.backbeat.at>.62],
  ['key_sweep',f=>f.backbeat?.launched&&f.backbeat.z>-3.54],
  ['key_jump',f=>f.backbeat?.passed&&f.hero.y>1,4],
  ['key_reprise',f=>f.backbeat?.row===2&&f.backbeat.launched&&f.backbeat.z>f.hero.z-1.82],
  ['key_catch',f=>!!f.backbeat?.returned,16],
  ['knockout',f=>boss(f)?.phase==='die'&&boss(f).p>=.46],
  ['chorus',f=>f.status==='win']
];

function hudText() {
  const fields = ['total', 'round', 'score', 'unit', 'combo', 'prompt', 'attackName', 'punch', 'form', 'brief', 'banner', 'recap'];
  const result = {};
  for (const name of fields) {
    const e = document.getElementById(name);
    if (e?.getClientRects().length && e.textContent) result[name] = e.textContent;
  }
  const bar = document.getElementById('bar');
  const icons = document.getElementById('chorus');
  if (icons?.getClientRects().length) result.voices = icons.getAttribute('aria-label');
  if (bar?.firstElementChild && bar.getClientRects().length) {
    const ratio = new DOMMatrixReadOnly(getComputedStyle(bar.firstElementChild).transform).a;
    const hp = Number(bar.getAttribute('aria-valuenow')), max = Number(bar.getAttribute('aria-valuemax'));
    result.bossBar = { hp, max, fill: ratio };
    if (Math.abs(hp / max - ratio) > 0.0001) throw Error('Visible bar disagrees with health');
  }
  return result;
}
// Keep a fixed 30 Hz grid and insert any checkpoints between grid ticks.
// An inserted frame takes only its share of the time until the next grid tick.
const stride=Math.round(1/(30*STEP));
function continuousFrames(view,drawGame,finish){
  const {floor,sparks,renderer}=view;
  const capacity={warningVertices:floor.pos.count,warningIndices:floor.indices.count,sparks:sparks.instanceMatrix.count};
  const report={frames:0,extraFrames:0,capacity,peaks:{},peakTicks:{}};
  let last=-1;
  function paint(tick,won=false){
    if(last===tick)return;
    if(tick-last>stride)throw Error('Skipped continuous frame at tick '+tick);
    if(won)finish();
    else drawGame(last<0?0:(tick-last)*STEP);
    last=tick;
    const {render,memory,programs}=renderer.info;
    if(!render.calls||!render.triangles||renderer.getContext().isContextLost())
      throw Error('Missing WebGL frame at tick '+tick);
    report.frames++;
    if(tick%stride)report.extraFrames++;
    const counts={calls:render.calls,triangles:render.triangles,warningVertices:floor.n,
      warningIndices:floor.i,sparks:sparks.count,geometries:memory.geometries,
      textures:memory.textures,programs:programs.length};
    for(const [key,value] of Object.entries(counts)){
      if(!Number.isFinite(value)||value<0||(key in capacity&&value>capacity[key]))
        throw Error('Invalid '+key+' at tick '+tick);
      if(key in report.peaks&&value<=report.peaks[key])continue;
      report.peaks[key]=value;
      report.peakTicks[key]=tick;
    }
  }
  return {paint,report};
}

export function createRun({current,reset,drawGame,snapshot,drive,view,finish}){
  let route,ticks,inputs,frames,actions,previous;
  return (index,continuous=false)=>{
    if(index===0){
      reset();route=alleyPilot(current(),-1,true);
      frames=continuous?continuousFrames(view,drawGame,finish):null;
      ticks=0;actions=[];previous={};inputs={fireTicks:0,jumpTicks:0,guardTicks:0,moveTicks:0};
    }
    const [label,match,delay=0]=samples[index];
    const advance=()=>{
      const f=current();
      // Render before leaving the tick, once we know it wasn't a checkpoint.
      if(frames&&ticks%stride===0)frames.paint(ticks);
      if(++ticks>Math.round(120/STEP)||f.status!=='live')throw Error('Missed '+label+' at '+ticks+' '+f.status+' '+f.title);
      const move=f.city?route.next().value:demoInput(f);
      if(!move)throw Error('Pilot stopped before '+label);
      // Individual action edges keep a fast parry auditable even when
      // the next exact screenshot is already at its reaction pose.
      for(const [key,button] of [['parry','X'],['jump','C'],['hit','V']]){
        if(!!move[key]===!!previous[key])continue;
        const h=f.hero;
        actions.push({tick:ticks,button,down:!!move[key],moving:!!(move.x||move.z),
          due:catchIn(f),charge:h.chord,hp:h.hp});
      }
      previous=move;
      if(move.hit)inputs.fireTicks++;
      if(move.parry)inputs.guardTicks++;
      if(move.jump)inputs.jumpTicks++;
      if(move.x||move.z)inputs.moveTicks++;
      drive(move,!!frames);
    };
    while(!match(current()))advance();
    for(let i=0;i<delay;i++)advance();
    const f=current(),start=performance.now();
    if(frames)frames.paint(ticks,f.status==='win');
    else drawGame(0);
    const snap=snapshot();
    if(snap.tickNumber!==ticks)throw Error('Incorrect frame index');
    if(f.status==='win'){
      if(!frames)finish();
      if(!view.bowTriangle.visible||view.singerCount!==3||!view.actors.bruiser.root.visible)throw Error('Incomplete curtain call');
    }
    const {calls,triangles}=view.renderer.info.render;
    const submitMs=+(performance.now()-start).toFixed(2);
    const hud=hudText();
    if(label==='duel'&&(hud.attackName||hud.punch)!=='Duel')throw Error('Missing triangle prompt');
    if(f.approach>.14&&view.singerCount!==3)throw Error('Incomplete audience');
    if(!!f.backbeat!==!!view.roll?.visible)throw Error('Keyboard visibility out of sync');
    if(hud.bossBar&&hud.bossBar.hp!==boss(f)?.hp)throw Error('HUD reports stale boss health');
    if(view.sparks.count>view.sparks.instanceMatrix.count)throw Error('Particle capacity exceeded');
    const last=index===samples.length-1;
    return {label,...snap,seconds:+(ticks*STEP).toFixed(3),status:f.status,inputs,actions:actions.splice(0),
      scoreScope:f.city?'islands':'boss',voices:f.voices,mask:f.mask,tuned:f.tuned,golden:f.short?.golden||0,
      lesson:f.lesson?.label?{cue:f.lesson.label,ready:f.lesson.ready,rate:f.lesson.rate}:null,
      guard:f.crownGuard,charge:f.hero.chord,parries:f.parries+(f.city?0:f.short?.parries||0),
      echo:f.crownEcho&&{phase:f.crownEcho.phase,beat:f.crownEcho.beat,r:f.crownEcho.wave?.r},
      backbeat:f.backbeat&&{row:f.backbeat.row,z:f.backbeat.z,live:f.backbeat.launched,turned:!!f.backbeat.returned},
      kos:f.kos+(f.city?0:f.short?.kos||0),hands:f.hands.map(h=>h.phase),target:f.targetFoe?.kind,
      hud,calls,triangles,rockets:view.rockets.count,sparks:view.sparks.count,
      sparkCapacity:view.sparks.instanceMatrix.count,choir:view.singerCount,warningVertices:view.floor.n,warningCapacity:view.floor.pos.count,
      submitMs,last,...(frames&&last?{continuous:frames.report}:{})};
  };
}
