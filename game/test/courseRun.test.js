import test from 'node:test';
import assert from 'node:assert/strict';
import {City,allVoices,blocks,courts} from '../src/world/city.js';
import {finale} from '../src/world/song.js';
import {coursePilot} from '../src/qa/coursePilot.js';

// Play from a fresh save without warps, repairs or disabled patrols. Take
// both spring bridges, jump the first gap in reverse and follow the other
// wing's upper street to the next district. Use the same cue as the HUD.
for(const side of ['west','east']){
  test(`a new ${side}-first run rescues every voice on foot and enters Midnight`,()=>{
    let falls=0,rescues=0;
    const f=new City(e=>{
      if(e.type==='relayDrop')falls++;
      if(e.type==='rescue')rescues++;
    });
    const springs=new Set();
    for(const input of coursePilot(f,side)){
      f.step(input);
      if(f.spring)springs.add(f.surface);
    }
    assert.equal(f.entering,courts[finale]);
    assert.equal(f.mask,allVoices);
    assert.equal(rescues,finale);
    assert.equal(springs.size,2*blocks.length);
    assert.equal(falls,0);
    assert.ok(f.parries>0&&f.kos>0);
  });
}
