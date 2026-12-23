// What every bully feels in the same way: the same joke, told by a hammer, a
// tower or a beanie. A rig hands over its body and adds its own limbs on top.
import {ease} from '../../core/math.js';
import {PI,abs,beat,cos,sin} from './curves.js';

// In the units of his own body. `on` is set while he laughs, `ha` and `back`
// say how: with every ha, and with his head back or doubled over.
const F={on:0,ha:0,back:0,hop:0,squash:0,lean:0,roll:0,look:0,mood:''};

const FEELINGS={
  // Head back for the big one, then doubled over and pointing.
  laugh(t,p,c,calm,rate,size){
    F.on=1;
    F.ha=abs(sin(t*rate))*size;
    F.back=.5+.5*sin(t*3.7);
    F.lean=(-.24*F.back+.2*(1-F.back))*size-.05*F.ha;
    F.squash=.1*F.ha-.05*size;
    F.hop=.09*F.ha*calm;
    F.roll=.07*sin(t*3.7+1)*size;
    F.mood=sin(t*rate*2)>-.2?'haha':'chuckle';
  },
  notice(t,p,c){
    const up=beat(p,.02,.2,.5,.95),rush=c.extra.rush;
    F.squash=.2*beat(p,0,.05,.07,.18)-(rush?.26:.14)*up;
    F.lean=(rush?-.26:.1)*up;
    F.mood=rush||p<.45?'shock':'smug';
  },
  gasp(t,p){
    const up=beat(p,0,.16,.6,1);
    F.squash=-.2*up;F.lean=-.17*up;F.look=.6*sin(p*PI*3)*up;
    F.mood='shock';
  },
  // Nobody left. Nobody left. Left, right, left.
  panic(t,p,c,calm){
    const on=ease(p/.08)*(1-ease((p-.9)/.1)),turn=(t*1.9)%1;
    F.look=on*.62*(ease(turn/.16)-ease((turn-.5)/.16)-.5)*2;
    F.roll=.035*sin(t*47)*on*calm;F.squash=(.05+.05*sin(t*31))*on;
    F.hop=.1*abs(sin(t*17))*on*calm;F.lean=-.08*on;
    F.mood=(t*3)%1<.6?'shock':'stun';
  },
  // Three stamps.
  fume(t,p,c,calm){
    const up=beat(p,.08,.2,.22,.3)+beat(p,.38,.5,.52,.6)+beat(p,.66,.78,.8,.88);
    const land=beat(p,.27,.31,.33,.4)+beat(p,.57,.61,.63,.7)+beat(p,.85,.89,.9,.98);
    F.hop=.26*up;F.squash=.17*land-.07*up;F.lean=.14*beat(p,0,.1,.85,1);
    F.roll=.05*sin(t*38)*calm*beat(p,0,.1,.8,1);F.mood=up>.4?'grit':'angry';
  },
  // Overhead, against his will, and he wants somebody's name.
  held(t){
    const u=(t*1.7)%1;
    F.roll=.1*sin(t*13);F.squash=.05*sin(t*21);F.look=.35*sin(t*5.2);
    F.mood=u<.45?'bellow':u<.7?'stun':'angry';
  },
  thrown(){
    F.mood='shock';
  },
  ouch(t,p,c){
    const hit=beat(p,-.02,.06,.24,1),a=c.extra.from||0;
    F.lean=.42*hit*cos(a);F.roll=-.42*hit*sin(a);F.squash=.2*beat(p,-.01,.02,.1,.4)-.12*beat(p,.15,.35,.45,.8);
    F.mood='stun';
  },
};

// `rate` is how fast he laughs, `size` how much of him joins in. The answer is
// the same object every time, so use it before the next one asks.
export function feel(t,k,p,c,rate=11,size=1){
  F.on=F.ha=F.back=F.hop=F.squash=F.lean=F.roll=F.look=0;F.mood='';
  FEELINGS[k]?.(t,p,c,c.reduce?.35:1,rate,size);
  return F;
}
