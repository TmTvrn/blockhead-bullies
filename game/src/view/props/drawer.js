import * as T from 'three';
import {valley} from '../../core/palette.js';
import {ease} from '../../core/math.js';
import {bake,gloss,group,ivoryShade,matte,put,roundRect,turned} from './kit.js';
import {idle,pinkBall} from './parts.js';

const {PI,sin,max,round}=Math,half=PI/2;

export function makeDrawer(w=3,h=1.2,d=2.4){
  const root=group();
  put(root,bake(`drawer/${w}/${h}/${d}`,({add,box})=>{
    const [a,b]=valley.plank,lip=.14;
    // Boards on the walkable top line up with nothing on purpose: it is furniture.
    const boards=max(2,round(d/.62)),step=(d-lip)/boards;
    for(let i=0;i<boards;i++)box(i%2?a:b,0,h/2-.05,-lip-step*(i+.5),w-.1,.1,step-.03);
    box(valley.clayBand,0,-.06,-d/2-lip/2,w-.16,h-.12,d-lip);
    for(const s of [-1,1])box(valley.wood,s*(w/2-.06),-.04,-d/2,.08,h-.16,d-.1);
    const slab=(color,sw,sh,r,z,depth)=>add(new T.ExtrudeGeometry(roundRect(sw,sh,r),
      {depth,bevelThickness:.03,bevelSize:.03,bevelSegments:2,curveSegments:5}),color,0,0,z);
    slab(valley.wood,w-.06,h-.06,.12,-lip,lip-.03);
    slab(valley.clayDeep,w-.42,h-.36,.12,-.03,.02);
    slab(a,w-.52,h-.46,.09,-.02,.025);
  }),matte);
  const collar=put(root,bake('drawer/collar',({turn})=>turn([
    [.27,0],[.28,.05],[.24,.09,ivoryShade],[.13,.11],[.11,.18],[.2,.21],[0,.24]
  ])),turned,0,0,.03);
  collar.rotation.x=half;
  const knob=put(root,pinkBall(),gloss,0,0,.42);
  return {root,update(state=idle,t=0){
    // It breathes until it has been used, then it is just a step.
    const shut=1-ease(state.out||0);
    knob.scale.setScalar(1.06+.07*shut*sin(t*3.2+root.position.x));
  }};
}
