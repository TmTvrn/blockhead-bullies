import test from 'node:test';
import assert from 'node:assert/strict';
import {Camera,Color,InstancedMesh,Matrix4,Vector3} from 'three';
import {classic,ivory} from './palette.js';
import {Fight,STEP,vaultArc} from './fight.js';
import {flyRocket,makeFire,makeRocket} from './rockets.js';
import {View} from './view.js';

function batch(mesh){
  const b=new InstancedMesh(mesh.geometry,mesh.material,8);
  b.count=0;
  return b;
}

test('the airborne collar has a dark rim and stays within the original two mesh budget',()=>{
  const rocket=makeRocket(),fire=makeFire();
  const {position,color}=rocket.geometry.attributes;
  assert.equal(rocket.children.length+fire.children.length,0);
  assert.ok((position.count+fire.geometry.attributes.position.count)/3<=216);
  const radius=paint=>{
    let extent=0;
    for(let i=0;i<color.count;i++){
      if(new Color().fromBufferAttribute(color,i).getHex()===paint)
        extent=Math.max(extent,Math.abs(position.getX(i)));
    }
    return extent;
  };
  assert.ok(radius(classic.ink)>radius(ivory));
  assert.ok(radius(ivory)>radius(classic.red));
});

test('the launch flare stretches along the flight axis and holds steady in reduced motion',()=>{
  const body=batch(makeRocket()),fire=batch(makeFire());
  function plume(p,reduce){
    const shot={from:{x:1,y:2.61,z:3},aim:{x:4,z:-6},p};
    vaultArc(shot,p,shot);
    flyRocket(body,fire,shot,0,reduce);
    const matrix=new Matrix4();
    fire.getMatrixAt(fire.count-1,matrix);
    return new Vector3().setFromMatrixScale(matrix);
  }
  const launch=plume(.145,false);
  assert.ok(launch.y>1.25*launch.x);
  assert.ok(launch.y>plume(.145,true).y);
  assert.ok(plume(.145,true).distanceTo(plume(.82,true))<1e-5);
});

test('the flame stays behind the red tip on ascent, descent and a vertical toss',()=>{
  const body=batch(makeRocket()),fire=batch(makeFire());
  const from={x:1,y:2.3,z:-5},level=1.9;
  for(const aim of [{x:7,z:6},{x:1,z:-5}]){
    for(const p of [.01,.4,.95]){
      const shot={from,aim,p};
      vaultArc(shot,p,shot);
      flyRocket(body,fire,Object.freeze(shot),level,false);
      const a=new Matrix4(),b=new Matrix4();
      body.getMatrixAt(body.count-1,a);
      fire.getMatrixAt(fire.count-1,b);
      const pos=new Vector3().setFromMatrixPosition(a);
      const rear=new Vector3().setFromMatrixPosition(b);
      const next=new Vector3();
      vaultArc(shot,p+.001,next);
      next.y+=level;
      assert.ok(pos.distanceTo(new Vector3(shot.x,shot.y+level,shot.z))<1e-5);
      assert.ok(pos.clone().sub(rear).dot(next.sub(pos))>0);
    }
  }
});

for(const kind of ['walker','vault']){
  test(kind+' keeps every warning and landing on the same tick in Lava Launch and Arcade',()=>{
    const f=new Fight(undefined,kind),a=f.foes[0],marks=[];
    const view={
      camera:new Camera(),diamonds:batch(makeRocket()),rockets:batch(makeRocket()),plumes:batch(makeFire()),
      floor:{arrow(){},disk(){},streak(){},fleck(){}},
      salvoZone(b){marks.push(b)}
    };
    let peak=0;
    for(let tick=0;tick<8/STEP;tick++){
      f.step({x:0,z:0});
      if(a.phase==='recover')break;
      if(a.phase!=='wind'&&a.phase!=='strike')continue;
      const live=a.shots.filter(b=>!b.landed),flying=live.filter(b=>b.launched).length;
      peak=Math.max(peak,flying);
      for(const lava of [false,true]){
        a.element=lava?'lava':undefined;
        view.rockets.count=view.plumes.count=view.diamonds.count=marks.length=0;
        View.prototype.salvo.call(view,a,f.time,1);
        assert.deepEqual(marks,live);
        assert.equal(view.rockets.count,lava?flying:0);
        assert.equal(view.plumes.count,view.rockets.count);
        assert.equal(view.diamonds.count,lava?0:flying);
      }
    }
    assert.ok(peak>=2);
    assert.equal(a.shots.filter(b=>b.landed).length,4);
  });
}
