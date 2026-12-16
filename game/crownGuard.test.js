import test from 'node:test';
import assert from 'node:assert/strict';
import {Fight,STEP,rounds} from './fight.js';
import {Song,finale} from './song.js';
import {catchIn} from './timing.js';
import {demoInput} from './demo.js';

const shoot={x:0,z:0,hit:true};
function duel(heart=0){
  const f=new Song(undefined,finale);
  f.short={mask:7,heart};
  f.heart=heart;
  return f;
}

test('only the Crash Isles windup guards, and both kinds of counters pass through',()=>{
  for(const [f,charge,damage] of [
    [duel(),{},0],
    [duel(),{counter:1},3],
    [duel(),{riposte:1,chord:1},5],
    [new Song(undefined,finale),{},1],
    [new Fight(undefined,'',rounds.length-1),{},1],
    [new Fight(undefined,'bruiser'),{},1]
  ]){
    const a=f.foes[0],events=[];
    f.emit=e=>events.push(e);
    Object.assign(f.hero,charge);
    Object.assign(a,{x:0,z:0,y:0});
    f.prepare(a);
    assert.equal(f.crownGuard,!!f.short);
    for(let n=0;n<.22/STEP;n++)f.step(shoot);
    assert.equal(a.max-a.hp,damage);
    assert.equal(events.some(e=>e.type==='clink'),!damage);
    assert.ok(!f.hero.counter&&!f.hero.riposte);
    f.recover(a);
    assert.equal(f.crownGuard,false);
  }
});

test('recoil at the tip of the jab still gives a full warning and two distinct catches',()=>{
  const f=duel(),a=f.foes[0];
  const warnings={jab:0,hook:0};
  let locked;
  for(let n=0;n<7/STEP&&f.parries<2;n++){
    const cue=catchIn(f);
    if(cue<.42&&cue>.15)warnings[a.mode]+=STEP;
    if(a.mode==='hook'&&a.phase==='wind'&&a.locked){
      const pose=[a.x,a.z,a.yaw];
      locked??=pose;
      assert.deepEqual(pose,locked);
    }
    f.step({x:0,z:0,hit:!f.parries,parry:cue<.08&&!f.hero.parry});
  }
  assert.ok(warnings.jab>.24&&warnings.hook>.24);
  assert.ok(locked&&a.deflected&&!f.crownGuard);
  assert.equal(f.hero.chord,2);
  assert.equal(f.hero.hp,f.hero.max);
});

test('Crown Peak punishes stationary fire and rewards the playable Duet and Slip route',()=>{
  for(const heart of [0,1]){
    for(const skilled of [false,true]){
      const f=duel(heart),events=[];
      f.emit=e=>events.push(e);
      for(let n=0;n<50/STEP&&f.status==='live';n++)f.step(skilled?demoInput(f):shoot);
      assert.equal(f.status,skilled?'win':'lose');
      if(skilled){
        assert.equal(f.heart,heart);
        assert.ok(events.some(e=>e.type==='encore'&&e.power===2));
        assert.ok(events.some(e=>e.type==='perfect'));
        assert.ok(events.some(e=>e.type==='roar'));
      }
    }
  }
});

test('a slide clipped by the rail never advertises an impossible catch',()=>{
  const f=duel(),a=f.foes[0];
  Object.assign(f.hero,{x:3,z:5.44});
  Object.assign(a,{x:0,z:4.9,y:0,cycle:2});
  f.prepare(a);
  f.lock(a);
  assert.equal(a.mode,'flat');
  for(let n=0;n<2/STEP&&a.phase!=='recover';n++){
    assert.equal(catchIn(f),Infinity);
    f.step({x:0,z:0});
  }
  assert.equal(a.phase,'recover');
  assert.equal(f.hero.hp,f.hero.max);
});
