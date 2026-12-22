// Ground marks, target brackets and contact shadows. Everything here is redrawn
// from scratch each frame into two dynamic meshes, so there is nothing to track.
import * as T from 'three';
import {ivory,ink,mint,mintDeep,red,gold} from '../../core/valley.js';
import {clamp01,ease} from '../../core/math.js';
import {bake} from './propKit.js';

const {PI,sin,cos,max,min,round,sqrt,ceil}=Math,TAU=2*PI;
const night=0x14262c;
const paints=new Map();
const paint=hex=>{
  let c=paints.get(hex);
  if(!c)paints.set(hex,c=new T.Color(hex));
  return c;
};

// Draws 2D shapes on any plane. Later shapes cover earlier ones.
export class Layer{
  constructor(scene,name,{verts=16000,overlay=false,order=2}={}){
    this.cap=verts;this.n=0;this.i=0;
    const geo=this.geo=new T.BufferGeometry();
    const attr=(key,size)=>{
      const a=new T.BufferAttribute(new Float32Array(verts*size),size).setUsage(T.DynamicDrawUsage);
      geo.setAttribute(key,a);return a;
    };
    this.pos=attr('position',3);this.col=attr('color',4);
    this.idx=new T.BufferAttribute(new Uint16Array(verts*3),1).setUsage(T.DynamicDrawUsage);
    geo.setIndex(this.idx);
    geo.setDrawRange(0,0);
    this.mesh=new T.Mesh(geo,new T.MeshBasicMaterial({
      vertexColors:true,transparent:true,depthWrite:false,depthTest:!overlay,side:T.DoubleSide,forceSinglePass:true,
      polygonOffset:!overlay,polygonOffsetFactor:-2,polygonOffsetUnits:-8
    }));
    this.mesh.name=name;
    this.mesh.frustumCulled=false;
    this.mesh.renderOrder=order;
    scene.add(this.mesh);
    this.tint(ink);this.flat(0,0,0);
  }
  reset(){this.n=this.i=0;}
  flush(){
    this.geo.setDrawRange(0,this.i);
    this.mesh.visible=this.i>0;
    if(!this.i)return;
    this.send(this.pos,this.n*3);this.send(this.col,this.n*4);this.send(this.idx,this.i);
  }
  send(a,count){a.clearUpdateRanges();a.addUpdateRange(0,count);a.needsUpdate=true;}
  tint(hex,alpha=1){this.c=paint(hex);this.a=alpha;return this;}
  // Local x runs to the right, local y runs away along the yaw.
  flat(x,y,z,yaw=0){
    const s=sin(yaw),c=cos(yaw);
    this.ox=x;this.oy=y+.03;this.oz=z;
    this.ux=-c;this.uy=0;this.uz=s;this.vx=s;this.vy=0;this.vz=c;
    return this;
  }
  upright(x,y,z,lens){
    this.ox=x;this.oy=y;this.oz=z;
    const e=lens.elements;
    this.ux=e[0];this.uy=e[1];this.uz=e[2];this.vx=e[4];this.vy=e[5];this.vz=e[6];
    return this;
  }
  room(verts){return this.n+verts<=this.cap;}
  dot(x,y,alpha=this.a){
    const c=this.c;
    this.pos.setXYZ(this.n,this.ox+this.ux*x+this.vx*y,this.oy+this.uy*x+this.vy*y,this.oz+this.uz*x+this.vz*y);
    this.col.setXYZW(this.n,c.r,c.g,c.b,alpha);
    return this.n++;
  }
  quad(x0,y0,x1,y1,x2,y2,x3,y3){
    if(!this.room(4))return;
    const n=this.dot(x0,y0);
    this.dot(x1,y1);this.dot(x2,y2);this.dot(x3,y3);
    const ix=this.idx.array;
    ix[this.i++]=n;ix[this.i++]=n+1;ix[this.i++]=n+2;ix[this.i++]=n;ix[this.i++]=n+2;ix[this.i++]=n+3;
  }
  rect(x,y,w,h,turn=0){
    const c=cos(turn),s=sin(turn),a=w/2,b=h/2;
    this.quad(x-a*c+b*s,y-a*s-b*c,x+a*c+b*s,y+a*s-b*c,x+a*c-b*s,y+a*s+b*c,x-a*c-b*s,y-a*s+b*c);
  }
  // A stroke between two radii. `outer` lets the far edge fade away.
  arc(r0,r1,a0=0,a1=TAU,steps=max(3,ceil((a1-a0)*9)),outer=this.a){
    if(!this.room(steps*2+2))return;
    const ix=this.idx.array;
    r0=max(0,r0);
    for(let i=0;i<=steps;i++){
      const a=a0+(a1-a0)*i/steps,s=sin(a),c=cos(a);
      const n=this.dot(r0*s,r0*c);
      this.dot(r1*s,r1*c,outer);
      if(i<steps){
        ix[this.i++]=n;ix[this.i++]=n+1;ix[this.i++]=n+2;ix[this.i++]=n+1;ix[this.i++]=n+3;ix[this.i++]=n+2;
      }
    }
  }
  round(x,y,r,steps=14){
    if(!this.room(steps+1))return;
    const ix=this.idx.array,n=this.dot(x,y);
    for(let i=0;i<steps;i++){
      this.dot(x+r*sin(i*TAU/steps),y+r*cos(i*TAU/steps));
      ix[this.i++]=n;ix[this.i++]=n+1+i;ix[this.i++]=n+1+(i+1)%steps;
    }
  }
}

