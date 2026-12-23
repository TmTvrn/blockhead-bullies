// How he stands, breathes, roars and spins. Every routine starts from here.
import {ease} from '../../../core/math.js';
import {uncoil,PI,sin,cos,abs,max,half,pulse,beat,recoil} from '../../kit/curves.js';
import {WRIST} from './hands.js';

export function stance({chest,head,wings,limbs,act},t,k,p,m,w,c){
  const {anger,roar}=c,whirl=c.mode==='spin',dizzy=whirl&&k==='recover';
  const coil=whirl&&k==='wind'?w:k==='spin'?1-(c.reduce?ease(p/.18):uncoil(p)):0;
  const spin=k==='spin'?pulse(p,.14,.874):0;
  const flop=dizzy?pulse(p,.263,.571):0,reel=dizzy?recoil(p,2.19):0;
  const inhale=k==='roar'?beat(p,0,.143,.182,.358):0;
  // Wind the arms wide, then throw both fists up on the shockwave.
  const cheer=k==='roar'?beat(p,.528,.67,.729,.893):0,shake=roar*sin(38*t);
  const free=1-max(coil,spin,roar);

  chest.position.set(0,2.147+.064*m*abs(sin(t*5))-.23*spin-(.267-.119*anger)*flop+.255*sin(PI*flop)+.313*roar-.194*inhale+.044*shake,0);
  const turn=k==='spin'?(6+2*anger)*PI*ease(p):0;
  chest.rotation.set(.068-.185*roar+.1*inhale+.11*spin,-1.594*coil+turn+.174*reel,1.454*flop+.074*shake+.137*spin);
  chest.scale.set(1+.128*roar,1+.087*roar,1);
  for(const flap of wings)flap.rotation.x=.461-.094*roar;

  // Keep the head looking at the camera while the pyramid turns below it.
  const bank=.5*(1-cos(c.yaw)),pitch=-.382-.79*bank-.126*anger;
  head.position.y=.498+.111*anger+.133*roar-.074*inhale;
  head.scale.setScalar(1.132+.178*anger+.147*roar+.082*cheer);
  head.rotation.set(pitch-.068*roar+.03*shake,1.51*coil-turn-.676*sin(c.yaw),.052*sin(3*t)*free+.211*flop+.244*reel);
  if(whirl){
    // Nobody reads his face on the back of a cube. Wait for the yaw to lock
    // before blending through a possible half-turn seam.
    const faceOn=k==='wind'?ease((p-.51)/.26):k==='spin'?1:dizzy?1-ease(p/.13):0;
    head.rotation.x+=(-.65-head.rotation.x)*faceOn;
    head.rotation.y+=(-chest.rotation.y-c.yaw+.25*sin(c.yaw)-head.rotation.y)*faceOn;
    head.position.y+=.14*faceOn;
  }
  act(roar>.16?'bellow':flop>.177?'shock':anger>.45?'rage':spin>.42?'smug':'idle');

  const stretch=.548*spin+.4*coil+.573*roar-.318*inhale;
  // Knuckles to the crowd at rest, straight down the arm for anything thrown.
  const along=max(spin,coil),bend=1.22*(1-along),tilt=.12+(k==='spin'?p*4*PI:0)-.2*roar;
  let length=.52+.62*stretch;
  length+=(.27+.716*stretch-length)*along;
  for(const {d,shoulder,stem,fist,foot,shut} of limbs){
    fist.geometry=shut;
    // Easing between two poses can turn the unused axes too, so every pose
    // writes all of them.
    shoulder.rotation.set(0,-d*(.102+.061*sin(t*4)*d*free+.501*inhale),
      d*(.066+.104*sin(t*5+d)*free+.674*roar+.341*cheer+.068*shake+.245*anger*(1-max(spin,coil,roar))));
    stem.scale.x=length;
    fist.rotation.set(tilt,d*(half-bend),0);
    fist.position.set(d*(length+WRIST*cos(bend)),-sin(tilt)*sin(bend)*WRIST,cos(tilt)*sin(bend)*WRIST);
    fist.scale.setScalar(1+.212*anger+.185*roar);
    foot.rotation.set(.503*m*d*sin(t*11)+spin*1.32+coil+.531*reel*d,0,d*(.452+.493*spin+.249*roar));
    foot.position.set(.341*d,-1.349+.31*spin+.132*m*max(0,d*sin(t*11))+.284*inhale,0);
  }
}
