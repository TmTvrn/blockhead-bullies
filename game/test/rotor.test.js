import test from 'node:test';
import assert from 'node:assert/strict';
import {Fight,STEP,roster} from '../src/combat/fight.js';
import {catchIn} from '../src/core/timing.js';
import {planOrbit,skateIn,SKATE} from '../src/combat/rotor.js';
import {makeActor} from '../src/render/cast.js';

const idle={x:0,z:0};
function advance(f,done,input=()=>idle){
  for(let i=0;i<6/STEP;i++){
    if(done())return;
    f.step(input(f));
  }
  assert.fail('Timed out waiting for '+done);
}

test('Prop Imp keeps the entire loop inside the rails and reaches corner and rail targets',()=>{
  const radius=roster.rotor[2];
  for(const x of [-9.44,-8,-3,0,4,8.75,9.44])for(const z of [-5.44,-4,-1,0,2,4,5.44]){
    const h={x,z,r:.56};
    for(let cycle=0;cycle<16;cycle++){
      const t=cycle*Math.PI/8;
      const a={phase:'strike',p:0,r:radius,cycle,contacts:new Set(),
        x:Math.max(-10+radius,Math.min(10-radius,x-7.5*Math.sin(t))),
        z:Math.max(-6+radius,Math.min(6-radius,z-7.5*Math.cos(t)))};
      a.yaw=Math.atan2(x-a.x,z-a.z);
      planOrbit(a,h);
      const q=a.orbit;
      assert.ok(Math.abs(q.x)+q.r+radius<=10.0001);
      assert.ok(Math.abs(q.z)+q.r+radius<=6.0001);
      assert.ok(q.r>SKATE.boot+h.r);
      assert.ok(skateIn(a,h)<SKATE.lap);
    }
  }
});

test('the moving boots reach the stationary player on cue in both directions',()=>{
  const events=[],f=new Fight(e=>events.push(e.type),'rotor'),a=f.foes[0];
  for(const direction of [1,-1]){
    advance(f,()=>a.phase==='strike');
    const {x,z}=a;
    assert.equal(a.orbit.dir,direction);
    const expected=f.time+catchIn(f);
    advance(f,()=>a.contacts.has(f.hero));
    assert.ok(Math.abs(f.time-expected)<=STEP+.0001);
    assert.equal(catchIn(f),Infinity);
    advance(f,()=>a.phase==='recover');
    assert.ok(Math.hypot(a.x-x,a.z-z)<.001);
  }
  assert.equal(events.filter(e=>e==='hurt').length,2);
});

test('the hole is safe, a jump earns a slip and a parry grounds the Imp',()=>{
  for(const choice of ['hole','jump','parry']){
    const events=[],f=new Fight(e=>events.push(e.type),'rotor'),a=f.foes[0];
    advance(f,()=>a.locked);
    const locked={...a.orbit};
    if(choice==='hole'){
      f.hero.x=locked.x;f.hero.z=locked.z;
      assert.equal(catchIn(f),Infinity);
    }
    advance(f,()=>a.phase==='recover'||a.phase==='stun',()=>({
      ...idle,jump:choice==='jump'&&catchIn(f)<.22,parry:choice==='parry'&&catchIn(f)<.09
    }));
    assert.deepEqual(a.orbit,locked);
    assert.ok(!events.includes('hurt'));
    assert.equal(events.includes('perfect'),choice==='jump');
    assert.equal(events.includes('parry'),choice==='parry');
    assert.equal(a.phase,choice==='parry'?'stun':'recover');
  }
});

test('a low pass can punt another bully only once per loop',()=>{
  const f=new Fight(()=>{},'rotor'),a=f.foes[0];
  advance(f,()=>a.locked);
  const victim=new Fight(()=>{},'mimic').foes[0];
  Object.assign(victim,{x:f.hero.x,z:f.hero.z,phase:'stun',p:0,duration:5});
  f.foes.push(victim);
  f.hero.x=a.orbit.x;f.hero.z=a.orbit.z;
  advance(f,()=>a.phase==='recover');
  assert.equal(f.bank,1);
  assert.equal(victim.hp,victim.max-3);
});

test('Prop Imp keeps a five-piece silhouette and a small triangle budget',()=>{
  const model=makeActor('rotor');
  for(const phase of ['wind','strike','stun','recover']){
    model.pose({phase,p:.74,yaw:-1.4,time:3,travel:30,swing:1});
    model.root.updateMatrixWorld(true);
    let count=0,parts=0;
    model.root.traverseVisible(m=>{
      if(!m.isMesh)return;
      parts++;
      assert.ok(m.matrixWorld.elements.every(Number.isFinite));
      count+=m.geometry.attributes.position.count/3;
    });
    assert.ok(parts<=5&&count<=300);
  }
});
