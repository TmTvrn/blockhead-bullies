// Dash travel, independent of aim, shot recovery and shield animation.
// Integrate the speed ramps analytically so straight taps and held dashes
// land on the same tile. Jump clearance and catch timing stay independent.
export const GLIDE=4.2, RUN=7.6;
const {sin,cos,atan2,min,max,PI}=Math;
const limit=(v,m)=>max(-m,min(m,v));
const bend=PI*4/9;
const lift=.29,brake=.47;
function rampArea(t,length){
  if(t>=length)return t-length*.5;
  if(t<=0)return 0;
  const u=t/length;
  return length*u*u*u*(1-u*.5);
}
function distance(u,start){
  const {initial,peak,duration}=start;
  return duration*(initial*u+(peak-initial)*rampArea(u,lift)-peak*rampArea(u-brake,1-brake));
}
// Take a little speed out of the middle and give it back at toe-off.
// This displacement is zero at either end. Its final derivative is 1.
function stride(u){
  const t=max(0,(u-.38)/.62);
  return .62*t*t*t*(t-1)*(4-3*t);
}
export function launch(h,time,duration,level,strideIn=0){
  // Running into a dash carries some of the previous stride through takeoff.
  const initial=15.6+6.1*strideIn*max(0,cos(h.dashYaw-h.moveYaw));
  const peak=(GLIDE/duration-initial*lift/2)*2/(1+brake-lift);
  h.launch={x:h.x,z:h.z,y:h.y,time,duration,prism:h.glide,yaw:h.dashYaw,initial,peak,
    trail:[{x:h.x,y:h.y+level,z:h.z,yaw:h.dashYaw}],braking:0};
}

export function glideStep(h,elapsed,dt,v,angle){
  const a=h.launch,t=a.duration;
  const u=elapsed/t,end=min(1,(elapsed+dt)/t);
  const turn=atan2(sin(angle-a.yaw),cos(angle-a.yaw));
  const reverse=v&&Math.abs(turn)>=PI*.75;
  if(v&&!reverse&&u>=.05){
    // A gentle initial bank avoids a corner in the trail. A firm push
    // across the stick can carry nearly a quarter turn before touchdown.
    const rate=13.2*min(1,u/.21)*min(1,v*2);
    h.dashYaw+=limit(a.yaw+limit(turn,bend)-h.dashYaw,rate*dt);
  }
  // As thrust dies away, blend the remaining heading into the next
  // stride. Keep the ribbon on the same tangent as the actual travel.
  const toRun=min(1,max(0,(end-.73)/.27));
  const drift=angle-h.dashYaw;
  const yaw=h.dashYaw+(v&&!reverse?atan2(sin(drift),cos(drift))*toRun*toRun*(3-2*toRun):0);
  const braking=reverse?1:1-v;
  a.braking+=limit(braking-a.braking,dt*23);
  const travel=distance(end,a)-distance(u,a);
  // A deliberate reversal trades the last fraction of range for immediate
  // control. Releasing the stick instead coasts to zero on the original line.
  const easeBack=rampArea(end-.64,.36)-rampArea(u-.64,.36);
  const carry=RUN*t*(reverse?easeBack:stride(end)-stride(u))*v;
  const carryYaw=reverse?angle:yaw;
  h.x+=sin(yaw)*travel+sin(carryYaw)*carry;
  h.z+=cos(yaw)*travel+cos(carryYaw)*carry;
  h.moveYaw=yaw;
  return end>=1-1e-9;
}

export function recordTravel(h,level){
  const path=h.launch.trail;
  path.push({x:h.x,y:h.y+level,z:h.z,yaw:h.moveYaw});
}
