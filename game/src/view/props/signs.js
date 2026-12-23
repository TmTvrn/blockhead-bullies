// Signs without a word on them.
import * as T from 'three';
import {valley,ivory,ink,pink,pinkDeep,red,blue} from '../../core/palette.js';
import {bake,group,pictures,put,roundRect} from './kit.js';
import {flash} from './parts.js';

const {PI}=Math,half=PI/2;

const signs={
  jump({pip,arrow,bar,dot}){
    bar(ink,0,-.42,.92,.05);pip(-.16,.1,.98);arrow(.33,.02,1.35);
    for(const x of [-.32,-.16,0])dot(pinkDeep,x,-.33,.022);
  },
  handup({pip,arrow,mitt}){
    pip(0,.16,.88);mitt(-.17,-.28,.95,0,1);mitt(.17,-.28,.95,0,-1);
    arrow(-.46,.04,1.05);arrow(.46,.04,1.05);
  },
  punch({pip,mitt,bar,block}){
    pip(-.42,-.04,.95);mitt(.12,-.04,1.15,-1.5708);
    for(const [y,w] of [[.1,.14],[-.04,.2],[-.18,.14]])bar(pinkDeep,-.14,y,w,.032);
    block(.5,-.04,.24,red,.24);
    for(const [x,y,t] of [[.28,.24,.8],[.3,-.32,-.8]])bar(ink,x,y,.11,.034,t);
  },
  grab({pip,mitt,bar,dot}){
    pip(-.42,-.04,.95);bar(pinkDeep,-.06,-.02,.5,.036);
    dot(ink,.4,-.02,.205);dot(pink,.4,-.02,.17);dot(ivory,.45,.05,.04);
    mitt(.2,-.02,1.05,-1.5708);
  },
  clap({mitt,bar,block}){
    block(0,-.04,.26,blue,.2);mitt(-.33,-.04,1.35,-1.5708+.2,-1);mitt(.33,-.04,1.35,1.5708-.2,1);
    for(const [x,y,t] of [[-.16,.33,2],[0,.39,1.5708],[.16,.33,1.14]])bar(ink,x,y,.13,.036,t);
  },
  sling({pip,poly,dot,bar,arrow}){
    for(const s of [-1,1]){bar(ink,.44*s,-.1,.07,.62);dot(ink,.44*s,.2,.095);dot(pink,.44*s,.2,.066);}
    for(const s of [-1,1])poly(pinkDeep,[.44*s,.23,.44*s,.17,.02*s,-.4,-.02*s,-.34]);
    pip(0,-.14,.72);arrow(0,.31,.95);
  },
  bounce({pip,poly,bar,arrow}){
    pip(-.08,.22,.78);arrow(.38,.16,1.35);
    bar(ink,-.08,-.43,.6,.05,0,.004);
    for(const [y,t] of [[-.37,.2],[-.32,-.2],[-.27,.2]])bar(blue,-.08,y,.36,.045,t);
    poly(ink,[-.42,-.23,.26,-.23,.2,-.13,-.36,-.13]);
    poly(red,[-.39,-.22,.23,-.22,.18,-.14,-.34,-.14]);
  }
};
export function makeSign(kind='jump'){
  const root=group();
  put(root,bake('sign/post',({turn})=>turn([
    [0,0],[.24,0],[.26,.06],[.2,.13,valley.trunk],[.1,.17],[.12,.4],[.085,.8],[.085,1.25],[0,1.25]
  ].map(([r,y,c])=>[r,y,c||valley.wood]),0,0,0,14)));
  // Lean the plate back to meet a lens that looks down at it.
  const board=group(root,0,1.13,.2);
  board.rotation.x=-.42;
  put(board,bake('sign/board',({add,ball,hoop})=>{
    ball(valley.wood,0,.72,0,.13,1,14);hoop(pink,0,.63,0,.09,.035,half);
    const slab=(color,w,h,r,z,depth)=>add(new T.ExtrudeGeometry(roundRect(w,h,r),
      {depth,bevelThickness:.025,bevelSize:.025,bevelSegments:2,curveSegments:6}),color,0,0,z);
    slab(valley.wood,1.62,1.2,.22,-.06,.07);
    slab(valley.trunk,1.46,1.04,.17,.0,.022);
    slab(ivory,1.4,.98,.15,.02,.02);
  }));
  const card=put(board,bake('sign/'+kind,kit=>(signs[kind]||signs.jump)(pictures(kit,.068))),flash);
  card.castShadow=card.receiveShadow=false;
  return {root,update(){}};
}
