import * as T from 'three';
import { blue, gold, red } from '../../core/palette.js';
import { registerMask } from '../faces.js';
import { ink, joint } from '../kit/builder.js';
import { abs, cos, half, max, min, sides, sin } from '../kit/curves.js';
import { stand, tumble, wear } from '../kit/body.js';
import { feel } from '../kit/feel.js';
import { bar, limb, mitt, navy, shoe } from '../kit/limbs.js';

registerMask('conk',{ // A brow like a kerb
  eyes:['low','low'],tense:['dart','low'],side:1,gasp:2,
  teeth:[-33,-29,-25,-14,-17,-24,17,-24,25,-14,33,-29,22,-36,-22,-36]
});

const LINKS=9;

export function buildConk(part,body,face){
  const rig=joint(body);
  const feet=sides.map(d=>part(rig,shoe(red,1.15),d*.36,0,.02));
  const trunk=part(rig,({shell,box})=>{
    // Wide at the bottom, all belt.
    shell([[0,.66,.5,navy],[.14,.7,.54,blue],[.78,.5,.4,blue]]);
    box(gold,0,.26,0,1.36,.17,1.06);box(ink,0,.26,.53,.36,.26,.06);
  },0,.3,0);
  const head=part(trunk,({box,drum})=>{
    box(gold,0,.3,0,.88,.62,.76);
    // The hook his own ball used to hang from.
    drum(red,0,.68,0,.5,.34,.18,8);box(ink,0,.86,0,.12,.24,.12);box(ink,.09,1.0,0,.26,.1,.12);
  },0,.72,.02);
  const act=face(head,.86,.387);head.getObjectByName('face').position.y=.3;
  const arms=sides.map(d=>limb(part,rig,[d*.56,.95,.02],.42,.44,{upper:bar(blue,.2),lower:bar(blue,.2),hand:mitt(red,d,.95)}));
  const ball=part(body,({drum,box})=>{
    // Eight-sided, three rings high, so it stays a ball at any size.
    drum(ink,0,-.5,0,.34,.62,.3,8);drum(red,0,0,0,.7,.7,.72,8);drum(ink,0,.5,0,.62,.34,.3,8);
    drum(gold,0,0,0,.725,.725,.16,8);
    box(gold,0,.72,0,.26,.2,.26);
  });
  const links=Array.from({length:LINKS},(_,i)=>part(body,({box})=>{
    const c=i%2?gold:ink;for(const s of sides){box(c,s*.1,0,0,.06,.08,.3);box(c,0,0,s*.14,.26,.08,.06);}
  }));
  const a=new T.Vector3(),b=new T.Vector3(),way=new T.Vector3(),fwd=new T.Vector3(0,0,1);
  return (t,k,p,m,w,c)=>{
    const f=feel(t,k,p,c,9),still=c.reduce?.3:1;
    const {f:bf=.9,s:bs=.9,y:by=.7}=c.extra;
    stand(body);
    trunk.rotation.set(0,0,0);head.rotation.set(0,0,0);rig.position.set(0,0,0);
    const to=Math.atan2(bs,bf);
    let mood=m?'grit':'idle',taut=.35;
    // Both fists on the chain, and where.
    let pull=false,out=0,up=0,far=0;
    if(k==='wind'){
      trunk.rotation.x=-.2*cos(to);trunk.rotation.z=.2*sin(to);head.rotation.y=.4*sin(to)*still;taut=.95;pull=true;out=.12;up=1.75;far=.05;mood=p<.3?'smug':p<.7?'grit':'angry';
    }else if(k==='strike'){
      trunk.rotation.x=.35;taut=.8;pull=true;out=.1;up=1;far=.85;mood='bellow';
    }else if(k==='returned'){
      trunk.rotation.x=-.3*p;taut=.1;pull=true;out=.2;up=1.3;far=.3;mood='shock';
    }else if(k==='recover'){
      // The chain comes home. The ball would rather not.
      const heave=p>.4?abs(sin(t*7)):0;
      trunk.rotation.x=.3-.55*heave;taut=.55+.4*heave;pull=true;out=.1;up=.85;far=.75-.4*heave;mood=p<.4?'chuckle':p<.75?'grit':'dazed';
    }else if(k==='stun'){
      trunk.rotation.z=.16*sin(t*6);head.rotation.z=.2*sin(t*6+1);mood='dazed';
    }
    const step=m*sin(t*8);
    for(let i=0;i<2;i++){
      const lead=step*sides[i];
      feet[i].position.y=.16*max(0,lead);feet[i].position.z=.02+.2*lead*.8;
    }
    trunk.rotation.z+=.09*step;
    if(k==='die')tumble(body,p,c,1.9,1);
    else if(f.mood)wear(body,f,.3);
    for(let i=0;i<2;i++){
      const d=sides[i];
      if(pull)arms[i].send(d*.12+out*d,up,far+i*.12,d,-.4,-.3,.4,0,0);
      else arms[i].send(d*.8,.5+.05*step*d,.24,d,.1,-.4,.2,0,d*-.15);
    }
    // He holds the chain, the sim holds the ball.
    ball.position.set(bs,by,bf);ball.rotation.set(k==='strike'||k==='returned'?p*7:0,to,0);
    if(k==='die')ball.position.set(.9,.7,.9);
    a.copy(arms[1].hand.position);b.copy(ball.position);b.y+=.7;
    const sag=(1-taut)*min(1.1,a.distanceTo(b)*.45);
    const long=way.subVectors(b,a).length()||.001;way.divideScalar(long);
    for(let i=0;i<LINKS;i++){
      const l=links[i],u=(i+.5)/LINKS;
      l.position.lerpVectors(a,b,u);l.position.y=max(.06,l.position.y-4*sag*u*(1-u));
      l.quaternion.setFromUnitVectors(fwd,way);
      if(i%2)l.rotateZ(half);
      l.scale.z=max(.8,long/LINKS/.3);
    }
    act(f.mood||mood);
  };
}
