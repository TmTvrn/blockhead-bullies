// The new hires. Oi is a horn with a man behind it, Yoink is a net with legs,
// Conk is the smaller end of a chain.
import * as T from 'three';
import {classic} from '../../core/palette.js';
import {NET,SHOUT} from '../../stage/crew/hires.js';
import {registerMask} from '../faces.js';
import {PI,sin,cos,max,min,abs,half,sides,ramp,ease,beat,ink,joint} from './builder.js';
import {feel,tumble,wear} from './feel.js';
import {bar,limb,mitt,mix,navy,wine} from './limbs.js';

const {red,blue,gold}=classic;

registerMask('oi',{ // All of the anger, a quarter of the room
  eyes:['blade','blade'],tense:['wedge','wedge'],side:1,gasp:1,
  teeth:[-24,-20,-12,-13,0,-19,12,-13,24,-20,17,-34,0,-29,-17,-34]
});
registerMask('yoink',{ // He has already counted your marbles
  eyes:['arch','peak'],tense:['hook','peak'],side:-1,gasp:0,
  teeth:[-41,-7,-28,-15,-14,-11,2,-18,18,-14,32,-19,42,-9,27,-25,8,-29,-12,-23,-29,-27]
});
registerMask('conk',{ // A brow like a kerb
  eyes:['low','low'],tense:['dart','low'],side:1,gasp:2,
  teeth:[-33,-29,-25,-14,-17,-24,17,-24,25,-14,33,-29,22,-36,-22,-36]
});

const shoe=(color,s=1)=>({box})=>{box(ink,0,.05*s,.08*s,.34*s,.1*s,.52*s);box(color,0,.17*s,.05*s,.3*s,.16*s,.42*s);};

// ---- Oi ---------------------------------------------------------------------

