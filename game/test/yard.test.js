import test from 'node:test';
import assert from 'node:assert/strict';
import {City,ground,openRoad} from '../src/world/city.js';
import {yard} from '../src/world/yard.js';
import {alleyPilot} from '../src/qa/coursePilot.js';
import {catchIn} from '../src/core/timing.js';
import {STEP} from '../src/combat/fight.js';
import {Scene} from 'three';
import {CityView} from '../src/render/cityView.js';

const idle={x:0,z:0};
const build=emit=>new City(emit,0,0,0,false,true);
const advance=(f,seconds,input=idle)=>{
  for(let j=0;j<Math.round(seconds/STEP);j++)f.step(input);
};
function position(f,x,z){
  Object.assign(f.hero,{x,z});
  f.settle(ground(x,z,f.mask,0,0,yard));
}
test('the Wheel stays on the bridge as the camera climbs from the beach to the heart',()=>{
  const f=build(),crossing=yard.roads[2];
  const wheel=f.foes.find(a=>a.kind==='wheel');
  for(const deck of [yard.first,yard.decks[1],crossing,yard.heart,yard.decks[2]]){
    position(f,deck.x,deck.z);
    f.step(idle);
    assert.ok(f.foes.every(a=>Number.isFinite(a.level)));
    assert.ok(Math.abs(f.height+wheel.level-crossing.a.y)<.0001);
  }
});
test('a forward dash leaves the horizon steady and the opening view eases toward combat',()=>{
  const f=build(),view=new CityView(new Scene());
  const dt=2*STEP,cam=view.follow(f,dt,false,false),start=cam.rotation.x;
  for(let i=0;i<36;i++){
    const prev=cam.rotation.x;
    advance(f,dt,{x:0,z:-1,parry:i===0});
    view.follow(f,dt,false,false);
    const pitch=cam.rotation.x;
    assert.ok(Math.abs(pitch-prev)*180/Math.PI<=24*dt);
    if(i===8)assert.ok(Math.abs(pitch-start)*180/Math.PI<1.5);
  }
  assert.ok(cam.rotation.x<start-.08);
});
for(const s of [-1,1]){
  test('the optional heart detour rejoins the route from '+(s===-1?'Lava Launch':'Sawtooth Glacier'),()=>{
    const events=[],f=build(e=>events.push(e));
    for(const input of alleyPilot(f,s,true))f.step(input);
    assert.equal(f.status,'arrived');
    assert.equal(f.heart,1);
    assert.equal(events.filter(e=>e.label==='SPARE HEART!').length,1);
    assert.ok(!events.some(e=>e.type==='relayDrop'));
  });
  test('Crash Isles reaches the finale via '+(s===-1?'the spring':'the east ramp'),()=>{
    const events=[];
    const f=build(e=>events.push(e));
    for(const input of alleyPilot(f,s))f.step(input);
    assert.equal(f.status,'arrived');
    assert.equal(f.entering,yard.last);
    assert.equal(f.mask,7);
    assert.ok(f.parries&&f.kos);
    assert.equal(events.filter(e=>e.type==='rescue').length,3);
    assert.equal(events.some(e=>e.label==='BOING!'),s<0);
    assert.ok(!events.some(e=>e.type==='relayDrop'));
  });
}

test('a fresh player can look around safely, then catch Pogo, open Kit and keep fighting',()=>{
  const f=build();
  advance(f,14);
  assert.equal(f.hero.hp,6);assert.ok(!f.targetFoe);
  f.step({...idle,hit:true});
  for(let j=0;j<600&&!f.tuned;j++)f.step({...idle,parry:catchIn(f)<.09});
  assert.equal(f.tuned,1);
  assert.equal(f.mask,0);
  assert.ok(f.foes.find(a=>a.kind==='bonk').hp);
  assert.equal(f.parries,1);
});

test('a KO can unlock a bell without a parry and both north bridges require all three rescues',()=>{
  const f=build();
  const b=f.foes.find(a=>a.kind==='bunker');
  f.damage(b,b.hp,f.hero);
  assert.equal(f.tuned,2);
  for(const r of yard.roads.filter(r=>r.requires)){
    for(let n=0;n<7;n++)assert.ok(!openRoad(n,r));
    assert.ok(openRoad(7,r));
  }
  const spring=yard.roads.find(r=>r.gap);
  assert.ok(!ground(spring.x,(spring.gap.start+spring.gap.end)/2,7,0,0,yard));
});

for(const r of yard.roads.filter(r=>r.requires)){
  test(r.a.name+' cannot skip the Crown lock with a jump, dash or midair dash',()=>{
    for(const mask of [0,1,2,3,4,5,6,7]){
      for(const move of ['jump','dash','glide','jump+glide']){
        const f=new City(undefined,mask,0,0,false,true);
        f.patrols=[];f.machines=[];
        const start=r.from+.01, label=move+' with mask '+mask;
        position(f,r.x,start);
        for(let i=0;i<1/STEP&&!f.fall&&f.surface!==yard.last;i++){
          f.step({x:0,z:-1,jump:!i&&move.startsWith('jump'),dash:!i&&move==='dash',
            parry:move==='glide'&&!i||move==='jump+glide'&&i===30});
          if(mask!==7)assert.ok(f.hero.z>r.to,label);
        }
        if(mask===7){
          assert.equal(f.surface,yard.last,label);
          assert.ok(!f.fall,label);
        }else{
          assert.ok(f.fall,label);
          advance(f,.4);
          assert.equal(f.surface,r.a,label);
          assert.equal(f.hero.z,start,label);
        }
      }
    }
  });
}

