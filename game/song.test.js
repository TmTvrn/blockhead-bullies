import test from 'node:test';
import assert from 'node:assert/strict';
import {Fight,GUARD,STEP,roster,rounds,advice} from './fight.js';
import {demoInput} from './demo.js';
import {catchIn} from './timing.js';
import {Song,route,finale,validStop} from './song.js';
import {makeActor} from './cast.js';
import {choir} from './audio.js';

const idle={x:0,z:0};
function until(f,predicate,seconds=8,input=()=>idle){
  for(let i=0;i<seconds/STEP;i++){
    if(predicate())return;
    f.step(input(f));
  }
  assert.fail('No '+predicate+' in '+f.title);
}

test('Story and Arcade both include the full Practice roster and tips',()=>{
  const everyone=new Set(Object.keys(roster));
  assert.equal(advice.length,rounds.length);
  assert.deepEqual(new Set(rounds.flatMap(r=>r.slice(1))),everyone);
  assert.deepEqual(new Set(route.flatMap(stop=>stop.packs.flat())),everyone);
});

test('each story route uses real rivals and a playable rescue or finale',()=>{
  let total=0,kos=0;
  assert.equal(finale,24);
  for(const [i,stop] of route.entries()){
    const f=new Song(()=>{},i);
    const names=stop.packs.flat();
    assert.ok(names.every(name=>name in roster));
    assert.equal(names.includes('bruiser'),i===finale);
    let ticks=0,saved=0;
    f.emit=e=>{if(e.type==='rescue')saved++};
    until(f,()=>f.status!=='live',210,()=>{
      ticks++;
      assert.ok(f.foes.length===new Set(f.foes.map(a=>a.kind)).size);
      assert.ok(f.foes.filter(a=>a.hp).length<=3);
      if(f.relay){
        assert.equal(f.foes.length+f.rings.length,0);
        assert.ok(!f.targetFoe&&f.hands.every(b=>b.phase==='dock'));
      }
      return demoInput(f);
    });
    assert.equal(f.status,'win');
    assert.equal(f.kos,names.length);
    assert.equal(saved,i===finale?0:1);
    total+=ticks;kos+=f.kos;
  }
  console.log('Story demo incl. hitstop',Math.round(total*STEP),'seconds,',kos,'rivals');
});

test('invalid saves start safely and a retry resumes its pack with no leftover actors',()=>{
  for(const value of ['',null,'kitty',-1,1.5,25,Infinity])assert.equal(validStop(value),0);
  for(const [i,song] of route.entries()){
    for(const [p,names] of song.packs.entries()){
      let entries=0;
      const f=new Song(e=>{if(e.type==='boss'||e.type==='arrive')entries++},i,p);
      assert.equal(entries,1);
      assert.deepEqual([f.foes[0].kind,...f.pending],names);
      assert.equal(f.pack,p);
      assert.equal(f.hero.hp,f.hero.max);
    }
  }
});

test('a single tap on the first mint cue catches every practice opener',()=>{
  for(const kind of Object.keys(roster)){
    const f=new Fight(()=>{},kind);
    let warnings=0,pressed=false;
    until(f,()=>f.parries>0,10,()=>{
      const left=catchIn(f);
      if(left>GUARD&&left<.42)warnings++;
      const parry=!pressed&&left<=GUARD;
      pressed||=parry;
      return {...idle,parry};
    });
    assert.ok(warnings>0,kind);
    assert.equal(f.hero.phase,'deflect');
    if(kind==='stepper')assert.equal(f.rings.length,0);
  }
});

test('the Stepper aims each boot once and sends a low wave past a missed second stomp',()=>{
  const f=new Fight(()=>{},'stepper');
  until(f,()=>f.foes[0].locked);
  const a=f.foes[0],target={...a.aim};
  f.hero.x=7;
  until(f,()=>a.contacts.size||a.phase==='strike'&&a.p>.4);
  assert.deepEqual(a.aim,target);
  assert.equal(f.rings.length,0);
  until(f,()=>a.stamp.second&&a.locked);
  const second={...a.aim};
  assert.notDeepEqual(second,target);
  f.hero.z-=1;
  until(f,()=>f.rings.length>0);
  assert.deepEqual(a.aim,second);
  assert.equal(f.rings[0].passed,false);
  until(f,()=>f.rings[0]?.passed,3,()=>({...idle,jump:catchIn(f)<.23}));
  assert.ok(f.hero.counter>0);
});

test('Death Roll alternates fire and ice, and a diagonal dodge clears both',()=>{
  for(const stay of [true,false]){
    const f=new Fight(()=>{},'die'),a=f.foes[0];
    for(const mode of ['flame','frost']){
      until(f,()=>a.phase==='wind'&&a.locked);
      assert.equal(a.mode,mode);
      const mark={...a.aim};
      if(!stay){
        f.hero.x+=3;
        f.hero.z-=3;
      }
      until(f,()=>a.phase==='recover');
      assert.deepEqual(a.aim,mark);
      assert.equal(f.hero.inv>0,stay);
    }
  }
});

test('hold fire back to stack catches, heal once and fire a single piercing chord',()=>{
  const f=new Song(()=>{},9),h=f.hero;
  h.hp-=2;
  const labels=[];
  f.emit=e=>{if(e.type==='parry')labels.push(e.label)};
  until(f,()=>f.parries===4,8,()=>({...idle,parry:catchIn(f)<.09}));
  assert.deepEqual(labels,['PARRY!','DUET!','CHORUS!','CHORUS!']);
  assert.equal(h.hp,h.max-1);
  assert.equal(h.chord,3);
  const target=f.foes[0],hp=target.hp;
  until(f,()=>target.hp<hp,1.2,()=>({...idle,hit:true}));
  assert.ok(hp-target.hp>=17);
  assert.equal(h.chord,0);
  assert.equal(h.riposte,0);
});

test('the chorus has one synchronized mono layer and more notes after rescues',()=>{
  const audio={createBuffer:(channels,size,rate)=>{
    assert.equal(channels,1);
    const data=new Float32Array(size);
    return {getChannelData:()=>data,data,rate};
  }};
  const first=choir(audio,1),last=choir(audio,24);
  assert.equal(first.data.length,last.data.length);
  assert.equal(first.data.at(-3000),0);
  assert.notEqual(last.data.at(-3000),0);
  assert.ok(last.data.every(x=>Math.abs(x)<1));
});

test('Pip keeps his small mesh budget and removes the actual departing hand',()=>{
  const model=makeActor('hero');
  let count=0;
  model.root.traverseVisible(m=>{if(m.isMesh)count+=(m.geometry.index||m.geometry.attributes.position).count/3});
  assert.ok(count<=220);
  model.pose({time:1,phase:'fire',p:.66,side:-1,hands:[{phase:'out'},{phase:'dock',age:1}]});
  assert.equal(model.root.getObjectByName('gloveL').visible,false);
  assert.equal(model.root.getObjectByName('gloveR').visible,true);
});
