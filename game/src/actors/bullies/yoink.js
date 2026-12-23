import * as T from 'three';
import { blue, gold, red } from '../../core/palette.js';
import { NET } from '../../game/foes/yoink.js';
import { registerMask } from '../faces.js';
import { cos, ease, ink, joint, max, PI, ramp, sides, sin } from '../kit/builder.js';
import { feel, tumble, wear } from '../kit/feel.js';
import { bar, limb, mitt, mix, navy } from '../kit/limbs.js';

const shoe=(color,s=1)=>({box})=>{box(ink,0,.05*s,.08*s,.34*s,.1*s,.52*s);box(color,0,.17*s,.05*s,.3*s,.16*s,.42*s);};

registerMask('yoink',{ // He has already counted your marbles
  eyes:['arch','peak'],tense:['hook','peak'],side:-1,gasp:0,
  teeth:[-41,-7,-28,-15,-14,-11,2,-18,18,-14,32,-19,42,-9,27,-25,8,-29,-12,-23,-29,-27]
});

export function buildYoink(part,body,face){
  const rig=joint(body);
  const legs=sides.map(d=>limb(part,rig,[d*.17,.92,0],.45,.47,{upper:bar(navy,.15),lower:bar(blue,.15),hand:shoe(red)}));
  const trunk=joint(rig,0,.88,0);
  part(trunk,({shell,box})=>{
    shell([[0,.27,.2,blue],[.12,.3,.24,blue],[.72,.44,.27,blue]]);
    // Stripes. He is not even hiding it.
    for(const y of [.2,.42,.62])box(ink,0,y,0,.68+y*.32,.09,.52+y*.06);
  });
  const head=part(trunk,({box})=>{
    box(gold,0,.36,0,.8,.68,.7);box(red,0,.71,0,.86,.2,.76);box(red,0,.86,-.04,.62,.16,.56);box(ink,0,.6,0,.85,.06,.75);
  },0,.78,.02);
  const act=face(head,.8,.357);head.getObjectByName('face').position.y=.34;
  // Pole and hoop. The origin is where he holds it, the net hangs off the end.
  const pole=part(rig,({box})=>{box(gold,0,0,.32,.12,.12,1.66);box(ink,0,0,-.5,.16,.16,.24);box(ink,0,0,1.12,.2,.2,.18);});
  const hoop=joint(pole,0,0,1.15);
  part(hoop,({box})=>{
    const n=10,r=NET.r*.86;
    for(let i=0;i<n;i++){const a=(i+.5)*2*PI/n;box(red,r*sin(a),0,r-r*cos(a),2*r*sin(PI/n)+.06,.14,.14,0,-a,0);}
  });
  const bag=part(hoop,({box})=>{
    const r=NET.r*.8,at=NET.r*.86;
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      box(ink,r*.72*sin(a),-.52,at-r*.72*cos(a),.05,1.12,.05,-.42*cos(a),0,-.42*sin(a));
    }
    for(const [y,k] of [[-.34,.8],[-.72,.58],[-1.02,.42]])for(let i=0;i<8;i++){
      const a=(i+.5)*PI/4;box(ink,r*k*sin(a),y,at-r*k*cos(a),2*r*k*sin(PI/8),.05,.05,0,-a,0);
    }
  });
  const arms=sides.map(d=>limb(part,rig,[d*.46,1.5,0],.5,.52,{upper:bar(blue,.15),lower:bar(blue,.15),hand:mitt(red,d,.75)}));
  const grip=new T.Vector3();
  return (t,k,p,m,w,c)=>{
    const f=feel(t,k,p,c),still=c.reduce?.3:1,tug=c.extra.tug||0;
    body.rotation.set(0,0,0);body.position.set(0,0,0);body.scale.set(1,1,1);
    trunk.rotation.set(.1,0,0);head.rotation.set(0,0,0);head.position.y=.78;bag.scale.set(1,1,1);bag.visible=true;
    // Height and pitch of the pole, and how much the net hangs.
    let y=1.3,z=.2,pitch=-2.05,roll=0,puff=1,run=m*sin(t*13),mood=m?'smug':'idle',sink=0;
    if(k==='wind'){
      const u=ease(p/.6),q=ramp((p-.66)/.34);
      y=mix(1.3,2.05,u);z=mix(.2,-.05,u);pitch=mix(-2.05,-2.45,u)+.03*sin(t*50)*q*still;trunk.rotation.x=-.2*u;mood=p<.35?'smug':p<.7?'chuckle':'angry';
    }else if(k==='strike'){
      const u=p*p;y=mix(2.05,.42,u);z=mix(-.05,.5,u);pitch=mix(-2.45,.1,u);trunk.rotation.x=mix(-.2,.42,u);mood='bellow';puff=1.3;
    }else if(k==='recover'){
      // Tug of war with the floor, or with whoever has the other end.
      const pull=max(0,sin(t*8))*still*(1-tug);
      y=.42;z=.5;pitch=.1-.1*pull;trunk.rotation.x=.42-.25*pull-.5*tug;puff=.28;sink=.08;mood=tug>.1?'shock':p<.35?'grit':p<.7?'angry':'dazed';
    }else if(k==='hooded'){
      // It fits.
      const u=ease(p/.09);
      y=mix(.42,2.6,u)+.8*sin(PI*u);z=mix(.5,-2.2,u);pitch=.02;trunk.rotation.x=.14*sin(t*15)*still;head.rotation.y=.4*sin(t*11);run=sin(t*22);mood='shock';puff=1.02;
    }else if(k==='stun'){
      y=1;z=.4;pitch=-.35;roll=.5;trunk.rotation.z=.15*sin(t*7);mood='dazed';
    }else trunk.rotation.z=0;
    if(k!=='stun')trunk.rotation.z=.05*run;
    if(k==='die')tumble(body,p,c,2.3,.9,.2);
    else if(f.mood)wear(body,f,.2);
    pole.position.set(.28*(k==='hooded'?0:1),y,z);pole.rotation.set(pitch,k==='wind'||k==='strike'||k==='recover'||k==='hooded'?0:-.35,roll);
    // The hoop swings level on its way down and hangs open the rest of the time.
    bag.scale.y=puff;hoop.rotation.x=k==='hooded'?0:k==='recover'?-.1:.12*sin(t*4);
    const hood=k==='hooded'?1:0;
    trunk.position.y=.88-sink;
    legs.forEach((l,i)=>l.send(sides[i]*.24,.02+.24*max(0,run*sides[i]),-.32*run*sides[i]*(1-.2*i),0,.2,1));
    arms.forEach((a,i)=>{
      if(hood){a.at.set(sides[i]*.46,1.5,0);a.send(sides[i]*.85,1.7+.2*sin(t*17+i*2),.4,sides[i],-.4,-.2,0,0,sides[i]*-.4);return;}
      grip.set(0,0,i?-.2:.4).applyEuler(pole.rotation).add(pole.position);
      a.at.y=.88+.62*cos(trunk.rotation.x);a.at.z=.62*sin(trunk.rotation.x);
      a.send(grip.x,grip.y-.08,grip.z,sides[i],-.6,-.2,pitch+.4,0,0);
    });
    act(f.mood||mood);
  };
}
