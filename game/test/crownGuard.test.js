import test from 'node:test';
import assert from 'node:assert/strict';
import {ECHO,Fight,GUARD,RING,STEP,rounds} from '../src/combat/fight.js';
import {City} from '../src/world/city.js';
import {Song,finale} from '../src/world/song.js';
import {catchIn} from '../src/core/timing.js';
import {demoInput} from '../src/combat/demo.js';

const shoot={x:0,z:0,hit:true};
function duel(heart=0){
  const f=new Song(undefined,finale);
  f.short={mask:7,heart};
  f.heart=heart;
  return f;
}

// Standing still puts Pip inside the opening jab on the Isles. In
// Practice the jab falls short and the hook is the first real threat.
for(const [move,create] of [['jab',duel],['hook',()=>new Fight(undefined,'bruiser')]]){
  test('the first mint frame catches the Bruiser’s '+move,()=>{
    const f=create(),idle={x:0,z:0};
    for(let n=0;n<5/STEP&&catchIn(f)>GUARD;n++)f.step(idle);
    assert.equal(f.foes[0].mode,move);
    assert.ok(catchIn(f)<=GUARD);
    // A correct warning gives the full window, down to its final tick.
    for(let n=0;n<GUARD/STEP-1;n++)f.step({...idle,parry:n===0});
    assert.equal(f.parries,0);
    f.step(idle);
    assert.equal(f.parries,1);
    assert.ok(f.foes[0].deflected);
    assert.equal(f.hero.hp,f.hero.max);
  });
}

test('the Crown Peak wizard warns through the last ring step and no farther',()=>{
  // The last check is at radius 11.033… plus the 0.28 leading edge.
  for(const [distance,reachable] of [[11.3,true],[11.32,false],[12,false]]){
    const f=new City(undefined,7,0,finale,true,true);
    f.patrols=[];f.machines=[];
    f.rings.push({x:f.hero.x-distance,z:f.hero.z,r:RING.start,passed:false});
    let warned=false;
    for(let n=0;n<2/STEP&&f.rings.length;n++){
      const due=catchIn(f);
      if(!reachable)assert.equal(due,Infinity);
      const parry=!warned&&due<=GUARD;
      warned||=parry;
      f.step({x:0,z:0,parry});
    }
    assert.equal(f.rings.length,0);
    assert.equal(warned,reachable);
    assert.equal(f.parries,Number(reachable));
  }
});

test('only the Crash Isles windup guards, and both kinds of counters pass through',()=>{
  for(const [f,charge,damage] of [
    [duel(),{},0],
    [duel(),{counter:1},3],
    [duel(),{riposte:1,chord:1},5],
    [new Song(undefined,finale),{},1],
    [new Fight(undefined,'',rounds.length-1),{},1],
    [new Fight(undefined,'bruiser'),{},1]
  ]){
    const a=f.foes[0],events=[];
    f.emit=e=>events.push(e);
    Object.assign(f.hero,charge);
    Object.assign(a,{x:0,z:0,y:0});
    f.prepare(a);
    assert.equal(f.crownGuard,!!f.short);
    for(let n=0;n<.22/STEP;n++)f.step(shoot);
    assert.equal(a.max-a.hp,damage);
    assert.equal(events.some(e=>e.type==='clink'),!damage);
    assert.ok(!f.hero.counter&&!f.hero.riposte);
    f.recover(a);
    assert.equal(f.crownGuard,false);
  }
});

test('recoil at the tip of the jab still gives a full warning and two distinct catches',()=>{
  const f=duel(),a=f.foes[0];
  const warnings={jab:0,hook:0};
  let locked;
  for(let n=0;n<7/STEP&&f.parries<2;n++){
    const cue=catchIn(f);
    if(cue<.42&&cue>GUARD)warnings[a.mode]+=STEP;
    if(a.mode==='hook'&&a.phase==='wind'&&a.locked){
      const pose=[a.x,a.z,a.yaw];
      locked??=pose;
      assert.deepEqual(pose,locked);
    }
    f.step({x:0,z:0,hit:!f.parries,parry:cue<.08&&!f.hero.parry});
  }
  const lead=.42-GUARD-3*STEP;
  assert.ok(warnings.jab>lead&&warnings.hook>lead);
  assert.ok(locked&&a.deflected&&!f.crownGuard);
  assert.equal(f.hero.chord,2);
  assert.equal(f.hero.hp,f.hero.max);
});

