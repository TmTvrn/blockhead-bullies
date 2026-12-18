import {demoInput} from '../src/combat/demo.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Fight, STEP, MAX_HP, GUARD, PRISM_MOVE, GUARD_BUFFER, GLIDE, PARRY, RIPOSTE, roster, rounds } from '../src/combat/fight.js';

const idle = { x: 0, z: 0, hit: false, dash: false, jump: false };
const fire = { ...idle, hit: true };
const guard = { ...idle, parry: true };
const shots = types => types.filter(k=>k==='shoot'||k==='encore');

function until(fight, condition, seconds, input = idle) {
  for (let i = 0; i < Math.ceil(seconds / STEP); i++) {
    if (condition()) return;
    fight.step(typeof input === 'function' ? input(fight) : input);
  }
  assert.ok(condition(), `Timed out waiting for ${condition} in ${fight.title} (${fight.status})`);
}

function start(practice = '', index = 0) {
  const events = [];
  const fight = new Fight(e => events.push(e), practice, index);
  until(fight, () => fight.foes[0].phase === 'idle', 2);
  return { fight, events, hero: fight.hero, foe: fight.foes[0] };
}

test('practice starts live and allows movement during a safe entrance', () => {
  const events = [];
  const fight = new Fight(e => events.push(e.type), 'bonk');
  const {hero, foes:[foe]} = fight;
  assert.equal(fight.status, 'live');
  assert.equal(foe.phase, 'enter');
  fight.step({...fire, x:1});
  assert.ok(hero.x > 0);
  assert.equal(hero.phase, 'fire');
  until(fight, () => events.includes('land'), 1);
  // Shoot directly through the landing pad before the entrance finishes.
  hero.x = foe.x;
  hero.z = foe.z + 1.5;
  hero.yaw = Math.PI;
  until(fight, () => foe.phase === 'idle', .3, fire);
  assert.ok(Math.abs(fight.time-.94) < STEP);
  assert.equal(foe.hp, foe.max);
  assert.equal(events.filter(e=>e==='land').length, 1);
  assert.deepEqual(shots(events),['shoot','shoot']);
  assert.ok(!events.includes('hurt'));
});

function pair(index) {
  const state = start('',index);
  const {fight} = state;
  fight.nextAttack = 100;
  until(fight, () => fight.foes.length===2 && fight.foes.every(a=>a.phase==='idle'),4);
  return state;
}

test('reinforcements arrive one by one and land away from the first fighter', () => {
  const {fight, events, foe} = start('',1);
  assert.deepEqual(fight.foes.map(a=>a.kind), ['kick']);
  assert.deepEqual(fight.pending, ['mimic']);
  const arrival = fight.arrivalAt;
  until(fight,()=>fight.foes.length===2,4);
  const second = fight.foes[1];
  assert.ok(fight.time >= arrival && fight.time < arrival+STEP);
  assert.equal(second.phase,'enter');
  assert.equal(second.kind,'mimic');
  assert.ok(Math.hypot(foe.x-second.landing.x,foe.z-second.landing.z)>2.75);
  fight.contact(foe, second, 1);
  assert.equal(second.hp, second.max);
  assert.equal(events.filter(e=>e.type==='arrive').length,2);
});

test('diagonal input is normalized and a dash respects the arena edge and cooldown', () => {
  const { fight, hero, events } = start();
  fight.step({ ...idle, x: 1, z: 1 });
  const diagonal = Math.hypot(hero.x, hero.z - 3);
  const before = hero.x;
  fight.step({ ...idle, x: 1 });
  assert.ok(Math.abs(hero.x - before - diagonal) < 1e-8);

  hero.x = 9;
  const dash = { ...idle, x: 1, dash: true };
  fight.step(dash);
  assert.equal(hero.phase, 'dash');
  assert.ok(hero.inv > 0);
  until(fight, () => hero.phase !== 'dash', .5);
  assert.equal(hero.x, 10 - hero.r);
  fight.step(dash);
  assert.equal(events.filter(e => e.type === 'dash').length, 1);
});

test('held fire alternates, each hand connects once and recovery takes double damage', () => {
  const { fight, foe, hero, events } = start();
  foe.x = hero.x;
  foe.z = hero.z - 2;
  foe.duration = 5;
  until(fight, () => foe.hp < foe.max, .3, fire);
  assert.equal(foe.hp, foe.max - 1);
  fight.recover(foe);
  until(fight, () => events.some(e => e.type === 'smash'), 1, fire);
  assert.equal(foe.hp, foe.max - 3);
  const launches=events.filter(e=>e.type==='shoot');
  assert.equal(launches.length,2);
  assert.ok(launches[0].x>hero.x&&launches[1].x<hero.x);
  assert.equal(fight.hands.length,2);
  assert.equal(fight.hands,hero.hands);
  assert.equal(fight.chain, 2);
  assert.equal(fight.bestChain, 2);
});

test('a ring hurts once on the ground and can be cleared by a single jump or dash', () => {
  for (const action of ['idle', 'jump', 'dash']) {
    const { fight, hero, events } = start();
    const wave = { x: 0, z: hero.z - 2, r: .1, passed: false };
    fight.rings.push(wave);
    fight.step({ ...idle, jump: action === 'jump', dash: action === 'dash' });
    until(fight, () => wave.passed, 1);
    const after = fight.time + .35;
    until(fight, () => fight.time >= after, .5);
    assert.equal(wave.passed, true);
    assert.equal(hero.hp, MAX_HP - Number(action === 'idle'), action);
    assert.equal(events.filter(e => e.type === 'hurt').length, Number(action === 'idle'));
  }
});

