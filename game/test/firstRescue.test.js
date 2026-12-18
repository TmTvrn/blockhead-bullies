import test from 'node:test';
import assert from 'node:assert/strict';
import {City} from '../src/world/city.js';
import {FirstCatch} from '../src/ui/firstCatch.js';
import {RIPOSTE,STEP} from '../src/combat/fight.js';
import {recallHands} from '../src/combat/hands.js';
import {yard} from '../src/world/yard.js';

const still={x:0,z:0};
function opening(){
  const f=new City(undefined,0,0,0,false,true);
  f.short={golden:0};
  return f;
}
function firstCatch(touch=false){
  const f=opening(),lesson=new FirstCatch(touch);
  for(let n=0;n<5/STEP&&!f.parries;n++){
    f.step({...still,hit:n===0,parry:lesson.ready});
    lesson.step(f);
  }
  assert.equal(f.parries,1);
  assert.ok(f.ringing(0));
  assert.equal(f.mask,0);
  return f;
}

test('after catching from spawn, a run and a deliberate shot can still earn Kit’s gold note',()=>{
  for(const touch of [false,true]){
    const f=firstCatch(touch),h=f.hero;
    const span=h.riposteSpan;
    assert.equal(span,h.riposte);
    assert.ok(span>RIPOSTE&&span<=1.95);
    // Allow time to react to the catch, then to the bell coming into range.
    for(let n=0;n<.5/STEP&&f.time-h.catchAt<.25;n++)f.step(still);
    for(let n=0;n<3/STEP&&!f.bell;n++){
      const dx=yard.first.bx-h.x,dz=yard.first.bz-h.z,d=Math.hypot(dx,dz);
      f.step(touch?{x:dx/d,z:dz/d}:{x:0,z:-1});
    }
    assert.equal(f.bell?.index,0);
    assert.equal(h.riposteSpan,span);
    assert.ok(h.riposte>0&&h.riposte<span);
    for(let n=0;n<.2/STEP;n++)f.step(still);
    assert.equal(f.mask,0);
    assert.ok(h.riposte>0);
    f.step({...still,hit:true});
    for(let n=0;n<.4/STEP&&!f.mask;n++)f.step(still);
    assert.equal(f.mask,1);
    assert.equal(f.short.golden,1);
    assert.equal(f.parries,1);
  }
});

test('the extra travel time expires and never fires for the player',()=>{
  const f=firstCatch(),h=f.hero;
  for(let n=0;n<2.2/STEP;n++)f.step(still);
  assert.equal(h.riposte,0);
  assert.equal(f.mask,0);
  assert.equal(f.short.golden,0);
});

test('a nearby catch, a second catch and a catch after a KO keep the regular charge window',()=>{
  for(const scenario of ['near','second','ko']){
    const f=scenario==='second'?firstCatch():opening(),h=f.hero;
    const pogo=f.patrols.find(a=>a.kind==='bonk');
    if(scenario==='near')Object.assign(h,{x:yard.first.bx,z:yard.first.bz});
    if(scenario==='ko')f.damage(pogo,pogo.hp,h);
    for(let n=0;n<.4/STEP&&(h.parry||f.freeze>0);n++)f.step(still);
    f.step({...still,parry:true});
    assert.ok(f.threat(pogo,false));
    assert.equal(h.riposte,RIPOSTE);
    assert.equal(h.riposteSpan,RIPOSTE);
  }
});

test('each singer needs an in-range shot and physical contact, even after recoil',()=>{
  for(const i of [0,1,2])for(const charged of [false,true])for(const recall of [false,true]){
    const f=opening(),h=f.hero,deck=yard.decks[i];
    f.patrols=[];f.machines=[];
    Object.assign(h,{x:deck.bx,z:deck.bz+3.71,riposte:charged?RIPOSTE:0,chord:charged?1:0});
    f.settle({p:deck,y:deck.y});
    f.tune(i);f.guide();
    assert.equal(f.bell,null);
    f.step({x:0,z:-1});
    assert.equal(f.bell?.index,i);
    f.step({...still,hit:true});
    for(let n=0;n<.2/STEP&&h.z-deck.bz<3.7;n++)f.step(still);
    assert.ok(h.z-deck.bz>3.7);
    assert.ok(f.hands.some(hand=>hand.phase==='out'&&hand.bell===i));
    assert.equal(f.bell?.index,i);
    assert.equal(f.mask,0);
    if(recall)recallHands(h);
    for(let n=0;n<.3/STEP;n++)f.step(still);
    assert.equal(f.mask,recall?0:1<<i);
    assert.equal(f.short.golden,!recall&&charged?1<<i:0);
    assert.equal(f.bell,null);
  }
});