test('Crown Peak punishes stationary fire and rewards the playable Duet and Slip route',()=>{
  for(const heart of [0,1]){
    for(const skilled of [false,true]){
      const f=duel(heart),events=[];
      f.emit=e=>events.push(e);
      for(let n=0;n<50/STEP&&f.status==='live';n++)f.step(skilled?demoInput(f):shoot);
      assert.equal(f.status,skilled?'win':'lose');
      if(skilled){
        assert.equal(f.heart,heart);
        assert.ok(events.some(e=>e.type==='encore'&&e.power===2));
        assert.ok(events.some(e=>e.type==='perfect'));
        assert.ok(events.some(e=>e.type==='roar'));
        assert.equal(events.filter(e=>e.type==='echoRing').length,1);
      }
    }
  }
});

test('only the opening Fury spin at Crown Peak calls the singers',()=>{
  for(const [f,enraged,cycle] of [
    [duel(),false,1],[duel(),true,4],
    [new Song(undefined,finale),true,0],
    [new Fight(undefined,'',rounds.length-1),true,0],
    [new Fight(undefined,'bruiser'),true,0]
  ]){
    const a=f.foes[0];
    Object.assign(a,{enraged,cycle});
    f.prepare(a);
    assert.equal(a.mode,'spin');
    assert.equal(f.crownEcho,null);
  }
});

function landing(diagonal=false){
  const f=duel(),a=f.foes[0],notes=[];
  f.emit=e=>{if(e.type==='echoBell'||e.type==='echoRing')notes.push({...e,time:f.time});};
  Object.assign(a,{x:0,z:0,y:0,enraged:true,cycle:0});
  Object.assign(f.hero,{x:diagonal?1.75:0,z:diagonal?2:3});
  f.prepare(a);
  let mark;
  for(let n=0;n<3/STEP&&f.crownEcho.phase==='spin';n++){
    const e=f.crownEcho;
    if(a.locked){
      mark??=[e.x,e.z];
      assert.deepEqual([e.x,e.z],mark);
    }
    f.step({x:0,z:0,jump:catchIn(f)<.17});
  }
  assert.equal(f.crownEcho.phase,'cue');
  assert.equal(a.phase,'recover');
  assert.deepEqual([a.x,a.z],mark);
  assert.equal(f.hero.hp,f.hero.max);
  return {f,a,notes};
}

for(const input of ['jump','catch','stand']){
  test('three bell cues predict one low wave on '+input,()=>{
    const {f,a,notes}=landing(input==='jump');
    const e=f.crownEcho,expected=f.time+catchIn(f);
    const release=f.time+ECHO.cue;
    let warning=0;
    for(let n=0;n<4/STEP&&f.crownEcho;n++){
      const due=catchIn(f);
      assert.ok(Math.abs(f.time+due-expected)<STEP);
      if(due<.42)warning+=STEP;
      assert.notEqual(a.phase,'wind');
      f.step({x:0,z:0,jump:input==='jump'&&due<.17,parry:input==='catch'&&due<.08});
    }
    assert.equal(f.crownEcho,null);
    assert.ok(e.wave.echo&&e.wave.passed);
    assert.ok(Math.abs(f.time-expected)<STEP&&warning>.4);
    assert.deepEqual(notes.map(n=>[n.type,n.power]),[
      ['echoBell',1],['echoBell',2],['echoBell',3],['echoRing',1]
    ]);
    for(const [i,n] of notes.entries()){
      assert.ok(Math.abs(n.time-(release-1+i/3))<STEP);
      assert.deepEqual([n.x,n.z],[e.x,e.z]);
    }
    assert.equal(f.parries,input==='catch'?1:0);
    assert.equal(f.hero.max-f.hero.hp,input==='stand'?1:0);
    const hit=f.time;
    for(let n=0;n<3/STEP&&a.phase!=='wind';n++)f.step({x:0,z:0});
    assert.equal(a.mode,'jab');
    assert.ok(f.time-hit>=ECHO.rest);
    assert.equal(f.hero.max-f.hero.hp,input==='stand'?1:0);
  });
}

test('a knockout cancels a pending count or travelling echo',()=>{
  for(const started of [false,true]){
    const {f,a,notes}=landing();
    if(started)for(let n=0;n<2/STEP&&!f.crownEcho.wave;n++)f.step({x:0,z:0});
    f.damage(a,a.hp,f.hero);
    assert.equal(f.crownEcho,null);
    assert.equal(catchIn(f),Infinity);
    for(let n=0;n<2/STEP;n++)f.step({x:0,z:0});
    assert.equal(f.status,'win');
    assert.equal(f.hero.hp,f.hero.max);
    assert.equal(notes.length,started?4:1);
  }
});

