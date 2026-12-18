import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Fight,STEP} from '../src/combat/fight.js';
import {FIELD,inField} from '../src/combat/poles.js';
import {catchIn} from '../src/core/timing.js';
import {makeActor} from '../src/render/cast.js';

const idle={x:0,z:0};
function reach(f,predicate,input=idle){
  for(let i=0;i<5/STEP;i++){
    if(predicate())return;
    f.step(input);
  }
  assert.fail('Pole Pals did not reach '+predicate);
}
function locked(){
  const events=[];
  const f=new Fight(e=>events.push(e.type),'poles');
  const [a]=f.foes;
  reach(f,()=>a.locked);
  return {f,a,h:f.hero,events};
}

test('Red draws in grounded boots, then Blue launches them once on the marked beat',()=>{
  const {f,a,h,events}=locked();
  const z=h.z,impact=f.time+catchIn(f);
  reach(f,()=>a.phase==='strike');
  assert.ok(z-h.z>1.9&&z-h.z<2.2);
  assert.equal(h.inv,0);
  reach(f,()=>events.includes('snap'));
  assert.ok(h.vz>20);
  assert.ok(Math.abs(f.time-impact)<2*STEP);
  assert.equal(catchIn(f),Infinity);
  reach(f,()=>a.phase==='recover');
  assert.ok(h.z>z);
  assert.equal(events.filter(e=>e==='hurt').length,1);
});

test('Jump avoids the drag, strafing clears the lane, and catching the clap opens both poles',()=>{
  for(const action of ['jump','strafe','catch']){
    const {f,a,h,events}=locked();
    const yaw=a.yaw;
    const start=h.z;
    const input=action==='jump'?{...idle,jump:true}:action==='strafe'?{...idle,x:1}:idle;
    reach(f,()=>a.phase==='strike',input);
    assert.equal(a.yaw,yaw);
    if(action==='jump')assert.ok(Math.abs(h.z-start)<.1);
    if(action==='strafe')assert.equal(catchIn(f),Infinity);
    if(action==='catch'){
      reach(f,()=>catchIn(f)<.09);
      f.step({...idle,parry:true});
    }
    reach(f,()=>events.includes('snap'));
    assert.equal(events.includes('hurt'),action==='jump');
    if(action==='catch'){
      assert.equal(f.parries,1);
      assert.equal(a.phase,'stun');
      assert.ok(a.duration>1);
      assert.equal(h.vz,0);
    }
  }
});

test('The magnetic field has round caps and can bank a bully after Pip sidesteps',()=>{
  const {f,a,h}=locked();
  const radius=h.r+FIELD.r;
  for(const [x,z] of [[0,FIELD.end+radius],[radius,3],[-radius,3],[0,FIELD.start-radius]]){
    const edge={x:a.x+x,z:a.z+z,r:h.r};
    assert.ok(inField(a,{...edge,r:h.r+.001}));
    assert.ok(!inField(a,{...edge,r:h.r-.001}));
  }
  const [victim]=new Fight(()=>{},'bonk').foes;
  Object.assign(victim,{phase:'idle',x:0,z:1,y:0,duration:15,speed:0});
  f.foes.push(victim);
  reach(f,()=>f.bank>0,{...idle,x:1});
  assert.equal(h.inv,0);
  assert.equal(victim.hp,victim.max-3);
  assert.ok(victim.vz>20);
  assert.equal(victim.phase,'stun');
});

test('Pole Pals meet cheek to cheek on the actual repel frame',()=>{
  const {root,pose}=makeActor('poles');
  function gap(phase,p,time){
    pose({time,phase,p});
    const left=root.getObjectByName('north').getWorldPosition(new Vector3());
    const right=root.getObjectByName('south').getWorldPosition(new Vector3());
    return left.distanceTo(right)-1.04;
  }
  assert.ok(gap('wind',.9,1)>1.4);
  assert.ok(Math.abs(gap('strike',FIELD.snap,1.27))<.02);
  assert.ok(gap('recover',.58,2.1)>1.4);
});
