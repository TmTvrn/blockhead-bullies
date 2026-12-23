// How she leaves: on her own, or with him.
import {ease} from '../../../core/math.js';
import {sin,half,beat} from '../../kit/curves.js';
import {REST,lerp3} from './rest.js';

export function huff(t,p){
  // Chin first. The last one comes out wrong and she hides it behind the fan.
  const up=ease(p/.16),oops=ease((p-.56)/.04)*(1-ease((p-.86)/.1)),ho=beat(p,.17,.2,.22,.32)+beat(p,.33,.36,.38,.48);
  return {mood:oops>.5?'shock':ho>.4?'ho':'pout',open:1,lean:-.12*up-.12*ho,tilt:-.42*up+.35*oops-.1*ho,squash:.15*ho-.12*oops,hand:[.72,-.12,.2],handRot:[0,0,2.8],pole:[1,.1,-.4],
    fanAt:lerp3(REST.fanAt,[-.2,.85,.7],oops),fanRot:lerp3(REST.fanRot,[0,.1,0],oops),crownUp:.12*ho+.2*oops};
}

export function leave(t,p,c){
  // The fan is a propeller. Of course it is.
  return {mood:'pout',tip:-.12,open:1,tilt:-.45,lean:-.05,sway:.05*sin(t*6),hand:[.72,-.12,.2],handRot:[0,0,2.8],pole:[1,.1,-.4],fanAt:[-.45,1.35,.1],fanRot:[-half,t*26*(c.reduce?.2:1),0],fanPole:[-1,0,-.4]};
}

export function gone(t){
  return {mood:'shock',open:1,lean:-.3,tip:-.35,hand:[1.2,.9,.2],handRot:[0,0,-.8],fanAt:[-1.25,.85,.1],fanRot:[0,.2,1.1+.3*sin(t*21)],pop:[.1,.2,.32],crownUp:.5,sway:.2*sin(t*13)};
}
