import test from 'node:test';
import assert from 'node:assert/strict';
import {Color,Scene,Vector3} from 'three';
import {City} from '../src/world/city.js';
import {Song,finale} from '../src/world/song.js';
import {CityView} from '../src/render/cityView.js';
import {makeRecital} from '../src/render/islesStage.js';
import {JAB,HOOK,KO,ECHO} from '../src/combat/fight.js';
import {voiceColors,goldNote} from '../src/core/palette.js';
import {makeIslands} from '../src/render/islands.js';
import {yardFloor} from '../src/render/yardFloor.js';
import {yard} from '../src/world/yard.js';
import {makeStandby} from '../src/render/cast.js';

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
  for(const {w,d,index,name,type,concert} of [...yard.decks,{...yard.last,concert:true}]){
    if(type!=='court')continue;
    const p=yardFloor(index,w,d,concert).geometry.attributes.position;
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


test('the three instruments change in place on rescue, map and retry',()=>{
  const {root,update}=makeIslands();
  const parts=['Shell pipes','Crystal harp','Lava horns'].map(name=>root.getObjectByName(name));
  const bound=parts.map(m=>m.geometry),heights=parts.map(m=>m.scale.y);
  for(const mask of [1,3,7,0,5]){
    update(4,mask,false,-24,false,0);
    parts.forEach((m,i)=>{
      assert.equal(m.geometry!==bound[i],!!(mask&(1<<i)),m.name);
      assert.equal(m.visible,true);
    });
  }
  update(5.13,7,false,-27,false,-23,1,5);
  assert.ok(parts[1].scale.y>heights[1]);
  update(5.13,7,true,-27,true,-23,1,5);
  assert.deepEqual(parts.map(m=>m.scale.y),heights);
  assert.ok(parts.every(m=>!m.visible));
  update(0,0,false,0,false,0);
  parts.forEach((m,i)=>assert.equal(m.geometry,bound[i]));
});

test('the pipes answer attacks and the keys answer catches, with a stationary reduced motion option',()=>{
  const group=makeRecital(),pipes=group.getObjectByName('Echo pipes'),keys=group.getObjectByName('Answering keys');
  const boss={kind:'bruiser',phase:'idle',p:0},f={foes:[boss],time:5,hero:{x:0,catchAt:-Infinity}};
  group.play(f,1,false);
  const base=pipes.instanceMatrix.array.slice();
  for(const [phase,q] of [['jab',JAB.start],['hook',HOOK.start],['flat',.15],['spin',0],['die',KO.split],['roar',.67]]){
    boss.phase=phase;boss.p=q+.16;
    group.play(f,1,false);
    assert.ok(pipes.instanceMatrix.array.some((h,i)=>i%16===5&&h>base[i]),phase);
    group.play(f,1,true);
    assert.deepEqual(pipes.instanceMatrix.array,base);
  }
  boss.phase='jab';boss.p=JAB.start-.001;
  group.play(f,1,false);
  assert.deepEqual(pipes.instanceMatrix.array,base);
  const idle=keys.instanceMatrix.array.slice();
  f.hero.catchAt=f.time-.08;f.hero.catchX=8;
  group.play(f,1,false);
  const reaction=i=>keys.instanceMatrix.array[16*i+13]-idle[16*i+13];
  assert.ok(reaction(20)>.15&&reaction(0)===0);
  group.play(f,1,true);
  const still=keys.instanceMatrix.array.slice();
  f.time+=.52;
  group.play(f,1,true);
  assert.deepEqual(keys.instanceMatrix.array,still);
});

test('the concert transforms only Crown Peak and restores the songbook on restart',()=>{
  const scene=new Scene(),view=new CityView(scene),isles=new City(()=>{},0,0,0,false,true);
  view.update(isles,false,false);
  const book=scene.getObjectByName('Star songbook'),street=book.geometry;
  const duel=new Song(()=>{},finale);
  duel.short=true;
  view.update(duel,false,false);
  assert.notEqual(book.geometry,street);
  assert.equal(view.recital.visible,true);
  assert.equal(view.rim.visible,false);
  view.update(isles,false,false);
  assert.equal(book.geometry,street);
  assert.equal(view.recital.visible,false);
  view.update(new Song(()=>{},finale),false,false);
  assert.equal(view.recital.visible,false);
  assert.equal(view.rim.visible,true);
  assert.equal(view.tide.visible,false);
});


test('Fury opens the hall until knockout, with a stone for each of the three voices',()=>{
  const stage=makeRecital(),pipes=stage.getObjectByName('Echo pipes');
  const sky=stage.getObjectByName('Last sunset'),crown=stage.getObjectByName('Three voices');
  const boss={kind:'bruiser',phase:'idle',p:0},f={foes:[boss],time:8,hero:{x:0,catchAt:-Infinity}};
  const play=(phase,p,reduce=false)=>{
    Object.assign(boss,{phase,p});
    stage.play(f,1,reduce);
  };
  const inner=()=>Math.abs(pipes.instanceMatrix.array[12]);
  const stones=()=>{
    const {color}=crown.geometry.attributes,colors=new Set(),swatch=new Color();
    for(let i=0;i<color.count;i++)colors.add(swatch.fromBufferAttribute(color,i).getHex());
    return [1,0,2].filter(i=>colors.has(voiceColors[i]));
  };
  play('idle',0);
  const home=inner();
  assert.ok(!sky.visible&&!crown.visible);
  boss.enraged=true;
  play('roar',.42);
  const rising=inner();
  play('spin',.44);
  const full=inner(),sunset=sky.geometry.attributes.color.array.slice();
  assert.ok(home<rising&&rising<full);
  assert.ok(crown.visible&&sky.visible);
  assert.deepEqual(stones(),[]);
  for(let i=1;i<=ECHO.beats;i++){
    f.crownEcho={phase:'cue',beat:i,at:8};
    f.time=8+ECHO.cue*(i-.5)/ECHO.beats;
    play('recover',i*.18);
    assert.deepEqual(stones(),[1,0,2].slice(0,i));
  }
  f.crownEcho.phase='ring';
  play('recover',.9);
  assert.deepEqual(stones(),[1,0,2]);
  f.crownEcho=null;
  play('idle',0);
  assert.deepEqual(stones(),[]);
  assert.equal(inner(),full);
  assert.ok(crown.visible);
  play('die',KO.land);
  assert.ok(!crown.visible&&sky.visible);
  assert.notDeepEqual(sky.geometry.attributes.color.array,sunset);
  play('roar',.1,true);
  const reduced=pipes.instanceMatrix.array.slice();
  play('spin',.64,true);
  assert.deepEqual(pipes.instanceMatrix.array,reduced);
  boss.enraged=false;
  play('enter',0);
  assert.ok(!sky.visible&&!crown.visible);
  assert.equal(inner(),home);
});

test('the triangle replaces the captive on Crown Peak and the singers leave for the concert',()=>{
  const scene=new Scene(),view=new CityView(scene);
  const events=[],f=new City(e=>events.push(e.type),7,0,finale,true,true);
  view.update(f,false,false);
  const instrument=()=>scene.getObjectByName('The Bruiser’s triangle');
  const dormant=instrument().geometry;
  assert.ok(dormant&&!f.bell);
  f.tune(finale);f.guide();
  view.update(f,false,false);
  const active=instrument();
  assert.notEqual(active.geometry,dormant);
  assert.equal(f.bell.index,finale);
  const book=scene.getObjectByName('Star songbook'),paint=book.geometry.attributes.color.array.slice();
  f.ring();f.ring();
  assert.equal(events.filter(e=>e==='triangle').length,1);
  const bells=scene.getObjectsByProperty('name','Singing bell');
  assert.equal(bells.length,3);
  f.approach=.17;view.update(f,false,false);
  assert.ok(active.visible&&bells.every(m=>!m.visible));
  assert.notDeepEqual(book.geometry.attributes.color.array,paint);
  f.approach=.43;view.update(f,false,false);
  assert.ok(!active.visible);
  const retry=new City(undefined,7,0,finale,true,true);
  view.update(retry,false,true);
  assert.equal(instrument().geometry,dormant);
  assert.deepEqual(book.geometry.attributes.color.array,paint);
  assert.ok(bells.every(m=>m.visible));
});

test('the concert changes from moonlight to sunset and restores the moon on retry',()=>{
  const stage=makeRecital(),moon=stage.getObjectByName('Before dawn');
  const boss={kind:'bruiser',phase:'idle',p:0},f={foes:[boss],time:1,hero:{x:0,catchAt:-Infinity}};
  stage.play(f,1,false);
  const night=moon.geometry.attributes.color.array.slice();
  assert.ok(moon.visible);
  boss.enraged=true;
  stage.play(f,1,false);
  assert.ok(!moon.visible);
  boss.enraged=false;
  stage.play(f,1,true);
  assert.ok(moon.visible);
  assert.deepEqual(moon.geometry.attributes.color.array,night);
});

test('the airborne note departs from the raised stand and carries only its own earned color',()=>{
  const scene=new Scene(),view=new CityView(scene);
  for(const gold of [true,false])for(const i of [0,1,2]){
    const prior=7^(1<<i);
    const f=new City(undefined,prior,0,i,true,true);
    f.short={golden:prior};f.time=5;
    const p=yard.decks[i];
    const h=f.hero;
    Object.assign(h,{x:p.bx,z:p.bz+.4,y:.67,riposte:gold?1:0});
    f.tune(i);f.guide();
    view.update(f,false,false);
    const clasp=()=>scene.getObjectsByProperty('name','Broken clasp').filter(m=>m.visible);
    assert.equal(clasp().length,2);
    f.time+=.13;
    view.update(f,false,false);
    assert.equal(view.tagged.charged,gold);
    const stand=view.tagged.m;
    const start=stand.localToWorld(new Vector3(0,2.13,.12));
    f.ring(gold);
    view.update(f,false,false);
    const note=scene.getObjectByName('Returning voice');
    assert.ok(note.visible);
    assert.ok(note.getWorldPosition(new Vector3()).distanceTo(start)<1e-5);
    const color=new Color(),attr=note.geometry.attributes.color;
    const paint=new Set();
    for(let j=0;j<attr.count;j++)paint.add(color.fromBufferAttribute(attr,j).getHex());
    assert.equal(paint.has(goldNote),gold);
    if(!gold)assert.ok(paint.has(voiceColors[i]));
    h.x+=4;h.z-=5;h.y=0;
    view.update(f,false,false);
    assert.ok(note.getWorldPosition(new Vector3()).distanceTo(start)<1e-5);
    f.time+=.4;
    view.update(f,false,false);
    assert.equal(clasp().length,0);
    assert.ok(note.getWorldPosition(new Vector3()).z<start.z);
    view.update(f,false,true);
    assert.ok(!note.visible);
  }
});

test('the cage stays solid while waiting for input and opening it never leaves debris on retry',()=>{
  const scene=new Scene(),view=new CityView(scene);
  const f=new City(undefined,0,0,0,false,true);
  f.time=50;
  view.update(f,false,false);
  assert.ok(view.tagged.intro);
  assert.equal(view.tagged.id,0);
  f.step({x:0,z:-1});
  view.update(f,false,false);
  assert.ok(view.tagged.intro);
  f.time+=1;
  view.update(f,false,false);
  assert.equal(view.tagged,null);
  f.tune(0);
  view.update(f,false,false);
  const count=()=>scene.getObjectsByProperty('name','Broken clasp').filter(m=>m.visible).length;
  assert.equal(count(),2);
  view.update(f,true,false);
  assert.equal(count(),0);
  view.update(f,false,true);
  assert.equal(count(),0);
  view.update(new City(undefined,0,0,0,false,true),false,false);
  assert.equal(count(),0);
});
