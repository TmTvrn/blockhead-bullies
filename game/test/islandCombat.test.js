import test from 'node:test';
import assert from 'node:assert/strict';
import {Fight,enemy,STEP,PINCH,PARADE} from '../src/combat/fight.js';
import {catchIn} from '../src/core/timing.js';
import {City} from '../src/world/city.js';
import {yard} from '../src/world/yard.js';
import {patrol} from '../src/world/course.js';
import {makeStandby} from '../src/render/cast.js';

const idle={x:0,z:0};
function run(f,until,input=idle){
  for(let i=0;i<8/STEP;i++){
    if(until())return;
    f.step(input);
  }
  assert.fail('Timed out in '+f.foes[0].phase);
}
function practice(kind){
  const events=[];
  const f=new Fight(undefined,kind);
  f.emit=e=>events.push({...e,at:f.time});
  const a=f.foes[0];
  run(f,()=>a.phase==='wind');
  return {f,a,events};
}
const delta=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z);

test('the crawler sidesteps and clicks twice, then snaps at its locked mark even after a dodge',()=>{
  const {f,a,events}=practice('pincer'),initialX=a.x;
  run(f,()=>a.locked);
  assert.ok(Math.abs(a.x-initialX)>.65);
  assert.equal(events.filter(e=>e.type==='snip').length,2);
  const mark={...a.aim};
  assert.ok(Math.abs(delta(a,mark)-PINCH.reach)<1e-6);
  run(f,()=>a.phase==='recover',{x:1,z:0});
  assert.deepEqual(a.aim,mark);
  const hit=events.filter(e=>e.type==='pinch');
  assert.equal(hit.length,1);
  assert.equal(delta(mark,hit[0]),0);
  assert.equal(hit[0].power,PINCH.r+f.hero.r);
  assert.ok(!events.some(e=>e.type==='hurt'));
  const side=a.swing;
  run(f,()=>a.phase==='wind');
  assert.equal(a.swing,-side);
});

for(const action of ['parry','jump','hold']){
  test('crawler contact agrees with the cue for '+action,()=>{
    const {f,a,events}=practice('pincer');
    run(f,()=>catchIn(f)<.12);
    const expected=f.time+catchIn(f);
    f.step({...idle,parry:action==='parry',jump:action==='jump'});
    run(f,()=>events.some(e=>e.type==='pinch'));
    assert.ok(Math.abs(f.time-expected)<STEP);
    assert.equal(events.some(e=>e.type==='hurt'),action==='hold');
    assert.equal(a.phase==='stun',action==='parry');
    assert.equal(f.parries,Number(action==='parry'));
  });
}

test('the fourth foot locks a straight row, each strike lands once and parrying one leaves the rest in flight',()=>{
  const {f,a,events}=practice('walker');
  run(f,()=>a.locked);
  assert.equal(events.filter(e=>e.type==='plant').length,4);
  const marks=a.shots.map(b=>({...b.aim}));
  run(f,()=>catchIn(f)<.08);
  const expected=f.time+catchIn(f);
  f.step({...idle,parry:true});
  run(f,()=>f.parries===1);
  assert.ok(Math.abs(f.time-expected)<STEP*1.01);
  assert.equal(a.phase,'strike');
  run(f,()=>a.phase==='recover');
  assert.equal(events.filter(e=>e.type==='launch').length,4);
  const blasts=events.filter(e=>e.type==='blast');
  assert.equal(blasts.length,4);
  for(const [i,hit] of blasts.entries()){
    assert.equal(delta(hit,marks[i]),0);
    assert.equal(hit.power,PARADE.r+f.hero.r);
    if(i)assert.ok(Math.abs(hit.at-blasts[i-1].at-PARADE.interval)<STEP);
  }
  assert.equal(events.filter(e=>e.type==='hurt').length,0);
});

test('the four Walker footprints stay distinct at walls and in all four corners',()=>{
  const {f,a}=practice('walker');
  for(const x of [-9.43,0,9.43])for(const z of [-5.43,0,5.43]){
    Object.assign(f.hero,{x,z});
    f.aim(a);
    const row=a.shots.map(b=>b.aim);
    assert.equal(row.length,4);
    for(const [i,mark] of row.entries()){
      assert.ok(Math.abs(mark.x)<=9.00001&&Math.abs(mark.z)<=5.00001);
      if(i)assert.ok(Math.abs(delta(row[i-1],mark)-2.12)<1e-6);
    }
    assert.ok(row.some(mark=>delta(mark,f.hero)<PARADE.r+f.hero.r));
  }
});

