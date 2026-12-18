import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from 'three';
import {enemy,Fight,STEP} from '../src/combat/fight.js';
import {catchIn} from '../src/core/timing.js';
import {createCrownSweep,drawCrownWarning,makeCrownSweep,updateCrownSweep} from '../src/render/crownSweep.js';

function sample(x,z){
  const events=[],f=new Fight(e=>events.push(e));
  f.foes=[];f.height=0;
  Object.assign(f.hero,{x,z});
  const m=createCrownSweep({x:0,y:0,z:0});
  function advance(){
    f.time+=STEP;
    f.dangerIn=Infinity;
    updateCrownSweep(f,m);
  }
  return {f,m,events,advance};
}

for(const action of ['jump','parry','stand']){
  test('the crown meets its warning on '+action+' and passes each target only once',()=>{
    const {f,m,events,advance}=sample(0,1);
    for(let n=0;n<4/STEP&&catchIn(f)>.12;n++)advance();
    const due=f.time+catchIn(f);
    assert.ok(m.phase==='strike'&&catchIn(f)>.1);
    const guard=enemy('stepper',4,1,0);
    f.foes.push(guard);
    f.player({x:0,z:0,jump:action==='jump',parry:action==='parry'},STEP);
    for(let n=0;n<.2/STEP&&!m.contacts.has(f.hero);n++){
      f.player({x:0,z:0},STEP);
      advance();
    }
    assert.ok(Math.abs(f.time-due)<STEP);
    assert.equal(f.parries,action==='parry'?1:0);
    assert.equal(events.some(e=>e.type==='hurt'),action==='stand');
    assert.ok(m.contacts.has(guard));
    while(m.phase==='strike')advance();
    assert.equal(guard.hp,guard.max-5);
    assert.equal(f.bank,1);
    assert.equal(m.contacts.size,0);
  });
}

test('crown lane stays clear of both bridges, the bell and its approach',()=>{
  for(const [x,z] of [[-10,-42],[10,-42],[0,-57.6],[0,-55.95],[7.01,-50]]){
    const {f,events}=sample(x,z);
    const m=createCrownSweep({x:0,y:3.5,z:-50});
    f.dangerIn=Infinity;
    for(let i=0;i<5/STEP;i++){
      f.time=i*STEP;
      updateCrownSweep(f,m);
      assert.ok(m.z>=-53.3&&m.z<=-42.5+1e-7);
      assert.equal(f.dangerIn,Infinity);
    }
    assert.ok(!events.some(e=>e.type==='hurt'));
  }
});

test('the same footprint bounds the warning, rotating prongs and collision',()=>{
  const {f,m,advance}=sample(0,0);
  const rig=makeCrownSweep(),barrel=rig.root.getObjectByName('Crown roller');
  let wind=0,travel=0;
  for(let i=0;i<5/STEP;i++){
    advance();
    if(m.phase==='wind')wind+=STEP;
    if(m.phase==='strike')travel+=STEP;
    if(i%4)continue;
    const lines=[];
    drawCrownWarning(f,m,{strip:(...args)=>lines.push(args),arrow:()=>{}});
    if(m.phase==='idle'||m.phase==='recover'){
      assert.ok(!lines.length);
      continue;
    }
    const [x,z,width,depth]=lines[1];
    assert.deepEqual([x,z,width,depth],[m.x,m.z,14,m.r*2]);
    if(m.phase!=='strike')continue;
    for(const reduce of [true,false]){
      rig.update(m.phase,m.p,f.time,reduce);
      const box=new Box3().setFromObject(barrel,true);
      assert.equal(box.max.x,m.halfWidth);
      assert.equal(box.min.x,-m.halfWidth);
      assert.ok(box.max.z<=m.r+.0001&&box.min.z>=-m.r-.0001);
      assert.ok(box.max.y>1.7&&box.max.y<1.86);
    }
  }
  assert.ok(wind>1.2&&wind<1.24);
  assert.ok(travel>1.8&&travel<1.84);
  rig.update('recover',1,0,false);
  assert.ok(!barrel.visible);
});
