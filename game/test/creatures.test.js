import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {Fight,PARADE,PINCH} from '../src/combat/fight.js';
import {makeActor} from '../src/render/cast.js';

// Aim on a diagonal so local and world space cannot accidentally agree.
function rig(kind){
  const fight=new Fight(()=>{},kind),a=fight.foes[0];
  Object.assign(a,{x:-2,z:-2});
  Object.assign(fight.hero,{x:1,z:.3});
  fight.prepare(a);
  fight.lock(a);
  const model=makeActor(kind);
  model.root.position.set(a.x,0,a.z);
  model.root.rotation.y=a.yaw;
  const pose=(phase,p)=>model.pose({...a,time:3+p,phase,p});
  return {a,pose,find:name=>model.root.getObjectByName(name)};
}

test('Pincer clicks once per claw, closes on the mark and stays tangled during the punish',()=>{
  const {a,pose,find}=rig('pincer');
  const claws=[find('clawL'),find('clawR')];
  for(const [i,p] of PINCH.clicks.entries()){
    pose('wind',p);
    assert.equal(claws[i].children[0].rotation.x,0);
    assert.ok(claws[1-i].children[0].rotation.x>.3);
  }
  pose('wind',1);
  for(const claw of claws)assert.ok(claw.children[0].rotation.x>.7);
  pose('strike',PINCH.beat);
  for(const claw of claws){
    const jaw=claw.children[0];
    assert.equal(jaw.rotation.x,0);
    jaw.geometry.computeBoundingBox();
    const tip=claw.localToWorld(new Vector3(0,0,jaw.geometry.boundingBox.max.z));
    assert.ok(Math.hypot(tip.x-a.aim.x,tip.z-a.aim.z)<.01);
  }
  for(const phase of ['recover','stun']){
    pose(phase,.32);
    for(const claw of claws){
      const tip=new Vector3(0,0,1).applyQuaternion(claw.quaternion).add(claw.position);
      assert.ok(tip.x*claw.position.x<0);
    }
  }
});

test('Walker plants each foot on cue, then launches from the matching cheek',()=>{
  const {a,pose,find}=rig('walker');
  const boots=PARADE.stamps.map((_,i)=>find('walkerBoot'+i));
  for(const [i,stamp] of PARADE.stamps.entries()){
    pose('wind',stamp-.04);
    assert.ok(boots[i].position.y>.4);
    pose('wind',stamp);
    assert.equal(boots[i].position.y,0);
  }
  for(const [i,{from}] of a.shots.entries()){
    const time=i*PARADE.interval;
    pose('strike',time/PARADE.duration);
    const tip=find('walkerPort'+i).getWorldPosition(new Vector3());
    assert.ok(tip.distanceTo(from)<1e-6);
    pose('strike',(time+.06)/PARADE.duration);
    for(const [j,boot] of boots.entries())assert.equal(boot.position.y>.4,i===j);
  }
});

test('Claws and boots clear the floor throughout the attack',()=>{
  const box=new Box3();
  for(const kind of ['pincer','walker']){
    const {pose,root}=makeActor(kind);
    for(const phase of ['idle','wind','strike','recover','stun']){
      for(let i=0;i<=50;i++){
        pose({phase,p:i/50,time:4+i/50});
        root.updateMatrixWorld();
        box.setFromObject(root,true);
        assert.ok(box.min.y>=-.01,kind+' '+phase+' '+i);
      }
    }
  }
});

test('Matching patrols share meshes but blink and walk out of step',()=>{
  const a=makeActor('walker'),b=makeActor('walker');
  const mask=actor=>actor.root.getObjectByName('face').geometry;
  const foot=actor=>actor.root.getObjectByName('walkerBoot0').position;
  const idle=mask(a);
  assert.equal(mask(b),idle);
  for(let time=.1;time<3&&mask(a)===idle;time+=.02){
    a.pose({time,move:1});
    b.pose({time,move:1,rigKey:'walker#1'});
  }
  assert.notEqual(mask(a),idle);
  assert.equal(mask(b),idle);
  assert.ok(foot(a).distanceTo(foot(b))>.05);
  for(const actor of [a,b]){
    actor.pose({time:4,phase:'wind',p:PARADE.stamps[0],rigKey:actor===a?'walker':'walker#1'});
    assert.equal(foot(actor).y,0);
  }
});
