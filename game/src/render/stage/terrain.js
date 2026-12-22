// Turns course solids into finished ground. The collision outline and top height
// are the authored prism, so everything decorative stays outside or below it:
// lips bulge outward by at most 12 cm and start level with the real edge.
import * as T from 'three';
import {valley,red,blue,gold,ink,mint} from '../../core/valley.js';
import {Bin,Batch,cells} from './finish.js';

const {PI,abs,max,min,hypot,round,ceil,sin,cos,tan,acos}=Math;
const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x);};
const mix=(a,b,p)=>a+(b-a)*p;
const stoneWall=0x9f8d76,stoneBorder=0xa3927a;
const paint={red,blue,gold,swapRed:red,swapBlue:blue};
// Studs catch the light. Blue lifts toward cyan, never toward violet.
const studPaint={[red]:0xff4b40,[blue]:0x1f66ff,[gold]:0xffea55};
const natural=new Set(['lawn','clay','stone']);
const isStatic=new Set(['lawn','clay','stone','plank','red','blue','gold']);

// Outline in stage coordinates, clockwise seen from above.
export function outline(s){
  const p=s.poly.map(([x,z])=>[s.x+x,s.z+z]);
  let area=0;
  p.forEach((a,i)=>{const b=p[(i+1)%p.length];area+=a[0]*b[1]-b[0]*a[1];});
  return area<0?p.reverse():p;
}
export const topAt=(s,x,z)=>s.top+(s.gx||0)*(x-s.x)+(s.gz||0)*(z-s.z);
const upOf=s=>{const l=hypot(s.gx||0,1,s.gz||0);return [-(s.gx||0)/l,1/l,-(s.gz||0)/l];};
export function inside(p,x,z,pad=0){
  return p.every((a,i)=>{
    const b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1];
    return ((x-a[0])*dz-(z-a[1])*dx)/(hypot(dx,dz)||1)<=pad;
  });
}

// Round the corners as far as fairness allows (13 cm off the true corner), then
// split long runs. Every point knows its outward normal and its run length.
function soften(p,limit=.13,step=1.7){
  const n=p.length,out=[];
  const len=p.map((a,i)=>{const b=p[(i+1)%n];return hypot(b[0]-a[0],b[1]-a[1]);});
  const dir=p.map((a,i)=>{const b=p[(i+1)%n];return [(b[0]-a[0])/len[i],(b[1]-a[1])/len[i]];});
  const put=(x,z,nx,nz)=>{
    const q=out[out.length-1];
    if(q&&hypot(q.x-x,q.z-z)<.015)return;
    out.push({x,z,nx,nz});
  };
  p.forEach((c,i)=>{
    const a=dir[(i+n-1)%n],b=dir[i],turn=acos(max(-1,min(1,a[0]*b[0]+a[1]*b[1])));
    if(turn<.03)return put(c[0],c[1],b[1],-b[0]);
    const half=tan(turn/2),t=min(.48*min(len[(i+n-1)%n],len[i]),limit/(1/cos(turn/2)-1)*half),r=t/half;
    const cx=c[0]-a[0]*t-a[1]*r,cz=c[1]-a[1]*t+a[0]*r,k=max(1,ceil(turn/.42));
    for(let j=0;j<=k;j++){
      const w=turn*j/k,nx=a[1]*cos(w)+a[0]*sin(w),nz=-a[0]*cos(w)+a[1]*sin(w);
      put(cx+nx*r,cz+nz*r,nx,nz);
    }
  });
  if(hypot(out[0].x-out[out.length-1].x,out[0].z-out[out.length-1].z)<.015)out.pop();
  const full=[];
  let run=0;
  out.forEach((a,i)=>{
    const b=out[(i+1)%out.length],l=hypot(b.x-a.x,b.z-a.z),k=max(1,round(l/step));
    for(let j=0;j<k;j++){
      const t=j/k,nx=mix(a.nx,b.nx,t),nz=mix(a.nz,b.nz,t),m=hypot(nx,nz)||1;
      full.push({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),nx:nx/m,nz:nz/m,u:run+l*t});
    }
    run+=l;
  });
  return Object.assign(full,{run});
}

