// Body language every bully shares. A rig hands over its body and adds its own
// limbs on top: the same joke, told by a hammer, a tower or a beanie.
import * as T from 'three';
import {PI,sin,cos,abs,ease,beat,ramp} from './builder.js';

const e=new T.Euler(),q=new T.Quaternion(),v=new T.Vector3();
const F={on:0,ha:0,back:0,hop:0,squash:0,lean:0,roll:0,turn:0,look:0,mood:''};

// A bump that repeats with a loop, so p=1 is p=0 again.
export const knock=(p,at,wide)=>1-ease(abs((p-at+1.5)%1-.5)/wide);
// Rises and falls inside a loop: a and b are where it is halfway.
export const span=(p,a,b,soft=.06)=>ease((p-a)/soft+.5)*(1-ease((p-b)/soft+.5));
// Once every `every` seconds, something that takes `lasts` seconds: 0..1, else -1.
export const now=(t,every,lasts,from=0)=>{const u=((t-from)%every+every)%every;return u<lasts?u/lasts:-1;};

// What he feels right now, in the units of his own body. `rate` is how fast he
// laughs, `size` how much of him joins in.
export function feel(t,k,p,c,{rate=11,size=1}={}){
  F.on=F.ha=F.back=F.hop=F.squash=F.lean=F.roll=F.turn=F.look=0;F.mood='';
  const calm=c.reduce?.35:1;
  if(k==='laugh'){
    // Head back for the big one, then doubled over and pointing.
    F.on=1;
    F.ha=abs(sin(t*rate))*size;
    F.back=.5+.5*sin(t*3.7);
    F.lean=(-.24*F.back+.2*(1-F.back))*size-.05*F.ha;
    F.squash=.1*F.ha-.05*size;
    F.hop=.09*F.ha*calm;
    F.roll=.07*sin(t*3.7+1)*size;
    F.mood=sin(t*rate*2)>-.2?'haha':'chuckle';
  }else if(k==='notice'){
    const up=beat(p,.02,.2,.5,.95),rush=c.extra.rush;
    F.squash=.2*beat(p,0,.05,.07,.18)-(rush?.26:.14)*up;
    F.lean=(rush?-.26:.1)*up;
    F.mood=rush||p<.45?'shock':'smug';
  }else if(k==='gasp'){
    const up=beat(p,0,.16,.6,1);
    F.squash=-.2*up;F.lean=-.17*up;F.look=.6*sin(p*PI*3)*up;
    F.mood='shock';
  }else if(k==='panic'){
    // Nobody left. Nobody left. Left, right, left.
    const on=ease(p/.08)*(1-ease((p-.9)/.1));
    F.look=on*.62*(ease(((t*1.9)%1)/.16)-ease(((t*1.9)%1-.5)/.16)-.5)*2;
    F.roll=.035*sin(t*47)*on*calm;F.squash=(.05+.05*sin(t*31))*on;
    F.hop=.1*abs(sin(t*17))*on*calm;F.lean=-.08*on;
    F.mood=(t*3)%1<.6?'shock':'stun';
  }else if(k==='fume'){
    const stamp=beat(p,.08,.2,.22,.3)+beat(p,.38,.5,.52,.6)+beat(p,.66,.78,.8,.88);
    const land=beat(p,.27,.31,.33,.4)+beat(p,.57,.61,.63,.7)+beat(p,.85,.89,.9,.98);
    F.hop=.26*stamp;F.squash=.17*land-.07*stamp;F.lean=.14*beat(p,0,.1,.85,1);
    F.roll=.05*sin(t*38)*calm*beat(p,0,.1,.8,1);F.mood=stamp>.4?'grit':'angry';
  }else if(k==='held'){
    // Overhead, against his will, and he wants somebody's name.
    F.roll=.1*sin(t*13);F.squash=.05*sin(t*21);F.look=.35*sin(t*5.2);
    F.mood=(t*1.7)%1<.45?'bellow':(t*1.7)%1<.7?'stun':'angry';
  }else if(k==='thrown'){
    F.mood='shock';
  }else if(k==='ouch'){
    const hit=beat(p,-.02,.06,.24,1),a=c.extra.from||0;
    F.lean=.42*hit*cos(a);F.roll=-.42*hit*sin(a);F.squash=.2*beat(p,-.01,.02,.1,.4)-.12*beat(p,.15,.35,.45,.8);
    F.mood='stun';
  }
  return F;
}

// Puts the shared part on. `foot` is how far the soles reach from the middle,
// so a lean never pushes a heel through the floor.
export function wear(body,f,foot=.4){
  body.position.x=body.position.z=0;
  body.rotation.x+=f.lean;body.rotation.z+=f.roll;body.rotation.y+=f.turn;
  body.position.y+=f.hop+foot*(abs(sin(f.lean))+abs(sin(f.roll)));
  const s=f.squash;
  body.scale.x*=1+.55*s;body.scale.z*=1+.55*s;body.scale.y*=1-s;
}

// Knocked clean off his feet: head over heels round his own middle, away from
// the fist. `spins` full turns by the time he comes apart.
export function tumble(body,p,c,tall,spins=.8,twist=0){
  const a=c.extra.from||0,go=1-(1-ramp(p))**1.6;
  const long=beat(p,0,.12,.3,.8);
  body.scale.set(1-.13*long,1+.24*long,1-.13*long);
  // The axis lies across the way he flies.
  q.setFromAxisAngle(v.set(cos(a),0,-sin(a)),(c.reduce?.12:spins)*2*PI*go);
  body.quaternion.copy(q);
  if(twist)body.quaternion.multiply(q.setFromEuler(e.set(0,twist*2*PI*go,0)));
  const h=tall/2;
  v.set(0,h*body.scale.y,0).applyQuaternion(body.quaternion);
  body.position.set(-v.x,h-v.y,-v.z);
}

// In Pip's hands or on his way out of them. `mid` is the height of his middle,
// `deep` half of what is under it when he lies down.
const up=new T.Vector3(),out=new T.Vector3(),side=new T.Vector3(),m=new T.Matrix4();
export function aloft(body,k,t,p,c,mid,deep=.45){
  if(k==='held'){
    // Flat on his back across two fists, face to the camera, feet in the air.
    out.set(-sin(c.yaw)*.75,.66,cos(c.yaw)*.75).normalize();
    up.set(-cos(c.yaw),.18,-sin(c.yaw)).normalize();
    side.crossVectors(up,out).normalize();up.crossVectors(out,side);
    body.quaternion.setFromRotationMatrix(m.makeBasis(side,up,out));
    body.quaternion.multiply(q.setFromEuler(e.set(.12*sin(t*11),.1*sin(t*7),.12*sin(t*13))));
  }else if(k==='thrown'){
    // Head over heels, long in the way he goes, with the wind in his face.
    body.scale.set(.9,.88,1.2);
    body.quaternion.setFromAxisAngle(v.set(1,0,0),(c.reduce?.2:2.2)*2*PI*p+.5);
    deep=mid;
  }else return false;
  v.set(0,mid*body.scale.y,0).applyQuaternion(body.quaternion);
  body.position.set(-v.x,deep-v.y,-v.z);
  return true;
}
