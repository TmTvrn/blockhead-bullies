// Pip: a turned-ivory chess pawn in a knitted mint scarf, with two mittens
// that go wherever they like. Smooth shaded on purpose. Everything around him
// is matte felt or flat plastic, so the polish alone says who the hero is.
import * as T from 'three';
import {ivory,ink,mint,mintDeep} from '../../core/valley.js';
import {clamp01,clampSym,ease,mix,wrapAngle} from '../../core/math.js';
import {beat} from './builder.js';

const {PI,sin,cos,abs,max,min,hypot,sqrt,exp,atan2,floor}=Math, sides=[-1,1];
const shade=0xdcc7a4, felt=mintDeep, wool=0x24c9a8;

// Conventions the sim relies on: mitt.pitch > 0 aims up, mitt.big is 0..1 (or a
// boolean), and pip.head is where a crown band about .42 m across comes to rest.
// Proportions live here so the toy can be re-cut without touching the acting.
export const look={
  head:.42,wide:1.04,headY:1.115,     // skull radius, sideways stretch, centre height
  base:.465,waist:.175,neckY:.725,       // bell
  eyeX:.162,eyeY:-.065,eyeW:.07,eyeH:.137,
  mitt:1.14,reach:.73
};
// He takes the crown on his head this long after `win` begins.
export const CROWN_AT=1.4;

// ---------------------------------------------------------------- modelling

const tint=new T.Color(), tone=new T.Color(), v=new T.Vector3();

// Merge smooth indexed parts into one mesh. `paint(x,y,z,color)` may shade
// a vertex, which is how grooves and knit get their depth without textures.
function bake(parts){
  const xyz=[],nor=[],rgb=[],idx=[];
  for(const [g,color,paint] of parts){
    const p=g.attributes.position,n=g.attributes.normal,o=xyz.length/3;
    for(let i=0;i<p.count;i++){
      xyz.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));
      tint.setHex(color);paint?.(p.getX(i),p.getY(i),p.getZ(i),tint,i);
      rgb.push(tint.r,tint.g,tint.b);
    }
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
const darken=(c,hex,w)=>c.lerp(tone.setHex(hex),clamp01(w));

// A closed grid: `at(u,a,out)` for u in 0..1 along and a in 0..2PI around.
// Seam and pole vertices share one normal so nothing shows a crease.
function sweep(rows,cols,at,flip=false){
  const xyz=[],idx=[];
  for(let i=0;i<=rows;i++)for(let j=0;j<cols;j++){at(i/rows,j/cols*2*PI,v);xyz.push(v.x,v.y,v.z);}
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const a=i*cols+j,b=i*cols+(j+1)%cols,c=a+cols,d=b+cols;
    if(flip)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);
  g.computeVertexNormals();
  const n=g.attributes.normal,p=g.attributes.position;
  for(const row of [0,rows]){
    let x=0,y=0,z=0;
    for(let j=0;j<cols;j++){const k=row*cols+j;x+=n.getX(k);y+=n.getY(k);z+=n.getZ(k);}
    // Only a real pole gets merged. An open rim keeps its own normals.
    if(hypot(p.getX(row*cols)-p.getX(row*cols+1),p.getY(row*cols)-p.getY(row*cols+1),p.getZ(row*cols)-p.getZ(row*cols+1))>1e-4)continue;
    const l=hypot(x,y,z)||1;
    for(let j=0;j<cols;j++)n.setXYZ(row*cols+j,x/l,y/l,z/l);
  }
  return g;
}

function bodyGeometry(L){
  const b=L.base,w=L.waist,n=L.neckY;
  const profile=new T.CatmullRomCurve3([
    [b*.84,.155],[b*.95,.167],[b*1.005,.21],[b*1.005,.25],[b*.95,.293],[b*.865,.309],
    [b*.845,.327],[b*.79,.365],[mix(w,b,.58),.43],[mix(w,b,.35),.505],[mix(w,b,.17),.585],[mix(w,b,.05),.665],[w,n],[w,n+.09]
  ].map(([r,y])=>new T.Vector3(r,y,0)),false,'catmullrom',.5).getPoints(24);
  const lathe=new T.LatheGeometry(profile.map(p=>new T.Vector2(p.x,p.y)),26);
  const foot=new T.LatheGeometry([new T.Vector2(.001,.17),new T.Vector2(b*.84,.155)],14);
  return bake([
    [lathe,ivory,(x,y,z,c)=>{
      const r=hypot(x,z);
      darken(c,shade,.9*exp(-(((y-.314)/.014)**2))+.55*clamp01((y-n+.17)/.15)+.25*clamp01((.2-y)/.04)*(r<b));
    }],
    [foot,felt]
  ]);
}

// Cable knit: the ridges wind round the collar like rope, so it still reads as
// wool from thirteen metres away.
function scarfGeometry(L){
  const R=.235,r=.118,turns=13;
  const ring=(cy,rad,tube,tilt,rows,phase)=>sweep(rows,8,(u,a,o)=>{
    const t=u*2*PI,k=1+.1*cos(turns*t+2*a+phase),rr=rad+tube*k*cos(a);
    o.set(rr*sin(t),cy+tube*.92*k*sin(a)+tilt*rr*cos(t),rr*cos(t));
  },true);
  const knit=(x,y,z,c,i)=>{
    const col=i%8,row=(i-col)/8,t=row/52*2*PI,a=col/8*2*PI;
    darken(c,mintDeep,.42*(.5-.5*cos(turns*t+2*a))+.35*clamp01((L.neckY-.03-y)/.09));
  };
  const knot=new T.SphereGeometry(1,10,7);
  knot.scale(.135,.115,.1);knot.rotateX(-.25);knot.translate(0,L.neckY+.03,-.335);
  return bake([[ring(L.neckY+.035,R,r,.05,52,0),mint,knit],[knot,mint,(x,y,z,c)=>darken(c,mintDeep,.55*clamp01(abs(x)/.03-.0)*clamp01((.035-abs(x))/.02)+.3*clamp01((L.neckY-y)/.06))]]);
}

function headGeometry(L){
  const g=new T.SphereGeometry(L.head,28,17);g.scale(L.wide,1,1);
  return bake([[g,ivory,(x,y,z,c)=>darken(c,shade,.5*clamp01((-y/L.head-.55)/.4))]]);
}

function bootGeometry(){
  const g=new T.SphereGeometry(1,14,9),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const toe=clamp01(z*.5+.5);
    x*=.112+.03*toe;z=z*.165+.035;
    y=max(y*(.15-.03*toe),-.075)+.075;
    p.setXYZ(i,x,y,z);
  }
  g.computeVertexNormals();
  return bake([[g,ink]]);
}

