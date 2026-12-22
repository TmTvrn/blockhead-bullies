// Surface finish for the valley. Nature is felt, clay, stone and turned wood:
// soft edges, a grain you feel more than see. Bully blocks get flat paint and
// ink seams, nothing else. That contrast is what tells the two apart.
//
// All materials read the same two baked attributes, so whole regions merge:
//   grain  xyz = authored world position, w = baked occlusion
//   aux    per family, see each block below
// Grain follows the authored position, so it never swims on a moving solid.
import * as T from 'three';
import {valley,ink} from '../../core/valley.js';

const {floor,PI}=Math;
const lin=hex=>new T.Color(hex);
const ratio=([a,b])=>{const p=lin(a),q=lin(b);return new T.Color(q.r/p.r,q.g/p.g,q.b/p.b);};

// One small tiling noise: r soft mottle, g fine nap, ba slope of the nap.
// Mip levels average the slope to zero, so the bump fades out with distance.
function makeNoise(size=128){
  let seed=71;
  const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const octave=n=>{
    const g=Float32Array.from({length:n*n},rnd);
    return (x,y)=>{
      const u=x*n/size,v=y*n/size,i=floor(u),j=floor(v);
      let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
      const at=(p,q)=>g[(p%n)+(q%n)*n];
      return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;
    };
  };
  const o=[4,9,18,37,64].map(octave),soft=[],fine=[];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    soft.push(o[0](x,y)*.5+o[1](x,y)*.32+o[2](x,y)*.18);
    fine.push(o[2](x,y)*.2+o[3](x,y)*.4+o[4](x,y)*.4);
  }
  const data=new Uint8Array(size*size*4),at=(x,y)=>fine[(x+size)%size+((y+size)%size)*size];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=x+y*size;
    data[i*4]=255*T.MathUtils.clamp((soft[i]-.5)*1.9+.5,0,1);
    data[i*4+1]=255*T.MathUtils.clamp((fine[i]-.5)*1.7+.5,0,1);
    data[i*4+2]=127.5+190*(at(x+1,y)-at(x-1,y));
    data[i*4+3]=127.5+190*(at(x,y+1)-at(x,y-1));
  }
  const t=new T.DataTexture(data,size,size);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
  return t;
}

const varyings=`
varying vec4 vGrain;varying vec4 vAux;
`;
const helpers=`
uniform float uCraft;uniform sampler2D uNoise;
// Box filtered checker: crisp close up, a plain average far away, never shimmers.
float checker(vec2 p){
  vec2 w=max(fwidth(p),1e-4);
  vec2 i=2.*(abs(fract((p-.5*w)*.5)-.5)-abs(fract((p+.5*w)*.5)-.5))/w;
  return .5-.5*i.x*i.y;
}
// Distance to the nearest whole number as an antialiased line of half width h.
float seam(float u,float h){
  float w=fwidth(u)+1e-5,d=abs(fract(u+.5)-.5);
  return (1.-smoothstep(h-w*.5,h+w*.7,d))*min(1.,2.*h/w+.15);
}
// Lean the normal by a slope measured on the ground plane or up the wall.
vec3 lean(vec3 n,vec2 g,float flatTop){
  vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
  vec3 a=mix(cross(up,n),(viewMatrix*vec4(1.,0.,0.,0.)).xyz,flatTop);
  vec3 b=mix(up,(viewMatrix*vec4(0.,0.,1.,0.)).xyz,flatTop);
  return normalize(n-a*g.x-b*g.y);
}
`;