function centre(p){
  let x=0,z=0;for(const a of p){x+=a[0];z+=a[1];}
  return [x/p.length,z/p.length];
}
// Slow bumps in the hand-moulded wall, steady across every ring.
const lump=(x,z)=>.6*sin(x*.9+z*.37)+.4*sin(z*1.3-x*.5+2);

// Rows of rings: each [depth, outward offset, shrink toward the centre].
function rings(s,loop,mid,profile,moulded){
  return profile.map(([d,out,scale=1,sag=1])=>{
    const row=loop.map(q=>{
      const o=out+(moulded&&d>.5?.05*lump(q.x,q.z)*min(1,d-.5):0);
      const x=mid[0]+(q.x-mid[0])*scale+q.nx*o,z=mid[1]+(q.z-mid[1])*scale+q.nz*o;
      return [x,mix(s.top,topAt(s,x,z),sag)-d,z];
    });
    row.push(row[0]);
    return row;
  });
}
// Convex fans make slivers on big discs. A hub vertex keeps them even.
function hub(bin,s,loop,mid,color,aux,y=0){
  const up=upOf(s),c=bin.v(mid[0],topAt(s,...mid)+y,mid[1],...up,color,aux);
  const first=bin.n,n=loop.length;
  for(const q of loop)bin.v(q.x,topAt(s,q.x,q.z)+y,q.z,...up,color,aux);
  for(let i=0;i<n;i++)bin.tri(c,first+(i+1)%n,first+i);
}

// Wall down to `foot`, or a taper to a rounded belly when nothing is below.
function under(profile,s,start,foot,size,pitch){
  const D=max(s.depth||1,.3),grounded=foot!=null&&foot>=D-.5,layers=[];
  const wall=grounded?foot+.25:max(foot!=null?foot+.4:0,start+.1,min(D*.62,D*(.16+.05*size)));
  const n=max(1,round((wall-start)/pitch));
  for(let i=0;i<n;i++){
    const a=mix(start,wall,i/n),b=mix(start,wall,(i+1)/n),h=b-a;
    layers.push([a+h*.06,0,i],[a+h*.3,.07,i+.3],[a+h*.72,.06,i+.72],[a+h*.95,-.03,i+.95]);
  }
  for(const [d,o,l] of layers)profile.push([d,o,1,1,l+1]);
  if(!grounded&&D>wall+.15){
    const m=D-wall>2.2?6:4;
    for(let i=1;i<=m;i++){
      const t=i/m;
      profile.push([mix(wall,D,t),0,i===m?.02:(1-t**1.7)**.72,1-t,n+1+t*max(1,round((D-wall)/(pitch*1.5)))]);
    }
  }else if(!grounded)profile.push([D,-.12,1,1,n+1.2],[D+.02,0,.02,1,n+1.2]);
  return profile;
}

function earth(bin,s,p,foot){
  const mid=centre(p),loop=soften(p),lawn=s.skin==='lawn',[a]=lawn?valley.lawn:valley.path;
  const size=min(...p.map(([x,z])=>hypot(x-mid[0],z-mid[1])));
  hub(bin,s,loop,mid,a,[0,0,lawn?9:8,0]);
  // The felt rolls over the edge and hangs. Bare clay only gets a thin skin.
  const roll=lawn
    ?[[0,0],[.022,.05],[.07,.095],[.16,.115],[.33,.112],[.42,.07],[.47,.02]]
    :[[0,0],[.018,.035],[.06,.062],[.13,.066],[.2,.045]];
  const profile=under(roll.map(r=>[...r,1,1,0]),s,lawn?.5:.24,foot,size,lawn?1.15:.95);
  const rows=rings(s,loop,mid,profile,true),count=max(3,round(loop.run/.62)),hang=lawn?.29:.085;
  const lip=lawn?valley.lawnLip:valley.path[0];
  bin.sheet(rows,true,lip,
    (r,i)=>[(i===loop.length?count:loop[i].u/loop.run*count),profile[r][0],hang,profile[r][4]],
    foot==null?null:r=>mix(.66,1,ease((foot-profile[r][0])/1.1+.05)),upOf(s));
}

