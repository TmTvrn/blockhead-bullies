// Workbench for stage props. One bake per design carries colour AND normals, so
// smooth turned ivory and hard bully blocks can share a single mesh.
import * as T from 'three';
import {ivory,ink,pink,pinkDeep,red} from '../../core/palette.js';

const {PI,sin,cos,hypot,round}=Math;
export const ivoryShade=0xdccbab;

// Bully plastic takes the light as it comes. Pip's props carry a little light
// of their own, or their south faces turn beige and stop saying "help".
export const matte=new T.MeshLambertMaterial({vertexColors:true});
export const wind={value:0};
function lift(material,amount,sways){
  material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*${amount.toFixed(2)};`);
    if(!sways)return;
    // Cloth sways on the GPU. Every flag shares this clock and material.
    s.uniforms.uWind=wind;
    s.vertexShader='uniform float uWind;\nattribute float sway;\n'+s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      float breeze=uWind*5.2+modelMatrix[3][0]*.7-sway*4.2;
      transformed.z+=sway*.2*sin(breeze);
      transformed.y+=sway*sway*.07*cos(breeze*.8);`);
  };
  material.customProgramCacheKey=()=>'stage-lift'+amount+!!sways;
  return material;
}
export const turned=lift(new T.MeshLambertMaterial({vertexColors:true}),.17);
export const gloss=lift(new T.MeshPhongMaterial({vertexColors:true,shininess:70,specular:0x8a9a92}),.15);
export const cloth=lift(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),.3,true);

const cache=new Map();
export function bake(key,build){
  const kept=cache.get(key);
  if(kept)return kept;
  const xyz=[],nrm=[],rgb=[],c=new T.Color();
  function add(geo,color,x=0,y=0,z=0,ax=0,ay=0,az=0,flat=false){
    let g=geo;
    if(flat&&g.index){g=geo.toNonIndexed();geo.dispose();}
    if(flat)g.computeVertexNormals();
    g.rotateX(ax);g.rotateY(ay);g.rotateZ(az);
    const p=g.attributes.position,n=g.attributes.normal,idx=g.index;
    c.setHex(color);
    for(let i=0;i<(idx?idx.count:p.count);i++){
      const k=idx?idx.getX(i):i;
      xyz.push(p.getX(k)+x,p.getY(k)+y,p.getZ(k)+z);
      nrm.push(n.getX(k),n.getY(k),n.getZ(k));
      rgb.push(c.r,c.g,c.b);
    }
    g.dispose();
  }
  const kit={
    add,
    // Bully parts: hard facets only.
    box:(color,x,y,z,w,h,d,...turn)=>add(new T.BoxGeometry(w,h,d),color,x,y,z,...turn),
    drum:(color,x,y,z,lower,upper,h,n,ax=0,ay=0,az=0)=>
      add(new T.CylinderGeometry(upper,lower,h,n),color,x,y,z,ax,ay,az,true),
    poly(color,pts,z=0,depth=0,x=0,y=0,...turn){
      const s=new T.Shape();
      for(let i=0;i<pts.length;i+=2)s[i?'lineTo':'moveTo'](pts[i],pts[i+1]);
      add(depth?new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}):new T.ShapeGeometry(s),color,x,y,z,...turn);
    },
    // Pip's parts: everything comes off a lathe.
    ball:(color,x,y,z,r,sy=1,n=24)=>add(new T.SphereGeometry(r,n,round(n*.7)).scale(1,sy,1),color,x,y,z),
    hoop:(color,x,y,z,r,tube,ax=0,ay=0,az=0,n=28,m=8)=>add(new T.TorusGeometry(r,tube,m,n),color,x,y,z,ax,ay,az),
    tube(color,pts,r,n=pts.length*4,m=7){
      const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
      add(new T.TubeGeometry(curve,n,r,m,false),color);
    },
    // Profile rows are [radius, y, colour of the band above]. Repeat a row for a crisp crease.
    turn(rows,x=0,y=0,z=0,n=22){
      const slope=[];
      for(let i=0;i<rows.length-1;i++){
        const dr=rows[i+1][0]-rows[i][0],dy=rows[i+1][1]-rows[i][1],l=hypot(dr,dy);
        slope.push(l>1e-6?[dy/l,-dr/l]:null);
      }
      const at=(i,side)=>{
        const a=slope[i-1]||(side<0?null:slope[i]),b=slope[i]||slope[i-1]||a;
        const u=a||b,sx=u[0]+b[0],sy=u[1]+b[1],l=hypot(sx,sy)||1;
        return [sx/l,sy/l];
      };
      for(let i=0;i<rows.length-1;i++){
        if(!slope[i])continue;
        const [r0,y0,paint=ivory]=rows[i],[r1,y1]=rows[i+1];
        const lo=slope[i-1]?at(i,1):slope[i],hi=slope[i+1]?at(i+1,1):slope[i];
        c.setHex(paint);
        for(let k=0;k<n;k++){
          const a=k*2*PI/n,b=(k+1)*2*PI/n;
          const push=(r,h,t,m)=>{
            xyz.push(x+r*sin(t),y+h,z+r*cos(t));
            nrm.push(m[0]*sin(t),m[1],m[0]*cos(t));
            rgb.push(c.r,c.g,c.b);
          };
          push(r0,y0,a,lo);push(r0,y0,b,lo);push(r1,y1,b,hi);
          push(r0,y0,a,lo);push(r1,y1,b,hi);push(r1,y1,a,hi);
        }
      }
    }
  };
  build(kit);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  cache.set(key,g);
  return g;
}

