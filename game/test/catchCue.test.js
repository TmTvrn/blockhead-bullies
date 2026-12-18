import test from 'node:test';
import assert from 'node:assert/strict';
import {Fight,GUARD,STEP} from '../src/combat/fight.js';
import {catchIn} from '../src/core/timing.js';
import {drawCatchDiamonds} from '../src/ui/catchCue.js';

function frame(due,reduce=false){
  const fills=[],boxes=[];
  let paths,strokes=0;
  const ctx={
    beginPath(){paths=[];},
    moveTo(x,y){paths.push([[x,y]]);},
    lineTo(x,y){paths.at(-1).push([x,y]);},
    closePath(){},
    stroke(){strokes++;},
    fill(rule){fills.push({paths,rule,color:this.fillStyle});}
  };
  const view={ctx,reduce,screen:x=>[800+70*x,500]};
  drawCatchDiamonds(view,{x:0,z:0},800,due,(...box)=>boxes.push(box));
  assert.equal(fills.length,2);
  assert.equal(strokes,due<=GUARD?4:2);
  const [x,y,w,h]=boxes[1];
  assert.deepEqual(boxes[0],[1600-x,y,w,h]);
  for(const [i,{paths,rule,color}] of fills.entries()){
    assert.equal(rule,'evenodd');
    assert.equal(color,due<=GUARD?'#57ffe1':'#fff4cf');
    assert.equal(paths.length,due<=GUARD?1:2);
    for(const [px,py] of paths.flat()){
      assert.ok(Math.abs(px-boxes[i][0])+4<=w&&Math.abs(py-y)+4<=h);
    }
  }
  return {x,w,h,fills};
}

test('white diamonds pull apart once, stretch inward and land solid on the guard frame',()=>{
  const start=frame(.419),peak=frame(.32),last=frame(GUARD+.001),open=frame(GUARD);
  assert.ok(start.x<peak.x&&peak.h>peak.w);
  assert.ok(last.x>open.x&&last.w>last.h);
  assert.equal(open.w,open.h);
  let x=peak.x;
  for(let t=.32-STEP;t>GUARD;t-=STEP){
    const next=frame(t);
    assert.ok(next.x<x);
    x=next.x;
  }
  assert.deepEqual(frame(.02),open);
  assert.deepEqual(frame(.32),peak);
});

test('reduced motion keeps both hollow warnings at the guard position',()=>{
  const rest=frame(.419,true);
  assert.deepEqual(frame(.32,true),rest);
  assert.deepEqual(frame(GUARD+.001,true),rest);
  assert.equal(rest.x,frame(GUARD,true).x);
  assert.deepEqual(frame(GUARD,true),frame(GUARD));
});

test('a tap 220 ms after the widest point catches melee and wave attacks, an immediate tap misses',()=>{
  for(const kind of ['bonk','wizard','bruiser'])for(const delay of [0,.22]){
    let last=0,turn=Infinity,pressed=false,hurt=false;
    const f=new Fight(e=>{if(e.type==='hurt')hurt=true;},kind);
    for(let i=0;i<6/STEP&&!hurt&&!f.parries;i++){
      const due=catchIn(f);
      if(turn===Infinity&&due<.42){
        const {x}=frame(due);
        if(x<last)turn=f.time;
        last=x;
      }
      const parry=!pressed&&f.time-turn>=delay;
      if(parry){
        assert.equal(due<=GUARD,delay>0);
        pressed=true;
      }
      f.step({x:0,z:0,parry});
    }
    assert.ok(pressed);
    assert.equal(f.parries,delay?1:0);
    assert.equal(hurt,!delay);
  }
});
