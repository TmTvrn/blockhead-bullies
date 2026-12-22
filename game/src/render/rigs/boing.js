import * as T from 'three';
import {classic} from '../../core/palette.js';
import {registerMask} from '../faces.js';
import {PI,sin,cos,half,ramp,ease,beat,recoil,ink} from './builder.js';

const {red,blue,gold}=classic;

// Heavy lids and one buck tooth. The youngest of the Bonk family.
registerMask('boing',{
  eyes:['low','low'],tense:['drop','low'],side:1,gasp:1,
  teeth:[-25,-12,-6,-15,-5,-25,7,-25,8,-15,26,-11,17,-34,4,-37,-14,-35]
});

const REST=.4, SOLE=.16, SIZE=.74;

export function buildBoing(part,body,face){
  const foot=part(body,({drum})=>{
    drum(ink,0,.035,0,.4,.42,.07,8);
    drum(red,0,.115,0,.42,.29,.09,8);
  });
  const spring=part(body,({add})=>{
    const curve=[];
    for(let i=0;i<=24;i++){
      const a=i*PI/6;
      curve.push(new T.Vector3(.2*cos(a),i/24,.2*sin(a)));
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(curve),22,.1,5,false),blue,0,0,0);
  });
  // The cushion is a landing pad. It keeps its colours clear of the face so
  // the same red octagon reads from any side and from straight above.
  const head=part(body,({box,drum})=>{
    box(gold,0,0,0,SIZE,SIZE,SIZE);
    drum(ink,0,-.39,0,.25,.3,.05,8);
    drum(ink,0,.385,0,.385,.385,.035,8);
    drum(red,0,.445,0,.375,.31,.095,8);
  });
  const badge=part(head,({poly})=>
    poly(ink,[-.235,.13,-.235,-.02,0,-.215,.235,-.02,.235,.13,0,-.065],0,0,0,0,-half),0,.4965);
  const act=face(head,SIZE);
  // Snores drift up over his head and always turn to the camera.
  const snores=[0,1].map(()=>part(body,({poly})=>
    poly(ink,[-.12,.13,.12,.13,.12,.06,-.03,-.06,.12,-.06,.12,-.13,-.12,-.13,-.12,-.06,.03,.06,-.12,.06],-.025,.05)));
  spring.name='spring';
  spring.matrixAutoUpdate=false;
  return (t,k,p,m,w,c)=>{
    const sleep=k==='sleep',strike=k==='strike',recover=k==='recover',squash=k==='squash',wind=k==='wind';
    const breath=.5-.5*cos(t*1.9);
    let coil=REST,lift=0,fat=0,nod=0,tilt=0,turn=0,kick=0,mood='idle';
    if(sleep){
      coil-=.14-.065*breath;
      fat=.055-.075*breath;
      nod=.21-.1*breath;tilt=.13+.035*sin(t*.95);
      mood='blink';
    }else if(wind){
      // Eyes open first, then he sits down on his own spring.
      const q=ease((p-.1)/.6);
      coil+=.05*beat(p,0,.1,.12,.3)-.29*q+.012*sin(p*70)*q;
      fat=.13*q;nod=-.2*q;
      mood=p<.2?'shock':'grit';
    }else if(strike){
      const long=beat(p,0,.17,.26,.52),tuck=beat(p,.24,.5,.6,.86),reach=ease((p-.68)/.32);
      coil+=-.29*w+.42*long-.17*tuck+.17*reach;
      lift=.23*tuck;fat=.13*w-.13*long-.05*reach;
      nod=-.2*w+.24*long-.1*tuck-.09*reach;
      kick=.62*long-.7*tuck-.12*reach;
      mood=p<.6?'chuckle':'shock';
    }else if(recover){
      const land=beat(p,0,.24,.3,.62),fall=1-ease(p/.2),ring=recoil(ramp((p-.55)/.45),1);
      coil+=.17*fall-.32*land+.1*ring;
      fat=-.05*fall+.24*land-.1*ring;
      nod=-.09*fall+.17*land;tilt=.1*ring;kick=-.12*fall;
      mood=p<.55?'grit':'idle';
    }else if(squash){
      const flat=beat(p,0,.26,.4,.56),over=beat(p,.42,.62,.66,1);
      coil+=-.385*flat+.36*over;
      fat=.6*flat-.2*over;
      mood='shock';
    }else if(k==='stun'||k==='die'){
      const loose=1-ease((p-.6)/.4);
      coil-=.05*loose;tilt=.34*loose*sin(p*PI*4);nod=.16*loose;
      mood='dazed';
    }
    // Idle jiggle. A landing or a bounce fades back into it.
    const rest=recover?ease((p-.55)/.45):squash?ease((p-.7)/.3):sleep||wind||strike||k==='stun'||k==='die'?0:1;
    if(rest){
      const calm=c.extra.awake===false?1:0,step=Math.abs(sin(t*9))*m;
      coil+=rest*(.028*sin(t*4.4)-.05*calm+.1*step);
      fat-=rest*(.03*sin(t*4.4)+.04*step);
      tilt+=rest*(.045*sin(t*2.2)+.1*m*sin(t*9));nod+=rest*(.05+.08*calm);turn=rest*.12*sin(t*1.3)*(1-m);
    }
    const tall=1-fat,wide=1+.58*fat;
    const lean=SIZE*.5*sin(Math.abs(nod)+Math.abs(tilt))*.55;
    const y=lift+SOLE+coil+SIZE*.5*tall+lean*(sleep?.6:1);
    head.position.set(-.16*sin(tilt),y,.14*sin(nod));
    head.rotation.set(nod,turn,tilt);
    head.scale.set(wide,tall,wide);
    // The arrow always points down the screen, whichever way he faces.
    badge.rotation.y=-c.yaw-turn;
    const back=-.17*sin(kick);
    foot.position.set(0,lift+.42*Math.abs(sin(kick)),back);
    foot.rotation.x=kick;
    // Shear the coil between the foot and the chin so neither end comes loose.
    const root=foot.position.y+SOLE*cos(kick)-.02,z=back+SOLE*sin(kick);
    spring.matrix.set(1,head.position.x,0,0, 0,Math.max(.012,y-SIZE*.5*tall-root),0,root,
                      0,head.position.z-z,1,z, 0,0,0,1);
    spring.matrixWorldNeedsUpdate=true;
    snores.forEach((puff,i)=>{
      puff.visible=sleep;
      const u=(t*.42+i*.5)%1,s=.55+.9*u;
      const a=-c.yaw,sx=.32+.3*u+.06*sin(u*9);
      puff.position.set(cos(a)*sx,1.35+.75*u,-sin(a)*sx);
      puff.rotation.set(-.5,a,.16*sin(u*7),'YXZ');
      puff.scale.setScalar(s*ease(u/.15)*(1-ease((u-.75)/.25))+.001);
    });
    act(mood);
  };
}