function stone(bin,s,p,foot){
  const mid=centre(p),loop=soften(p,.07,3),up=upOf(s);
  const size=min(...p.map(([x,z])=>hypot(x-mid[0],z-mid[1]))),D=max(s.depth||1,.3);
  // A plain border frames the checker, so the edge of a plaza is easy to see.
  const edge=min(.42,size*.22),inner=inset(p,edge);
  const border=inner.length>2;
  if(border){
    const il=inner.map(([x,z])=>({x,z}));
    hub(bin,s,il,centre(inner),valley.stone[0],[0,0,2,0]);
    // Border: stitch the rounded rim to the inset outline by nearest angle.
    const rim=loop.map(q=>[q.x,q.z]);
    stitch(bin,s,rim,inner,up);
  }else hub(bin,s,loop,mid,valley.stone[0],[0,0,2,0]);
  const profile=[[0,0,1,1,0],[.03,.045,1,1,0],[.08,.07,1,1,0],[.3,.07,1,1,0],[.34,.03,1,1,0],[.36,0,1,1,0]];
  const grounded=foot!=null&&foot>=D-.5,row=.56,wall=grounded?foot+.2:max(foot!=null?foot+.3:0,min(D,D*.45+.3));
  profile.push([wall,0,1,1,(wall-.36)/row]);
  if(!grounded&&D>wall+.2){
    // Corbelled underside, one step per few courses.
    const m=min(4,max(1,round((D-wall)/.9)));
    for(let i=0;i<m;i++){
      const k=mix(.86,.2,m===1?0:i/(m-1)),d0=mix(wall,D,i/m),d1=mix(wall,D,(i+1)/m);
      profile.push([d0+.01,0,k,1,(d0-.36)/row],[d1,0,k,1,(d1-.36)/row]);
    }
    profile.push([D+.01,0,.02,1,(D-.36)/row]);
  }
  const rows=rings(s,loop,mid,profile,false),count=max(3,round(loop.run/1.05));
  const u=i=>(i===loop.length?count:loop[i].u/loop.run*count);
  const zone=(from,to,color,cap,lock)=>bin.sheet(rows.slice(from,to),true,color,
    (r,i)=>[u(i),profile[from+r][4]+(cap?.5:0),cap,0],
    r=>(cap?1:mix(.7,1,ease(profile[from+r][0]-.36+.1)))*(foot==null||cap?1:mix(.68,1,ease((foot-profile[from+r][0])/1.1))),lock);
  zone(0,6,valley.stoneLip,1,up);
  // Rows that step need their own sharp normals, so bake each band alone.
  for(let r=5;r<rows.length-1;r++)zone(r,r+2,stoneWall,0);
}

// Clip a convex polygon by a half plane: keep nx*x+nz*z<=d.
function clip(p,nx,nz,d){
  const out=[];
  p.forEach((a,i)=>{
    const b=p[(i+1)%p.length],da=nx*a[0]+nz*a[1]-d,db=nx*b[0]+nz*b[1]-d;
    if(da<=0)out.push(a);
    if(da*db<0){const t=da/(da-db);out.push(a.map((v,k)=>v+(b[k]-v)*t));}
  });
  return out;
}
function inset(p,e){
  let q=p;
  p.forEach((a,i)=>{
    const b=p[(i+1)%p.length],l=hypot(b[0]-a[0],b[1]-a[1]);
    if(l<.02)return;
    const nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l;
    q=clip(q,nx,nz,nx*a[0]+nz*a[1]-e);
  });
  return q.filter((a,i)=>{const b=q[(i+1)%q.length];return hypot(a[0]-b[0],a[1]-b[1])>.01;});
}
function stitch(bin,s,rim,inner,up){
  const near=q=>{
    let k=0,d=1e9;
    inner.forEach((a,i)=>{const e=hypot(a[0]-q[0],a[1]-q[1]);if(e<d){d=e;k=i;}});
    return k;
  };
  const put=q=>bin.v(q[0],topAt(s,q[0],q[1]),q[1],...up,stoneBorder,[0,.5,1,0]);
  const o=rim.map(put),n=inner.map(put),k=rim.map(near),m=inner.length;
  rim.forEach((_,i)=>{
    const j=(i+1)%rim.length;
    bin.tri(o[i],n[k[i]],o[j]);
    for(let a=k[i];a!==k[j];a=(a+1)%m)bin.tri(o[j],n[a],n[(a+1)%m]);
  });
}

