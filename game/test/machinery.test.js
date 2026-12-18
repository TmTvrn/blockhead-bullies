import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from 'three';
import {makeMachine} from '../src/render/machinery.js';
import {makeSawRail,railOffset} from '../src/render/sawRail.js';

function pose(rig,phase,p,t,reduce){
  rig.update(phase,p,t,reduce);
  rig.root.updateMatrixWorld(true);
  const visible=[];
  rig.root.traverseVisible(part=>{
    if(!part.isMesh)return;
    const matrix=part.matrixWorld.toArray();
    assert.ok(matrix.every(Number.isFinite),rig.root.name+' '+phase);
    // Ignore floating-point drift when a recovery settles at its rest pose.
    visible.push([part.name,...matrix.map(n=>Math.round(n*1e6)||0)]);
  });
  return visible;
}

test('reduced motion retains the attack poses without time-driven shake, spin or flicker',()=>{
  for(const rig of [...['hammer','spring','flame','saw'].map(makeMachine),makeSawRail()]){
    for(const phase of ['idle','wind','strike','recover'])for(const p of [0,.2,.5,.85,1]){
      pose(rig,phase,p,1,false);
      assert.deepEqual(pose(rig,phase,p,1,true),pose(rig,phase,p,2,true),rig.root.name+' '+phase);
    }
    assert.notDeepEqual(pose(rig,'idle',0,0,true),pose(rig,'strike',.5,0,true));
    assert.deepEqual(pose(rig,'recover',1,0,true),pose(rig,'idle',0,0,true));
  }
});

test('the rail blade follows the full collision sweep and retracts before returning',()=>{
  const rig=makeSawRail(),wheel=rig.root.getObjectByName('Bunker wheel');
  for(const reduce of [false,true]){
    let last=-4.5;
    for(let i=0;i<=20;i++){
      const p=i/20;
      pose(rig,'strike',p,p,reduce);
      assert.ok(wheel.visible);
      if(!i)assert.equal(wheel.position.x,-4.5);
      assert.equal(wheel.position.x,railOffset('strike',p));
      assert.ok(wheel.position.x>=last);
      last=wheel.position.x;
      const top=new Box3().setFromObject(wheel,true).max.y;
      assert.ok(top>1.9&&top<=2.001);
    }
    assert.equal(last,4.5);
    pose(rig,'recover',.5,1,reduce);
    assert.ok(!wheel.visible);
    pose(rig,'recover',1,2,reduce);
    assert.equal(wheel.position.x,-4.5);
  }
});
