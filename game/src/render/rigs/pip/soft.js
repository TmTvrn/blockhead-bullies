// The soft parts of Pip in one mesh: eyes, grin, bandana, blade and the cord to
// his hands. Plain points moved on the CPU, a few hundred of them, no shader.
import * as T from 'three';
import {clamp01,ease,mix} from '../../../core/math.js';
import {tones} from './parts.js';

const {PI,sin,cos,abs,max,min,hypot,sqrt,exp,floor}=Math, sides=[-1,1];

// ------------------------------------------------------------------- eyes
// An eye is one brush stroke with a left and a right edge. Every mood is the
// same stroke in another shape, so any mood can flow into any other.
const STROKE=18, EYE={x:.172,y:.066,w:.142,h:.19};
export const moods=['blink','happy','strain','shock','dizzy'];
const make=fn=>Float32Array.from({length:(STROKE+1)*4},(_,i)=>fn(floor(i/4)/STROKE)[i%4]);
const oval=(a,b)=>s=>{const t=s*PI;const w=a*sin(t)**.62;return [-w,b*cos(t),w,b*cos(t)];};
const line=(path,thick)=>s=>{
  const e=1e-3,[x,y]=path(s),[x0,y0]=path(max(0,s-e)),[x1,y1]=path(min(1,s+e));
  const l=hypot(x1-x0,y1-y0)||1,cap=thick*sqrt(max(0,1-max(0,abs(2*s-1)-.82)**2/.0324));
  const nx=(y1-y0)/l*cap,ny=-(x1-x0)/l*cap;
  return [x+nx,y+ny,x-nx,y-ny];
};
const strokes={
  open:make(oval(EYE.w,EYE.h)),
  shock:make(oval(EYE.w*1.12,EYE.h*1.12)),
  blink:make(line(s=>[.095*(2*s-1),-.0-.022*(1-(2*s-1)**2)],.02)),
  happy:make(line(s=>[.1*(2*s-1),-.02+.1*(1-(2*s-1)**2)],.03)),
  strain:make(line(s=>[.085-.18*abs(2*s-1),.095*(1-2*s)+.02],.029)),
  dizzy:make(line(s=>{const r=.014+.1*s,t=s*4.1*PI;return [r*cos(t),r*1.1*sin(t)+.02];},.016))
};

const SMILE=12, AROUND=36, DROP=5, ROWS=14, YARN=18, YS=5;
export const NODES=7;
const SEG=.235;
const breeze=(t,i)=>sin(t*1.7-i*.7)+.6*sin(t*2.9-i*1.1);

