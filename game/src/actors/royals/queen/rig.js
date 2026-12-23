// Puts the Queen into one pose. A routine names only what is different from
// standing straight, and everything it does not name goes back to where it was.
import {clamp01,mix} from '../../../core/math.js';
import {sin,abs,sides} from '../../kit/curves.js';

const NONE=[0,0,0];
// How far each box of hair sits above the one below it.
const STACK=[.46,.4,.44];

export function makeRig(parts){
  const {rig,shoes,shins,skirt,waist,puffs,arms,neck,rings,tiers,boxes,crown,blades,grin,act}=parts;
  // The fan does the smiling, but only when it is open.
  function spread(a){
    blades.forEach((b,i)=>b.rotation.z=-(i-(blades.length-1)/2)*.29*a);
    grin.visible=a>.6;grin.scale.set(clamp01((a-.5)*2),1,1);
  }
  // `lost` is how many boxes of hair are gone.
  function pose({lean=0,tilt=0,nod=0,roll=0,turn=0,squash=0,lift=0,pop=NONE,tower=0,sway=0,crownUp=0,crownRoll=-.16,
    hand=[.62,-.1,.3],handRot=NONE,pole=[1,-.4,-.4],fanAt=[-.95,.1,.35],fanRot=[0,.3,.3],fanPole=[-1,-.3,-.4],open=0,mood='idle',tip=0,ears=0},lost){
    const high=abs(sin(tip)),step=clamp01(-tip*4);
    rig.position.set(0,lift+.98*high,0);rig.rotation.set(tip,0,roll*.4);
    skirt.scale.set(1+.22*squash,1-.2*squash,1+.22*squash);
    waist.position.y=1.84*(1-.2*squash);waist.rotation.set(lean,turn,roll);
    neck.rotation.set(tilt,nod,sway);
    tiers.forEach((j,i)=>{
      boxes[i].visible=lost<=i;
      j.position.y=(i&&lost>=i?0:STACK[i])+pop[i];j.rotation.set(tower*(i+1)*.5,0,-sway*.45-roll*.2);
    });
    crown.position.y=(lost>2?0:.48)+crownUp;crown.rotation.set(-crownUp*.5,0,crownRoll);
    puffs.forEach(p=>p.position.y=.34-.05*squash);
    arms[1].send(...hand,...pole,...handRot);
    arms[0].send(...fanAt,...fanPole,...fanRot);
    rings.forEach((r,i)=>r.rotation.set(-tilt*.9-lean-tip,0,sides[i]*.12+ears*sides[i]-sway));
    spread(open);act(mood);
    shoes.forEach((s,i)=>{s.position.set(sides[i]*.28,.95*high*step,mix(.72+.3*squash,.62,step));s.rotation.x=tip*1.4*step;});
    shins.forEach(s=>s.visible=tip<-.04);
  }
  return {...parts,pose};
}