// Longest side sets the local frame that boards and cells line up with.
function frame(p){
  let best=0,ux=1,uz=0;
  p.forEach((a,i)=>{
    const b=p[(i+1)%p.length],l=hypot(b[0]-a[0],b[1]-a[1]);
    if(l>best+.01){best=l;ux=(b[0]-a[0])/l;uz=(b[1]-a[1])/l;}
  });
  if(abs(ux)>=abs(uz)?ux<0:uz<0){ux=-ux;uz=-uz;}
  const q=p.map(([x,z])=>[x*ux+z*uz,-x*uz+z*ux]);
  const u=q.map(a=>a[0]),v=q.map(a=>a[1]);
  return {ux,uz,q,u0:min(...u),u1:max(...u),v0:min(...v),v1:max(...v),at:(a,b)=>[a*ux-b*uz,a*uz+b*ux]};
}

function slab(bin,s,p,thick,bevel,color,aux){
  const up=upOf(s),t=inset(p,bevel),y=(q,d)=>topAt(s,q[0],q[1])-d;
  if(t.length<3)return;
  const first=bin.n;
  for(const q of t)bin.v(q[0],y(q,0),q[1],...up,color,aux(q,0));
  for(let i=2;i<t.length;i++)bin.tri(first,first+i,first+i-1);
  p.forEach((a,i)=>{
    const b=p[(i+1)%p.length];
    const near=q=>t.reduce((k,c)=>(hypot(c[0]-q[0],c[1]-q[1])<hypot(k[0]-q[0],k[1]-q[1])?c:k));
    const A=near(a),B=near(b),P=(q,d)=>[q[0],y(q,d),q[1]];
    const rim=[P(A,0),P(B,0),P(b,bevel),P(a,bevel)];
    if(A!==B)bin.face(rim,color,[aux(A,0),aux(B,0),aux(b,bevel),aux(a,bevel)]);
    bin.face([P(a,bevel),P(b,bevel),P(b,thick),P(a,thick)],color,[aux(a,bevel),aux(b,bevel),aux(b,thick),aux(a,thick)],[1,1,.7,.7]);
  });
}

function beam(bin,a,b,w,h,color){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=hypot(dx,dz)||1,sx=-dz/l*w/2,sz=dx/l*w/2,L=hypot(l,dy);
  const c=(p,i,j)=>[p[0]+sx*i,p[1]+h*j,p[2]+sz*i];
  const side=(p,q,r,t,v)=>bin.face([p,q,r,t],color,[[0,v,.3,0],[L,v,.3,0],[L,v+.2,.3,0],[0,v+.2,.3,0]]);
  side(c(a,1,-1),c(b,1,-1),c(b,1,0),c(a,1,0),0);
  side(c(b,-1,-1),c(a,-1,-1),c(a,-1,0),c(b,-1,0),.4);
  side(c(b,1,-1),c(a,1,-1),c(a,-1,-1),c(b,-1,-1),.8);
  bin.face([c(a,-1,-1),c(a,1,-1),c(a,1,0),c(a,-1,0)],color,[0,.1,.6,0]);
  bin.face([c(b,1,-1),c(b,-1,-1),c(b,-1,0),c(b,1,0)],color,[0,.1,.6,0]);
}
function tube(bin,pts,r,color){
  const rows=pts.map((p,i)=>{
    const a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=hypot(dx,dz)||1;
    return Array.from({length:6},(_,k)=>{
      const w=k%5*2*PI/5;
      return [p[0]-dz/l*r*cos(w),p[1]+r*sin(w),p[2]+dx/l*r*cos(w)];
    });
  });
  bin.sheet(rows,true,color,(i,k)=>[i*.3,k*.08,.5,0]);
}