// One mitten, five hands. All shapes share a topology, so a fist opens by
// morphing instead of swapping. Local +z is where the fingers go, -y the palm.
const hands={
  //      half width, half depth, length, curl, squareness, thumb: root z, yaw, drop, curl, length
  open:{w:.215,h:.15,l:.44,curl:.75,q:2.35,t:[-.045,.95,.12,.35,.21]},
  fist:{w:.225,h:.2,l:.385,curl:.32,q:2.9,t:[.02,.02,.62,1.5,.23]},
  grip:{w:.215,h:.145,l:.5,curl:2.35,q:2.5,t:[-.03,.45,.75,.8,.2]},
  flat:{w:.232,h:.1,l:.47,curl:-.12,q:2.4,t:[-.06,1.12,.0,.05,.23]},
  up:{w:.225,h:.2,l:.385,curl:.32,q:2.9,t:[-.02,1.57,-.05,-.1,.29]}
};
const ROWS=10,COLS=14;
function handPart(h,side){
  const pow=(x,e)=>Math.sign(x)*abs(x)**e;
  const palm=sweep(ROWS,COLS,(u,a,o)=>{
    // The spine curls down towards the palm after the knuckles.
    const s=u*u*(3-2*u)*.25+u*.75,bend=h.curl*max(0,s-.22)/.78;
    let y=0,z=-.2;
    const steps=8,ds=s/steps*h.l;
    for(let i=0;i<steps;i++){const b=h.curl*max(0,(i+.5)/steps*s-.22)/.78;y-=sin(b)*ds;z+=cos(b)*ds;}
    const round=sqrt(max(0,1-max(0,(s-.55)/.45)**2.3)),wrist=mix(.66,1,ease(s/.38));
    const w=h.w*round*wrist,d=h.h*round*mix(.74,1,ease(s/.38));
    const x=w*pow(cos(a),2/h.q),n=d*pow(sin(a),2/h.q);
    o.set(x*side,y+n*cos(bend),z+n*sin(bend));
  },side<0);
  const [rz,yaw,drop,curl,len]=h.t;
  const thumb=sweep(7,9,(u,a,o)=>{
    let x=.11,y=-.015-.03*drop,z=rz-.03;
    const ds=u*len/6;
    for(let i=0;i<6;i++){
      const g=yaw-curl*.55*(i/6)*u,e=drop+curl*.35*(i/6)*u;
      x+=sin(g)*cos(e)*ds;z+=cos(g)*cos(e)*ds;y-=sin(e)*ds;
    }
    const r=.093*sqrt(max(0,1-max(0,(u-.55)/.45)**2.2)),g=yaw-curl*.55*u;
    o.set(-side*(x+r*cos(a)*cos(g)),y+r*sin(a),z-r*cos(a)*sin(g));
  },side>0);
  return [palm,thumb];
}
function mittGeometry(side){
  const cuff=sweep(24,6,(u,a,o)=>{
    const t=u*2*PI,k=1+.1*cos(8*t);
    const r=.13+.066*k*cos(a);
    o.set(r*1.08*cos(t),r*.93*sin(t),-.215+.075*sin(a));
  },true);
  const plug=new T.SphereGeometry(.135,10,3,0,2*PI,0,PI/2);plug.scale(1,.5,1);plug.rotateX(-PI/2);plug.translate(0,0,-.222);
  const build=h=>{
    const [palm,thumb]=handPart(h,side);
    return [[palm,ivory,(x,y,z,c)=>darken(c,shade,.45*clamp01((-.1-z)/.07))],[thumb,ivory]];
  };
  const base=bake([...build(hands.open),[cuff.clone(),mint,(x,y,z,c,i)=>darken(c,mintDeep,.32*(.5-.5*cos(floor(i/6)*2*PI/3)))],[plug,wool]]);
  const count=base.attributes.position.count;
  base.morphTargetsRelative=true;
  base.morphAttributes.position=[];base.morphAttributes.normal=[];
  for(const id of ['fist','grip','flat','up']){
    const g=bake(build(hands[id]));
    for(const key of ['position','normal']){
      const from=base.attributes[key].array,to=g.attributes[key].array,d=new Float32Array(count*3);
      for(let i=0;i<to.length;i++)d[i]=to[i]-from[i];
      base.morphAttributes[key].push(new T.BufferAttribute(d,3));
    }
    g.dispose();
  }
  cuff.dispose();
  return base;
}

// ------------------------------------------------------------------- eyes

// An eye is one brush stroke with a left and a right edge. Every mood is the
// same stroke in another shape, so any mood can flow into any other.
const STROKE=22, moods=['blink','happy','strain','shock','dizzy'];
function strokes(L){
  const {eyeW:w,eyeH:h}=L,make=fn=>Float32Array.from({length:(STROKE+1)*4},(_,i)=>fn(floor(i/4)/STROKE)[i%4]);
  const oval=(a,b)=>s=>{const t=s*PI;return [-a*sin(t),b*cos(t),a*sin(t),b*cos(t)];};
  const line=(path,thick)=>s=>{
    const e=1e-3,[x,y]=path(s),[x0,y0]=path(max(0,s-e)),[x1,y1]=path(min(1,s+e));
    const l=hypot(x1-x0,y1-y0)||1,cap=thick*sqrt(max(0,1-max(0,abs(2*s-1)-.82)**2/.0324));
    const nx=(y1-y0)/l*cap,ny=-(x1-x0)/l*cap;
    return [x+nx,y+ny,x-nx,y-ny];
  };
  return {
    open:make(oval(w,h)),
    shock:make(oval(w*1.42,h*1.16)),
    blink:make(line(s=>[.078*(2*s-1),-.03-.022*(1-(2*s-1)**2)],.017)),
    happy:make(line(s=>[.084*(2*s-1),-.045+.085*(1-(2*s-1)**2)],.024)),
    strain:make(line(s=>[.07-.15*abs(2*s-1),.085*(1-2*s)],.024)),
    dizzy:make(line(s=>{const r=.012+.088*s,t=s*4.1*PI;return [r*cos(t),r*1.1*sin(t)];},.0135))
  };
}

// ------------------------------------------------------------------ the rig

const KEYS=('px py pz rx ry rz pivot lean roll twist sq hx hy hz hup stick mp '+
  'lid slope gx gy pupil blink happy strain shock dizzy').split(' ');
for(const i of [0,1])for(const k of ['fx','fy','fz','fp','fr','mx','my','mz','ma','mb','mc','ms','fist','grip','flat','up'])KEYS.push(k+i);
const NODES=7, ROWS_T=2*(NODES-1)+5, SEG=[.156,.126], YARN=18;
const up=new T.Vector3(0,1,0);

