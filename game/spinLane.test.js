import test from 'node:test';
import assert from 'node:assert/strict';
import {View} from './view.js';

const radius=2.21;
const length=11.16;
const close=(a,b)=>Math.abs(a-b)<1e-8;

// Capture the paint commands in lane coordinates, without a WebGL context.
function paint(yaw,travel,time=0,reduce=false){
  const view=Object.create(View.prototype);
  const u=Math.sin(yaw),v=Math.cos(yaw);
  const strips=[],caps=[],arrows=[];
  view.reduce=reduce;
  view.floor={
    strip(x,z,w,d,a,c,alpha=1){strips.push({along:x*u+z*v,w,d,c,alpha})},
    arc(x,z,r,w,c,alpha){caps.push({along:x*u+z*v,r,w,c,alpha})},
    arrow(x,z){arrows.push(x*u+z*v)}
  };
  const options=travel?{from:{x:0,z:0}}:{};
  view.lane(u*travel,v*travel,yaw,length-travel,radius,true,1,time,options);
  return {strips,caps,arrows};
}

test('the live Crown spin keeps the locked rail and far cap while consuming the lane',()=>{
  for(const yaw of [-Math.PI/2,.63,2.73]){
    const lock=paint(yaw,0);
    for(const travel of [.03,3.9,length-.19]){
      const {strips,caps,arrows}=paint(yaw,travel);
      const paintStyle=list=>list.map(({w,c,alpha})=>[w,c,alpha]);
      assert.deepEqual(paintStyle(strips),paintStyle(lock.strips));
      const far=m=>close(m.along,length);
      assert.deepEqual(paintStyle(caps.filter(far)),paintStyle(lock.caps.filter(far)));
      // The moving disk closes the near end, so only its fill remains.
      assert.ok(caps.some(far)&&caps.every(m=>m.r<=radius&&
        (far(m)||close(m.along,travel)&&m.w===radius)));
      assert.ok(strips.every(s=>close(s.along-s.d/2,travel)&&close(s.along+s.d/2,length)));
      assert.ok(arrows.every(at=>at>travel+radius&&at<length));
    }
  }
});

test('a reduced-motion spin overtakes stationary chevrons without dragging them',()=>{
  const start=paint(.42,0,0,true).arrows;
  const live=paint(.42,2.88,.32,true).arrows;
  assert.ok(live.length&&live.length<start.length);
  assert.ok(live.every(at=>start.some(mark=>close(mark,at))));
});