function plank(bin,s,p){
  const f=frame(p),L=f.u1-f.u0,W=f.v1-f.v0,n=max(1,round(L/.52)),thick=min(.16,s.depth||.16);
  for(let i=0;i<n;i++){
    const a=mix(f.u0,f.u1,i/n)+(i?.012:0),b=mix(f.u0,f.u1,(i+1)/n)-(i<n-1?.012:0);
    const q=clip(clip(f.q,1,0,b),-1,0,-a);
    if(q.length<3)continue;
    const world=q.map(([u,v])=>f.at(u,v)),id=(i*.37+(s.seed||0)*.13)%1;
    const c=new T.Color(valley.plank[i&1]).multiplyScalar(.96+.08*((i*7)%5)/4);
    slab(bin,s,world,thick,.03,c,(w,d)=>[-w[0]*f.uz+w[1]*f.ux,w[0]*f.ux+w[1]*f.uz+d,id,0]);
  }
  const span=(u,v,d)=>{const w=f.at(u,v);return [w[0],topAt(s,...w)-d,w[1]];};
  const mv=(f.v0+f.v1)/2,h=min(.22,max(.1,(s.depth||.4)-thick));
  for(const k of [-1,1])beam(bin,span(f.u0+.06,mv+k*W*.32,thick),span(f.u1-.06,mv+k*W*.32,thick),.2,h,valley.trunk);
  // Pegs and a low rope mark the edge. They stand outside the walkway.
  if(L<2.4||L<W*1.15||p.length!==4)return;
  const posts=max(1,round(L/2.6));
  for(const k of [-1,1]){
    const v=k<0?f.v0-.07:f.v1+.07;
    let last=null;
    for(let i=0;i<=posts;i++){
      const [x,y,z]=span(mix(f.u0+.12,f.u1-.12,i/posts),v,0);
      bin.lathe(x,y-.3,z,[[0,.86],[.07,.84],[.1,.77],[.08,.7],[.05,.67],[.066,.62],[.075,.3],[.07,0],[0,0]],8,valley.wood,h0=>[h0,0,.8,0]);
      const tie=[x,y+.3,z];
      if(last)tube(bin,Array.from({length:7},(_,j)=>{
        const t=j/6;return [mix(last[0],tie[0],t),mix(last[1],tie[1],t)-.62*t*(1-t),mix(last[2],tie[2],t)];
      }),.028,valley.rope);
      last=tie;
    }
  }
}

// Bully paint: chunky cubes with ink seams and one shallow square stud each.
function block(bin,s,p,{color=paint[s.skin],studs=true}={}){
  const f=frame(p),D=max(.2,s.depth||1),L=f.u1-f.u0,W=f.v1-f.v0;
  const nu=max(1,round(L/1.5)),nv=max(1,round(W/1.5)),cu=L/nu,cv=W/nv,m=min(cu,cv);
  const cell=(u,v)=>[(u-f.u0)/cu,(v-f.v0)/cv,cu/m,cv/m],drop=.018;
  const y=(q,d)=>topAt(s,q[0],q[1])-d,up=upOf(s),first=bin.n;
  p.forEach((q,i)=>bin.v(q[0],y(q,drop),q[1],...up,color,cell(...f.q[i])));
  for(let i=2;i<p.length;i++)bin.tri(first,first+i,first+i-1);
  p.forEach((a,i)=>{
    const b=p[(i+1)%p.length],l=hypot(b[0]-a[0],b[1]-a[1]);
    if(l<.05)return;
    const P=(q,d)=>[q[0],d?s.top-D:y(q,drop),q[1]];
    bin.face([P(b,1),P(a,1),P(a,0),P(b,0)],color,cells(l,D,min(1.5,max(m,.75))));
  });
  bin.face(p.map(q=>[q[0],s.top-D,q[1]]),color);
  if(!studs)return;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
    const u=f.u0+(i+.5)*cu,v=f.v0+(j+.5)*cv,r=m*.29;
    const c=[[-r,-r],[r,-r],[r,r],[-r,r]].map(([a,b])=>f.at(u+a,v+b)),big=[[-r,-r],[r,-r],[r,r],[-r,r]].map(([a,b])=>f.at(u+a*1.14,v+b*1.14));
    if(!big.every(q=>inside(p,q[0],q[1],-.04)))continue;
    const at=(q,h)=>[q[0],y(q,-h),q[1]];
    bin.face([3,2,1,0].map(k=>at(c[k],.018)),studPaint[color]);
    for(let k=0;k<4;k++){
      const n=(k+1)%4;
      bin.face([at(c[k],.018),at(c[n],.018),at(big[n],-drop),at(big[k],-drop)],new T.Color(color).multiplyScalar(k===0||k===3?1.06:.62));
    }
  }
}

