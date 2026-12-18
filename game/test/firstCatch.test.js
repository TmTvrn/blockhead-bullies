import test from 'node:test';
import assert from 'node:assert/strict';
import {STEP,GUARD} from '../src/combat/fight.js';
import {City} from '../src/world/city.js';
import {catchIn} from '../src/core/timing.js';
import {FirstCatch} from '../src/ui/firstCatch.js';

function attempt({touch=false,delay=0,forward=false,overview=false}={}){
  const lesson=new FirstCatch(touch);
  const f=new City(undefined,0,0,0,false,true);
  const trace=[];
  let warning=0,mint=0,pressed=false;
  for(let i=0;i<7/STEP;i++){
    const press=lesson.ready&&mint>=delay&&!pressed;
    const move=forward&&!press&&!pressed;
    const input={x:0,z:move?-1:0,hit:!forward&&i===0,parry:press};
    if(press)pressed=true;
    f.step(input);
    lesson.step(f,overview);
    if(press){
      assert.equal(f.hero.phase,'parry');
      assert.equal(lesson.rate,1);
    }
    if(lesson.label){
      const due=catchIn(f);
      assert.ok(due>0&&due<.42);
      assert.equal(lesson.ready,due<=GUARD);
      if(lesson.ready)mint+=STEP/lesson.rate;
      else warning+=STEP/lesson.rate;
      if(trace.at(-1)!==lesson.label)trace.push(lesson.label);
    }
    if(f.parries||f.hero.hp<f.hero.max)break;
  }
  return {f,lesson,trace,warning,mint};
}
test('the first standing catch follows the real contact on two approaches and both input types',()=>{
  for(const forward of [true,false])for(const touch of [true,false]){
    for(const delay of [0,.22,.49]){
      const {f,lesson,trace,warning}=attempt({touch,delay,forward});
      const tap=touch?'TAP PRISM':'TAP X';
      assert.deepEqual(trace,forward?['STOP MOVING','STOP THEN '+tap]:['GET READY',tap]);
      assert.ok(warning>.28);
      assert.ok(lesson.done);
      assert.equal(f.parries,1);
      assert.equal(f.tuned,1);
      assert.equal(f.hero.hp,f.hero.max);
    }
  }
});
test('the moving lesson shows the standstill tap as soon as the player releases the stick',()=>{
  for(const touch of [true,false]){
    const lesson=new FirstCatch(touch);
    const f=new City(undefined,0,0,0,false,true);
    for(let i=0;i<7/STEP&&!lesson.ready;i++){
      f.step({x:0,z:-1});
      lesson.step(f);
    }
    assert.equal(lesson.label,touch?'STOP THEN TAP PRISM':'STOP THEN TAP X');
    f.step({x:0,z:0});
    lesson.step(f);
    assert.equal(lesson.label,touch?'TAP PRISM':'TAP X');
    f.step({x:0,z:0,parry:true});
    assert.equal(f.hero.glide,false);
    for(let i=0;i<.22/STEP;i++)f.step({x:0,z:0});
    assert.equal(f.parries,1);
    assert.ok(!f.fall);
  }
});
test('the mint window is readable once and never auto-catches a blow',()=>{
  const {f,mint,lesson}=attempt({delay:Infinity});
  assert.ok(mint>.54&&mint<.62);
  assert.ok(lesson.done);
  assert.equal(f.hero.hp,f.hero.max-1);
  for(let i=0;i<3/STEP;i++){
    f.step({x:0,z:0});lesson.step(f);
    assert.equal(lesson.rate,1);
    assert.equal(lesson.label,'');
  }
});
test('the map cannot slow or spend the lesson',()=>{
  const {trace,lesson}=attempt({overview:true});
  assert.deepEqual(trace,[]);
  assert.equal(lesson.rate,1);
  assert.ok(!lesson.done);
});

test('a quick look at the map during mint returns to the same live lesson',()=>{
  const f=new City(undefined,0,0,0,false,true),lesson=new FirstCatch();
  for(let i=0;i<5/STEP&&!lesson.ready;i++){
    f.step({x:0,z:0,hit:i===0});
    lesson.step(f);
  }
  assert.equal(lesson.label,'TAP X');
  f.step({x:0,z:0});lesson.step(f,true);
  assert.equal(lesson.rate,1);
  assert.equal(lesson.label,'');
  f.step({x:0,z:0});lesson.step(f);
  assert.equal(lesson.label,'TAP X');
  for(let i=0;i<.2/STEP;i++)f.step({x:0,z:0,parry:i===0});
  assert.equal(f.parries,1);
});
