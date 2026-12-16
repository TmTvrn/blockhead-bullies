// Prop Imp. The warning, flight and catch cue all use one circular skating
// lane. Only the two boots touch the ground, so the whole pass is jumpable.
const {PI,sin,cos,hypot,atan2,acos,min,max,abs}=Math, turn=2*PI;
const limit=(n,b)=>max(-b,min(n,b));
export const SKATE={boot:.94,lap:1.44,lock:.63};

export function planOrbit(a,h){
  const q=a.orbit??={};
  const d=hypot(a.x-h.x,a.z-h.z);
  // A tighter loop catches a player tucked into a corner without driving
  // the Imp through the walls. Keep a safe hole even on the smallest lap.
  const corner=hypot(10-h.r-abs(h.x),6-h.r-abs(h.z));
  const r=q.r=min(3.55,2.57+corner,max(2.52,d/2));
  const w=10-a.r-r,b=6-a.r-r;
  const x=h.x-r*sin(a.yaw),z=h.z-r*cos(a.yaw);
  q.x=limit(x,w);q.z=limit(z,b);
  // If a rail pushed the centre onto Pip, move the centre inwards on
  // that axis until the boots will just skirt the original marker.
  const gap=hypot(q.x-h.x,q.z-h.z);
  if(gap>r+.68){
    // On parallel approaches against a wall, slide the ring along that
    // wall until the boots can reach Pip. Stay inside both bounds.
    const nx=limit(h.x,w),nz=limit(h.z,b),near=hypot(nx-h.x,nz-h.z);
    const t=near>=r+.68?0:(r+.68-near)/(gap-near);
    q.x=nx+(q.x-nx)*t;q.z=nz+(q.z-nz)*t;
  }else if(gap<r-.01){
    const dz=Math.sqrt(r*r-(q.x-h.x)**2);
    const zIn=h.z-Math.sign(h.z||1)*dz;
    if(abs(z-q.z)>abs(x-q.x)&&abs(zIn)<=b)q.z=zIn;
    else{
      const dx=Math.sqrt(r*r-(q.z-h.z)**2);
      const side=Math.sign(q.x-h.x)||1;
      q.x=h.x+(abs(h.x+side*dx)<=w?side:-side)*dx;
    }
  }
  const target=atan2(h.x-q.x,h.z-q.z);
  const angle=atan2(a.x-q.x,a.z-q.z)-target;
  const side=atan2(sin(angle),cos(angle));
  q.dir=a.swing=a.cycle%2?1:-1;
  q.start=target+(Math.sign(side)||q.dir)*max(abs(side),1.17);
  q.fromX=a.x;q.fromZ=a.z;q.fromYaw=a.yaw;
}

export function bankIntoOrbit(a){
  const q=a.orbit;
  const t=min(1,(1-(1-a.p)*a.duration/a.lockTime)/.84);
  const ease=t*t*(3-2*t);
  a.x=q.fromX+(q.x+sin(q.start)*q.r-q.fromX)*ease;
  a.z=q.fromZ+(q.z+cos(q.start)*q.r-q.fromZ)*ease;
  const delta=q.start+q.dir*PI/2-q.fromYaw;
  a.yaw=q.fromYaw+atan2(sin(delta),cos(delta))*ease;
}

export function skate(f,a){
  const q=a.orbit,angle=q.start+q.dir*turn*a.p;
  a.x=q.x+q.r*sin(angle);a.z=q.z+q.r*cos(angle);
  a.yaw=angle+q.dir*PI/2;
  f.contact(a,a,SKATE.boot,true);
  if(a.phase==='strike'&&a.p===1)f.event('land',a,'',.62);
}

export function skateIn(a,h){
  const q=a.orbit,dx=h.x-q.x,dz=h.z-q.z,d=hypot(dx,dz),reach=SKATE.boot+h.r;
  if(abs(d-q.r)>reach||a.contacts.has(h))return Infinity;
  const wind=a.phase==='wind',p=wind?0:a.p;
  const angle=atan2(dx,dz)-q.start-q.dir*turn*p;
  const ahead=(q.dir*angle%turn+turn)%turn;
  const half=acos(limit((d*d+q.r*q.r-reach*reach)/(2*d*q.r),1));
  // A hit at the seam can be just behind the current centre of the boots.
  const arc=ahead>turn-half?0:max(0,ahead-half);
  if(arc>turn*(1-p))return Infinity;
  return (wind?(1-a.p)*a.duration:0)+arc*SKATE.lap/turn;
}
