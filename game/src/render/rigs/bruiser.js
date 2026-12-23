import * as T from 'three';
import {classic} from '../../core/palette.js';
import {JAB,HOOK,punchPath,uncoil} from './timing.js';
import {
  PI,sin,cos,max,min,half,sides,ease,pulse,beat,recoil,ink,joint
} from './builder.js';
import {WRIST,crownShape,fistShape,guardShape,grabShape,springGeometry} from './bruiserHands.js';
import {stageActing} from './bruiserStage.js';
import {drawnFace,pair} from './limbs.js';

export {makeFist,makeCrown} from './bruiserHands.js';
export {LANE} from './bruiserStage.js';

const {red,blue,gold}=classic;

// What only his wife and his bedtime can do to him.
const royal={
  love:[
    ...pair([23,3,43,24,38,36,30,37,23,29,16,37,8,36,3,24]),
    ...pair([23,10,36,24,33,30,29,30,23,23,17,30,13,30,10,24],red,.004),
    [ink,[-30,-12,-18,-10,-6,-17,6,-17,18,-10,30,-12,17,-29,-15,-29]]
  ],
  bawl:[
    ...pair([4,10,20,31,42,20,40,10,22,20,8,3]),
    [ink,[-34,-4,34,-4,42,-46,-42,-46]],
    ...pair([24,-4,13,-4,18,-15],gold,.004),[red,[-26,-43,26,-43,12,-28,-10,-27],.004]
  ],
  meek:[...pair([8,6,8,27,31,27,31,6]),[ink,[-15,-22,15,-22,15,-28,-15,-28]]]
};