export function put(parent,geo,material=turned,x=0,y=0,z=0){
  const m=new T.Mesh(geo,material);
  m.position.set(x,y,z);
  m.castShadow=m.receiveShadow=true;
  parent.add(m);
  return m;
}
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();
  g.position.set(x,y,z);
  parent?.add(g);
  return g;
}

export function roundRect(w,h,r){
  const s=new T.Shape(),x=w/2,y=h/2;
  s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-PI/2,0);
  s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,PI/2);
  s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,PI/2,PI);
  s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,PI,PI*1.5);
  return s;
}

// Cut-paper pictograms. The same little pawn and mittens on every sign.
export function pictures({add},z0=0){
  let z=z0;
  const layer=()=>{z+=.004;return z;};
  const shape=(color,s,x,y,turn=0,flat=layer())=>add(new T.ShapeGeometry(s,8),color,x,y,flat,0,0,turn);
  function dot(color,x,y,rx,ry=rx,turn=0){
    const s=new T.Shape();s.absellipse(0,0,rx,ry,0,2*PI);
    shape(color,s,x,y,turn);
  }
  function poly(color,pts,x=0,y=0,turn=0){
    const s=new T.Shape();
    for(let i=0;i<pts.length;i+=2)s[i?'lineTo':'moveTo'](pts[i],pts[i+1]);
    shape(color,s,x,y,turn);
  }
  const bar=(color,x,y,w,h,turn=0,r=Math.min(w,h)*.49)=>shape(color,roundRect(w,h,r),x,y,turn);
  function pawn(x,y,s=1,turn=0){
    const co=cos(turn),si=sin(turn),at=(u,v)=>[x+(u*co-v*si)*s,y+(u*si+v*co)*s];
    const body=new T.Shape();
    body.moveTo(-.2*s,-.3*s);
    body.quadraticCurveTo(-.09*s,-.2*s,-.08*s,.02*s);body.lineTo(.08*s,.02*s);
    body.quadraticCurveTo(.09*s,-.2*s,.2*s,-.3*s);
    body.quadraticCurveTo(0,-.36*s,-.2*s,-.3*s);
    shape(ink,body,x,y,turn);
    dot(ink,...at(0,.17),.175*s);
    bar(pink,...at(0,0),.27*s,.085*s,turn);
    bar(pink,...at(-.17,-.05),.17*s,.07*s,turn+.7);
    for(const e of [-1,1])dot(ivory,...at(.062*e,.18),.024*s,.055*s,turn);
  }
  function mitt(x,y,s=1,turn=0,flip=1){
    const co=cos(turn),si=sin(turn),at=(u,v)=>[x+(u*co-v*si)*s,y+(u*si+v*co)*s];
    for(const [paint,pad] of [[ink,.032],[pink,0]]){
      dot(paint,...at(-.11*flip,-.01),.052*s+pad*s,.075*s+pad*s,turn+.75*flip);
      dot(paint,...at(0,0),.115*s+pad*s,.13*s+pad*s,turn);
    }
    bar(ivory,...at(0,-.115),.17*s,.06*s,turn);
  }
  // A block arrow. Points up at turn 0.
  function arrow(x,y,s=1,turn=0,color=pinkDeep){
    poly(color,[-.055*s,-.17*s,.055*s,-.17*s,.055*s,.01*s,.145*s,.01*s,0,.18*s,-.145*s,.01*s,-.055*s,.01*s],x,y,turn);
  }
  const block=(x,y,s,color=red,turn=0)=>{bar(ink,x,y,s+.05,s+.05,turn,.004);bar(color,x,y,s,s,turn,.004);};
  return {dot,poly,bar,pawn,mitt,arrow,block};
}
