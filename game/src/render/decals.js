import * as T from 'three';
import {clampRange as clamp,ease} from '../core/math.js';

const {sin,cos,PI,min,max}=Math;
const MAX_VERTS=12288;
const MAX_INDICES=36864;

const tint=new T.Color();
const across=new T.Vector3(),tangent=new T.Vector3();
// Cut corners repeat the stage bevel. Project a short shape along the
// key light and keep one darker contact patch under the feet.
const foot=[[-1,-.42],[-.54,-1],[.51,-1],[1,-.39],[1,.4],[.56,1],[-.57,1],[-1,.43]];
const reach={bonk:1.04,pincer:1.62,bunker:1.51,saw:1.24,walker:1.58,vault:1.1,
  wizard:.84,stepper:1,die:1.19,wheel:1.08};
export const path=Array.from({length:17},()=>new T.Vector3());

// Alternating scarlet facets and crimson undersides keep the spinning
// diamonds readable even as they pass in front of the orange court trim.
export function makeDiamond(){
  const geo=new T.OctahedronGeometry(1);
  const color=geo.attributes.position.clone();
  const c=new T.Color();
  for(let i=0;i<color.count;i+=3){
    const top=geo.attributes.normal.getY(i)>0;
    c.setHex(top?(i%2?0xff362f:0xff181c):0xd50b2d);
    for(let j=0;j<3;j++){
      const k=i+j;
      const shade=geo.attributes.position.getY(k)>0?1.32:1;
      color.setXYZ(k,c.r*shade,c.g*shade,c.b*shade);
    }
  }
  geo.setAttribute('color',color);
  return new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));
}

export function instances(scene,part,capacity){
  const batch=new T.InstancedMesh(part.geometry,part.material,capacity);
  batch.frustumCulled=false;
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  batch.count=0;
  scene.add(batch);
  return batch;
}

