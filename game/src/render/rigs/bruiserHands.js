// The Bruiser's fists, his grabbing hands, the springs inside his arms and the
// stolen crown. Every hand is authored knuckles towards +z, back of the hand
// up, origin in the middle of the knuckle block, thumb on the body's side.
import * as T from 'three';
import {classic} from '../../core/palette.js';
import {PI,sin,cos,min,max,half,ice,ink,shape,sharedPaint} from './builder.js';

const {red,blue,gold}=classic;
// Blue is the darkest colour he owns. Its facets need a painted step or the
// cuts between the fingers close up at gameplay size.
const lit=0x3b68ff,deep=0x1129b8,wine=0xa21831;

// From the middle of the fist back to the joint where the arm plugs in.
export const WRIST=.68;

// Skin a convex solid over matching outlines. `paint` holds one colour for each
// edge of the outline, the last entry is used for both ends.
function loft(add,paint,rings){
  const n=rings[0].length/3,mid=[0,0,0];
  for(const r of rings)for(let i=0;i<r.length;i++)mid[i%3]+=r[i]/(n*rings.length);
  const at=(r,i)=>r.slice(3*(i%n),3*(i%n)+3);
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),m=new T.Vector3(...mid);
  function skin(color,points){
    const xyz=[];
    for(let i=2;i<points.length;i++){
      a.set(...points[0]);b.set(...points[i-1]);c.set(...points[i]);
      const out=b.clone().sub(a).cross(c.clone().sub(a)).dot(a.clone().sub(m));
      for(const v of out<0?[a,c,b]:[a,b,c])xyz.push(v.x,v.y,v.z);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    add(g,color,0,0,0);
  }
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++)
    skin(paint[i],[at(rings[j-1],i),at(rings[j-1],i+1),at(rings[j],i+1),at(rings[j],i)]);
  for(const r of [rings[0],rings[rings.length-1]])
    skin(paint[n]??paint[0],Array.from({length:n},(_,i)=>at(r,i)));
}

// A rectangle with its corners cut, facing down the arm.
function plate(z,w,h,cut,x=0,y=0){
  const out=[];
  for(const [u,v] of [[w-cut,h],[w,h-cut],[w,cut-h],[w-cut,-h],[cut-w,-h],[-w,cut-h],[-w,h-cut],[cut-w,h]])
    out.push(x+u,y+v,z);
  return out;
}
const same=(c,n)=>Array(n+1).fill(c);
const block=[blue,blue,blue,deep,deep,deep,blue,blue,blue];

function sleeve(add,drum){
  loft(add,same(ink,8),[plate(-.47,.36,.33,.12),plate(-.31,.36,.33,.12)]);
  loft(add,same(red,8),[plate(-.62,.46,.43,.15),plate(-.41,.39,.36,.13)]);
  drum(ink,0,0,-.65,.27,.27,.1,8,half);
}

// Peak, long flat face, then a cut back under the palm. It is a chisel from the
// side and three clear blocks from the front.
const curl=[-.14,.35, .15,.5, .4,.36, .46,.06, .4,-.3, .13,-.46, -.14,-.4];
const curlPaint=[blue,lit,blue,blue,deep,deep,deep,blue];
function finger(add,cuts){
  loft(add,curlPaint,cuts.map(([x,s,z=0,drop=0])=>{
    const out=[];
    for(let i=0;i<curl.length;i+=2)out.push(x,curl[i+1]*s-drop,curl[i]*(.45+.55*s)+z);
    return out;
  }));
}

function fist(s,{add,drum,box}){
  sleeve(add,drum);
  loft(add,block,[plate(-.35,.37,.34,.12),plate(-.05,.5,.42,.14)]);
  box(ink,0,.02,.1,.9,.64,.34);
  box(blue,-s*.52,-.1,.16,.22,.3,.44);
  finger(add,[[-.165,.96,.03],[-.1,1.05,.03],[.1,1.05,.03],[.165,.96,.03]]);
  for(const d of [-1,1])
    finger(add,[[d*.235,.9],[d*.29,.97],[d*.43,.95],[d*.555,.68,.02,.02]]);
  // A single hard wedge. It starts beside the palm, turns the corner and locks
  // the fingers shut.
  const bar=(x,y,z,h,d)=>[-s*x,y+h,z-d, -s*x,y+h*.55,z+d, -s*x,y-h*.75,z+d, -s*x,y-h,z-d];
  const thumb=[lit,blue,deep,deep,blue];
  loft(add,thumb,[bar(.4,-.02,-.16,.2,.12),bar(.62,-.05,.04,.22,.2),bar(.66,-.1,.36,.2,.19),bar(.48,-.12,.5,.21,.17)]);
  loft(add,thumb,[bar(.6,-.11,.44,.19,.17),bar(.4,-.13,.52,.21,.19),bar(-.08,-.24,.52,.18,.17),bar(-.19,-.27,.47,.11,.12)]);
}

