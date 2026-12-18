import test from 'node:test';
import assert from 'node:assert/strict';
import {BAR,rollSpeed,rollIn} from '../src/combat/backbeat.js';
import {makeRoll,drawRoll} from '../src/render/backbeatView.js';
import {catchIn} from '../src/core/timing.js';
import {Fight,STEP} from '../src/combat/fight.js';
import {Song,finale} from '../src/world/song.js';

const neutral={x:0,z:0};
function duel(){
  const f=new Song(undefined,finale);
  f.short={mask:7,heart:0};
  return f;
}

function ready(f=duel(),z=1.5,cycle=2){
  const a=f.foes[0],events=[];
  Object.assign(a,{phase:'recover',mode:'hook',cycle,enraged:true,x:3,z:3,y:0,
    duration:.7,p:.999,hp:20,locked:false});
  Object.assign(f.hero,{x:-4,z});
  f.emit=e=>events.push(e.type);
  f.step(neutral);
  return {f,a,events};
}

test('only the first Fury hook in Crash Isles leads to the organ',()=>{
  for(const other of [new Fight(undefined,'bruiser'),new Song(undefined,finale)]){
    const {f}=ready(other);
    assert.ok(!f.backbeat);
  }
  assert.ok(!ready(duel(),2,4).f.backbeat);
  const {f,a}=ready();
  assert.ok(f.crownGuard&&f.backbeat);
  assert.equal(a.phase,'conduct');
  assert.equal(a.y,0);
  const start=a.x;
  for(let n=0;n<75;n++)f.step(neutral);
  assert.ok(a.x>start&&a.y===0&&a.z<0);
  assert.equal(f.hero.hp,6);
});

for(const z of [-5.44,0,5.44]){
  test('keyboard contact at z='+z+' agrees with the rail, guard diamonds and both landings',()=>{
    const {f,events}=ready(duel(),z);
    const b=f.backbeat;
    let expected=b.at+BAR.lead+(z-BAR.back)/rollSpeed,hits=0;
    for(let n=0;n<5/STEP&&f.backbeat;n++){
      const due=catchIn(f);
      if(Number.isFinite(due))assert.ok(Math.abs(f.time+due-expected)<STEP);
      const hp=f.hero.hp;
      f.step(neutral);
      if(hp===f.hero.hp)continue;
      assert.ok(!f.backbeat||b.passed);
      assert.ok(Math.abs(f.time-expected)<STEP);
      assert.ok(b.z>=z&&b.z<z+rollSpeed*STEP);
      hits++;
      // The first impact knocks Pip along the lane. Keep the second
      // test station at the original coordinate, clear of the Bruiser.
      f.hero.z=z;f.hero.vz=0;
      expected+=BAR.gap;
    }
    assert.equal(hits,2);
    assert.equal(events.filter(e=>e==='keyRush').length,2);
    assert.equal(rollIn(f),Infinity);
  });
}

for(const answer of ['catch','jump twice','jump then catch']){
  test('Backbeat can be cleared by '+answer,()=>{
    const {f,a,events}=ready(),b=f.backbeat;
    let previous=Infinity;
    for(let i=0;i<5/STEP&&f.backbeat;i++){
      const due=catchIn(f),jump=answer==='jump twice'||answer==='jump then catch'&&b.row===1;
      f.step({...neutral,parry:!jump&&due<.08,jump:jump&&due<.18});
      if(b.returned){
        assert.equal(rollIn(f),Infinity);
        assert.ok(!f.crownGuard&&b.z<=previous);
        assert.equal(a.phase,'stun');
        previous=b.z;
      }
    }
    assert.equal(f.backbeat,null);
    assert.equal(f.hero.hp,6);
    assert.equal(f.parries,answer==='jump twice'?0:1);
    assert.equal(events.filter(e=>e==='keyReturn').length,f.parries);
    assert.equal(events.filter(e=>e==='keyRush').length,answer==='catch'?1:2);
    assert.equal(events.filter(e=>e==='jump').length,answer==='catch'?0:answer==='jump twice'?2:1);
    f.step(neutral);
    assert.ok(!f.crownGuard);
  });
}

test('an Encore KO silences the organ immediately, including on the second row',()=>{
  for(const age of [.56,1.21,2.74]){
    const {f,a}=ready();
    const end=f.time+age;
    while(f.time<end)f.step({...neutral,jump:catchIn(f)<.18});
    assert.ok(f.backbeat);
    f.damage(a,a.hp,f.hero,'',true);
    assert.ok(!f.backbeat);
    assert.equal(catchIn(f),Infinity);
    for(let i=0;i<2/STEP;i++)f.step(neutral);
    assert.equal(f.status,'win');
    assert.equal(f.hero.hp,6);
  }
});

test('one keyboard mesh follows the same leading edge at either motion setting',()=>{
  const keys=makeRoll(),geometry=keys.geometry;
  const d={strip(){},arrow(){}};
  for(const reduce of [false,true]){
    const {f}=ready(),b=f.backbeat;
    while(f.backbeat){
      f.step({...neutral,parry:catchIn(f)<.09});
      drawRoll(keys,d,b,f.time,reduce);
      assert.equal(keys.position.z,b.z);
      assert.equal(keys.geometry,geometry);
      if(reduce)assert.equal(keys.rotation.x,0);
    }
  }
});

test('the Bruiser leads a running target but never follows a reversal after lock',()=>{
  for(const cycle of [1,2]){
    const f=duel(),a=f.foes[0],h=f.hero;
    Object.assign(a,{x:0,z:-4,y:0,cycle});
    Object.assign(h,{x:-4,z:3,move:1,moveYaw:Math.PI/2});
    f.prepare(a);
    const time=a.duration-a.lockTime;
    for(let n=0;n<Math.ceil(time/STEP)+1&&!a.locked;n++)f.step({x:1,z:0});
    assert.ok(a.locked);
    const yaw=a.yaw;
    assert.ok(yaw>Math.atan2(h.x-a.x,h.z-a.z)+.2);
    for(let i=0;i<44;i++){
      f.step({x:-1,z:0});
      assert.equal(a.yaw,yaw);
    }
    assert.equal(f.hero.hp,6);
  }
});

test('turning and jumping the low attacks can win the duel without a single Prism catch',()=>{
  const f=duel(),a=f.foes[0],dirs=[[1,0],[0,1],[-1,0],[0,-1]];
  for(let i=0;i<60/STEP&&f.status==='live';i++){
    const [x,z]=dirs[Math.floor(i/180)%4];
    const low=f.backbeat||f.rings.some(w=>!w.passed)||a.mode==='flat'||a.mode==='spin';
    f.step({x,z,hit:true,jump:low&&catchIn(f)<.22});
  }
  assert.equal(f.status,'win');
  assert.equal(f.parries,0);
  assert.ok(f.hero.hp>0);
});
