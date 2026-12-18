import test from 'node:test';
import assert from 'node:assert/strict';
import {City} from '../src/world/city.js';
import {alleyPilot} from '../src/qa/coursePilot.js';
import {goldRecap} from '../src/ui/marquee.js';

test('either island route can earn all three notes by saving a catch for each open bell',()=>{
  for(const first of [-1,1]){
    const events=[],f=new City(undefined,0,0,0,false,true);
    f.short={golden:0};
    f.emit=e=>{
      if(e.type==='rescue'||e.type==='goldNote')events.push([e.type,e.power,f.short.golden]);
    };
    for(const input of alleyPilot(f,first)){
      if(f.surface.type==='court'&&f.ringing(f.surface.index))input.hit=!!f.bell&&f.hero.riposte>0;
      f.step(input);
    }
    assert.equal(f.status,'arrived');
    const [second,third,mask]=first<0?[2,3,3]:[3,2,5];
    assert.deepEqual(events,[
      ['rescue',1,1],['goldNote',1,1],
      ['rescue',1,mask],['goldNote',second,mask],
      ['rescue',1,7],['goldNote',third,7]
    ]);
  }
});

test('a retry keeps earlier notes and only charged hands add a new one',()=>{
  for(const chord of [0,1,2,3]){
    const f=new City(undefined,1,0,0,true,true);
    f.short={golden:1};
    const deck=f.layout.decks[2];
    Object.assign(f.hero,{x:deck.bx,z:deck.bz+2,chord,riposte:chord?1:0});
    f.settle({p:deck,y:deck.y});
    f.tune(2);
    for(let i=0;i<24;i++)f.step({x:0,z:0,hit:i===0});
    assert.equal(f.mask,5);
    assert.equal(f.short.golden,chord?5:1);
  }
});

test('an Encore in City still rescues the singer without earning an island note',()=>{
  const events=[],f=new City(e=>events.push(e.type),0,0,0,true);
  f.ring(true);
  assert.equal(f.mask,1);
  assert.ok(events.includes('rescue'));
  assert.ok(!events.includes('goldNote'));
});

test('the curtain call explains the catch, names a missing singer or celebrates the trio',()=>{
  assert.match(goldRecap(0),/Catch a hit/);
  assert.match(goldRecap(1),/1 gold note!.*Otto/);
  assert.match(goldRecap(5),/2 gold notes!.*Otto/);
  assert.match(goldRecap(3),/Nell/);
  assert.match(goldRecap(6),/Kit/);
  assert.match(goldRecap(7),/All three/);
});

test('an Encore already flying at a defender is no longer banked for the bell',()=>{
  const f=new City(undefined,1,0,0,true,true);
  const deck=f.layout.decks[1];
  Object.assign(f.hero,{x:deck.bx,z:deck.bz+1,chord:1,riposte:1});
  f.settle({p:deck,y:deck.y});
  f.tune(1);
  f.guide();
  assert.match(f.tip,/Gold note ready/);
  f.hero.riposte=f.hero.chord=0;
  for(const hand of f.hands)Object.assign(hand,{phase:'out',power:true});
  f.guide();
  assert.match(f.tip,/Catch a hit for gold/);
});

test('a charged hit that opened a bell explains the spent shot until a fresh catch',()=>{
  const f=new City(undefined,1,0,0,true,true);
  const deck=f.layout.decks[1];
  Object.assign(f.hero,{x:deck.bx,z:deck.bz+1});
  f.settle({p:deck,y:deck.y});
  f.tune(1,true);
  f.guide();
  assert.match(f.tip,/Encore spent/);
  f.hero.riposte=.76;
  f.guide();
  assert.match(f.tip,/Gold note ready/);
  f.hero.riposte=0;
  f.time+=2.1;
  f.guide();
  assert.doesNotMatch(f.tip,/Encore spent/);
});