// Both guard rings sit on the wrist, proud of the red sleeve, with an ink edge
// so the cyan holds against pale floors.
function guard({add,drum}){
  drum(ink,0,0,-.44,.61,.61,.34,8,half,0,PI/8);
  drum(ice,0,0,-.44,.635,.635,.2,8,half,0,PI/8);
  loft(add,same(ink,8),[plate(-.7,.44,.41,.13),plate(-.6,.5,.47,.15)]);
  loft(add,same(ice,8),[plate(-.725,.33,.3,.1),plate(-.68,.36,.33,.11)]);
  loft(add,same(ice,8),[plate(-.24,.45,.55,.13),plate(-.09,.4,.51,.13)]);
}

function grab(s,{add,drum}){
  sleeve(add,drum);
  loft(add,block,[plate(-.35,.37,.3,.12),plate(-.02,.52,.27,.12),plate(.12,.5,.21,.1)]);
  // Each finger is two square bars with a bend, like a mechanical claw.
  const bar=(x,y,z,w,h)=>[x-w,y+h,z, x+w,y+h,z, x+w,y-h,z-.03, x-w,y-h,z-.03];
  const paint=[lit,blue,deep,blue,blue];
  for(const [i,l] of [[-1,.92],[0,1.06],[1,.92]]){
    const x=i*.35,out=i*.13;
    loft(add,paint,[bar(x,.04,.06,.145,.16),bar(x+out,.1,.46*l,.155,.16)]);
    loft(add,paint,[bar(x+out,.1,.44*l,.15,.155),bar(x+out*1.5,-.12,.86*l,.105,.09)]);
  }
  const thumb=(x,y,z,w,h)=>[-s*(x-w),y+h,z+w*.6, -s*(x+w),y+h,z-w*.6, -s*(x+w),y-h,z-w*.6, -s*(x-w),y-h,z+w*.6];
  loft(add,paint,[thumb(.4,-.05,-.12,.13,.16),thumb(.74,-.1,.14,.14,.15)]);
  loft(add,paint,[thumb(.72,-.1,.11,.14,.145),thumb(.7,-.24,.5,.09,.09)]);
}

const key=(name,s)=>'bruiser/'+name+(s<0?'/l':'/r');
export const fistShape=s=>shape(key('fist',s),b=>fist(s,b));
export const guardShape=s=>shape(key('crown-cuff',s),b=>{fist(s,b);guard(b);});
export const grabShape=s=>shape(key('grab',s),b=>grab(s,b));

// A square bar wound eight steps to the turn. The skin is rewritten along a
// curve every frame: scaling one baked spring would turn the wire into slabs
// at nine metres and let the ends come away from the shoulder and the wrist.
const STEPS=8,MAX_TURNS=10,SEGMENTS=STEPS*MAX_TURNS;
const FACES=[red,0xd9141f,wine,0xd9141f].map(c=>new T.Color(c));
const spot=new T.Vector3(),along=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3();
const sky=new T.Vector3(0,1,0);
const wire=new Float32Array((SEGMENTS+1)*12);

export function springGeometry(){
  const g=new T.BufferGeometry(),n=SEGMENTS*24;
  const rgb=new Float32Array(n*3);
  for(let i=0;i<n;i++)FACES[(i/6|0)%4].toArray(rgb,i*3);
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  // The bounds never follow the skin. Wide enough for a full lane punch.
  g.boundingBox=new T.Box3(new T.Vector3(-.4,-.4,-.4),new T.Vector3(.4,.4,.4));
  g.boundingSphere=new T.Sphere(new T.Vector3(),40);
  return g;
}