test('a wizard in solo practice releases a ring that reaches a stationary player', () => {
  const { fight, hero, events } = start('wizard');
  until(fight, () => fight.rings.length > 0, 5);
  until(fight, () => events.some(e => e.type === 'hurt'), 3);
  assert.equal(hero.hp, MAX_HP);
});

test('a dodged charge can bank a bully once per swing, even across multiple frames', () => {
  const { fight, hero } = pair(1);
  const [kicker, mimic] = fight.foes;
  mimic.x = hero.x;
  mimic.z = hero.z;
  fight.step({ ...idle, dash: true });
  const center = { x: mimic.x, z: mimic.z };
  for (let i = 0; i < 3; i++) fight.contact(kicker, center, 1);
  assert.equal(hero.hp, MAX_HP);
  assert.equal(mimic.hp, mimic.max - 3);
  assert.equal(fight.bank, 1);
  assert.equal(mimic.phase, 'stun');
  mimic.hp = 3;
  fight.prepare(kicker);
  fight.contact(kicker, center, 1);
  assert.equal(fight.kos, 1);
  assert.equal(fight.bank, 2);
});

function setGate({corner=false, busy=false}={}) {
  const state=pair(2);
  const {fight,hero}=state;
  const [wizard,saw]=fight.foes;
  Object.assign(hero,{x:0,z:2});
  Object.assign(saw,{x:0,z:-3,cycle:0});
  Object.assign(wizard,corner ? {x:-8,z:-5.07} : {x:-5,z:-3});
  if(busy)fight.prepare(wizard);
  fight.prepare(saw);
  assert.equal(fight.gate,null);
  until(fight,()=>saw.locked,1);
  return {...state,wizard,saw};
}

test('the saw opens a gate at lock only if the wizard is idle', () => {
  const {fight,wizard} = setGate({busy:true});
  assert.equal(fight.gate,null);
  assert.equal(wizard.mode,'wizard');
});

test('the saw exits the gate in bounds and reaches the wizard before hitting a wall', () => {
  const {fight,wizard,saw}=setGate();
  assert.equal(fight.gate.wizard,wizard);
  assert.equal(wizard.mode,'gate');
  until(fight,()=>fight.gate?.used,2,{...idle,x:1});
  const {exit}=fight.gate;
  assert.ok(Math.abs(exit.x)<=10-saw.r);
  until(fight,()=>fight.bank>0,1);
  assert.equal(wizard.hp,wizard.max-3);
});

test('a knockout hands off immediately without freezing or resetting the player', () => {
  const {fight, hero, foe, events} = start();
  hero.hp -= 2;
  hero.x = 3;
  fight.damage(foe,foe.hp,hero);
  const right = {...idle,x:1};
  until(fight,()=>fight.index===1,.3,right);
  assert.equal(fight.status,'live');
  assert.ok(hero.x>3);
  assert.equal(hero.hp,MAX_HP-2);
  assert.equal(fight.kos,1);
  assert.ok(fight.score>0);
  assert.equal(foe.phase,'die');
  assert.ok(fight.foes.includes(foe));
  assert.ok(fight.foes.some(a=>a.kind==='kick'&&a.phase==='enter'));
  const x=hero.x;
  fight.damage(foe,1,hero);
  until(fight,()=>!fight.foes.includes(foe),.65,right);
  assert.ok(hero.x>x+2);
  assert.equal(events.filter(e=>e.type==='ko').length,1);
  assert.equal(fight.kos,1);
});

test('a wounded straggler can overlap the next chapter, but never the boss', () => {
  for(const index of [0,rounds.length-2]){
    const {fight, foe, hero}=index?pair(index):start();
    fight.nextAttack=100;
    if(index)fight.damage(fight.foes[1],fight.foes[1].hp,hero);
    fight.damage(foe,foe.hp-1,hero);
    const deadline = fight.arrivalAt + .3;
    until(fight,()=>fight.time>deadline,7);
    assert.ok(fight.foes.includes(foe));
    if(index){
      assert.equal(fight.index,index);
      fight.damage(foe,1,hero);
      until(fight,()=>fight.index===index+1,.3);
      assert.equal(fight.foes.at(-1).kind,'bruiser');
    }else assert.equal(fight.index,1);
  }
});

test('every third knockout restores one heart', () => {
  const {fight, hero, foe, events}=start();
  hero.hp=MAX_HP-2;
  for(let n=1;n<=3;n++){
    until(fight,()=>fight.foes.some(a=>a.hp&&a.phase==='idle'),2);
    const target=fight.foes.find(a=>a.hp);
    fight.damage(target,target.hp,hero);
    assert.equal(hero.hp,MAX_HP-2+Number(n===3));
  }
  assert.equal(events.filter(e=>e.type==='heal').length,1);
  assert.equal(foe.hp,0);
});

test('checkpoint retry starts the requested chapter with full health and a fresh score', () => {
  const index=rounds.length-2;
  const f=new Fight(()=>{},'',index);
  assert.equal(f.index,index);
  assert.equal(f.hero.hp,MAX_HP);
  assert.equal(f.score,0);
  assert.equal(f.kos,0);
  assert.equal(f.status,'live');
  assert.deepEqual([...f.foes.map(a=>a.kind),...f.pending],rounds[index].slice(1));
});

