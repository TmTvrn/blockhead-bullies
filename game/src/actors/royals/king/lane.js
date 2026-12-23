// The spring glove: the wind-up, the shot down the lane and the way home.
import {ease,clamp01,mix} from '../../../core/math.js';
import {beat,sin} from '../../kit/curves.js';
import {LANE} from './rig.js';

// The glove rests cocked here, wide of the hips where a high camera sees it.
const COCKED=[1.62,1.02,-.72];

export function lane(rig,t,p,c,k){
  const {chest,head,limbs,act,settle,send,stand}=rig;
  const x=c.extra,s=x.side<0?-1:1,r=rig.metres(x.reach),still=c.reduce?0:1;
  const wind=k==='wind',back=k==='recover';
  const enter=wind?ease(p/.24):1;
  const raise=wind?beat(p,0,.27,.4,.62):0,set=wind?ease((p-.4)/.24):1;
  const brace=wind?ease((p-.6)/.12):1;
  const go=ease(r/1.4),far=clamp01(r/5);
  // Home again. The glove knocks him back, then he has to get his breath.
  const thump=back?beat(p,0,.1,.13,.36):0;
  const puff=back?beat(p,.2,.36,.72,1):0;
  const keep=back?1-ease((p-.14)/.24):1;
  const shake=wind?still*brace*sin(t*58)*.028:0;
  const twist=s*(.62*set*(1-go)-.5*go)*keep;
  const cock=set*(1-go)*keep;
  chest.position.y+=.16*raise-.3*set*keep+.1*go*keep-.26*puff+.05*puff*sin(t*9);
  chest.position.z+=(.42*go-.24*cock)*keep-.3*thump;
  chest.rotation.x+=(-.2*raise-.06*cock+.3*go)*keep-.42*thump+.17*puff;
  chest.rotation.y=chest.rotation.y*(1-enter*keep)+twist;
  chest.rotation.z+=s*(.15*raise-.2*cock+.1*go)*keep;
  chest.scale.y*=1-.1*cock+.07*go*keep-.12*thump;
  settle();
  head.rotation.y=head.rotation.y*(1-enter*keep)-twist*.94;
  head.rotation.x+=.1*raise+.16*cock-.24*go*keep-.5*thump+.14*puff+.07*puff*sin(t*9);
  head.rotation.z+=s*(.2*cock-.1*raise)*keep;
  head.position.y+=.05*raise-.09*cock+.12*go*keep;
  head.position.z+=.12*go*keep;
  head.scale.multiplyScalar(1+.05*cock+.12*go*keep);
  stand(wind?enter:back?1-ease((p-.82)/.18):1,.82);
  for(const limb of limbs){
    const {d,fist}=limb;
    if(d===s){
      // Lift it where everybody can see it, drag it down to the hip and
      // wind the spring. The size does the shouting.
      fist.scale.multiplyScalar(1+.38*enter*keep*(1+.12*raise)+.03*brace*still*sin(t*31)*cock);
      limb.coil=back?1-ease((p-.3)/.2):enter;
      const y=mix(2.95,COCKED[1],set),z=mix(.1,COCKED[2],set);
      send(limb,d*mix(COCKED[0],LANE.x,go)+shake,mix(y,LANE.y,go)+shake,mix(z,r,go)-.1*brace*(1-go),
        0,-.85*(1-set)*(1-go),0,back?keep:enter);
      limb.ripple=still*(.17*far+.16*thump);
      limb.radius=.35-.03*far;
    }else{
      // The other hand guards, then swings away as a counterweight.
      send(limb,d*mix(1.02,1.7,go),mix(1.85,1.75,go),mix(.95,-.55,go),0,-.5*(1-go),0,enter*keep*.95);
    }
    if(puff)send(limb,d*1.38,.72+.06*sin(t*9),.42,0,.32,0,puff);
  }
  act(wind?(brace>.4?'grit':set>.3?'angry':raise>.2?'smug':'idle'):
    back?(thump>.2?'shock':puff>.25?'dazed':'idle'):go>.3?'bellow':'grit');
}
