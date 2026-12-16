import test from 'node:test';
import assert from 'node:assert/strict';
import {Color,Raycaster,Vector3} from 'three';
import {makeActor} from './cast.js';
import {SALVO} from './fight.js';
import {classic} from './palette.js';

// Look down from behind. Checking the first visible surface also catches
// back-facing geometry and a lower row hidden by the one above it.
function rearPaint(root,at){
  const towardCamera=new Vector3(0,.84,-1).normalize();
  const eye=at.clone().addScaledVector(towardCamera,8);
  const ray=new Raycaster(eye,towardCamera.negate());
  const {object,face}=ray.intersectObject(root).find(h=>h.object.visible);
  return new Color().fromBufferAttribute(object.geometry.attributes.color,face.a).getHex();
}

test('the Walker shows four separate gold plugs inside ink rims from behind',()=>{
  const {root,pose}=makeActor('walker','lava');
  for(const phase of ['idle','wind']){
    pose({phase,time:2,p:1});
    root.updateMatrixWorld();
    for(let i=0;i<4;i++){
      const port=root.getObjectByName('walkerPort'+i);
      port.geometry.computeBoundingBox();
      const z=port.geometry.boundingBox.min.z;
      const sample=x=>rearPaint(root,port.localToWorld(new Vector3(x,0,z)));
      assert.equal(sample(0),classic.gold);
      assert.equal(sample(.22),classic.ink);
    }
  }
});

test('the Vault shows each spent corner from behind until that square reloads',()=>{
  const {root,pose}=makeActor('vault','lava');
  const chest=root.getObjectByName('vaultChest');
  const {ink,red}=classic;
  function squares(phase,p){
    pose({phase,p,time:3+p});
    root.updateMatrixWorld();
    return [0,1,2,3].map(i=>{
      const {x,y}=root.getObjectByName('vaultTip'+i).position;
      return rearPaint(root,chest.localToWorld(new Vector3(x,y,-.55)));
    });
  }
  assert.deepEqual(squares('wind',1),[red,red,red,red]);
  for(let shot=0;shot<4;shot++){
    const p=(shot*SALVO.interval+.07)/SALVO.duration;
    assert.deepEqual(squares('strike',p),[0,1,2,3].map(i=>i<=shot?ink:red));
  }
  assert.deepEqual(squares('recover',.47),[red,red,ink,ink]);
  assert.deepEqual(squares('recover',1),[red,red,red,red]);
});
