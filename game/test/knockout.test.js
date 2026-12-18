import {makeActor} from '../src/render/cast.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Scene,Vector3} from 'three';
import {Fight,KO,roster} from '../src/combat/fight.js';
import {heightAt} from '../src/world/course.js';
import {ArcadeAudio} from '../src/audio/audio.js';
import {View} from '../src/render/view.js';
import {crownRoar,breakCrown} from '../src/render/crownFx.js';

// Render the real actor, joint and projection inputs without a WebGL device.
function rig(kind,reduce=false,{zone,level=0,x=0,z=0}={}){
  const marks=[],shadows=[];
  const scene=new Scene(),floor={disk(...args){shadows.push(args);},fleck(...args){marks.push(args);}};
  const view={scene,floor,actors:{},reduce};
  const duration=kind==='bruiser'?KO.boss:KO.regular;
  return (p,phase='die')=>{
    marks.length=shadows.length=0;
    View.prototype.actor.call(view,kind,x,z,level,2.4,1,{
      phase,p,duration,kind,time:p*duration,yaw:2.4,enraged:true,zone,level
    });
    scene.updateMatrixWorld();
    return {model:view.actors[kind],strokes:marks.length,marks,shadows};
  };
}

test('all seventeen knockouts use the real head blocks and leave the rigs reusable',()=>{
  const box=new Box3();
  for(const kind of Object.keys(roster)){
    const pose=rig(kind);
    const {model}=pose(.17);
    const mask=model.root.getObjectByName('face');
    const startled=mask.geometry;
    pose(.42);
    assert.notEqual(startled,mask.geometry,kind);
    const heads=model.pieces.filter(a=>a.head);
    assert.equal(heads.length,kind==='poles'?2:1,kind);
    assert.ok(model.pieces.length>heads.length);
    for(const {mesh} of heads){
      assert.ok(mesh.getObjectByName('face'));
      assert.ok(new Vector3().setFromMatrixPosition(mesh.matrixWorld).y>2,kind);
    }
    for(const p of [.58,KO.land,.81]){
      pose(p);
      for(const {mesh,head} of model.pieces){
        assert.ok(mesh.matrixWorld.elements.every(Number.isFinite));
        box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
        assert.ok(box.min.y>=-1e-5,kind);
        if(p===KO.land&&head)assert.ok(box.min.y<1e-5,kind);
      }
    }
    // A restart can interrupt the loose-parts animation on any frame.
    pose(0,'idle');
    model.root.traverse(m=>assert.equal(m.matrixWorldAutoUpdate,true,kind));
    assert.ok(model.root.visible);
    const finish=pose(1);
    assert.equal(finish.strokes,0);
    assert.equal(model.root.visible,false);
  }
});

test('City knockouts land on the local deck or bridge, including below the camera origin',()=>{
  const corner=new Vector3();
  for(const zone of [
    {x:-32,z:-205,w:9,d:7,y:-3.4},
    {x:23,z:-84,w:14,d:4.6,axis:'x',from:30,to:16,a:{y:1},b:{y:5}},
    {x:37,z:-129,w:4.6,d:12,axis:'z',from:-135,to:-123,a:{y:4},b:{y:1}}
  ]){
    const {x,z}=zone,eye=1.25,level=heightAt(zone,x,z)-eye;
    const pose=rig('bonk',false,{zone,x,z,level});
    for(const p of [.46,.58,KO.land,.8]){
      const {model,shadows}=pose(p);
      assert.ok(shadows.length);
      for(const [sx,sz,,,alpha] of shadows){
        assert.ok(Math.abs(sx-x)<zone.w/2&&Math.abs(sz-z)<zone.d/2);
        assert.ok(alpha>0&&alpha<=.33);
      }
      for(const {mesh,head} of model.pieces){
        const {min,max}=mesh.geometry.boundingBox;
        let gap=Infinity;
        for(let i=0;i<8;i++){
          corner.set(i&1?min.x:max.x,i&2?min.y:max.y,i&4?min.z:max.z).applyMatrix4(mesh.matrixWorld);
          gap=Math.min(gap,corner.y+eye-heightAt(zone,corner.x,corner.z));
        }
        assert.ok(gap>=-1e-5);
        if(p===KO.land&&head)assert.ok(gap<1e-5);
      }
    }
    const {marks}=pose(.85);
    assert.ok(marks.length);
    for(const [nx,ny,nz] of marks){
      assert.ok(Math.abs(nx-x)<zone.w/2&&Math.abs(nz-z)<zone.d/2);
      assert.ok(ny>level+1&&ny<level+4);
    }
  }
});

