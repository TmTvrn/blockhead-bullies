import test from 'node:test';
import assert from 'node:assert/strict';
import {City} from '../src/world/city.js';
import {alleyPilot} from '../src/qa/coursePilot.js';
import {yard} from '../src/world/yard.js';

for(const first of [-1,1]){
  const [beach,west,east]=yard.decks;
  const from=first<0?west:east,to=first<0?east:west;
  for(const viaPads of [false,true]){
    const crossing=yard.roads[2];
    test(from.name+' to '+to.name+' via '+(viaPads?'Heart Hop':crossing.name),()=>{
      const events=[],landings=[];
      const f=new City(e=>events.push(e),0,0,beach.index,false,true);
      const wheel=f.patrols.find(a=>a.kind==='wheel');
      let engaged=false,jumps=0;
      for(const input of alleyPilot(f,first,false,{viaPads})){
        const jumping=f.hero.jump;
        f.step(input);
        if(!wheel.dormant)engaged=true;
        if(f.voices!==2)continue;
        if(!jumping&&f.hero.jump)jumps++;
        if(!f.air&&f.surface!==landings.at(-1))landings.push(f.surface);
      }
      assert.equal(f.status,'arrived');
      assert.equal(f.entering,yard.last);
      assert.equal(f.mask,7);
      assert.ok(f.hero.hp>0);
      assert.ok(!events.some(e=>e.type==='relayDrop'));
      assert.equal(engaged,!viaPads);
      assert.equal(jumps,viaPads?3:0);
      const pads=first<0?[yard.steps[1],yard.heart]:[yard.heart,yard.steps[1]];
      assert.deepEqual(landings,[from,...(viaPads?pads:[crossing]),to]);
      assert.equal(f.heart,viaPads?1:0);
      assert.equal(events.filter(e=>e.label==='SPARE HEART!').length,viaPads?1:0);
    });
  }
}