const TEETH=28,MAX_TEETH=TEETH*12;
const tooth=()=>bake('mark/tooth',({box})=>{
  // Unit block, base at y=0. Ink foot, red wall, gold lip.
  box(ink,0,.09,0,1.06,.18,1.12);
  box(red,0,.48,0,1,.64,1);
  box(gold,0,.9,0,1.03,.2,1.05);
});

export function makeMarks(scene,lens){
  const floor=new Layer(scene,'Stage marks',{order:2});
  const over=new Layer(scene,'Stage targets',{verts:3000,overlay:true,order:8});
  const teeth=new T.InstancedMesh(tooth(),new T.MeshLambertMaterial({vertexColors:true}),MAX_TEETH);
  teeth.instanceMatrix.setUsage(T.DynamicDrawUsage);
  teeth.frustumCulled=false;teeth.castShadow=true;teeth.count=0;teeth.name='Slam ring';
  scene.add(teeth);
  let n=0,clock=0;
  const slots=teeth.instanceMatrix.array;

  function dashes(r0,r1,r,shift=0){
    const count=max(8,round(TAU*r/.52)),step=TAU/count;
    for(let i=0;i<count;i++)floor.arc(r0,r1,(i+shift)*step,(i+shift+.6)*step,2);
  }
  // Diagonal hatching clipped to a circle.
  function hatch(r){
    for(let c=-r+.22;c<r;c+=.62){
      const lo=c,hi=min(r,c+.2),a=sqrt(max(0,r*r-lo*lo)),b=sqrt(max(0,r*r-hi*hi)),k=Math.SQRT1_2;
      floor.quad((lo-a)*k,(lo+a)*k,(lo+a)*k,(lo-a)*k,(hi+b)*k,(hi-b)*k,(hi-b)*k,(hi+b)*k);
    }
  }
  return {
    floor,over,teeth,
    begin(dt=0){floor.reset();over.reset();n=0;clock+=dt;},
    end(){
      floor.flush();over.flush();
      teeth.count=n;teeth.visible=n>0;
      if(n)teeth.instanceMatrix.needsUpdate=true;
    },
    shadow(x,y,z,r,alpha=.42){
      floor.flat(x,y-.008,z).tint(night,alpha);
      floor.arc(0,r*.5,0,TAU,20,alpha*.8);
      floor.tint(night,alpha*.8);
      floor.arc(r*.5,r,0,TAU,20,0);
    },
    disc(x,y,z,r,{p=0,locked=false,safe=false}={}){
      floor.flat(x,y,z);
      if(safe){
        floor.tint(mint,.24).arc(0,r);
        floor.tint(mintDeep,.95).arc(r-.15,r+.03);
        floor.tint(ivory).arc(r-.12,r);
        const count=max(6,round(r*5));
        floor.tint(mint);
        for(let i=0;i<count;i++){
          const a=i*TAU/count+clock*.4;
          floor.round((r-.34)*sin(a),(r-.34)*cos(a),.075,10);
        }
        return;
      }
      if(locked){
        floor.tint(red,.96).arc(0,r);
        floor.tint(ink,.5);hatch(r-.1);
        floor.tint(ink).arc(r-.13,r+.05);
        floor.tint(gold).arc(r-.23,r-.13);
        return;
      }
      p=clamp01(p);
      floor.tint(ink,.2).arc(0,r);
      const fill=(r-.16)*p;
      floor.tint(red,.8).arc(0,fill);
      if(p>.03)floor.tint(ink,.85).arc(max(0,fill-.06),fill);
      floor.tint(ink,.82).arc(r-.2,r+.04);
      floor.tint(gold);dashes(r-.155,r-.005,r,p*2.5);
    },
    lane(x,y,z,yaw,len,width,{p=0,locked=false}={}){
      floor.flat(x,y,z,yaw);
      const w=width/2;
      const box=(a,b,c,d)=>floor.quad(a,b,c,b,c,d,a,d);
      const chevron=(at,s,t)=>{
        for(const e of [-1,1])floor.quad(0,at+s*.5,0,at+s*.5-t,e*s*.72,at-s*.35-t,e*s*.72,at-s*.35);
      };
      if(locked){
        floor.tint(ink);box(-w-.05,-.05,w+.05,len+.05);
        floor.tint(gold);box(-w+.08,.08,w-.08,len-.08);
        floor.tint(red);box(-w+.17,.17,w-.17,len-.17);
        floor.tint(ink,.55);
        const s=min(.95,w*.95);
        for(let at=.75;at<len-.45;at+=.95)chevron(at,s,.24);
        return;
      }
      p=clamp01(p);
      floor.tint(ink,.2);box(-w,0,w,len);
      floor.tint(red,.8);box(-w+.12,.12,w-.12,.12+(len-.24)*p);
      if(p>.03){floor.tint(ink,.85);box(-w+.12,.06+(len-.24)*p,w-.12,.12+(len-.24)*p);}
      floor.tint(ink,.82);
      box(-w-.04,-.04,-w+.19,len+.04);box(w-.19,-.04,w+.04,len+.04);
      box(-w,-.04,w,.19);box(-w,len-.19,w,len+.04);
      floor.tint(gold);
      const along=max(2,round(len/.62)),across=max(2,round(width/.62));
      for(let i=0;i<along;i++){
        const at=(i+.5)*len/along;
        for(const e of [-1,1])floor.rect(e*(w-.075),at,.13,len/along*.6);
      }
      for(let i=0;i<across;i++){
        const at=-w+(i+.5)*width/across;
        floor.rect(at,.075,width/across*.6,.13);floor.rect(at,len-.075,width/across*.6,.13);
      }
      const s=min(.7,w*.75);
      for(let i=0;i<3;i++)chevron(len*(.25+.25*i),s,.17);
    },
    // A rolling ring of blocks 0.45 m tall. What you see is what you must clear.
    wave(x,y,z,r,{fade=0}={}){
      const live=1-clamp01(fade),grow=ease(r/.8)*live;
      floor.flat(x,y,z);
      floor.tint(ink,.75*live).arc(r-.62,r-.52);
      floor.tint(red,.34*live).arc(r-.52,r-.1);
      floor.tint(ink,.5*live).arc(r+.2,r+.27);
      floor.tint(gold,.95*live);dashes(r-.44,r-.34,max(1,r),r*.6);
      if(grow<=.01||n+TEETH>MAX_TEETH)return;
      const wide=TAU*r/TEETH*.84,deep=min(.42,.16+r*.14);
      for(let i=0;i<TEETH;i++){
        const a=i*TAU/TEETH,s=sin(a),c=cos(a);
        const tall=.45*grow*(i%2?1:.86),o=n++*16;
        slots[o]=c*wide;slots[o+1]=0;slots[o+2]=-s*wide;slots[o+3]=0;
        slots[o+4]=0;slots[o+5]=tall;slots[o+6]=0;slots[o+7]=0;
        slots[o+8]=s*deep;slots[o+9]=0;slots[o+10]=c*deep;slots[o+11]=0;
        slots[o+12]=x+s*r;slots[o+13]=y;slots[o+14]=z+c*r;slots[o+15]=1;
      }
    },
    reticle(x,y,z,size=.5,{kind='grab',p=1}={}){
      p=clamp01(p);
      if(p<=.01)return;
      over.upright(x,y,z,lens);
      if(kind==='foe'){
        const r=size*(1.45-.35*ease(p)),k=ease(min(1,p*2));
        for(let i=0;i<8;i++){
          const a=i*TAU/8+clock*1.3,u=r*sin(a),v=r*cos(a);
          over.tint(ink,.9).round(u,v,.078*k,10);
          over.tint(ivory).round(u,v,.052*k,10);
        }
        return;
      }
      const r=size*(1.9-.65*ease(p)),half=.62,turn=clock*.9+(1-p)*1.4;
      const seen=min(1,p*3);
      for(let i=0;i<4;i++){
        const a=i*PI/2+turn;
        over.tint(ink,.9*seen).arc(r-.075,r+.075,a-half-.05,a+half+.05,8);
        over.tint(mint,seen).arc(r-.042,r+.042,a-half,a+half,8);
      }
    },
    landing(x,y,z,r=.42){
      floor.flat(x,y,z);
      floor.tint(ink,.32).arc(r-.075,r+.075);
      floor.tint(mint).arc(r-.05,r+.05);
      floor.tint(ivory).arc(r-.028,r+.02);
      floor.tint(ivory).round(0,0,.06,12);
    }
  };
}
