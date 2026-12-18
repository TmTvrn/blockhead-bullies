import test from 'node:test';
import assert from 'node:assert/strict';
import {City} from '../src/world/city.js';
import {machine} from '../src/world/course.js';
import {enemy,STEP} from '../src/combat/fight.js';
import {makeMachine} from '../src/render/machinery.js';
import {catchIn} from '../src/core/timing.js';

const idle={x:0,z:0};

// Give the player an isolated, scaled hazard so the cue can be compared
// to actual contact without a nearer patrol overriding it.
function encounter(kind){
  const events=[],f=new City(e=>events.push(e.type),0,0,0,false,true);
  f.patrols=[];
  f.hero.z=0;
  const m=machine(kind,f.surface,0,0,1,1.2);
  f.machines=[m];
  f.hero.x=m.r-.01;
  for(let i=0;i<2/STEP&&catchIn(f)>.103;i++)f.step(idle);
  assert.ok(catchIn(f)>.09&&catchIn(f)<=.103);
  return {f,m,events};
}

for(const kind of ['clam','icicle']){
  test(kind+' can be caught on the foot cue and still strikes a pursuing bully exactly once',()=>{
    const {f,m,events}=encounter(kind),due=f.time+catchIn(f);
    const guard=enemy('pincer',-1,0,4);
    Object.assign(guard,{phase:'stun',zone:f.surface,dormant:false});
    f.patrols=[guard];
    f.step({...idle,parry:true});
    for(let i=0;i<.3/STEP&&!f.parries;i++)f.step(idle);
    assert.equal(f.parries,1);
    assert.ok(Math.abs(f.time-due)<STEP);
    assert.equal(m.phase,'strike');
    for(let i=0;i<.6/STEP;i++)f.step(idle);
    assert.equal(guard.hp,guard.max-5);
    assert.equal(f.bank,1);
    assert.equal(f.hero.hp,6);
    assert.deepEqual(events.filter(e=>['snip','pinch','iceClack','ice'].includes(e)),
      kind==='clam'?['snip','snip','pinch']:['iceClack','ice']);
  });

  test(kind+' respects the scaled ring and jump clearance',()=>{
    for(const action of ['stay','leave','jump']){
      const {f,m}=encounter(kind);
      if(action==='leave')f.hero.x=m.r+.01;
      f.step({...idle,jump:action==='jump'});
      for(let i=0;i<.68/STEP;i++)f.step(idle);
      const escaped=action==='leave'||action==='jump'&&kind==='clam';
      assert.equal(f.hero.hp,escaped?6:5,action);
    }
  });

  test(kind+' reuses rigid parts, resets after recovery and respects reduced motion',()=>{
    const rig=makeMachine(kind),other=makeMachine(kind);
    assert.equal(rig.root.children[0].geometry,other.root.children[0].geometry);
    function pose(phase,p,t){
      rig.update(phase,p,t,true);
      rig.root.updateMatrixWorld(true);
      const parts=[];
      rig.root.traverseVisible(part=>{
        if(part.isMesh)parts.push(part.matrixWorld.toArray().map(x=>Math.round(1e6*x)||0));
      });
      return parts;
    }
    const rest=pose('idle',0,0);
    assert.notDeepEqual(rest,pose('wind',.61,1));
    assert.deepEqual(pose('wind',.61,1),pose('wind',.61,2));
    assert.deepEqual(pose('strike',.27,1),pose('strike',.27,2));
    assert.deepEqual(rest,pose('recover',1,3));
  });
}
