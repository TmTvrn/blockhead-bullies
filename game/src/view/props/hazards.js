// What swings, saws and flies on their building sites.
import {blue,gold,ink,ivory,red} from '../../core/palette.js';
import {bake,group,matte,put} from './kit.js';
import {flash,idle} from './parts.js';

const {PI,sin,cos,round,abs}=Math,half=PI/2;

export function makeMallet(len=3,arms=2){
  const root=group();
  put(root,bake('mallet/post',({box})=>{
    box(ink,0,.05,0,1.1,.1,1.1);box(blue,0,.17,0,.86,.14,.86);box(gold,0,.27,0,.62,.08,.62);
    box(ink,0,.45,0,.4,.3,.4);
  }),matte);
  const head=group(root,0,.9,0);
  put(head,bake(`mallet/${len}/${arms}`,({box})=>{
    box(red,0,0,0,.66,.5,.66);box(gold,0,.32,0,.5,.16,.5);box(ink,0,.43,0,.26,.08,.26);
    for(let i=0;i<arms;i++){
      const a=i*2*PI/arms,s=sin(a),c=cos(a),b=(color,x,y,z,w,h,d)=>box(color,x*c+z*s,y,z*c-x*s,w,h,d,0,a);
      b(blue,0,0,len*.5,.26,.26,len);
      b(ink,0,0,.42,.36,.36,.14);b(ink,0,0,len-.5,.36,.36,.14);
      b(red,0,0,len,.98,.78,.74);
      for(const e of [-1,1]){b(gold,.52*e,0,len,.09,.84,.8);b(ink,.64*e,0,len,.17,.72,.68);}
      b(ink,0,.4,len,.3,.03,.3);
    }
  }),matte);
  return {root,update(state=idle){head.rotation.y=state.angle||0;}};
}

export function makeSawRail(len=6){
  const root=group();
  const m=put(root,bake(`rail/${len}`,({box})=>{
    const w=len+1.3;
    box(ink,0,.02,0,w,.04,.62);
    for(const s of [-1,1]){
      box(gold,0,.035,.25*s,w-.12,.05,.08);
      box(red,s*(w/2-.13),.09,0,.26,.18,.62);box(ink,s*(w/2-.13),.185,0,.12,.02,.34);
    }
    const n=round(len/.8);
    for(let i=0;i<=n;i++)box(blue,(i/n-.5)*len,.044,0,.09,.012,.3);
  }),matte);
  m.castShadow=false;
  return {root,update(){}};
}
export function makeRailSaw(){
  const root=group(),car=group(root),axle=group(car,0,.3,0);
  put(car,bake('saw/car',({box})=>{
    box(blue,0,.17,.31,.72,.24,.16);box(blue,0,.17,-.31,.72,.24,.16);
    box(ink,0,.3,.31,.3,.3,.2);box(ink,0,.3,-.31,.3,.3,.2);
  }),matte);
  put(axle,bake('saw/blade',({poly,drum})=>{
    const rim=[],n=12;
    for(let i=0;i<n;i++){
      const a=i*2*PI/n;
      rim.push(.74*cos(a),.74*sin(a),.98*cos(a+.1),.98*sin(a+.1));
    }
    poly(gold,rim,-.085,.17);
    drum(ink,0,0,0,.6,.6,.2,12,half);
    drum(gold,0,0,0,.46,.46,.22,12,half);
    drum(red,0,0,0,.27,.27,.5,4,half);
    drum(ink,0,0,0,.11,.11,.86,4,half);
  }),matte);
  return {root,update(state=idle){
    car.position.x=state.x||0;
    axle.rotation.z=-(state.spin||0);
  }};
}

export function makeRocket(){
  const root=group(),body=group(root);
  put(body,bake('rocket',({box,drum})=>{
    drum(red,0,0,.02,.23,.23,.5,8,half);
    drum(gold,0,0,.3,.24,.24,.08,8,half);
    drum(ink,0,0,.44,.21,.06,.2,8,half);
    drum(ink,0,0,-.27,.24,.24,.08,8,half);
    drum(blue,0,0,-.35,.2,.13,.1,8,half);
    for(let i=0;i<4;i++){
      const a=i*half+PI/4,s=sin(a),c=cos(a);
      box(gold,.26*s,.26*c,-.22,.055,.26,.3,0,0,-a);box(ink,.4*s,.4*c,-.24,.07,.06,.34,0,0,-a);
    }
    // One angry square eye per side reads as a face while it homes in.
    for(const s of [-1,1])box(ivory,.095*s,.215,.1,.15,.05,.17);
    for(const s of [-1,1])box(ink,.07*s,.235,.13,.075,.03,.09);
  }),matte);
  const jet=put(body,bake('rocket/jet',({box})=>{
    box(gold,0,0,-.14,.2,.2,.28);box(red,0,0,-.3,.12,.12,.2);
  }),flash,0,0,-.4);
  jet.castShadow=jet.receiveShadow=false;
  return {root,update(state=idle,t=0){
    body.rotation.z=state.spin??t*4;
    const f=.8+.35*abs(sin(t*31));
    jet.scale.set(1.15-.2*f,1.15-.2*f,f);
  }};
}
