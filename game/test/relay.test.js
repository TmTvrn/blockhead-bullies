import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Fight, STEP, MAX_HP} from '../src/combat/fight.js';
import {createRelay, tickRelay, relayInput} from '../src/world/relay.js';
import {makeRelayView} from '../src/render/relayView.js';

const idle={x:0,z:0}, parry={...idle,parry:true};
function setup(index=0){
  const events=[];
  const f=new Fight(e=>events.push(e.type));
  f.foes=[];
  const h=f.hero, r=f.relay=createRelay(index);
  Object.assign(h,r.spawn);
  function step(input=idle){
    if(f.freeze>0){f.freeze-=STEP;return;}
    f.time+=STEP;
    f.player(input,STEP);
    tickRelay(f,STEP);
  }
  function until(done,move=()=>idle,seconds=10){
    for(let i=0;i<seconds/STEP && !done();i++)step(move(f));
    assert.ok(done(), 'Relay '+index+' timed out at step '+r.on);
  }
  return {f,h,r,events,step,until};
}

test('the demo plays all 24 routes, ringing each step once and making one catch',()=>{
  for(let i=0;i<24;i++){
    const {f,r,events,until}=setup(i);
    until(()=>r.done,relayInput);
    assert.equal(f.parries,1);
    assert.equal(events.filter(e=>e==='rescue').length,1);
    assert.equal(events.filter(e=>e==='relayLand').length,r.last);
    assert.ok(!events.includes('relayDrop'));
  }
});

test('full jumps with only cardinal and diagonal inputs reach each final key',()=>{
  for(let i=0;i<24;i++){
    const {h,r,events,until}=setup(i);
    until(()=>r.on===r.last,()=>{
      if(r.time-r.landed<.25)return idle;
      const a=r.pads[r.on],b=r.pads[r.on+1];
      return {x:Math.sign(b.x-a.x),z:Math.sign(b.base-a.base),jump:!h.jump};
    });
    assert.ok(!events.includes('relayDrop'));
  }
});

test('a late jump can save a step, and a fall returns to the moving checkpoint',()=>{
  const {r,h,until,step}=setup(12);
  until(()=>r.off>.05,()=>({x:-1,z:0}));
  step({x:-1,z:0,jump:true});
  until(()=>r.on===2,relayInput);
  const key=r.pads[r.on];
  assert.ok(key.amplitude>0);
  until(()=>r.fall,()=>({x:0,z:1}));
  until(()=>!r.fall);
  assert.equal(h.hp,MAX_HP);
  assert.equal(h.y,0);
  assert.equal(h.x,key.x);
  for(let i=0;i<300;i++)step();
  assert.equal(h.z,key.z);
});

test('early and missed pulses are harmless, repeat and accept a trailing-edge guard',()=>{
  const {r,h,f,until,step}=setup();
  until(()=>r.on===r.last,relayInput);
  until(()=>r.wave>0);
  step(parry);
  until(()=>r.missed);
  assert.equal(f.parries,0);
  until(()=>!r.wave);
  until(()=>r.until<-.05);
  assert.equal(h.hp,MAX_HP);
  step(parry);
  assert.ok(r.rescued);
  assert.ok(!r.done);
  until(()=>r.done);
  assert.equal(f.parries,1);
});

test('one reusable stage hides outside rescues and animates all routes without adding meshes',()=>{
  const scene=new T.Scene(),view=makeRelayView(scene);
  let meshes=0;
  scene.traverse(o=>{if(o.isMesh)meshes++;});
  for(let i=0;i<24;i++){
    const r=createRelay(i);
    view.update(r,0);
    r.on=r.last;
    r.wave=2.4;
    view.update(r,1);
    r.rescued=true;
    r.celebrate=.61;
    view.update(r,2);
    scene.updateMatrixWorld();
    let active=0;
    scene.traverseVisible(o=>{
      assert.ok(o.matrixWorld.elements.every(Number.isFinite));
      if(o.isMesh)active++;
    });
    assert.ok(active>0&&active<=meshes);
  }
  view.update(null,3);
  scene.traverseVisible(o=>assert.ok(!o.isMesh));
});
