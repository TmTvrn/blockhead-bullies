import test from 'node:test';
import assert from 'node:assert/strict';
import {City,ground} from '../src/world/city.js';
import {alleyPilot} from '../src/qa/coursePilot.js';
import {yard} from '../src/world/yard.js';
import {GUARD,STEP} from '../src/combat/fight.js';
import {catchIn} from '../src/core/timing.js';
import {BAR} from '../src/combat/backbeat.js';
import {islesHint} from '../src/ui/marquee.js';

const p=yard.soundcheck,still={x:0,z:0};
function practice(z=p.z){
  const events=[],f=new City(e=>events.push(e),7,0,2,true,true);
  Object.assign(f.hero,{x:0,z,inv:0});
  f.settle(ground(0,z,7,0,0,yard));
  f.step(still);
  return {f,events,roller:f.machines.find(m=>m.kind==='crown')};
}
function advance(f,until,seconds=4){
  for(let n=0;n<seconds/STEP&&!until();n++)f.step(still);
  assert.ok(until(),`Condition not met within ${seconds}s: ${until}`);
}
test('Soundcheck comes up with both bridges, only with the three singers',()=>{
  for(let mask=0;mask<8;mask++)
    assert.equal(ground(p.x,p.z,mask,0,0,yard)?.p,mask===7?p:undefined);
});
test('an unguarded row leaves Pip unharmed and counts in again',()=>{
  const {f,events,roller}=practice(),h=f.hero,hp=h.hp;
  const first=f.soundcheck;
  assert.ok(Math.abs(catchIn(f)-(BAR.lead+BAR.flight*.5))<STEP);
  advance(f,()=>f.soundcheck!==first);
  assert.ok(first.passed&&!first.returned);
  assert.equal(events.filter(e=>e.type==='keyLift').length,2);
  assert.equal(events.filter(e=>e.type==='keyRush').length,1);
  assert.equal(h.hp,hp);
  assert.equal(f.parries,0);
  assert.ok(!f.ringing(yard.last.index));
  assert.notEqual(roller.phase,'muted');
  advance(f,()=>catchIn(f)<.07);
  f.step({...still,parry:true});
  advance(f,()=>f.soundcheck.hit);
  assert.equal(f.parries,1);
});
test('the first mint cue works from the back edge to the very last tick of travel',()=>{
  for(const z of [p.z-p.d/2,p.z,p.z+p.d/2]){
    const {f,events,roller}=practice(z);
    advance(f,()=>catchIn(f)<=GUARD);
    const due=f.time+catchIn(f);
    f.step({...still,parry:true});
    advance(f,()=>f.soundcheck.returned);
    assert.doesNotMatch(f.tip,/stopped/);
    assert.ok(Math.abs(f.soundcheck.returned-due)<=STEP);
    assert.equal(f.parries,1);
    assert.ok(!f.ringing(yard.last.index));
    advance(f,()=>f.soundcheck.hit);
    assert.match(f.tip,/stopped/);
    assert.ok(f.ringing(yard.last.index));
    assert.equal(roller.phase,'muted');
    assert.equal(roller.until,Infinity);
    for(let i=0;i<6/STEP;i++)f.step(still);
    assert.equal(roller.p,0);
    assert.equal(f.parries,1);
    assert.equal(events.filter(e=>e.type==='keyReturn').length,1);
  }
});
test('jumping straight past the lesson leaves the triangle locked and the roller live',()=>{
  const {f,roller}=practice(p.z-.78);
  for(let n=0;n<1/STEP&&f.surface===p;n++)f.step({x:0,z:-1,jump:n===0});
  assert.equal(f.surface,yard.last);
  assert.equal(f.soundcheck,null);
  assert.ok(!f.ringing(yard.last.index));
  assert.notEqual(roller.phase,'muted');
  assert.equal(f.parries,0);
});
test('the takeoff stripes and a running start both allow three ordinary jumps to Crown Peak',()=>{
  for(const i of [1,2])for(const x of [6,6.33,7.25,8.25]){
    const f=new City(undefined,7,0,i,true,true),h=f.hero;
    const side=Math.sign(yard.decks[i].x);
    Object.assign(h,{x:side*x,z:yard.heart.z});
    f.settle(ground(h.x,h.z,7,0,0,yard));
    for(const target of [yard.steps[i],p,yard.last]){
      const move=target===yard.steps[i]?{x:-side,z:0}:{x:0,z:-1};
      f.step({...move,jump:true});
      for(let n=0;n<1/STEP&&h.jump;n++)f.step(move);
      assert.ok(!f.fall&&!f.air);
      assert.equal(f.surface,target);
    }
  }
});
for(const first of [-1,1])for(const viaPads of [false,true]){
  test('reach the duel via '+yard.decks[first<0?1:2].name+', '+(viaPads?'Heart Hop':'Spike Crossing')+' and Soundcheck',()=>{
    const f=new City(undefined,0,0,0,false,true);
    let landed=false;
    for(const input of alleyPilot(f,first,false,{viaPads,soundcheck:true})){
      f.step(input);
      assert.ok(!f.fall);
      if(!landed&&f.surface===yard.last){
        landed=true;
        assert.ok(f.soundcheck.hit&&f.ringing(yard.last.index));
        assert.doesNotMatch(islesHint(f,false),/outside the roller/);
      }
    }
    assert.ok(landed);
    assert.equal(f.heart,1);
    assert.equal(f.entering,yard.last);
    assert.equal(f.status,'arrived');
  });
}
