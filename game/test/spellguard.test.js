import test from 'node:test';
import assert from 'node:assert/strict';
import {Fight,STEP,enemy} from '../src/combat/fight.js';
import {catchIn} from '../src/core/timing.js';
import {SCORE} from '../src/combat/spellguard.js';
import {populateYard,yard} from '../src/world/yard.js';
import {makeActor,makeStandby} from '../src/render/cast.js';

function duet(){
  const cues=[],f=new Fight(e=>cues.push(e.type));
  const [a,b]=f.foes=populateYard(7).patrols.filter(a=>a.element==='arcane');
  Object.assign(f.hero,{x:a.x,z:a.z-8});
  f.prepare(a);
  f.lock(a);
  f.release(a);
  return {f,a,b,cues};
}

test('the twins lock separate constellations within the deck, including at corners',()=>{
  const {a,b,f}=duet(),deck=yard.last;
  const locked=structuredClone(a.stars);
  assert.equal(a.mode,'conductor');
  assert.ok(!a.stamp);
  for(const dx of [-1,0,1])for(const dz of [-1,0,1]){
    Object.assign(f.hero,{x:deck.x+dx*deck.w/2,z:deck.z+dz*deck.d/2});
    f.prepare(b);
    for(const q of b.stars){
      assert.ok(Math.abs(q.x-deck.x)+SCORE.r+f.hero.r<=deck.w/2+1e-6);
      assert.ok(Math.abs(q.z-deck.z)+SCORE.r+f.hero.r<=deck.d/2+1e-6);
    }
  }
  assert.deepEqual(a.stars,locked);
  const regular=enemy('stepper',0,0,.3);
  f.prepare(regular);
  assert.ok(regular.stamp&&!regular.stars);
});

test('each star matches the catch cue and a single parry stops all remaining beats',()=>{
  for(const [i,beat] of SCORE.beats.entries()){
    const {f,a,cues}=duet();
    Object.assign(f.hero,a.stars[i]);
    assert.equal(catchIn(f),beat);
    while(a.p<beat-.06)f.tick(a,STEP);
    assert.ok(catchIn(f)>0&&catchIn(f)<=.06);
    // Tick the spell alone. Fight.player would clamp these island coordinates to Arcade.
    f.hero.guardAt=f.time;
    for(let j=0;j<120;j++)f.tick(a,STEP);
    assert.equal(a.phase,'stun');
    assert.equal(f.parries,1);
    assert.equal(cues.filter(x=>x==='spell').length,i+1);
    assert.equal(catchIn(f),Infinity);
  }
});

test('a missed spell pops three times and banks damage against another bully',()=>{
  const {f,a,b,cues}=duet();
  Object.assign(b,a.stars[1]);
  Object.assign(f.hero,{x:0,z:0});
  for(let i=0;i<122;i++)f.tick(a,STEP);
  assert.equal(cues.filter(x=>x==='spell').length,3);
  assert.equal(f.hero.hp,f.hero.max);
  assert.equal(b.hp,b.max-3);
  assert.equal(a.phase,'recover');
});

test('a sleeping conductor shares one baked mesh while active twins animate independently',()=>{
  const asleep=()=>makeStandby('stepper','arcane').root.geometry;
  const geometry=asleep();
  assert.equal(geometry,asleep());
  assert.notEqual(geometry,makeStandby('stepper').root.geometry);
  assert.ok(geometry.attributes.position.count/3<900);
  const a=makeActor('stepper','arcane'),b=makeActor('stepper','arcane');
  const mask=actor=>actor.root.getObjectByName('face').geometry;
  const idle=mask(a);
  a.pose({phase:'strike',p:SCORE.beats[0]/SCORE.duration,time:1});
  assert.notEqual(mask(a),idle);
  assert.equal(mask(b),idle);
});