test('a bell carries an Encore through to its guards while a normal rescue stays quiet',()=>{
  for(const power of [0,1]){
    const f=build(),h=f.hero;
    position(f,yard.first.bx,yard.first.bz+2);
    f.tune(0);f.started=true;f.guide();
    const guard=f.patrols.find(a=>a.kind==='bonk');
    // Isolate the guard so patrol separation never moves the control.
    f.patrols=[guard];
    Object.assign(guard,{x:-1,z:yard.first.bz,phase:'idle',speed:0,dormant:false});
    f.nextAttack=30;
    h.riposte=h.chord=power;
    f.step({...idle,hit:true});
    advance(f,.2);
    assert.equal(f.mask,1);
    assert.equal(!!f.pulse?.bell,!!power);
    assert.equal(guard.kickback?.strength>0,!!power);
    assert.ok(power?guard.x<-1.5:guard.x===-1);
  }
});

test('a saw sweep has a readable catch and can hit a bully on the same stroke',()=>{
  const f=build(),m=f.machines.find(a=>a.kind==='rail');
  position(f,m.home,m.z);
  f.machines=[m];
  const a=f.patrols.find(a=>a.kind==='bunker');
  a.dormant=false;a.x=m.home+2.5;a.z=m.z;a.phase='stun';a.duration=5;a.p=0;
  for(let j=0;j<310;j++)f.step({...idle,parry:catchIn(f)<.082&&!f.hero.parry});
  assert.equal(f.parries,1);assert.equal(f.hero.hp,6);
  assert.equal(f.bank,1);assert.equal(a.hp,a.max-5);
});

test('two regular jumps reach the spare heart, which reboots Pip once and only once',()=>{
  const events=[],f=build(e=>events.push(e));
  f.patrols=[];f.hero.hp=1;
  position(f,-7.25,yard.heart.z);
  for(const p of yard.steps.slice(1)){
    f.step({x:1,z:0,jump:true});
    while(f.hero.jump)f.step({x:1,z:0});
    assert.equal(f.surface,p);
  }
  assert.equal(f.heart,1);assert.equal(f.hero.hp,1);assert.equal(f.records,0);
  assert.match(f.tip,/Revive once/);
  f.hurt({x:0,z:f.hero.z});
  assert.equal(f.hero.hp,3);assert.equal(f.heart,2);
  f.hero.vx=0;
  advance(f,2);
  assert.equal(f.heart,2);
  assert.equal(events.filter(e=>e.label==='SPARE HEART!').length,1);
  assert.equal(events.filter(e=>e.label==='REBOOT! +3').length,1);
  f.hero.hp=1;f.hurt({x:0,z:f.hero.z});advance(f,.25);
  assert.equal(f.status,'lose');
});
test('from Lava Launch the spare is one jump away and the pad leads back',()=>{
  const f=build();
  f.patrols=[];
  position(f,7.25,yard.heart.z);
  for(const x of [-1,1]){
    f.step({x,z:0,jump:true});
    while(f.hero.jump)f.step({x,z:0});
    assert.equal(f.surface,x<0?yard.heart:yard.decks[2]);
    assert.equal(f.heart,1);
    assert.ok(!f.fall);
  }
});

test('the dash lesson gives way to the same parry cue as the first Pogo landing',()=>{
  const f=build();
  assert.match(f.tip,/Move \+ X/);
  f.step({...idle,hit:true});
  for(let i=0;i<5/STEP&&catchIn(f)>=.42;i++)f.step(idle);
  assert.equal(f.dangerIn,Infinity);
  assert.ok(catchIn(f)<.42);
  assert.match(f.tip,/diamonds/);
  f.step({...idle,parry:true});
  assert.doesNotMatch(f.tip,/diamonds/);
});

test('the gap and spare heart prompts take priority over the departing singer',()=>{
  const f=build();
  f.started=true;f.tune(0);
  position(f,yard.first.bx,yard.first.bz);f.guide();
  assert.match(f.tip,/free Kit/);
  f.ring();
  position(f,-10,-7);f.guide();
  assert.match(f.tip,/spring/);
  position(f,-10,-14);f.guide();
  assert.match(f.tip,/back to the beach/);
  position(f,-7.2,yard.heart.z);f.guide();
  assert.match(f.tip,/Spare heart/);
  position(f,yard.heart.x,yard.heart.z);f.heart=1;f.pickedAt=f.time;f.guide();
  assert.match(f.tip,/Revive once/);
  f.time+=3;f.guide();
  assert.match(f.tip,/return to an island/);
});