// aux: x scallop count along the rim, y metres below the top, z how far the felt
// hangs down (8 = path top, 9 = lawn top), w clay layer number.
const earth=`
float isTop=step(5.,vAux.z);
vec2 uv=mix(vec2(vAux.x*.62,vGrain.y),vGrain.xz,isTop);
vec4 big=texture2D(uNoise,uv*.085),small=texture2D(uNoise,uv*.62);
float mottle=(big.r-.5)*uCraft,nap=(small.g-.5)*uCraft;
float hem=vAux.z+uCraft*(step(.2,vAux.z)*.13*(abs(sin(3.14159*vAux.x))-.6)+nap*.035);
float fw=fwidth(vAux.y)+1e-4;
float felt=max(isTop,smoothstep(-fw,fw,hem-vAux.y));
vec3 top=diffuseColor.rgb*mix(vec3(1.),mix(uPathMate,uLawnMate,step(8.5,vAux.z)),isTop*checker(vGrain.xz*.5));
top*=1.+mottle*.13+nap*.17;
float l=vAux.w+mottle*.42,lw=min(.5,fwidth(l)+.001),li=floor(l),lf=fract(l);
float k=mod(li,3.),kn=mod(li+1.,3.);
vec3 ca=k<.5?uClay:k<1.5?uBand:uPale,cb=kn<.5?uClay:kn<1.5?uBand:uPale;
vec3 wall=mix(ca,cb,smoothstep(1.-lw,1.,lf));
// South walls only catch glancing sun. This lifts them to L 45 to 50, clear of the drop.
float strata=sin(vGrain.y*13.+big.r*9.)*uCraft;
wall*=1.42+mottle*.22+nap*.2+strata*.022;
wall*=mix(1.,mix(.86,1.,smoothstep(0.,.16,lf)*smoothstep(0.,.1,1.-lf)),uCraft*step(.5,vAux.w));
wall=mix(wall,uDeep,.7*smoothstep(3.5,13.,vAux.y));
wall*=mix(1.,mix(.6,1.,smoothstep(0.,.62,vAux.y-hem)),uCraft);
top*=mix(1.,mix(.86,1.04,smoothstep(.0,.13,hem-vAux.y)),uCraft*(1.-isTop));
diffuseColor.rgb=mix(wall,top,felt)*mix(1.,vGrain.w,uCraft);
normal=lean(normal,(small.ba-.5)*uCraft*mix(.55,.42,felt),isTop);
`;

// aux: x stone count along the wall, y course number, z 0 wall, 1 cap or border,
// 2 checkered top, w unused.
const stone=`
float isTop=step(1.5,vAux.z),cap=step(.5,vAux.z);
vec2 uv=mix(vec2(vAux.x*.95,vGrain.y),vGrain.xz,isTop);
vec4 big=texture2D(uNoise,uv*.12),small=texture2D(uNoise,uv*.36);
float mottle=(big.r-.5)*uCraft,nap=(small.g-.5)*uCraft;
float grout=isTop*max(seam(vGrain.x*.5,.009),seam(vGrain.z*.5,.009));
float row=floor(vAux.y);
float joint=(1.-cap)*max(seam(vAux.y,.035),seam(vAux.x+.5*mod(row,2.),.02));
float block=fract(sin(dot(vec2(floor(vAux.x+.5*mod(row,2.)),row),vec2(12.9,78.2)))*437.5);
diffuseColor.rgb*=mix(vec3(1.),uStoneMate,isTop*checker(vGrain.xz*.5));
diffuseColor.rgb*=1.+mottle*.16+nap*.1+(1.-cap)*(block-.5)*.13;
diffuseColor.rgb*=1.-.3*joint-.16*grout;
diffuseColor.rgb*=mix(1.,vGrain.w,uCraft);
normal=lean(normal,(small.ba-.5)*uCraft*.3,isTop);
`;

// aux: x metres along the grain, y metres across, z ring offset per board.
const wood=`
vec4 big=texture2D(uNoise,vec2(vAux.x*.07,vAux.y*.5)+vAux.z),small=texture2D(uNoise,vec2(vAux.x*.1,vAux.y*1.7)+vAux.z);
float ring=sin((vAux.y*5.+big.r*5.+vAux.z*7.)*6.2832);
diffuseColor.rgb*=1.+uCraft*(ring*.035+(small.g-.5)*.26+(big.r-.5)*.12);
diffuseColor.rgb*=mix(1.,vGrain.w,uCraft);
normal=lean(normal,vec2(0.,small.a-.5)*uCraft*.4,step(.8,abs(dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz))));
`;

// aux: x sway in metres, y rim light, z grain (0 felt, 1 turned wood, 2 pebble).
const craft=`
vec2 uv=vGrain.xy+vGrain.z*vec2(.62,.78);
uv*=vAux.z>.5&&vAux.z<1.5?vec2(1.8,.16):vec2(.8);
vec4 big=texture2D(uNoise,uv*.22),small=texture2D(uNoise,uv);
diffuseColor.rgb*=1.+uCraft*((big.r-.5)*.16+(small.g-.5)*.2);
diffuseColor.rgb*=mix(1.,vGrain.w,uCraft);
normal=lean(normal,(small.ba-.5)*uCraft*.5,0.);
float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
diffuseColor.rgb*=1.+uCraft*vAux.y*(rim*rim*.75-.1);
`;

