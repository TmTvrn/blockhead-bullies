import * as T from 'three';
import {classic} from '../../core/palette.js';
import {clampSym,wrapAngle} from '../../core/math.js';
import {
  PI,sin,cos,max,half,sides,ease,pulse,beat,recoil,ink,joint
} from './builder.js';

const {red,blue,gold}=classic;

export function buildRotor(part,body,face){
  // A school beanie pulled down over a cube, with somebody's boots hanging
  // out of it. From above: red and blue wedges, a gold propeller, two boots.
  const rig=joint(body);
  const head=part(rig,({box,add})=>{
    box(gold,0,-.21,0,1.16,.92,1.1);
    box(blue,0,.24,.05,1.38,.1,1.36);
    // Eight dome wedges in turn, each two bands tall.
    const ring=(r,y,i)=>{const a=(i+.5)*PI/4;return [r*sin(a),y,r*cos(a)];};
    for(const [tint,odd] of [[red,0],[blue,1]]){
      const xyz=[];
      for(let i=odd;i<8;i+=2){
        const a=ring(.8,.26,i),b=ring(.8,.26,i+1),c=ring(.56,.68,i),d=ring(.56,.68,i+1);
        xyz.push(...a,...b,...d,...a,...d,...c,...c,...d,0,.88,0);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      add(g,tint,0,0,0);
    }
    box(ink,0,.93,0,.13,.3,.13);
  });
  const mood=face(head,1.08,.56);
  head.getObjectByName('face').position.y=-.25;
  const rotor=part(head,({box,poly,drum})=>{
    for(const s of sides){
      // Paddles widen to the tip so a slow spin still reads as a propeller.
      poly(gold,[.1*s,.09,1.3*s,.25,1.3*s,-.25,.1*s,-.09],-.05,.1,0,0,half);
      box(ink,1.56*s,0,0,.55,.1,.5);
    }
    drum(red,0,.06,0,.24,.17,.24,6);
  },0,1.067,0);
  rotor.name='propeller';
  const hips=joint(rig);
  // Long legs run up inside the block. A passenger just pulls out more leg.
  const boots=sides.map(d=>part(hips,({box,shell})=>{
    box(red,0,-.05,0,.17,.96,.17);
    shell([[-.96,.25,.4,ink,.12],[-.88,.25,.4,gold,.12],
      [-.68,.23,.35,gold,.09],[-.64,.2,.21,gold,-.03],[-.42,.24,.24,gold,-.03]]);
    // Pull tab on the heel. An invitation.
    box(ink,0,-.42,-.3,.2,.3,.1);
  },.32*d,-.58,0));
  return (t,k,p,m,_w,c)=>{
    const carry=k==='carry',wind=k==='wind',pass=k==='strike',down=k==='recover'||k==='stun';
    const bank=c.swing||1;
    const ready=wind?ease(p/.6):0;
    const lift=wind?beat(p,.18,.52,.81,1):0;
    const kick=pass?1:wind?ease((p-.74)/.26):down?1-ease(p/.18):0;
    const flop=down?pulse(p,.18,.61):0;
    const bob=sin(5.43*t)*(1-max(ready,kick,flop));
    rig.position.y=1.78+.093*bob-.106*kick-.33*flop-.087*c.land;
    head.rotation.set(-.15-.191*lift+.12*m+.217*flop,
      -c.yaw+.68*sin(c.yaw)+.257*bank*flop,
      .066*bob+bank*(.235*lift-.233*kick+.256*flop)+.37*(down?recoil(p):0),'YXZ');
    rotor.rotation.set(-.122,c.travel||t*7,.071*bob+.352*flop*sin(18*t));
    hips.rotation.y=-.48*sin(c.yaw)*(1-kick);
    for(let i=0;i<2;i++){
      const d=sides[i],boot=boots[i];
      const scissor=d*(.34*sin(9*t)+.16)*(1-max(ready,kick,flop));
      boot.rotation.set(scissor+.33*m-1.33*lift-.59*kick-1.42*flop,
        .1*d+.44*d*flop,d*(.067+.31*lift+.17*kick+.41*flop));
    }
    if(carry){
      // Rated for one. The boots stretch, the blades beg, and he checks with
      // you, then with the cargo, then with you.
      const look=(t*.55)%1,fret=ease((look-.4)/.06)*(1-ease((look-.8)/.06));
      const heave=sin(t*5.2),you=clampSym(wrapAngle(-c.yaw),1.3);
      rig.position.y=1.78+.07*heave;
      head.rotation.set(-.36+.5*fret,you*(1-fret),.09*sin(t*3.1)+.025*sin(t*41));
      head.scale.set(.95,1.08+.04*heave,.95);
      rotor.rotation.set(.05*sin(t*37),t*31,.05*cos(t*33));
      hips.rotation.y=0;hips.position.y=-.35-.05*heave;
      for(let i=0;i<2;i++)boots[i].rotation.set(.1*sin(t*3.1+i),0,.05*sin(t*3.1)-.03*sides[i]);
      mood(fret>.5?'grit':'shock');
      return;
    }
    head.scale.set(1,1,1);hips.position.y=0;
    mood(down?'dazed':pass?'manic':wind?(p<.5?'wink':'grit'):'idle');
  };
}