// Transparent floor shapes are drawn in insertion order, in one dynamic mesh.
// Local +Z always points down the attack lane, matching Fight's yaw convention.
export class Decals {
  constructor(scene){
    const geo=new T.BufferGeometry();
    const attr=(name,size)=>{
      const data=new T.BufferAttribute(new Float32Array(MAX_VERTS*size),size);
      geo.setAttribute(name,data.setUsage(T.DynamicDrawUsage));
      return data;
    };
    this.pos=attr('position',3);
    this.color=attr('color',4);
    this.indices=new T.BufferAttribute(new Uint16Array(MAX_INDICES),1).setUsage(T.DynamicDrawUsage);
    geo.setIndex(this.indices);
    const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,
      side:T.DoubleSide,forceSinglePass:true});
    // Keep wide shockwaves and corner reticles off the front of the cabinet.
    this.planes=mat.clippingPlanes=[
      new T.Plane(new T.Vector3(1,0,0),10),new T.Plane(new T.Vector3(-1,0,0),10),
      new T.Plane(new T.Vector3(0,0,1),6),new T.Plane(new T.Vector3(0,0,-1),6)
    ];
    this.mesh=new T.Mesh(geo,mat);
    this.mesh.name='Court markings';
    this.mesh.frustumCulled=false;
    scene.add(this.mesh);
    this.reset();
  }
  reset(){this.n=this.i=0;}
  flush(){
    this.mesh.geometry.setDrawRange(0,this.i);
    if(this.i===0)return;
    for(const [a,count] of [[this.pos,this.n*3],[this.color,this.n*4],[this.indices,this.i]]){
      a.clearUpdateRanges();
      a.addUpdateRange(0,count);
      a.needsUpdate=true;
    }
  }
  surface(p,height){
    this.slope=p?.axis?p:null;
    this.offset=p?(p.axis?p.a.y:p.y)-height:0;
    if(this.slope){
      this.gradient=p.to!==p.from?(p.b.y-p.a.y)/(p.to-p.from):0;
      this.origin=p.from;
    }
  }
  canFit(verts,indices=0){
    return this.n+verts<=MAX_VERTS&&this.i+indices<=MAX_INDICES;
  }
  setColor(hex){tint.setHex(hex);}
  point(x,z,opacity,y=.038,air=false){
    if(this.n>=MAX_VERTS)return false;
    const r=this.slope;
    if(!air&&r&&y<.16)y+=((r.axis==='x'?x:z)-this.origin)*this.gradient;
    this.pos.setXYZ(this.n,x,air?y:y+(this.offset||0),z);
    this.color.setXYZW(this.n++,tint.r,tint.g,tint.b,opacity);
    return true;
  }
  quad(n){
    if(n<0||n+3>=MAX_VERTS||this.i+6>MAX_INDICES)return;
    const indices=this.indices.array;
    indices[this.i++]=n;indices[this.i++]=n+1;indices[this.i++]=n+2;
    indices[this.i++]=n+1;indices[this.i++]=n+3;indices[this.i++]=n+2;
  }
  footprint(p,x,z,w,d,lean,opacity){
    if(!this.canFit(8,18))return;
    tint.setHex(0x170f36);
    const n=this.n,ix=this.indices.array;
    const left=p.x-p.w*.5+.09,right=p.x+p.w*.5-.09;
    const back=p.z-p.d*.5+.09,front=p.z+p.d*.5-.09;
    for(let i=0;i<8;i++){
      const [u,fv]=foot[i];
      const l=lean*(1-fv);
      this.point(clamp(x+w*u+l,left,right),clamp(z+d*fv-l*.73,back,front),opacity,.025);
      if(i>1){
        ix[this.i++]=n;ix[this.i++]=n+i-1;ix[this.i++]=n+i;
      }
    }
  }
  shadows(f){
    for(const a of f.foes){
      if(!a.hp||a.y<-.1)continue;
      this.surface(a.zone,f.height);
      const r=reach[a.kind]||1,hover=a.kind==='wizard'||a.kind==='stepper';
      const lift=max(0,a.y)+(hover?.53:0);
      this.footprint(a.zone,a.x,a.z,r,.64*r,.43,.33/(1+.42*lift));
      this.footprint(a.zone,a.x,a.z,.73*r,.51*r,0,.32/(1+1.22*lift));
    }
    const h=f.hero,p=f.surface;
    this.surface(p,f.height);
    if(!p.axis&&!f.air&&h.y>=-.1)this.footprint(p,h.x,h.z,.61,.41,.37,.32);
  }
  strip(x,z,w,d,angle,color,opacity=1,y,slant=0){
    if(!this.canFit(4,6))return;
    const u=sin(angle),cv=cos(angle);
    tint.setHex(color);
    for(let j=-1;j<=1;j+=2)for(let k=-1;k<=1;k+=2){
      const a=w*k*.5,b=(d*j+k*slant)*.5;
      this.point(x+a*cv+b*u,z-a*u+b*cv,opacity,y);
    }
    this.quad(this.n-4);
  }
  arrow(x,z,a,size,color,opacity=1){
    for(const s of [-1,1]){
      const off=s*size*.25;
      this.strip(x+off*cos(a),z-off*sin(a),size*.52,size*.2,a,color,opacity,.052,-s*size*.31);
    }
  }
  arc(x,z,r,width,color,opacity=1,start=0,angle=2*PI,y=.04,aspect=1){
    if(r<=0||opacity<=0||angle<=0)return;
    const inner=max(0,r-width),steps=Math.ceil(angle*clamp(r*3,6,16));
    if(!this.canFit((steps+1)*2,steps*6))return;
    tint.setHex(color);
    for(let j=0;j<=steps;j++){
      const a=start+j*angle/steps,u=sin(a),cv=cos(a)*aspect;
      this.point(x+inner*u,z+inner*cv,opacity,y);
      this.point(x+r*u,z+r*cv,opacity,y);
      if(j)this.quad(this.n-4);
    }
  }
  disk(x,z,r,color,alpha=1,aspect=1){
    if(r<=0||alpha<=0)return;
    // A shared center also removes a degenerate triangle per step.
    const steps=Math.ceil(2*PI*clamp(r*3,6,16));
    if(!this.canFit(steps+2,steps*3))return;
    const center=this.n,ix=this.indices.array;
    tint.setHex(color);
    this.point(x,z,alpha,.027);
    for(let j=0;j<=steps;j++){
      const a=j*2*PI/steps;
      this.point(x+r*sin(a),z+r*cos(a)*aspect,alpha,.027);
      if(!j)continue;
      ix[this.i++]=center;ix[this.i++]=center+j;ix[this.i++]=center+j+1;
    }
  }
  // Upright strokes for knockout rays and eighth notes in either camera.
  fleck(x,y,z,a,width,height,color,alpha=1){
    if(!this.canFit(4,6))return;
    const s=sin(a),c=cos(a);
    tint.setHex(color);
    for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){
      const u=j*width*.5,fv=i*height*.5,b=fv*c-u*s;
      this.point(x+u*c+fv*s,z-.63*b,alpha,y+.78*b,true);
    }
    this.quad(this.n-4);
  }
  // Taper each trail in screen space, even when the flight heads up-court.
  streak(direction,width,color,opacity,rush=false){
    const last=path.length-1;
    if(!this.canFit((last+1)*2,last*6))return;
    tint.setHex(color);
    across.set(1,0,0);
    for(let i=0;i<=last;i++){
      const f=i/last,pt=path[i];
      tangent.subVectors(path[min(last,i+1)],path[max(0,i-1)]);
      if(tangent.lengthSq()>1e-12){
        across.crossVectors(direction,tangent);
        if(across.lengthSq()>1e-12)across.normalize();
        else across.set(1,0,0);
      }
      const r=width*(rush?Math.sqrt(f):f)*(1-ease((f-.79)/.21));
      const alpha=opacity*(rush?min(1,2.5*f):f);
      const dx=r*across.x,dy=r*across.y,dz=r*across.z;
      this.point(pt.x+dx,pt.z+dz,alpha,pt.y+dy,true);
      this.point(pt.x-dx,pt.z-dz,alpha,pt.y-dy,true);
      if(i)this.quad(this.n-4);
    }
  }
}