// aux: xy cell coordinates (an ink seam at every whole number), zw how much
// longer than the shorter side each cell is, so seams keep one width.
// Paint without seams keeps z at 0, and x is then sway, as for foliage.
const block=`
float cut=max(seam(vAux.x,.026/max(vAux.z,.01)),seam(vAux.y,.026/max(vAux.w,.01)));
diffuseColor.rgb=mix(diffuseColor.rgb,uInk,cut*step(.01,vAux.z));
`;

// The castle's own paint. Dust fades every colour towards one grey-teal of its
// own value and pulls the values together, so whoever stands in front keeps the
// only raw primaries. Ink blocks stay the darkest thing there, ink seams do not.
const dusty=`
float cut=max(seam(vAux.x,.026/max(vAux.z,.01)),seam(vAux.y,.026/max(vAux.w,.01)))*step(.01,vAux.z);
vec3 raw=diffuseColor.rgb;
float value=dot(raw,vec3(.2126,.7152,.0722)),painted=smoothstep(.012,.04,value);
// Greener blue first. Straight towards grey it would turn purple on the way.
float dust=1.-pow(1.-uDust,1.35);
raw.g+=dust*.42*max(0.,raw.b-raw.g);
vec3 quiet=vec3(.80,1.,.95)*mix(.012,.115+.30*sqrt(value),painted);
raw=mix(raw,quiet,dust);
diffuseColor.rgb=mix(raw,mix(uInk,raw*.62,min(1.,uDust*1.5)),cut);
`;

const sway=still=>`
#include <begin_vertex>
{
  float loose=${still};
  float a=uTime*1.35+grain.x*.31+grain.z*.23;
  transformed.x+=loose*aux.x*(sin(a)+.35*sin(a*2.7+1.));
  transformed.z+=loose*aux.x*.6*cos(a*.83);
}`;

export function makeFinish({crafted=true}={}){
  const noise=makeNoise();
  const uniforms={
    uCraft:{value:crafted?1:0},uTime:{value:0},uDust:{value:0},uNoise:{value:noise},
    uLawnMate:{value:ratio(valley.lawn)},uPathMate:{value:ratio(valley.path)},uStoneMate:{value:ratio(valley.stone)},
    uClay:{value:lin(valley.clay)},uBand:{value:lin(valley.clayBand)},
    uPale:{value:lin(valley.clay).lerp(lin(valley.path[1]),.38)},
    uDeep:{value:lin(valley.clayDeep).lerp(lin(valley.pitDeep),.45)},uInk:{value:lin(ink)}
  };
  function make(name,body,moves){
    const m=new T.MeshLambertMaterial({vertexColors:true});
    m.name='finish/'+name;
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,uniforms);
      s.vertexShader=s.vertexShader
        .replace('#include <common>','#include <common>\nattribute vec4 grain;attribute vec4 aux;uniform float uTime;'+varyings)
        .replace('#include <begin_vertex>',(moves?sway(moves):'#include <begin_vertex>')+'\nvGrain=grain;vAux=aux;');
      const facet=name==='block'||name==='dusty'?'':`
        if(uCraft<.5)normal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));`;
      s.fragmentShader=s.fragmentShader
        .replace('#include <common>','#include <common>\nuniform float uDust;uniform vec3 uLawnMate,uPathMate,uStoneMate,uClay,uBand,uPale,uDeep,uInk;'+varyings+helpers)
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{'+facet+body+'}');
    };
    m.customProgramCacheKey=()=>'valley/'+name;
    return m;
  }
  const contact=new T.MeshBasicMaterial({
    color:0x2c3b38,vertexColors:true,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
  });
  contact.name='finish/contact';
  const f={
    earth:make('earth',earth),stone:make('stone',stone),wood:make('wood',wood),
    craft:make('craft',craft,'1.'),block:make('block',block,'step(aux.z,.001)'),dusty:make('dusty',dusty),contact,uniforms,
    get crafted(){return uniforms.uCraft.value>.5;},
    setCrafted(on){uniforms.uCraft.value=on?1:0;contact.opacity=on?1:0;contact.visible=!!on;},
    dispose(){noise.dispose();for(const k of ['earth','stone','wood','craft','block','dusty','contact'])f[k].dispose();}
  };
  f.setCrafted(crafted);
  return f;
}

// ---------------------------------------------------------------------------
// Geometry baking shared by terrain and scenery.

