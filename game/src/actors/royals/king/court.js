// What he does when nobody is hitting him: he calls Pip over, he looks at her,
// and he is told.
import {mix} from '../../../core/math.js';
import {PI,sin,cos,max,beat} from '../../kit/curves.js';

export function taunt(rig,t,p,c){
  const {chest,head,limbs,act,settle,send,stand}=rig;
  const u=(t%2.7)/2.7,still=c.reduce?.35:1;
  // Knock knock, then: you. Yes, you. Come here.
  const guard=beat(u,.02,.12,.36,.46),knock=beat(u,.12,.17,.175,.25)+beat(u,.25,.3,.305,.39);
  const call=beat(u,.42,.52,.9,.99),flick=call*still*max(0,sin((u-.5)*5*PI));
  chest.position.y+=.09*knock-.06*call+.07*flick;
  chest.rotation.x+=.06*guard-.1*call;
  chest.rotation.y+=-.3*call;
  chest.rotation.z+=.07*call;
  settle();
  head.rotation.y+=.3*call;
  head.rotation.x+=-.12*knock-.14*flick;
  head.rotation.z+=-.22*call+.05*knock;
  stand(max(guard,call),.76);
  for(const limb of limbs){
    const {d}=limb;
    limb.fist.scale.multiplyScalar(1+.07*knock);
    send(limb,d*mix(1.18,.62,knock),1.72+.08*knock,1.16,-d*.95,-.1,0,guard);
    if(d>0){
      if(call>.12)limb.shape=limb.open;
      send(limb,1.3,1.62+.16*flick,1.18,-.25,-.12-.95*flick,PI,call);
    }else send(limb,-1.34,1.18,.15,1.25,.35,0,call);
  }
  act(knock>.3?'chuckle':call>.6?(flick>.45?'wink':'smug'):'idle');
}

// She is up there. Fists under the chin, no idea what he is standing on.
export function adore(rig,t,p,c){
  const {chest,head,limbs,act,settle,send}=rig;
  const aside=c.extra.look||0,sway=.09*sin(t*2.1);
  chest.position.y+=.05*sin(t*4.2);chest.rotation.y+=aside*.35;chest.rotation.z+=sway;
  settle();
  head.rotation.y+=aside*.6;head.rotation.x-=.12;head.rotation.z+=.2+sway;
  for(const limb of limbs){
    const x=limb.d*.52,a=aside*.7;
    send(limb,x*cos(a)+1.35*sin(a),1.72+.05*sin(t*4.2),1.35*cos(a)-x*sin(a),a-limb.d*.7,-.9,0,1);
  }
  act('love');
}

// One word from her and he fits into half of himself.
export function meek(rig,t,p,c){
  const {chest,head,crown,limbs,act,settle,send,stand}=rig;
  const a=beat(p,0,.12,.72,.95),aside=c.extra.look||0,still=c.reduce?0:1;
  chest.position.y-=.5*a;chest.scale.y*=1-.12*a;chest.position.x+=.02*a*still*sin(t*47);
  settle();
  head.position.y-=.2*a;head.rotation.y+=aside*.75*a;head.rotation.x-=.16*a;
  stand(a,.5);
  for(const limb of limbs)send(limb,limb.d*.5,.95,1.3,0,.5,0,a);
  crown.position.y+=.12*beat(p,.04,.1,.12,.24);
  act(a>.2?'meek':'angry');
}
