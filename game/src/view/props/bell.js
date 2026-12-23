import {ivory,pink,pinkDeep} from '../../core/palette.js';
import {bake,gloss,group,ivoryShade,put,wind} from './kit.js';
import {flag,idle,pennant,ring} from './parts.js';

const {PI,sin,exp,max}=Math,half=PI/2;

export function makeBell(){
  const root=group();
  put(root,bake('bell/post',kit=>{
    const {turn,tube,ball,hoop}=kit;
    turn([[0,0],[.42,0],[.45,.06],[.42,.14,ivoryShade],[.3,.17],[.33,.24],[.24,.32,ivoryShade],[.12,.36],
      [.135,1.2],[.105,2.2,pink],[.11,2.34,ivoryShade],[.17,2.35],[.2,2.43],[.16,2.52,ivoryShade],[.08,2.54],[.13,2.62],[.16,2.72],[.12,2.82],[0,2.86]]);
    tube(ivory,[[0,2.43,0],[.3,2.6,0],[.62,2.62,0],[.78,2.47,0]],.062,18,9);
    ball(ivory,.78,2.44,0,.085,1,14);
    hoop(pink,.78,2.34,0,.055,.02,0,half);
  }));
  const bell=group(root,.78,2.32,0);
  put(bell,bake('bell/bell',({turn})=>turn([
    [0,0],[.09,-.02],[.12,-.08],[.27,-.15],[.37,-.3],[.41,-.48,ivoryShade],[.415,-.52,pink],[.45,-.6],[.52,-.7],
    [.525,-.75,pinkDeep],[.44,-.76],[.36,-.5],[0,-.3]
  ].map(([r,y,c])=>[r,y,c||ivory]).reverse().map((row,i,all)=>[row[0],row[1],all[i+1]?.[2]??ivory]),0,0,0,30)),gloss);
  const clapper=group(bell,0,-.3,0);
  put(clapper,bake('bell/clapper',({ball})=>ball(pink,0,-.5,0,.13,1,16)),gloss);
  const pole=group(root,0,2.0,0);
  const cut=flag(pole,pennant('bell/flag',1.15,.56,[pink,ivory,pink],.3),-.1,0,0);
  cut.rotation.y=PI;
  let open=0;
  return {root,update(state=idle,t=0,dt=1/60){
    wind.value=t;
    const age=state.age??Infinity,swing=state.rung&&age<6?.95*exp(-.85*age)*sin(age*8.4):.035*sin(t*1.6);
    bell.rotation.z=swing;
    clapper.rotation.z=state.rung&&age<6?-.62*exp(-.85*age)*sin(age*8.4-.75):0;
    open+=((state.rung?1:0)-open)*(1-exp(-7*dt));
    const snap=state.rung?ring(age,3.4,13)*.22:0;
    // Rolled tight against the post until it is rung.
    cut.scale.set(max(.05,open+snap),.34+.66*open,1);
  }};
}
