// The hard parts of Pip: ball, body, boots, fists, knots. Two sharp features
// on round shapes, three colours in big blocks, no texture anywhere.
import * as T from 'three';
import {clamp01,ease,mix} from '../../../core/math.js';

const {PI,sin,cos,abs,max,sqrt,sign}=Math;
const V=(x,y,z)=>new T.Vector3(x,y,z);

// Colours may go past 1: a lit white should burn, and the slash of his eyes is
// white in any light.
const linear=(hex,k=1)=>{const c=new T.Color(hex);return [c.r*k,c.g*k,c.b*k];};
export const tones={
  black:linear(0x17142a),white:linear(0xf7f6ff,1.1),pink:linear(0xff2f9a,1.08),deep:linear(0xc4126f,1.05),glow:[4,4,4]
};

// Proportions live here, so he can be re-cut without touching the acting.
export const look={
  head:.47,headY:1.06,ball:.3,ballY:.48,
  hipX:.13,hipY:.36,stance:.045,
  mitt:1.12,reach:.76,knot:[0,-.045,-.515]
};

export function grid(rows,cols,at,closed=true,flip=false){
  const xyz=[],idx=[],v=V(),n=closed?cols:cols+1;
  for(let i=0;i<=rows;i++)for(let j=0;j<n;j++){at(i/rows,j/cols,v);xyz.push(v.x,v.y,v.z);}
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const a=i*n+j,b=i*n+(closed?(j+1)%n:j+1),c=a+n,d=b+n;
    if(flip)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();
  return g;
}

// A tube along points. `size(u)` is [half width, half height, power]: power 2
// is round, 1.2 is a lens with two sharp edges.
function sweep(points,size,rows,cols,side=V(1,0,0)){
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'centripetal'),P=V(),N=V(),B=V(),S=V();
  return grid(rows,cols,(u,j,o)=>{
    curve.getPointAt(u,P);curve.getTangentAt(u,N);
    B.crossVectors(N,side).normalize();S.crossVectors(B,N).normalize();
    const [w,h,q=2]=size(u),a=j*2*PI,p=2/q;
    o.copy(P).addScaledVector(S,w*sign(cos(a))*abs(cos(a))**p).addScaledVector(B,h*sign(sin(a))*abs(sin(a))**p);
  });
}

export function bake(parts){
  const xyz=[],nor=[],rgb=[],idx=[];
  for(const [g,tone] of parts){
    const p=g.attributes.position,n=g.attributes.normal,o=xyz.length/3;
    for(let i=0;i<p.count;i++){xyz.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));rgb.push(...tone);}
    for(let i=0;i<g.index.count;i++)idx.push(o+g.index.getX(i));
    g.dispose();
  }
  const out=new T.BufferGeometry();
  out.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  out.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
  out.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  out.setIndex(idx);
  return out;
}
const ball=(r,a,b)=>new T.SphereGeometry(r,a,b);
const warp=(g,fn)=>{const p=g.attributes.position,v=V();for(let i=0;i<p.count;i++){fn(v.fromBufferAttribute(p,i));p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return g;};

// The crown is a touch lighter, or he drowns on anything dark.
export const headShape=L=>{
  const g=bake([[ball(L.head,24,15),tones.black]]),p=g.attributes.position,c=g.attributes.color;
  for(let i=0;i<p.count;i++){const k=1+1.3*ease(p.getY(i)/L.head);c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k);}
  return g;
};
export const bodyShape=L=>{const g=ball(L.ball,18,11);g.scale(1,1.04,.94);g.translate(0,L.ballY,0);return bake([[g,tones.white]]);};
export const knotShape=()=>{const g=ball(.13,10,7);g.scale(1.15,1,.85);return bake([[g,tones.deep]]);};
// One metre long, hanging down from the hip. The rig scales it to reach.
export const legShape=()=>{const g=new T.CylinderGeometry(.105,.085,1,8,1,true);g.translate(0,-.5,0);return bake([[g,tones.black]]);};

