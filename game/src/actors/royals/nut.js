// Nut. Exactly what it says: a nut with a head in the hole.
import {blue,gold,red} from '../../core/palette.js';
import {registerMask} from '../faces.js';
import {clamp01} from '../../core/math.js';
import {ink,joint} from '../kit/builder.js';
import {PI,sin,sides} from '../kit/curves.js';
import {bar,limb,navy,wine} from '../kit/limbs.js';

registerMask('nut',{ // Two small eyes a long way apart from any idea, and an underbite
  eyes:['low','drop'],tense:['low','low'],side:1,gasp:1,
  teeth:[-40,-26,-30,-26,-27,-13,-19,-13,-17,-26,16,-26,18,-13,26,-13,29,-26,40,-26,31,-41,-31,-41]
});
const fist=s=>({box})=>{
  box(ink,0,-.03,0,.42,.12,.42);box(red,0,.27,0,.62,.54,.56);
  for(const x of [-.2,0,.2])box(red,x,.3,.29,.17,.46,.12);
  box(wine,-s*.34,.2,.12,.16,.3,.34);
};
export function buildNut(part,body,face){
  const rig=joint(body);
  for(const d of sides)part(body,({box})=>{box(ink,0,.05,.06,.46,.1,.62);box(red,0,.2,.04,.42,.22,.54);},d*.42,0,.05);
  // A hex nut lying flat. From the camera's side of things: a hexagon with a head in the hole.
  part(rig,({drum})=>{
    drum(navy,0,-.47,0,.84,1.04,.12,6,0,PI/6);
    drum(blue,0,0,0,1.08,1.08,.84,6,0,PI/6);
    drum(blue,0,.48,0,1.04,.8,.14,6,0,PI/6);
    drum(ink,0,.555,0,.66,.66,.02,12);
    drum(ink,0,-.02,0,1.1,1.1,.09,6,0,PI/6);
  },0,.86,0);
  const head=part(rig,({box})=>{box(gold,0,0,0,.84,.74,.8);box(ink,-.08,.45,0,.1,.2,.1,0,0,.35);box(ink,.09,.43,0,.1,.16,.1,0,0,-.4);},0,1.7,.04);
  const act=face(head,.84,.407,'nut');
  const arms=sides.map(d=>limb(part,rig,[d*.92,1.02,.06],.5,.52,{upper:bar(blue,.3),lower:bar(blue,.3),hand:fist(d)}));
  return (t,k,p)=>{
    rig.position.set(0,0,0);rig.rotation.set(0,0,0);head.position.set(0,1.7,.04);head.rotation.set(0,0,0);
    if(k==='heave'){ // holds something heavy over his head and thinks nothing of it
      for(const a of arms)a.send(a.at.x*1.05,1.95,.1,a.at.x,0,-.6,0,0,0);act('idle');
    }else if(k==='laugh'){
      const b=Math.abs(sin(p*PI*3));rig.position.y=.08*b;head.position.y=1.7+.16*b;head.rotation.x=-.25;
      for(const a of arms)a.send(a.at.x*.55,.72,1.05,a.at.x*2,0,-.4,PI*.9,0,0);act('chuckle');
    }else if(k==='panic'){
      for(const a of arms)a.send(a.at.x*1.6,1.85,.2,a.at.x,0,-.4,0,0,-a.at.x*.5);head.position.y=1.86;act('shock');
    }else if(k==='bicker'){
      // He makes his points slowly and all of them are the same point.
      const jab=Math.abs(sin(p*PI*4));rig.rotation.y=.5;head.rotation.x=.1-.2*jab;head.position.y=1.7+.05*jab;
      arms[0].send(-1.3,.5,.3,-1,.3,-.4,PI,0,-.1);arms[1].send(.75,1.05,.85+.4*jab,1,-.2,-.3,1.5,0,0);act('angry');
    }else if(k==='bonk'){
      head.position.y=1.7-.5*(1-clamp01(p*3-1.6));head.rotation.z=.25*sin(t*9)*(1-p);
      arms.forEach((a,i)=>a.send(sides[i]*1.42,.34,.24,sides[i],.3,-.4,PI,0,sides[i]*.1));act('dazed');
    }else{
      head.position.y=1.7-.03*sin(t*2);head.rotation.z=.09;
      arms.forEach((a,i)=>a.send(sides[i]*1.42,.34,.24,sides[i],.3,-.4,PI,0,sides[i]*.1));act('idle');
    }
  };
}