// a, b, c, d are the control points of the curve the spring is threaded on.
// `ripple` is a travelling wave in metres, it dies at both ends.
export function windSpring(g,a,b,c,d,{turns=9,radius=.28,gauge=.17,ripple=0,phase=0}={}){
  const count=min(SEGMENTS,Math.round(turns*STEPS));
  const length=max(.05,a.distanceTo(b)+b.distanceTo(c)+c.distanceTo(d));
  // Wire thickness along the axis gives way when the coils stack up solid.
  const thick=.5*min(gauge,.72*length/turns),wide=.5*gauge;
  for(let i=0;i<=count;i++){
    const u=i/count,v=1-u,k0=v*v*v,k1=3*v*v*u,k2=3*v*u*u,k3=u*u*u;
    spot.set(k0*a.x+k1*b.x+k2*c.x+k3*d.x,k0*a.y+k1*b.y+k2*c.y+k3*d.y,k0*a.z+k1*b.z+k2*c.z+k3*d.z);
    const e0=v*v,e1=2*v*u,e2=u*u;
    along.set(e0*(b.x-a.x)+e1*(c.x-b.x)+e2*(d.x-c.x),e0*(b.y-a.y)+e1*(c.y-b.y)+e2*(d.y-c.y),
      e0*(b.z-a.z)+e1*(c.z-b.z)+e2*(d.z-c.z));
    if(along.lengthSq()<1e-8)along.set(0,0,1);
    along.normalize();
    side.crossVectors(sky,along);
    if(side.lengthSq()<1e-4)side.set(1,0,0);
    side.normalize();up.crossVectors(along,side);
    if(ripple){
      const wave=ripple*sin(PI*u)*sin(u*11-phase);
      spot.addScaledVector(up,wave).addScaledVector(side,.45*wave);
    }
    const angle=i*2*PI/STEPS,ca=cos(angle),sa=sin(angle);
    for(let j=0;j<4;j++){
      const r=radius+(j===0||j===3?wide:-wide),z=j<2?thick:-thick,o=i*12+j*3;
      wire[o]=spot.x+r*(ca*side.x+sa*up.x)+z*along.x;
      wire[o+1]=spot.y+r*(ca*side.y+sa*up.y)+z*along.y;
      wire[o+2]=spot.z+r*(ca*side.z+sa*up.z)+z*along.z;
    }
  }
  const {position,normal}=g.attributes,P=position.array,N=normal.array;
  let w=0;
  for(let i=0;i<count;i++)for(let j=0;j<4;j++){
    // Faces in FACES order: outside, back edge, inside, front edge.
    const k=(j+3)%4,p=i*12+k*3,q=i*12+j*3,r=p+12,n=q+12;
    const ux=wire[n]-wire[p],uy=wire[n+1]-wire[p+1],uz=wire[n+2]-wire[p+2];
    const vx=wire[q]-wire[r],vy=wire[q+1]-wire[r+1],vz=wire[q+2]-wire[r+2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const l=Math.hypot(nx,ny,nz)||1;
    nx/=l;ny/=l;nz/=l;
    for(let e=0;e<6;e++){
      const o=e===0||e===3?p:e===1?r:e===5?q:n;
      P[w]=wire[o];P[w+1]=wire[o+1];P[w+2]=wire[o+2];
      N[w]=nx;N[w+1]=ny;N[w+2]=nz;w+=3;
    }
  }
  g.setDrawRange(0,count*24);
  position.needsUpdate=normal.needsUpdate=true;
}

// The flying fist. Forward is +z, the origin is the middle of the knuckle
// block. `tail` is the torn-off end of spring, free for the caller to wag.
export function makeFist(d){
  const root=new T.Group(),hand=new T.Mesh(fistShape(d),sharedPaint);
  const tail=new T.Mesh(springGeometry(),sharedPaint);
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  windSpring(tail.geometry,v(0,0,0),v(0,0,-.25),v(0,-.05,-.45),v(.06,-.16,-.68),{turns:3.5,radius:.23,gauge:.15});
  tail.position.z=-WRIST;
  tail.name='tail';hand.name='fist';
  root.name=d<0?'flyingFistL':'flyingFistR';
  root.add(hand,tail);
  return root;
}

// Square-cut battlements on a square band. The origin sits at the brim. The ink
// line keeps gold off his gold head and the wine cap fills the ring from above.
export const crownShape=()=>shape('bruiser/crown',({add,box})=>{
  const w=.47;
  box(ink,0,.035,0,2*w+.05,.07,2*w+.05);
  box(wine,0,.13,0,2*w-.1,.16,2*w-.1);
  const post=(x,z,h,r,lean)=>{
    const ring=(y,s,k)=>[x*k-s,y,z*k-s, x*k+s,y,z*k-s, x*k+s,y,z*k+s, x*k-s,y,z*k+s];
    loft(add,same(gold,4),[ring(.07,r,1),ring(h*.62,r*1.08,1+lean*.6),ring(h,r*.2,1+lean)]);
  };
  for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0]]){
    box(gold,x*(w-.045),.18,z*(w-.045),x?.09:2*w,.25,z?.09:2*w);
    if(!z)post(x*(w-.05),0,.5,.1,.12);
  }
  for(const x of [-1,1])for(const z of [-1,1])post(x*(w-.06),z*(w-.06),.66,.115,.2);
  // One stone for each half of his paint. Red leads, blue is what a follower sees.
  for(const [z,c,b] of [[1,red,0xff5a5f],[-1,blue,lit]]){
    const gem=(s,d)=>[0,.25+s,z*(w+d), s,.25,z*(w+d), 0,.25-s,z*(w+d), -s,.25,z*(w+d)];
    loft(add,same(gold,4),[gem(.29,-.1),gem(.31,.03)]);
    loft(add,same(ink,4),[gem(.23,.02),gem(.23,.075)]);
    loft(add,[b,c,c,b,c],[gem(.18,.06),gem(.09,.14)]);
  }
});

export function makeCrown(){
  const crown=new T.Mesh(crownShape(),sharedPaint);
  crown.name='crown';
  return crown;
}