test('an idle player loses once and cannot continue fighting after defeat', () => {
  const { fight, hero, events } = start();
  until(fight, () => fight.status === 'lose', 60);
  const time = fight.time;
  const atLoss = {...hero};
  for (let i = 0; i < 120; i++) fight.step(fire);
  assert.deepEqual(hero, atLoss);
  assert.equal(hero.hp, 0);
  assert.equal(fight.time, time);
  assert.equal(events.filter(e => e.type === 'lose').length, 1);
});

test('defeating the final boss finishes the campaign', () => {
  const { fight, hero, foe, events } = start('', rounds.length - 1);
  fight.damage(foe, foe.hp, hero);
  until(fight, () => fight.status === 'win', 3);
  assert.deepEqual(events.map(e => e.type).slice(-2), ['ko','win']);
  assert.equal(fight.foes.length,0);
  const score=fight.score;
  fight.step(fire);
  assert.equal(fight.score,score);
});

function chase({ hero, foes }) {
  const target = foes.find(a=>a.hp) || hero;
  const x = target.x - hero.x, z = target.z - hero.z;
  const length = Math.hypot(x,z) || 1;
  return { ...fire, x: x / length, z: z / length };
}

for (const kind of Object.keys(roster)) {
  test(`practice against ${kind} survives incoming hits and ends at the first knockout`, () => {
    const { fight, hero, events } = start(kind);
    until(fight, () => events.some(e => e.type === 'hurt'), 12);
    assert.equal(hero.hp, MAX_HP);
    until(fight, () => fight.status === 'win', 60, chase);
    assert.equal(hero.hp, MAX_HP);
    assert.equal(fight.kos, 1);
    assert.equal(events.filter(e => e.type === 'win').length, 1);
  });
}

test('standing between the saw and gate breaks the trick', () => {
  const {fight,hero}=setGate();
  until(fight,()=>!fight.gate,3);
  assert.equal(fight.bank,0);
  assert.equal(hero.hp,MAX_HP-1);
});

test('gate exit stays in bounds even when the wizard hugs a back corner',()=>{
  const {fight,saw}=setGate({corner:true});
  assert.ok(Math.abs(fight.gate.exit.z)<6-saw.r);
});

test('Corkscrew locks the target once underground and cannot be hit there',()=>{
  const {fight,hero,events,foe}=start('drill');
  until(fight,()=>foe.phase==='strike'&&foe.p>.2,4);
  const locked={...foe.aim};
  assert.ok(foe.y<0);
  until(fight,()=>foe.phase==='recover',2,{...fire,x:1});
  assert.deepEqual(foe.aim,locked);
  assert.ok(Math.abs(hero.x-locked.x)>2.3);
  assert.equal(events.filter(e=>e.type==='erupt').length,1);
  assert.ok(!events.some(e=>e.type==='hurt'));
  assert.equal(foe.hp,foe.max);
});

test('the final fight reaches the hook, spin and unfold in order',()=>{
  const {fight,events}=start('bruiser');
  until(fight,()=>events.some(e=>e.type==='flat'),20);
  assert.deepEqual(events.filter(e=>['jab','hook','spin','flat'].includes(e.type)).map(e=>e.type),
    ['jab','hook','spin','flat']);
});

test('a moving target is tracked until lock, then a hit cannot move the launch point', () => {
  const { fight, foe, hero, events } = start('bonk');
  fight.prepare(foe);
  const aim = {...foe.aim};
  until(fight, () => foe.locked, foe.duration + STEP, {...idle,x:1});
  assert.ok(foe.aim.x > aim.x);
  assert.ok(foe.p < 1);
  assert.ok((1-foe.p)*foe.duration <= foe.lockTime);
  const locked = {...foe.aim};
  const {x,z,yaw} = foe;
  fight.damage(foe, 1, hero);
  until(fight, () => foe.phase==='strike', 2, {...idle,x:-1});
  assert.deepEqual(foe.aim,locked);
  assert.deepEqual([foe.x,foe.z,foe.yaw],[x,z,yaw]);
  assert.ok(hero.x < locked.x-1);
  assert.equal(events.filter(e=>e.type==='lock').length,1);
});

test('a perfect slip banks +2 through a whiff and spends it on exactly one hit', () => {
  const {fight, hero, foe, events} = start();
  fight.nextAttack = 100;
  fight.step({...idle,dash:true,x:1});
  assert.equal(hero.counter,0);
  const cooldown = hero.dash;
  fight.contact(foe,hero,1);
  fight.contact(foe,hero,1);
  assert.equal(events.filter(e=>e.type==='perfect').length,1);
  assert.ok(hero.counter>0 && hero.dash<cooldown);
  assert.equal(hero.hp,MAX_HP);
  until(fight,()=>hero.phase==='idle',.4);
  fight.step(fire);
  until(fight,()=>events.some(e=>e.type==='shoot'),.1);
  Object.assign(foe,{x:8,z:0,speed:0}); // The first hand misses.
  until(fight,()=>!hero.fist,.6);
  assert.equal(foe.hp,foe.max);
  assert.ok(hero.counter>0);
  Object.assign(foe,{x:hero.x,z:hero.z-2});
  until(fight,()=>foe.hp<foe.max,.4,fire);
  assert.equal(foe.hp,foe.max-3);
  assert.equal(hero.counter,0);
  assert.equal(events.filter(e=>e.label==='COUNTER!').length,1);
  until(fight,()=>foe.hp<foe.max-3,.8,chase);
  assert.equal(foe.hp,foe.max-4);
  assert.equal(events.filter(e=>e.type==='shoot').length,3);
});

