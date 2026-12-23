// King Vertex: a pyramid with a cube on top and far too much fist.
import {blue,gold,red} from '../../../core/palette.js';
import {ink,joint} from '../../kit/builder.js';
import {half,max,sides} from '../../kit/curves.js';
import {drawnFace,pair} from '../../kit/limbs.js';
import {makeActing} from './acting.js';
import {crownShape} from './crown.js';
import {fistShape,grabShape} from './hands.js';
import {springGeometry} from './spring.js';

// What only his wife and his bedtime can do to him.
const royal={
  love:[
    ...pair([23,3,43,24,38,36,30,37,23,29,16,37,8,36,3,24]),
    ...pair([23,10,36,24,33,30,29,30,23,23,17,30,13,30,10,24],red,.004),
    [ink,[-30,-12,-18,-10,-6,-17,6,-17,18,-10,30,-12,17,-29,-15,-29]]
  ],
  bawl:[
    ...pair([4,10,20,31,42,20,40,10,22,20,8,3]),
    [ink,[-34,-4,34,-4,42,-46,-42,-46]],
    ...pair([24,-4,13,-4,18,-15],gold,.004),[red,[-26,-43,26,-43,12,-28,-10,-27],.004]
  ],
  meek:[...pair([8,6,8,27,31,27,31,6]),[ink,[-15,-22,15,-22,15,-28,-15,-28]]]
};

export function buildKing(part,body,face){
  // Four triangular flaps meet at one point. Open the same hinges into a sliding net.
  const chest=part(body,({box})=>{
    for(const d of sides){
      box(red,0,0,.779*d,1.864,.175,.31);
      box(red,d*.779,0,0,.31,.175,1.256);
    }
    box(0xa21831,0,-.07,0,1.26,.042,1.26);
  });
  const head=part(chest,({box})=>box(gold,0,0,0,.775,.775,.775),0,.349,0);
  const plain=face(head,.775),bare=head.children.at(-1);
  const mug=drawnFace(head,.775,.395,'king',royal);
  const act=mood=>{
    const own=mood in royal;
    bare.visible=!own;mug.mesh.visible=own;
    if(own)mug.wear(mood);
    else plain(mood);
  };
  head.rotation.order='YXZ';
  const wings=[];
  for(let i=0;i<4;i++){
    const corner=joint(chest);
    corner.rotation.y=i*half;
    wings.push(part(corner,({poly})=>{
      poly(red,[-.929,0,.929,0,0,-2.052],-.049,.098);
    },0,-.049,.914));
  }
  // Ermine is hard to come by on a building site. Hazard tape is not.
  part(chest,({box})=>{
    for(const d of sides){
      box(gold,0,.03,.8*d,2.06,.2,.42);box(gold,.82*d,.03,0,.42,.2,1.3);
      for(let i=-2;i<3;i++){
        box(ink,i*.42,.04,.8*d,.13,.21,.44);
        if(max(i,-i)<2)box(ink,.82*d,.04,i*.42,.44,.21,.13);
      }
    }
  });
  // The cape is his own triangle again, so he keeps his outline from behind,
  // with a crown on it for anyone who has not noticed the one on his head.
  const cape=part(chest,({poly})=>{
    poly(gold,[-1.04,.05,1.04,.05,.34,-1.86,-.34,-1.86],-.04,.08);
    poly(blue,[-.88,-.02,.88,-.02,.26,-1.7,-.26,-1.7],-.055,.11);
    poly(ink,[-.5,-.86,-.56,-.2,-.25,-.42,0,-.12,.25,-.42,.56,-.2,.5,-.86],-.07,.02);
    poly(gold,[-.41,-.78,-.45,-.36,-.22,-.54,0,-.28,.22,-.54,.45,-.36,.41,-.78],-.085,.02);
  },0,.02,-1);
  const crown=part(head,()=>{},0,.38);
  crown.geometry=crownShape();
  crown.name='crown';
  const limbs=sides.map(d=>{
    const shoulder=joint(chest,d*.759,-.281,0);
    // One unit long, the animator sets the length. The arm ends at the wrist
    // joint and the hand turns around it, so it can look at you or down the arm.
    const stem=part(shoulder,({drum})=>{
      drum(red,d*.5,0,0,.3,.25,1,6,0,0,-d*half);
    });
    const fist=part(shoulder,()=>{});
    fist.name=d<0?'jabGlove':'hookGlove';
    // Swap the baked shape, so the glove still takes one draw.
    const shut=fist.geometry=fistShape(d),open=grabShape(d);
    const foot=part(chest,({drum})=>{
      drum(red,0,-.06,0,.18,.23,.27,5);
      drum(ink,0,-.21,0,.2,.2,.06,5);
      drum(gold,0,-.545,0,0,.2,.64,4);
    },.341*d,-1.349,0);
    const spring=part(body,()=>{});
    spring.geometry=springGeometry();
    spring.name=d<0?'jabSpring':'hookSpring';
    return {d,shoulder,stem,fist,foot,shut,open,spring};
  });
  return makeActing({body,chest,head,crown,cape,wings,limbs,act});
}
