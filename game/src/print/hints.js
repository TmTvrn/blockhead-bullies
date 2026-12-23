// The seven moves as pictures, so nobody has to read. Each one bends Pip like a
// mood in actors/pip/moods.js does, brings its own props, and says from where it
// is best seen. They have to work at the size of a thumbnail.
import * as T from 'three';
import {ink,red,blue,gold} from '../core/palette.js';

const {PI,cos,sin}=Math,pink=0xff2f9a,white=0xffffff,cream=0xfff4df;
const both=(fn,...r)=>{fn(0,...r);fn(1,...r);};
const mesh=(geo,color,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide}));m.position.set(x,y,z);return m;};
function rod(ax,ay,az,bx,by,bz,r,color){
  const a=new T.Vector3(ax,ay,az),b=new T.Vector3(bx,by,bz),m=mesh(new T.CylinderGeometry(r,r,a.distanceTo(b),8),color);
  m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
  return m;
}
const flat=(points,color)=>{
  const m=new T.Mesh(new T.ShapeGeometry(new T.Shape(points.map(([a,b])=>new T.Vector2(a,b)))),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  // The print shop leaves anything called eyes unshaded.
  m.name='eyes';
  return m;
};
// Paper strokes in the plane of the picture: `yaw` is where that is seen from.
function stroke(x,y,z,turn,long=.42,color=white,yaw=0){
  const m=flat([[-.07,0],[0,-long*.5],[.07,0],[0,long*.5]],color);
  m.position.set(x,y,z);m.rotation.set(0,yaw,turn,'YXZ');
  return m;
}

export const HINTS={
  jump:{yaw:.62,act(P,{boot1,mitt1,fingers}){
    P.py=.62;P.lean=.12;P.hx=-.22;P.sq=-.07;P.bel=-.75;P.baz=.7;P.bhook=-.4;
    mitt1(0,1,.5,1.75,.3,-1.4,.1,.15);fingers(0,1,'fist');mitt1(1,1,.72,.72,-.3,.4,.2,.4);fingers(1,1,'fist');
    boot1(0,1,.16,.86,.3,-.25,.1);boot1(1,1,.16,.42,-.3,.95,.1);
  },props:()=>[-.55,0,.55].map((x,i)=>stroke(x,.1-(i===1?.1:0),-.1,0,.5,white,.62))},
  // He stands on his own two hands and steps up from them.
  handup:{yaw:.3,lift:.1,act(P,{boot1,mitt1,fingers}){
    P.py=.98;P.sq=.05;P.lean=.08;P.hx=.08;P.bel=1.2;P.baz=.8;P.ms0=P.ms1=1.45;
    both(mitt1,1,.36,.4,.14,-.1,0,.1);both(fingers,1,'fist');
    boot1(0,1,.34,.86,.14,0,.1);boot1(1,1,.34,.86,.1,0,.1);
  },props:()=>[-.75,0,.75].map((x,i)=>stroke(x,-.1-(i===1?.12:0),0,0,.55,i===1?white:pink,.3))},
  // Straight at whoever is looking.
  punch:{yaw:.34,lift:-.04,act(P,{boot1,mitt1,fingers}){
    P.lean=.5;P.py=-.1;P.twist=.5;P.roll=-.1;P.hx=-.3;P.hy=-.35;P.slope=-1;P.lid=.16;P.brow=1.1;P.bel=1;P.baz=-.75;P.bhook=.35;
    mitt1(0,1,.5,.72,1.7,-.1,.06,.12);fingers(0,1,'fist');P.ms0=1.75;
    mitt1(1,1,.95,.95,-.2,-.35,.25,.3);fingers(1,1,'fist');
    boot1(0,1,.2,0,.36,-.2,.15);boot1(1,1,.22,.05,-.5,.7,.4);
  },props:()=>[]},
  grab:{yaw:.42,act(P,{boot1,mitt1,fingers}){
    P.sq=.07;P.hx=-.14;P.brow=.4;P.bel=.75;P.baz=1.2;P.bhook=.8;
    both(mitt1,1,.56,1.78,.05,-.1,0,1.2);both(fingers,1,'grip');
    boot1(0,1,.26,0,.1,0,.4);boot1(1,1,.26,0,-.06,0,.4);
  },props(){
    const g=new T.Group();
    g.add(mesh(new T.BoxGeometry(1.02,.92,.92),gold));
    for(const d of [-1,1]){
      const eye=flat([[-.14*d,-.1],[.14*d,-.06],[.12*d,.14]],ink);
      eye.position.set(d*.24,.1,.47);
      g.add(eye,mesh(new T.BoxGeometry(.2,.34,.24),d>0?red:blue,d*.3,-.58,0));
    }
    const mouth=flat([[-.13,-.1],[-.08,.1],[.08,.1],[.13,-.1]],ink);
    mouth.position.set(0,-.22,.47);g.add(mouth);
    g.position.set(0,2.36,.05);g.rotation.set(.1,.12,-.1);
    return [g];
  }},
  // Between two posts, pulled back as far as his arms go.
  sling:{yaw:1.15,lift:.14,act(P,{boot1,mitt1,fingers}){
    P.pz=-.72;P.lean=-.32;P.hx=.26;P.slope=-.7;P.lid=.16;P.brow=1;P.bcoil=.6;P.baz=.8;
    both(mitt1,1,.92,.86,1.35,-.1,0,.6);both(fingers,1,'grip');
    boot1(0,1,.2,0,-.42,-.35,.1);boot1(1,1,.2,0,-.62,-.35,.1);
  },props:()=>[-1,1].flatMap(d=>[
    mesh(new T.CylinderGeometry(.13,.17,1.75,10),cream,d*.92,.86,1.46),mesh(new T.SphereGeometry(.2,12,8),pink,d*.92,1.8,1.46),
    rod(d*.9,.86,1.3,d*.3,.74,-.62,.05,pink)
  ])},
  clap:{yaw:.12,lift:.06,act(P,{boot1,mitt1,fingers}){
    P.lean=.06;P.hx=-.06;P.brow=-.4;P.bel=1.2;P.baz=.9;P.py=.04;P.ms0=P.ms1=1.5;
    both(mitt1,1,.3,.4,.85,-1.2,.1,1.45);both(fingers,1,'flat');
    boot1(0,1,.3,0,-.1,0,.3);boot1(1,1,.3,0,-.16,0,.3);
  },props:()=>Array.from({length:8},(_,i)=>{const d=i<4?1:-1,a=-.75+.42*(i%4);return stroke(d*(.62+.46*cos(a)),.5+.8*sin(a),1.1,d*(a-PI/2),.44,i%2?pink:white,.12);})},
  bounce:{yaw:.5,act(P,{boot1,mitt1,fingers}){
    P.py=1.12;P.sq=-.09;P.hx=-.25;P.brow=-.5;P.bel=-.8;P.baz=.8;P.bhook=-.3;
    both(mitt1,1,.72,1.85,.12,-1.1,.2,.4);both(fingers,1,'flat');
    boot1(0,1,.17,1.1,.05,.75,.1);boot1(1,1,.17,1.1,-.05,.75,.1);
  },props(){
    const coil=Array.from({length:4},(_,i)=>{const m=mesh(new T.TorusGeometry(.34,.06,6,14),0x44558f,0,.14+i*.15,0);m.rotation.x=PI/2+.12*(i%2?1:-1);return m;});
    return [...coil,mesh(new T.CylinderGeometry(.6,.6,.13,18),pink,0,.74,0),mesh(new T.CylinderGeometry(.5,.56,.1,18),ink,0,.03,0),
      ...[-1,1].map(d=>stroke(d*.82,1.1,0,d*-.45,.42,white,.5))];
  }}
};
