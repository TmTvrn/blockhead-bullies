import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Camera,Color,InstancedMesh,Matrix4,Raycaster,Vector3} from 'three';
import {classic,ivory} from '../src/core/palette.js';
import {Fight,PARADE,SALVO,STEP,vaultArc} from '../src/combat/fight.js';
import {makeActor} from '../src/render/cast.js';
import {flyRocket,makeFire,makeRocket} from '../src/render/rockets.js';
import {View} from '../src/render/view.js';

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

test('the nose, fins and white flame have visible ink edges as the shot turns',()=>{
  const rocket=makeRocket(),fire=makeFire();
  // Sample visible paint. A reversed winding regression would hide the
  // whole flame even though the geometry still contained all its colours.
  for(const angle of [0,Math.PI/4,Math.PI/2]){
    const u=Math.sin(angle),v=Math.cos(angle);
    const ray=new Raycaster(new Vector3(),new Vector3(-u,0,-v));
    function section(mesh,y){
      const paints=[];
      for(let i=-40;i<=40;i++){
        const x=i*.02;
        ray.ray.origin.set(2*u+x*v,y,2*v-x*u);
        const hit=ray.intersectObject(mesh)[0];
        if(hit)paints.push(new Color().fromBufferAttribute(mesh.geometry.attributes.color,hit.face.a).getHex());
      }
      assert.equal(paints[0],classic.ink);
      assert.equal(paints.at(-1),classic.ink);
      return paints;
    }
    assert.ok(section(rocket,.4).includes(classic.red));
    assert.ok(section(rocket,-.35).includes(classic.blue));
    const flame=section(fire,-.42);
    assert.equal(flame[Math.floor(flame.length/2)],0xfffcdc);
  }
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
  test(kind+' fires from each marked socket, then recoils on its own footing',()=>{
    const f=new Fight(undefined,kind),a=f.foes[0];
    Object.assign(a,{element:'lava',x:-3,z:-2});
    f.prepare(a);f.lock(a);
    const {root,pose}=makeActor(kind,'lava'),walker=kind==='walker';
    root.position.set(a.x,0,a.z);root.rotation.y=a.yaw;
    const find=name=>root.getObjectByName(name);
    const schedule=walker?PARADE:SALVO;
    const frame=t=>pose({...a,phase:'strike',time:3+t,p:t/schedule.duration});
    const boots=walker?PARADE.stamps.map((_,i)=>find('walkerBoot'+i)):[find('vaultBootL'),find('vaultBootR')];
    const core=find(walker?'walkerHips':'vaultChest');
    frame(0);
    const feet=boots.map(b=>b.position.clone()),ready=core.position.clone();
    for(const [i,{from}] of a.shots.entries()){
      const t=i*schedule.interval;
      frame(t);
      const socket=find((walker?'walkerPort':'vaultTip')+i);
      // Walker ports pivot at the opening. The Vault pivots halfway
      // along each pyramid, whose point touches the release mark.
      const at=socket.localToWorld(new Vector3(0,0,walker?0:.343/2));
      assert.ok(at.distanceTo(from)<.003);
      frame(t+.07);
      for(const [j,boot] of boots.entries()){
        if(walker&&i===j)assert.ok(boot.position.y>.7);
        else assert.deepEqual(boot.position,feet[j]);
      }
      assert.ok(walker?core.position.y>ready.y+.18:core.position.y<ready.y-.22);
      assert.ok(core.position.z<ready.z-.25);
    }
  });

  test(kind+' keeps the wider lava boots above the floor through stamps and hit reactions',()=>{
    const {root,pose}=makeActor(kind,'lava'),box=new Box3();
    for(const phase of ['idle','wind','strike','recover','stun']){
      for(let i=0;i<=48;i++){
        const p=i/48;
        pose({time:4+2*p,phase,p,move:phase==='idle'?1:0,flash:i%2});
        root.updateMatrixWorld();
        box.setFromObject(root,true);
        assert.ok(box.min.y>=-.01,phase+' '+p);
      }
    }
  });

  test(kind+' keeps every warning and landing on the same tick in Lava Launch and Arcade',()=>{
    const f=new Fight(undefined,kind),a=f.foes[0],marks=[];
    const view={
      camera:new Camera(),diamonds:batch(makeRocket()),rockets:batch(makeRocket()),plumes:batch(makeFire()),
      floor:{arrow(){},disk(){},streak(){},fleck(){}},
      salvoZone(b){marks.push(b);}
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

for(const kind of ['walker','vault']){
  test(kind+' spreads Lava Launch shots without moving a single landing or changing the clock',()=>{
    const base=new Fight(undefined,kind),lava=new Fight(undefined,kind);
    lava.foes[0].element='lava';
    let launch=0,impact=0;
    lava.emit=e=>{launch+=Number(e.type==='launch');impact+=Number(e.type==='blast');};
    for(let tick=0;tick<8/STEP;tick++){
      for(const f of [base,lava])f.step({x:0,z:0});
      const b=base.foes[0],a=lava.foes[0];
      assert.equal(b.phase,a.phase);
      assert.equal(base.hero.hp,lava.hero.hp);
      if(a.phase==='recover')break;
      if(!a.shots)continue;
      for(const [i,shot] of a.shots.entries()){
        const origin=b.shots[i];
        for(const key of ['aim','from','p','landed','launched'])assert.deepEqual(shot[key],origin[key]);
        if(!shot.launched)continue;
        const at={};
        vaultArc(shot,shot.p,at);
        assert.deepEqual(at,{x:shot.x,y:shot.y,z:shot.z});
        if(shot.p===1)assert.ok(Math.hypot(at.x-shot.aim.x,at.z-shot.aim.z)<1e-6);
        else if(shot.p>.4&&shot.p<.6){
          assert.ok(shot.y-origin.y>1.4);
          assert.ok(Math.hypot(shot.x-origin.x,shot.z-origin.z)>1);
        }
      }
    }
    assert.equal(launch,4);assert.equal(impact,4);
  });
}
