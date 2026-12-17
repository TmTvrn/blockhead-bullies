import {test} from 'node:test';
import assert from 'node:assert/strict';
import {heldShot,duelCue,islandCue} from './marquee.js';
import {salvoLesson} from './yard.js';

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