test('a jump slips low attacks only, and the bonus expires without a hit', () => {
  for(const low of [false,true]){
    const {fight,hero,foe}=start();
    fight.nextAttack=100;
    fight.step({...idle,jump:true});
    until(fight,()=>hero.y>.6,.3);
    fight.contact(foe,hero,1,low);
    assert.equal(hero.counter>0,low);
    assert.equal(hero.hp,MAX_HP-Number(!low));
    if(low)until(fight,()=>hero.counter===0,3);
  }
});

test('running straight at enemies with attack held loses the arcade run', () => {
  const fight = new Fight();
  until(fight,()=>fight.status!=='live',120,chase);
  assert.equal(fight.status,'lose');
  assert.equal(fight.hero.hp,0);
});

test('the hook has its own windup and lock after the jab', () => {
  const {fight,foe,events}=start('bruiser');
  until(fight,()=>foe.phase==='jab',5);
  until(fight,()=>foe.mode==='hook',1);
  assert.equal(foe.phase,'wind');
  assert.equal(foe.locked,false);
  until(fight,()=>foe.locked,1);
  assert.equal(foe.phase,'wind');
  until(fight,()=>foe.phase==='hook',1);
  assert.equal(events.filter(e=>e.type==='lock').length,2);
});

test('the boss roars once at half health, emits a ring and attacks faster', () => {
  const {fight, hero, foe, events}=start('bruiser');
  const normalWind=foe.wind;
  fight.damage(foe,Math.ceil(foe.max/2),hero);
  until(fight,()=>foe.phase==='roar',1);
  assert.ok(foe.enraged);
  const hp=foe.hp;
  Object.assign(hero,{x:foe.x,z:foe.z+2});
  until(fight,()=>fight.rings.length>0,2,fire);
  assert.equal(foe.phase,'roar');
  assert.equal(foe.hp,hp);
  until(fight,()=>foe.phase==='wind',2);
  assert.ok(foe.duration<normalWind);
  assert.equal(events.filter(e=>e.type==='spell').length,1);
  until(fight,()=>foe.phase==='recover',3);
  until(fight,()=>foe.phase==='wind',5);
  assert.equal(events.filter(e=>e.type==='roar').length,1);
});

test('the attract run clears all rounds with finite positions and a legal score',()=>{
  const fight=new Fight();
  const reached=new Set();
  let previousScore=0;
  until(fight,()=>fight.status==='win',240,()=>{
    assert.equal(fight.status,'live');
    assert.ok(Number.isSafeInteger(fight.score)&&fight.score>=previousScore);
    previousScore=fight.score;
    assert.ok(fight.hero.hp<=MAX_HP);
    assert.ok(fight.foes.filter(a=>a.hp).length<=3);
    assert.equal(new Set(fight.foes.map(a=>a.kind)).size,fight.foes.length);
    reached.add(fight.index);
    for(const a of [fight.hero,...fight.foes]){
      assert.ok(Math.abs(a.x)<=10&&Math.abs(a.z)<=6&&Number.isFinite(a.y+a.yaw));
    }
    return demoInput(fight);
  });
  assert.equal(reached.size,rounds.length);
  assert.equal(fight.kos,rounds.reduce((n,w)=>n+w.length-1,0));
  assert.ok(fight.bank>0&&fight.score>0&&fight.hero.hp>0);
});

test('a guard protects for 22 steps, then leaves a punishable recovery',()=>{
  assert.equal(GUARD,22*STEP);
  for(const offset of [0,Math.round(GUARD/STEP)-1,Math.round(GUARD/STEP)]){
    const {fight,hero,foe}=start();
    fight.step(guard);
    for(let i=0;i<offset;i++)fight.step(idle);
    fight.contact(foe,hero,1);
    const caught=offset*STEP<GUARD;
    assert.equal(hero.phase,caught?'deflect':'stun');
    assert.equal(hero.hp,MAX_HP-Number(!caught));
    assert.equal(fight.parries,Number(caught));
    assert.equal(foe.hp,foe.max);
    assert.equal(hero.riposte,caught?RIPOSTE:0);
  }
});

test('holding parry cannot block on repeat, and a miss has no automatic counter',()=>{
  const {fight,hero,events}=start();
  fight.nextAttack=100;
  fight.step(guard);
  assert.equal(hero.parry,PARRY);
  for(let i=0;i<144;i++)fight.step(guard);
  assert.equal(hero.phase,'idle');
  assert.equal(hero.riposte,0);
  assert.equal(events.filter(e=>e.type==='guard').length,1);
  fight.step(idle);fight.step(guard);
  assert.equal(hero.phase,'parry');
});

test('Prism cancels a launch and Encore does not stack with Slip or hit twice',()=>{
  const {fight,hero,foe,events}=start();
  fight.nextAttack=100;
  fight.step(fire);
  hero.counter=1;
  fight.step({...guard,hit:true});
  fight.contact(foe,hero,1);
  assert.equal(hero.phase,'deflect');
  assert.equal(hero.counter,0);
  assert.equal(hero.fist,0);
  assert.equal(foe.phase,'stun');
  Object.assign(foe,{x:hero.x,z:hero.z-3.95});
  const z=hero.z;
  until(fight,()=>events.some(e=>e.type==='encore'),.35,fire);
  assert.equal(hero.riposte,0);
  assert.equal(hero.mode,'encore');
  assert.ok(fight.hands.every(a=>a.phase==='out'&&a.power));
  assert.equal(events.filter(e=>e.type==='shoot').length,0);
  until(fight,()=>fight.hands.every(a=>a.phase==='dock'),1);
  assert.ok(hero.z>z); // Recoil away from the target.
  assert.equal(foe.hp,foe.max-6);
  assert.equal(events.filter(e=>e.label==='ENCORE!').length,1);
  assert.equal(fight.chain,1);
});

