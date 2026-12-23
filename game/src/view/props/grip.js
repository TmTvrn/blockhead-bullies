import {ivory,pink,pinkDeep,valley} from '../../core/palette.js';
import {ease,mix} from '../../core/math.js';
import {bake,gloss,group,ivoryShade,put} from './kit.js';
import {eyeRing,faceLens,flash,idle,pinkBall,turnedPost} from './parts.js';

const {PI,sin,exp,min,max}=Math,half=PI/2;

export function makeGrip(style='post',{length=style==='hang'?9:1.05}={}){
  const root=group(),sway=group(root,0,style==='hang'?length:0,0);
  const arm=group(sway,0,style==='hang'?-length:0,0);
  const ball=put(arm,pinkBall(),gloss);
  put(arm,bake(`grip/${style}/${length}`,kit=>{
    const {turn,ball:orb,tube,hoop}=kit;
    if(style==='post'){
      turnedPost(kit,0,0,-length,-.2,.095);
    }else{
      turn([[.1,.31],[.17,.29],[.21,.21],[.235,.12],[.2,.1,ivoryShade],[0,.14]]);
      if(style==='hang'){
        tube(valley.rope,[[0,.28,0],[0,length*.5,0],[0,length,0]],.035,4,6);
        orb(valley.rope,0,.36,0,.075,.8,12);
      }else{
        tube(valley.rope,[[0,.28,0],[.03,.42,0],[0,.6,0]],.018,8,5);
        turn([[.0,.54],[.08,.55],[.05,.61],[.13,.66,ivory],[.36,.83],[.48,1.04],[.5,1.2,pink],[.48,1.36,ivory],[.36,1.55],[.18,1.66],[0,1.69]]);
        hoop(pinkDeep,0,.6,0,.05,.018,half);
      }
    }
  }));
  const eye=faceLens(put(root,eyeRing(),flash));
  let near=0,held=0;
  return {root,update(state=idle,t=0,dt=1/60){
    const k=1-exp(-14*dt);
    near+=((state.near||0)-near)*k;
    held+=((state.held?1:0)-held)*(1-exp(-22*dt));
    const breathe=.035*sin(t*3.1+root.position.x),want=near*.08*(1+sin(t*9));
    ball.scale.set(1+breathe+want+.12*held,1+breathe+want-.16*held,1+breathe+want+.12*held);
    eye.visible=near>.03;
    // Wide and loose at the edge of reach, snug once a mitten can take it.
    eye.scale.setScalar(max(.01,mix(2.5,1.12,ease(near))*(1-.12*held)*min(1,near*4)));
    if(style==='float')arm.position.y=.07*sin(t*1.7+root.position.x*.7)-.12*held;
    if(style==='hang')sway.rotation.z=.018*sin(t*1.3+root.position.x)*(1-held);
    eye.position.copy(arm.position);
    if(style==='hang')eye.position.y=0;
  }};
}
