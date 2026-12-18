// Run the real encounter loop with fixed input policies. No test-only damage, HP or speed.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Fight, STEP, rounds } from '../src/combat/fight.js';
import { demoInput } from '../src/combat/demo.js';

function chase(f) {
  const h=f.hero,d=a=>Math.hypot(a.x-h.x,a.z-h.z);
  const a=f.foes.filter(a=>a.hp&&a.phase!=='enter').sort((a,b)=>d(a)-d(b))[0];
  return a?{x:(a.x-h.x)/(d(a)||1),z:(a.z-h.z)/(d(a)||1),hit:true}:{x:0,z:0};
}
const sec=t=>+(t*STEP).toFixed(3);
function trial(input,detail=false){
  let fury=false,counters=0,encores=0,heals=0,hitAt=null;
  const backInAction=[];
  let hurt=0,perfect=0,frozen=0,blocked=0,teleports=0,peak=0,overlaps=0,elapsed=0,empty=0,longest=0;
  const lifetimes=new Map(),stages=[],frames={},attacks={},spawns=new Set();
  const f=new Fight(e=>{
    if(e.type==='hurt'){hurt++;hitAt=elapsed;}
    if(e.type==='heal')heals++;
    if(e.type==='roar')fury=true;
    if(e.type==='perfect')perfect++;
    if(e.label==='COUNTER!')counters++;
    if(e.label==='ENCORE!')encores++;
  });
  let last=f.index;
  for(;elapsed<300/STEP&&!['win','lose'].includes(f.status);elapsed++){
    const h=f.hero,x=h.x,z=h.z;
    if(f.status!=='live'&&f.index<rounds.length-1&&f.kos>0)blocked++;
    if(f.freeze>0)frozen++;
    f.step(input(f));
    if(hitAt!==null&&h.phase!=='stun'&&h.hp){backInAction.push(sec(elapsed-hitAt));hitAt=null;}
    if(Math.hypot(h.x-x,h.z-z)>1)teleports++;
    if(last!==f.index){
      if(f.foes.some(a=>a.hp&&spawns.has(a)))overlaps++;
      last=f.index;
    }
    if(f.index>=stages.length)stages.push({title:f.title,at:sec(elapsed)});
    const live=f.foes.filter(a=>a.hp);
    peak=Math.max(peak,live.length);
    if(live.length===0)longest=Math.max(longest,++empty);else empty=0;
    for(const a of f.foes){
      if(!spawns.has(a)){
        spawns.add(a);
        lifetimes.set(a,{kind:a.kind,entered:sec(elapsed),attacks:0});
      }
      const record=lifetimes.get(a);
      if(a.hp&&a.phase==='idle'&&record.active===undefined)record.active=sec(elapsed);
      if(!a.hp&&record.ko===undefined){
        record.ko=sec(elapsed);
        record.seconds=+(record.ko-(record.active??record.entered)).toFixed(2);
      }
      // The Roller pops on the last wind frame, with no travel phase.
      if(a.mode==='pop'&&record.prev==='wind'){
        record.attacks++;attacks.bomb=(attacks.bomb||0)+1;
      }else if(['strike','jab','hook','spin','flat'].includes(a.phase)&&record.prev!==a.phase){
        record.attacks++;attacks[a.mode]=(attacks[a.mode]||0)+1;
      }
      record.prev=a.phase;
    }
    const at=(key,condition)=>{if(condition)frames[key]??=elapsed+1;};
    for(const a of live){
      if(a.kind==='wheel'){
        at('33_brakes',a.phase==='wind'&&a.p>.32&&!a.locked);
        at('34_ricochet',a.phase==='wind'&&a.p>.77);
        at('35_bounce',a.phase==='bounce'&&a.p>.245);
      }
      if(a.kind==='bunker'){
        at('36_bunker',a.phase==='wind'&&a.p>.76);
        at('37_blades',a.phase==='strike'&&a.p>.23);
        at('38_return',a.phase==='strike'&&a.p>.63);
      }
      if(a.kind==='vault'){
        at('39_vault',a.phase==='wind'&&a.p>.79);
        at('40_salvo',a.phase==='strike'&&a.p>.364);
        at('41_blast',a.phase==='strike'&&a.p>.604);
      }
    }
    at('26_guard',h.phase==='parry'&&h.p>.14);
    at('27_parry',h.phase==='deflect'&&h.p>.24);
    at('28_encore',f.hands.every(b=>b.phase==='out'&&b.power&&b.age>=.085));
    at('42_stepper',live.some(a=>a.kind==='stepper'&&a.phase==='wind'&&a.p>.73));
    at('43_die',live.some(a=>a.kind==='die'&&a.phase==='wind'&&a.p>.81));
    at('44_frost',live.some(a=>a.mode==='frost'&&a.phase==='wind'&&a.p>.84));
    at('45_prop',live.some(a=>a.kind==='rotor'&&a.phase==='wind'&&a.p>.83));
    at('46_loop',live.some(a=>a.kind==='rotor'&&a.phase==='strike'&&a.p>.17));
    at('47_pull',live.some(a=>a.kind==='poles'&&a.phase==='wind'&&a.p>.83));
    at('48_snap',live.some(a=>a.kind==='poles'&&a.phase==='strike'&&a.p>.27));
    at('49_countdown',live.some(a=>a.kind==='bomb'&&a.phase==='wind'&&a.p>.78));
    at('50_pop',live.some(a=>a.kind==='bomb'&&a.mode==='pop'&&a.p>.1));
    at('29_air',h.jump&&h.y>.9&&f.hands.some(b=>b.phase==='out'));
    at('30_glide',h.glide&&h.p>.1);
    at('31_wizard',live.some(a=>a.kind==='wizard'&&a.phase==='wind'&&a.p>.56&&a.mode==='wizard'));
    at('32_shoot',f.hands.some(b=>b.phase==='out'&&b.age>=.121));
    at('20_tracking',live.some(a=>a.kind==='kick'&&a.phase==='wind'&&a.p>.3&&!a.locked));
    at('21_commit',live.some(a=>a.kind==='kick'&&a.phase==='wind'&&a.p>.78&&a.locked));
    at('22_wizard',f.rings.some(w=>!w.passed&&w.r>1.2));
    at('23_roar',live.some(a=>a.phase==='roar'&&a.p>.26));
    at('01_wind',live.some(a=>a.kind==='bonk'&&a.phase==='wind'&&a.p>.83));
    at('02_leap',live.some(a=>a.kind==='bonk'&&a.phase==='strike'&&a.p>.28));
    at('03_impact',live.some(a=>a.kind==='bonk'&&a.phase==='strike'&&a.p>.68));
    at('04_handoff',f.index===1&&(f.status==='ready'||live.some(a=>a.phase==='enter'&&a.p>.45)));
    at('05_pincer',live.length>1&&live.some(a=>a.phase==='wind'&&a.p>.72));
    at('06_gate',f.gate&&f.gate.saw.p>.65);
    at('07_drill',live.some(a=>a.kind==='drill'&&a.phase==='strike'&&a.p>.52));
    at('08_trio',live.length===3&&live.some(a=>a.phase==='wind'&&a.p>.8));
    at('09_boss',live.some(a=>a.kind==='bruiser'&&a.phase==='wind'&&a.p>.8));
    at('10_spin',live.some(a=>a.phase==='spin'&&a.p>.29));
    at('11_unfold',live.some(a=>a.phase==='flat'&&a.p>.42));
    at('12_fury',live.some(a=>a.phase==='roar'&&a.p>.55));
    at('13_final',live.some(a=>a.enraged&&a.phase==='wind'&&a.p>.81));
    at('14_recover',live.some(a=>a.kind==='bonk'&&a.phase==='recover'&&a.p>.28));
    at('15_kick',live.some(a=>a.kind==='kick'&&a.phase==='strike'&&a.p>.29));
    at('16_refold',live.some(a=>a.mode==='flat'&&a.phase==='recover'&&a.p>.38));
    at('17_ripple',live.some(a=>a.phase==='roar'&&a.p>.93));
    at('18_counter',counters>0&&f.freeze>0);
    at('51_split',f.foes.some(a=>a.kind==='bruiser'&&a.phase==='die'&&a.p>.46));
    at('52_chord',f.foes.some(a=>a.kind==='bruiser'&&a.phase==='die'&&a.p>.874));
    at('53_bonk',f.foes.some(a=>a.kind==='bonk'&&a.phase==='die'&&a.p>.46));
    at('19_finish',f.index===rounds.length-1&&f.foes.some(a=>a.phase==='die'&&a.p>.26));
  }
  const enemies=[...lifetimes.values()].map(({prev,...other})=>other);
  const lives=enemies.filter(a=>a.seconds!==undefined&&a.kind!=='bruiser').map(a=>a.seconds).sort((a,b)=>a-b);
  const median=lives.length?+((lives[(lives.length-1)>>1]+lives[lives.length>>1])/2).toFixed(2):0;
  return {outcome:f.status,lastStage:f.title,fury,time:sec(elapsed),counters,parries:f.parries,encores,heals,backInAction,kos:f.kos,hp:f.hero.hp,hurt,perfect,bank:f.bank,
    medianRegularSeconds:median,peak,overlaps,teleports,nonFinalBreakSeconds:sec(blocked),hitStopSeconds:sec(frozen),
    ...(detail?{stages,enemies,attacks,frames}:{})};
}
// Sample at 20 Hz and periodically hold a dodge for 150 ms too long. This is a
// reproducible timing perturbation, not a stand-in for human playtest data.
function lateInput(interval){
  let poll=0,prev={},count=0,wait=0,press=null;
  return f=>{
    if(poll++%6===0)prev=demoInput(f);
    const input={...prev,jump:false,dash:false,parry:false};
    if(!wait&&(prev.jump||prev.dash||prev.parry)){
      press={...prev};
      wait=++count%interval===0?19:1;
    }
    prev.jump=prev.dash=prev.parry=false;
    if(wait&&--wait===0)return press;
    return input;
  };
}
export function measure(){
  return {attract:trial(demoInput,true),chaseAndHold:trial(chase),standAndHold:trial(()=>({x:0,z:0,hit:true})),
    delayedAt20Hz:Object.fromEntries([2,3,4,5,6].map(n=>['every_'+n,trial(lateInput(n))]))};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(measure(), null, 2));
}