export function bootShape(){
  const upper=warp(ball(1,14,9),v=>{const t=clamp01(v.z*.5+.5);v.set(v.x*(.125+.05*t),max(-.05,v.y*(.17-.02*t))+.075,v.z*.23+.05);});
  const sole=new T.CylinderGeometry(1,.97,.052,16,1).toNonIndexed(),p=sole.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),t=clamp01(z*.5+.5);p.setXYZ(i,x*(.13+.053*t),p.getY(i)+.026,z*.238+.05);}
  sole.computeVertexNormals();sole.setIndex([...Array(p.count).keys()]);
  return bake([[upper,tones.black],[sole,tones.white]]);
}

// One fist, five hands. All shapes share a topology, so a fist opens by
// morphing instead of swapping. +z is where the fingers go, -y the palm.
const HANDS={
  open:{curl:1.25,len:.4,spread:.16,thumb:[[-.16,-.02,-.04],[-.28,-.04,.06],[-.31,-.09,.19]]},
  fist:{curl:3.5,len:.46,spread:0,thumb:[[-.2,-.03,-.03],[-.24,-.09,.12],[-.13,-.15,.25],[.06,-.15,.27]]},
  grip:{curl:2.5,len:.52,spread:.02,thumb:[[-.17,-.04,0],[-.22,-.16,.1],[-.16,-.27,.16]]},
  flat:{curl:-.1,len:.42,spread:.2,thumb:[[-.16,-.02,-.04],[-.3,-.02,.04],[-.37,0,.17]]},
  up:{curl:3.5,len:.46,spread:0,thumb:[[-.17,0,.02],[-.33,0,.05],[-.47,0,.03]]}
};
const cap=(u,a,b)=>u<a?sqrt(1-((a-u)/a)**2):u>b?sqrt(max(0,1-((u-b)/(1-b))**2)):1;
function handParts(h,side){
  const soft=t=>sign(t)*abs(t)**.78;
  const palm=warp(ball(1,14,8),v=>v.set(soft(v.x)*.225*(v.z<0?1+.18*v.z:1),soft(v.y)*.145,soft(v.z)*.19));
  const parts=[palm];
  for(let i=-1;i<=1;i++){
    const pts=[],n=8;let y=.055,z=.1-.02*abs(i);
    for(let j=0;j<=n;j++){
      pts.push([i*(.152+h.spread*.5*j/n*h.len),y,z]);
      const b=-.12+h.curl*(j+.5)/n,ds=h.len*(i?.93:1)/n;y-=sin(b)*ds;z+=cos(b)*ds;
    }
    parts.push(sweep(pts,u=>{const r=.092*cap(u,.12,.86)+.0005;return [r*.94,r,2.3];},9,7));
  }
  parts.push(sweep(h.thumb.map(([x,y,z])=>[x*side,y,z]),u=>{const r=.098*cap(u,.15,.75)+.0005;return [r,r,2.2];},7,7,V(0,1,0)));
  return parts;
}
export const SHAPES=['fist','grip','flat','up'];
export function mittShape(side){
  const skin=h=>handParts(h,side).map(g=>[g,tones.white]);
  const cuff=new T.TorusGeometry(.15,.045,6,14);cuff.scale(1.05,.82,1.1);cuff.translate(0,0,-.2);
  const band=new T.TorusGeometry(.17,.052,5,14);band.scale(1.08,.86,1.3);band.translate(0,0,-.13);
  const plug=ball(.13,10,5);plug.scale(1,.8,.35);plug.translate(0,0,-.19);
  const base=bake([...skin(HANDS.open),[cuff,tones.black],[plug,tones.white],[band,tones.pink]]);
  base.morphTargetsRelative=true;
  base.morphAttributes.position=[];base.morphAttributes.normal=[];
  for(const id of SHAPES){
    const g=bake(skin(HANDS[id]));
    for(const key of ['position','normal']){
      const from=base.attributes[key].array,to=g.attributes[key].array,d=new Float32Array(from.length);
      for(let i=0;i<to.length;i++)d[i]=to[i]-from[i];
      base.morphAttributes[key].push(new T.BufferAttribute(d,3));
    }
    g.dispose();
  }
  return base;
}
// The loose end on each wrist. Pinned at the origin, blowing along -z.
export const tieShape=side=>bake([[sweep([[0,0,0],[side*.04,.07,-.18],[side*.02,.03,-.52]],
  u=>{const k=u<.42?mix(.3,1,ease(u/.42)):max(0,1-(u-.42)/.58)**.8;return [.1*k+.001,.05*k+.003,1.3];},6,6,V(.2,1,.4)),tones.pink]]);
