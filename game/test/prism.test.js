import test from 'node:test';
import assert from 'node:assert/strict';
import {NotEqualStencilFunc,Vector3} from 'three';
import {Fight,STEP,GUARD,PRISM_TIME,prismRadius} from '../src/combat/fight.js';
import {makePrism,posePrism} from '../src/render/prism.js';
import {makeActor} from '../src/render/cast.js';
import {View} from '../src/render/view.js';

test('Prism has 20 full hexagonal panes and a closed outward-facing shell in one mesh',()=>{
  const mesh=makePrism(),g=mesh.geometry,positions=g.getAttribute('position');
  assert.ok(mesh.isMesh&&!mesh.material.depthWrite&&mesh.material.depthTest);
  // Reject pixels stamped by Pip and leave the original stamp intact.
  assert.ok(mesh.material.stencilWrite);
  assert.equal(mesh.material.stencilFunc,NotEqualStencilFunc);
  assert.equal(mesh.material.stencilRef&mesh.material.stencilFuncMask,1);
  assert.equal(mesh.material.stencilWriteMask,0);
  assert.equal(g.index.count/3,180);
  const fans=new Map(),adjacent=new Map();
  const at=i=>new Vector3().fromBufferAttribute(positions,g.index.getX(i));
  for(let i=0;i<g.index.count;i+=3){
    const c=at(i),a=at(i+1),b=at(i+2);
    const edge=a.clone().sub(c).cross(b.clone().sub(c));
    assert.ok(edge.dot(c)>0);
    const k=g.index.getX(i);
    fans.set(k,(fans.get(k)||0)+1);
    const key=[a.toArray().join(','),b.toArray().join(',')].sort().join('/');
    adjacent.set(key,(adjacent.get(key)||0)+1);
  }
  assert.equal([...fans.values()].filter(n=>n===6).length,20);
  assert.equal([...fans.values()].filter(n=>n===5).length,12);
  assert.equal(adjacent.size,90);
  assert.ok([...adjacent.values()].every(n=>n===2));
  g.dispose();
  mesh.material.dispose();
});

test('An interrupted hammer and both caught fists show a reaction to the camera',()=>{
  const camera=new Vector3(0,19,24).normalize();
  for(const [kind,phase,yaw] of [['bonk','stun',2.5],['bruiser','jab',-1.3],['bruiser','hook',-1.3]]){
    const {root,pose}=makeActor(kind);
    root.rotation.y=yaw;
    const face=root.getObjectByName('face');
    const state={time:.5,phase,p:.49,mode:phase,yaw};
    pose({...state,phase:kind==='bonk'?'idle':phase});
    const initial=face.geometry;
    pose({...state,time:1,deflected:true,deflectAt:.89});
    assert.notEqual(face.geometry,initial);
    assert.ok(face.getWorldDirection(new Vector3()).dot(camera)>.88,phase);
  }
});

const idle={x:0,z:0};
function setup(t){
  const fight=new Fight(()=>{},'bonk'),mesh=makePrism();
  t.after(()=>{mesh.geometry.dispose();mesh.material.dispose();});
  return {fight,h:fight.hero,mesh,u:mesh.material.uniforms};
}

test('Prism crests and settles, with timing marks only while it can catch',t=>{
  for(const x of [0,1]){
    const {fight,h,mesh,u}=setup(t);
    let marks=0;
    const view={prism:mesh,floor:{strip(){marks++;}}};
    assert.ok(!posePrism(mesh,h,fight.time));
    fight.step({x,z:0,parry:true});
    const end=Math.round(GUARD/STEP);
    let peak=0,previous=Infinity;
    for(let i=0;i<Math.round(.30/STEP);i++){
      marks=0;
      View.prototype.guard.call(view,h,fight.time);
      assert.equal(marks>0,i<end);
      assert.ok(mesh.visible);
      assert.equal(u.caught.value,0);
      assert.equal(mesh.position.x,h.x);
      if(i===0)assert.ok(mesh.scale.x<prismRadius(0));
      peak=Math.max(peak,mesh.scale.x);
      if(i===end)assert.ok(Math.abs(mesh.scale.x-prismRadius(0))<1e-8);
      if(i>end)assert.ok(mesh.scale.x<previous);
      previous=mesh.scale.x;
      fight.step(idle);
    }
    assert.ok(peak>2&&u.opacity.value<.02);
    assert.ok(!posePrism(mesh,h,fight.time));
  }
});

test('The catch holds through hitstop, expands with the combat wave and stays at contact',t=>{
  const {fight,h,mesh,u}=setup(t);
  fight.step({...idle,parry:true});
  assert.ok(fight.threat({x:h.x+3,z:h.z},false));
  const x=h.x;
  for(let i=0;i<8;i++){
    fight.step(idle);
    assert.ok(posePrism(mesh,h,fight.time));
    assert.equal(u.age.value,0);
    assert.equal(u.caught.value,1);
    assert.equal(mesh.scale.x,prismRadius(0));
    assert.equal(u.impact.value.x,1);
  }
  for(let i=0;i<46&&fight.time-h.catchAt<PRISM_TIME;i++){
    assert.ok(posePrism(mesh,h,fight.time));
    assert.equal(mesh.position.x,x);
    assert.equal(mesh.scale.x,prismRadius(fight.time-h.catchAt));
    fight.step({x:1,z:0});
  }
  assert.ok(h.x>x);
  assert.ok(!posePrism(mesh,h,fight.time));
});

test('A second tap takes priority over the old pulse, including with reduced motion',t=>{
  const {fight,h,mesh,u}=setup(t);
  fight.step({...idle,parry:true});
  fight.threat(fight.foes[0],false);
  for(let i=0;i<27;i++)fight.step(idle);
  assert.ok(posePrism(mesh,h,fight.time,true));
  assert.equal(u.caught.value,1);
  assert.equal(u.motion.value,0);
  assert.equal(mesh.scale.x,prismRadius(0));
  assert.equal(mesh.rotation.y,0);
  fight.step({x:1,z:0,parry:true});
  assert.ok(posePrism(mesh,h,fight.time,true));
  assert.equal(u.caught.value,0);
  assert.equal(u.age.value,0);
  assert.ok(mesh.position.x>h.catchX);
  for(let i=0;i<Math.round(GUARD/STEP)+4;i++)fight.step(idle);
  assert.ok(posePrism(mesh,h,fight.time,true));
  assert.ok(u.opacity.value<.3);
  assert.equal(mesh.scale.x,prismRadius(0));
});
