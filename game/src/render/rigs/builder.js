import * as T from 'three';
import {classic,glacier} from '../../core/palette.js';
import {drawFace} from '../faces.js';
import {clamp01,ease} from '../../core/math.js';

export const {ink}=classic;
export const ice=0x75eaff;
export const snow=0xf8ffff, mint=0x35e6ca, deep=0x105969, glass=0x092138;
export const {PI,sin,cos,max,min,abs}=Math, half=PI/2, sides=[-1,1];
export const ramp=clamp01;
export {ease};
export const pulse=(p,a=.25,b=.6)=>ease(p/a)*(1-ease((p-b)/(1-b)));
// Phase curves are evaluated from the combat clock, including during hit-stop.
export const beat=(p,start,peak,hold,end)=>ease((p-start)/(peak-start))*(1-ease((p-hold)/(end-hold)));
export const recoil=(p,hits=2)=>sin(2*PI*hits*p)*(1-p)**2;

export const cache=new Map();
// Use the same ink for every expression, independent of hit lighting.
export const facePaint=new T.MeshBasicMaterial({vertexColors:true});
// Single shared un-tinted actor paint for hands, blades, and standby silhouettes.
export const sharedPaint=new T.MeshLambertMaterial({vertexColors:true});

// Bake each rigid piece once, including its colors. Only the joints move at runtime.
export function shape(key,build){
  if(cache.has(key)) return cache.get(key);
  const xyz=[],rgb=[],v=new T.Vector3(),c=new T.Color();
  function add(g,color,x,y,z,ax=0,ay=0,az=0){
    g.rotateX(ax);g.rotateY(ay);g.rotateZ(az);
    const pos=g.attributes.position, idx=g.index;
    c.setHex(color);
    for(let i=0;i<(idx?idx.count:pos.count);i++){
      v.fromBufferAttribute(pos,idx?idx.getX(i):i);
      xyz.push(v.x+x,v.y+y,v.z+z);rgb.push(c.r,c.g,c.b);
    }
    g.dispose();
  }
  function box(color,x,y,z,w,h,d,...angles){
    add(new T.BoxGeometry(w,h,d),color,x,y,z,...angles);
  }
  function drum(color,x,y,z,lower,upper,h,n,...angles){
    add(new T.CylinderGeometry(upper,lower,h,n),color,x,y,z,...angles);
  }
  function poly(color,pts,z=0,d=0,x=0,y=0,...angles){
    const path=new T.Shape();
    for(let i=0;i<pts.length;i+=2)path[i?'lineTo':'moveTo'](pts[i],pts[i+1]);
    const g=d?new T.ExtrudeGeometry(path,{depth:d,bevelEnabled:false}):new T.ShapeGeometry(path);
    add(g,color,x,y,z,...angles);
  }
  // Pip's bells, boots and core use one continuous shell. Each ring gives the
  // height, half-width, half-depth and paint of the interval beneath it, with an
  // optional toe offset and face color. This avoids hidden interior box faces.
  function shell(rings){
    function quad(tint,one,two,three,four){
      c.setHex(tint);
      xyz.push(...one,...two,...three,...one,...three,...four);
      for(let i=0;i<6;i++)rgb.push(c.r,c.g,c.b);
    }
    let last;
    for(const [y,w,d,tint,z=0,front=tint] of rings){
      const rim=[[-w,y,z-d],[-w,y,z+d],[w,y,z+d],[w,y,z-d]];
      if(!last)quad(tint,rim[3],rim[2],rim[1],rim[0]);
      else for(let i=0;i<4;i++){
        const j=(i+1)%4;
        quad(i===1?front:tint,last[i],last[j],rim[j],rim[i]);
      }
      last=rim;
    }
    quad(rings[rings.length-1][3],...last);
  }
  build({box,drum,poly,add,shell});
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();
  cache.set(key,g);
  return g;
}

export function joint(parent,x=0,y=0,z=0){
  const j=new T.Group();parent.add(j);j.position.set(x,y,z);return j;
}

// Each expression is one rigid piece, including both eyes and the smile.
export function expression(id,mood,element){
  const frost=element==='frost';
  return shape('face/'+id+'/'+mood+(frost?'/ice':''),({poly})=>{
    drawFace(poly,id,mood,ink,frost?glacier.gold:classic.gold);
  });
}

// High Stepper holds the foot still while the body keeps moving. Fit the red
// struts between three animated pins instead of swinging the sole off its mark.
// Each arm is a rigid segment with an animated attachment at either end.
// The same construction pins the Walker's feet while the hips recoil.
export function linkage(overlap=0){
  const up=new T.Vector3(0,1,0),delta=new T.Vector3();
  return (mesh,a,b)=>{
    delta.subVectors(b,a);
    mesh.position.lerpVectors(a,b,.5);
    mesh.scale.y=delta.length()+overlap;
    mesh.quaternion.setFromUnitVectors(up,delta.normalize());
  };
}

// Broad transparent-looking cuts in solid colour. Each crystal edge
// spins on the same axle as the blade, with no extra draw or glow pass.
export function iceBlade({drum,poly},teeth,r){
  const rim=[];
  for(let i=0;i<teeth;i++){
    const a=i*2*PI/teeth,b=a+3.6/teeth;
    rim.push(.69*r*cos(a),.69*r*sin(a),r*cos(b),r*sin(b));
  }
  poly(snow,rim,0,.21,-.105,0,0,half);
  drum(ink,0,0,0,.744,.744,.22,teeth,0,PI/teeth,half);
  drum(glacier.blue,0,0,0,.602,.602,.24,teeth,0,PI/teeth,half);
  drum(glacier.red,0,0,0,.31,.31,.346,6,0,0,half);
}

// The airborne and docked mitt are the same rigid piece. Local +Z is the
// knuckle face. The short inside thumb leaves a notch above the cuff.
export function makeHand(side){
  const g=shape('pip/hand/'+side,({box})=>{
    box(mint,0,0,-.223,.443,.44,.188);
    box(snow,.037*side,0,.088,.483,.525,.445);
    box(snow,-.246*side,-.085,.139,.194,.242,.28,0,0,.19*side);
  });
  const mitt=new T.Mesh(g,sharedPaint);
  mitt.name=side<0?'gloveL':'gloveR';
  return mitt;
}

// The returning projectiles and the Bunker's held blades share the same profile.
export function makeBlade(element){
  const frozen=element==='frost';
  const g=shape(frozen?'bunker/ice':'bunker/disc',({drum,poly})=>{
    if(frozen)return iceBlade({drum,poly},12,1.05);
    const rim=[];
    for(let i=0;i<14;i++){
      const a=i*PI/7;
      rim.push(.884*cos(a),.884*sin(a),1.05*cos(a+.135),1.05*sin(a+.135));
    }
    poly(classic.gold,rim,0,.16,-.08,0,0,half);
    drum(classic.blue,0,0,0,.258,.258,.35,8,0,0,half);
  });
  return new T.Mesh(g,sharedPaint);
}