test('the Wizard’s ring can be parried, and a saved counter expires',()=>{
  const {fight,hero,foe}=start('wizard');
  until(fight,()=>fight.rings.some(w=>Math.hypot(hero.x-w.x,hero.z-w.z)-w.r<.95),5);
  fight.step(guard);
  until(fight,()=>fight.parries===1,.2);
  assert.equal(fight.rings[0].passed,true);
  assert.notEqual(foe.phase,'stun');
  until(fight,()=>!hero.riposte,RIPOSTE+.15);
  fight.step(fire);
  assert.equal(hero.mode,'shoot');
});

test('a parried charge can still bank a second target on its contact beat',()=>{
  const {fight,hero}=pair(1);
  const [kick,mimic]=fight.foes;
  mimic.x=hero.x;mimic.z=hero.z;
  fight.step(guard);
  for(let n=0;n<3;n++)fight.contact(kick,hero,1);
  assert.equal(fight.parries,1);
  assert.equal(fight.bank,1);
  assert.equal(mimic.hp,mimic.max-3);
  assert.equal(hero.hp,MAX_HP);
});

test('parrying the Bruiser’s jab preserves his hook and its separate lock',()=>{
  const {fight,hero,foe,events}=start('',rounds.length-1);
  Object.assign(foe,{x:hero.x,z:hero.z-2.7});
  until(fight,()=>foe.phase==='jab',6);
  fight.step(guard);
  until(fight,()=>fight.parries===1,.15);
  assert.equal(foe.phase,'jab');
  until(fight,()=>foe.phase==='wind',1,fire);
  assert.equal(foe.mode,'hook');
  assert.equal(foe.hp,foe.max-5);
  assert.equal(foe.locked,false);
  until(fight,()=>foe.phase==='hook',1);
  assert.equal(events.filter(e=>e.type==='lock').length,2);
  assert.equal(hero.hp,MAX_HP);
});

test('the closest reachable bully gets the next shot, with a stable tie and no manual switch',()=>{
  const {fight,hero}=pair(1);
  const [front,side]=fight.foes;
  Object.assign(hero,{x:0,z:3});
  Object.assign(front,{x:0,z:-1,speed:0});
  Object.assign(side,{x:5,z:3,speed:0});
  fight.step(idle);
  assert.equal(fight.targetFoe,front);
  assert.ok(Math.cos(hero.yaw)<-.99);
  for(let i=0;i<20;i++)fight.step({...idle,x:1});
  assert.equal(fight.targetFoe,side);
  assert.ok(Math.sin(hero.yaw)>.99);
  assert.ok(Math.abs(hero.moveYaw-Math.PI/2)<1e-6);
  hero.x=0;side.x=4;
  fight.step(idle);
  assert.equal(fight.targetFoe,side);
  side.x=4.01;
  fight.step(idle);
  assert.equal(fight.targetFoe,front);
  fight.damage(front,front.hp,hero);
  assert.equal(fight.targetFoe,side);
});

test('flight commits on release and another bully can intercept a shot',()=>{
  const {fight,hero}=pair(1);
  const [far,near]=fight.foes;
  Object.assign(hero,{x:0,z:4});
  Object.assign(far,{x:0,z:-4,speed:0});
  Object.assign(near,{x:8,z:0,speed:0});
  until(fight,()=>fight.hands[0].phase==='out',.15,fire);
  assert.equal(fight.targetFoe,far);
  const hand=fight.hands[0],yaw=hand.yaw;
  near.x=4;
  fight.step(idle);
  assert.equal(fight.targetFoe,near);
  assert.equal(hand.yaw,yaw);
  near.x=0;
  until(fight,()=>hand.phase==='back',.4);
  assert.equal(near.hp,near.max-1);
  assert.equal(far.hp,far.max);
  until(fight,()=>hand.phase==='dock',.5,{...idle,x:-1});
  assert.equal(fight.chain,1);
  assert.equal(near.hp,near.max-1);
});

test('losing a target underground transfers the lock and no target is valid during arrivals',()=>{
  const {fight}=pair(1);
  const [a,b]=fight.foes;
  // Directly check the lock on the frame of disappearing and landing.
  a.y=-1;
  fight.player(idle,STEP);
  assert.equal(fight.targetFoe,b);
  b.phase='enter';
  fight.player(idle,STEP);
  assert.equal(fight.targetFoe,null);
  a.y=0;
  fight.player(idle,STEP);
  assert.equal(fight.targetFoe,a);
});

test('air shots alternate, preserve the jump and leave enemies behind unharmed',()=>{
  const {fight,hero,events}=pair(1);
  const [front,rear]=fight.foes;
  Object.assign(hero,{z:1});
  for(const [a,z] of [[front,-1.65],[rear,4.95]]){
    Object.assign(a,{x:hero.x,z,phase:'stun',duration:3,p:0});
  }
  fight.step({...fire,jump:true});
  until(fight,()=>hero.y>1.66,.6,fire);
  assert.equal(front.hp,front.max-2);
  assert.equal(rear.hp,rear.max);
  until(fight,()=>!hero.jump,.6,fire);
  assert.equal(events.filter(e=>e.type==='shoot').length,2);
  assert.equal(front.hp,front.max-4);
  assert.equal(hero.y,0);
});

