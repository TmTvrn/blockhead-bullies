import test from 'node:test';
import assert from 'node:assert/strict';
import {Color} from 'three';
import {makeIslands} from './islands.js';
import {yardFloor} from './yardFloor.js';
import {yard} from './yard.js';
import {makeStandby} from './cast.js';

test('the three bells follow the actual rescued voices on both routes and on retries',()=>{
  const {root,update}=makeIslands(),note=root.getObjectByName('Returning voice');
  const bells=()=>root.getObjectsByProperty('name','Singing bell').map(b=>Math.sign(b.position.x));
  for(const [mask,expected] of [[0,[]],[1,[0]],[3,[0,-1]],[5,[0,1]],[7,[0,-1,1]]]){
    update(3,mask,false,-23,false,0);
    assert.deepEqual(bells(),expected);
    assert.equal(note.visible,false);
  }
  update(5.37,7,false,-30,false,25,2,5);
  assert.deepEqual(bells(),[0,-1]);
  assert.ok(note.visible&&note.position.x<25&&note.position.x>7);
  update(6.8,7,false,-30,false,25,2,5);
  assert.deepEqual(bells(),[0,-1,1]);
  assert.equal(note.visible,false);
  update(0,7,true,-30,false,25,2,5);
  assert.deepEqual(bells(),[0,-1,1]);
  assert.ok(!note.visible);
  for(const b of root.getObjectsByProperty('name','Singing bell'))assert.equal(b.rotation.z,0);
});

test('all decorative inlays exactly cover a single clipped walking surface',()=>{
  for(const {w,d,index,name,type} of yard.decks){
    if(type!=='court')continue;
    const p=yardFloor(index,w,d).geometry.attributes.position;
    let area=0;
    for(let i=0;i<p.count;i+=3){
      if(p.getY(i)||p.getY(i+1)||p.getY(i+2))continue;
      const x=p.getX(i),z=p.getZ(i);
      const cross=(p.getZ(i+1)-z)*(p.getX(i+2)-x)-(p.getZ(i+2)-z)*(p.getX(i+1)-x);
      assert.ok(cross>=-1e-6,name);
      area+=cross*.5;
    }
    assert.ok(Math.abs(area-(w*d-2*.62**2))<.001,name);
  }
});

test('the glacier trio uses the cold primaries for body, limbs and face with no pink pupils',()=>{
  for(const kind of ['saw','bunker','die']){
    const colors=new Set(),attr=makeStandby(kind,'frost').root.geometry.attributes.color;
    const swatch=new Color();
    for(let i=0;i<attr.count;i++)colors.add(swatch.fromBufferAttribute(attr,i).getHex());
    for(const hex of [0xf52b45,0x2057ef,0xffe632,0x100e20])assert.ok(colors.has(hex),kind);
    assert.ok(!colors.has(0xff0a83)&&!colors.has(0xffdf08),kind);
  }
});