function band(bin,s,p,a,b,h,color){
  const o=inset(p,a),i=inset(p,b);
  if(o.length!==i.length)return;
  o.forEach((q,k)=>{
    const n=(k+1)%o.length,P=w=>[w[0],topAt(s,w[0],w[1])+h,w[1]];
    bin.face([P(o[n]),P(q),P(i[k]),P(i[n])],color);
  });
}

function lift(bin,s,p){
  const D=max(.35,s.depth||.6),th=min(.42,D),up=upOf(s),w=.34,inn=inset(p,w);
  const f=frame(inn),m=1.5;
  const nu=max(1,round((f.u1-f.u0)/m)),nv=max(1,round((f.v1-f.v0)/m)),cu=(f.u1-f.u0)/nu,cv=(f.v1-f.v0)/nv,k0=min(cu,cv);
  const first=bin.n;
  inn.forEach((q,i)=>bin.v(q[0],topAt(s,...q),q[1],...up,valley.stone[0],[(f.q[i][0]-f.u0)/cu,(f.q[i][1]-f.v0)/cv,cu/k0,cv/k0]));
  for(let i=2;i<inn.length;i++)bin.tri(first,first+i,first+i-1);
  const P=(q,d)=>[q[0],topAt(s,q[0],q[1])-d,q[1]],at=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  p.forEach((a,i)=>{
    const b=p[(i+1)%p.length],l=hypot(b[0]-a[0],b[1]-a[1]);
    if(l<.05||inn.length!==p.length)return;
    // The inset keeps edge order, so corner i of one matches corner i of the other.
    const near=q=>inn.reduce((c,e)=>(hypot(e[0]-q[0],e[1]-q[1])<hypot(c[0]-q[0],c[1]-q[1])?e:c)),A=near(a),B=near(b);
    const n=2*max(1,round(l/.8)),skew=.5/n;
    for(let j=0;j<n;j++){
      const c=j&1?ink:gold,t0=j/n,t1=(j+1)/n,i0=min(1,t0+(j?skew*2:0)),i1=min(1,t1+skew*2);
      bin.face([P(at(a,b,t1),0),P(at(a,b,t0),0),P(at(A,B,i0),0),P(at(A,B,i1),0)],c);
      bin.face([P(at(a,b,t0),0),P(at(a,b,t1),0),P(at(a,b,max(0,t1-skew*2)),th),P(at(a,b,max(0,t0-skew*2)),th)],c);
    }
  });
  bin.face(p.map(q=>P(q,th)),ink);
  const c=centre(p),r=min(f.u1-f.u0,f.v1-f.v0)*.5,yaw=Math.atan2(-f.uz,f.ux),y=s.top-th-r*hypot(s.gx||0,s.gz||0);
  bin.box(c[0],y-.16,c[1],r*1.3,.34,r*1.3,red,{yaw,cell:.8});
  bin.box(c[0],y-.46,c[1],r*.8,.3,r*.8,blue,{yaw});
}

