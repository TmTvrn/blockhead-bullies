import test from 'node:test';
import assert from 'node:assert/strict';
import {STEP,GUARD} from './fight.js';
import {City} from './city.js';
import {catchIn} from './timing.js';
import {FirstCatch} from './firstCatch.js';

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
      assert.deepEqual(trace,[forward?'STOP MOVING':'GET READY',touch?'TAP PRISM':'TAP X']);
      assert.ok(warning>.28);
      assert.ok(lesson.done);
      assert.equal(f.parries,1);
      assert.equal(f.tuned,1);
      assert.equal(f.hero.hp,f.hero.max);
    }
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