export function makePip(L=look){
  const root=new T.Group(),all=new T.Group();root.name='pip';root.add(all);
  const polish=new T.MeshPhongMaterial({vertexColors:true,specular:0x4a453c,shininess:42,emissive:0x14130f});
  const knit=new T.MeshLambertMaterial({vertexColors:true,emissive:0x0a3329});
  const paint=new T.MeshBasicMaterial({vertexColors:true});
  const mesh=(parent,g,m,name)=>{const o=new T.Mesh(g,m);o.castShadow=true;o.name=name;parent.add(o);return o;};

  // body: where he stands. pose: the whole piece tips about a pivot.
  // trunk: bell, collar and head lean and squash above planted boots.
  const body=new T.Group(),pose=new T.Group(),trunk=new T.Group(),skull=new T.Group(),head=new T.Group();
  all.add(body);body.add(pose);pose.add(trunk);trunk.add(skull);skull.add(head);
  pose.rotation.order='XZY';skull.rotation.order='YXZ';
  head.position.y=L.head*.86;
  mesh(trunk,bodyGeometry(L),polish,'bell');
  mesh(trunk,scarfGeometry(L),knit,'scarf');
  mesh(skull,headGeometry(L),polish,'head');
  const boot=bootGeometry(),boots=sides.map(d=>{const b=mesh(pose,boot,polish,d<0?'bootL':'bootR');b.rotation.order='YXZ';return b;});
  const mitts=sides.map(d=>{const m=mesh(all,mittGeometry(d),polish,d<0?'mittL':'mittR');m.frustumCulled=false;m.updateMorphTargets();return m;});

  // --- eyes
  const S=strokes(L),EV=(STROKE+1)*3,GV=2*9,eyeGeo=new T.BufferGeometry();
  const eyePos=new Float32Array(2*(EV+GV)*3),eyeRgb=new Float32Array(eyePos.length),eyeIdx=[];
  for(let e=0;e<2;e++){
    const o=e*(EV+GV);
    for(let i=0;i<STROKE;i++)for(let j=0;j<2;j++){
      const a=o+i*3+j,b=a+1,c=a+3,d=b+3;
      eyeIdx.push(a,c,b,b,c,d);
    }
    for(let k=0;k<2;k++)for(let i=0;i<8;i++){const c=o+EV+k*9;eyeIdx.push(c,c+1+i,c+1+(i+1)%8);}
    for(let i=0;i<EV+GV;i++){tint.setHex(i<EV?ink:ivory);tint.toArray(eyeRgb,(o+i)*3);}
  }
  eyeGeo.setAttribute('position',new T.BufferAttribute(eyePos,3).setUsage(T.DynamicDrawUsage));
  eyeGeo.setAttribute('color',new T.BufferAttribute(eyeRgb,3));eyeGeo.setIndex(eyeIdx);
  const eyes=mesh(skull,eyeGeo,paint,'eyes');eyes.frustumCulled=false;
  const stamp=(k,x,y,lift)=>{
    const a=x/L.head,b=y/L.head,r=L.head+lift;
    eyePos[k]=r*sin(a)*cos(b)*L.wide;eyePos[k+1]=r*sin(b);eyePos[k+2]=r*cos(a)*cos(b);
  };
  function drawEyes(P){
    let open=1;for(const m of moods)open-=P[m];
    open=max(0,open);
    for(let e=0;e<2;e++){
      const d=sides[e],o=e*(EV+GV)*3,cx=d*L.eyeX+P.gx,cy=L.eyeY+P.gy;
      const fat=1+.28*P.pupil,top=L.eyeH*fat*(1-2*P.lid);
      for(let i=0;i<=STROKE;i++){
        const n=i*4;let ax=0,ay=0,bx=0,by=0;
        for(let m=-1;m<5;m++){
          const w=m<0?open*fat:P[moods[m]];if(!w)continue;
          const s=S[m<0?'open':moods[m]];
          // Mirror so that > and < both point at the nose.
          const f=m===2||m===4?-d:1;
          if(f>0){ax+=w*s[n];ay+=w*s[n+1];bx+=w*s[n+2];by+=w*s[n+3];}
          else{ax-=w*s[n+2];ay+=w*s[n+3];bx-=w*s[n];by+=w*s[n+1];}
        }
        // The lid is a straight cut. Its slope does the job of an eyebrow.
        const cut=w=>top+P.slope*w*d;
        if(P.lid||P.slope){ay=min(ay,cut(ax));by=min(by,cut(bx));}
        const k=o+i*9;
        stamp(k,cx+ax,cy+ay,.004);stamp(k+3,cx+(ax+bx)/2,cy+(ay+by)/2,.0085);stamp(k+6,cx+bx,cy+by,.004);
      }
      // Both glints sit on the sun's side, never mirrored.
      const g=clamp01(open*1.4-.4)*(1-.5*P.lid)+.72*P.shock;
      for(let k=0;k<2;k++){
        const q=o+(EV+k*9)*3,rx=(k?.012:.024)*g,ry=(k?.0145:.034)*g;
        const x=cx+(k?.45:-.33)*L.eyeW*fat+.12*P.gx,y=cy+(k?-.5:.42-.7*P.lid)*L.eyeH*fat;
        stamp(q,x,y,.0125);
        for(let i=0;i<8;i++)stamp(q+3+i*3,x+rx*cos(i*PI/4),y+ry*sin(i*PI/4),.0115);
      }
    }
    eyeGeo.attributes.position.needsUpdate=true;
  }

  // --- scarf tails: two verlet chains skinned as one soft ribbon mesh
  const HEX=6,tailPos=new Float32Array(2*ROWS_T*HEX*3),tailNor=new Float32Array(tailPos.length),tailRgb=new Float32Array(tailPos.length),tailIdx=[];
  // Rows double up at a stripe so its edge stays crisp.
  const rowAt=[];for(let i=0;i<ROWS_T;i++)rowAt.push(0);
  {const cuts=[.62,.72,.8,.9],plain=ROWS_T-8;let n=0;
    for(let i=0;i<plain;i++)rowAt[n++]=i<plain-1?i/(plain-1)*.56:1;
    for(const c of cuts){rowAt[n++]=c-1e-4;rowAt[n++]=c+1e-4;}
    rowAt.sort((a,b)=>a-b);}
  for(let t=0;t<2;t++)for(let i=0;i<ROWS_T;i++)for(let j=0;j<HEX;j++){
    const k=t*ROWS_T*HEX+i*HEX+j,u=rowAt[i],pale=(u>.62&&u<.72)||(u>.8&&u<.9);
    tint.setHex(pale?ivory:mint);if(!pale)darken(tint,mintDeep,.02+.2*(i%2)*(u<.6)+.25*(u<.05));
    tint.toArray(tailRgb,k*3);
    if(i<ROWS_T-1){const n=t*ROWS_T*HEX+i*HEX+(j+1)%HEX;tailIdx.push(k,k+HEX,n,n,k+HEX,n+HEX);}
  }
  for(let t=0;t<2;t++)for(const i of [0,ROWS_T-1]){
    const o=(t*ROWS_T+i)*HEX;for(let j=1;j<HEX-1;j++)if(i)tailIdx.push(o,o+j+1,o+j);else tailIdx.push(o,o+j,o+j+1);
  }
  const ribbon=(pos,nor,rgb,idx,mat,name)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('normal',new T.BufferAttribute(nor,3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setIndex(idx);
    const m=mesh(all,g,mat,name);m.frustumCulled=false;return m;
  };
  const tails=ribbon(tailPos,tailNor,tailRgb,tailIdx,knit,'tails');
  const chain=sides.map(()=>({x:new Float32Array(NODES*3),o:new Float32Array(NODES*3),a:new T.Vector3(),b:new T.Vector3()}));

  // --- yarn: one tube per hand, redrawn between collar and cuff
  const YS=5,yarnPos=new Float32Array(2*(YARN+1)*YS*3),yarnNor=new Float32Array(yarnPos.length),yarnRgb=new Float32Array(yarnPos.length),yarnIdx=[];
  for(let t=0;t<2;t++)for(let i=0;i<=YARN;i++)for(let j=0;j<YS;j++){
    const k=(t*(YARN+1)+i)*YS+j;tint.setHex(i%2?mint:wool).toArray(yarnRgb,k*3);
    if(i<YARN){const n=(t*(YARN+1)+i)*YS+(j+1)%YS;yarnIdx.push(k,k+YS,n,n,k+YS,n+YS);}
  }
  const yarn=ribbon(yarnPos,yarnNor,yarnRgb,yarnIdx,knit,'yarn');

  // --- state that outlives a frame
  const P={},was={},off={};for(const k of KEYS)P[k]=was[k]=off[k]=0;
  const hold=sides.map(()=>({p:new T.Vector3(),q:new T.Quaternion(),op:new T.Vector3(),oq:new T.Quaternion(),since:9,span:.08,phase:'',swell:0,sv:0}));
  const sp={x:0,y:0,z:0,ax:0,ay:0,az:0};       // sprung copy of his velocity
  const nod={x:0,z:0,vx:0,vz:0};               // sprung head
  let clock=0,stride=0,pace=0,held=false,since=9,state='',yaw=0,yawOff=0,rate=0,impact=0,falling=0,first=true,lx=0,ly=0,lz=0;
  const look0=0;                               // the camera sits to the south
  let lastLand=0;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d3=new T.Vector3(),n1=new T.Vector3(),n2=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();

  // --- layering helpers. Each blends the pose so far towards a new one.
  const to=(k,x,w)=>{P[k]+=(x-P[k])*w;};
  const boot1=(i,w,x,y,z,p=0,r=0)=>{to('fx'+i,x,w);to('fy'+i,y,w);to('fz'+i,z,w);to('fp'+i,p,w);to('fr'+i,r,w);};
  const mitt1=(i,w,x,y,z,pa=.6,pb=0,pc=.25)=>{to('mx'+i,x,w);to('my'+i,y,w);to('mz'+i,z,w);to('ma'+i,pa,w);to('mb'+i,pb,w);to('mc'+i,pc,w);};
  const both=(fn,...r)=>{fn(0,...r);fn(1,...r);};
  const fingers=(i,w,id)=>{for(const k of ['fist','grip','flat','up'])to(k+i,k===id?1:0,w);};
  const mood=(id,w=1)=>{for(const m of moods)to(m,m===id?1:0,w);};
  const R=L.reach;

  function act(h,hs,reduce){
    for(const k of KEYS)P[k]=0;
    const t=h.age,s=h.state,run=pace,T0=clock;
    const sy=sin(yaw),cy=cos(yaw);
    const lf=(h.vx-sp.x)*sy+(h.vz-sp.z)*cy,ls=(h.vx-sp.x)*cy-(h.vz-sp.z)*sy;
    const vf=h.vx*sy+h.vz*cy,big=clamp01(max(hold[0].swell,hold[1].swell));
    const wave=sin(T0*2.7),late=sin(T0*2.7-.9);
    P.pivot=.55;
    // Base: at ease. Breath rises through the bell, then the head, then hands.
    P.sq=.016*wave;P.hup=.008*late;
    for(const i of [0,1]){
      const f=sin(T0*2.7-1.3-.7*i);
      mitt1(i,1,R,.63+.035*f,.06+.012*late,1.28+.07*f,.1,.22);
      boot1(i,1,.155,0,.03,0,.2);
      P['ms'+i]=1;
    }
    // Blink on a loose rhythm: usually one, sometimes two.
    const beatNo=floor(T0/2.9),bt=T0-beatNo*2.9-.7*abs(sin(beatNo*12.9)),bl=x=>x>0&&x<.13?sin(PI*x/.13):0;
    let blink=max(bl(bt),beatNo%3===1?bl(bt-.21):0);

    if(s==='ground'){
      const idle=1-run;
      const calm=clamp01(1-run*8)*ease((h.land-.35)/.4)*ease((h.clap-.6)/.5)*ease((min(h.punch[0],h.punch[1])-.6)/.5)*(1-big);
      if(calm>0&&!h.carry){
        // Shift the weight, then look about. The camera is behind him, so
        // every so often he checks on whoever is holding the controller.
        const w=ease(t/.6)*calm,sway=sin(T0*.9);
        P.roll+=.045*sway*w;P.px+=.018*sway*w;P.hz-=.05*sway*w;
        const u=(t+1.2)%7.4,peek=beat(u,2.6,2.95,4.3,4.65),scan=beat(u,5.3,5.55,5.95,6.2)-beat(u,6.15,6.4,6.85,7.2);
        const back=clampSym(wrapAngle(look0-yaw),2.35);
        P.hy+=(back*.86*peek+.75*scan)*w;P.twist+=(back*.14*peek+.16*scan)*w;
        P.hz+=.13*peek*w*Math.sign(back||1);P.gx+=.016*scan*w;
        mood('happy',beat(u,3.35,3.43,3.85,3.93)*w);
        const f=(t%19)-14.5;
        // Bored hands: one mitten pats the other over his head.
        if(f>0){
          const k=beat(f,0,.3,1.5,1.9)*w,tap=abs(sin(f*PI*2.3));
          mitt1(0,k,.17+.07*tap,1.66+.05*tap,.05,-.5,.1,1.4);mitt1(1,k,.17+.07*tap,1.66+.05*tap,.05,-.5,.1,1.4);
          both(fingers,k,'flat');P.hx-=.35*k;P.gy+=.02*k;
        }
      }
      if(run>0){
        const w=run,ph=stride,sn=sin(ph),bob=abs(cos(ph));
        // Contact squashes, the pass between steps floats.
        P.py+=(.035+.085*(1-bob**1.6))*w;P.sq+=(.06-.115*bob**3)*w;
        P.lean+=.2*w;P.roll+=.085*sn*w;P.twist+=.17*sn*w;
        P.hx-=.1*w;P.hy-=.15*sn*w;P.hz-=.07*sn*w;P.hup+=.018*cos(2*ph+.7)*w;
        for(const i of [0,1]){
          const k=ph+(i?PI:0),swing=cos(k),lift=max(0,-sin(k));
          boot1(i,w,.135,.21*lift,.33*swing-.04,-.4*swing*(1-lift)+lift*(.6-.6*swing),.1);
          // Counter-swing in an arc: up and in at the front, low and wide behind.
          const g=-cos(k-.35);
          mitt1(i,w,R-.05-.07*g,.62+.16*g*g+.09*g,.03+.35*g,.85-.7*g,.25+.25*g,.62);
          fingers(i,.72*w,'fist');
        }
        to('slope',-.35,.5*w);to('lid',.07,w);
      }
      // Speed changes throw his weight about.
      const push=clampSym(lf*.075,.42);
      P.lean+=push;P.roll+=clampSym(ls*-.055,.3)*(1-.2*idle);
      const skid=clamp01((-lf-.8)/1.5)*clamp01(vf/2);
      if(skid>0){
        boot1(0,skid,.2,.02,.3,-.5,.25);boot1(1,skid,.18,0,.16,-.3,.25);
        P.lean-=.16*skid;P.py-=.05*skid;P.hx+=.2*skid;
        both(mitt1,.85*skid,R+.12,.86,.24,-.55,0,.3);both(fingers,skid,'flat');to('strain',1,ease(skid*2-1));
      }
      // Lean into a turn, head first.
      const turn=clampSym(rate,9);
      P.roll+=-.024*turn*run;P.hy+=.05*turn;P.twist+=.018*turn;
    }

    if(s==='air'||s==='hoist'){
      const rise=clamp01(h.vy/8),fall=clamp01((-h.vy-1)/9),apex=(1-rise)*(1-fall),n=h.air;
      const pop=beat(n,-.01,.05,.09,.34)*clamp01(h.vy/4);
      P.sq+=.2*pop+.07*rise-.035*apex+.075*fall;
      P.lean+=.1*run*rise-.08*fall+clampSym(vf*.012,.14);
      // Takeoff: boots trail, mittens whip up. Apex: everything floats up and
      // tucks. Fall: mittens high, boots paddling for the floor.
      boot1(0,1,.125,.02+.13*apex-.02*rise,-.11*rise+.13*apex,.75*rise-.25*apex,.12);
      boot1(1,1,.125,-.0+.2*apex+.05*rise,.1*rise+.02*apex,.2*rise+.3*apex,.12);
      both(mitt1,1,R-.03+.07*apex,.62+.26*pop+.13*rise+.24*apex,.06-.05*rise,.75-1.05*apex,0,.4);
      if(fall>0){
        const k=sin(T0*21)*.09*fall;
        boot1(0,fall,.14,-.03+k,.05-k,.5+2*k,.15);boot1(1,fall,.14,-.03-k,.05+k,.5-2*k,.15);
        const flap=sin(T0*17)*.05;
        mitt1(0,fall,R+.12,1.3+flap,-.05,-1.05-flap*2,-.35,.5);mitt1(1,fall,R+.12,1.3-flap,-.05,-1.05+flap*2,-.35,.5);
        both(fingers,fall,'flat');
        P.hx+=.2*fall;P.hup+=.03*fall;P.gy-=.022*fall;P.pupil+=.25*fall;
      }
      P.hx-=.16*rise;P.gy+=.016*rise;P.hup+=.02*apex;
      both(fingers,.6*rise*(1-fall),'fist');
      if(n<.3)blink=0;
      // Thrown by his own hands: crouch on the palms, then unwind like a top.
      const u=h.handup;
      if(u<.7){
        const sit=beat(u,-.02,.045,.075,.14),go=beat(u,.08,.16,.2,.5);
        P.sq+=-.3*sit+.24*go;P.py-=.05*sit;
        boot1(0,max(sit,go*.8),.13,0,.05*sit,.1*go,.1);boot1(1,max(sit,go*.8),.13,0,.05*sit,.35*go,.1);
        P.hx+=.2*sit-.35*go;to('strain',1,sit);to('happy',1,.9*beat(u,.12,.18,.42,.52));
        if(!reduce&&u>.09)P.ry+=2*PI*(1-ease((u-.09)/.46));
        both(mitt1,.8*go,R+.1,.4,-.05,1.35,-.1,.2);both(fingers,.9*go,'flat');
      }
    }

    if(s==='hoist'){
      // Haul, tuck the knees over the lip, stand.
      const pull=beat(t,-.02,.07,.13,.3),tuck=beat(t,.1,.2,.26,.42);
      P.sq=.17*pull-.2*tuck;P.lean=.12*pull+.42*tuck;P.hx=-.3*pull-.2*tuck;
      boot1(0,1,.15,.04+.3*tuck,.3*tuck-.1*pull,-.3*tuck+.6*pull,.15);boot1(1,1,.15,.18*tuck,.08*tuck-.05*pull,.5*pull,.15);
      both(mitt1,1,.5,mix(1.1,.32,ease(t/.2)),.42-.2*ease((t-.2)/.2),.2,.1,.1);both(fingers,1,'flat');
      mood('strain',pull);to('slope',-.4,1);to('lid',.1,1);
    }

    if(s==='hang'||s==='ride'){
      // Hung from the mittens: the bell swings like the clapper it nearly is.
      const kick=s==='hang'?max(1-ease((t-.35)/.4),beat(t%4,2.6,2.7,3.1,3.3)):.35,k=sin(T0*24)*kick;
      P.pivot=1.35;P.rx=clampSym(lf*.09+vf*.035*(s==='ride'),.75)+.06*sin(T0*2.3)+.3*exp(-3.2*t)*sin(8*t);
      P.rz=clampSym(ls*-.08,.5)+.05*sin(T0*1.7);
      P.sq=.09+.06*exp(-7*t)*cos(16*t);
      boot1(0,1,.12,-.05+.1*max(0,k),.03+.13*k,.55+.5*k,.1);boot1(1,1,.12,-.05+.1*max(0,-k),.03-.13*k,.55-.5*k,.1);
      P.hx=-.42;P.hup=-.01;P.gy=.022;
      to('slope',.3*kick,1);to('pupil',.2*kick,1);
      if(s==='ride'){P.hx=-.18;P.hy=.25*sin(T0*1.3);to('happy',1,ease((t-.45)/.15)*(sin(T0*.8)>-.4?1:0));}
    }

    if(s==='zip'||s==='fly'){
      // His long axis follows the flight, so he is an arrow and never a chair.
      const sp3=hypot(h.vx,h.vz),dive=atan2(max(sp3,.01),h.vy);
      P.pivot=.75;
      P.rx=min(dive,1.75)*ease(t/.13+.12);
      P.sq=.13+.15*beat(t,-.01,.05,.1,.3);P.mp=1;
      P.hx=-1.02*sin(min(dive,PI/2));P.hup=.02;
      const k=sin(T0*26);
      boot1(0,1,.1,-.06,-.02+.07*k,1.05+.3*k,.05);boot1(1,1,.1,-.06,-.02-.07*k,1.05-.3*k,.05);
      if(s==='zip'){
        P.rz=.06*sin(T0*19);to('shock',1,.85);P.gy=.01;
        both(mitt1,1,.3,1.9,.05,-1.4,0,.2);both(fingers,1,'grip');
      }else{
        // Superhero: one fist leads, the other a hand behind it.
        mitt1(0,1,.33,2.02,.1,-1.5,.05,.3);mitt1(1,1,.36,1.72,.1,-1.5,.05,.3);both(fingers,1,'fist');
        if(!reduce)P.ry=2*PI*(1-ease(t/.5));
        to('slope',-.55,1);to('lid',.12,1);
      }
    }

    if(s==='sling'||s==='tug'){
      const x=clamp01(h.stretch),shake=(reduce?.25:1)*x*x*sin(T0*61)*.014;
      const heave=s==='tug'?.5+.5*sin(T0*7.5):0;
      P.pivot=.1;P.rx=-(.12+.5*x)-.12*heave;P.px=shake;P.pz=-.05*x;P.rz=shake*1.5;
      P.sq=-.09*x-.06*heave+shake;P.lean=.12+.1*x;P.hx=.26*x-.08*heave;P.hz=shake*3;
      // Heels in, toes up. The boots stay flat to the floor as the body goes.
      boot1(0,1,.2,.0,.2+.1*x,-.35-.25*x,.3);boot1(1,1,.17,.0,.05+.08*x,-.1-.3*x,.3);
      both(mitt1,1,.5,.75,.5,.1,.1,.4);both(fingers,1,'grip');
      to('slope',-.5,1);to('lid',.16,1);mood('strain',ease((x-.45)/.2+.4*heave*(x>.3)));
    }

    if(h.carry&&(s==='ground'||s==='air')){
      const w=sin(T0*6.1)*.045+sin(stride)*.05*run;
      P.sq-=.085;P.lean-=.15*(1-.4*run);P.roll+=w;P.hx-=.06;P.hz-=.7*w;P.gy+=.02;
      both(boot1,(1-run)*(s==='ground'),.21,0,.04,0,.35);
      both(mitt1,1,.33,1.86,.02,-.2,.25,PI-.35);both(fingers,1,'flat');
      to('slope',-.3,1);to('lid',.1,1);
    }

    // Big Mitts: fists up, chest out, bouncing on his toes.
    if(big>0&&!h.carry&&(s==='ground'||s==='air')){
      const j=sin(T0*9);
      for(const i of [0,1]){
        P['mx'+i]+=.12*big;P['my'+i]+=(.1+.025*(i?j:-j))*big;fingers(i,.95*big,'fist');
        if(s==='ground')mitt1(i,.85*(1-run)*big,R+.1,.8+.045*(i?j:-j),.26,-.35,.32,.75);
      }
      P.py+=.03*abs(j)*(1-run)*big;P.lean-=.06*(1-run)*big;to('slope',-.6,big);to('lid',.14,big);
    }

    // Punch. The bell is the counterweight: shoulder in, then flung back.
    const p0=h.punch[0],p1=h.punch[1],twin=abs(p0-p1)<.04&&p0<1;
    for(const i of [0,1]){
      const u=h.punch[i],d=sides[i];if(u>.6)continue;
      const hit=beat(u,-.03,.035,.075,.27),back=beat(u,.13,.26,.3,.55);
      if(twin){
        if(i)continue;
        P.lean+=.34*beat(u,-.02,.03,.06,.15)-.42*beat(u,.06,.13,.18,.46);P.sq+=-.2*beat(u,-.03,.02,.05,.13)+.13*beat(u,.05,.11,.15,.36);
        P.pz-=.16*beat(u,.04,.11,.16,.45);P.hx-=.2*hit;
        if(s==='ground'){boot1(0,hit,.22,0,.2,0,.25);boot1(1,hit,.22,0,-.14,.25,.25);}
      }else{
        P.twist+=-d*(.95*hit-.3*back);P.lean+=.17*hit-.1*back;P.roll+=d*.13*hit;P.sq+=-.08*hit+.05*back;
        P.hy+=d*(.8*hit-.2*back);P.pz+=.05*hit-.05*back;
        if(s==='ground'){boot1(i,hit*(1-run),.16,0,.24,0,.1);boot1(1-i,hit*(1-run),.17,0,-.17,.35,.35);}
        // The hand that stays home winds up for its turn.
        mitt1(1-i,.85*hit,R-.06,.78,-.2,-.1,.3,.7);fingers(1-i,hit,'fist');
      }
      to('slope',-.65,hit);to('lid',.17,hit);
    }

    // Clap: knees soft, chin down, arms do the work. Then see if it stuck.
    if(h.clap<.5&&s!=='hurt'&&s!=='dead'&&s!=='win'){
      const u=h.clap,hit=beat(u,-.03,.03,.1,.3),ring=beat(u,.05,.08,.1,.24)*sin(u*70);
      P.sq-=.15*hit-.05*ring;P.lean+=.12*hit-.16*beat(u,.05,.1,.16,.4);P.hx+=.1*hit;
      if(s==='ground'){boot1(0,hit,.24,0,.13,-.05,.35);boot1(1,hit,.22,0,-.12,.1,.35);}
      const gap=mix(.62,.1,ease(u/.05))+.5*ease((u-.17)/.16);
      both(mitt1,1-ease((u-.2)/.2),gap,.8,.62,-.55,.1,PI/2);both(fingers,1-ease((u-.2)/.2),'flat');
      to('blink',1,beat(u,.02,.05,.08,.15));to('slope',-.5,hit);to('lid',.14,hit);
    }
    if(h.caught<.75&&s==='ground'&&h.clap>=h.caught){
      // Got it. Chest out, chin up, and a hop he can not quite hide.
      const u=h.caught,w=beat(u,.1,.2,.5,.72);
      P.sq+=.11*w-.1*beat(u,0,.03,.06,.14);P.lean-=.2*w;P.hx-=.16*w;P.py+=.13*max(0,sin(PI*(u-.14)/.24))*(u>.14&&u<.38);
      mood('happy',w);
    }

    // Landing squash, scaled by the drop, with one rebound.
    if(h.land<.55&&s==='ground'){
      const k=impact,u=h.land,down=beat(u,-.012,.035,.07,.21),reb=beat(u,.16,.25,.27,.45);
      P.sq+=k*(-.4*down+.12*reb);P.lean+=.1*k*down;P.hx+=k*(.24*beat(u,.02,.08,.1,.25)-.12*reb);P.hup-=.05*k*beat(u,.01,.07,.09,.2);
      for(const i of [0,1]){P['fx'+i]+=.07*k*down*(1-run);P['mx'+i]+=.1*k*down;P['my'+i]+=k*(-.26*beat(u,.02,.1,.12,.27)+.12*reb);P['ma'+i]+=.4*k*down;}
      if(k>.65)to('strain',1,down);
    }

    if(s==='hurt'){
      // A star for two frames, so the hit reads, then heels over head.
      const star=1-ease((t-.1)/.16),k=(reduce?0:1);
      P.pivot=.75;P.rx=-.25*star-2*PI*k*ease((t-.08)/.42)-(1-k)*.4*beat(t,.05,.15,.25,.45);
      P.mp=1;P.sq=.17*star-.14*beat(t,.15,.25,.35,.5);
      boot1(0,1,.15+.17*star,.06*star+.1,.06+.1*star,-.6*star,.7*star);boot1(1,1,.15+.17*star,.06*star+.1,.06+.1*star,-.6*star,.7*star);
      both(mitt1,1,R-.05+.2*star,.75+.52*star,.15,-1.1*star,-.6*star,.2);both(fingers,1,'flat');
      P.hz=.2*sin(t*30)*star;mood('shock',star);to('strain',1,ease((t-.12)/.1)*(1-ease((t-.44)/.1)));
    }

    if(s==='dead')topple(t);

    if(s==='rest'){
      const w=1,slow=sin(T0*1.6);
      P.py=-.135;P.sq=-.05+.02*slow;P.lean=-.07+.02*slow;P.hx=.09+.05*slow;P.hz=.1*sin(T0*.55);P.hy=.22*sin(T0*.37);
      const tap=max(0,sin(T0*3.4))*.12*(sin(T0*.7)>0);
      boot1(0,w,.17,.13,.36,-1.15-tap,.32);boot1(1,w,.17,.13,.36,-1.15+tap*.2,.32);
      mitt1(0,w,.27,.4+.012*slow,.47,.25,.85,.05);mitt1(1,w,.2,.47+.012*slow,.45,.25,.85,.05);
      to('lid',.14,1);const doze=(t%9)-6;if(doze>0)to('blink',1,beat(doze,0,.35,1.6,1.75));
    }

    if(s==='win')promote(t,reduce);

    // Eyes: a blink sits on top of any open mood.
    const shut=max(P.happy,P.strain,P.blink,P.dizzy);
    if(blink>shut&&s!=='dead')to('blink',1,blink*(1-shut)*(1-P.shock));
    // Follow-through on the head, always behind the body.
    const free=s==='zip'||s==='fly'||s==='dead'||s==='hurt'?0:1;
    P.hx+=clampSym(-nod.x*.055,.3)*free;P.hz+=clampSym(nod.z*.05,.3)*free;
    P.hup+=clampSym(-(h.vy-sp.y)*.006,.05)*free;
  }

  // A chess piece going over: teeter, tip on the base ring, clack, then roll
  // to and fro on ring and skull until it lies still.
  function topple(t){
    const wob=beat(t,0,.1,.16,.34),u=clamp01((t-.2)/.42),fall=u*u*(.55+.45*u);
    const knock=t>.62?abs(sin((t-.62)*13))*exp(-(t-.62)*7)*.16:0;
    P.stick=1;P.pivot=0;
    P.rz=-(PI/2-.02)*(fall-knock)+.2*wob*sin(t*30)*.6;
    // Roll so the face ends up towards the sky and the camera.
    const rest=-(1.57-.6*cos(yaw-look0))*ease((t-.5)/.5);
    P.ry=rest+(t>.62?.85*exp(-(t-.62)*2.1)*sin((t-.62)*6.2):0);
    P.sq=.1*beat(t,0,.07,.12,.25)-.09*beat(t,.6,.64,.67,.85);
    boot1(0,1,.15,-.03,.03,.4,.3);boot1(1,1,.15,-.03,.03,.4,.3);
    P.hz=-.1*beat(t,.6,.66,.7,.95);
    // The mittens let go of the idea of floating and drop a beat later.
    for(const i of [0,1]){
      const dt=t-.3-.09*i,g=clamp01(dt/.34),y=mix(1.15,.16,g*g)+(dt>.34?abs(sin((dt-.34)*15))*exp(-(dt-.34)*9)*.16:0);
      mitt1(i,1,i?.62:.95,mix(y,.9,1-ease(t/.14)),i?.5:.42,.1+.4*(1-g),-.3-.5*i,.05);fingers(i,1-.6*ease((t-.7)/.3),'flat');
    }
    mood('shock',1-ease((t-.6)/.05));to('dizzy',1,ease((t-.62)/.07)*(1-ease((t-1.75)/.15)));to('blink',1,ease((t-1.75)/.15));
  }

  // Promotion. He sees it, he reaches, it lands, and he is somebody else.
  function promote(t,reduce){
    const see=ease(t/.25)*(1-ease((t-CROWN_AT)/.06)),u=t-CROWN_AT;
    const shuffle=sin(t*17)*beat(t,.25,.4,CROWN_AT-.35,CROWN_AT-.1);
    P.px+=.05*sin(t*5.6)*see;P.roll+=.06*sin(t*5.6)*see;P.hx-=.52*see;P.gy+=.024*see;P.pupil+=.35*see;P.lean-=.1*see;
    boot1(0,see,.16,max(0,shuffle)*.07,.03,0,.2);boot1(1,see,.16,max(0,-shuffle)*.07,.03,0,.2);
    // One hand shades his eyes. Two beside his head would be ears.
    mitt1(1,see,.24,1.5,.4,-.15,1.35,.3);fingers(1,see,'flat');mitt1(0,see,R-.02,.6,.1,1.2,.1,.22);
    if(u<0)return;
    // The weight of it.
    const thud=beat(u,-.01,.04,.09,.26),pop=beat(u,.2,.3,.32,.45);
    P.sq+=-.3*thud+.1*pop;P.hup-=.05*thud;to('strain',1,thud);
    both(mitt1,1-ease((u-.12)/.12),R+.1,.95,.12,-.5,-.2,.3);both(fingers,1-ease((u-.1)/.1),'flat');
    // Three hops with both hands in the air, then one thumb for you.
    const cheer=beat(u,.24,.34,1.55,1.8),k=(u-.34)/.42,air=cheer>0&&k>0&&k<3?abs(sin(PI*k)):0;
    P.py+=.42*air*(reduce?.3:1)*cheer;P.sq+=(.13*air-.16*(k>0&&k<3)*(1-air)**4)*cheer;
    for(const i of [0,1]){
      const flick=sin(u*15+i*2)*.05;
      mitt1(i,cheer,.88+flick,1.98+.16*air,.05,-1.35,-.15+flick,.3);fingers(i,cheer,air>.5?'flat':'fist');
      boot1(i,cheer*air,.24,.05,.06*(i?1:-1),.4,.4);
    }
    P.hx-=.16*cheer;P.roll+=.07*sin(PI*k)*cheer*(k<3);
    const thumb=ease((u-1.72)/.16),snap=beat(u,1.74,1.88,1.92,2.1);
    mitt1(1,thumb,.68,.98+.09*snap+.015*sin(clock*3),.5,-.05,.35,PI/2-.1);fingers(1,thumb,'up');P.ms1+=.16*snap+.1*thumb;
    mitt1(0,thumb,.5,.62,.1,.3,.6,.6);fingers(0,thumb,'fist');
    P.hz+=.13*thumb;P.roll-=.05*thumb;P.lean-=.07*thumb;P.sq+=.04*thumb+.05*snap;
    mood('happy',max(cheer,ease((u-1.8)/.07)*(1-ease((u-3.1)/.1)*(sin(u*1.3)>0))));
  }

  // ------------------------------------------------------- placing the parts

  function seat(){
    pose.position.set(P.px,P.pivot+P.py,P.pz);
    pose.rotation.set(P.rx,P.ry,P.rz);
    trunk.position.y=-P.pivot;
    for(const i of [0,1]){
      const d=sides[i],f=boots[i];
      f.position.set(d*P['fx'+i],P['fy'+i]-P.pivot,P['fz'+i]);f.rotation.set(P['fp'+i],d*P['fr'+i],0);
      // A tilting sole pivots on toe or heel instead of digging in.
      f.position.y+=abs(sin(P['fp'+i]))*.1;
    }
    // Boots do not ride along with a bob, they reach for the floor.
    if(P.py&&!P.rx&&!P.rz)for(const f of boots)f.position.y-=P.py*.55;
    const s=1+max(-.42,min(.24,P.sq)),w=1/sqrt(max(.4,s));
    trunk.scale.set(w,s,w);
    trunk.rotation.set(P.lean,P.twist,P.roll);
    // The head keeps its own roundness: it takes under half of the squash.
    const hs=1+.34*P.sq,hw=1/sqrt(hs);
    skull.position.set(0,L.headY+P.hup-(L.head*.28)*max(0,-P.sq),0);
    skull.scale.set(hw/w,hs/s,hw/w);
    skull.rotation.set(P.hx,P.hy,P.hz);
    if(P.stick>0){
      // Lying down, ring and skull carry him. Drop him onto whichever is lower.
      const z=abs(P.rz),low=min(cos(z)*L.headY-L.head,cos(z)*.17-sin(z)*L.base*1.01,cos(z)*0-sin(z)*.2);
      pose.position.y+=(-low-pose.position.y)*P.stick;
    }
  }

  function placeMitt(i,h,m,dt,jump){
    const d=sides[i],o=hold[i],me=mitts[i],phase=m.phase||'dock';
    let sx=1,sy=1,sz=1;
    const w=o.swell;
    if(phase==='dock'){
      a.set(d*P['mx'+i],P['my'+i],P['mz'+i]);
      e.set(P['ma'+i],-d*P['mb'+i],-d*P['mc'+i],'YXZ');q.setFromEuler(e);
      if(P.mp>0){
        // In flight the hands belong to the tipped body, not to the floor.
        b.copy(a);b.y-=P.pivot;b.applyQuaternion(pose.quaternion).add(pose.position);
        a.lerp(b,P.mp);
        tilt.identity().slerp(pose.quaternion,P.mp);q.premultiply(tilt);
      }
      a.applyAxisAngle(up,yaw);q.premultiply(turn);
      a.x+=h.x;a.y+=h.y;a.z+=h.z;
      // Nothing holds them on, so they arrive late and overshoot.
      if(h.state!=='dead'){a.x-=clampSym((h.vx-sp.x)*.032,.24);a.y-=clampSym((h.vy-sp.y)*.02,.2);a.z-=clampSym((h.vz-sp.z)*.032,.24);}
      if(h.state==='dead'||h.state==='ground')a.y=max(a.y,h.groundY+.14);
    }else{
      a.set(m.x,m.y,m.z);
      const y=m.yaw??h.yaw,pt=m.pitch||0;
      // From his chest to the hand: the yarn tugs the cuff along this line.
      const ax=m.x-h.x,ay=m.y-h.y-.7,az=m.z-h.z,flat=hypot(ax,az),ay0=flat>.05?atan2(ax,az):y,ap=atan2(ay,max(flat,.001));
      if(phase==='out'){e.set(-pt,y,-d*.25,'YXZ');sz=1.16;sx=sy=.95;}
      else if(phase==='back'){e.set(.35+.25*sin(m.age*22),ay0+.3*sin(m.age*17+i),-d*.2+.3*sin(m.age*15),'YXZ');}
      else if(phase==='latch'){e.set(-ap,ay0,-d*.15,'YXZ');}
      else if(phase==='ledge'){e.set(-.85,y,-d*.06,'YXZ');}
      else if(phase==='under'){e.set(-.05,y+d*.55,PI,'YXZ');sz=1.05;}
      else if(phase==='hold'){e.set(-.25,y-d*.3,d*(PI-.4)*-1,'YXZ');}
      else{e.set(-.55,y,-d*PI/2,'YXZ');}
      if(phase==='clap'){
        // Palms may meet but never pass through each other.
        const cx=(seenMitts[0].x+seenMitts[1].x)/2,cz=(seenMitts[0].z+seenMitts[1].z)/2,rx=cos(y),rz=-sin(y);
        const g=((a.x-cx)*rx+(a.z-cz)*rz)*d,need=.095*(1+.5*w)-g;
        if(need>0){a.x+=rx*d*need;a.z+=rz*d*need;}
      }
      q.setFromEuler(e);
    }
    if(o.phase!==phase||jump){
      if(jump||first||o.p.distanceToSquared(a)>9){o.op.set(0,0,0);o.oq.identity();}
      else{o.op.subVectors(o.p,a);o.oq.copy(q).invert().premultiply(o.q);}
      o.since=0;o.span=phase==='clap'||phase==='out'?.045:phase==='dock'?.11:.065;o.phase=phase;
    }else o.since+=dt;
    const k=1-ease(o.since/o.span);
    if(k>0){a.addScaledVector(o.op,k);tilt.identity().slerp(o.oq,k);q.premultiply(tilt);}
    o.p.copy(a);o.q.copy(q);
    me.position.copy(a);me.quaternion.copy(q);
    const size=L.mitt*(phase==='dock'?P['ms'+i]:1)*(1+.5*w);
    me.scale.set(size*sx,size*sy,size*sz);
    const inf=me.morphTargetInfluences,want=phase==='dock'?-1:phase==='out'?0:phase==='latch'||phase==='ledge'?1:phase==='back'?-2:2;
    const blend=1-exp(-dt/.022);
    for(let n=0;n<4;n++){
      const x=want===-1?P[SHAPES[n]+i]:n===want?1:0;
      inf[n]=first?x:inf[n]+(x-inf[n])*blend;
    }
  }
  const turn=new T.Quaternion(),tilt=new T.Quaternion(),SHAPES=['fist','grip','flat','up'];
  let seenMitts=null;

  function flutter(h,dt,jump,dx,dy,dz){
    const sub=max(1,min(8,Math.ceil(dt*120))),dts=dt/sub;
    for(let t=0;t<2;t++){
      const {x,o}=chain[t],seg=SEG[t],d=sides[t];
      a.set(d*.05,L.neckY+.0,-.345).applyMatrix4(trunk.matrixWorld);
      // The second node keeps the cloth leaving the knot backwards.
      b.set(d*.12,L.neckY-.05,-.345-seg*.8).applyMatrix4(trunk.matrixWorld);
      if(first)for(let i=0;i<NODES;i++){x[i*3]=o[i*3]=a.x+(b.x-a.x)*i;x[i*3+1]=o[i*3+1]=max(a.y-seg*i*.6,h.groundY+.04);x[i*3+2]=o[i*3+2]=a.z+(b.z-a.z)*i;}
      const pa=chain[t].a,pb=chain[t].b;
      if(first){pa.copy(a);pb.copy(b);}
      if(jump){
        for(let i=0;i<NODES*3;i+=3){x[i]+=dx;o[i]+=dx;x[i+1]+=dy;o[i+1]+=dy;x[i+2]+=dz;o[i+2]+=dz;}
        c.set(dx,dy,dz);pa.add(c);pb.add(c);
      }
      if(dt<=0)continue;
      for(let n=0;n<sub;n++){
        // A light breeze keeps the tails alive when he is not.
        const gust=sin(clock*1.7+t)+.6*sin(clock*2.9+t*2),keep_=exp(-8.5*dts),f1=(n+1)/sub;
        for(let i=1;i<NODES;i++){
          const k=i*3,vx=(x[k]-o[k])*keep_,vy=(x[k+1]-o[k+1])*keep_,vz=(x[k+2]-o[k+2])*keep_;
          o[k]=x[k];o[k+1]=x[k+1];o[k+2]=x[k+2];
          const rip=sin(clock*12-i*.8+t*1.9)*min(4.2,.9+hypot(h.vx,h.vz)*.42);
          x[k]+=vx+(1.5+.9*gust+rip*cos(yaw))*dts*dts*1.4;
          x[k+1]+=vy-(15-1.2*abs(rip))*dts*dts;
          x[k+2]+=vz+(.5*gust-rip*sin(yaw))*dts*dts*1.4;
        }
        for(let it=0;it<5;it++){
          x[0]=mix(pa.x,a.x,f1);x[1]=mix(pa.y,a.y,f1);x[2]=mix(pa.z,a.z,f1);
          x[3]+=(mix(pb.x,b.x,f1)-x[3])*.35;x[4]+=(mix(pb.y,b.y,f1)-x[4])*.35;x[5]+=(mix(pb.z,b.z,f1)-x[5])*.35;
          for(let i=1;i<NODES;i++){
            const k=i*3,j=k-3,ex=x[k]-x[j],ey=x[k+1]-x[j+1],ez=x[k+2]-x[j+2],l=hypot(ex,ey,ez)||1e-5,f=(l-seg)/l*(i===1?1:.5);
            x[k]-=ex*f;x[k+1]-=ey*f;x[k+2]-=ez*f;
            if(i>1){x[j]+=ex*f;x[j+1]+=ey*f;x[j+2]+=ez*f;}
          }
          // Wool is thick. It curves, it does not crumple.
          for(let i=2;i<NODES;i++){
            const k=i*3,j=k-6,ex=x[k]-x[j],ey=x[k+1]-x[j+1],ez=x[k+2]-x[j+2],l=hypot(ex,ey,ez)||1e-5,f=(l-seg*1.72)/l*.35;
            if(f<0){x[k]-=ex*f;x[k+1]-=ey*f;x[k+2]-=ez*f;}
          }
          // Drape over the bell instead of falling through it.
          for(let i=1;i<NODES;i++){
            const k=i*3;
            c.set(x[k],x[k+1],x[k+2]);trunk.worldToLocal(c);
            const r=hypot(c.x,c.z),ring=c.y<.12||c.y>L.headY+L.head?0:c.y>L.neckY+.1?sqrt(max(0,L.head**2-(c.y-L.headY)**2)):mix(L.base,L.waist+.12,ease((c.y-.26)/.42));
            if(ring&&r<ring+.055){const f=(ring+.055)/max(r,.01);c.x*=f;c.z*=f;trunk.localToWorld(c);x[k]=c.x;x[k+1]=c.y;x[k+2]=c.z;}
            x[k+1]=max(x[k+1],h.groundY+.045);
          }
        }
      }
      pa.copy(a);pb.copy(b);
    }
  }

  function skin(h){
    const right=n1.set(cos(yaw),0,-sin(yaw));
    for(let t=0;t<2;t++){
      const {x}=chain[t];
      for(let i=0;i<ROWS_T;i++){
        const u=rowAt[i]*(NODES-1),s=min(NODES-2,floor(u)),f=u-s;
        const i0=max(0,s-1)*3,i1=s*3,i2=i1+3,i3=min(NODES-1,s+2)*3;
        for(let k=0;k<3;k++){
          const p0=x[i0+k],p1=x[i1+k],p2=x[i2+k],p3=x[i3+k];
          const v0=(p2-p0)*.5,v1=(p3-p1)*.5;
          a.setComponent(k,p1+v0*f+(3*(p2-p1)-2*v0-v1)*f*f+(2*(p1-p2)+v0+v1)*f*f*f);
          b.setComponent(k,(p2-p1)*.7+(v0*(1-f)+v1*f)*.3);
        }
        b.normalize();
        // Carry the frame along the cloth, so a sharp bend never twists it.
        if(!i)c.copy(right);
        c.addScaledVector(b,-c.dot(b));
        if(c.lengthSq()<.02)c.set(0,1,0).addScaledVector(b,-b.y);
        c.normalize();d3.crossVectors(b,c);
        const wide=mix(.07,.115,ease(rowAt[i]*2.2)),thick=.024;
        for(let j=0;j<HEX;j++){
          const g=j/HEX*2*PI,cg=cos(g),sg=sin(g),k=(t*ROWS_T*HEX+i*HEX+j)*3;
          const nx=c.x*cg*.35+d3.x*sg,ny=c.y*cg*.35+d3.y*sg,nz=c.z*cg*.35+d3.z*sg,l=hypot(nx,ny,nz);
          tailPos[k]=a.x+c.x*cg*wide+d3.x*sg*thick;
          tailPos[k+1]=max(a.y+c.y*cg*wide+d3.y*sg*thick,h.groundY+.012);
          tailPos[k+2]=a.z+c.z*cg*wide+d3.z*sg*thick;
          tailNor[k]=nx/l;tailNor[k+1]=ny/l;tailNor[k+2]=nz/l;
        }
      }
    }
    tails.geometry.attributes.position.needsUpdate=tails.geometry.attributes.normal.needsUpdate=true;
  }

  function spin(h,hs){
    let any=false;
    for(let t=0;t<2;t++){
      const d=sides[t],o=hold[t],phase=hs[t].phase||'dock';
      a.set(d*.24,L.neckY+.02,.04).applyMatrix4(trunk.matrixWorld);
      b.set(0,0,-.25*mitts[t].scale.z).applyQuaternion(o.q).add(o.p);
      const span=a.distanceTo(b),taut=phase==='latch'?(h.state==='sling'||h.state==='tug'?.55+.45*clamp01(h.stretch):.9):phase==='out'?.72:phase==='ledge'||phase==='hold'?1:0;
      const thick=(span<.5||(phase==='hold'&&span<1.4)?0:.033)*max(.5,ease((span-.5)/.2))*mix(1,.68,taut*clamp01(span/4))*(phase==='dock'&&h.state!=='dead'?1-ease(o.since/.14):1);
      if(thick>0)any=true;
      n1.subVectors(b,a).normalize();
      n2.set(-n1.z,0,n1.x);if(n2.lengthSq()<.01)n2.set(1,0,0);n2.normalize();d3.crossVectors(n2,n1).normalize();
      // Close overhead, the strand goes round his head and not through it.
      const bow=.2*d*clamp01((b.y-a.y)/.5)*clamp01((1.9-span)/.5);
      const slack=(1-taut)*min(.4,.1+.09*span,max(.1,(a.y+b.y)/2-h.groundY)*.6),buzz=taut*clamp01(h.stretch||0)*.022;
      for(let i=0;i<=YARN;i++){
        const u=i/YARN,arch=sin(PI*u);
        // Loose yarn sags and wiggles. Under load only a hum is left.
        const wav=slack*.55*sin(u*9.5-hs[t].age*17+t)*arch+buzz*sin(u*3*PI)*sin(clock*90);
        c.lerpVectors(a,b,u).addScaledVector(n2,wav).addScaledVector(d3,.45*slack*sin(u*12-clock*13)*arch);
        c.x+=bow*arch*cos(yaw);c.z-=bow*arch*sin(yaw);c.y-=slack*1.25*arch;
        const floorY=h.y>=h.groundY-.05?h.groundY+.03:-1e9;if(c.y<floorY)c.y=floorY;
        for(let j=0;j<YS;j++){
          const g=j/YS*2*PI,k=((t*(YARN+1)+i)*YS+j)*3,cg=cos(g),sg=sin(g);
          const nx=n2.x*cg+d3.x*sg,ny=n2.y*cg+d3.y*sg,nz=n2.z*cg+d3.z*sg;
          yarnPos[k]=c.x+nx*thick;yarnPos[k+1]=c.y+ny*thick;yarnPos[k+2]=c.z+nz*thick;
          yarnNor[k]=nx;yarnNor[k+1]=ny;yarnNor[k+2]=nz;
        }
      }
    }
    yarn.visible=any;
    if(any)yarn.geometry.attributes.position.needsUpdate=yarn.geometry.attributes.normal.needsUpdate=true;
  }

  function update(h,hs,dt,{reduce=false}={}){
    dt=min(max(dt||0,0),.1);clock+=dt;since+=dt;seenMitts=hs;
    const dx=h.x-lx,dy=h.y-ly,dz=h.z-lz,jump=!first&&hypot(dx,dy,dz)>3;
    if(first||jump){sp.x=h.vx;sp.y=h.vy;sp.z=h.vz;sp.ax=sp.ay=sp.az=0;}
    lx=h.x;ly=h.y;lz=h.z;

    // A snap turn becomes a very quick one.
    const raw=first?0:wrapAngle(h.yaw-yaw+yawOff);
    if(abs(raw)>.45&&!jump)yawOff=clampSym(wrapAngle(yaw-h.yaw),PI);
    yawOff*=exp(-dt/.035);if(jump||first)yawOff=0;
    const face=h.yaw+yawOff;
    if(dt>0){const r=wrapAngle(face-yaw)/dt;rate+=(clampSym(first?0:r,14)-rate)*(1-exp(-dt/.06));}
    yaw=face;turn.setFromAxisAngle(up,yaw);

    // Second-order springs in small steps: they lag, overshoot and settle.
    const n=max(1,Math.ceil(dt*120)),s=dt/n;
    for(let i=0;i<n&&dt>0;i++){
      for(const [k,av,want] of AXES){const g=h[want];sp[av]+=((g-sp[k])*230-sp[av]*15)*s;sp[k]+=sp[av]*s;}
      const lf=(h.vx-sp.x)*sin(yaw)+(h.vz-sp.z)*cos(yaw),ls=(h.vx-sp.x)*cos(yaw)-(h.vz-sp.z)*sin(yaw);
      nod.vx+=((lf-nod.x)*260-nod.vx*13)*s;nod.x+=nod.vx*s;nod.vz+=((ls-nod.z)*260-nod.vz*13)*s;nod.z+=nod.vz*s;
    }
    const speed=hypot(h.vx,h.vz);
    if(h.state==='ground')stride=(stride+min(speed*3.6,30)*dt)%(2*PI);
    if(h.state!=='ground')falling=max(0,-h.vy);
    if(h.land<lastLand)impact=clamp01(.25+falling/15);

    for(let i=0;i<2;i++){
      const g=hold[i],big=max(Number(hs[i].big)||0,h.charged>0?1:0),low=h.charged>0&&h.charged<1.4;
      const goal=big*(1+(reduce?.02:.07)*sin(clock*(low?26:9)+i*PI)*(low?1.8:1));
      if(first)g.swell=goal;
      for(let j=0;j<n&&dt>0;j++){g.sv+=((goal-g.swell)*420-g.sv*21)*s;g.swell+=g.sv*s;}
      g.swell=max(-.1,g.swell);
    }

    pace=first||jump?clamp01(h.run||0):pace+(clamp01(h.run||0)-pace)*(1-exp(-dt/.045));
    act(h,hs,reduce);
    // Inertial blending. Poses are exact functions of time, and only the seam
    // between two of them is bridged, so contact frames never arrive late.
    let seam=h.state!==state||held!==!!h.carry;held=!!h.carry;
    for(let i=0;i<7;i++){const x=i<5?h[EVENTS[i]]:h.punch[i-5];if(x<seenAge[i])seam=true;seenAge[i]=x;}
    lastLand=h.land;
    if(seam&&!first&&!jump){
      for(const k of KEYS){off[k]=was[k]-P[k];if(k==='ry'||k==='rx')off[k]=wrapAngle(off[k]);}
      since=0;
    }else if(first||jump)since=9;
    state=h.state;
    const w=1-ease(since/.09);
    for(const k of KEYS){if(w>0)P[k]+=off[k]*w;was[k]=P[k];}

    body.position.set(h.x,h.y,h.z);body.rotation.y=yaw;
    seat();
    root.updateMatrixWorld(true);
    placeMitt(0,h,hs[0],dt,jump);placeMitt(1,h,hs[1],dt,jump);
    drawEyes(P);
    flutter(h,dt,jump,dx,dy,dz);skin(h);spin(h,hs);
    // A soft flicker while he can not be hit again. Hurt itself stays solid.
    all.visible=!(h.inv>0&&h.state!=='hurt'&&h.state!=='dead'&&sin(clock*(reduce?16:44))>.45);
    first=false;
  }
  const AXES=[['x','ax','vx'],['y','ay','vy'],['z','az','vz']],EVENTS=['air','land','handup','clap','caught'],seenAge=new Float64Array(7).fill(Infinity);

  return {root,update,head,body,mitts,crownAt:CROWN_AT};
}
