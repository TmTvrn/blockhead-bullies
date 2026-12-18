import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Fight,STEP,CAST,enemy} from '../src/combat/fight.js';
import {catchIn} from '../src/core/timing.js';
import {makeActor,makeBlade,makeStandby} from '../src/render/cast.js';

const idle={x:0,z:0};
function until(f,predicate){
  for(let i=0;i<8/STEP;i++){
    if(predicate())return;
    f.step(idle);
  }
  assert.fail('Spell did not reach '+predicate);
}

for(const element of ['frost','flame']){
  test('local Death Roll always lands on the '+element+' spell, including the second toss',()=>{
    const cues=[],f=new Fight(e=>cues.push(e.type),'die'),a=f.foes[0];
    a.element=element;
    const model=makeActor('die',element);
    const glyph=model.root.getObjectByName(element);
    assert.equal(glyph.visible,true);
    assert.equal(model.root.getObjectByName(element==='flame'?'frost':'flame').visible,false);
    const clack=element==='frost'?'iceClack':'fireClack';
    const hit=element==='frost'?'ice':'blast';
    for(let n=0;n<2;n++){
      until(f,()=>a.phase==='wind');
      assert.equal(a.mode,element);
      cues.length=0;
      until(f,()=>cues.includes(clack));
      model.pose({...a,time:f.time});
      assert.ok(glyph.getWorldDirection(new Vector3()).y>.9999);
      assert.ok(a.p>=CAST.land&&!a.locked);
      until(f,()=>a.phase==='recover');
      assert.equal(cues.filter(k=>k===hit).length,1);
      assert.ok(cues.indexOf('lock')>cues.indexOf(clack));
      assert.ok(cues.indexOf(hit)>cues.indexOf('lock'));
    }
  });
}

test('a locked ice cross ends at its own island for damage and the catch cue',()=>{
  const f=new Fight(),a=enemy('die',-24,-22,0);
  const zone={x:-20,z:-25,w:26,d:20};
  f.foes=[a];
  Object.assign(a,{zone,element:'frost'});
  Object.assign(f.hero,{x:-5,z:-25});
  f.prepare(a);
  // Markers never spill from the island onto the crossing.
  assert.equal(a.aim.x,zone.x+zone.w/2-CAST.cross-f.hero.r);
  f.lock(a);
  f.release(a);
  const local=enemy('saw',-27,-25,.1),remote=enemy('vault',23,-25,.1);
  local.zone=zone;remote.zone={...zone,x:20};
  f.foes.push(local,remote);
  f.hero.x=-7.5;
  assert.ok(catchIn(f)<.18);
  f.hero.x=20;
  assert.equal(catchIn(f),Infinity);
  for(let i=0;i<24;i++)f.tick(a,STEP);
  assert.equal(f.hero.hp,f.hero.max);
  assert.equal(local.hp,local.max-3);
  assert.equal(remote.hp,remote.max);
});

test('frozen patrols keep their own baked silhouettes and share their held and released blades',()=>{
  for(const kind of ['saw','bunker','die']){
    const ice=makeStandby(kind,'frost').root;
    assert.ok(ice.isMesh&&ice.children.length===0);
    assert.notEqual(ice.geometry,makeStandby(kind).root.geometry);
    assert.equal(ice.geometry,makeStandby(kind,'frost').root.geometry);
    assert.ok(ice.geometry.attributes.position.count/3<900);
  }
  assert.notEqual(makeStandby('die','frost').root.geometry,makeStandby('die','flame').root.geometry);
  const blade=makeBlade('frost');
  let count=0;
  makeActor('bunker','frost').root.traverse(m=>{if(m.geometry===blade.geometry)count++;});
  assert.equal(count,2);
  assert.notEqual(blade.geometry,makeBlade().geometry);
});
