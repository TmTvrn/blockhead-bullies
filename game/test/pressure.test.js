import test from 'node:test';
import assert from 'node:assert/strict';
import {Fight,enemy,STEP} from '../src/combat/fight.js';

const idle={x:0,z:0},guard={...idle,parry:true};
function encounter(...foes){
  const hits=[];
  const f=new Fight(e=>{if(e.type==='repulse')hits.push(e);});
  f.hero.z=0;
  f.foes=foes;
  return {f,h:f.hero,hits};
}
function attack(f,a){
  f.prepare(a);
  f.lock(a);
  f.release(a);
  f.step(guard);
}
function advance(f,n,input=idle){
  for(let i=0;i<n;i++)f.step(input);
}

test('a caught kick recoils immediately, then the expanding wave pushes another bully once',()=>{
  const a=enemy('kick',1.91,0,3),b=enemy('bonk',-3.9,0,3);
  const {f,h,hits}=encounter(a,b);
  attack(f,a);
  assert.equal(f.parries,1);
  assert.equal(a.phase,'stun');
  assert.ok(a.x>1.91);
  assert.equal(b.phase,'idle');
  assert.equal(hits.length,1);
  assert.equal(h.catchX,0);
  assert.equal(h.catchZ,0);
  assert.equal(h.catchYaw,Math.PI/2);
  const contactX=a.x;
  f.step(idle);
  assert.equal(a.x,contactX); // hold the impact during hit-stop
  advance(f,66,{x:0,z:1});
  assert.ok(h.z>3&&a.x>4.5&&b.x<-6);
  assert.ok(Math.abs(b.z)<1e-8); // wave stays at the catch when Pip runs away
  assert.equal(hits.length,2);
  assert.equal(f.pulse,null);
  assert.equal(a.hp,a.max);
  assert.equal(b.hp,b.max);
});

test('lock snaps to the new nearest bully while the catch still faces the incoming hit',()=>{
  const a=enemy('kick',1.91,0,3),b=enemy('bonk',-1.92,0,3);
  const {f,h}=encounter(a,b);
  f.prepare(b);
  f.lock(b);
  const aim={...b.aim};
  attack(f,a);
  assert.ok(a.x>-b.x);
  assert.ok(f.targetFoe===b);
  assert.equal(h.yaw,-Math.PI/2);
  assert.equal(h.catchYaw,Math.PI/2);
  advance(f,36);
  assert.equal(b.x,-1.92);
  assert.equal(b.phase,'wind');
  assert.deepEqual(b.aim,aim);
});

test('an empty guard has no crowd control',()=>{
  const a=enemy('bonk',2,0,3);
  const {f,hits}=encounter(a);
  f.step(guard);
  advance(f,45);
  assert.equal(a.x,2);
  assert.equal(a.phase,'idle');
  assert.equal(hits.length,0);
});

test('the wave misses distant, dormant, entering, buried and defeated rivals',()=>{
  const excluded=[{x:4.7},{dormant:true},{phase:'enter'},{y:-1},{hp:0}]
    .map(state=>Object.assign(enemy('bonk',1,0,3),state));
  const {f,hits}=encounter(...excluded);
  // Keep each exclusion fixed through the entire pulse.
  f.player(guard,STEP);
  assert.ok(f.threat({x:1,z:0},false));
  for(let i=0;i<44;i++){
    f.pressure(STEP);
    f.time+=STEP;
  }
  assert.equal(hits.length,0);
  assert.ok(excluded.every(a=>!a.kickback));
});

test('kickback stops at the rail in Arcade and inside an offset patrol zone',()=>{
  for(const zone of [undefined,{x:-3,z:0,w:12,d:10}]){
    const wall=zone?zone.x+zone.w/2:10;
    const a=enemy('kick',wall-3+1.91,0,3);
    const {f,h,hits}=encounter(a);
    h.x=wall-3;
    a.zone=zone;
    attack(f,a);
    advance(f,65);
    assert.equal(hits.length,1);
    assert.ok(Math.abs(a.x+a.r-wall)<1e-8);
    assert.equal(a.kickback,null);
  }
});

test('the Bruiser reacts without breaking the locked jab into hook',()=>{
  const boss=enemy('bruiser',-2.32,0,3);
  const {f,hits}=encounter(boss);
  attack(f,boss);
  advance(f,20);
  assert.equal(f.parries,1);
  assert.equal(hits.length,1);
  assert.equal(boss.phase,'jab');
  assert.equal(boss.kickback.strength,0);
  advance(f,40);
  assert.equal(boss.phase,'wind');
  assert.equal(boss.mode,'hook');
  assert.ok(boss.x>-2.32);
});

test('a caught Pogo uncoils away from the visor during the first few live frames',()=>{
  const a=enemy('bonk',1.72,0,3);
  const {f,h,hits}=encounter(a);
  a.phase='stun';
  f.player(guard,STEP);
  assert.ok(f.threat(a,true));
  for(let n=0;n<4;n++){
    f.pressure(STEP);
    f.time+=STEP;
  }
  assert.equal(hits.length,1);
  assert.ok(a.x-h.x>3.25);
  for(let n=0;n<40;n++){
    f.pressure(STEP);
    f.time+=STEP;
  }
  assert.equal(hits.length,1);
  assert.ok(a.x>5&&a.x<5.6);
  assert.equal(a.kickback,null);
});
