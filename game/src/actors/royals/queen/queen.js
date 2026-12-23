// The Queen is two trapezoids and a temper: a dress, the same shape upside down
// for hair, and a fan that does the smiling when she does not feel like it.
import {blue,gold,red} from '../../../core/palette.js';
import {ink,joint} from '../../kit/builder.js';
import {PI,sin,cos,half,sides} from '../../kit/curves.js';
import {drawnFace,limb} from '../../kit/limbs.js';
import {makeActing} from './acting.js';
import {moods} from './face.js';

const glove={
  upper:({box},l)=>{box(blue,0,-l/2,0,.2,l,.2);},
  lower:({box,drum},l)=>{drum(red,0,-l*.36,0,.12,.21,l*.72,4,0,PI/4);box(ink,0,-l*.76,0,.21,.06,.21);box(red,0,-l*.9,0,.16,l*.22,.16);},
};
// Backhand to the cheek: three flat fingers together, the little one well out of it.
const lady=s=>({box})=>{
  box(red,0,.1,0,.27,.22,.14);
  box(red,-s*.075,.36,-.01,.1,.36,.11,0,0,s*.06);box(red,s*.035,.38,-.01,.1,.4,.11,0,0,-s*.03);
  box(red,s*.17,.31,-.04,.08,.3,.1,0,0,-s*.5);
  box(red,-s*.18,.13,.05,.1,.2,.1,0,0,s*.7);
};
const grip=()=>({box})=>{box(red,0,.02,0,.28,.26,.28);};
const BLADES=9;
export function buildQueen(part,body){
  const rig=joint(body);
  const shoes=sides.map(d=>part(body,({box})=>{box(red,0,.09,.05,.2,.16,.44);box(ink,0,.02,.05,.22,.05,.46);},d*.28,0,.72));
  const shins=sides.map(d=>part(rig,({box})=>{for(let i=0;i<6;i++)box(i%2?ink:gold,d*.28,.1+i*.16,.5,.13,.16,.13);}));
  const skirt=part(rig,({shell,poly})=>{
    // A plain trapezoid. Ink hem, gold stripe, and a red front cut to the same shape.
    shell([[.06,1.1,.98,ink],[.24,1.045,.93,ink],[.36,1.0,.89,gold],[1.86,.27,.25,blue]]);
    const lean=-Math.atan2(.64,1.5);
    poly(red,[-.56,0,.56,0,.17,1.62,-.17,1.62],.9,0,0,.37,lean);
    poly(gold,[-.62,0,-.54,0,-.15,1.62,-.2,1.62],.905,0,0,.37,lean);poly(gold,[.54,0,.62,0,.2,1.62,.15,1.62],.905,0,0,.37,lean);
  });
  const waist=joint(rig,0,1.84,0);
  part(waist,({box,shell})=>{
    box(ink,0,.03,0,.62,.13,.58);
    shell([[.08,.26,.24,blue],[.52,.42,.32,blue]]);
    // One flat square plate of a collar. The head sits on it like a cake.
    box(ink,0,.57,0,1.22,.09,1.0);box(gold,0,.645,0,1.02,.07,.8);
  });
  const puffs=sides.map(d=>part(waist,({drum})=>{
    drum(red,0,-.02,0,.22,.37,.24,4,0,PI/4);drum(red,0,.19,0,.37,.2,.18,4,0,PI/4);
  },d*.52,.34,0));
  // She leads with the cheek on her left, our right.
  const arms=[limb(part,waist,[-.56,.34,0],.52,.56,{...glove,hand:grip()}),limb(part,waist,[.56,.34,0],.52,.56,{...glove,hand:lady(1)})];
  const neck=joint(waist,0,.68,-.12);
  const skull=joint(neck,0,0,0);skull.scale.setScalar(1.12);
  const head=part(skull,({box,poly})=>{
    box(gold,0,0,0,.92,.92,.88);
    poly(red,[-.47,.47,.47,.47,.47,.27,.3,.4,0,.17,-.3,.4,-.47,.27],.441,.03);
    for(const d of sides)poly(red,[.45,.47,-.45,.47,-.45,.24,-.1,.1,.45,-.4],0,.03,d*.46-.015,0,0,half);
    box(red,0,.02,-.45,.94,.9,.05);
  },0,.46,.1);
  const act=drawnFace(head,.92,.446,'queen',moods).wear;
  const rings=sides.map(d=>part(head,({drum,box})=>{
    box(ink,0,-.06,0,.05,.12,.05);drum(red,0,-.2,0,.0,.12,.16,4);drum(red,0,-.36,0,.12,0,.16,4,PI);
  },d*.51,-.2,.1));
  // Three storeys, each wider than the last. The dress upside down.
  const sizes=[[.46,.57,.4],[.55,.68,.44],[.66,.82,.48]];
  const tiers=[],boxes=[];let parent=head,y=.46;
  sizes.forEach(([a,b,h],i)=>{
    const j=joint(parent,0,y,i?0:-.02);
    boxes[i]=part(j,({shell,box})=>{
      box(ink,0,.03,0,a*1.86,.06,a*1.78);
      shell([[.05,a,a*.95,red],[h,b,b*.95,red]]);
      if(i===1)box(gold,0,h*.52,b*.9,.2,.2,.1,0,0,PI/4);
    });
    tiers.push(j);parent=j;y=h;
  });
  const crown=part(tiers[2],({box,poly})=>{
    box(gold,0,.09,0,.66,.18,.6);
    for(const z of [-.27,.21])poly(gold,[-.33,.17,-.4,.52,-.17,.3,0,.6,.17,.3,.4,.52,.33,.17],z,.07);
    for(const d of sides)poly(gold,[-.26,.17,-.3,.48,-.12,.3,.12,.3,.3,.48,.26,.17],0,.07,d*.3-.035,0,0,half);
    box(red,0,.24,.3,.13,.13,.06,0,0,PI/4);
  },.16,.48,.08);
  const fan=joint(arms[0].hand,0,.1,0);
  const blades=Array.from({length:BLADES},(_,i)=>part(fan,({poly,box})=>{
    poly(i%2?0xf2c800:gold,[-.035,.1,.035,.1,.175,.98,-.175,.98],-.012+i*.004,.02);
    poly(red,[-.175,.98,.175,.98,.2,1.12,0,1.17,-.2,1.12],-.012+i*.004,.02);
    box(ink,0,.18,i*.004,.05,.4,.05);
  }));
  // The fan does the smiling for her.
  const grin=part(fan,({poly})=>{
    const smile=[-41,-2,-26,-12,-17,-23,-9,-14,9,-14,18,-23,26,-12,41,-2,31,-31,13,-45,0,-40,-13,-45,-31,-31];
    poly(ink,smile.map((v,k)=>k%2?v*.0125+.97:v*.0145),.05);
  });

  // What she loses on the way: three boxes and one shoe.
  const [shoe,...hair]=[shoes[1],...boxes].map(o=>{const l=o.clone();l.visible=false;return l;});
  body.add(...hair,shoe);
  // Her wind, as wide as the mark on the floor.
  const gusts=[red,gold,ink].map((color,i)=>part(body,({box})=>{
    for(let j=0;j<7;j++){const a=(j-3)*.42;box(color,1.55*sin(a),.9+.5*cos(a)-.18*i,.7*cos(a),.66,.2,.2,0,a,-a*.3);}
  }));
  return makeActing({rig,shoes,shins,skirt,waist,puffs,arms,neck,rings,tiers,boxes,crown,blades,grin,hair,shoe,gusts,act});
}