test('both patterns can hit another bully on the promised mark',()=>{
  for(const kind of ['pincer','walker']){
    const {f,a}=practice(kind);
    run(f,()=>a.locked);
    const mark=a.aim||a.shots[2].aim;
    const victim=enemy('kick',mark.x,mark.z,2);
    victim.phase='stun';victim.duration=5;
    f.foes.push(victim);
    run(f,()=>f.bank>0,{x:1,z:0});
    assert.ok(victim.hp<victim.max);
  }
});

test('twin patrols keep their bodies, health and turns as nearest targeting reorders them',()=>{
  const f=new City(undefined,0,0,0,false,true);
  assert.equal(f.patrols.length,13);
  const twins=f.foes.filter(a=>a.kind==='bonk');
  assert.equal(twins.length,2);
  const [one,two]=twins,keys=twins.map(a=>a.rigKey);
  assert.notEqual(keys[0],keys[1]);
  f.step({...idle,hit:true});
  run(f,()=>one.phase==='wind');
  assert.equal(two.phase,'idle');
  f.hero.x=two.x;f.hero.z=two.z+1.8;
  patrol(f);
  assert.equal(f.foes[0],two);
  assert.deepEqual(twins.map(a=>a.rigKey),keys);
  f.damage(one,one.hp,f.hero);
  assert.equal(two.hp,two.max);
  assert.equal(two.phase,'idle');
  assert.ok(f.ringing(0));
  assert.ok(f.foes.every(a=>a.zone===yard.first||a.dormant));
});

test('each island has three guardians and safe bell and retry positions',()=>{
  const f=new City(undefined,0,0,0,false,true);
  for(const p of yard.decks.filter(p=>p.type==='court')){
    const guards=f.patrols.filter(a=>a.zone===p);
    assert.equal(guards.length,3);
    for(const m of f.machines.filter(m=>m.surface===p)){
      for(const z of [p.bz,p.bz+1.65]){
        const xGap=Math.max(0,Math.abs(m.home-p.bx)-(m.kind==='rail'?4.5:0));
        assert.ok(Math.hypot(xGap,z-m.z)>m.r+f.hero.r,p.name+' '+m.kind);
      }
    }
  }
  const on=p=>f.patrols.filter(a=>a.zone===p);
  const [beach,ice,lava,crown]=yard.decks;
  assert.equal(f.patrols.filter(a=>a.kind==='pincer').length,1);
  assert.ok(on(beach).some(a=>a.kind==='pincer'));
  assert.ok(on(ice).every(a=>a.element==='frost'));
  assert.deepEqual(on(lava).map(a=>a.kind).sort(),['die','vault','walker']);
  assert.deepEqual(on(lava).map(a=>a.element).sort(),['kiln','lava','lava']);
  assert.equal(on(lava).find(a=>a.element==='kiln').name,'Big Bellows');
  assert.deepEqual(on(crown).filter(a=>a.element==='arcane').map(a=>a.name),['Star Conductor','Star Conductor']);
  assert.ok(on(crown).some(a=>a.kind==='wizard'));
  assert.deepEqual(f.machines.filter(m=>m.surface===crown).map(m=>m.kind),['crown']);
  assert.equal(new Set(f.patrols.map(a=>a.rigKey)).size,f.patrols.length);
  const peak=new City(undefined,7,0,2,true,true);
  const guard=peak.patrols.find(a=>a.zone===yard.last);
  assert.ok(!peak.ringing(yard.last.index));
  peak.damage(guard,guard.hp,peak.hero);
  assert.ok(peak.ringing(yard.last.index));
});

test('distant actors share a finite single mesh per design with independent transforms',()=>{
  const f=new City(undefined,0,0,0,false,true);
  for(const kind of new Set(f.patrols.map(a=>a.kind))){
    const a=makeStandby(kind).root,b=makeStandby(kind).root;
    assert.ok(a.isMesh&&a!==b&&a.geometry===b.geometry);
    const attr=a.geometry.attributes;
    assert.ok(attr.position.count>0&&attr.position.count===attr.color.count);
    for(const k of ['position','normal','color'])assert.ok(attr[k].array.every(Number.isFinite));
  }
});