function build(bin,s,p,foot){
  if(s.skin==='lawn'||s.skin==='clay')earth(bin,s,p,foot);
  else if(s.skin==='stone')stone(bin,s,p,foot);
  else if(s.skin==='plank')plank(bin,s,p);
  else if(s.skin==='lift')lift(bin,s,p);
  else block(bin,s,p);
}
const family=skin=>(natural.has(skin)?(skin==='stone'?'stone':'earth'):skin==='plank'?'wood':'block');

// How far down solid b first meets ground that carries it, or null when it floats.
function footing(a,all){
  let foot=null;
  for(const b of all){
    if(b===a||b.s.skin==='plank'||hypot(a.c[0]-b.c[0],a.c[1]-b.c[1])>a.r+b.r+.5)continue;
    // Any contact along the rim counts.
    let hit=null;
    for(const q of a.rim)if(inside(b.p,q[0],q[1],.35)){
      const d=topAt(a.s,q[0],q[1])-topAt(b.s,q[0],q[1]);
      if(d>.1&&d<(a.s.depth||1)+.3)hit=max(hit??0,d);
    }
    if(hit!=null)foot=max(foot??0,hit);
  }
  return foot;
}

// Soft dark hem on the ground wherever a wall or block stands on it.
function contact(bin,lower,upper){
  const a=lower.s,loop=upper.rim,w=.95,area=lower.p;
  const n=loop.length;
  for(let i=0;i<n;i++){
    const p=loop[i],q=loop[(i+1)%n];
    const push=(e,o)=>{const l=hypot(e[2],e[3])||1;return [e[0]+e[2]/l*o,e[1]+e[3]/l*o];};
    let quad=[[...push(p,-.12),1],[...push(q,-.12),1],[...push(q,w*.3),.5],[...push(p,w*.3),.5]];
    let far=[[...push(p,w*.3),.5],[...push(q,w*.3),.5],[...push(q,w),0],[...push(p,w),0]];
    area.forEach((c,k)=>{
      const d=area[(k+1)%area.length],l=hypot(d[0]-c[0],d[1]-c[1])||1,nx=(d[1]-c[1])/l,nz=-(d[0]-c[0])/l,e=nx*c[0]+nz*c[1];
      quad=clip(quad,nx,nz,e);far=clip(far,nx,nz,e);
    });
    for(const poly of [quad,far]){
      if(poly.length<3)continue;
      const up=topAt(upper.s,poly[0][0],poly[0][1]),y=topAt(a,poly[0][0],poly[0][1]);
      if(up-y<.12||up-(upper.s.depth||1)>y+.35)continue;
      const first=bin.n;
      for(const v of poly)bin.v(v[0],topAt(a,v[0],v[1])+.012,v[1],0,1,0,0xffffff,undefined,v[2]*min(1,(up-y)/.8)*.42);
      const flip=(poly[1][0]-poly[0][0])*(poly[2][1]-poly[0][1])-(poly[2][0]-poly[0][0])*(poly[1][1]-poly[0][1])>0;
      for(let k=2;k<poly.length;k++)bin.tri(first,first+(flip?k:k-1),first+(flip?k-1:k));
    }
  }
}

function survey(s){
  const p=outline(s),c=centre(p),rim=[];
  p.forEach((a,i)=>{
    const z=p[(i+p.length-1)%p.length],b=p[(i+1)%p.length],l=hypot(b[0]-a[0],b[1]-a[1]),k=max(1,round(l/1.4));
    const n0=[(a[1]-z[1]),-(a[0]-z[0])],n1=[(b[1]-a[1]),-(b[0]-a[0])],l0=hypot(...n0)||1,l1=hypot(...n1)||1;
    for(let j=0;j<k;j++){
      const t=j/k,nx=n1[0]/l1+(j?0:n0[0]/l0),nz=n1[1]/l1+(j?0:n0[1]/l0);
      rim.push([mix(a[0],b[0],t),mix(a[1],b[1],t),nx,nz]);
    }
  });
  return {s,p,c,rim,r:max(...p.map(q=>hypot(q[0]-c[0],q[1]-c[1])))};
}

