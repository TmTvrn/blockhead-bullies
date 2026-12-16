// The concert organ has the same tempo as the score. Two downbeats, three
// beats apart. The warm leading edge of the keyboard is the contact line.
// A catch sends both bars home. Stepping clear of one never cancels the next.
const beat=60/111;
export const BAR={lead:2*beat,gap:3*beat,flight:1.6*beat,turn:.36,back:-6,front:6};
export const rollSpeed=(BAR.front-BAR.back)/BAR.flight;
export const rollDuration=BAR.lead+BAR.gap+BAR.flight;
export function rollIn(f){
  const b=f.backbeat;
  if(!b||b.returned||b.passed&&b.row===2)return Infinity;
  const at=b.at+(b.passed?BAR.gap:0);
  return Math.max(0,at-f.time+BAR.lead+(f.hero.z-BAR.back)/rollSpeed);
}

export function startRoll(f,a){
  // Spring to the empty side before conducting. This hop does no
  // damage and the two rows always start from the same back rail.
  f.backbeat={at:f.time,row:1,z:BAR.back,launched:false,passed:false,
    fromX:a.x,fromZ:a.z,yaw:a.yaw,wing:f.hero.x<0?5.68:-5.68};
  f.event('keyLift',a);
}

export function tickRoll(f,a){
  const b=f.backbeat,h=f.hero;
  if(b.returned){
    const p=Math.min(1,(f.time-b.returned)/BAR.turn);
    b.z=b.from+(BAR.back-b.from)*(1-(1-p)**2);
    if(p===1)f.backbeat=null;
    return;
  }
  const t=f.time-b.at;
  if(b.row===1&&t<=beat){
    const u=Math.min(1,t/(beat*.84)),travel=u*u*(3-2*u);
    a.x=b.fromX+(b.wing-b.fromX)*travel;
    a.z=b.fromZ+(-3.27-b.fromZ)*travel;
    a.y=6.24*u*(1-u);
    a.yaw=b.yaw*(1-travel);
    if(!b.landed&&u===1){b.landed=true;f.event('land',a,'',.62)}
  }
  if(t<BAR.lead)return;
  if(!b.launched){
    b.launched=true;
    f.event('keyRush',a,'',b.row);
  }
  b.z=Math.min(BAR.front,BAR.back+(t-BAR.lead)*rollSpeed);
  if(!b.passed&&b.z>=h.z){
    b.passed=true;
    if(f.threat({x:h.x,z:b.z-.6},true)){
      b.returned=f.time;
      b.from=b.z;
      f.event('keyReturn',h);
      return true;
    }
  }
  if(t<BAR.lead+BAR.flight)return;
  if(b.row===2){f.backbeat=null;return}
  b.at+=BAR.gap;
  b.row=2;b.z=BAR.back;b.launched=b.passed=false;
  f.event('keyLift',a);
}
