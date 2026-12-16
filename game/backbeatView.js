import * as T from 'three';
import {solid} from './relayView.js';
import {BAR} from './backbeat.js';

const ink=0x211734,ivory=0xffeed0,red=0xff3154,honey=0xffba44,mint=0x57ffdf;
const {min,max,sin,PI}=Math;
const sat=x=>min(1,max(0,x));

// One rigid row, including all the key tops and sharps. It comes out of
// the existing concert organ. Only the front rail is live, never the tail.
export function makeRoll(){
  const keys=solid((box,drum,panel)=>{
    box(0,.105,-.88,20,.21,1.66,ink,.07);
    const n=22,step=20/n;
    for(let i=0;i<n;i++){
      const x=(i-10.5)*step;
      box(x,.235,-.97,step-.047,.23,1.37,ivory,.058);
      panel(x,.355,-.36,step-.12,.11,0xffffff);
      if(i<n-1&&i%7!==2&&i%7!==6){
        box(x+step/2,.38,-1.245,.41,.22,.84,ink,.047);
        panel(x+step/2,.493,-1.25,.255,.63,0x49365c);
      }
    }
  },new T.MeshBasicMaterial({vertexColors:true}));
  keys.name='Backbeat';
  keys.visible=false;
  return keys;
}

export function drawRoll(keys,d,b,t,reduce){
  const returned=!!b.returned,spent=returned||b.passed;
  const lifted=sat((t-b.at)/BAR.lead);
  const fold=returned?sat((t-b.returned)/BAR.turn):0;
  const charge=reduce?0:sin(lifted*PI);
  const z=b.z;
  keys.visible=true;
  keys.position.z=z;
  const rise=reduce?1:.46+.54*lifted+.42*charge;
  keys.scale.y=rise*(1-fold*fold);
  keys.scale.z=1-.25*charge;
  keys.rotation.x=reduce?0:.18*charge+.24*sin(fold*PI);
  if(returned)keys.material.color.setRGB(.16,1.12,1.17);
  else if(spent)keys.material.color.setRGB(.32,.22,.39);
  else keys.material.color.setRGB(1,1-.44*lifted,.85-.5*lifted);
  if(spent&&!returned)return;
  const line=returned?mint:red;
  // Hold the edge a little above the chamfer so it reads as one lip
  // even when the projection is shallow in the close camera.
  const y=.342*keys.scale.y;
  d.strip(0,z-.244,20,.49,0,ink,1,y);
  d.strip(0,z-.213,20,.425,0,line,1,y+.01);
  d.strip(0,z-.143,20,.105,0,ivory,1,y+.016);
  if(returned)return;
  // Sparse chevrons travel in the direction the keys will take. The
  // unmarked middle stays clear for Pip's feet and the timing diamonds.
  const drift=reduce?0:(2*lifted)%1;
  for(const x of [-8,-4,4,8]){
    for(let i=0;i<2;i++){
      const at=z+.67+.97*(i+drift);
      const fade=i===0?1:1-drift;
      d.arrow(x,at,0,1.29,ink,fade);
      d.arrow(x,at,0,1.01,b.launched?ivory:honey,fade);
    }
  }
}
