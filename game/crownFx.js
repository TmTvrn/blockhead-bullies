// The three points on the gate return on the Bruiser's downbeat. Draw the
// emblem as mirrored strokes so the same two halves can fly apart on defeat.
// All strokes share the existing court-marking batch, in both cameras.
import {classic,ivory} from './palette.js';
import {Vector3} from 'three';

const {sin,cos,PI,min,max}=Math;
const clamp=t=>min(1,max(0,t));
const ease=t=>(t=clamp(t),t*t*(3-2*t));
const sides=[-1,1];
const ink=0x321737,amber=0xffad32;
const cameraAxis=new Vector3(),tip=new Vector3();
const points=[[0,0],[.77,0],[1.03,.77],[.45,.42],[0,1.02]];
const edges=points.slice(1).map(([x,y],i)=>{
  const [a,b]=points[i];
  return {u:(x+a)/2,v:(y+b)/2,angle:Math.atan2(x-a,y-b),length:Math.hypot(x-a,y-b)};
});

function crown(d,x,y,z,size,gap,tilt,alpha){
  if(size<=0||alpha<=0)return;
  const c=cos(tilt),s=sin(tilt);
  // Keep the full top point inside the back clipping plane if the final
  // blow happened at the ropes. Preserve screen height while moving it.
  const plane=max(z,-4.78);
  y+=.78*(plane-z);
  for(let layer=0;layer<2;layer++)for(const side of sides){
    const rim=!layer,w=rim?.27:.145;
    for(const e of edges){
      const dx=size*(e.u*c+e.v*s),dy=size*(e.v*c-e.u*s);
      d.fleck(x+side*(gap+dx),y+.78*dy,plane-.63*dy,side*(tilt+e.angle),
        w*size,(e.length+w*.50)*size,rim?ink:e.v===0?amber:classic.gold,alpha);
    }
  }
  if(!gap){
    d.fleck(x,y,plane,PI/4,.37*size,.37*size,ink,alpha);
    d.fleck(x,y,plane,PI/4,.23*size,.23*size,ivory,alpha);
  }
}

export function crownRoar(d,{x,y,z,p},reduce){
  // Settle after the hop, lift with the fists, disappear on the wave.
  const reveal=ease((p-.34)/.14),fall=ease((p-.67)/.15);
  const alpha=reveal*(1-fall);
  if(!alpha)return;
  const lift=reduce?0:ease((p-.48)/.19);
  const size=reduce?1:reveal*(1+.13*lift+.19*fall);
  const height=y+4.29+.18*lift+.36*(reduce?0:fall);
  crown(d,x,height,z-.44,size,0,0,alpha);
  if(reduce)return;
  for(const side of sides)for(let i=0;i<3;i++){
    const t=clamp((p-.39-.035*i)/.36);
    if(!t||t>=1)continue;
    const r=1.24+1.35*t,angle=.78+.417*i;
    const h=r*cos(angle),w=sin(PI*t);
    d.fleck(x+side*r*sin(angle),height+.78*h,z-.44-.63*h,
      side*angle,.119*w,.69*w,i%2?classic.gold:ivory,alpha);
  }
}

export function breakCrown(d,x,y,z,release){
  const t=clamp(release/.94);
  if(t===1)return;
  // At the rails, deflect the two halves back into the ring together.
  const spread=2.65*t*(2-t),size=1.08-.32*t;
  const limit=10-spread-1.53*size;
  crown(d,max(-limit,min(limit,x)),y+3.82-2.97*t*t+5.46*t*(1-t),z,
    size,spread,1.46*t,1-ease((t-.65)/.35));
}

// Anchor the ribbon to the posed glove even when the arena camera turns.
// Reconstruct its short sweep from attack progress, so a pause, replay or
// frame skip never leaves a streak from a previous punch on the screen.
export function gloveSweep(d,a,root,camera,path,reduce){
  if(reduce||a.deflected)return;
  const {phase,mode,p,yaw}=a;
  const spin=phase==='spin',wind=phase==='wind'&&a.locked;
  if(!spin&&phase!=='jab'&&phase!=='hook'&&!(wind&&(mode==='jab'||mode==='hook')))return;
  const jab=mode==='jab';
  const strength=wind?1:spin?ease(p/.13)*(1-ease((p-.84)/.16)):
    jab?ease(p/.14)*(1-ease((p-.28)/.21)):ease(p/.23)*(1-ease((p-.61)/.14));
  if(!strength)return;
  camera.getWorldDirection(cameraAxis);
  for(const side of sides){
    if(!spin&&side!==(jab?-1:1))continue;
    root.getObjectByName(side<0?'jabGlove':'hookGlove').getWorldPosition(tip);
    if(wind){
      // Tightening ticks call out which glove will fire. Keep them aloft,
      // clear of the floor countdown and the hero's two catch diamonds.
      const gap=.78+.41*(1-p);
      for(const dir of [-1,1]){
        const x=tip.x+.33*dir*gap,y=tip.y+.74*gap,z=tip.z-.59*gap;
        d.fleck(x,y,z,.34*dir,.16,.51,ink);
        d.fleck(x,y,z,.34*dir,.086,.42,classic.gold);
      }
      return;
    }
    const dx=tip.x-root.position.x,dz=tip.z-root.position.z;
    const reach=spin?min(2.12,(a.enraged?8:6)*PI*(ease(p)-ease(p-.088))):0;
    for(let i=0;i<path.length;i++){
      const u=1-i/(path.length-1);
      if(spin){
        const angle=-reach*u,s=sin(angle),c=cos(angle);
        path[i].set(root.position.x+dx*c+dz*s,tip.y-.28*side*u,
          root.position.z+dz*c-dx*s);
      }else{
        const back=(jab?2.58:1.02)*u,across=(jab?-1.32:2.08)*u;
        path[i].set(tip.x+across*cos(yaw)-back*sin(yaw),tip.y+.42*u,
          tip.z-across*sin(yaw)-back*cos(yaw));
      }
    }
    const width=(spin?.19:.22)*strength;
    d.streak(cameraAxis,width,ink,.84*strength,true);
    d.streak(cameraAxis,.76*width,classic.gold,strength,true);
    d.streak(cameraAxis,.32*width,ivory,strength,true);
  }
}
