import test from 'node:test';
import assert from 'node:assert/strict';
import {OrthographicCamera,Vector3} from 'three';
import {makeActor} from './cast.js';
import {gloveSweep} from './crownFx.js';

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
