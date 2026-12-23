// The stolen crown.
import * as T from 'three';
import {blue,gold,red} from '../../../core/palette.js';
import {ink,shape,sharedPaint} from '../../kit/builder.js';
import {PI,half} from '../../kit/curves.js';

// The one every child draws: a band, tall points and a stone in front. Two
// sizes too big for him. The origin sits at the brim, the ink line keeps gold
// off his gold head and the wine floor fills the ring from above.
export const crownShape=()=>shape('king/crown',({box,poly})=>{
  box(ink,0,.02,0,1,.1,1);
  box(gold,0,.19,0,1.08,.26,1.08);
  box(0xa21831,0,.325,0,.86,.02,.86);
  const points=[-.54,.3,-.63,.78,-.27,.5,0,.95,.27,.5,.63,.78,.54,.3];
  for(const d of [-1,1]){
    poly(gold,points,d*.49-.05,.1);
    poly(gold,points,0,.1,d*.49-.05,0,0,half);
    // Red leads, blue is what a follower sees.
    box(ink,0,.22,d*.55,.37,.37,.05,0,0,PI/4);
    box(d>0?red:blue,0,.22,d*.58,.25,.25,.08,0,0,PI/4);
    for(const s of [-1,1])box(d>0?blue:red,s*.38,.18,d*.55,.15,.15,.05);
    box(blue,d*.55,.18,0,.05,.2,.2);
  }
});

export function makeCrown(){
  const crown=new T.Mesh(crownShape(),sharedPaint);
  crown.name='crown';
  return crown;
}
