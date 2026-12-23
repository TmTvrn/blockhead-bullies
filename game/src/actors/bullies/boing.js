import * as T from 'three';
import {blue,gold,red} from '../../core/palette.js';
import {clamp01,ease} from '../../core/math.js';
import {ink} from '../kit/builder.js';
import {PI,sin,cos,max,abs,half,beat,recoil,knock,now,span} from '../kit/curves.js';
import {aloft,tumble,wear} from '../kit/body.js';
import {air} from '../kit/acts.js';
import {feel} from '../kit/feel.js';
import {DIP,offer} from '../../game/hums/teasing.js';
import {registerMask} from '../faces.js';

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
  // How long the spring is, how far he is off the floor, how squashed, and
  // which way the head and the foot point. Every move adds to these.
  let coil,lift,fat,nod,tilt,turn,kick,mood;

  function doze(t){
    const breath=.5-.5*cos(t*1.9);
    coil-=.14-.065*breath;
    fat=.055-.075*breath;
    nod=.21-.1*breath;tilt=.13+.035*sin(t*.95);
    mood='blink';
  }

  function crouch(p,high){
    // Eyes open first, then he sits down on his own spring.
    const q=ease((p-.1)/.6);
    coil+=.05*beat(p,0,.1,.12,.3)-.29*q+.012*sin(p*70)*q;
    fat=.13*q;nod=-.2*q;
    if(high){coil-=.06*q;fat+=.12*q;nod-=.5*q;}
    mood=p<.2?'shock':'grit';
  }

  function cork(p){
    // Up like a cork, a look down, then foot first.
    const go=beat(p,0,.06,.16,.3),fall=ease((p-.7)/.1),peek=span(p,.3,.7);
    coil+=.75*go-.12*peek+.45*fall;fat=-.2*go+.1*peek-.1*fall;
    nod=.55*peek+.1*fall;turn=.7*sin(p*24)*peek*(1-fall);kick=.5*go-.5*peek;
    tilt=.12*sin(p*30)*peek;
    mood=p<.3?'haha':p<.7?'smug':'bellow';
  }

  function leap(p,w){
    const long=beat(p,0,.17,.26,.52),tuck=beat(p,.24,.5,.6,.86),reach=ease((p-.68)/.32);
    coil+=-.29*w+.42*long-.17*tuck+.17*reach;
    lift=.23*tuck;fat=.13*w-.13*long-.05*reach;
    nod=-.2*w+.24*long-.1*tuck-.09*reach;
    kick=.62*long-.7*tuck-.12*reach;
    mood=p<.6?'chuckle':'shock';
  }

  function touchDown(p,high){
    const hit=beat(p,0,.24,.3,.62),fall=1-ease(p/.2),ring=recoil(clamp01((p-.55)/.45),1);
    coil+=.17*fall-.32*hit+.1*ring;
    fat=-.05*fall+.24*hit-.1*ring;
    nod=-.09*fall+.17*hit;tilt=.1*ring;kick=-.12*fall;
    if(high){
      // Rattled to the last tooth by his own landing.
      const dizzy=beat(p,.2,.3,.7,.95);
      coil-=.12*dizzy;tilt+=.38*dizzy*sin(p*22);nod+=.3*dizzy*cos(p*22);
    }
    mood=p<.55?'grit':'idle';
    if(high)mood=p<.2?'grit':p<.85?'dazed':'idle';
  }

  function flatten(p){
    const flat=beat(p,0,.26,.4,.56),over=beat(p,.42,.62,.66,1);
    coil+=-.385*flat+.36*over;
    fat=.6*flat-.2*over;
    mood='shock';
  }

  function play(what,p){
    if(what==='toss'){
      // A header, a proud look up, and a catch on the cushion.
      const dip=span(p,.08,.2,.1),pop=beat(p,.17,.25,.3,.48),grab=knock(p,.89,.13);
      coil+=-.2*dip+.32*pop-.2*grab;fat=.12*dip-.12*pop+.14*grab;
      nod=-.55*span(p,.32,.8,.14);tilt=.1*sin(p*PI*4)*span(p,.35,.8,.1);
      mood=pop>.4?'haha':grab>.3?'grit':'smug';
    }else if(what==='bounce'){
      const up=air(p),land=knock(p,.5,.17);
      lift=.62*up;coil+=.12*up-.27*land;fat=.24*land-.06*up;
      kick=.35*sin(p*PI*2);nod=.12-.25*up;tilt=.1*sin(p*PI*2);
      mood=land>.2||up<.5?'haha':'chuckle';
    }else{
      // As tall as a spring can stand, swaying, and still pretending to hand it over.
      const dare=offer(p);
      coil+=.36-DIP.boing*dare;tilt=.24*sin(p*PI*2);nod=.28*dare+.1;
      mood=dare>.4?'smug':'haha';
    }
  }

  function nap(u){
    // He nods off on his own spring, and it wakes him every time.
    const sag=ease(u/.75)*(1-ease((u-.84)/.03)),jolt=beat(u,.84,.87,.89,.98);
    coil-=.17*sag-.22*jolt;fat+=.05*sag;nod+=.3*sag;tilt+=.2*sag;
    mood=u<.3?'sleepy':u<.84?'blink':u<.95?'shock':'idle';
  }

  return (t,k,p,m,w,c)=>{
    const sleep=k==='sleep',strike=k==='strike',recover=k==='recover',squash=k==='squash',wind=k==='wind';
    const sky=strike&&c.mode==='sky',f=feel(t,k,p,c,13);
    coil=REST;lift=fat=nod=tilt=turn=kick=0;mood='idle';
    if(sleep){
      doze(t);
    }else if(wind){
      crouch(p,c.mode==='sky');
    }else if(sky){
      cork(p);
    }else if(strike){
      leap(p,w);
    }else if(recover){
      touchDown(p,c.mode==='sky');
    }else if(squash){
      flatten(p);
    }else if(k==='stun'||k==='die'){
      const loose=1-ease((p-.6)/.4);
      coil-=.05*loose;tilt=.34*loose*sin(p*PI*4);nod=.16*loose;
      mood='dazed';
    }
    // Idle jiggle. A landing or a bounce fades back into it.
    if(k==='act'){
      play(c.extra.act,p);
    }else if(f.on){
      coil+=.13*f.ha-.07;nod=-.32*f.back+.2*(1-f.back);tilt=.16*sin(t*3.7);
      mood=f.mood;
    }else if(f.mood){
      coil-=.9*f.squash;turn=f.look;mood=f.mood;
      if(k==='held'){coil+=.12+.16*sin(t*17);kick=.7*sin(t*17);}
      else if(k==='thrown'){coil+=.3;kick=.6*sin(t*31);}
    }
    const asleep=k==='idle'&&c.extra.calm?now(t,8.5,.62*8.5):-1;
    if(asleep>=0)nap(asleep);
    const rest=k==='act'||f.mood||asleep>=0?0:recover?ease((p-.55)/.45):squash?ease((p-.7)/.3):sleep||wind||strike||k==='stun'||k==='die'?0:1;
    if(rest){
      const calm=c.extra.awake===false?1:0,step=abs(sin(t*9))*m;
      coil+=rest*(.028*sin(t*4.4)-.05*calm+.1*step);
      fat-=rest*(.03*sin(t*4.4)+.04*step);
      tilt+=rest*(.045*sin(t*2.2)+.1*m*sin(t*9));nod+=rest*(.05+.08*calm);turn=rest*.12*sin(t*1.3)*(1-m);
    }
    if(k==='die'){coil=REST+.75*beat(p,.02,.3,.5,1);tilt=.3*sin(p*9);nod=0;}
    const tall=1-fat,wide=1+.58*fat;
    const lean=SIZE*.5*sin(abs(nod)+abs(tilt))*.55;
    const y=lift+SOLE+coil+SIZE*.5*tall+lean*(sleep?.6:1);
    head.position.set(-.16*sin(tilt),y,.14*sin(nod));
    head.rotation.set(nod,turn,tilt);
    head.scale.set(wide,tall,wide);
    // The arrow always points down the screen, whichever way he faces.
    badge.rotation.set(0,-c.yaw-turn,0);
    const back=-.17*sin(kick);
    foot.position.set(0,lift+.42*abs(sin(kick)),back);
    foot.rotation.x=kick;
    // Shear the coil between the foot and the chin so neither end comes loose.
    const root=foot.position.y+SOLE*cos(kick)-.02,z=back+SOLE*sin(kick);
    spring.matrix.set(1,head.position.x,0,0, 0,max(.012,y-SIZE*.5*tall-root),0,root,
                      0,head.position.z-z,1,z, 0,0,0,1);
    spring.matrixWorldNeedsUpdate=true;
    for(let i=0;i<2;i++){
      const puff=snores[i];
      puff.visible=sleep;
      const u=(t*.42+i*.5)%1,s=.55+.9*u;
      const a=-c.yaw,sx=.32+.3*u+.06*sin(u*9);
      puff.position.set(cos(a)*sx,1.35+.75*u,-sin(a)*sx);
      puff.rotation.set(-.5,a,.16*sin(u*7),'YXZ');
      puff.scale.setScalar(s*ease(u/.15)*(1-ease((u-.75)/.25))+.001);
    }
    if(k==='die'){
      // The head leaves first. The foot hears about it later.
      tumble(body,p,c,1.3,1.1);
    }else if(!aloft(body,k,t,p,c,.85))wear(body,f,.3);
    act(mood);
  };
}
