import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {Fight,STAMP,CAST,STEP} from '../src/combat/fight.js';
import {catchIn} from '../src/core/timing.js';
import {makeActor} from '../src/render/cast.js';

const idle={x:0,z:0};
function playTo(f,condition,input=()=>idle){
  for(let i=0;i<8/STEP;i++){
    if(condition())return;
    f.step(input());
  }
  assert.fail('Never reached '+condition);
}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' ≠ '+y);

test('Death Roll lands on a fixed face before the warning locks and the spell fires',()=>{
  const events=[];
  const f=new Fight(e=>events.push(e.type),'die'),a=f.foes[0];
  const model=makeActor('die'),die=model.root.getObjectByName('dieBody');
  const flame=model.root.getObjectByName('flame'),frost=model.root.getObjectByName('frost');
  const y=obj=>obj.getWorldPosition(new Vector3()).y;
  const pose=()=>{
    model.root.rotation.y=a.yaw;
    model.pose({...a,time:f.time});
  };
  for(const [top,base,clack,hit] of [[flame,frost,'fireClack','blast'],[frost,flame,'iceClack','ice']]){
    playTo(f,()=>a.phase==='wind');
    events.length=0;
    pose();
    const angle=die.rotation.x;
    assert.ok(y(base)>y(top));
    playTo(f,()=>a.p>=.25);
    pose();
    assert.ok(y(die)>2.3);
    playTo(f,()=>events.includes(clack));
    assert.ok(a.p>=CAST.land&&!a.locked);
    pose();
    near(die.rotation.x-angle,3*Math.PI);
    near(y(die),.89*die.scale.y);
    near(top.getWorldDirection(new Vector3()).y,1);
    near(base.getWorldDirection(new Vector3()).y,-1);
    playTo(f,()=>a.locked);
    pose();
    const face=top.getWorldPosition(new Vector3());
    playTo(f,()=>events.includes(hit));
    pose();
    near(top.getWorldPosition(new Vector3()).distanceTo(face),0);
    assert.ok(events.indexOf('lock')>events.indexOf(clack));
    assert.ok(events.indexOf(hit)>events.indexOf('lock'));
    playTo(f,()=>a.phase==='recover');
  }
});

test('each sole lands on its own marked point, including by a wall',()=>{
  const f=new Fight(()=>{},'stepper'),a=f.foes[0];
  playTo(f,()=>a.phase==='idle');
  Object.assign(a,{x:7.22,z:4.56});
  Object.assign(f.hero,{x:9.3,z:5.36});
  const actor=makeActor('stepper');
  for(const side of [1,-1]){
    playTo(f,()=>a.phase==='strike'&&a.p>=STAMP.beat);
    assert.equal(a.stamp.side,side);
    actor.root.position.set(a.x,0,a.z);
    actor.root.rotation.y=a.yaw;
    actor.pose({...a,time:f.time});
    const boot=actor.root.getObjectByName(side===1?'bootR':'bootL');
    const sole=boot.getWorldPosition(new Vector3());
    near(sole.x,a.aim.x);near(sole.z,a.aim.z);near(sole.y,0);
    const box=new Box3().setFromObject(boot,true);
    assert.ok(box.min.x>=-10&&box.max.x<=10&&box.min.z>=-6&&box.max.z<=6);
    f.step(idle);
    playTo(f,()=>a.phase!=='strike');
  }
});

test('catching either boot trips the Stepper and cancels any remaining stomp or wave',()=>{
  for(const skipFirst of [false,true]){
    const events=[];
    const f=new Fight(e=>events.push(e.type),'stepper'),a=f.foes[0];
    playTo(f,()=>a.phase==='stun',()=>{
      const jump=skipFirst&&!a.stamp?.second;
      return {...idle,jump:jump&&catchIn(f)<.18,parry:!jump&&catchIn(f)<.1};
    });
    assert.equal(a.stamp.second,skipFirst);
    assert.ok(a.stamp.tripped);
    assert.equal(f.parries,1);
    assert.ok(a.duration>1);
    playTo(f,()=>a.phase==='idle');
    assert.equal(events.includes('hurt'),false);
    assert.equal(events.includes('stepAgain'),skipFirst);
    assert.equal(events.includes('stamp'),skipFirst);
    assert.equal(f.rings.length,0);
  }
});
