// Test driver only. Route based on actual surfaces, with no teleports,
// invulnerability or repairs. React to the same catch cue as a player.
import {blocks,courts,found} from './city.js';
import {yard} from './yard.js';
import {finale} from './song.js';
import {STEP} from './fight.js';
import {catchIn} from './timing.js';

export function* coursePilot(f,side='west'){
  const h=f.hero,steer=d=>Math.abs(d)>.13?Math.sign(d):0;
  function* walk(to,ring=false){
    for(let ticks=0;ticks<20/STEP&&f.status==='live';ticks++){
      const dx=to.x-h.x,dz=to.z-h.z;
      if(Math.hypot(dx,dz)<.27&&!f.air&&(!ring||found(f.mask,to.index)))return;
      const x=steer(dx),z=steer(dz),road=f.surface;
      const jump=!!road.gap&&!f.air&&x===-road.dir&&Math.abs(h.x-road.gap.end)<.86;
      const parry=catchIn(f)<.078&&!h.guardHeld&&!h.parry;
      yield {x:parry?0:x,z:parry?0:z,hit:!!f.targetFoe,jump,parry};
    }
    if(to.index===finale&&f.status==='arrived')return;
    throw Error(f.status+' after '+f.voices+' voices at '+[h.x,h.z]+' heading to '+[to.x,to.z]);
  }
  for(const b of blocks){
    const first=courts[b.first.index+(side==='west'?1:2)];
    const other=courts[b.first.index+(side==='west'?2:1)];
    if(!found(f.mask,b.first.index)){
      yield* walk(b.entry);
      yield* walk(b.first,true);
    }
    yield* walk(first,true);
    yield* walk(b.first);
    yield* walk(other,true);
    yield* walk({x:other.x,z:b.back});
    yield* walk(b.last,true);
    if(f.voices!==b.last.index+1)throw Error('Incomplete district '+b.district);
  }
  yield* walk(courts[finale],true);
}

// Same buttons, shorter route. Traverse the moving rail and cross the
// Wheel's lane in both directions, with a live defender on either side.
export function* alleyPilot(f,first=-1,detour=false){
  const h=f.hero;
  const steer=d=>Math.abs(d)>.14?Math.sign(d):0;
  function* go(x,z,bell=-1){
    for(let n=0;n<18/STEP&&f.status==='live';n++){
      const dx=x-h.x,dz=z-h.z;
      if(Math.hypot(dx,dz)<.31&&!f.air&&(bell<0||found(f.mask,bell)))return;
      const parry=catchIn(f)<.077&&!h.guardHeld&&!h.parry;
      yield {x:parry?0:steer(dx),z:parry?0:steer(dz),hit:!!f.targetFoe,parry};
    }
    if(f.status!=='arrived')throw Error(f.status+' heading to '+[x,z,bell]+' at '+[h.x,h.z]);
  }
  const [beach,west,east,peak]=yard.decks;
  const [spring,ramp,crossing]=yard.roads;
  yield* go(beach.bx,beach.bz,beach.index);
  for(const s of [first,-first]){
    const deck=s<0?west:east,road=s<0?spring:ramp;
    if(s===first)yield* go(road.x,beach.bz);
    yield* go(road.x,crossing.z);
    yield* go(deck.bx,deck.bz,deck.index);
    if(s===first)yield* go(road.x,crossing.z);
  }
  if(detour){
    // Take the optional repair route from either direction. Release jump
    // between hops. The return trip starts on the same landing.
    const z=yard.heart.z,x=-first*7.25;
    yield* go(x,z);
    for(const dir of [first,-first]){
      const hops=first<0?1:2;
      for(let i=0;i<hops;i++){
        for(let wait=0;wait<180&&!h.jump;wait++)yield {x:0,z:0,jump:true};
        if(!h.jump)throw Error('Jump never started');
        while(h.jump&&f.status==='live')yield {x:dir,z:0};
        if(f.fall)throw Error('Missed the heart pads');
      }
      if(!f.heart)throw Error('Heart was not picked up');
    }
  }
  const rise=yard.roads.find(r=>r.b===peak&&Math.sign(r.x)===-first);
  // Cut behind Big Bellows on the return trip. This keeps the takedown
  // in view instead of walking straight off the top of the island.
  if(detour&&first<0)yield* go(east.bx-2,rise.from+2);
  yield* go(rise.x,rise.from+2);
  yield* go(rise.x,rise.to-2);
  yield* go(peak.bx,peak.bz,finale);
}
