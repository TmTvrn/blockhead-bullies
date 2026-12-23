// Round three: he tears both fists off and then conducts them. A torn-off fist
// flies by itself, so all he has left is a bare spring.
import {ease} from '../../../core/math.js';
import {PI,sin,abs,max,half,beat} from '../../kit/curves.js';
import {track} from '../../kit/track.js';

// Marks: time, x, y, z, yaw, pitch, roll, weight. The left one is grabbed first.
const GRABBED=[
  [0,  -1.5,1.6,.6, 0,0,0, 0],
  [.15,-1.5,1.6,.6, 0,0,0, 0],
  [.22,-1.3,2.45,.95, .75,-.95,0, 1],   // so what do I have here
  [.31,-1.3,2.45,.95, .75,-.95,.5, 1],
  [.39,-1.45,1.5,.7, 0,0,0, 1],
  [.5, -1.45,1.5,.7, 0,0,0, 1],
  [.565,-.42,1.5,1.32, half,0,0, 1],      // into the other hand
  [.6, -.5,1.5,1.32, half,0,0, 1],
  [.69,.35,1.62,1.42, half,0,.3, 1],     // and haul
  [.745,-1.3,3.35,.9, -2.4,-.6,-2.5, 1],  // pop
  [.81,-1.75,2.45,.7, -.2,0,0, 1],
  [.94,-1.75,2.2,.7, 0,0,0, 1],
  [1,  -1.7,2,.65, 0,0,0, 1]
];
const GRABBER=[
  [0,  1.5,1.6,.6, 0,0,0, 0],
  [.27,1.5,1.6,.6, 0,0,0, 0],
  [.34,1.3,2.45,.95, -.75,-.95,0, 1],
  [.42,1.3,2.45,.95, -.75,-.95,-.5, 1],
  [.5, 1.45,1.5,.7, 0,0,0, 1],
  [.565,.52,1.5,1.32, -half,0,0, 1],
  [.6, .44,1.5,1.32, -half,0,0, 1],
  [.69,1.3,1.62,1.42, -half,0,0, 1],
  [.73,2.3,2.1,.5, -.5,0,0, 1],
  [.785,1.3,2.3,1, -.75,-.95,0, 1],       // nobody left to pull this one
  [.825,.86,2.36,1.02, half,0,0, 1],      // teeth, then
  [.885,1.2,2.4,1.02, half,0,.2, 1],
  [.925,1.6,3.2,.9, 2.6,-.6,2.2, 1],
  [.97,1.75,2.3,.7, .2,0,0, 1],
  [1,  1.7,2,.65, 0,0,0, 1]
];
const SPLIT=[.7,.89];
const mark=new Float64Array(7);

export function rip(rig,t,p,c){
  const {chest,head,limbs,act,settle,send,stand}=rig;
  const still=c.reduce?0:1;
  const peer=beat(p,.01,.07,.12,.18),left=beat(p,.16,.22,.29,.34),right=beat(p,.28,.35,.4,.46);
  const plot=beat(p,.42,.47,.51,.56),haul=beat(p,.58,.66,.69,.715),free=beat(p,.7,.735,.75,.82);
  const alone=beat(p,.75,.79,.8,.83),bite=beat(p,.8,.83,.87,.895),glee=beat(p,.89,.93,.97,1);
  const buzz=still*(haul+.7*bite)*sin(t*64);
  chest.rotation.x+=.24*peer+.1*haul-.16*free-.2*glee;
  chest.rotation.y+=.2*(right-left)-.34*haul-.3*free;
  chest.rotation.z+=.06*(left-right)-.1*haul+.2*free+.05*plot*sin(t*26)*still;
  chest.position.y+=-.2*haul+.2*free+.24*glee*(still?abs(sin(t*13)):.5)-.12*bite;
  chest.position.x+=.03*buzz;
  chest.scale.y*=1-.07*haul+.06*free;
  settle();
  head.position.z+=.3*peer;
  head.rotation.x+=-.16*peer+.3*(left+right+alone)-.3*plot-.12*glee+.12*haul+.2*bite;
  head.rotation.y+=-.82*left+.82*(right+alone)-chest.rotation.y*(haul+free)+(.3*bite+.22*still*bite*sin(t*34));
  head.rotation.z+=.16*left-.16*right+.18*peer+.06*buzz+(-.2+.14*still*sin(t*34))*bite;
  head.scale.multiplyScalar(1+.08*plot+.1*(free+glee));
  stand(max(haul,bite)*.9,.86,.1,.55);
  limbs.forEach((limb,i)=>{
    const split=SPLIT[i];
    track(i?GRABBER:GRABBED,p,mark);
    limb.coil=ease((p-(i?.8:.52))/.05);
    // Torn off, the fist flies by itself and the arm keeps the bare spring.
    const lift=.12*(p>split?1:0)*sin(t*6+i*2);
    limb.off=p>split;
    if(limb.off){
      const flail=beat(p,split,split+.03,split+.05,split+.17)*still;
      limb.shoulder.rotation.set(0,-limb.d*.25,limb.d*(.45+.4*glee+.5*flail*sin(t*30)));
      limb.whip=.35+flail;
    }
    if(i&&p>.5&&p<.74)limb.shape=limb.open;
    const [x,y,z,yaw,pitch,roll,weight]=mark;
    send(limb,x+(i?.02:-.02)*buzz,y+lift+.02*buzz,z,yaw,pitch,roll,weight);
    limb.ripple=.05*abs(buzz);
  });
  act(free>.1?'shock':haul>.12?'grit':alone>.35?'dazed':bite>.15?'grit':glee>.1||plot>.2?'chuckle':
    peer>.25?'shock':left+right>.3?'smug':'idle');
}

export function loose(rig,t,p,c){
  const {chest,head,limbs,act,settle}=rig;
  const have=c.extra.fists||[false,false],still=c.reduce?.3:1;
  const gone=2-have.filter(Boolean).length;
  // With nothing on the ends he conducts them from where he stands.
  const bar=t*5.2;
  chest.position.y+=(.05+.03*gone)*still*abs(sin(bar));
  chest.rotation.y+=.13*still*sin(bar*.5);
  chest.rotation.z+=.05*still*sin(bar);
  settle();
  head.rotation.z+=.12*still*sin(bar+.6);
  limbs.forEach((limb,i)=>{
    const {d,shoulder}=limb;
    limb.coil=1;
    if(have[i])return;
    limb.off=true;limb.fist.visible=false;
    limb.whip=still;
    shoulder.rotation.set(0,-d*(.5+.3*sin(bar*.5+i)),d*(.42+.42*still*sin(bar+i*PI)));
  });
  act(gone===2?'chuckle':'smug');
}
