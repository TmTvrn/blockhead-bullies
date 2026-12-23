// Fan by the cheek, hand on the hip. Everything else has to wait.
import {mix} from '../../../core/math.js';
import {sin} from '../../kit/curves.js';

export const REST={open:1,sway:.07,roll:.03,fanAt:[-1.02,.22,.36],fanRot:[-.1,.35,.42],hand:[.62,-.13,.18],handRot:[0,0,2.7],pole:[1,.15,-.3]};

export const lerp3=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
// Less of everything that shakes, for who asked for it.
export const calm=c=>c.reduce?.25:1;

export function idle(t,p,c,nod){
  const flap=sin(t*5.2)*.1;
  return {...REST,nod,mood:t%3.7<.11?'blink':'idle',sway:.07+.03*sin(t*1.7),squash:.03*sin(t*2.1),
    fanAt:[-1.02+.03*flap,.22+.03*sin(t*2.1),.36],fanRot:[-.1,.35+flap,.42+.35*flap],crownRoll:-.16+.02*sin(t*1.7)};
}
