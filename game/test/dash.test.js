import test from 'node:test';
import assert from 'node:assert/strict';
import {Fight,GLIDE,PRISM_MOVE,STEP} from '../src/combat/fight.js';
import {makeActor} from '../src/render/cast.js';

const right={x:1,z:0},idle={x:0,z:0},ticks=Math.round(PRISM_MOVE/STEP);
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,`${x} should be ${y}`);

test('both dashes cancel shot recoil, peak after takeoff and blend into a held stride',()=>{
  for(const parry of [true,false]){
    const f=new Fight(),h=f.hero,speed=[];
    for(let i=0;i<8;i++)f.step({...idle,hit:true});
    assert.ok(h.phase==='fire'&&h.vz>0);
    for(let i=0;i<(parry?ticks:21);i++){
      const x=h.x;
      f.step({...right,parry,dash:!parry});
      speed.push((h.x-x)/STEP);
    }
    near(h.x-h.launch.x,GLIDE);near(h.z,h.launch.z);
    assert.ok(h.hands.some(hand=>hand.phase==='out'));
    assert.ok(speed[0]>14&&speed[0]<19);
    assert.ok(speed[3]>speed[0]&&speed[6]>speed[3]);
    assert.ok(speed[6]>35&&speed[6]<45);
    assert.ok(speed[12]<speed[6]&&speed.at(-2)>speed.at(-1));
    const x=h.x;
    f.step(right);
    const run=(h.x-x)/STEP;
    near(run,7.6);
    assert.ok(Math.abs(speed.at(-1)-run)<.2);
  }
});

test('turning bends the path progressively and preserves its length and lock',()=>{
  const f=new Fight(),h=f.hero,a=f.foes[0];
  Object.assign(a,{phase:'idle',speed:0,duration:2,x:-3,z:-1});
  let arc=0;
  for(let i=0;i<ticks;i++){
    const {x,z,dashYaw}=h;
    f.step(i?{x:0,z:-1}:{...right,parry:true});
    arc+=Math.hypot(h.x-x,h.z-z);
    if(i)assert.ok(h.dashYaw>=dashYaw&&h.dashYaw-dashYaw<=13.2*STEP+1e-9);
    near(h.yaw,Math.atan2(a.x-h.x,a.z-h.z));
  }
  near(arc,GLIDE);
  assert.ok(h.z<h.launch.z-1&&h.x>3);
  near(h.dashYaw-h.launch.yaw,4*Math.PI/9);
  near(h.moveYaw,Math.PI);
  near(h.guardAt,h.launch.time);
});

test('holding back brakes the last stride before reversing in an air dash',()=>{
  const f=new Fight(),h=f.hero;
  f.step({...idle,jump:true});
  let speed=0,peak=0;
  for(let i=0;i<21;i++){
    const x=h.x;
    f.step(i?{x:-1,z:0}:{...right,dash:true});
    speed=(h.x-x)/STEP;
    peak=Math.max(h.x,peak);
  }
  assert.ok(h.x>GLIDE-.3&&h.x<peak&&peak<GLIDE);
  assert.ok(Math.abs(speed+7.6)<.5);
  assert.ok(h.y>1);
  const x=h.x;
  f.step({x:-1,z:0});
  near((h.x-x)/STEP,-7.6);
  assert.ok(h.y>1);
});

test('release coasts to a single skid on the same tile and leaves a fixed trail',()=>{
  for(const parry of [true,false]){
    const events=[],f=new Fight(e=>events.push(e)),h=f.hero;
    const length=parry?ticks:21;
    for(let i=0;i<length;i++)f.step(i?idle:{...right,parry,dash:!parry});
    near(h.x,GLIDE);
    const path=h.launch.trail;
    assert.equal(path.length,length+1);
    near(path[0].x,0);near(path.at(-1).x,GLIDE);
    const speed=(h.x-path.at(-2).x)/STEP;
    assert.ok(speed>=0&&speed<.5);
    f.step(right);
    assert.ok(h.x>GLIDE);
    near(path.at(-1).x,GLIDE);
    assert.equal(events.filter(e=>e.type==='skid').length,1);
  }
});

test('Prism uses the direction at button down and unlocks jump and shot after 150 ms',()=>{
  const f=new Fight(),h=f.hero;
  f.step({...idle,hit:true});
  f.step({...idle,guardDirection:right,parry:true});
  for(let i=1;i<ticks;i++)f.step({...idle,hit:true,jump:true});
  near(h.x,GLIDE);
  assert.equal(h.phase,'parry');
  assert.ok(!h.jump&&h.hands.every(hand=>hand.phase==='dock'));
  f.step({...idle,hit:true,jump:true});
  assert.equal(h.phase,'fire');
  assert.ok(h.jump>0);
  const planted=new Fight();
  planted.step({...right,guardDirection:idle,parry:true});
  assert.equal(planted.hero.phase,'parry');
  assert.ok(!planted.hero.glide);
  near(planted.hero.x,0);
});

test('a quick tap banks the boots, settles after travel, and returns to the resting pose',()=>{
  const f=new Fight(),h=f.hero,m=makeActor('hero');
  const boot=side=>m.root.getObjectByName('boot'+side);
  for(let i=0;i<34;i++){
    f.step(i?idle:{...right,parry:true});
    m.pose({...h,time:f.time,yaw:0});
    if(i===8)assert.ok(boot('L').position.y>boot('R').position.y+.1);
    if(i===ticks)assert.ok(boot('R').position.x>.35);
  }
  const rest=makeActor('hero');
  rest.pose({time:f.time});
  for(const name of ['bootL','bootR','gloveL','gloveR']){
    const a=m.root.getObjectByName(name),b=rest.root.getObjectByName(name);
    near(a.position.distanceTo(b.position),0);
    near(a.quaternion.angleTo(b.quaternion),0);
  }
});