export function makeTerrain(solids,finish){
  const root=new T.Group(),batch=new Batch(),all=solids.filter(s=>isStatic.has(s.skin)).map(survey);
  root.name='terrain';
  for(const a of all){
    build(batch.bin(family(a.s.skin),...a.c),a.s,a.p,natural.has(a.s.skin)?footing(a,all):null);
    if(a.s.skin==='plank')continue;
    for(const b of all){
      if(b!==a&&b.s.skin!=='plank'&&hypot(a.c[0]-b.c[0],a.c[1]-b.c[1])<a.r+b.r+1)contact(batch.bin('contact',...a.c),a,b);
    }
  }
  batch.flush(root,finish);
  fadeContact(root);
  return {root,dispose(){root.traverse(o=>o.geometry?.dispose());root.removeFromParent();}};
}
// Basic materials read opacity from a fourth colour component.
function fadeContact(root){
  root.traverse(o=>{
    if(!o.name.startsWith('contact'))return;
    const g=o.geometry,ao=g.getAttribute('grain'),c=new Float32Array(ao.count*4);
    for(let i=0;i<ao.count;i++){c[i*4]=c[i*4+1]=c[i*4+2]=1;c[i*4+3]=ao.getW(i);}
    g.setAttribute('color',new T.BufferAttribute(c,4));
    for(const k of ['grain','aux','normal'])g.deleteAttribute(k);
  });
}

const solidMesh=(bin,material)=>{
  const m=new T.Mesh(bin.geometry(),material);
  m.castShadow=m.receiveShadow=true;
  return m;
};

// A solid that moves, with its origin at (x, top, z).
export function makeSolid(s,finish){
  const root=new T.Group(),p=outline(s),bin=new Bin(s.x,s.top,s.z);
  root.name='solid/'+(s.id??s.skin);
  root.position.set(s.x,s.top,s.z);
  if(s.skin!=='swapRed'&&s.skin!=='swapBlue'){
    build(bin,s,p,null);
    root.add(solidMesh(bin,finish[family(s.skin)]));
    return root;
  }
  const color=paint[s.skin],w=min(.16,.08*hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]));
  block(bin,s,p,{studs:false});
  // The mint inlay says Pip's hands are in charge of this one.
  band(bin,s,p,.2,.34,.006,mint);
  const paintJob=finish.block.clone();
  paintJob.onBeforeCompile=finish.block.onBeforeCompile;paintJob.customProgramCacheKey=finish.block.customProgramCacheKey;
  const solid=solidMesh(bin,paintJob),frame3=new Bin(s.x,s.top,s.z),pale=studPaint[color];
  band(frame3,s,p,0,w,0,pale);band(frame3,s,p,w,w*1.55,0,mint);
  const inner=inset(p,w*1.55),wall=(q,dir)=>q.forEach((a,i)=>{
    const b=q[(i+1)%q.length],P=(e,d)=>[e[0],topAt(s,e[0],e[1])-d,e[1]];
    frame3.face(dir>0?[P(b,.1),P(a,.1),P(a,0),P(b,0)]:[P(a,.1),P(b,.1),P(b,0),P(a,0)],color);
  });
  wall(p,1);wall(inner,-1);
  const ghost=solidMesh(frame3,paintJob);
  ghost.castShadow=false;
  root.add(solid,ghost);
  Object.assign(root.userData,{solid,ghost,paint:paintJob,depth:s.depth||1});
  setSwap(root,1,0);
  return root;
}

// amount 1 = solid block, 0 = only its outline. warn 0..1 = how lit the blink is.
export function setSwap(obj,amount,warn=0){
  const {solid,ghost,paint:m}=obj.userData,a=max(0,min(1,amount)),w=+warn||0;
  solid.visible=a>.02;
  // It grows down out of its own outline, so the top never lies about its height.
  const k=a>=1?1:max(.02,1-(1-a)**2*(1-1.4*a));
  solid.scale.set(mix(.86,1,min(1,k)),max(.02,min(1.06,k)),mix(.86,1,min(1,k)));
  ghost.visible=a<1;
  ghost.scale.setScalar(1+.05*w);
  m.emissive.setHex(mint);m.emissiveIntensity=.8*w;
}
