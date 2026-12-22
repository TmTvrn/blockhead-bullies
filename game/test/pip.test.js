import test from 'node:test';
import assert from 'node:assert/strict';
import {makePip,CROWN_AT} from '../src/render/rigs/pip.js';

const never=Infinity,dt=1/60;
const still=()=>({x:0,y:0,z:0,yaw:0,vx:0,vy:0,vz:0,run:0,state:'ground',age:1,air:never,land:never,handup:never,clap:never,caught:never,punch:[never,never],charged:0,carry:null,inv:0,stretch:0,groundY:0,crowned:false});
const pair=(phase='dock',at={})=>[-1,1].map(side=>({side,phase,age:0,x:side*.4,y:1.8,z:.5,yaw:0,pitch:0,big:0,...at}));
const find=(pip,name)=>{let out;pip.root.traverse(o=>{if(o.name===name)out=o;});return out;};
const sound=pip=>pip.root.traverse(o=>{
  assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name);
  if(o.isMesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),o.name);
});

test('Pip stays inside his budget and casts shadows',()=>{
  const pip=makePip();let tris=0,calls=0;
  pip.root.traverse(o=>{if(o.isMesh){calls++;tris+=o.geometry.index.count/3;assert.ok(o.castShadow);}});
  assert.ok(tris<6400,`${tris} triangles`);assert.ok(calls<=20);
});

test('every state and hand phase poses cleanly, with no pops at the seams',()=>{
  const pip=makePip(),h=still(),skull=find(pip,'head');let last=null;
  const states=['ground','air','hang','hoist','zip','sling','fly','ride','tug','hurt','ground','rest','win','dead','ground'];
  const phases=['dock','out','back','latch','ledge','under','hold','clap'];
  states.forEach((state,n)=>{
    for(let i=0;i<40;i++){
      Object.assign(h,{state,age:i*dt,air:state==='air'?i*dt:never,land:i*dt,stretch:.8,run:state==='ground'?1:0,vz:3,z:h.z+3*dt});
      const phase=phases[(n+(i>20))%8];
      pip.update(h,pair(phase,{z:h.z+.5}),dt);sound(pip);
      const at=skull.getWorldPosition(skull.position.clone());at.z-=h.z;
      if(last&&i<2)assert.ok(at.distanceTo(last)<.3,`${state} popped ${at.distanceTo(last)}`);
      last=at;
    }
  });
});

test('hands report exactly where the sim put them on contact',()=>{
  const pip=makePip(),h=still();
  pip.update(h,pair(),dt);
  const m=pair('clap',{y:.8,z:.6});m[0].x=-.12;m[1].x=.12;
  for(let i=0;i<4;i++)pip.update(h,m,dt);
  assert.ok(Math.abs(pip.mitts[0].position.x+.12)<1e-6);
  m[0].x=m[1].x=0;pip.update(h,m,dt);
  assert.ok(pip.mitts[1].position.x-pip.mitts[0].position.x>.15,'palms never pass through each other');
});

test('the scarf survives a teleport and stays above the ground',()=>{
  const pip=makePip(),h=still(),tails=find(pip,'tails').geometry.attributes.position;
  for(let i=0;i<30;i++)pip.update(h,pair(),dt);
  h.x=80;h.y=h.groundY=12;h.z=-40;pip.update(h,pair(),dt);
  for(let i=0;i<tails.count;i++){
    assert.ok(Math.hypot(tails.getX(i)-80,tails.getZ(i)+40)<1.6);
    assert.ok(tails.getY(i)>=12);
  }
});

test('a toppled pawn lies on the board, not in it',()=>{
  const pip=makePip(),h=still(),bell=find(pip,'bell'),skull=find(pip,'head');
  h.state='dead';
  for(let i=0;i<180;i++){h.age=i*dt;pip.update(h,pair(),dt);}
  for(const m of [bell,skull]){
    m.geometry.computeBoundingBox();const p=m.geometry.attributes.position,v=skull.position.clone();let low=9;
    for(let i=0;i<p.count;i++)low=Math.min(low,v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).y);
    assert.ok(low>-.02&&low<.1,`${m.name} rests at ${low}`);
  }
  assert.ok(CROWN_AT>1);
});