test('the finale gets the larger chord and reduced motion skips the burst',()=>{
  const boss=rig('bruiser'),normal=rig('kick'),still=rig('bruiser',true);
  assert.ok(boss(.3).strokes>0);
  assert.equal(still(.3).strokes,0);
  assert.ok(boss(.85).strokes>normal(.85).strokes);
  assert.ok(still(.85).strokes>0);
});

test('the crown lifts clear of the face, fades before recovery and stays still for reduced motion',()=>{
  function render(p,reduce=false){
    const marks=[];
    crownRoar({fleck:(...args)=>marks.push(args)},{p,x:0,y:0,z:-1.1},reduce);
    return marks;
  }
  assert.deepEqual(render(.32),[]);
  const crest=render(.62);
  assert.ok(crest.length>0&&crest.length<=24);
  assert.ok(crest.every(([,y])=>y>4));
  assert.deepEqual(render(.85),[]);
  assert.deepEqual(render(.5,true),render(.65,true));
  assert.ok(render(.62,true).length<crest.length);
});

test('the split crown clears the ropes even when the last hit lands in a corner',()=>{
  let strokes=0;
  const floor={fleck(x,y,z,a,w,h,color,alpha){
    strokes++;
    assert.ok(alpha>0&&alpha<=1&&Number.isFinite(y));
    const c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
    assert.ok(Math.abs(x)+.5*(c*w+s*h)<=10);
    assert.ok(Math.abs(z)+.63*.5*(s*w+c*h)<=6);
  }};
  for(const x of [-8.9,8.9])for(const z of [-4.9,4.9])
    for(let i=0;i<=100;i++)breakCrown(floor,x,0,z,i/100);
  assert.ok(strokes>0);
});

test('the knockout cues cover both impacts without clipping',()=>{
  const audio=new ArcadeAudio();
  const samples=[];
  audio.ctx={
    currentTime:0,
    createBuffer:(_,n,rate)=>{
      const data=new Float32Array(n);
      samples.push({rate,data});
      return {getChannelData:()=>data};
    },
    createBufferSource:()=>({connect(){},start(){}})
  };
  for(const kind of ['bonk','bruiser']){
    const f=new Fight(e=>{if(e.type==='ko')audio.play(e.type,0,e.power);},kind);
    const a=f.foes[0];
    f.damage(a,a.hp,f.hero);
    const {data,rate}=samples.pop();
    assert.ok(data.every(n=>Math.abs(n)<1));
    for(const t of [0,KO.stop+KO.split*a.duration,KO.stop+KO.land*a.duration]){
      assert.ok(data.subarray(t*rate,(t+.02)*rate).some(x=>Math.abs(x)>.25));
    }
  }
});

test('Pip drops both hands and can fire on a fresh attempt',()=>{
  const model=makeActor('hero');
  const mitt=model.root.getObjectByName('gloveL');
  model.pose({phase:'powerdown',p:.4,time:7});
  const height=mitt.position.y;
  model.pose({phase:'powerdown',p:1,time:7.6});
  assert.ok(mitt.visible&&mitt.position.y<height-.72);
  model.pose({phase:'fire',side:-1,p:.6,time:0,hands:[{phase:'out'},{phase:'dock',age:1}]});
  assert.equal(mitt.visible,false);
});

test('a rear island knockout reveals the shocked face even in the first frozen frame',()=>{
  const scene=new Scene(),view={scene,floor:{disk(){}},actors:{},isles:true};
  const eye=new Vector3(0,.64,1).normalize();
  for(const [kind,element] of [['bonk'],['die','kiln'],['vault','lava'],['walker','lava']]){
    for(const yaw of [Math.PI,1.67,-1.67]){
      View.prototype.actor.call(view,kind,0,0,0,yaw,1,
        {kind,element,time:1,phase:'die',p:0,duration:KO.regular,yaw});
      const face=scene.getObjectByName(kind).getObjectByName('face');
      assert.ok(face.getWorldDirection(new Vector3()).dot(eye)>.54,kind);
    }
  }
});
