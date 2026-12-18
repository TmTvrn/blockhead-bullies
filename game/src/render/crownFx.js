// The three points on the gate return on the Bruiser's downbeat. Draw the
// emblem as mirrored strokes so the same two halves can fly apart on defeat.
// All strokes share the existing court-marking batch, in both cameras.
import {classic,ivory} from '../core/palette.js';
import {Vector3} from 'three';
import {JAB,HOOK} from '../combat/fight.js';
import {clamp01 as clamp,ease} from '../core/math.js';

const {sin,cos,PI,min,max}=Math;
const sides=[-1,1];
const ink=0x321737,amber=0xffad32;
const cameraAxis=new Vector3(),tip=new Vector3(),origin=new Vector3();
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

// The floor still shows the whole contact disk and the same lock clock.
// Run the jab arrows down either side so Pip can stand on the centerline.
// On the hook both curved arrows travel from the right arm across the body.
export function punchGlint(d,{mode,yaw,p},x,z,r,reduce){
  const move=reduce?0:ease((p-.4)/.6);
  d.arc(x,z,r-.27,.068,classic.gold,.97,PI,2*PI*p);
  const u=sin(yaw),v=cos(yaw);
  for(const side of sides){
    if(mode==='jab'){
      const offset=.91*side,lead=.73+.11*move;
      const cx=x+offset*v,cz=z-offset*u;
      d.strip(cx,cz,.205,2*lead,yaw,ink);
      d.strip(cx,cz,.107,2*lead,yaw,classic.gold);
      d.arrow(cx+lead*u,cz+lead*v,yaw,.8,ink);
      d.arrow(cx+lead*u,cz+lead*v,yaw,.59,ivory);
    }else{
      const angle=yaw+side*1.15-.09-.44*move,span=1.43+.29*move;
      const radius=1.65;
      d.arc(x,z,radius+.125,.25,ink,1,angle,span);
      d.arc(x,z,radius+.064,.128,classic.gold,1,angle,span);
      const cx=x+radius*sin(angle),cz=z+radius*cos(angle);
      d.arrow(cx,cz,angle-PI/2,1.03,ink);
      d.arrow(cx,cz,angle-PI/2,.79,ivory);
    }
  }
}

// Two opposing curved arrows show the spin inside its existing lane.
// Keep the tips on the outer flanks where the two bodies can't hide both.
export function spinArrows(d,a,r,reduce){
  const move=reduce?0:a.phase==='wind'?ease((a.p-.51)/.49)-1:sin(a.p*4*PI);
  const radius=r-.49;
  for(const side of sides){
    const angle=a.yaw+side*PI/2+.37+.34*move;
    d.arc(a.x,a.z,radius+.18,.36,ink,1,angle-1.13,1.13);
    d.arc(a.x,a.z,radius+.082,.164,ivory,1,angle-1.07,1.06);
    const x=a.x+radius*sin(angle),z=a.z+radius*cos(angle);
    d.arrow(x,z,angle+PI/2,.98,ink);
    d.arrow(x,z,angle+PI/2,.7,classic.gold);
  }
}

// Local knuckle positions. The jab snaps onto the centerline by the first
// active frame. The right arm winds in from a wider radius, then sweeps a
// constant distance inside the hook's live edge. The trail uses this too.
export function punchPath(out,jab,p){
  if(jab){
    const t=ease(p/JAB.start);
    return out.set(-1.72*(1-t),2.76-.99*t,-.58+2.71*t);
  }
  // Negative samples continue the same curve up behind the loaded arm.
  const t=ease(p/HOOK.start),angle=2.5-3.7*min(1,p/HOOK.end);
  const radius=HOOK.r-.51+1.83*(1-t);
  return out.set(radius*sin(angle),2.07-.52*t,HOOK.reach+radius*cos(angle));
}

// Release most of the quarter turn on the first few active frames.
// Motion and the glove ribbons share this curve, including on a replay.
export const uncoil=p=>.68*ease(p/.043)+.32*ease(p/.18);

// Anchor the ribbon to the posed glove even when the arena camera turns.
// Reconstruct its short sweep from attack progress, so a pause, replay or
// frame skip never leaves a streak from a previous punch on the screen.
export function gloveSweep(d,a,root,camera,path,reduce,crown=false){
  if(reduce||a.deflected)return;
  const {phase,mode,p,yaw}=a;
  const spin=phase==='spin',wind=phase==='wind'&&a.locked;
  if(!spin&&phase!=='jab'&&phase!=='hook'&&!(wind&&(mode==='jab'||mode==='hook')))return;
  const jab=mode==='jab';
  const strength=wind?1:spin?ease(p/(crown?.025:.13))*(1-ease((p-.84)/.16)):
    jab?ease(p/.08)*(1-ease((p-.28)/(JAB.end-.28))):1-ease((p-.61)/(HOOK.end-.61));
  if(!strength)return;
  camera.getWorldDirection(cameraAxis);
  for(const side of sides){
    if(!spin&&side!==(jab?-1:1))continue;
    const glove=root.getObjectByName(side<0?'jabGlove':'hookGlove');
    if(!glove)continue;
    glove.getWorldPosition(tip);
    if(wind&&jab){
      // Two parallel speed lines behind the jab. The hook already
      // describes its crescent as the shoulder draws back.
      const gap=1.06+.28*(1-p);
      for(const dir of sides){
        const h=gap+.11*dir,x=tip.x+.23*dir-.19*h,y=tip.y+.78*h,z=tip.z-.63*h;
        const length=.73+.19*dir;
        d.fleck(x,y,z,-.19,.19,length,ink);
        d.fleck(x,y,z,-.19,.104,length-.1,classic.gold);
      }
      return;
    }
    const dx=tip.x-root.position.x,dz=tip.z-root.position.z;
    const twist=crown&&spin?1.594*(uncoil(p)-uncoil(p-.088)):0;
    const reach=spin?min(2.12,twist+(a.enraged?8:6)*PI*(ease(p)-ease(p-.088))):0;
    const t=wind?0:p;
    const u=sin(yaw),v=cos(yaw);
    if(!spin)punchPath(origin,jab,jab?JAB.start:t);
    for(let i=0;i<path.length;i++){
      const back=1-i/(path.length-1);
      if(spin){
        const angle=-reach*back,s=sin(angle),c=cos(angle);
        path[i].set(root.position.x+dx*c+dz*s,tip.y-.28*side*back,
          root.position.z+dz*c-dx*s);
      }else{
        const q=path[i];
        if(jab)punchPath(q,true,0).sub(origin).multiplyScalar(back);
        else punchPath(q,false,t-.247*back).sub(origin);
        q.set(tip.x+q.x*v+q.z*u,tip.y+q.y,tip.z-q.x*u+q.z*v);
      }
    }
    const width=(spin?.19:wind?.15:.22)*strength;
    d.streak(cameraAxis,width,ink,.84*strength,true);
    d.streak(cameraAxis,.76*width,classic.gold,strength,true);
    d.streak(cameraAxis,.32*width,ivory,strength,true);
  }
}
