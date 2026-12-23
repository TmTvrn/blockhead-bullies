// Pig Iron: a tin pig, blown up until it floats. Patches where it has burst
// before, a propeller for a tail and a bathtub for a gondola.
import {blue,gold,red} from '../../core/palette.js';
import {ease,mix} from '../../core/math.js';
import {ink,joint} from '../kit/builder.js';
import {PI,sin,cos,max,abs,half,sides,beat} from '../kit/curves.js';
import {drawnFace,navy,pair,wine} from '../kit/limbs.js';
import {seatDrivers} from './drivers.js';

const eye=[[10,8,40,20,36,34,14,26]],shut=[[8,14,38,20,40,14,10,8]],wide=[[8,4,36,4,40,36,10,36]];
const moods={
  idle:[...pair(eye[0]),...pair([16,12,24,14,24,20,16,20],gold,.01)],
  glad:pair([8,8,24,26,42,8,36,8,24,18,14,8]),
  shock:[...pair(wide[0]),...pair([19,14,27,14,27,24,19,24],gold,.01)],
  shut:pair(shut[0]),
  // Squeezed shut, > <, while all of him goes out the back.
  empty:pair([42,36,8,24,8,18,42,6,42,14,22,21,42,28])
};

export function buildAirship(part,body,face){
  const ship=joint(body,0,1.5,0),bag=joint(ship);
  part(bag,({drum,box,poly})=>{
    // Rump, belly, chest: octagons on their side, widest in the middle.
    drum(red,0,0,-1.95,.75,1.45,.7,8,half,0,PI/8);
    drum(red,0,0,-1.0,1.45,1.8,1.2,8,half,0,PI/8);
    drum(red,0,0,.25,1.8,1.7,1.3,8,half,0,PI/8);
    drum(wine,0,0,-.38,1.83,1.83,.16,8,half,0,PI/8);
    // Seams, and a patch that is not doing its job.
    for(const d of sides){
      box(ink,d*1.2,1.22,-.2,.1,.1,2.4,0,0,d*-.78);
      box(blue,d*1.7,.15,.3,.1,.8,.8,.2,0,0);for(const e of sides)box(ink,d*1.74,.15+e*.3,.3+e*.25,.1,.12,.12);
    }
    poly(gold,[-.5,-.3,.5,-.34,.44,.36,-.46,.3],1.62,.1,0,0,-half,0,0);
  });
  const head=part(bag,({drum,box,poly})=>{
    drum(red,0,0,.3,1.45,1.05,.9,8,half,0,PI/8);
    drum(gold,0,-.18,.92,.58,.5,.4,8,half,0,PI/8);
    for(const d of sides){
      poly(ink,[-.1,-.17,.1,-.17,.1,.17,-.1,.17],1.13,.02,d*.2,-.18);
      // Ears, one of them bent.
      poly(red,[-.34,0,.34,0,.06,.72],.2,.16,d*.85,1.05,d>0?.5:-.1,0,-d*.4);
      box(gold,d*.5,-.68,.8,.16,.36,.16,-.4,0,d*.2);
    }
  },0,0,.85);
  const act=drawnFace(head,1.7,.76,'airship',moods).wear;
  head.getObjectByName('face').position.y=.18;
  const legs=sides.flatMap(d=>[-1.1,.7].map(z=>part(bag,({box})=>{box(red,0,-.2,0,.46,.5,.46);box(ink,0,-.5,0,.5,.18,.5);},d*.95,-1.5,z)));
  // The curl is a crank, and the crank is Nut's idea.
  const prop=part(bag,({box})=>{box(ink,0,0,.2,.2,.2,.6);for(let i=0;i<3;i++)box(gold,.62*sin(i*2*PI/3),.62*cos(i*2*PI/3),0,.3,1.1,.1,0,.35,-i*2*PI/3);box(ink,0,0,-.05,.34,.34,.2);},0,0,-2.55);
  const tub=joint(ship,0,-2.65,0);
  part(tub,({shell,box})=>{
    shell([[-.45,.8,.62,navy],[-.3,1.0,.75,blue],[.35,1.2,.88,blue]]);box(gold,0,.36,0,2.5,.13,1.84);
    for(const d of sides)for(const e of sides)box(ink,d*1.05,.85,e*.62,.07,1.1,.07);
  });
  const flap=part(tub,({box})=>{box(gold,0,-.35,0,.8,.7,.08);box(ink,0,-.35,.05,.5,.1,.03);},0,-.3,.6);
  const lines=sides.map(d=>part(tub,({box})=>box(ink,0,-.4,0,.06,.9,.06),d*1.1,-.25,0));
  const SEAT=[.05,-.55],drivers=seatDrivers(part,face,tub,{apart:.55,at:SEAT,size:[.52,.66]});
  const patches=[[.95,.95,.9],[-1.2,.5,-.7]].map(([x,y,z])=>part(bag,({box})=>{box(gold,0,0,0,.5,.13,.18,0,.6);box(gold,0,0,0,.5,.13,.18,0,-.6);},x,y*1.25,z));
  return (t,k,p,m,w,c)=>{
    const {extra,reduce}=c,still=reduce?.3:1,hits=extra.hits||0;
    ship.rotation.set(0,0,0);ship.position.set(0,1.5,0);bag.scale.setScalar(1);head.rotation.set(0,0,0);
    // Every hole makes it a little thinner and a little lower at one end.
    let air=1-.05*hits+.02*sin(t*2.2),spin=t*14,mood=t%4<.12?'shut':'idle',ride='idle',rp=p,sway=.05;
    if(k==='roar'){mood='glad';ride='laugh';rp=(p*2)%1;ship.rotation.x=.18*(1-ease(p));}
    else if(k==='wind'){const u=ease(p/.5);ship.rotation.x=.12*u;air+=.05*u;mood='glad';ride='laugh';rp=(p*2)%1;}
    else if(k==='hang'){mood=p<.35?'glad':'idle';ride=p<.35?'laugh':'bicker';rp=(p*2)%1;}
    else if(k==='hurt'){const hit=beat(p,0,.03,.08,.4);air-=.16*hit;ship.rotation.z=.5*sin(p*PI*4)*(1-p)*still;mood='shock';ride=p<.45?'bonk':'panic';rp=p/.45;spin=t*34;sway=.25;}
    else if(k==='haywire'){
      // All of it leaves through one hole.
      air=mix(.9,.42,p)+.05*sin(t*40)*still;ship.rotation.z=sin(t*9)*.7*still;ship.rotation.x=.4*sin(t*7)*still;mood='empty';ride='panic';spin=t*50;sway=.4;
    }
    bag.scale.set(air*(k==='haywire'?.9:1),air,mix(1.12,1,air));
    prop.rotation.z=spin;head.rotation.x=.05*sin(t*1.9);
    legs.forEach((l,i)=>l.rotation.x=(k==='hurt'||k==='haywire'?.7*sin(t*22+i*1.6):.18*sin(t*3+i))*still);
    tub.rotation.z=sway*sin(t*2.6);tub.rotation.x=sway*.6*sin(t*2.1);
    flap.rotation.x=-1.5*(extra.hatch||0);
    lines.forEach((l,i)=>l.visible=(extra.load||0)>i);
    patches.forEach((g,i)=>g.visible=hits>i);
    // Somebody has to pedal, and he has something to say about it.
    drivers.play(t,ride==='laugh'?'bicker':ride,ride,rp,c);
    drivers.seats.forEach((seat,i)=>seat.position.y=SEAT[i]+(ride==='panic'?.12*abs(sin(t*12+i))*still:.04*max(0,sin(t*6+i*PI))));
    act(mood);
    head.position.z=.85+.03*cos(t*2.2);
  };
}
