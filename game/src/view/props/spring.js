import * as T from 'three';
import {blue,gold,ink,red} from '../../core/palette.js';
import {ease} from '../../core/math.js';
import {bake,group,matte,put} from './kit.js';
import {idle,ring} from './parts.js';

const {PI,sin,cos,max}=Math,half=PI/2;

export const octagon=PI/8;
export function makeSpring(){
  const root=group();
  put(root,bake('spring/base',({drum,box})=>{
    drum(ink,0,.03,0,.72,.72,.06,8,0,octagon);
    drum(ink,0,.09,0,.62,.56,.07,8,0,octagon);
    for(let i=0;i<4;i++)box(gold,.6*cos(i*half+PI/4),.08,.6*sin(i*half+PI/4),.13,.05,.13,0,-i*half-PI/4);
  }),matte);
  const coil=put(root,bake('spring/coil',({add})=>{
    const pts=[];
    for(let i=0;i<=42;i++){const a=i*2.75*2*PI/42;pts.push(new T.Vector3(.43*cos(a),i/42,.43*sin(a)));}
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),44,.075,5,false);
    // The coil is scaled in y, so keep its wire thin that way at rest.
    add(g,blue,0,0,0,0,0,0,true);
  }),matte,0,.12);
  const cushion=put(root,bake('spring/cushion',({drum,poly})=>{
    drum(ink,0,-.185,0,.66,.72,.05,8,0,octagon);
    drum(red,0,-.12,0,.78,.866,.1,8,0,octagon);
    drum(red,0,-.045,0,.866,.8,.05,8,0,octagon);
    drum(ink,0,-.02,0,.8,.79,.02,8,0,octagon);
    drum(red,0,-.01,0,.735,.725,.02,8,0,octagon);
    for(const z of [-.34,.02,.38])
      poly(ink,[-.42,.0,0,-.27,.42,.0,.42,.17,0,-.1,-.42,.17].map((v,i)=>i%2?-v:v),z-.02,0,0,.004,-half);
    // Little gold teeth on the skirt show the squash from low angles.
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      poly(gold,[-.13,-.035,.13,-.035,0,.045],.79*cos(a),0,.79*sin(a),-.115,0,a);
    }
  }),matte);
  return {root,update(state=idle){
    const y=.55-.33*ease(state.press||0)+(1-(state.press||0))*.42*ring(state.age??Infinity,6.5,24);
    const top=max(.2,y),tall=max(.03,top-.33);
    coil.scale.set(1+.16*(.22-tall),tall,1+.16*(.22-tall));
    cushion.position.y=top;
    const squash=1-.32*ease(state.press||0);
    cushion.scale.set(1+.1*(1-squash),squash,1+.1*(1-squash));
  }};
}
