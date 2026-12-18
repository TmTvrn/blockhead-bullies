import test from 'node:test';
import assert from 'node:assert/strict';
import {STEP} from '../src/combat/fight.js';
import {City,allVoices,blocks,courts,found,count,readVoices,nextStop,available,ready,ground} from '../src/world/city.js';
import {finale} from '../src/world/song.js';

const idle={x:0,z:0};
// Isolate walkable geometry and gate state. The two courseRun simulations
// test both route orders against live machinery and opponents.
function terrain(...args){
  const f=new City(...args);
  f.patrols=[];f.machines=[];
  f.step(idle);
  return f;
}
const run=(f,input,seconds)=>{
  for(let j=0;j<Math.round(seconds/STEP)&&f.status==='live';j++)f.step(input);
};
function walk(f,to){
  const h=f.hero;
  for(let n=0;n<1200;n++){
    const x=to.x-h.x,z=to.z-h.z;
    if(Math.hypot(x,z)<.065)return;
    const r=f.surface;
    const jump=!!r.gap&&!f.air&&Math.abs(h.x-(x*r.dir>0?r.gap.start:r.gap.end))<.55;
    f.step({x:Math.sign(x)*(Math.abs(x)>.043),z:Math.sign(z)*(Math.abs(z)>.043),jump});
  }
  assert.fail('Cannot reach '+[to.x,to.z]+' from '+[h.x,h.z]);
}
function jump(f,x,z){
  f.step({x,z,jump:true});
  while(f.hero.jump>0)f.step({x,z});
}
test('existing progress migrates, including an eastern rescue ahead of its sibling',()=>{
  for(let i=0;i<=finale;i++){
    const m=readVoices(String(i),null);
    assert.equal(nextStop(m),i);assert.equal(count(m),i);
    assert.ok(ready(m,i));
    if(i%4===1){
      assert.ok(available(m,i+1));
      const east=m|(1<<(i+1));
      assert.equal(readVoices(i,east),east);
      assert.equal(nextStop(east),i);
      assert.ok(!available(east,i+2));
    }
  }
  assert.equal(readVoices('24','bad'),allVoices);
  assert.equal(readVoices(25,1<<23),0);
  assert.equal(readVoices(-1,-1),0);
});
test('both branches of every district, all north bridges and finale are reachable on foot in both directions',()=>{
  const f=terrain(()=>{},allVoices,0,0);
  for(const block of blocks){
    walk(f,block.entry);walk(f,block.first);
    for(const s of [-1,1]){
      const piers=block.decks.filter(p=>p.type==='pier'&&Math.sign(p.x)===s);
      const wing=courts[4*block.district+(s<0?1:2)];
      const path=[wing,...piers.reverse(),block.last];
      if(s>0)path.reverse();
      for(const p of path){walk(f,p);assert.equal(f.surface,p);}
      if(s>0)walk(f,block.first);
    }
    const left=courts[4*block.district+1];
    walk(f,left);walk(f,{x:left.x,z:block.back});walk(f,block.last);
  }
  walk(f,courts[24]);assert.equal(f.targetFoe.index,24);
  for(const b of [...blocks].reverse()){
    walk(f,b.last);
    const right=courts[4*b.district+2];
    walk(f,{x:right.x,z:b.back});walk(f,right);walk(f,b.first);walk(f,b.entry);
  }
});
test('each lost record can be recovered once, with straight jumps both ways',()=>{
  for(const b of blocks){
    let pickups=0;
    const wing=4*b.district+(b.side<0?1:2);
    const f=terrain(e=>{if(e.type==='rescue')pickups++;},allVoices,0,wing);
    const [mid,...steps]=b.steps;
    walk(f,mid);walk(f,{x:mid.x-b.side*3.2,z:mid.z});
    for(const [i,p] of steps.entries()){
      const prev=b.steps[i];
      jump(f,Math.sign(p.x-prev.x),Math.sign(p.z-prev.z));
      assert.equal(f.surface,p);assert.equal(f.fall,0);
    }
    run(f,idle,1);
    assert.equal(pickups,1);assert.ok(found(f.records,b.district));
    for(const [i] of steps.entries()){
      const j=steps.length-i-1,prev=b.steps[j],curr=steps[j];
      jump(f,Math.sign(prev.x-curr.x),Math.sign(prev.z-curr.z));
      assert.equal(f.surface,prev);
    }
  }
});
test('a miss restores the takeoff, closed crossings stop walking, no health cost',()=>{
  for(const b of blocks){
    const f=terrain(()=>{},(1<<(b.district*4+3))-1,0,b.last.index);
    run(f,{x:0,z:-1},2);
    assert.equal(f.surface,b.last);assert.ok(!ground(f.hero.x,f.hero.z-1,f.mask));
    const safe=f.hero.z;
    jump(f,0,-1);
    assert.ok(f.fall);
    run(f,idle,.4);
    assert.equal(f.hero.z,safe);assert.equal(f.hero.hp,6);
  }
});
test('the hand rescues in place on all streets and only Midnight opens a battle',()=>{
  for(const p of courts){
    const f=terrain(()=>{},(1<<p.index)-1,0,p.index);
    if(f.surface.type==='entry')run(f,{x:0,z:-1},1.8);
    const z=f.hero.z;
    assert.equal(f.targetFoe?.index,p.index);
    run(f,{...idle,hit:true},.066);
    assert.ok(f.hands.some(h=>h.phase==='out'));
    assert.equal(f.status,'live');
    run(f,idle,1.1);
    if(p.index===finale){
      assert.equal(f.status,'arrived');assert.equal(f.entering,p);
      assert.equal(f.hero.z,p.z+3);
    }else{
      assert.equal(f.status,'live');assert.ok(!f.entering);
      assert.ok(found(f.mask,p.index));assert.equal(f.voices,p.index+1);
      assert.equal(f.checkpoint,p.index);
      assert.ok(Math.abs(z-f.hero.z)<.2);
    }
    assert.ok(f.hands.every(h=>h.phase==='dock'));
  }
  const locked=terrain(()=>{},0,0,1);
  run(locked,{...idle,hit:true},3);
  assert.ok(!locked.targetFoe);assert.equal(locked.status,'live');
});
test('every recovered record opens a permanent shortcut to the north street',()=>{
  for(const b of blocks){
    const {disc}=b;
    const lane=b.roads.find(r=>r.bonus);
    assert.equal(ground(lane.x,lane.z,allVoices),null);
    const f=terrain(()=>{},allVoices,63,b.last.index);
    walk(f,{x:disc.x,z:b.back});walk(f,disc);walk(f,{x:disc.x,z:b.back});
    walk(f,b.last);
    assert.equal(f.surface,b.last);
  }
});
