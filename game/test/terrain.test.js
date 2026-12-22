import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeFinish} from '../src/render/stage/finish.js';
import {makeTerrain,makeSolid,setSwap,outline,topAt,inside} from '../src/render/stage/terrain.js';
import {makeScenery} from '../src/render/stage/scenery.js';

const rect=(w,d)=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
const disc=(r,n)=>Array.from({length:n},(_,i)=>[r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n)]);
const solid=(skin,poly,o={})=>({id:skin,skin,poly,x:10,z:-20,top:3,depth:4,gx:0,gz:0,seed:1,...o});
const finish=makeFinish();
const outsideBy=(p,x,z)=>{let e=0;while(!inside(p,x,z,e))e+=.01;return e;};

const skins=['lawn','clay','stone','red','blue','gold','plank','lift','swapRed'];
const shapes={square:rect(4,4),long:rect(3,9),hex:disc(3,6),disc:disc(5,18),turned:[[0,-3],[3,0],[0,3],[-3,0]],
  reversed:rect(5,4).reverse(),skew:[[-5,-4],[4,-4],[5,1.6],[1,3],[-5,2.6]]};

function rays(object,points,y){
  object.updateMatrixWorld(true);
  const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),from=new T.Vector3();
  return points.map(([x,z])=>{
    ray.set(from.set(x,y,z),down);
    const hit=ray.intersectObject(object,true).find(h=>h.object.visible);
    return hit&&hit.point.y;
  });
}

test('what you see is what you stand on',()=>{
  for(const skin of skins)for(const [name,poly] of Object.entries(shapes))for(const slope of [0,.2]){
    const s=solid(skin,poly,{gx:slope}),p=outline(s);
    const root=makeSolid(s,finish),points=[];
    for(let i=0;i<60;i++){
      const x=s.x-5+10*((i*.618)%1),z=s.z-5+10*((i*.377)%1);
      // Boards leave a finger-wide gap.
      if(inside(p,x,z,-.42))points.push([x,z]);
    }
    const hits=rays(root,points,12);
    const bad=hits.filter((y,i)=>y==null||Math.abs(y-topAt(s,...points[i]))>.021).length;
    assert.ok(bad<=(skin==='plank'?points.length*.25:0),`${skin} ${name} slope ${slope}: ${bad} of ${points.length} off`);
  }
});

test('ledges never reach more than 15 cm past the real edge',()=>{
  for(const skin of skins)for(const [name,poly] of Object.entries(shapes)){
    if(skin==='plank')continue;
    const s=solid(skin,poly),p=outline(s),root=makeSolid(s,finish);
    root.traverse(o=>{
      if(!o.isMesh)return;
      const at=o.geometry.attributes.position;
      for(let i=0;i<at.count;i++){
        if(at.getY(i)<-1)continue;
        const e=outsideBy(p,at.getX(i)+s.x,at.getZ(i)+s.z);
        assert.ok(e<=.15,`${skin} ${name} sticks out ${e.toFixed(2)}`);
      }
    });
  }
});

test('a swap block always leaves its outline behind',()=>{
  const o=makeSolid(solid('swapBlue',rect(2.4,2.4)),finish),{solid:body,ghost}=o.userData;
  setSwap(o,1);assert.ok(body.visible&&!ghost.visible);
  setSwap(o,0);assert.ok(!body.visible&&ghost.visible);
  setSwap(o,.5,1);assert.ok(body.visible&&ghost.visible&&o.userData.paint.emissiveIntensity>0);
  assert.notEqual(o.userData.paint,finish.block);
});

test('regions merge, and every number is finite',()=>{
  const solids=Array.from({length:40},(_,i)=>solid(['lawn','stone','clay','red'][i%4],disc(3,12),{x:(i%5)*7,z:-i*1.5,top:i%3}));
  const {root}=makeTerrain(solids,finish);
  assert.ok(root.children.length<=16,root.children.length+' meshes');
  root.traverse(o=>{
    if(!o.isMesh)return;
    for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite),o.name);
  });
});

test('scatter keeps off the running line and stays knee high',()=>{
  const s=solid('lawn',rect(16,16),{x:0,z:0,top:0}),clear=[[[0,8],[0,-8]]];
  const {root}=makeScenery([s],{clear,seed:4,finish});
  let seen=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    const at=o.geometry.attributes.position;
    for(let i=0;i<at.count;i++){
      seen++;
      assert.ok(at.getY(i)<1);
      assert.ok(Math.abs(at.getX(i))>=.95);
    }
  });
  assert.ok(seen>500);
});

test('every decor kind builds with finite geometry',()=>{
  const names=['tree','cone','blossom','bush','rock','arch','fence','stump','flowers','pennant','tower','crane','castle','scaffold','gear','isle'];
  const decor=names.map((kind,i)=>({kind,x:i*9,y:1,z:0,s:1,yaw:.3}));
  const view=makeScenery([],{decor,seed:1,finish});
  view.root.traverse(o=>{
    if(o.isMesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),o.name);
  });
  view.update(1,{x:0,y:0,z:0});
  assert.throws(()=>makeScenery([],{decor:[{kind:'nope',x:0,y:0,z:0}],finish}));
});

test('nothing on the castle hill reaches the climb round it',()=>{
  // The climb runs 64 degrees west of south to south, 21 m deep, slabs from r 66.
  const {root}=makeScenery([],{decor:[{kind:'castle',x:0,y:0,z:0}],finish}),k=1.75;
  let worst=0;
  root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!o.isMesh)return;
    const at=o.geometry.attributes.position,v=new T.Vector3();
    for(let i=0;i<at.count;i++){
      v.fromBufferAttribute(at,i).applyMatrix4(o.matrixWorld).multiplyScalar(k);
      const deg=Math.atan2(v.x,v.z)*180/Math.PI;
      if(v.y<-4.4*k&&v.y>-26&&deg>-70&&deg<3)worst=Math.max(worst,Math.hypot(v.x,v.z));
    }
  });
  assert.ok(worst>50&&worst<=60.2,'reaches '+worst.toFixed(2));
});