test('a long shot cannot be repeated until one of the two real hands returns',()=>{
  const {fight,hero,foe,events}=start();
  Object.assign(hero,{x:-8,z:0});
  Object.assign(foe,{x:8,z:0,speed:0});
  fight.nextAttack=100;
  until(fight,()=>fight.hands.every(a=>a.phase==='out'),.5,fire);
  const first=fight.hands[0];
  assert.equal(foe.hp,foe.max);
  until(fight,()=>first.phase==='dock',1.3,fire);
  assert.equal(events.filter(e=>e.type==='shoot').length,2);
  until(fight,()=>first.phase==='out',.2,fire);
  assert.equal(events.filter(e=>e.type==='shoot').length,3);
  assert.equal(foe.hp,foe.max-2);
});

test('a wrist just outside the rail can still shoot back into the court',()=>{
  const {fight,hero,foe}=start();
  Object.assign(hero,{x:-6,z:6-hero.r});
  Object.assign(foe,{x:6,z:6-foe.r,speed:0});
  fight.nextAttack=100;
  fight.step(fire);
  const hand=fight.hands[0];
  assert.ok(hand.z>6);
  until(fight,()=>hand.phase==='out',.1);
  until(fight,()=>hand.phase==='dock',1.1);
  assert.equal(foe.hp,foe.max-1);
});

test('Prism recalls two hands mid-flight and the twin launch pierces each target once',()=>{
  const {fight,hero,events}=pair(1);
  const [first,second]=fight.foes;
  Object.assign(hero,{x:-8,z:0});
  Object.assign(first,{x:4,z:0,speed:0});
  Object.assign(second,{x:8,z:0,speed:0});
  until(fight,()=>fight.hands.every(a=>a.phase==='out'),.5,fire);
  fight.step(guard);
  assert.equal(fight.threat(first,false),true);
  assert.equal(hero.phase,'deflect');
  assert.ok(fight.hands.every(a=>a.phase==='back'&&a.recall));
  const at=fight.time;
  until(fight,()=>fight.hands.every(a=>a.phase==='dock'),.25,fire);
  assert.ok(fight.time-at<.14);
  assert.equal(events.filter(e=>e.type==='encore').length,0);
  until(fight,()=>events.some(e=>e.type==='encore'),.16,fire);
  assert.ok(fight.time-at>=.14);
  until(fight,()=>fight.hands.every(a=>a.phase==='dock'),1.4);
  for(const a of [first,second])assert.equal(a.hp,a.max-5);
  assert.equal(fight.chain,2);
  assert.equal(events.filter(e=>e.label==='ENCORE!').length,2);
});

test('directional Prism accelerates immediately, brakes into a run and exposes late hits',()=>{
  const {fight,hero,foe}=start();
  fight.step({...guard,x:1});
  assert.ok(hero.glide);
  assert.equal(hero.phase,'parry');
  const burst=hero.x;
  for(let i=0;i<16;i++)fight.step(idle);
  const before=hero.x;
  fight.step(idle);
  assert.ok(burst>2*(hero.x-before));
  assert.ok(Math.abs(hero.x-GLIDE)<1e-6);
  const z=hero.z;
  fight.step({...idle,z:-1});
  assert.ok(Math.abs(z-hero.z-STEP*7.6)<1e-6);
  assert.equal(hero.glide,false);
  for(let i=0;i<4;i++)fight.step(idle);
  fight.contact(foe,hero,1);
  assert.equal(hero.hp,MAX_HP-1);
  assert.equal(fight.parries,0);
});

test('standing Prism plants both feet, even after recoil or a late directional press',()=>{
  const {fight,hero,events}=start();
  const {x,z}=hero;
  hero.vx=3;
  fight.step(guard);
  for(let i=1;i<Math.round(PRISM_MOVE/STEP);i++)fight.step({...idle,x:1});
  assert.equal(hero.glide,false);
  assert.equal(hero.x,x);
  assert.equal(hero.z,z);
  assert.equal(events.filter(e=>e.type==='dash').length,0);
  fight.step({...idle,x:1});
  assert.ok(hero.x>x);
  assert.ok(fight.threat(fight.foes[0],false));
});

test('the last four Prism ticks overlap running, jumping and firing, but each tap catches only once',()=>{
  assert.equal(PRISM_MOVE,.15);
  for(const move of [{x:1},{jump:true},{hit:true}])for(let offset=18;offset<=22;offset++){
    const {fight,hero,foe}=start();
    fight.step({...guard,x:1});
    for(let i=1;i<=offset;i++)fight.step({...idle,...move});
    assert.ok(!hero.glide);
    if(move.x)assert.ok(hero.x>GLIDE);
    if(move.jump)assert.ok(hero.jump);
    if(move.hit)assert.equal(hero.phase,'fire');
    assert.equal(!!fight.threat(foe,false),offset<22);
    assert.ok(!fight.threat(foe,false));
    assert.equal(fight.parries,Number(offset<22));
    assert.equal(hero.hp,MAX_HP-Number(offset===22));
  }
});

test('a diagonal dash covers the same distance in air and cannot be redirected by a late turn',()=>{
  const {fight,hero,events}=start();
  fight.step({...idle,jump:true});
  const {x,z}=hero;
  fight.step({...guard,x:-1,z:-1});
  while(hero.glide)fight.step(idle);
  assert.ok(hero.y>0);
  assert.ok(Math.abs(Math.hypot(hero.x-x,hero.z-z)-GLIDE)<1e-6);
  assert.ok(Math.abs((hero.x-x)-(hero.z-z))<1e-6);
  assert.equal(events.filter(e=>e.type==='dash').length,1);
});

