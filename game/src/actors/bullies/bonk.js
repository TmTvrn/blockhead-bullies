import * as T from 'three';
import {blue,gold,red} from '../../core/palette.js';
import {wrapAngle,clamp01,ease} from '../../core/math.js';
import {registerMask} from '../faces.js';
import {ink} from '../kit/builder.js';
import {PI,sin,cos,max,abs,half,sides,beat,recoil,knock,now,span} from '../kit/curves.js';
import {tumble,wear} from '../kit/body.js';
import {feel} from '../kit/feel.js';

registerMask('bonk',{ // A spring pulled a little too tight
  eyes:['high','blade'],tense:['glare','hook'],side:1,gasp:1,
  teeth:[-38,-29,-26,-8,-14,-16,0,-6,13,-16,26,-9,39,-30,25,-24,13,-34,0,-23,-14,-33,-25,-22]
});

export function buildBonk(part,body,face){
  const foot=part(body,({drum,poly})=>{
    drum(ink,0,.053,0,.79,.84,.066,8);
    drum(blue,0,.134,0,.84,.816,.103,8);
    drum(red,0,.25,0,.782,.696,.213,8);
    drum(red,0,.425,0,.695,.495,.141,8);
    drum(red,0,.551,0,.495,.495,.114,8);
    // Boing wears this same badge on his head. Bonk only shows his when the
    // hammer sticks and his foot ends up in the air.
    drum(red,0,.016,0,.66,.69,.02,8);
    poly(ink,[-.42,-.23,-.42,.04,0,.38,.42,.04,.42,-.23,0,.12],0,0,0,.002,half);
  });
  const spring=part(body,({add})=>{
    const curve=[];
    for(let i=0;i<=50;i++){
      const a=i*PI/10;
      curve.push(new T.Vector3(.354*cos(a),i/50,.354*sin(a)));
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(curve),26,.112,5,false),blue,0,0,0);
  },0,.548);
  const head=part(body,({box,drum,poly})=>{
    box(gold,0,0,0,1.126,1.126,1.126);
    // Crimp the last coil under the chin. A black striking cap and the
    // forked tail keep the two ends distinct through the head swing.
    drum(ink,0,-.597,0,.405,.509,.144,8);
    drum(red,-.779,0,0,.36,.384,.498,8,0,0,half);
    drum(red,-1.207,0,0,.534,.617,.479,8,0,0,half);
    drum(ink,-1.493,0,0,.624,.594,.149,8,0,0,half);
    poly(red,[.515,.379,.94,.373,1.257,.242,1.429,.047,1.19,-.153,.97,-.073,.788,-.072,.515,-.265],-.349,.698);
  });
  const claw=part(head,({poly})=>{
    for(const d of sides)poly(red,[-.079,.195,.138,.113,.39,-.184,.568,-.66,.465,-.66,.212,-.35,-.033,-.226],.208*d-.143,.286);
  },1.2,.08);
  const act=face(head,1.126);
  const pin=new T.Vector3(),chin=new T.Vector3();
  head.rotation.order='YXZ';
  // Shear along the spring's axis to keep both ends attached during the swing.
  spring.name='spring';
  spring.matrixAutoUpdate=false;
  // Everything he does for fun is a pose of the hammer: how it hangs, how high,
  // where it points and how far it reaches.
  let dAng,dy,dYaw,dNod,reach,fun;

  function spin(k,p){
    const low=k==='wind'?ease(p/.35):k==='strike'?1:k==='recover'?1-ease(p/.16):0;
    const cock=k==='wind'?ease((p-.12)/.5)+.12*beat(p,.72,.84,.88,1):0,go=k==='strike'?ease(p/.9):0;
    // Coiled up like a discus thrower, then once round at shin height.
    dAng=.62*low;dy=-.92*low;dYaw=-1.9*cock-(k==='strike'?1.9*(1-ease(p/.1)):0)+go*4*PI;
    dNod=.1*low;fun=k==='wind'?(p<.55?'smug':'angry'):k==='strike'?'bellow':'';
    if(k==='recover'){
      // It is hard to stop a hammer. It is harder to stop the room.
      const dizzy=beat(p,.05,.16,.6,.92),a=p*30;
      dYaw=2.2*(1-ease(p/.6))*sin(a*.5);dAng=.34*dizzy*sin(a)-.25*dizzy;dNod=.24*dizzy*cos(a);dy=-.3*dizzy;
      fun=p<.88?'dazed':'idle';
    }
  }

  function play(what,p){
    if(what==='poke'){
      // The claw end, one tine, right in the belly.
      const lean=span(p,.2,.36,.12),jab=beat(p,.38,.5,.55,.78);
      dYaw=-1.25;dAng=.12*lean-.12*jab;dy=-1.15-.05*lean;reach=-.35*lean+.55*jab;
      fun=jab>.3?'haha':'smug';
    }else if(what==='shove'){
      const back=span(p,.12,.3,.14),go=ease((p-.27)/.13)*(1-ease((p-.62)/.3)),land=beat(p,.34,.4,.44,.62);
      dYaw=-.55*back+1.6*go;dAng=.75*max(back,go);dy=-1.05*max(back,go);reach=.25*land;
      fun=land>.2||p>.4&&p<.75?'haha':back>.4?'grit':'smug';
    }else{
      // Flat of the hammer up, like a waiter with a tray.
      const dip=span(p,.09,.2,.1),toss=beat(p,.18,.25,.3,.5),grab=knock(p,.89,.14);
      dAng=-1.12+.2*dip-.22*toss+.16*grab;dy=-.05-.32*dip+.3*toss-.3*grab;dNod=-.16*span(p,.35,.8,.1);
      fun=toss>.4||p>.35&&p<.75?'haha':'grit';
    }
  }

  function laugh(t,f){
    // He cannot point without a finger, so the claw has to do.
    const jab=1-f.back;
    dYaw=-.95*jab+.1;dAng=.16*sin(t*19)*jab-.32*f.back+.1*f.ha;dy=-.28*jab-.1+.12*f.ha;dNod=-.26*f.back;reach=.16*jab*abs(sin(t*9.5));
    fun=f.mood;
  }

  function fidget(t){
    // Two practice swings, a kiss for the hammer, and one enormous yawn.
    const swing=now(t,9.4,2.6,1),yawn=now(t,9.4,2.1,5.6);
    if(swing>=0){
      const tap=beat(swing,.04,.16,.2,.32)+beat(swing,.3,.42,.46,.58),love=beat(swing,.62,.72,.9,1);
      dAng=.55*tap-.2*love;dy=-.3*tap;dYaw=.3*love;dNod=.1*tap;fun=love>.3?'wink':tap>.3?'grit':'smug';
    }else if(yawn>=0){
      const gape=beat(yawn,0,.35,.6,.9);
      dNod=-.4*gape;dy=.16*gape-.2*beat(yawn,.72,.85,.88,1);dAng=-.18*gape;fun=yawn>.12&&yawn<.74?'yawn':'sleepy';
    }
  }

  return (t,k,p,m,w,c)=>{
    const sweep=c.mode==='sweep',f=feel(t,k,p,c,9.5,.9);
    const strike=k==='strike'&&!sweep, recover=k==='recover'&&!sweep;
    dAng=dy=dYaw=dNod=reach=0;fun='';
    if(sweep&&k==='wind')w=0;
    // The hammer stays nailed to the floor and his foot flies up instead, sole
    // to the sky. He kicks, drops the foot, strains, then breaks loose.
    const stuck=recover?1-ease((p-.587)/.12):0;
    const up=recover?ease((p-.015)/.115)*(1-ease((p-.47)/.1)):0;
    const daze=recover?beat(p,.02,.13,.44,.54):0;
    const pull=recover?beat(p,.47,.55,.58,.67):0;
    const pop=recover?beat(p,.587,.69,.71,.915):0;
    const ring=recover?recoil(clamp01((p-.663)/.337),1.5):0;
    // The spring stretches before the hammer's heavy end swings through at .61.
    const hit=strike?ease((p-.232)/.37):stuck;
    const flight=strike?beat(p,0,.246,.304,.599):0;
    const quiver=sin(p*66)*pull;
    // A parried hammer goes slack. The cap drops and rocks on its coil
    // while the face turns to the crowd, then springs back up to idle.
    const slack=k==='stun'?1-ease((p-.62)/.38):0;
    const nod=slack*sin(p*PI*4)*(1-p);
    if(sweep){
      spin(k,p);
    }else if(k==='act'){
      play(c.extra.act,p);
    }else if(f.on){
      laugh(t,f);
    }else if(f.mood){
      dYaw=f.look;dy=-1.4*f.squash;dAng=k==='fume'?.5*beat(p%.3,.02,.1,.14,.24):k==='notice'?-.3*beat(p,.02,.2,.5,1):0;fun=f.mood;
    }else if(k==='idle'&&c.extra.calm){
      fidget(t);
    }
    const free=1-max(w,hit,flight);
    const sway=(.047*sin(t*3.4)+.086*m*sin(t*11))*free;
    const ang=sway-.532*w+hit*1.17-.655*flight+.3*daze+.03*up*sin(p*47)-.243*pull-.386*pop+.376*ring+.055*quiver+.49*slack+.21*nod+dAng;
    const y=2.285+free*(.061*sin(t*4.9)+.125*m*sin(t*12))-w*.747-hit*.566
      +.334*flight-.13*daze+.111*pull+.413*pop+.244*ring-.64*slack+.16*nod+dy;
    head.position.set(-.231*hit+.119*w,y,.04+hit*.898-.198*flight-.284*pop-.151*pull+reach);
    claw.rotation.z=-.298*w+.332*hit+.182*quiver-.413*ring-.352*pop-.34*slack;
    const yaw=-.17+.288*w+1.03*hit+.223*flight;
    const look=c.yaw+(recover?.86:yaw);
    const glance=recover||slack?Math.atan2(sin(look),cos(look)):0;
    // He swivels on the buried hammer until his foot swings clear of the claws
    // and his face is three-quarters to the crowd.
    const swivel=up?wrapAngle(c.yaw+yaw+PI/4):0;
    head.rotation.set(-.13+.21*hit-.176*flight-.408*pull-.254*pop-.46*slack+dNod,
      yaw+dYaw-swivel*up-glance*((1-up)*.3*daze+.52*pull+.86*slack),ang);
    // With the hammer planted, his foot is the end that comes loose.
    const kick=up*(.13*sin(p*47)+.1*sin(p*29));
    const flip=PI*up+kick,arc=sin(PI*up),out=head.rotation.y;
    // An octagon looks the same however it is turned, so keep the badge upright.
    foot.rotation.set(flip,c.yaw-PI,0);
    foot.position.set(up*(head.position.x+.95*cos(out)),2.5*up+.09*up*sin(p*47),
      up*(head.position.z-.95*sin(out))-.75*arc);
    const cap=pin.set(0,.548,0).applyEuler(foot.rotation).add(foot.position);
    const dx=.52*sin(ang);
    chin.set(head.position.x+dx*cos(head.rotation.y),y-.47*cos(ang),
      head.position.z-dx*sin(head.rotation.y)-.52*sin(head.rotation.x)).sub(cap);
    const cf=cos(flip),sf=sin(flip);
    spring.matrix.set(1,chin.x,0,cap.x,
                      0,chin.y,-sf,cap.y,
                      0,chin.z,cf,cap.z,
                      0,0,0,1);
    spring.matrixWorldNeedsUpdate=true;
    if(k==='die'){
      // The hammer goes where hammers go, and takes him with it.
      head.rotation.set(-.2,3*p,-1.1*ease(p/.3));
      tumble(body,p,c,2.6,.75,1.2);
    }else wear(body,f,.5);
    act(fun||(recover&&p<.13?'shock':daze>.16?(p%.12<.06?'dazed':'stun'):pull>.2?'grit':hit>.87||pop>.12?'shock':flight>.28?'smug':w>.55?'angry':'idle'));
  };
}