const paints=new Map();
const paint=hex=>{
  if(!paints.has(hex))paints.set(hex,new T.Color(hex));
  return paints.get(hex);
};
const NONE=[0,0,0,0];

export class Bin{
  constructor(ox=0,oy=0,oz=0){
    this.o=[ox,oy,oz];this.n=0;
    this.pos=[];this.nor=[];this.col=[];this.grain=[];this.aux=[];this.idx=[];
  }
  v(x,y,z,nx,ny,nz,color,aux=NONE,ao=1){
    const c=typeof color==='number'?paint(color):color,o=this.o;
    this.pos.push(x-o[0],y-o[1],z-o[2]);this.nor.push(nx,ny,nz);this.col.push(c.r,c.g,c.b);
    this.grain.push(x,y,z,ao);this.aux.push(aux[0],aux[1],aux[2],aux[3]);
    return this.n++;
  }
  tri(a,b,c){this.idx.push(a,b,c);}
  quad(a,b,c,d){this.idx.push(a,b,c,a,c,d);}
  // A flat polygon, corners counter-clockwise seen from the front.
  face(pts,color,aux=NONE,ao=1){
    const [a,b,c]=pts,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    const many=Array.isArray(aux[0]),first=this.n;
    pts.forEach((p,i)=>this.v(p[0],p[1],p[2],nx,ny,nz,color,many?aux[i]:aux,Array.isArray(ao)?ao[i]:ao));
    for(let i=2;i<pts.length;i++)this.tri(first,first+i-1,first+i);
  }
  // Rows of vertices sharing smooth normals. Row 0 is the upper or outer one and
  // the last column repeats the first when the surface closes.
  sheet(rows,closed,color,auxAt,aoAt,lockTop){
    const m=rows.length,n=rows[0].length,nor=new Float32Array(m*n*3);
    const add=(i,x,y,z)=>{nor[i*3]+=x;nor[i*3+1]+=y;nor[i*3+2]+=z;};
    const wedge=(ia,ib,ic,a,b,c)=>{
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
      add(ia,x,y,z);add(ib,x,y,z);add(ic,x,y,z);
    };
    for(let r=0;r<m-1;r++)for(let i=0;i<n-1;i++){
      const a=r*n+i,b=a+1,c=b+n,d=a+n;
      wedge(a,b,c,rows[r][i],rows[r][i+1],rows[r+1][i+1]);
      wedge(a,c,d,rows[r][i],rows[r+1][i+1],rows[r+1][i]);
    }
    const base=this.n;
    for(let r=0;r<m;r++){
      if(closed)for(let k=0;k<3;k++){
        const s=nor[r*n*3+k]+nor[(r*n+n-1)*3+k];nor[r*n*3+k]=nor[(r*n+n-1)*3+k]=s;
      }
      for(let i=0;i<n;i++){
        const j=(r*n+i)*3,p=rows[r][i];
        let x=nor[j],y=nor[j+1],z=nor[j+2];
        if(lockTop&&!r)[x,y,z]=lockTop;
        const l=Math.hypot(x,y,z)||1;
        this.v(p[0],p[1],p[2],x/l,y/l,z/l,typeof color==='function'?color(r,i):color,auxAt?auxAt(r,i):NONE,aoAt?aoAt(r,i):1);
      }
    }
    for(let r=0;r<m-1;r++)for(let i=0;i<n-1;i++){
      const a=base+r*n+i;this.quad(a,a+1,a+1+n,a+n);
    }
  }
  // Turned on a lathe. Profile runs from the top down as [radius, height].
  lathe(x,y,z,profile,seg,color,aux=NONE,ao,bend){
    const rows=profile.map(([r,h])=>Array.from({length:seg+1},(_,i)=>{
      const a=i*2*PI/seg,b=bend?bend(h):NONE;
      return [x+b[0]+r*Math.cos(a),y+h,z+b[1]+r*Math.sin(a)];
    }));
    this.sheet(rows,true,typeof color==='function'?r=>color(r,profile[r][1]):color,
      typeof aux==='function'?r=>aux(profile[r][1]):()=>aux,ao?r=>ao(profile[r][1]):null);
  }
  ball(x,y,z,rx,ry,rz,color,{seg=14,rings=8,aux=NONE,ao,warp}={}){
    const rows=[];
    for(let r=0;r<=rings;r++){
      const t=r/rings*PI;
      rows.push(Array.from({length:seg+1},(_,i)=>{
        const a=(i%seg)*2*PI/seg,u=Math.sin(t)*Math.cos(a),v=Math.cos(t),w=Math.sin(t)*Math.sin(a),k=warp?warp(u,v,w):1;
        return [x+u*rx*k,y+v*ry*k,z+w*rz*k];
      }));
    }
    this.sheet(rows,true,color,typeof aux==='function'?(r,i)=>aux(rows[r][i][1]):()=>aux,ao?(r,i)=>ao(rows[r][i][1]):null);
  }
  // Square-cut box from a to b half sizes. cell > 0 draws ink seams on it.
  box(x,y,z,w,h,d,color,{cell=0,yaw=0,aux,faces=63,tilt=0,roll=0}={}){
    const c=Math.cos(yaw),s=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt),cr=Math.cos(roll),sr=Math.sin(roll);
    const at=(i,j,k)=>{
      let px=i*w/2,py=j*h/2,pz=k*d/2;
      [px,py]=[px*cr-py*sr,px*sr+py*cr];
      [py,pz]=[py*ct-pz*st,py*st+pz*ct];
      return [x+px*c+pz*s,y+py,z-px*s+pz*c];
    };
    const sides=[
      [[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1],w,d],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],w,h],
      [[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1],d,h],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1],d,h],
      [[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1],w,h],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],w,d]
    ];
    sides.forEach((q,n)=>{
      if(!(faces>>n&1))return;
      this.face(q.slice(0,4).map(p=>at(...p)),color,aux||(cell?cells(q[4],q[5],cell):NONE));
    });
  }
  // Copy a finished bin in, turned about y and scaled.
  stamp(src,x,y,z,yaw=0,s=1,sy=s,tint){
    const c=Math.cos(yaw),n=Math.sin(yaw),base=this.n,o=this.o;
    for(let i=0;i<src.n;i++){
      const a=i*3,b=i*4,px=src.pos[a]*s,py=src.pos[a+1]*sy,pz=src.pos[a+2]*s;
      const wx=x+px*c+pz*n,wy=y+py,wz=z-px*n+pz*c;
      this.pos.push(wx-o[0],wy-o[1],wz-o[2]);
      const nx=src.nor[a],nz=src.nor[a+2];
      this.nor.push(nx*c+nz*n,src.nor[a+1],nz*c-nx*n);
      const k=tint||1;
      this.col.push(src.col[a]*k,src.col[a+1]*k,src.col[a+2]*k);
      this.grain.push(wx,wy,wz,src.grain[b+3]);
      this.aux.push(src.aux[b],src.aux[b+1],src.aux[b+2],src.aux[b+3]);
    }
    for(const i of src.idx)this.idx.push(base+i);
    this.n+=src.n;
  }
  geometry(){
    const g=new T.BufferGeometry();
    const put=(k,a,n)=>g.setAttribute(k,new T.Float32BufferAttribute(a,n));
    put('position',this.pos,3);put('normal',this.nor,3);put('color',this.col,3);
    put('grain',this.grain,4);put('aux',this.aux,4);
    g.setIndex(this.idx);
    return g;
  }
}