test('a slide clipped by the rail never advertises an impossible catch',()=>{
  const f=duel(),a=f.foes[0];
  Object.assign(f.hero,{x:3,z:5.44});
  Object.assign(a,{x:0,z:4.9,y:0,cycle:2});
  f.prepare(a);
  f.lock(a);
  assert.equal(a.mode,'flat');
  for(let n=0;n<2/STEP&&a.phase!=='recover';n++){
    assert.equal(catchIn(f),Infinity);
    f.step({x:0,z:0});
  }
  assert.equal(a.phase,'recover');
  assert.equal(f.hero.hp,f.hero.max);
});

test('a caught hook recoils with the Duet while an active locked glove stays planted',()=>{
  const f=duel(),a=f.foes[0],events=[];
  f.emit=e=>{if(e.type==='duetHit')events.push(e);};
  for(let n=0;n<7/STEP&&!events.length;n++)f.step(demoInput(f));
  assert.equal(events.length,1);
  assert.equal(events[0].power,11);
  assert.equal(events[0].yaw,a.duetYaw);
  assert.equal(a.duetAt,f.time);
  assert.ok(a.deflected&&a.locked&&a.phase==='hook');
  assert.ok(f.freeze>=.08);
  assert.ok(a.vx*Math.sin(a.duetYaw)+a.vz*Math.cos(a.duetYaw)>7);
  const distance=()=>Math.hypot(a.x-f.hero.x,a.z-f.hero.z);
  const start=distance();
  for(let n=0;n<.29/STEP;n++)f.step({x:0,z:0});
  assert.ok(distance()>start+.45);
  const live=duel(),foe=live.foes[0];
  Object.assign(foe,{phase:'hook',locked:true,deflected:false,vx:0,vz:0});
  live.damage(foe,11,live.hero,'',true,.5);
  assert.deepEqual([foe.vx,foe.vz],[0,0]);
});

test('only a successful Echo catch plays the collected gold voices',()=>{
  for(const [golden,parry] of [[0,true],[5,true],[7,true],[7,false]]){
    const {f}=landing();
    f.short.golden=golden;
    const heard=[];
    f.emit=e=>{if(e.type==='harmony')heard.push(e.power);};
    for(let n=0;n<4/STEP&&f.crownEcho;n++)f.step({x:0,z:0,parry:parry&&catchIn(f)<.08});
    assert.deepEqual(heard,golden&&parry?[golden]:[]);
  }
});

test('the opening Fury leap lands opposite Pip before the spin begins tracking',()=>{
  for(const side of [-1,1]){
    const f=duel(),a=f.foes[0],events=[];
    f.emit=e=>events.push(e);
    Object.assign(f.hero,{x:side*3,z:1.5});
    Object.assign(a,{enraged:true,phase:'roar',p:.995,duration:1.25,cycle:0,from:{x:0,z:0,yaw:0}});
    const idle={x:0,z:0};
    f.step(idle);
    assert.equal(a.phase,'bound');
    const goal={...a.landing};
    assert.equal(Math.sign(goal.x),-side);
    let peak=0;
    for(let n=0;n<80&&a.phase==='bound';n++){
      assert.ok(f.crownGuard);
      assert.equal(catchIn(f),Infinity);
      assert.deepEqual(a.landing,goal);
      peak=Math.max(peak,a.y);
      f.step(idle);
    }
    assert.ok(peak>1.5);
    assert.deepEqual([a.x,a.z,a.y],[goal.x,goal.z,0]);
    assert.equal(a.phase,'wind');
    assert.equal(a.mode,'spin');
    assert.ok(!a.locked&&f.crownEcho.phase==='spin');
    assert.equal(events.filter(e=>e.type==='land').length,1);
    for(let n=0;n<90&&!a.locked;n++)f.step(idle);
    const mark=[a.yaw,f.crownEcho.x,f.crownEcho.z];
    assert.ok(a.locked);
    assert.ok(Math.hypot(f.crownEcho.x-a.x,f.crownEcho.z-a.z)>9);
    for(let n=0;n<50;n++){
      f.step({x:0,z:1});
      assert.deepEqual([a.yaw,f.crownEcho.x,f.crownEcho.z],mark);
    }
    assert.equal(f.hero.hp,f.hero.max);
  }
});
