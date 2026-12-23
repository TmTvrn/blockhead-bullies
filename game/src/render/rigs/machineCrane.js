// The Crane. A crane, and also a crane: stilts, a lattice neck, a clamshell
// for a beak, and a counterweight where the tail feathers go.
import {classic} from '../../core/palette.js';
import {mint} from '../../core/valley.js';
import {NECK,TUB,bend} from '../../stage/craneShape.js';
import {PI,sin,cos,max,abs,half,sides,ramp,ease,beat,ink,joint} from './builder.js';
import {limb,mix,navy,wine} from './limbs.js';
import {buildBolt} from './bolt.js';
import {buildNut} from './nut.js';

const {red,blue,gold}=classic;

// Four rails and a zigzag, from 0 down to -l.
const lattice=(color,l,w,to=w)=>({box})=>{
  const n=Math.round(l/.95),step=l/n,at=y=>mix(w,to,-y/l)/2;
  for(const x of sides)for(const z of sides)box(color,x*(w+to)/4,-l/2,z*(w+to)/4,.13,l,.13,z*(w-to)/2/l,0,-x*(w-to)/2/l);
  for(let i=0;i<n;i++){
    const y=-(i+.5)*step,r=at(y),tilt=Math.atan2(step,2*r)*(i%2?1:-1),long=Math.hypot(step,2*r);
    for(const s of sides){
      box(color,0,y,s*r,long,.09,.08,0,0,tilt);
      box(color,s*r,y,0,.08,.09,long,tilt,0,0);
    }
  }
  box(ink,0,0,0,w*1.15,.16,w*1.15);box(ink,0,-l,0,to*1.15,.16,to*1.15);
};
const claw=({box})=>{
  box(ink,0,.16,0,.5,.32,.5);
  for(const a of [-.55,0,.55])box(gold,.62*sin(a),.1,.62*cos(a),.3,.2,.95,0,a,0);
  box(gold,0,.1,-.5,.3,.2,.6);
};

