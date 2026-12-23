import * as T from 'three';
import {pink,pinkDeep} from '../../core/palette.js';
import {bake,group,put} from './kit.js';

const {sin,max}=Math;

export function makeYarn(){
  const root=group(),ball=group(root);
  put(ball,bake('yarn/ball',({ball:orb,add})=>{
    orb(pinkDeep,0,0,0,.285,1,16);
    const tones=[pink,0xff6fb9,pinkDeep];
    // Bundles of parallel strands, each wound at its own angle.
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      const off=(j-1.5)*.068,r=Math.sqrt(.3*.3-off*off)+.005*(i%3);
      add(new T.TorusGeometry(r,.036,4,22).translate(0,0,off),tones[(i+j)%3],0,0,0,i*2.4,i*1.13);
    }
  }));
  const tail=put(root,bake('yarn/tail',({tube,ball:orb})=>{
    tube(pink,[[.1,-.27,.12],[.3,-.31,.2],[.5,-.31,.08],[.62,-.31,.26],[.82,-.29,.22],[.86,-.22,.12]],.032,24,6);
    orb(0x62ecd1,.86,-.2,.11,.05,1,10);
  }));
  return {root,update(_state,t=0){
    ball.rotation.set(.3*sin(t*1.9),t*.9,0);
    ball.position.y=.03*max(0,sin(t*3.8));
    tail.rotation.y=.12*sin(t*1.9);
  }};
}