export function buildOi(part,body,face){
  const rig=joint(body,0,0,0);
  // A stepladder: two A-frames that take turns.
  const frames=sides.map(d=>part(rig,({box})=>{
    for(const s of sides)box(blue,s*.42,-.86,0,.13,1.8,.13,0,0,s*.09);
    for(let i=0;i<4;i++)box(i%2?gold:blue,0,-.34-i*.38,0,.8+i*.07,.1,.16);
    for(const s of sides)box(ink,s*.5,-1.72,0,.2,.12,.24);
  },0,1.74,d*.1));
  const top=joint(rig,0,1.78,0);
  const man=part(top,({box,shell})=>{
    box(ink,0,-.02,0,.66,.1,.52);
    shell([[.02,.24,.2,navy],[.1,.27,.22,blue],[.42,.3,.24,blue]]);
    box(gold,0,.27,.235,.5,.09,.02);
  });
  const head=part(man,({box,drum})=>{
    box(gold,0,.24,0,.56,.5,.5);
    // Hard hat. It is the only thing about him that is respected.
    drum(red,0,.55,0,.36,.24,.22,8);box(red,0,.46,.1,.72,.07,.86);box(wine,0,.67,0,.12,.1,.44);
  },0,.44,0);
  const act=face(head,.56,.257);head.getObjectByName('face').position.y=.23;
  // The horn. Bigger than he is, and he knows it.
  const horn=part(top,({drum,box})=>{
    drum(ink,0,0,.1,.13,.13,.3,8,half);
    drum(red,0,0,.62,.17,.62,.86,8,half);
    drum(gold,0,0,1.1,.62,.72,.12,8,half);
    drum(ink,0,0,1.165,.6,.6,.02,8,half);
    drum(gold,0,0,1.18,.16,.05,.1,8,half);
    box(ink,0,-.24,.3,.1,.3,.12);
  },0,.5,.32);
  // The shout itself. The sim says how far it has come, and it is as wide as
  // the mark on the floor.
  const rings=[red,gold,ink].map((color,i)=>part(body,({box})=>{
    const n=8,r=SHOUT.wide/2-.08-i*.1;
    for(let j=0;j<n;j++){const a=(j+.5)*PI/4;box(color,r*sin(a),r*cos(a),0,2*r*sin(PI/n)+.1,.2,.26,0,0,-a);}
  }));
  const arm=limb(part,top,[.3,.3,.05],.32,.34,{upper:bar(blue,.11),lower:bar(blue,.11),hand:mitt(red,1,.55)});
  const fist=limb(part,top,[-.3,.3,.05],.32,.34,{upper:bar(blue,.11),lower:bar(blue,.11),hand:mitt(red,-1,.55)});
  return (t,k,p,m,w,c)=>{
    const f=feel(t,k,p,c,{size:.8}),still=c.reduce?.3:1;
    body.rotation.set(0,0,0);body.position.set(0,0,0);body.scale.set(1,1,1);
    rig.rotation.set(0,0,0);rig.position.set(0,0,0);top.position.set(0,1.78,0);top.rotation.set(0,0,0);
    horn.scale.setScalar(1);horn.rotation.set(.12,0,0);horn.position.set(0,.5,.32);man.scale.set(1,1,1);head.rotation.set(0,0,0);
    let spread=.17,stride=0,mood;
    const front=k==='strike'?c.extra.front||0:0;
    rings.forEach((g,i)=>{
      const z=front-i*.8;
      g.visible=z>1&&front<SHOUT.reach;g.position.set(0,1.3,z);g.scale.setScalar(min(1,.35+z*.22)*(1-.08*i));
    });
    if(k==='wind'){
      // All the air there is goes into a man this size.
      const u=ease(p/.68),hold=ramp((p-.7)/.3);
      man.scale.set(1+.45*u,1+.12*u,1+.45*u);top.rotation.x=-.3*u;
      horn.position.set(0,.5+.12*u,.32-.1*u);horn.scale.setScalar(1-.12*u+.03*sin(t*60)*hold*still);
      mood=p<.3?'angry':p<.72?'grit':'stun';
    }else if(k==='strike'){
      const u=beat(p,-.05,.06,.5,1);
      top.rotation.x=.3*u;top.position.z=-.12*u;man.scale.set(1-.12*u,1,1-.12*u);
      horn.scale.set(1+.42*u+.06*sin(t*70)*u*still,1+.42*u,1+.3*u);horn.rotation.x=.02;mood='bellow';
    }else if(k==='recover'){
      const pant=abs(sin(t*8));man.scale.set(1+.06*pant,1-.05*pant,1+.06*pant);horn.rotation.x=.75;horn.position.y=.32;top.rotation.x=.12;mood=p<.7?'dazed':'angry';
    }else if(k==='stun'){
      horn.rotation.z=.2*sin(t*34)*(1-p)*still;horn.rotation.x=.4;top.rotation.z=.16*sin(t*7);top.rotation.x=.08*sin(t*5);mood='dazed';
    }else if(k==='down'){
      // The ladder does the splits. He keeps the horn.
      const u=ease(p/.13)*(1-ease((p-.82)/.18));
      spread=mix(.17,1.36,u);top.position.y=mix(1.78,.34,u)+.08*beat(p,.12,.17,.18,.3);horn.rotation.x=mix(.12,1.1,u);
      head.rotation.z=.2*sin(t*6)*u;mood=p<.3?'shock':p<.8?'dazed':'angry';
    }else{
      stride=m*sin(t*9);rig.rotation.z=.07*stride;top.rotation.z=-.05*stride;horn.position.y=.5+.02*sin(t*3);mood=m?'angry':'idle';
    }
    if(k==='die')tumble(body,p,c,2.9,.7,.3);
    else if(f.mood){wear(body,f,.3);horn.rotation.x=.6;}
    frames.forEach((g,i)=>{g.position.y=max(.12,1.74*cos(spread+.12*abs(stride)));g.rotation.x=sides[i]*-(spread+.16*stride*sides[i]);});
    arm.send(.2,horn.position.y-.2,.48,1,-.6,-.2,-.4,0,0);
    fist.send(k==='wind'?-.42:-.5,k==='strike'?.75:.2,k==='strike'?.35:.2,-1,-.2,-.3,0,0,.3);
    act(f.mood||mood);
  };
}

// ---- Yoink ------------------------------------------------------------------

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

// ---- Conk -------------------------------------------------------------------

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
