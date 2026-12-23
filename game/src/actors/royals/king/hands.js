// The King's fists and his grabbing hands. Every hand is authored knuckles
// towards +z, back of the hand up, origin in the middle of the knuckle block,
// thumb on the body's side.
import * as T from 'three';
import {blue,red} from '../../../core/palette.js';
import {ink,shape,sharedPaint} from '../../kit/builder.js';
import {half} from '../../kit/curves.js';
import {springGeometry,windSpring} from './spring.js';

// Blue is the darkest colour he owns. Its facets need a painted step or the
// cuts between the fingers close up at gameplay size.
const lit=0x3b68ff,deep=0x1129b8;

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

const key=(name,s)=>'king/'+name+(s<0?'/l':'/r');
export const fistShape=s=>shape(key('fist',s),b=>fist(s,b));
export const grabShape=s=>shape(key('grab',s),b=>grab(s,b));

// The end of spring he tears off with it. It never changes again.
let torn=null;
function tornSpring(){
  if(torn)return torn;
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  torn=springGeometry();
  torn.userData.shared=true;
  windSpring(torn,v(0,0,0),v(0,0,-.25),v(0,-.05,-.45),v(.06,-.16,-.68),{turns:3.5,radius:.23,gauge:.15});
  return torn;
}
// The flying fist. Forward is +z, the origin is the middle of the knuckle
// block. `tail` is the torn-off end of spring, free for the caller to wag.
export function makeFist(d){
  const root=new T.Group(),hand=new T.Mesh(fistShape(d),sharedPaint);
  const tail=new T.Mesh(tornSpring(),sharedPaint);
  tail.position.z=-WRIST;
  tail.name='tail';hand.name='fist';
  root.name=d<0?'flyingFistL':'flyingFistR';
  root.add(hand,tail);
  return root;
}