test('an early re-tap remembers the intended direction during the last eight ticks of recharge',()=>{
  const {fight,hero,events}=start();
  fight.nextAttack=100;
  fight.step(guard);
  until(fight,()=>hero.parry<.12,1);
  fight.step({...guard,x:-1});
  until(fight,()=>hero.parry<GUARD_BUFFER+STEP,.15);
  assert.equal(hero.queuedGuard,null);
  fight.step({...guard,x:1});
  assert.ok(!hero.glide&&hero.parry>0);
  assert.ok(hero.parry>.05);
  until(fight,()=>hero.glide,GUARD_BUFFER);
  assert.ok(hero.x>0);
  assert.equal(events.filter(e=>e.type==='dash').length,1);
});

test('a successful glide stops at contact, refreshes dash and permits rhythmic catches in air',()=>{
  const {fight,hero,foe}=start();
  fight.step({...idle,jump:true});
  fight.step({...guard,x:1});
  assert.equal(fight.threat(foe,false),true);
  const x=hero.x;
  assert.equal(hero.dash,0);
  assert.ok(hero.parry<PARRY&&hero.jump>0);
  until(fight,()=>!hero.parry,.3);
  assert.equal(hero.x,x);
  fight.step({...guard,x:-1});
  assert.ok(hero.glide&&hero.x<x&&hero.y>0);
  assert.equal(fight.threat(foe,false),true);
  assert.equal(fight.parries,2);
  assert.equal(hero.hp,MAX_HP);
});

test('the demo catches the first hammer, strafes and fires in air, while dodge-only is still viable',()=>{
  for(const parry of [true,false]){
    const fight=new Fight();
    let returns=0,glide=false,opening=false,air=false,range=false;
    fight.emit=e=>{
      if(e.label==='ENCORE!')returns++;
      if(e.type==='parry'&&fight.index===0)opening=true;
    };
    until(fight,()=>fight.status!=='live',180,()=>{
      const h=fight.hero,a=fight.targetFoe;
      if(h.glide)glide=true;
      if(h.phase==='fire'&&h.y>.5)air=true;
      if(h.phase==='fire'&&a&&Math.hypot(a.x-h.x,a.z-h.z)>5&&h.move>.2)range=true;
      const input=demoInput(fight);
      return parry?input:{...input,dash:input.dash||input.parry,parry:false};
    });
    assert.equal(fight.status,'win');
    if(parry){
      assert.ok(opening&&air&&range&&glide);
      assert.ok(fight.parries>=3&&returns>=3);
    }else{
      assert.equal(fight.parries,0);
      assert.equal(returns,0);
    }
  }
});

function lockedAttack(kind){
  const state=start(kind);
  until(state.fight,()=>state.foe.locked,3);
  return state;
}

test('all three newcomers appear in Arcade and keep their promises after lock',()=>{
  for(const [kind,route] of [['wheel','path'],['bunker','blades'],['vault','shots']]){
    assert.ok(rounds.some(r=>r.slice(1).includes(kind)));
    const {fight,hero,foe}=lockedAttack(kind);
    const points=()=>foe[route].map(o=>o.aim||o.to||o);
    const plan=structuredClone(points());
    const x=hero.x;
    fight.damage(foe,1,hero);
    until(fight,()=>foe.phase==='strike',1,{...idle,x:1});
    assert.deepEqual(points(),plan,kind);
    assert.ok(hero.x>x+2);
  }
});

test('the Charger brakes at the marked wall, rebounds once, then stays exposed',()=>{
  const {fight,foe,hero,events}=start('wheel');
  hero.x=3.1;
  until(fight,()=>foe.locked,2);
  const [,wall,finish]=foe.path;
  assert.ok(Math.abs(wall.z-(6-foe.r))<1e-6);
  assert.ok(finish.x>wall.x&&finish.z<wall.z);
  const left={...idle,x:-1};
  until(fight,()=>foe.phase==='bounce',2,left);
  assert.ok(Math.hypot(foe.x-wall.x,foe.z-wall.z)<1e-6);
  const brake=fight.time;
  until(fight,()=>foe.phase==='strike',1,left);
  assert.ok(Math.abs(fight.time-brake-.46)<STEP);
  until(fight,()=>foe.phase==='recover',2);
  assert.ok(Math.hypot(foe.x-finish.x,foe.z-finish.z)<1e-6);
  assert.equal(foe.duration,1.5);
  assert.equal(events.filter(e=>e.type==='bounce').length,1);
  assert.equal(events.filter(e=>e.type==='wheel').length,2);
  assert.equal(events.filter(e=>e.type==='hurt').length,0);
});

test('parrying the wheel stops the planned rebound',()=>{
  const {fight,hero,foe,events}=lockedAttack('wheel');
  until(fight,()=>foe.phase==='strike'&&Math.hypot(foe.x-hero.x,foe.z-hero.z)<2.65,2);
  fight.step(guard);
  until(fight,()=>foe.phase==='stun',.15);
  until(fight,()=>foe.phase==='idle',1);
  assert.equal(fight.parries,1);
  assert.ok(!events.some(e=>e.type==='bounce'));
});