test('bridge titles follow travel direction and reserve Spike Crossing for the Wheel',()=>{
  const f=build();
  f.mask=7;
  for(const r of yard.roads.filter(r=>r.axis==='z')){
    position(f,r.x,r.from+1);
    position(f,r.x,r.from-.45);
    assert.equal(f.title,'To '+r.b.name);
    position(f,r.x,r.from-.45);
    assert.equal(f.title,'To '+r.b.name);
    position(f,r.x,r.to-1);
    position(f,r.x,r.to+.45);
    assert.equal(f.title,'To '+r.a.name);
  }
  position(f,0,yard.roads[2].z);assert.equal(f.title,'Spike Crossing');
  for(const pad of yard.steps.slice(1)){
    position(f,pad.x,pad.z);
    assert.equal(f.title,'Heart Hop');
  }
});

for(const i of [1,2]){
  test(yard.decks[i].name+' rewards an Encore hit or a Duet, even before a KO',()=>{
    for(const duet of [false,true]){
      const f=build();
      const deck=yard.decks[i],guard=f.patrols.find(a=>a.voice===i);
      const catchOne=()=>{
        for(let n=0;n<.4/STEP&&f.hero.parry;n++)f.step(idle);
        f.step({...idle,parry:true});
        assert.ok(f.threat(guard,false));
      };
      position(f,deck.x,deck.z);
      catchOne();
      assert.equal(f.hero.chord,1);
      assert.ok(!f.ringing(i));
      f.damage(guard,1,f.hero);
      assert.ok(!f.ringing(i));
      if(duet)catchOne();
      else f.damage(guard,2,f.hero,'',true);
      assert.ok(guard.hp);
      assert.ok(f.ringing(i));
      assert.equal(f.mask,0);
      assert.ok(!f.ringing(3-i));
    }
  });
}

test('a partial stick clears the spring from Kit in one bounce, even under firing recoil',()=>{
  for(const speed of [.45,.65,.8,.9,1])for(const hit of [false,true]){
    const events=[];
    const f=new City(e=>events.push(e),1,0,0,true,true);
    advance(f,189*STEP,{x:-1,z:0});
    for(let n=0;n<4/STEP&&f.surface.index!==1;n++)f.step({x:0,z:-speed,hit});
    assert.equal(f.surface,yard.decks[1]);
    assert.equal(events.filter(e=>e.label==='BOING!').length,1);
    assert.ok(!events.some(e=>e.type==='relayDrop'));
  }
});

test('centering or reversing the stick cancels spring carry without a jump in position',()=>{
  const f=new City(undefined,1,0,0,true,true);
  advance(f,189*STEP,{x:-1,z:0});
  for(let i=0;i<2/STEP&&!f.spring;i++)f.step({x:0,z:-.8});
  assert.ok(f.spring);
  const start=f.hero.z;
  advance(f,.08,idle);
  assert.equal(f.hero.z,start);
  advance(f,.08,{x:0,z:1});
  const before=f.hero.z;
  assert.ok(before>start);
  f.step({x:0,z:-.8});
  assert.ok(f.hero.z<before&&f.hero.z>=before-.13);
});

test('a rocket salvo leaves the catch lesson in place through repeated parries',()=>{
  const f=build();
  let longest=0,hold=0,changes=0,prior='';
  for(const input of alleyPilot(f,-1,true)){
    f.step(input);
    if(f.tip!==prior){prior=f.tip;changes++;}
    hold=f.tip.includes('Catch two blasts')?hold+STEP:0;
    longest=Math.max(longest,hold);
  }
  assert.ok(longest>=1.25);
  assert.ok(changes<=33,'brief hand states should not replace the route prompt');
});

test('rear knockouts stay in shot without pitching the horizon or changing reduced motion',()=>{
  const f=build(),view=new CityView(new Scene());
  position(f,10,-35);
  const a=f.foes[0];
  Object.assign(a,{phase:'die',p:.33,x:14,z:-23});
  const tick=()=>view.follow(f,1/30,false,false);
  const c=view.follow(f,0,false,true);
  const pitch=c.rotation.x,z=c.position.z;
  for(let i=0;i<10;i++)tick();
  assert.equal(c.rotation.x,pitch);
  assert.ok(c.position.z>z+1.7);
  view.follow(f,1/30,false,true);
  assert.equal(c.position.z,z);
  a.z=-10;
  for(let i=0;i<10;i++)tick();
  assert.equal(c.position.z,z);
});

test('the first beach catch teaches one hammer before a second attack starts',()=>{
  const f=build(),beach=f.foes.filter(a=>a.kind==='bonk'||a.kind==='pincer');
  let first;
  for(const input of alleyPilot(f,-1,true)){
    f.step(input);
    const threats=beach.filter(a=>a.phase==='wind'||a.phase==='strike');
    if(!first&&threats.length)first=threats[0];
    assert.ok(threats.every(a=>a===first));
    if(first?.phase==='stun')break;
  }
  assert.equal(first?.kind,'bonk');
  assert.equal(first.phase,'stun');
});
