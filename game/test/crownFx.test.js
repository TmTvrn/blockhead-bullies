import test from 'node:test';
import assert from 'node:assert/strict';
import {OrthographicCamera,Vector3} from 'three';
import {makeActor} from '../src/render/cast.js';
import {gloveSweep,punchGlint} from '../src/render/crownFx.js';
import {JAB,HOOK} from '../src/combat/fight.js';

test('the jab drives the loaded glove onto the marked centerline',()=>{
  const {root,pose}=makeActor('bruiser');
  const fist=root.getObjectByName('jabGlove');
  for(const yaw of [0,1.74,-2.94]){
    root.rotation.y=yaw;
    const forward=new Vector3(Math.sin(yaw),0,Math.cos(yaw));
    pose({phase:'wind',mode:'jab',p:.88,time:1,yaw});
    assert.ok(fist.getWorldPosition(new Vector3()).dot(forward)<0);
    pose({phase:'jab',mode:'jab',p:.28,time:1.21,yaw});
    const end=fist.getWorldPosition(new Vector3());
    end.y=0;
    assert.ok(end.distanceTo(forward.multiplyScalar(2.13))<.1);
  }
});

test('the live jab stays straight and the right glove sweeps inside the hook disk',()=>{
  const {root,pose}=makeActor('bruiser');
  let time=0;
  for(const [mode,move] of [['jab',JAB],['hook',HOOK]]){
    const fist=root.getObjectByName(mode+'Glove');
    for(const yaw of [0,-1.2,2.93]){
      root.rotation.y=yaw;
      const forward=new Vector3(Math.sin(yaw),0,Math.cos(yaw));
      const right=new Vector3(forward.z,0,-forward.x);
      function at(phase,p){
        time+=.2;
        pose({mode,phase,p,time,yaw,guarded:true});
        return fist.getWorldPosition(new Vector3());
      }
      const loaded=at('wind',1);
      assert.ok(loaded.distanceTo(at(mode,0))<1e-6);
      if(mode==='jab')assert.ok(loaded.y>2.5);
      else assert.ok(loaded.y<2.2&&loaded.dot(right)>1.8);
      let lastX=Infinity;
      for(let i=0;i<=20;i++){
        const hand=at(mode,move.start+(move.end-move.start)*i/20);
        const x=hand.dot(right),z=hand.dot(forward);
        assert.ok(Math.hypot(x,z-move.reach)<move.r);
        if(mode==='jab')assert.ok(Math.abs(x)<1e-6&&Math.abs(z-2.13)<.01);
        else{
          assert.ok(x<lastX);
          if(i===0)assert.ok(x>1.2);
          if(i===10)assert.ok(z>2.4);
          if(i===20)assert.ok(x< -1.2);
          lastX=x;
        }
      }
    }
  }
});

test('locked jab arrows follow the aim and hook arrows follow the sweep inside the warning ring',()=>{
  const yaw=.68;
  for(const mode of ['jab','hook']){
    const r=(mode==='jab'?JAB:HOOK).r+.56;
    for(const p of [.42,.9,1]){
      const arrows=[],d={arc(){},strip(){},arrow(x,z,angle,size){
        arrows.push(angle);
        assert.ok(Math.hypot(x,z)+.54*size<r);
        if(mode==='jab')assert.equal(angle,yaw);
        else assert.ok(x*Math.cos(angle)-z*Math.sin(angle)>1);
      }};
      punchGlint(d,{mode,yaw,p},0,0,r,false);
      assert.equal(new Set(arrows).size,mode==='jab'?1:2);
    }
  }
});

test('speed lines meet the posed fists and stop on a catch or in reduced motion',()=>{
  const {root,pose}=makeActor('bruiser');
  const path=Array.from({length:17},()=>new Vector3());
  const camera=new OrthographicCamera();
  camera.position.set(0,19,24);camera.lookAt(0,0,0);
  for(const phase of ['jab','spin','hook']){
    const a={phase,mode:phase,enraged:true,yaw:-.81,p:.26,time:1};
    root.rotation.y=a.yaw;
    pose(a);
    const tips=[],d={streak(axis,width,color,alpha){
      assert.ok(width>0&&alpha>0&&alpha<=1);
      assert.ok(path.every(v=>Number.isFinite(v.length())&&v.y>.6));
      if(phase==='spin')assert.ok(path[0].distanceTo(path.at(-1))>2);
      const midpoint=path[0].clone().lerp(path.at(-1),.5);
      if(phase==='jab')assert.ok(midpoint.distanceTo(path[8])<1e-6);
      if(phase==='hook')assert.ok(midpoint.distanceTo(path[8])>.3);
      tips.push(path.at(-1).clone());
    }};
    gloveSweep(d,a,root,camera,path,true);
    gloveSweep(d,{...a,deflected:true},root,camera,path,false);
    assert.equal(tips.length,0);
    gloveSweep(d,a,root,camera,path,false);
    assert.equal(tips.length,phase==='spin'?6:3);
    for(const name of ['jab','hook']){
      if(phase!=='spin'&&phase!==name)continue;
      const glove=root.getObjectByName(name+'Glove').getWorldPosition(new Vector3());
      assert.ok(tips.some(tip=>tip.distanceTo(glove)<1e-6));
    }
  }
});

