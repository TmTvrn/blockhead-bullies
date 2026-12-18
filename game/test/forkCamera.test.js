import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {City,ground} from '../src/world/city.js';
import {CityView} from '../src/render/cityView.js';
import {yard} from '../src/world/yard.js';
import {RUN} from '../src/combat/dash.js';
import {STEP} from '../src/combat/fight.js';

function stand(f,x,z){
  Object.assign(f.hero,{x,z});
  f.settle(ground(x,z,f.mask,0,0,yard));
}
function inFrame(cam,x,y,z,limit){
  const v=new Vector3(x,y,z).project(cam);
  assert.ok(Math.abs(v.x)<limit&&v.y>-.65&&v.y<.75,
    `(${x}, ${z}) projected to (${v.x}, ${v.y})`);
}

for(const index of [1,2]){
  const p=yard.decks[index],side=Math.sign(p.x);
  const bridge=yard.roads[2],pad=yard.steps[index];
  test(p.name+' reveals both crossings at the first side rescue',()=>{
    const view=new CityView(new Scene());
    // Sample the center and the full perimeter of ringing range.
    for(let k=-1;k<16;k++){
      const f=new City(undefined,1,0,0,true,true);
      const a=k*Math.PI/8,r=k<0?0:3.69;
      const x=p.bx+r*Math.cos(a),z=p.bz+r*Math.sin(a);
      stand(f,x,z);
      const dt=1/30,cam=view.follow(f,dt,false,false),pitch=cam.rotation.x;
      assert.equal(cam.position.x,x);
      f.tune(index);f.guide();f.ring();
      assert.equal(f.mask,1|1<<index);
      const before=cam.position.clone();
      for(let frame=0;frame<60;frame++){
        view.follow(f,dt,false,false);
        assert.ok(cam.position.distanceTo(before)<=RUN*dt);
        before.copy(cam.position);
        assert.equal(cam.rotation.x,pitch);
        assert.equal(cam.rotation.y,0);
      }
      cam.updateMatrixWorld();
      inFrame(cam,side*(bridge.w/2-1.5),0,bridge.z,.96);
      inFrame(cam,pad.x,pad.y-p.y,pad.z,.89);
      inFrame(cam,x,2.4,z,.45);
      inFrame(cam,p.x+side*p.w/2,0,z,.9);
      for(const guard of f.foes)if(guard.zone===p)inFrame(cam,guard.x,1.7,guard.z,.86);
    }
  });

  test(p.name+' keeps Pip in view on the outer rim and leaves the other island centered',()=>{
    const view=new CityView(new Scene()),mask=1|1<<index;
    for(const z of [p.z-p.d/2,p.bz,p.z,p.z+p.d/2]){
      const f=new City(undefined,mask,0,index,true,true),edge=p.x+side*p.w/2;
      stand(f,edge,z);
      const cam=view.follow(f,0,false,false);
      cam.updateMatrixWorld();
      inFrame(cam,edge+side*1.6,2.4,z,.55);
      inFrame(cam,edge-side*5,1.7,z,.55);
    }
    // A dash toward the back corner must not whip the camera out to sea.
    const f=new City(undefined,mask,0,index,true,true);
    stand(f,p.x+side*(p.w/2-.1),p.bz);
    const cam=view.follow(f,STEP,false,false),offset=view.fork.clone();
    for(let k=0;k<24;k++){
      f.step({x:0,z:-1,parry:k===0});
      view.follow(f,STEP,false,false);
      assert.ok(view.fork.distanceTo(offset)<=RUN*STEP);
      offset.copy(view.fork);
      cam.updateMatrixWorld();
      inFrame(cam,f.hero.x+side*1.6,2.4,f.hero.z,.55);
    }
    for(const [bits,at,reduce] of [[mask,index,true],[mask,3-index,false],[7,index,false]]){
      const f=new City(undefined,bits,0,at,true,true);
      const cam=view.follow(f,1/30,false,reduce);
      assert.equal(cam.position.x,f.hero.x);
    }
  });
}

test('the caldera cuts away on the shifted sightline and keeps its footing solid',()=>{
  const view=new CityView(new Scene()),f=new City(undefined,5,0,2,true,true);
  stand(f,27,yard.decks[2].bz);
  const vent=f.machines.find(m=>m.kind==='flame');
  f.nearby=[vent];Object.assign(vent,{phase:'strike',p:.47});
  for(const reduce of [false,true]){
    view.follow(f,1/30,false,reduce);view.machinery(f,false,reduce);
    const {root}=view.pool[0];
    const alpha=root.getObjectByName('Flare tongue').material.opacity;
    assert.ok(reduce?alpha===1:alpha<.1);
    assert.equal(root.getObjectByName('Obsidian vent').material.opacity,1);
  }
});