export function buildBruiser(part,body,face){
  const arm=new T.Vector3(),unwind=new T.Quaternion();
  // Four triangular flaps meet at one point. Open the same hinges into a sliding net.
  const chest=part(body,({box})=>{
    for(const d of sides){
      box(red,0,0,.779*d,1.864,.175,.31);
      box(red,d*.779,0,0,.31,.175,1.256);
    }
    box(0xa21831,0,-.07,0,1.26,.042,1.26);
  });
  const head=part(chest,({box})=>box(gold,0,0,0,.775,.775,.775),0,.349,0);
  const plain=face(head,.775),bare=head.children[head.children.length-1];
  const mug=drawnFace(head,.775,.395,'king',royal);
  const act=mood=>{
    const own=mood in royal;
    bare.visible=!own;mug.mesh.visible=own;
    if(own)mug.wear(mood);
    else plain(mood);
  };
  head.rotation.order='YXZ';
  const wings=[];
  for(let i=0;i<4;i++){
    const corner=joint(chest);
    corner.rotation.y=i*half;
    wings.push(part(corner,({poly})=>{
      poly(red,[-.929,0,.929,0,0,-2.052],-.049,.098);
    },0,-.049,.914));
  }
  // Ermine is hard to come by on a building site. Hazard tape is not.
  part(chest,({box})=>{
    for(const d of sides){
      box(gold,0,.03,.8*d,2.06,.2,.42);box(gold,.82*d,.03,0,.42,.2,1.3);
      for(let i=-2;i<3;i++){
        box(ink,i*.42,.04,.8*d,.13,.21,.44);
        if(max(i,-i)<2)box(ink,.82*d,.04,i*.42,.44,.21,.13);
      }
    }
  });
  // The cape is his own triangle again, so he keeps his outline from behind,
  // with a crown on it for anyone who has not noticed the one on his head.
  const cape=part(chest,({poly})=>{
    poly(gold,[-1.04,.05,1.04,.05,.34,-1.86,-.34,-1.86],-.04,.08);
    poly(blue,[-.88,-.02,.88,-.02,.26,-1.7,-.26,-1.7],-.055,.11);
    poly(ink,[-.5,-.86,-.56,-.2,-.25,-.42,0,-.12,.25,-.42,.56,-.2,.5,-.86],-.07,.02);
    poly(gold,[-.41,-.78,-.45,-.36,-.22,-.54,0,-.28,.22,-.54,.45,-.36,.41,-.78],-.085,.02);
  },0,.02,-1);
  const crown=part(head,()=>{},0,.38);
  crown.geometry=crownShape();
  crown.name='crown';
  const limbs=sides.map(d=>{
    const shoulder=joint(chest,d*.759,-.281,0);
    // One unit long, the animator sets the length. The arm ends at the wrist
    // joint and the hand turns around it, so it can look at you or down the arm.
    const stem=part(shoulder,({drum})=>{
      drum(red,d*.5,0,0,.3,.25,1,6,0,0,-d*half);
    });
    const fist=part(shoulder,()=>{});
    fist.name=d<0?'jabGlove':'hookGlove';
    // The cuff locks over the blue fist on the first guarded frame.
    // Swap the baked shape so the glove still takes one draw and stays
    // a single piece during the final knockout.
    const knuckles=fist.geometry=fistShape(d),cuff=guardShape(d),open=grabShape(d);
    const foot=part(chest,({drum})=>{
      drum(red,0,-.06,0,.18,.23,.27,5);
      drum(ink,0,-.21,0,.2,.2,.06,5);
      drum(gold,0,-.545,0,0,.2,.64,4);
    },.341*d,-1.349,0);
    const spring=part(body,()=>{});
    spring.geometry=springGeometry();
    spring.name=d<0?'jabSpring':'hookSpring';
    return {d,shoulder,stem,fist,foot,bare:knuckles,cuff,open,spring};
  });
  const acting=stageActing({body,chest,head,crown,cape,wings,limbs,act});
  function stance(t,k,p,m,w,c){
    const {mode,anger,roar,tuck}=c, recover=k==='recover';
    // Hit-stop holds the wince at age zero. The second beat can continue
    // from a caught hook into its opening, but never through the next tell.
    const age=c.duetAge;
    const duet=age>=0&&age<.42&&c.echo<0&&(k==='idle'||recover&&mode!=='flat'||
      c.deflected&&(k==='jab'||k==='hook'));
    const crush=duet?1-ease((age-.021)/.07):0;
    const spring=duet&&!c.reduce?beat(age,.021,.13,.158,.314):0;
    const settle=duet&&!c.reduce?beat(age,.265,.333,.34,.42):0;
    const press=(c.reduce?.36:1)*crush+.23*settle;
    const jolt=press+spring;
    // A caught punch is spent, but a second punch may still follow. Fold
    // the striking arm up and back without moving the upcoming attack.
    const blocked=c.deflected&&(k==='jab'||k==='hook')?ease((c.time-c.deflectAt)/.057):0;
    const recoilArm=blocked*(1-ease((p-.74)/.26));
    const jab=k==='jab'||k==='strike'?pulse(p,JAB.start,JAB.end)*(1-blocked):0;
    const hook=k==='hook'?pulse(p,HOOK.start,HOOK.end)*(1-blocked):0;
    const firing=max(jab,hook);
    const cock=mode==='hook'||k==='hook'?1:-1;
    const loading=k==='wind'&&(mode==='jab'||mode==='hook');
    const load=loading?ease(p/.51):k==='jab'||k==='hook'?1-ease(p/(cock<0?JAB.start:HOOK.start)):
      mode==='spin'||mode==='flat'?0:w;
    const follow=recover&&(mode==='hook'||mode==='jab')?pulse(p,.224,.54):0;
    const coil=mode==='spin'&&k==='wind'?w:k==='spin'?1-(c.crown&&!c.reduce?uncoil(p):ease(p/.18)):0;
    const spin=k==='spin'?pulse(p,.14,.874):0;
    const flat=k==='flat' ? .64+.36*ease(p/.145):k==='wind'&&mode==='flat' ? .64*w:
      recover&&mode==='flat'?1-ease((p-.168)/.376):0;
    const refold=recover&&mode==='flat'?beat(p,.411,.574,.603,.94):0;
    const count=c.echo;
    const bound=k==='bound'?sin(PI*min(1,p/.84)):0;
    const clap=count>=0?beat(count,.73,.983,1.014,1.23):0;
    const lift=count>=0?beat(count,.008,.59,.74,.976):0;
    const flop=recover&&mode==='spin'&&count<0?pulse(p,.263,.571):0;
    const reel=recover&&mode==='spin'?recoil(p,2.19):0;
    const inhale=k==='roar'?beat(p,0,.143,.182,.358):0;
    const shake=roar*sin(38*t);
    // Wind the arms wide, then throw both fists up on the shockwave.
    const cheer=k==='roar'?beat(p,.528,.67,.729,.893):0;
    const free=1-max(load,coil,spin,flat,roar,firing);
    const stomp=m*Math.abs(sin(t*5));
    chest.position.y=2.147+.064*stomp-.123*load-.23*spin-1.889*flat-(.267-.119*anger)*flop+.075*follow+
      .255*sin(PI*flop)+.495*sin(PI*flat)+.142*refold+.313*roar-.194*inhale+.044*shake;
    const turn=k==='spin'?(6+2*anger)*PI*ease(p):0;
    // Retract the shoulder on the loaded side. Drive it through the
    // centerline on release while the head tracks the promised strike.
    const twist=(cock>0?.72:-.51)*load+.57*jab-(.15+.78*ease(p/HOOK.end))*hook;
    chest.rotation.set(.068*(1-flat)+.127*firing-.185*roar+.1*inhale-.19*recoilArm+.11*spin,
      -1.594*coil+twist+turn+.174*reel,
      (cock>0?-.07:-.17)*load+1.454*flop+.074*shake+.146*follow+.21*recoilArm*cock+.137*spin);
    chest.scale.set(1-.265*flat+.128*roar,1-.764*flat+.087*roar,1-.265*flat);
    for(const flap of wings)flap.rotation.x=.461-2.032*flat-.094*roar;
    // Keep the head looking down the lane while the pyramid spins independently.
    // On Unfold the face hinges up to become the centre tile of the sliding net.
    const size=1.132+.178*anger+.147*roar+.082*cheer+.219*flat;
    const bank=.5*(1-cos(c.yaw));
    const pitch=-.382-.79*bank-.126*anger+.112*refold;
    head.position.y=.498-.049*load+.111*anger+.133*roar-.074*inhale+.079*flat;
    head.scale.setScalar(size);
    head.rotation.set(pitch*(1-flat)-1.47*flat-.068*roar+.03*shake,
      -.96*twist+.11*follow+1.51*coil-turn-(.676+.39*recoilArm)*sin(c.yaw),
      .052*sin(3*t)*free+.211*flop+.244*reel-.226*follow);
    if(bound){
      const tilt=Math.sign(c.yaw)*bound;
      chest.rotation.z+=.29*tilt;
      chest.rotation.x+=.14*bound;
      head.rotation.z-=.41*tilt;
      head.rotation.x-=.19*bound;
      head.rotation.y-=.38*c.yaw*bound;
    }
    // The head faces the audience while the gloves describe the spin.
    // Wait for yaw to lock before blending through a possible ±π seam.
    if(c.crown&&mode==='spin'){
      const faceOn=k==='wind'?ease((p-.51)/.26):k==='spin'?1:
        recover?1-ease(p/(count>=0?.23:.13)):0;
      head.rotation.x+=(-.65-head.rotation.x)*faceOn;
      head.rotation.y+=(-chest.rotation.y-c.yaw+.25*sin(c.yaw)-head.rotation.y)*faceOn;
      head.position.y+=.14*faceOn;
    }
    if(k==='bow'){
      const nod=beat(p,.12,.34,.47,.73);
      chest.rotation.x+=.58*nod;
      chest.position.y-=.34*nod;
      chest.position.z=.33*nod;
    }else chest.position.z=0;
    // The chorus folds the hinged panels back into a pyramid.
    // The head pops into place on the high D.
    const repair=k==='bow'&&c.triangle&&!c.reduce&&t<.76;
    const down=repair?1-ease((t-.065)/.29):0;
    const loose=repair?1-ease((t-.23)/.22):0;
    if(repair){
      const up=beat(t,.105,.26,.31,.44),pop=beat(t,.358,.492,.514,.623);
      chest.position.y+=.27*up-1.26*down;
      chest.rotation.x-=.068*down;
      for(const flap of wings)flap.rotation.x-=2.032*(1-ease((t-.163)/.238));
      head.position.y+=.57*pop-.12*down;
      head.rotation.z+=.34*(1-ease((t-.298)/.215))-.19*pop;
      head.scale.multiplyScalar(1+.15*pop-.086*beat(t,.515,.544,.553,.692));
    }
    const marquee=k==='marquee',bar=p*8;
    const call=marquee?beat(bar,3.62,4.16,4.58,5.6):0;
    const answer=marquee?beat(bar,5.35,5.86,6.02,6.65):0;
    if(marquee){
      chest.rotation.z=.072-.147*call+.098*answer;
      chest.rotation.y=-.14+.375*call-.276*answer;
      head.rotation.y-=chest.rotation.y*.9;
      head.rotation.z=-.053+.11*call-.091*answer;
      chest.position.y-=.104*answer;
      head.scale.multiplyScalar(1.057);
    }
    if(count>=0){
      // Conduct with both hands, then crack the stage on the downbeat.
      chest.position.y+=.19*lift-.397*clap;
      chest.rotation.x+=.28*clap;
      chest.scale.y*=1+.052*lift-.15*clap;
      head.rotation.z+=.143*lift;
    }
    chest.position.x=0;
    if(duet){
      // Pitch the pyramid along the shot without moving its floor anchor.
      // Open both shoulders toward the camera and let the head lag behind.
      const side=sin(c.duetYaw-c.yaw),ahead=cos(c.duetYaw-c.yaw);
      const bend=.32*spring-.13*press,open=-.68*sin(c.yaw)*jolt;
      chest.position.x=side*.48*spring;
      chest.position.z=ahead*.48*spring;
      chest.position.y+=.45*spring-.5*press;
      chest.scale.x*=1+.22*press;
      chest.scale.y*=1-.255*press+.118*spring;
      chest.scale.z*=1+.16*press;
      chest.rotation.x+=ahead*bend;
      chest.rotation.z-=side*bend;
      chest.rotation.y+=open;
      head.position.y+=.145*spring;
      head.scale.multiplyScalar(1+.173*jolt);
      head.rotation.x-=.77*ahead*bend;
      head.rotation.y-=.81*open;
      head.rotation.z+=side*bend-.18*spring;
    }
    if(repair&&t<.535)act(t<.26?'dazed':'shock');
    else if(duet&&age<.35)act(age<.052?'stun':age<.26?'shock':'dazed');
    else act(clap>.52?'bellow':lift>.23?'smug':call>.53?'wink':answer>.42?'grit':k==='bow'?'chuckle':roar>.16?'bellow':flop>.177||recoilArm>.05?'shock':refold>.17?'dazed':follow>.24?(c.deflected?'dazed':'smug'):
      anger>.45?'rage':spin>.42?'smug':firing>.15?'grit':load>.71&&cock>0?'wink':load>.71?'angry':'idle');
    for(const {d,shoulder,stem,fist,foot,bare:knuckles,cuff} of limbs){
      fist.geometry=c.guarded?cuff:knuckles;
      const pull=load*(d===cock?1:-.72);
      // The costume is reused after the curtain. Quaternion blends can
      // rotate the unused axes too, so author the whole pose every time.
      shoulder.rotation.x=0;
      foot.rotation.y=0;
      shoulder.rotation.y=-d*(.102+.061*sin(t*4)*d*free-.566*pull+.501*inhale);
      shoulder.rotation.z=d*(.066+.104*sin(t*5+d)*free+.385*pull+
        .674*roar+.341*cheer+.068*shake+.245*anger*(1-max(flat,spin,coil,firing,roar))+.325*tuck-.371*follow+
        (d===cock?.91:-.36)*recoilArm);
      shoulder.rotation.z+=d*(.83*lift-1.347*clap);
      if(k==='bow'&&d>0&&c.triangle)shoulder.rotation.z+=.49;
      const stretch=1+.548*spin+.4*coil+.573*roar+.24*load-.318*inhale+.26*lift+.47*clap;
      // Knuckles to the crowd at rest, straight down the arm for anything thrown.
      let along=max(spin,coil,flat);
      let length=.52+.62*(stretch-1);
      length+=(.27+.716*(stretch-1)-length)*along;
      if(k==='bow'&&d>0&&c.triangle)length+=.4;
      if(d===cock&&(loading||k==='jab'||k==='hook'||k==='strike')){
        // Solve the telescoping arm in shoulder space. Body twist must
        // never bend the jab or pull the hook away from the painted arc.
        const end=d<0?JAB.end:HOOK.end;
        const weight=loading?load:(1-blocked)*(1-ease((p-end)/(1-end)));
        punchPath(arm,d<0,loading?0:p).sub(chest.position)
          .applyQuaternion(unwind.copy(chest.quaternion).invert()).sub(shoulder.position);
        shoulder.rotation.y+=(Math.atan2(-d*arm.z,d*arm.x)-shoulder.rotation.y)*weight;
        shoulder.rotation.z+=(Math.atan2(d*arm.y,Math.hypot(arm.x,arm.z))-shoulder.rotation.z)*weight;
        length+=(arm.length()-WRIST-length)*weight;
        along+=(1-along)*weight;
      }
      if(duet){
        shoulder.rotation.y*=1-jolt;
        shoulder.rotation.z=shoulder.rotation.z*(1-jolt)+d*(.87*spring-.41*press);
        length+=.3*spring+.16*press;
      }
      stem.scale.x=length;
      const bend=1.22*(1-along),tilt=.12+.3*max(0,pull)+(k==='spin'?p*4*PI:0)-.2*roar;
      fist.rotation.set(tilt,d*(half-bend),0);
      fist.position.set(d*(length+WRIST*cos(bend)),-sin(tilt)*sin(bend)*WRIST,cos(tilt)*sin(bend)*WRIST);
      fist.scale.setScalar(1+.212*anger+.185*roar+(d===cock?.155*load+.113*firing:0));
      foot.rotation.z=d*(.452+.493*spin+.249*roar+.43*spring);
      foot.rotation.x=.503*m*d*sin(t*11)+spin*1.32+coil+.884*tuck+.531*reel*d;
      foot.position.y=-1.349+.21*load+.31*spin+1.198*flat+.132*m*max(0,d*sin(t*11))+.284*inhale+.24*press;
      if(repair){
        foot.position.y+=1.17*down;
        foot.rotation.z+=.87*d*down;
        shoulder.rotation.z+=d*(.31*down-(d>0?.49:0)*loose-.49*beat(t,.207,.29,.33,.48));
        stem.scale.x*=1-.999*loose;
        fist.position.x+=d*(d>0?.14:.61)*loose;
        fist.rotation.x+=d*2.35*loose;
      }
    }
    if(marquee)acting.poster(call,answer,sin(bar*PI));
  }
  return (t,k,p,m,w,c)=>{
    acting.reset();
    if(!c.extra.stage)return stance(t,k,p,m,w,c);
    // Nobody reads his face on the back of a cube, so the stage always borrows
    // the crown duel's spin with its eyes on the camera.
    if(c.mode==='spin')c.crown=true;
    if(k==='roar'&&!c.extra.enraged)c.anger*=1-ease((p-.8)/.2);
    if(acting.owns(k,c))stance(t,'idle',0,0,0,c);
    else stance(t,k,p,m,w,c);
    acting.pose(t,k,p,m,c);
  };
}
