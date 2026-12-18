import test from 'node:test';
import assert from 'node:assert/strict';
import {City} from '../src/world/city.js';
import {STEP} from '../src/combat/fight.js';
import {equip,recallHands} from '../src/combat/hands.js';
import {catchIn} from '../src/core/timing.js';

for(const hold of [true,false]){
  test('Lava Launch keeps the first Encore in flight while '+(hold?'holding V':'banking the next catches'),()=>{
    const f=new City(undefined,0,0,0,false,true),h=f.hero;
    const vault=f.patrols.find(a=>a.kind==='vault'),deck=vault.zone;
    // Isolate the real four-blast pattern. At this range the second blast
    // arrives after release but before the first pair can hit the launcher.
    f.patrols=[vault];f.machines=[];f.started=true;
    Object.assign(h,{x:deck.x,z:deck.z});
    Object.assign(vault,{x:h.x,z:h.z-7,speed:0});
    f.settle({p:deck,y:deck.y});
    const hands=h.hands.slice(),events=[];
    f.emit=e=>{
      if(e.type==='parry'&&f.parries===2){
        assert.equal(vault.hp,vault.max);
        assert.ok(hands.every(b=>b.phase==='out'&&b.power&&b.recall));
      }
      if(e.type==='encore'){
        assert.ok(hands.every(b=>b.phase==='out'&&b.chord===e.power&&!b.recall));
      }
      if(['parry','encore','smash'].includes(e.type))events.push([e.type,e.power]);
    };
    for(let i=0;i<7/STEP&&vault.phase!=='recover';i++){
      const parry=catchIn(f)<.077&&!h.guardHeld&&!h.parry;
      const hit=hold?f.parries>0:f.parries===1;
      f.step({x:0,z:0,parry,hit});
    }
    assert.equal(vault.phase,'recover');
    assert.deepEqual(events,[
      ['parry',1],['encore',1],['parry',1],['smash',5],['parry',2],
      ...(hold?[['encore',2],['parry',1],['smash',11]]:[['parry',3]])
    ]);
    assert.equal(f.hands.length,2);
    assert.ok(hands.every((hand,i)=>f.hands[i]===hand));
    assert.equal(h.chord,hold?1:3);
    assert.equal(f.score,hold?2700:500);
    assert.ok(f.ringing(deck.index));
  });
}

test('normal shots and a forced recall at the duel entrance turn immediately',()=>{
  const h={x:0,y:0,z:0,yaw:0};
  h.hands=equip(h);
  for(const hand of h.hands)hand.phase='out';
  const [normal,charged]=h.hands;
  charged.power=true;
  recallHands(h,true);
  assert.equal(normal.phase,'back');
  assert.equal(charged.phase,'out');
  recallHands(h);
  assert.equal(charged.phase,'back');
});
