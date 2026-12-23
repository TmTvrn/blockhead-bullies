// Bolt. All thread, no grip.
import {blue,gold,red} from '../../core/palette.js';
import {registerMask} from '../faces.js';
import {ink,joint} from '../kit/builder.js';
import {PI,sin,sides} from '../kit/curves.js';
import {bar,limb,mitt} from '../kit/limbs.js';

registerMask('bolt',{ // Wide awake, wobbly mouth
  eyes:['high','split'],tense:['pinch','pinch'],side:-1,gasp:3,
  teeth:[-35,-16,-24,-24,-13,-15,-2,-24,9,-15,20,-24,33,-15,33,-25,21,-34,10,-25,-1,-34,-13,-25,-24,-34,-35,-26]
});
export function buildBolt(part,body,face){
  const rig=joint(body);
  const legs=sides.map(d=>limb(part,rig,[d*.15,1.22,0],.6,.62,{
    upper:bar(blue,.13),lower:({box},l)=>{box(blue,0,-l/2,0,.13,l,.13);box(ink,0,0,0,.2,.2,.2);},
    hand:({box})=>{box(ink,0,.04,.1,.27,.08,.56);box(red,0,.13,.06,.24,.13,.44);}
  }));
  const trunk=joint(rig,0,1.22,0);
  part(trunk,({drum})=>{
    // The thread. Coarse, so it still counts at a distance.
    drum(red,0,.55,0,.21,.21,1.1,8);
    for(let i=0;i<5;i++){drum(red,0,.1+i*.22,0,.21,.34,.08,8,0,0,.12);drum(ink,0,.165+i*.22,0,.34,.21,.05,8,0,0,.12);}
  });
  const neck=joint(trunk,0,1.16,0);
  const head=part(neck,({box,drum})=>{
    box(gold,0,.38,0,.74,.8,.66);
    // His hat is his head. Six sides, a slot, and a brim of washer.
    drum(ink,0,.79,0,.56,.56,.06,6,0,PI/6);
    drum(red,0,.97,0,.52,.52,.3,6,0,PI/6);
    drum(red,0,1.15,0,.52,.4,.07,6,0,PI/6);
    box(ink,0,1.19,0,.66,.02,.1);
  });
  const act=face(head,.8,.337,'bolt');head.getObjectByName('face').position.y=.38;head.getObjectByName('face').scale.x=.74;
  const arms=sides.map(d=>limb(part,trunk,[d*.26,.92,0],.55,.55,{upper:bar(blue,.12),lower:bar(blue,.12),hand:mitt(red,d,.8)}));
  part(arms[1].hand,({box,poly})=>{
    box(gold,0,.1,.12,.17,1.15,.1);box(ink,0,-.38,.12,.2,.12,.12);
    poly(gold,[-.14,.62,-.34,.8,-.34,1.12,-.16,1.2,-.14,.92,.14,.92,.16,1.2,.34,1.12,.34,.8,.14,.62],.05,.14);
  });
  return (t,k,p)=>{
    trunk.position.set(0,1.22,0);trunk.rotation.set(0,0,0);neck.rotation.set(0,0,0);
    const plant=(x=.2,z=0,y=0)=>legs.forEach((l,i)=>l.send(sides[i]*x,y+.02,z,-sides[i]*.9,0,1,0,sides[i]*.3,0));
    if(k==='panic'){
      trunk.rotation.x=-.15;plant(.34);
      arms.forEach((a,i)=>a.send(sides[i]*.5,1.75,.15,sides[i],0,0,0,0,sides[i]*-.2));act('shock');
    }else if(k==='laugh'){
      const b=Math.abs(sin(p*PI*4));trunk.rotation.x=.3+.1*b;neck.rotation.x=-.1;plant(.2,.05);
      arms[0].send(-.18,1.24,.42,-1,-.4,0,.5,0,-.5);arms[1].send(.75,.35,.2,1,0,-.4,0,0,-.5);act('chuckle');
    }else if(k==='bicker'){
      // Six words for every one of Nut's.
      const jab=sin(p*PI*18);trunk.rotation.y=-.55;trunk.rotation.x=.16;neck.rotation.x=.08*jab;plant(.24);
      arms[0].send(-.55,1.1+.14*jab,.55,-1,-.3,0,-.4,0,.4);arms[1].send(.62,1.1-.14*jab,.5,1,-.2,-.3,-.3,0,-.4);act('angry');
    }else if(k==='bonk'){
      trunk.rotation.z=.2*sin(t*11)*(1-p);neck.rotation.z=-.3*sin(t*8)*(1-p);plant(.3);
      arms.forEach((a,i)=>a.send(sides[i]*.42,1.72,.1,sides[i],0,-.3,0,0,sides[i]*-.4));act('dazed');
    }else{
      // Shoulders up, knees in, spanner held like a teddy bear.
      trunk.rotation.z=-.06;neck.rotation.z=.16+.03*sin(t*9);plant(.27);
      arms[0].send(-.4,.12,.3,-1,-.3,-.3,PI,0,.2);arms[1].send(.46,.62,.42,1,-.2,-.3,-.05,0,-.22);act('idle');
    }
  };
}
