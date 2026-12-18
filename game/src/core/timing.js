// Time to a committed hit at Pip's current position. This is a display
// affordance only. It cannot open the guard or change a contact.
import {rollIn} from '../combat/backbeat.js';
import {snapIn} from '../combat/poles.js';
import {skateIn} from '../combat/rotor.js';
import {KILN} from '../combat/kiln.js';
import {starIn} from '../combat/spellguard.js';
import {dist as distance} from './math.js';
import {STEP,WHEEL_RADIUS,BLADE_RADIUS,BLAST_RADIUS,STAMP,CAST,frostDistance,PINCH,PARADE,SALVO,POP,JAB,HOOK,railDistance,ECHO,RING,ringLimit} from '../combat/fight.js';

const {abs,sin,cos,min,max,hypot,sqrt}=Math;

function pass(h,x,z,u,v,r,speed,seconds){
  const dx=h.x-x,dz=h.z-z,along=dx*u+dz*v,cross=dx*v-dz*u;
  if(abs(cross)>r)return Infinity;
  const half=sqrt(Math.max(0,r*r-cross*cross));
  if(along+half<0||along-half>seconds*speed)return Infinity;
  return max(0,(along-half)/speed);
}
function bladeIn(a,h){
  let next=Infinity;
  for(const b of a.blades){
    if(b.blocked)continue;
    const back=a.p>=.45;
    if(b.contacts.has(h)&&(!back||b.returning))continue;
    const to=back?b.from:b.to;
    const len=distance(b,to),span=distance(b.from,b.to);
    if(span<.001||len<.001)continue;
    const speed=span/(a.duration*.45);
    const hold=back?max(0,.55-a.p)*a.duration:0;
    next=min(next,hold+pass(h,b.x,b.z,(to.x-b.x)/len,(to.z-b.z)/len,BLADE_RADIUS+h.r,speed,len/speed));
  }
  return next;
}
function fromFoe(a,h){
  const k=a.mode,p=a.phase,left=(1-a.p)*a.duration;
  if(k==='poles')return snapIn(a,h);
  const preparing=p==='wind'||p==='bounce';
  if(!a.hp||!a.locked||a.contacts.has(h)&&p!=='bounce')return Infinity;
  if(!preparing&&!['strike','jab','hook','flat','spin'].includes(p))return Infinity;
  // Releasing an attack consumes a whole tick. Fractions of the last
  // windup step cannot advance the strike or turn its cue mint early.
  const windTicks=preparing?Math.ceil(left/STEP):0;
  const wait=windTicks*STEP;
  if(wait>.45)return Infinity;
  if(k==='conductor')return starIn(a,h);
  if(k==='bomb')return distance(h,a)<=POP.r+h.r?left:Infinity;
  if(k==='kiln')return distance(h,a.aim)<=KILN.r+h.r?left+(preparing?KILN.flight:0):Infinity;
  if(k==='pincer'){
    const due=preparing?wait+PINCH.duration*PINCH.beat:(PINCH.beat-a.p)*a.duration;
    return distance(h,a.aim)<=PINCH.r+h.r&&due>0?due:Infinity;
  }
  if(k==='vault'||k==='walker'){
    const radius=k==='walker'?PARADE.r:BLAST_RADIUS,flight=k==='walker'?PARADE.flight:SALVO.flight;
    let hit=Infinity;
    if(!preparing)for(const b of a.shots)
      if(b.launched&&!b.landed&&distance(h,b.aim)<=radius+h.r)hit=min(hit,(1-b.p)*flight);
    return hit;
  }
  if(k==='rotor')return skateIn(a,h);
  if(k==='bunker')return preparing?Infinity:bladeIn(a,h);
  const u=sin(a.yaw),v=cos(a.yaw);
  if(k==='wizard'||k==='gate')return Infinity;
  if(k==='bonk'||k==='drill'||k==='stepper'||k==='flame'||k==='frost'){
    const r=k==='bonk'?1.98:k==='drill'?1.68:k==='stepper'?STAMP.r:k==='flame'?CAST.circle:CAST.cross;
    const d=k==='frost'?frostDistance(a,h):distance(h,a.aim);
    const beat=k==='bonk'?.61:k==='drill'?.755:k==='stepper'?STAMP.beat:CAST.beat;
    const due=preparing?wait+beat*(k==='bonk'?.72:k==='drill'?1.33:.6):(beat-a.p)*a.duration;
    return d<=r+h.r&&due>0?due:Infinity;
  }
  if(k==='wheel'){
    const start=a.path[a.leg],end=a.path[a.leg+1],n=distance(start,end);
    return n<.001?Infinity:wait+pass(h,a.x,a.z,(end.x-start.x)/n,(end.z-start.z)/n,
      WHEEL_RADIUS+h.r,16,distance(a,end)/16);
  }
  if(k==='hook'||k==='jab'){
    const punch=k==='jab'?JAB:HOOK;
    // Release consumes the last windup tick. The glove advances on the
    // next tick and can still reach a recoiling Pip after it goes live.
    let ticks=windTicks,progress=preparing?0:a.p;
    let x=a.x+u*punch.reach,z=a.z+v*punch.reach;
    while((progress+=STEP/punch.duration)<punch.end){
      ticks++;
      if(punch===JAB&&progress<JAB.stop){
        x+=u*JAB.speed*STEP;z+=v*JAB.speed*STEP;
      }
      if(progress<=punch.start)continue;
      if(hypot(h.x-x,h.z-z)<=punch.r+h.r)return ticks*STEP;
      if(punch===HOOK||progress>=JAB.stop)break;
    }
    return Infinity;
  }
  const low=k==='flat'||k==='spin',offset=low?0:.51;
  const speed=k==='saw'?19:k==='mimic'?13:k==='kick'?16:k==='flat'?17:9;
  const span=k==='mimic'?.24:k==='flat'?.85*1.02:preparing?1.24:a.duration;
  const elapsed=preparing?0:a.p*a.duration;
  const delay=k==='flat'?max(0,.15*1.02-elapsed):0;
  let travel=span-elapsed-delay;
  if(low){
    // At the rail the last fixed step checks contacts before folding back.
    // Don't ask for a catch beyond the end of the painted warning lane.
    if(travel<=0)return Infinity;
    const wall=max(0,railDistance(a,u,v,a.r,a.zone));
    travel=min(travel,(Math.floor(wall/(speed*STEP))+1)*STEP);
  }
  return wait+delay+pass(h,a.x+u*offset,a.z+v*offset,u,v,(low?1.65:1.02)+h.r,
    speed,travel);
}
export function catchIn(f){
  if(f.relay)return f.relay.rescued||f.relay.missed?Infinity:f.relay.until;
  const h=f.hero;
  let next=f.backbeat?rollIn(f):f.dangerIn??Infinity;
  for(const a of f.foes){
    if(f.gate?.saw===a&&!f.gate.used&&distance(a,f.gate.entrance)<distance(a,h)-1.53)continue;
    next=min(next,fromFoe(a,h));
  }
  // Near the landing point the catch diamonds must start closing before
  // the third bell. At range they follow the actual arriving edge.
  const e=f.crownEcho;
  if(e?.phase==='cue'){
    const travel=max(0,distance(e,h)-RING.start-RING.edge)/RING.speed;
    next=min(next,e.at+ECHO.cue-f.time+travel);
  }
  for(const w of f.rings)if(!w.passed){
    // The final step still checks contact before removing the ring.
    const step=RING.speed*STEP,remaining=Math.ceil((ringLimit(f)-w.r)/step);
    const gap=distance(w,h)-w.r-RING.edge;
    if(gap<=remaining*step)next=min(next,gap/RING.speed);
  }
  return next;
}
