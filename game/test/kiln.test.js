import test from 'node:test';
import assert from 'node:assert/strict';
import {Fight,STEP,enemy} from '../src/combat/fight.js';
import {makeActor,makeStandby} from '../src/render/cast.js';
import {KILN,coalArc} from '../src/combat/kiln.js';
import {catchIn} from '../src/core/timing.js';

function setup(){
  const events=[],f=new Fight(e=>events.push(e.type));
  const a=enemy('die',0,-3,0);
  a.element='kiln';
  f.foes=[a];
  f.prepare(a);
  const until=end=>{
    for(let n=0;n<3/STEP;n++){
      if(end())return;
      f.tick(a,STEP);
    }
    assert.fail('Bellows never reached '+end);
  };
  return {f,a,until,events};
}

test('Bellows locks to the deck, hurls one coal and banks damage only on landing',()=>{
  const {a,f,until,events}=setup();
  f.hero.x=10;
  until(()=>a.locked);
  assert.equal(a.aim.x,10-KILN.r-f.hero.r);
  const mark=a.aim;
  f.hero.x=0;
  until(()=>a.phase==='strike');
  assert.equal(a.aim,mark);
  assert.equal(catchIn(f),Infinity);
  const middle={},end={};
  coalArc(a,.5,middle);
  coalArc(a,1,end);
  assert.ok(middle.y>3);
  assert.equal(end.x,mark.x);
  assert.equal(end.z,mark.z);
  const other=enemy('walker',mark.x,mark.z,1);
  f.foes.push(other);
  until(()=>a.p>.95);
  assert.equal(other.hp,other.max);
  until(()=>a.phase==='recover');
  assert.equal(f.hero.hp,f.hero.max);
  assert.equal(other.hp,other.max-3);
  assert.equal(f.bank,1);
  assert.deepEqual(events.slice(1,6),['bombWind','swell','lock','flame','blast']);
  assert.equal(events.filter(e=>e==='blast').length,1);
});

test('Bellows gives a single catch on impact and an interrupted lob never lands',()=>{
  for(const result of ['catch','interrupt','hit']){
    const {f,a,until,events}=setup();
    until(()=>a.phase==='strike');
    assert.equal(catchIn(f),KILN.flight);
    until(()=>catchIn(f)<.09);
    if(result==='catch')f.player({x:0,z:0,parry:true},STEP);
    if(result==='interrupt')f.damage(a,3,enemy('walker',0,0,1));
    for(let i=0;i<20;i++)f.tick(a,STEP);
    assert.equal(f.parries,Number(result==='catch'));
    assert.equal(f.hero.hp,f.hero.max-Number(result==='hit'));
    assert.equal(events.includes('blast'),result!=='interrupt');
    assert.equal(a.phase,result==='hit'?'recover':'stun');
    assert.equal(catchIn(f),Infinity);
  }
});

test('Bellows opens both cheeks, collapses at release and bakes to one distant mesh',()=>{
  const rig=makeActor('die','kiln');
  const cheek=rig.root.getObjectByName('bellows'),face=rig.root.getObjectByName('face');
  const idle=cheek.scale.x,idleFace=face.geometry;
  rig.pose({time:1,phase:'wind',p:.91});
  assert.ok(cheek.scale.x>idle*1.6);
  assert.notEqual(idleFace,face.geometry);
  rig.pose({time:1.3,phase:'strike',p:.15});
  assert.ok(cheek.scale.x<idle*.65);
  const stand=makeStandby('die','kiln').root;
  assert.ok(stand.isMesh&&stand.geometry.attributes.position.count/3<700);
  assert.notEqual(stand.geometry,makeStandby('die').root.geometry);
});
