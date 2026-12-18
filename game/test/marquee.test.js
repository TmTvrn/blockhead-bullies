import test from 'node:test';
import assert from 'node:assert/strict';
import {islesHint,heldShot,duelCue,islandCue} from '../src/ui/marquee.js';
import {salvoLesson} from '../src/world/yard.js';

test('a release instruction expires on physical key up, even with a buffered shot',()=>{
  const f={status:'live',hero:{},crownDuel:{hp:3,cycle:1,mode:'jab',phase:'wind',contacts:new Set()}};
  for(const [touch,key,press,button] of [
    [true,false,true,'Shoot'],[false,true,false,'V'],[false,false,true,'Mouse']
  ]){
    const held=heldShot(touch,key,press);
    assert.equal(held,button);
    assert.match(duelCue(f,held),new RegExp('Release '+button));
    assert.match(islandCue(salvoLesson,held),new RegExp('Release '+button));
    const off=heldShot(touch,false,false);
    assert.equal(off,'');
    assert.match(duelCue(f,off),/^Catch jab/);
    assert.equal(islandCue(salvoLesson,off),salvoLesson);
  }
  f.crownDuel.contacts.add(f.hero);
  assert.equal(duelCue(f,'V'),'');
});

test('spin prompts teach the immediate response before the count, a passed row promises no success',()=>{
  const f={status:'live',hero:{},crownDuel:{contacts:new Set()},crownEcho:{phase:'spin'}};
  assert.match(duelCue(f),/^Spin/);
  f.crownDuel.contacts.add(f.hero);
  assert.match(duelCue(f),/Three bells/);
  for(let beat=1;beat<=3;beat++){
    f.crownEcho={phase:'cue',beat};
    assert.match(duelCue(f),/Ring on 4/);
    assert.doesNotMatch(duelCue(f),/Jump/);
  }
  f.crownEcho.phase='ring';
  assert.match(duelCue(f),/Jump or catch/);
  f.crownEcho=null;
  f.backbeat={row:2,passed:true};
  assert.equal(duelCue(f),'');
  f.backbeat.returned=true;
  assert.match(duelCue(f),/^Reversed/);
});

test('pause follows either route and switches to the correct bell or triangle input',()=>{
  const layout={last:{index:24}};
  const f={city:true,layout,mask:0,tuned:0,surface:{index:0},hero:{},ringing:i=>!!(f.tuned&1<<i)};
  assert.match(islesHint(f,false),/Tap X.*\n.*Kit/);
  assert.match(islesHint(f,true),/Tap Prism.*\n.*Ring/);
  f.tuned=1;
  assert.match(islesHint(f,true),/Tap Ring beside Kit/);
  f.mask=1;
  assert.match(islesHint(f,false),/spring.*ramp/);
  for(const [i,name] of [[1,'Otto'],[2,'Nell']]){
    f.mask=f.tuned=7^(1<<i);
    f.surface={};
    assert.ok(islesHint(f,false).includes(name));
    f.surface.index=i;
    assert.match(islesHint(f,false),/Encore/);
    f.tuned=7;
    assert.ok(islesHint(f,false).includes('Tap V beside '+name));
  }
  f.mask=7;
  assert.match(islesHint(f,false),/north bridge/);
  f.surface=layout.last;
  assert.match(islesHint(f,true),/unlock the triangle/);
  f.tuned|=1<<24;
  assert.match(islesHint(f,true),/Tap Duel beside/);
  assert.doesNotMatch(islesHint(f,false),/unlock/);
});

test('pause gives the current boss answer without a future attack spoiling the opening',()=>{
  const f={city:false,crownDuel:{phase:'wind',mode:'jab'}};
  assert.match(islesHint(f,true),/Duet.*\nRelease Shoot/);
  f.crownDuel.phase='roar';
  assert.match(islesHint(f,false),/shockwave/);
  f.crownDuel.phase='recover';
  f.crownEcho={phase:'cue'};
  assert.match(islesHint(f,false),/three bells/);
  f.crownEcho.phase='ring';
  assert.match(islesHint(f,false),/edge/);
  f.crownEcho=null;f.backbeat={};
  assert.match(islesHint(f,true),/each row/);
  f.backbeat.returned=true;
  assert.match(islesHint(f,false),/reversed keys/);
});