test('the Bunker leaves its marked center lane safe through both passes',()=>{
  const {fight,foe,hero,events}=lockedAttack('bunker');
  const [left,right]=foe.blades;
  assert.ok(Math.abs(Math.hypot(left.from.x-right.from.x,left.from.z-right.from.z)-3.64)<1e-6);
  hero.x=foe.x+Math.sin(foe.yaw)*4;
  hero.z=foe.z+Math.cos(foe.yaw)*4;
  until(fight,()=>foe.phase==='recover',3);
  assert.equal(events.filter(e=>e.type==='hurt').length,0);
  assert.ok(events.some(e=>e.type==='return'));
  assert.ok(events.some(e=>e.type==='catch'));
  for(const b of foe.blades)assert.deepEqual([b.x,b.z],[b.from.x,b.from.z]);
});

test('dashing a saw protects one pass, parrying it removes that saw on return',()=>{
  for(const block of [false,true]){
    const {fight,foe,hero,events}=lockedAttack('bunker');
    until(fight,()=>foe.phase==='strike',1);
    const blade=foe.blades.find(b=>b.side===-1);
    const mid={x:(blade.from.x+blade.to.x)/2,z:(blade.from.z+blade.to.z)/2};
    Object.assign(hero,mid);
    until(fight,()=>foe.p>.16,.5);
    fight.step(block?guard:{...idle,dash:true,x:1});
    // Put the dodger back in the marked lane once invulnerability wears off.
    until(fight,()=>foe.p>.5,1);
    assert.equal(blade.blocked,block);
    assert.equal(foe.blades[1].blocked,false);
    assert.ok(events.some(e=>e.type===(block?'parry':'perfect')));
    Object.assign(hero,mid);
    until(fight,()=>foe.phase==='recover',1);
    assert.equal(events.filter(e=>e.type==='hurt').length,Number(!block));
  }
});

test('the Vault laughs four times and only the four marked landings can hit',()=>{
  const {fight,foe,events}=lockedAttack('vault');
  const aim=foe.shots.map(s=>s.aim);
  assert.equal(new Set(aim.map(p=>p.x)).size,2);
  assert.equal(new Set(aim.map(p=>p.z)).size,2);
  const launches=[],impacts=[];
  fight.emit=e=>{
    events.push(e);
    if(e.type==='launch')launches.push(fight.time);
    if(e.type==='blast')impacts.push({x:e.x,z:e.z,t:fight.time});
    if(e.type==='hurt')assert.ok(impacts.length>0);
  };
  until(fight,()=>foe.phase==='recover',3);
  assert.equal(launches.length,4);
  assert.deepEqual(impacts.map(({x,z})=>({x,z})),aim);
  for(let i=0;i<4;i++){
    assert.ok(Math.abs(launches[i]-launches[0]-i*.32)<STEP);
    assert.ok(Math.abs(impacts[i].t-launches[i]-.74)<STEP);
  }
  assert.ok(events.some(e=>e.type==='hurt'));
});

test('a locked salvo leaves room to walk out, even from a corner',()=>{
  const {fight,foe,hero,events}=start('vault');
  Object.assign(hero,{x:9.44,z:5.44});
  until(fight,()=>foe.locked,2);
  assert.ok(foe.shots.every(s=>s.aim.x<=10&&s.aim.z<=6));
  until(fight,()=>foe.phase==='recover',3,{...idle,x:-1,z:-1});
  assert.ok(!events.some(e=>e.type==='hurt'));
});

test('a bank interrupts the remaining projectiles without invisible hits',()=>{
  for(const kind of ['bunker','vault']){
    const {fight,foe,events}=lockedAttack(kind);
    until(fight,()=>foe.phase==='strike'&&foe.p>.05,1);
    fight.damage(foe,3,{x:0,z:-4},'BANK!');
    until(fight,()=>foe.phase==='idle',2);
    assert.equal(fight.bank,1);
    assert.ok(!events.some(e=>['blast','hurt','return'].includes(e.type)));
  }
});

test('each newcomer can hit a second bully on the promised path',()=>{
  for(const kind of ['wheel','bunker','vault']){
    const {fight,foe}=lockedAttack(kind);
    const victim=start('kick').foe;
    const target=kind==='vault'?foe.shots[0].aim:{x:0,z:1.6};
    // Hold a rival on the line without letting it chase the hero.
    Object.assign(victim,target,{phase:'stun',duration:4,p:0});
    fight.foes.push(victim);
    until(fight,()=>fight.bank>0,2,{...idle,x:-1});
    assert.equal(victim.hp,victim.max-3,kind);
    assert.equal(foe.hp,foe.max);
  }
});

test('catching the jab spends only that swing and keeps the hook tell live',()=>{
  const {fight,hero,foe}=start('bruiser');
  until(fight,()=>foe.phase==='jab',5);
  fight.step(guard);
  fight.contact(foe,hero,1);
  assert.equal(foe.deflected,true);
  assert.equal(foe.deflectAt,fight.time);
  assert.equal(foe.phase,'jab');
  fight.contact(foe,hero,1);
  assert.equal(fight.parries,1);
  until(fight,()=>foe.mode==='hook',1);
  assert.equal(foe.phase,'wind');
  assert.equal(foe.deflected,false);
  assert.equal(foe.contacts.has(hero),false);
  until(fight,()=>foe.phase==='hook',1);
  fight.step(guard);
  fight.contact(foe,hero,1);
  assert.equal(foe.deflected,true);
  until(fight,()=>foe.phase==='recover',1);
  assert.equal(foe.deflected,false);
});