test('Pip opens the visor in profile without changing the direction of a catch',()=>{
  const {root,pose}=makeActor('hero');
  const eyes=root.getObjectByName('visorEyes'),camera=new Vector3(0,19,24).normalize();
  for(const yaw of [-1.35,1.35]){
    root.rotation.y=yaw;
    pose({phase:'deflect',yaw,p:.104,time:1});
    assert.ok(eyes.getWorldDirection(new Vector3()).dot(camera)>.72);
    assert.equal(root.rotation.y,yaw);
  }
});

test('both cuffs reflect the guard and retract immediately when a blow is caught',()=>{
  const {root,pose}=makeActor('bruiser');
  const gloves=['jabGlove','hookGlove'].map(name=>root.getObjectByName(name));
  const bare=gloves.map(m=>m.geometry);
  pose({time:.1,phase:'wind',mode:'jab',p:.72,guarded:true});
  const cuffs=gloves.map(m=>m.geometry);
  assert.ok(cuffs.every((g,i)=>g!==bare[i]));
  pose({time:.2,phase:'jab',mode:'jab',p:.12,deflected:true,deflectAt:.2});
  assert.ok(gloves.every((m,i)=>m.geometry===bare[i]));
  pose({time:.3,phase:'wind',mode:'hook',p:.3,guarded:true});
  assert.ok(gloves.every((m,i)=>m.geometry===cuffs[i]));
  pose({time:.4,phase:'marquee',p:0});
  assert.ok(gloves.every((m,i)=>m.geometry===bare[i]));
});

test('a Duet holds compression through hit-stop, then recoils along the shot and settles',()=>{
  const {root,pose}=makeActor('bruiser');
  const face=root.getObjectByName('face'),chest=face.parent.parent;
  const yaw=-1.2,duetYaw=2.18;
  const shot=new Vector3(Math.sin(duetYaw),0,Math.cos(duetYaw));
  root.rotation.y=yaw;
  function sample(duetAge,reduce=false){
    pose({phase:'hook',mode:'hook',p:.71,deflected:true,deflectAt:.72,time:1,yaw,duetAge,duetYaw,reduce});
    return {center:chest.getWorldPosition(new Vector3()),face:face.geometry.id,
      left:root.getObjectByName('jabGlove').getWorldPosition(new Vector3()),
      right:root.getObjectByName('hookGlove').getWorldPosition(new Vector3())};
  }
  const rest=sample(),impact=sample(0);
  assert.deepEqual(sample(0),impact);
  assert.ok(impact.center.y<rest.center.y-.4);
  const peak=sample(.13);
  assert.notEqual(peak.face,impact.face);
  assert.ok(peak.center.dot(shot)>.4&&peak.center.y>rest.center.y+.35);
  assert.ok(peak.left.y>impact.left.y&&peak.right.y>impact.right.y);
  assert.ok(face.getWorldDirection(new Vector3()).dot(new Vector3(0,19,24).normalize())>.9);
  assert.ok(sample(.33).center.y<rest.center.y);
  assert.deepEqual(sample(.42),rest);
  const reduced=sample(.13,true);
  assert.equal(reduced.face,peak.face);
  assert.deepEqual(reduced.center,rest.center);
  assert.equal(root.rotation.y,yaw);
  assert.equal(root.position.length(),0);
});

test('Duet recoil yields to attack tells, the echo count, roar, knockout and bows',()=>{
  const {root,pose}=makeActor('bruiser');
  let time=0;
  for(const phase of ['wind','jab','hook','flat','spin','recover','roar','die','bow','marquee']){
    time++;
    function sample(duetAge){
      pose({phase,mode:phase==='wind'?'jab':phase,p:.5,time,
        echo:phase==='recover'?.52:-1,duetAge});
      root.updateMatrixWorld(true);
      const rig=[];
      root.traverse(m=>rig.push([m.geometry?.id,...m.matrixWorld.elements]));
      return rig;
    }
    assert.deepEqual(sample(.13),sample(),phase);
  }
});

test('the Crown spin holds eye contact from either wing without stopping the fists',()=>{
  const {root,pose}=makeActor('bruiser');
  const face=root.getObjectByName('face'),hand=root.getObjectByName('hookGlove');
  for(const yaw of [-3.13,-1.6,0,1.6,3.13]){
    root.rotation.y=yaw;
    let last,travel=0;
    for(let i=0;i<=60;i++){
      pose({phase:'spin',mode:'spin',crown:true,guarded:true,enraged:true,yaw,p:i/60,time:i/60});
      const front=face.getWorldDirection(new Vector3());
      assert.ok(front.dot(new Vector3(0,19,24).normalize())>.84);
      const tip=hand.getWorldPosition(new Vector3());
      if(last)travel+=tip.distanceTo(last);
      last=tip;
    }
    assert.ok(travel>36);
  }
});

test('the last three voices rebuild the Bruiser, then the reduced and full poses agree',()=>{
  const {root,pose}=makeActor('bruiser');
  const face=root.getObjectByName('face');
  function sample(time,reduce=false){
    pose({time,phase:'bow',p:time*111/480,triangle:true,reduce});
    return {id:face.geometry.id,center:face.getWorldPosition(new Vector3()),
      hook:root.getObjectByName('hookGlove').getWorldPosition(new Vector3())};
  }
  const folded=sample(0),surprise=sample(.32),smile=sample(.54);
  assert.ok(folded.center.y<surprise.center.y-1);
  assert.equal(new Set([folded.id,surprise.id,smile.id]).size,3);
  assert.equal(sample(0,true).id,smile.id);
  assert.deepEqual(sample(.85),sample(.85,true));
  assert.deepEqual(sample(0),folded);
});
