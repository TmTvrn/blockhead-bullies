// Tug of war with his own springs, and what they do to him afterwards.
import {ease,clamp01,mix} from '../../../core/math.js';
import {PI,sin,cos,max} from '../../kit/curves.js';
import {LANE} from './rig.js';

export function tug(rig,t,p,c){
  const {chest,head,limbs,act,settle,send,plant}=rig;
  const s=clamp01(c.extra.strain),r=max(.9,rig.metres(c.extra.reach)),still=c.reduce?0:1;
  const panic=ease((s-.45)/.4),lead=1-ease(s/.5);
  const buzz=still*(.012+.045*s*s)*sin(t*62);
  chest.position.y-=.3-.12*panic;
  chest.position.z+=mix(-.42,.5,ease(s))+buzz;
  chest.rotation.x+=mix(-.42,.4,ease(s));
  chest.rotation.y=.05*still*sin(t*3)*lead+buzz;
  chest.rotation.z+=still*.07*panic*sin(t*17);
  chest.scale.y*=1+.1*panic;
  settle();
  head.position.y+=.1*panic;
  head.rotation.x+=mix(.18,-.42,ease(s));
  head.rotation.y=-chest.rotation.y+still*.3*panic*sin(t*23);
  head.rotation.z+=.14*lead*sin(t*2.4);
  head.scale.multiplyScalar(1+.12*panic);
  limbs.forEach((limb,i)=>{
    const {d}=limb,run=t*19+i*PI;
    // Heels dug in, then dragged, then running backwards for his life.
    const skid=.1*still*sin(t*7+i*2)*(1-panic);
    plant(limb,d*(.74+.1*s),still*panic*.34*max(0,sin(run)),
      mix(.62,.05,panic)+skid+still*panic*.42*cos(run),.5,mix(-.5,.35,panic),1);
    limb.shape=limb.open;limb.coil=1;
    limb.radius=mix(.34,.2,s);
    limb.ripple=still*.05*(1-s);
    limb.fist.scale.multiplyScalar(1.12);
    send(limb,d*.6+buzz,LANE.y+buzz,r,-d*.12,.05,0,1);
  });
  act(s<.28?'smug':s<.62?'grit':'shock');
}

// Backwards through the sky by his own springs.
export function blast(rig,t,p,c){
  const {chest,head,limbs,act,settle,send}=rig;
  const flap=c.reduce?0:sin(t*31);
  chest.rotation.x=-.5;chest.rotation.y=0;
  settle();
  head.rotation.x+=.3;head.rotation.y=0;
  for(const limb of limbs){
    limb.coil=1;limb.ripple=.14;limb.shape=limb.open;
    send(limb,limb.d*1.7,2.6+.25*flap*limb.d,2.3,limb.d*.4,-.4,flap*.3,1);
    limb.foot.rotation.x+=.9*sin(t*23+limb.d);
  }
  act('shock');
}
