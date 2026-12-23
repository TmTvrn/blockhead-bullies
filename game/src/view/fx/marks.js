// Ground marks, target brackets and contact shadows. Everything here is redrawn
// from scratch each frame into two dynamic meshes, so there is nothing to track.
import * as T from 'three';
import {ivory,ink,red,gold} from '../../core/palette.js';
import {clamp01,ease} from '../../core/math.js';
import {bake} from '../props/kit.js';

const {PI,sin,cos,abs,max,min,round,ceil}=Math,TAU=2*PI;
const night=0x14262c,pink=0xff2f9a,pinkDeep=0xc4126f;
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
  tri(x0,y0,x1,y1,x2,y2){
    if(!this.room(3))return;
    const n=this.dot(x0,y0),ix=this.idx.array;
    this.dot(x1,y1);this.dot(x2,y2);
    ix[this.i++]=n;ix[this.i++]=n+1;ix[this.i++]=n+2;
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
  // A trap that shuts. Ink teeth on yellow grow in from the rim, and when they
  // are half way in, he lands. The middle stays light: Pip is black, and he is
  // the one thing that must never get lost in there.
  function jaws(r,p,locked){
    const count=max(8,round(r*6.5)),step=TAU/count,bite=(r-.1)*(.12+.44*p);
    floor.tint(locked?red:gold,locked?1:.5).arc(0,r);
    if(!locked)floor.tint(gold,.96).arc(max(0,r-.12-bite*.45),r);
    else floor.tint(gold).arc(r*.34,r);
    floor.tint(ink);
    for(let i=0;i<count;i++){
      const a=i*step,b=a+step,m=a+step/2,tip=r-.1-bite*(i%2?.86:1);
      floor.tri((r-.1)*sin(a),(r-.1)*cos(a),(r-.1)*sin(b),(r-.1)*cos(b),tip*sin(m),tip*cos(m));
    }
    floor.arc(r-.13,r+.03);
    if(locked)floor.tint(red).arc(r-.03,r+.07);
    floor.tint(ivory).arc(r+.05,r+.12);
  }
  // The same bite for whatever comes down square.
  function crate(w,p,locked){
    const count=max(3,round(w*3)),step=2*w/count,bite=w*(.12+.44*p);
    floor.tint(gold,locked?1:.5).rect(0,0,2*w,2*w);
    if(locked)floor.tint(red).rect(0,0,w*.7,w*.7);
    floor.tint(ink);
    for(let k=0;k<4;k++){
      const c=[1,0,-1,0][k],s=[0,1,0,-1][k];
      for(let i=0;i<count;i++){
        const a=-w+i*step,m=a+step/2,tip=w-bite*max(.2,1-abs(m)/w);
        floor.tri(a*c+w*s,w*c-a*s,(a+step)*c+w*s,w*c-(a+step)*s,m*c+tip*s,tip*c-m*s);
      }
      floor.rect(w*s,w*c,c?2*w+.13:.13,c?.13:2*w+.13);
    }
    floor.tint(ivory);
    for(const e of [-1,1]){floor.rect(0,e*(w+.1),2*w+.27,.07);floor.rect(e*(w+.1),0,.07,2*w+.27);}
  }
  // What to do about it, in the colour that means help: arrows leading out.
  function out(x,y,dx,dy,s){
    const slide=.12*sin(clock*9);
    x+=dx*slide;y+=dy*slide;
    for(const [k,hex] of [[1.5,ivory],[1,pink]]){
      floor.tint(hex);
      const w=s*k,f=s*(.62+.35*(k-1)),b=s*.38*k;
      floor.tri(x+dx*f,y+dy*f,x-dy*w-dx*b,y+dx*w-dy*b,x+dy*w-dx*b,y-dx*w-dy*b);
    }
  }
  // Stay, but not on the floor: arrows standing up on the rim.
  function up(x,y,z,r){
    const bob=.1*sin(clock*9);
    for(let i=0;i<4;i++){
      const a=i*PI/2+PI/4;
      over.upright(x+r*sin(a),y+.62+bob,z+r*cos(a),lens);
      for(const [k,hex] of [[1.42,ivory],[1,pink]]){
        over.tint(hex);
        over.tri(0,.3*k,-.27*k,-.03*k,.27*k,-.03*k);
        over.quad(-.1*k,-.02,.1*k,-.02,.1*k,-.27*k,-.1*k,-.27*k);
      }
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
    disc(x,y,z,r,{p=0,locked=false,safe=false,jump=false,square=0}={}){
      floor.flat(x,y,z);
      if(safe){
        floor.tint(pink,.2).arc(0,r);
        floor.tint(pinkDeep,.95).arc(r-.15,r+.03);
        floor.tint(ivory).arc(r-.12,r);
        const count=max(6,round(r*5));
        floor.tint(pink);
        for(let i=0;i<count;i++){
          const a=i*TAU/count+clock*.4;
          floor.round((r-.34)*sin(a),(r-.34)*cos(a),.075,10);
        }
        return;
      }
      p=clamp01(p);
      if(square)crate(square/2,p,locked);
      else jaws(r,p,locked);
      if(jump)up(x,y,z,r);
      else if(r>.7)for(let i=0;i<4;i++){
        const a=i*PI/2,d=r+.45;
        out(d*sin(a),d*cos(a),sin(a),cos(a),.2);
      }
    },
    // The front runs down the lane. When it gets to the end, so does he.
    lane(x,y,z,yaw,len,width,{p=0,locked=false}={}){
      floor.flat(x,y,z,yaw);
      p=clamp01(p);
      const w=width/2,box=(a,b,c,d)=>floor.quad(a,b,c,b,c,d,a,d),front=locked?len:len*p;
      floor.tint(ivory);box(-w-.1,-.1,-w-.03,len+.1);box(w+.03,-.1,w+.1,len+.1);box(-w-.1,len+.03,w+.1,len+.1);
      floor.tint(gold,.5);if(front<len)box(-w,front,w,len);
      floor.tint(locked?red:gold,.98);box(-w,0,w,front);
      if(locked){floor.tint(gold);box(-w+.2,0,w-.2,len);}
      // Fat arrows, the way he will go, marching faster once he has made up his mind.
      const pitch=max(.9,w*1.5),t=pitch*.42,rise=w*.72,shift=(clock*(locked?5:1.4))%pitch;
      for(let at=shift-pitch;at<len;at+=pitch){
        const a=max(0,at),live=at+rise+t<=len;
        if(!live||at<0)continue;
        floor.tint(ink,a+rise<front?1:.42);
        for(const e of [-1,1])floor.quad(0,at+rise,0,at+rise+t,e*(w-.1),at+t,e*(w-.1),at);
      }
      floor.tint(ink);
      box(-w-.03,-.03,-w+.1,len+.03);box(w-.1,-.03,w+.03,len+.03);box(-w,len-.1,w,len+.03);
      if(front<len&&front>.1)box(-w,front-.07,w,front+.07);
      for(const u of len>5?[.3,.68]:[.5])for(const e of [-1,1])out(e*(w+.46),len*u,e,0,.2);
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
        over.tint(pink,seen).arc(r-.042,r+.042,a-half,a+half,8);
      }
    },
    landing(x,y,z,r=.42){
      floor.flat(x,y,z);
      floor.tint(ink,.32).arc(r-.075,r+.075);
      floor.tint(pink).arc(r-.05,r+.05);
      floor.tint(ivory).arc(r-.028,r+.02);
      floor.tint(ivory).round(0,0,.06,12);
    }
  };
}
