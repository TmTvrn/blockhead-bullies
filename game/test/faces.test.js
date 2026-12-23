import test from 'node:test';
import assert from 'node:assert/strict';
import {KINDS,makeActor} from '../src/render/cast.js';
import {ROSTER} from '../src/stage/roster.js';
import {KO} from '../src/core/math.js';

function faces(actor){
  const list=[];
  actor.root.traverseVisible(m=>{if(m.name==='face')list.push(m);});
  return list;
}
const contour=panel=>panel.geometry.attributes.position.array.join();

test('Every bully in the game has a body',()=>{
  assert.deepEqual(Object.keys(ROSTER).filter(kind=>!KINDS.includes(kind)),[]);
});

test('Every idle face has its own cut',()=>{
  const signatures=new Set();
  for(const kind of KINDS){
    const list=faces(makeActor(kind));
    assert.ok(list.length>=1,kind);
    for(const panel of list){
      assert.ok(panel.material.isMeshBasicMaterial,kind);
      assert.ok(!signatures.has(contour(panel)),kind);
      signatures.add(contour(panel));
    }
  }
});

test('Each actor has distinct attack poses and a two-beat KO on a single face mesh',()=>{
  for(const kind of KINDS){
    const actor=makeActor(kind);
    for(const panel of faces(actor)){
      const idle=panel.geometry;
      const poses=new Set([contour(panel)]);
      for(const phase of ['wind','strike','recover']){
        for(let i=0;i<20;i++){
          actor.pose({phase,p:i/20,mode:kind==='bomb'?'pop':'jab'});
          poses.add(contour(panel));
        }
      }
      assert.ok(poses.size>=4,kind);
      actor.pose({phase:'die',p:KO.split-.001});
      const shocked=contour(panel);
      actor.pose({phase:'die',p:KO.split});
      assert.notEqual(contour(panel),shocked,kind);
      actor.pose();
      assert.equal(panel.geometry,idle,kind);
    }
  }
});

test('Closing the eyes leaves the Bruiser’s original teeth in place',()=>{
  const actor=makeActor('bruiser'),panel=faces(actor)[0];
  function mouth(){
    const pos=panel.geometry.attributes.position;
    const points=[];
    for(let i=0;i<pos.count;i++)if(pos.getY(i)<0)points.push(pos.getX(i),pos.getY(i));
    return points;
  }
  const idle=panel.geometry,teeth=mouth();
  for(let time=.1;time<=3&&panel.geometry===idle;time+=.04)actor.pose({time});
  assert.notEqual(panel.geometry,idle);
  assert.deepEqual(mouth(),teeth);
  assert.equal(panel.scale.x,panel.scale.y);
});
