// The three points on the gate return on the Bruiser's downbeat. Draw the
// emblem as mirrored strokes so the same two halves can fly apart on defeat.
// All strokes share the existing court-marking batch, in both cameras.
import {classic,ivory} from './palette.js';

const {sin,cos,PI,min,max}=Math;
const clamp=t=>min(1,max(0,t));
const ease=t=>(t=clamp(t),t*t*(3-2*t));
const sides=[-1,1];
const ink=0x321737,amber=0xffad32;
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
