import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Fight,POP,STEP} from '../src/combat/fight.js';
import {catchIn} from '../src/core/timing.js';
import {makeActor} from '../src/render/cast.js';

const wait={x:0,z:0};
function advance(f,until,input=wait){
  for(let i=0;i<5/STEP;i++){
    if(until())return;
    f.step(input);
  }
  assert.fail('Bomb Roller did not reach '+until);
}
function setup(){
  const events=[];
  const f=new Fight(()=>{},'bomb');
  f.emit=e=>events.push({type:e.type,t:f.time});
  const [a]=f.foes;
  advance(f,()=>a.locked);
  return {f,a,h:f.hero,events};
}

test('Bomb Roller swells three times, then pops once in a stationary circle',()=>{
  const {f,a,h,events}=setup();
  const x=a.x,z=a.z;
  advance(f,()=>a.phase==='recover');
  assert.equal(a.x,x);
  assert.equal(a.z,z);
  assert.equal(h.phase,'stun');
  const beats=events.filter(e=>['bombWind','swell','scramble','pop'].includes(e.type));
  assert.deepEqual(beats.map(e=>e.type),['bombWind','swell','scramble','pop']);
  for(let i=1;i<4;i++)assert.ok(Math.abs(beats[i].t-beats[i-1].t-POP.wind/3)<2*STEP);
});

test('Catch the pop or leave a bully inside for a bank',()=>{
  for(const parry of [true,false]){
    const {f,a,h}=setup();
    const [victim]=new Fight(()=>{},'mimic').foes;
    Object.assign(victim,{phase:'idle',duration:10,speed:0,x:a.x-3,z:a.z,y:0});
    f.foes.push(victim);
    if(parry){
      advance(f,()=>catchIn(f)<.105);
      f.step({...wait,parry:true});
    }
    advance(f,()=>a.mode==='pop',parry?wait:{x:1,z:0});
    assert.equal(f.bank,1);
    assert.equal(victim.hp,victim.max-3);
    assert.equal(h.phase==='stun',false);
    assert.equal(h.chord,Number(parry));
    assert.equal(a.phase,parry?'stun':'recover');
  }
});

test('An interrupted countdown goes silent',()=>{
  const {f,a,events}=setup();
  advance(f,()=>a.p>.72);
  f.damage(a,3,{x:-1,z:0},'BANK!');
  advance(f,()=>a.phase==='idle');
  assert.equal(events.some(e=>e.type==='scramble'),true);
  assert.equal(events.some(e=>e.type==='pop'||e.type==='hurt'),false);
});

test('The boots run clear on beat three and come back for the next round',()=>{
  const {root,pose}=makeActor('bomb');
  const boots=['leftBoot','rightBoot'].map(k=>root.getObjectByName(k));
  const pt=new Vector3();
  for(const swing of [-1,1]){
    for(const [time,phase,p,fled] of [[1,'wind',.65,false],[1.45,'wind',.999,true],[2.5,'recover',.96,false]]){
      const yaw=1.62*swing;
      root.rotation.y=yaw;
      pose({time,phase,p,yaw,swing,mode:phase==='wind'?'bomb':'pop'});
      for(const boot of boots){
        const x=boot.getWorldPosition(pt).x;
        assert.ok(fled?x*swing>POP.r+.56:Math.abs(x)<.76);
      }
    }
  }
});