// Whole cells across a face, plus the aspect that keeps seams one width.
export function cells(w,h,cell){
  const nu=Math.max(1,Math.round(w/cell)),nv=Math.max(1,Math.round(h/cell)),cu=w/nu,cv=h/nv,m=Math.min(cu,cv);
  const a=cu/m,b=cv/m;
  return [[0,0,a,b],[nu,0,a,b],[nu,nv,a,b],[0,nv,a,b]];
}

// Collects bins by material and by region, so far regions can be culled.
export class Batch{
  constructor(size=64){this.size=size;this.bins=new Map();}
  bin(name,x,z){
    const key=name+'/'+floor(x/this.size)+'/'+floor(z/this.size);
    let b=this.bins.get(key);
    if(!b)this.bins.set(key,b=Object.assign(new Bin(),{material:name}));
    return b;
  }
  flush(root,finish,{cast=true}={}){
    for(const [key,b] of this.bins){
      if(!b.n)continue;
      const m=new T.Mesh(b.geometry(),finish[b.material]);
      m.name=key;
      m.receiveShadow=b.material!=='contact';m.castShadow=cast&&b.material!=='contact';
      m.matrixAutoUpdate=false;
      if(b.material==='contact')m.renderOrder=1;
      root.add(m);
    }
    this.bins.clear();
  }
}