export function buildCrane(part,body,face){
  const frame=joint(body);
  const legs=sides.map(d=>limb(part,body,[d*.85,3.75,-.35],2.35,2.35,{
    upper:({box},l)=>{box(blue,0,-l/2,0,.36,l,.36);box(ink,0,0,0,.6,.5,.6);},
    lower:({box},l)=>{box(blue,0,-l/2,0,.24,l,.24);box(ink,0,0,0,.44,.44,.44);},
    hand:claw
  }));
  part(frame,({box,poly})=>{
    // An egg of steel, with the breast out in front.
    box(gold,0,4.15,-.35,2.3,1.3,2.5);
    poly(gold,[-1.15,3.5,1.15,3.5,.7,4.9,-.7,4.9],.9,.5);
    box(ink,0,3.46,-.35,2.36,.14,2.56);
    for(const d of sides){
      for(let i=0;i<3;i++)box(ink,d*1.16,4.15,-1.2+i*.85,.04,1.3,.32,.5,0,0);
      box(navy,d*1.2,4.3,-.1,.14,.7,1.5,.12,0,0);box(blue,d*1.27,4.24,-.3,.14,.5,1.3,.2,0,0);
    }
  });
  // Three slabs of counterweight, fanned.
  const tail=part(frame,({box})=>{
    box(ink,0,0,-.3,.5,.5,.9);
    for(let i=-1;i<2;i++){
      box(ink,i*.62,.35,-1.1,.56,1.5,.5,-.5,0,-i*.3);
      box(gold,i*.62,.42,-1.16,.6,.34,.52,-.5,0,-i*.3);box(gold,i*.82,.95,-1.42,.6,.34,.52,-.5,0,-i*.3);
    }
  },0,4.2,-1.6);
  // For whoever hangs underneath.
  const rope=part(body,({box})=>{box(ink,0,-.75,0,.07,1.5,.07);box(gold,0,0,0,.24,.2,.24);},0,4.3,-2.9);
  const tub=joint(frame,0,TUB.y-.85,TUB.f);
  part(tub,({shell,box})=>{
    shell([[0,1.0,.72,wine],[.1,1.1,.8,red],[1.0,1.42,.98,red]]);
    box(ink,0,1.0,0,2.9,.14,2.02);
    for(const d of sides)box(gold,d*.9,.55,.93,.3,.3,.08,0,0,PI/4);
  });
  const riders=[buildNut,buildBolt].map((make,i)=>{
    const seat=joint(tub,sides[i]*.62,i?-.5:.3,0);seat.scale.setScalar(i?.82:.7);
    return {seat,play:make(part,seat,face)};
  });
  const upper=part(frame,lattice(blue,NECK.upper,.72,.6));
  const lower=part(frame,lattice(red,NECK.lower-2,.6,.42));
  // The way up. Everything Pip can use wears mint.
  const hook=part(frame,({box,poly})=>{
    box(ink,0,-.12,0,.09,.45,.09);box(mint,0,-.36,0,.42,.26,.3);
    poly(gold,[-.09,-.45,.09,-.45,.09,-.68,.3,-.78,.3,-1.0,.12,-1.16,-.16,-1.14,-.32,-.98,-.32,-.82,-.17,-.82,-.13,-.96,.06,-.98,.13,-.88,-.09,-.74],0,.16,0,0,0,half);
  });
  const head=joint(lower,0,-(NECK.lower-2),0);
  part(head,({box,drum})=>{
    box(red,0,-.3,0,.95,.8,1.05);
    // Site cones, worn as a crest.
    for(let i=0;i<3;i++){
      drum(gold,0,.12-i*.12,.62+i*.12,.2,.05,.62-i*.08,6,1.9+i*.3);
      drum(ink,0,.12-i*.12,.66+i*.12,.16,.12,.14,6,1.9+i*.3);
    }
    for(const d of sides){box(ink,d*.5,-.3,.12,.1,.62,.62);box(gold,d*.56,-.3,.12,.1,.46,.46);}
  });
  const pupils=part(head,({box})=>{for(const d of sides)box(ink,d*.62,-.3,.12,.06,.2,.2);});
  const jaws=sides.map(d=>part(head,({poly,box})=>{
    const cut=p=>p.map((v,i)=>i%2?v:v*d);
    poly(gold,cut([0,.1,.52,.05,.46,-.7,.06,-1.36,0,-1.3]),-.4,.8);
    poly(ink,cut([0,.14,.56,.09,.55,-.1,0,-.05]),-.44,.88);
    box(ink,d*.03,-.72,0,.06,1.1,.7);
  },0,-.68,0));

  const e={};
  // Points the neck at a place in its own plane.
  function reach(f,y,open=0){
    bend(f,y,e);
    upper.position.set(0,NECK.y,NECK.f);upper.rotation.x=Math.atan2(-(e.f-NECK.f),-(e.y-NECK.y));
    lower.position.set(0,e.y,e.f);lower.rotation.x=Math.atan2(-(e.ef-e.f),-(e.ey-e.y));
    hook.position.set(0,e.y-.1,e.f);
    jaws.forEach((j,i)=>j.rotation.z=sides[i]*open);
  }
  const stand=(spread=0)=>legs.forEach((l,i)=>l.send(sides[i]*(1.05+spread),.02,-.1,0,.2,-1));
  return (t,k,p,m,w,c)=>{
    const {extra,reduce}=c,still=reduce?.3:1,far=extra.reach??6.5;
    let act='idle',ap=p,wild=0,duck=0;
    frame.position.set(0,0,0);frame.rotation.set(0,0,0);tail.rotation.set(.05*sin(t*2),0,0);
    pupils.position.set(0,0,0);tub.rotation.set(0,0,0);hook.rotation.x=.12*sin(t*2.3);
    for(const r of riders)r.seat.visible=!extra.empty;
    rope.visible=!!extra.load;
    stand();
    if(k==='wind'){
      // Up, up, and a look down the beak first.
      const u=ease(p/.62),q=ramp((p-.64)/.36);
      reach(mix(7.6,7.1,u),mix(5.3,9.6,u)+.06*still*sin(t*44)*q,.5*u);
      frame.rotation.x=-.07*u;act='heave';
    }else if(k==='strike'){
      const u=p*p;reach(mix(7.1,far,u),mix(9.6,.1,u),.35*(1-u));frame.rotation.x=mix(-.07,.1,u);act='heave';
    }else if(k==='lift'){
      const u=ease(p);reach(mix(far,7.3,u),mix(.1,8.4,u),.3*u);act='heave';
    }else if(k==='stuck'){
      // It pulls. The floor pulls back.
      const tug=max(0,sin(t*9))**3*still,jolt=beat(p,0,.02,.03,.12);
      reach(far,.1);
      tail.rotation.x=.3*tug;pupils.position.y=.1*sin(t*18)*still;
      stand(.12*tug);tub.rotation.z=.05*sin(t*18)*tug+.1*jolt;act='panic';
    }else if(k==='free'){
      const u=ease(p/.5);reach(mix(far,7.6,u),mix(.1,6,u)-1.1*beat(p,.4,.6,.7,1),.6*beat(p,.2,.3,.5,.8));frame.rotation.x=-.12*beat(p,.1,.3,.5,1);
    }else if(k==='stomp'){
      const u=ease(p/.55),q=ramp((p-.86)/.14);
      reach(7.5-.3*u,5.4+1.6*u);frame.rotation.z=.16*u*(1-q);frame.position.y=.25*u*(1-q)-.25*q;
      legs[1].send(1.05,2*u*(1-q*q),.3*u,0,.2,-1);act='laugh';ap=(p*2)%1;
    }else if(k==='roar'){
      const u=beat(p,.08,.3,.72,1);
      reach(7.6-.6*u,5.3+4.4*u,.55*u*abs(sin(t*13)));tail.rotation.x=.5*u;act='laugh';ap=(p*2)%1;
    }else if(k==='reel'){
      // The boom comes back. It always comes back.
      const u=ease(p/.13)*(1-ease((p-.72)/.28)),hit=beat(p,.12,.15,.17,.4);
      reach(mix(far,-2.7,u),mix(.1,9.3,u)-.9*hit+.35*still*sin(t*7)*u,.4*u);
      frame.rotation.x=-.16*hit;frame.rotation.z=.07*sin(t*6)*(1-p)*still;tub.rotation.x=-.2*hit;
      stand(.3*hit);act=p<.55?'bonk':'bicker';ap=p<.55?p/.55:(p-.55)/.45;wild=1-p;
    }else if(k==='haywire'){
      // It has bitten something. It is its own tail. It lifts.
      const u=ease(p/.26),lift=ease((p-.36)/.2),kick=t*15;
      reach(mix(7,-4.2,u),mix(8,6.5,u)+3*sin(PI*u)+.2*lift,.5*(1-ramp((p-.24)/.05)));
      tail.rotation.x=.55*lift;
      frame.position.y=1.5*lift;frame.rotation.z=.16*still*sin(t*5)*lift;frame.rotation.x=.12*sin(t*3.1)*lift;
      legs.forEach((l,i)=>l.send(sides[i],mix(0,1.6+.45*sin(kick+i*PI)*still,lift),-.1+.8*cos(kick+i*PI)*still*lift,0,.2,-1));
      tub.rotation.z=.1*sin(t*21)*still;act='panic';duck=u;
    }else if(k==='sway'){
      const s=sin(p*PI*5.2)*(.05+.2*p)*mix(.5,1,still);
      reach(7.4+1.4*p+s*3,6.4-.8*p,.12);frame.rotation.z=s;frame.rotation.x=.16*p*p;tail.rotation.x=-.4*p;
      pupils.position.y=-.12;
    }else if(k==='topple'||k==='wreck'){
      const u=k==='wreck'?1:p*p,hit=k==='wreck'?0:beat(p,.96,.99,1,1.2);
      // Flat on its face, neck out, and that makes a bridge.
      frame.position.y=-3.25*u;frame.rotation.x=.04*u;frame.rotation.z=.2*(1-u);
      reach(mix(8.8,12.6,u),mix(5.6,3.75,u),.12+.4*hit);
      legs.forEach((l,i)=>l.send(sides[i]*mix(1.05,2.7,u),mix(.02,.12,u),mix(-.1,-1.9,u),sides[i]*u,.6,-1+u,0,sides[i]*.9*u,0));
      hook.rotation.x=-.02*u;pupils.position.y=-.12;tail.rotation.x=-.3*u;
    }else{
      // It walks like a hen. The head stays where it was and then catches up.
      const step=(t*1.5)%1,peck=m*(step<.72?-.35*step/.72:-.35*(1-ease((step-.72)/.28)));
      reach(7.6+peck+.1*sin(t*1.3),5.3+.16*sin(t*1.9),.06);
      frame.position.y=.07*m*abs(sin(t*1.5*PI));frame.rotation.z=.045*m*sin(t*1.5*PI);
      if(m)legs.forEach((l,i)=>{const a=t*1.5*PI+i*PI;l.send(sides[i]*1.05,.02+.7*max(0,sin(a)),-.1+.6*cos(a),0,.2,-1);});
      act=t%9<2.6?'bicker':'idle';ap=(t%9)/2.6;
    }
    if(!extra.empty)riders.forEach((r,i)=>{
      r.play(t+i*.4,act==='heave'&&i?'laugh':act,ap,0,0,c);
      r.seat.rotation.z=.12*wild*sin(t*8+i)*still;
      r.seat.position.y=(i?-.5:.3)+(act==='panic'?.12*abs(sin(t*11+i*1.7))*still:0)-.75*duck;
    });
  };
}
