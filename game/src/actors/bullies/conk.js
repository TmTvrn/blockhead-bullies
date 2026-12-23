import * as T from 'three';
import { blue, gold, red } from '../../core/palette.js';
import { registerMask } from '../faces.js';
import { abs, cos, half, ink, joint, max, min, sides, sin } from '../kit/builder.js';
import { feel, tumble, wear } from '../kit/feel.js';
import { bar, limb, mitt, navy } from '../kit/limbs.js';

const shoe=(color,s=1)=>({box})=>{box(ink,0,.05*s,.08*s,.34*s,.1*s,.52*s);box(color,0,.17*s,.05*s,.3*s,.16*s,.42*s);};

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
    const f=feel(t,k,p,c,{rate:9}),still=c.reduce?.3:1,{f:bf=.9,s:bs=.9,y:by=.7}=c.extra;
    body.rotation.set(0,0,0);body.position.set(0,0,0);body.scale.set(1,1,1);
    trunk.rotation.set(0,0,0);head.rotation.set(0,0,0);rig.position.set(0,0,0);
    const to=Math.atan2(bs,bf);
    let pull,mood=m?'grit':'idle',taut=.35,hands=null;
    if(k==='wind'){
      trunk.rotation.x=-.2*cos(to);trunk.rotation.z=.2*sin(to);head.rotation.y=.4*sin(to)*still;taut=.95;hands=[.12,1.75,.05];mood=p<.3?'smug':p<.7?'grit':'angry';
    }else if(k==='strike'){
      trunk.rotation.x=.35;taut=.8;hands=[.1,1.0,.85];mood='bellow';
    }else if(k==='returned'){
      trunk.rotation.x=-.3*p;taut=.1;hands=[.2,1.3,.3];mood='shock';
    }else if(k==='recover'){
      // The chain comes home. The ball would rather not.
      pull=p>.4?abs(sin(t*7)):0;trunk.rotation.x=.3-.55*pull;taut=.55+.4*pull;hands=[.1,.85,.75-.4*pull];mood=p<.4?'chuckle':p<.75?'grit':'dazed';
    }else if(k==='stun'){
      trunk.rotation.z=.16*sin(t*6);head.rotation.z=.2*sin(t*6+1);mood='dazed';
    }
    const step=m*sin(t*8);
    feet.forEach((g,i)=>{g.position.y=.16*max(0,step*sides[i]);g.position.z=.02+.2*step*sides[i]*(k==='walk'?1:.8);});
    trunk.rotation.z+=.09*step;
    if(k==='die')tumble(body,p,c,1.9,1);
    else if(f.mood)wear(body,f,.3);
    arms.forEach((arm,i)=>{
      if(hands)arm.send(sides[i]*.12+hands[0]*sides[i],hands[1],hands[2]+i*.12,sides[i],-.4,-.3,.4,0,0);
      else arm.send(sides[i]*.8,.5+.05*step*sides[i],.24,sides[i],.1,-.4,.2,0,sides[i]*-.15);
    });
    // He holds the chain, the sim holds the ball.
    ball.position.set(bs,by,bf);ball.rotation.set(k==='strike'||k==='returned'?p*7:0,to,0);
    if(k==='die')ball.position.set(.9,.7,.9);
    a.copy(arms[1].hand.position);b.copy(ball.position);b.y+=.7;
    const sag=(1-taut)*min(1.1,a.distanceTo(b)*.45);
    const long=way.subVectors(b,a).length()||.001;way.divideScalar(long);
    links.forEach((l,i)=>{
      const u=(i+.5)/LINKS;
      l.position.lerpVectors(a,b,u);l.position.y=max(.06,l.position.y-4*sag*u*(1-u));
      l.quaternion.setFromUnitVectors(fwd,way);
      if(i%2)l.rotateZ(half);
      l.scale.z=max(.8,long/LINKS/.3);
    });
    act(f.mood||mood);
  };
}