export function makeSoft(L){
  const R=L.head,parts=[],idx=[];let count=0;
  const take=(n,tone)=>{const at=count;count+=n;parts.push([n,tone]);return at;};
  const quad=(a,b,c,d)=>idx.push(a,c,b,b,c,d);

  const eye=sides.map(()=>take((STROKE+1)*3,tones.glow));
  for(const o of eye)for(let i=0;i<STROKE;i++)for(let j=0;j<2;j++)quad(o+i*3+j,o+i*3+j+1,o+i*3+j+3,o+i*3+j+4);
  const mouth=take((SMILE+1)*2,tones.glow);
  for(let i=0;i<SMILE;i++)quad(mouth+i*2,mouth+i*2+1,mouth+i*2+2,mouth+i*2+3);
  const cloth=take((DROP+1)*AROUND,tones.pink);
  for(let i=0;i<DROP;i++)for(let j=0;j<AROUND;j++){const a=cloth+i*AROUND+j,b=cloth+i*AROUND+(j+1)%AROUND;quad(a,b,a+AROUND,b+AROUND);}
  // Four long facets that share no edges, so the ridge and the rims stay sharp.
  const blade=take((ROWS+1)*8,tones.pink);
  for(let i=0;i<ROWS;i++)for(let j=0;j<4;j++){const a=blade+i*8+j*2;quad(a,a+1,a+8,a+9);}
  const cord=take((YARN+1)*YS*2,tones.pink);
  for(let t=0;t<2;t++)for(let i=0;i<YARN;i++)for(let j=0;j<YS;j++){
    const o=cord+t*(YARN+1)*YS+i*YS,a=o+j,b=o+(j+1)%YS;quad(a,b,a+YS,b+YS);
  }

  const pos=new Float32Array(count*3),nor=new Float32Array(count*3),rgb=new Float32Array(count*3);
  {let k=0;for(const [n,tone] of parts)for(let i=0;i<n;i++){rgb.set(tone,k);k+=3;}}
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('normal',new T.BufferAttribute(nor,3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setIndex(idx);
  const tri=Uint16Array.from(idx);

  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),n1=new T.Vector3(),n2=new T.Vector3(),ref=new T.Vector3();
  const store=(k,p)=>{pos[k*3]=p.x;pos[k*3+1]=p.y;pos[k*3+2]=p.z;};
  // A point on his face, in metres across and up from dead ahead.
  const stamp=(k,m,x,y,lift)=>{const u=x/R,v=y/R,r=R+lift;store(k,a.set(r*sin(u)*cos(v),r*sin(v),r*cos(u)*cos(v)).applyMatrix4(m));};

  function face(m,P){
    let rest=1;for(const k of moods)rest-=P[k];
    rest=max(0,rest);
    const big=1+.2*P.pupil,lid=(.26+.62*P.lid)*(1-P.shock),slope=P.slope<0?.44-.16*P.slope:.44-.56*P.slope;
    const top=EYE.h*big*(1-2*lid);
    for(let e=0;e<2;e++){
      const sill=mix(-1,-.055-EYE.y,ease(P.mask*4)),s=sides[e],o=eye[e],cx=s*EYE.x+P.gx,cy=EYE.y+P.gy;
      // A wink is a happy face with one eye open.
      const wide=s<0?P.wink*P.happy:0,open=rest+wide;
      // One brow can sit lower than the other.
      const own=top-.09*max(0,s*P.smirk);
      for(let i=0;i<=STROKE;i++){
        const n=i*4;let ax=0,ay=0,bx=0,by=0;
        for(let k=-1;k<5;k++){
          const w=k<0?open*big:P[moods[k]]-(k===1?wide:0);if(!w)continue;
          const S=strokes[k<0?'open':moods[k]],f=k===2||k===4?-s:1;
          if(f>0){ax+=w*S[n];ay+=w*S[n+1];bx+=w*S[n+2];by+=w*S[n+3];}
          else{ax-=w*S[n+2];ay+=w*S[n+3];bx-=w*S[n];by+=w*S[n+1];}
        }
        // The lid is one straight cut, and its slope is his eyebrow.
        // It lifts out of the way while another mood takes over, but a blink
        // closes under it: his eyes never go round on the way.
        const up=.5*(1-min(1,(open+P.blink)*1.4));
        ay=min(ay,own+slope*ax*s+up);by=min(by,own+slope*bx*s+up);
        // Without the cloth over them his eyes still end above the grin.
        ay=max(ay,sill);by=max(by,sill);
        // The middle point keeps the white on top of the curve of the skull.
        stamp(o+i*3,m,cx+ax,cy+ay,.007);stamp(o+i*3+1,m,cx+(ax+bx)/2,cy+(ay+by)/2,.009);stamp(o+i*3+2,m,cx+bx,cy+by,.007);
      }
    }
    // The grin is crooked, higher on one side.
    const w=clamp01(P.mask*1.6-.5);
    for(let i=0;i<=SMILE;i++){
      const u=i/SMILE*2-1,x=u*.18*w+.012,y=-.135+.035*u*u+.022*u;
      stamp(mouth+i*2,m,x,y,.006);stamp(mouth+i*2+1,m,x,y-.082*w*sqrt(max(0,1-u*u))*(1+.15*u),.006);
    }
  }

  // Round the skull, then free in one point. The top edge is his brow: a V, a
  // flat line or an arch.
  function bandana(m,P,sway){
    for(let j=0;j<AROUND;j++){
      const u=(j/AROUND-.5)*2*PI,t=abs(u),f=max(0,1-t/1.25);
      const bend=t<.85?mix(-.19,.14,t/.85):.14*max(0,1-(t-.85)/.7);
      const b0=mix(.0,-.06,ease(1-t/2.4))+bend*(P.brow<0?.72:1)*P.brow-P.mask*(.35+.65*f)*.78;
      const len=mix(.2,.36,ease(1-t/2.2))+.26*f;
      for(let i=0;i<=DROP;i++){
        const v=i/DROP,q=b0-v*len/R,lim=-.62,r=R+.034+.055*f*f*(1-.5*abs(2*v-1));
        let rr=r*cos(max(q,lim)),y=r*sin(max(q,lim)),x=0;
        if(q<lim){const e=(lim-q)*R;y-=e*.93;rr-=e*.16;x=sway*e;rr+=abs(sway)*e*.3;}
        store(cloth+i*AROUND+j,a.set(rr*sin(u)+x,y,rr*cos(u)).applyMatrix4(m));
      }
    }
  }

  // ------------------------------------------------------------------ blade
  // A chain that remembers its shape. The acting bends the shape, the wind and
  // his own speed do the rest.
  const x=new Float32Array(NODES*3),o=new Float32Array(NODES*3),want=new Float32Array(NODES*3),root0=new T.Vector3(),step=new T.Vector3(),width=new T.Vector3();
  let fresh=true;
  const wind=new T.Vector3(),aim=new T.Quaternion();
  function shape(m,P,yaw,v){
    m.decompose(step,aim,width);
    // At speed it streams straight back. Seen along the way he goes, that would
    // point right into the lens, so there it swings out to his right.
    const sy=sin(yaw),cy=cos(yaw),along=cy*cy,back=n1.set(-sy*3-v.x,-.7*v.y,-cy*3-v.z).normalize();
    back.x-=cy*mix(.25,1.5,along);back.z+=sy*mix(.25,1.5,along);back.y+=mix(.3,.85,along);back.normalize();
    a.set(...L.knot).applyMatrix4(m);
    want[0]=a.x;want[1]=a.y;want[2]=a.z;
    for(let i=1;i<NODES;i++){
      const u=(i-.5)/(NODES-1),el=P.bel+P.bhook*(u*u)+.5*P.bess*cos(2*PI*u)+P.bcoil*4.6*u,az=P.baz*(1-.35*u);
      // -x is his right, which is the right of the screen from behind.
      step.set(-sin(az)*cos(el),sin(el),-cos(az)*cos(el)).applyQuaternion(aim);
      if(P.stream>0)step.lerp(n2.copy(back).setY(back.y+.35*(u-.4)),min(1,P.stream)).normalize();
      step.multiplyScalar(SEG*(1+P.long-.45*P.bcoil));
      a.add(step);want[i*3]=a.x;want[i*3+1]=a.y;want[i*3+2]=a.z;
    }
  }
  function fly(m,P,h,v,dt,clock,jump,dx,dy,dz,reduce,ballAt){
    shape(m,P,h.yaw,v);
    if(fresh){x.set(want);o.set(want);root0.set(want[0],want[1],want[2]);fresh=false;}
    if(jump){
      for(let i=0;i<NODES*3;i+=3){x[i]+=dx;o[i]+=dx;x[i+1]+=dy;o[i+1]+=dy;x[i+2]+=dz;o[i+2]+=dz;}
      root0.x+=dx;root0.y+=dy;root0.z+=dz;
    }
    if(dt<=0)return;
    const sub=max(1,min(8,Math.ceil(dt*120))),s=dt/sub,speed=hypot(h.vx,h.vy,h.vz),keep=exp(-5*s),loose=exp(-15*(1-.8*P.blimp)*s),mx=(want[0]-root0.x)/sub,my=(want[1]-root0.y)/sub,mz=(want[2]-root0.z)/sub,low=h.y>=h.groundY-.05?h.groundY+.03:-1e9;
    const rip=(reduce?.25:1)*min(15,1.2+speed*1.5)*(1-P.blimp),sy=sin(h.yaw),cy=cos(h.yaw);
    a.set(0,0,0).applyMatrix4(m);const hx=a.x,hy=a.y,hz=a.z;
    for(let n=0;n<sub;n++){
      const f=(n+1)/sub,rx=mix(root0.x,want[0],f),ry=mix(root0.y,want[1],f),rz=mix(root0.z,want[2],f),back=1-f;
      for(let i=1;i<NODES;i++){
        const k=i*3,pull=mix(620,130+260*max(0,P.stream-.92)/.08,ease((i-1)/(NODES-2)))*(1-.985*P.blimp);
        // Some drag against the air, more against his own head.
        const vx=(mx+(x[k]-o[k]-mx)*loose)*keep,vy=(my+(x[k+1]-o[k+1]-my)*loose)*keep,vz=(mz+(x[k+2]-o[k+2]-mz)*loose)*keep;
        o[k]=x[k];o[k+1]=x[k+1];o[k+2]=x[k+2];
        const wave=(rip*sin(clock*13-i*.6)+(reduce?.3:1)*2.4*breeze(clock,i))*(i/NODES);
        const tx=want[k]-(want[0]-root0.x)*back,ty=want[k+1]-(want[1]-root0.y)*back,tz=want[k+2]-(want[2]-root0.z)*back;
        x[k]+=vx+((tx-x[k])*pull+wave*cy+wind.x)*s*s;
        x[k+1]+=vy+((ty-x[k+1])*pull+wave*.6-mix(2,20,P.blimp)+wind.y)*s*s;
        x[k+2]+=vz+((tz-x[k+2])*pull-wave*sy+wind.z)*s*s;
      }
      // Stiff cloth: it bows, it does not crumple.
      for(let i=2;i<NODES;i++){
        const k=i*3,j=k-3,l=k-6,w=.3*(1-.8*P.blimp);
        for(let ax=0;ax<3;ax++){
          // Moving where it was as well keeps the stiffness from adding speed.
          const fix=w*(2*x[j+ax]-x[l+ax]+want[k+ax]-2*want[j+ax]+want[l+ax]-x[k+ax]);x[k+ax]+=fix;o[k+ax]+=fix*.96;
        }
      }
      for(let it=0;it<4;it++){
        x[0]=rx;x[1]=ry;x[2]=rz;
        for(let i=1;i<NODES;i++){
          const k=i*3,j=k-3,ex=x[k]-x[j],ey=x[k+1]-x[j+1],ez=x[k+2]-x[j+2],l=hypot(ex,ey,ez)||1e-5,seg=SEG*(1+P.long-.45*P.bcoil),q=(l-seg)/l*(i===1?1:.5);
          x[k]-=ex*q;x[k+1]-=ey*q;x[k+2]-=ez*q;
          if(i>1){x[j]+=ex*q;x[j+1]+=ey*q;x[j+2]+=ez*q;}
        }
        // It lies on him, never in him.
        for(let i=1;i<NODES;i++){
          const k=i*3;
          for(let w=0;w<2;w++){
            const ox=w?ballAt.x:hx,oy=w?ballAt.y:hy,oz=w?ballAt.z:hz,r=(w?L.ball:R)+.075;
            const ex=x[k]-ox,ey=x[k+1]-oy,ez=x[k+2]-oz,l=hypot(ex,ey,ez)||1e-5;
            if(l<r){x[k]=ox+ex/l*r;x[k+1]=oy+ey/l*r;x[k+2]=oz+ez/l*r;}
          }
          x[k+1]=max(x[k+1],low);
        }
      }
    }
    root0.set(want[0],want[1],want[2]);
  }
  function skinBlade(m,P){
    // The broad side goes to the camera: behind and above him in the game, in
    // front of him for a print.
    ref.set(mix(-.12,.1,P.front),mix(.62,.3,P.front),mix(-.78,1,P.front)).transformDirection(m);
    for(let i=0;i<=ROWS;i++){
      const u=i/ROWS,f0=u*(NODES-1),s=min(NODES-2,floor(f0)),f=f0-s,i0=max(0,s-1)*3,i1=s*3,i2=i1+3,i3=min(NODES-1,s+2)*3;
      for(let k=0;k<3;k++){
        const p1=x[i1+k],p2=x[i2+k],v0=(p2-x[i0+k])*.5,v1=(x[i3+k]-p1)*.5;
        a.setComponent(k,p1+v0*f+(3*(p2-p1)-2*v0-v1)*f*f+(2*(p1-p2)+v0+v1)*f*f*f);
        b.setComponent(k,(p2-p1)*.7+(v0*(1-f)+v1*f)*.3);
      }
      b.normalize();
      // The frame is carried along, so a sharp bend never twists it.
      c.crossVectors(b,ref);
      const l=c.length();if(l>.001)c.divideScalar(l);
      if(!i)width.copy(c);
      else{if(c.dot(width)<0)c.negate();width.lerp(c,min(1,l*1.3));width.addScaledVector(b,-width.dot(b)).normalize();}
      d.crossVectors(width,b);
      const k=u<.3?mix(.36,1,ease(u/.3)):max(0,1-((u-.3)/.7)**1.6),w=.275*(1+P.long*.6)*k+.001,t=.085*k+.002,q=blade+i*8;
      // left rim, ridge, right rim, belly
      for(let j=0;j<4;j++)for(let e=0;e<2;e++){
        const n=(j+e)%4;
        store(q+j*2+e,n1.copy(a).addScaledVector(width,n===0?-w:n===2?w:0).addScaledVector(d,n===1?t:n===3?-t:0));
      }
    }
  }

  // ------------------------------------------------------------------- cord
  // One strand per hand, only there while the hand is away.
  function strand(t,from,to,{thick,taut,slack,buzz,bow,age,clock,yaw,floorY}){
    n1.subVectors(to,from).normalize();
    n2.set(-n1.z,0,n1.x);if(n2.lengthSq()<.01)n2.set(1,0,0);n2.normalize();d.crossVectors(n2,n1).normalize();
    for(let i=0;i<=YARN;i++){
      const u=i/YARN,arch=sin(PI*u);
      const wav=slack*.55*sin(u*9.5-age*17+t)*arch+buzz*sin(u*3*PI)*sin(clock*90);
      c.lerpVectors(from,to,u).addScaledVector(n2,wav).addScaledVector(d,.45*slack*sin(u*12-clock*13)*arch);
      c.x+=bow*arch*cos(yaw);c.z-=bow*arch*sin(yaw);c.y=max(c.y-slack*1.25*arch,floorY);
      const r=thick*(1+.25*taut*(1-arch));
      for(let j=0;j<YS;j++){
        const g0=j/YS*2*PI;
        store(cord+(t*(YARN+1)+i)*YS+j,a.copy(c).addScaledVector(n2,r*cos(g0)).addScaledVector(d,r*sin(g0)));
      }
    }
  }
  function hide(t,at){for(let i=0;i<(YARN+1)*YS;i++)store(cord+t*(YARN+1)*YS+i,at);}

  function light(){
    nor.fill(0);
    for(let i=0;i<tri.length;i+=3){
      const p=tri[i]*3,q=tri[i+1]*3,r=tri[i+2]*3;
      const ux=pos[q]-pos[p],uy=pos[q+1]-pos[p+1],uz=pos[q+2]-pos[p+2],vx=pos[r]-pos[p],vy=pos[r+1]-pos[p+1],vz=pos[r+2]-pos[p+2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      nor[p]+=nx;nor[p+1]+=ny;nor[p+2]+=nz;nor[q]+=nx;nor[q+1]+=ny;nor[q+2]+=nz;nor[r]+=nx;nor[r+1]+=ny;nor[r+2]+=nz;
    }
    for(let i=0;i<nor.length;i+=3){const l=hypot(nor[i],nor[i+1],nor[i+2])||1;nor[i]/=l;nor[i+1]/=l;nor[i+2]/=l;}
    g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;
  }
  return {geometry:g,nodes:x,wind,reset(){fresh=true;},face,bandana,fly,skinBlade,strand,hide,light};
}
