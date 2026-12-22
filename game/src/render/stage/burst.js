// A beaten bully comes apart into the blocks he was built from. The head is the
// joke: it goes highest, lands last, hops once and only then is gone.
import * as T from 'three';
import {ease} from '../../core/math.js';

const {sin,cos,abs,min,max,hypot,atan2}=Math;
const spin=new T.Matrix4(),away=new T.Matrix4(),press=new T.Matrix4(),turn=new T.Euler();

function shown(o,root){
  for(let p=o;p;p=p.parent){if(!p.visible)return false;if(p===root)return true;}
  return true;
}

// Faces travel with the block they are painted on.
function gather(root){
  root.updateWorldMatrix(true,true);
  const parts=[],faces=[];
  root.traverse(m=>{
    if(!m.isMesh||m.isInstancedMesh||!shown(m,root))return;
    if(m.name==='face'){faces.push(m);return;}
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
    const world=m.matrixWorld.clone(),b=m.geometry.boundingBox;
    const center=b.getCenter(new T.Vector3()).applyMatrix4(world),half=b.getSize(new T.Vector3()).multiplyScalar(.5);
    if(world.determinant()===0)return;
    parts.push({source:m,center,half,world,head:false,skins:[[m,world]]});
  });
  for(const f of faces){
    let owner=null;
    for(let p=f.parent;p&&!owner;p=p.parent)owner=parts.find(a=>a.source===p);
    if(!owner){
      // The face hangs off a bare joint: give it to the nearest block.
      const at=new T.Vector3().setFromMatrixPosition(f.matrixWorld);
      for(const a of parts)if(!owner||a.center.distanceToSquared(at)<owner.center.distanceToSquared(at))owner=a;
    }
    if(!owner)continue;
    owner.head=true;
    owner.skins.push([f,f.matrixWorld.clone()]);
  }
  return parts;
}

export function makeBursts(scene,{reduce=false}={}){
  const live=[];
  function burst(root,{x=root.position.x,y=root.position.y,z=root.position.z,groundY=y,yaw=0,power=1,boss=false}={}){
    const parts=gather(root),group=new T.Group();
    const paint=new T.MeshLambertMaterial({vertexColors:true}),life=boss?1.8:.92,weight=boss?22:40;
    group.name='Loose blocks';
    parts.forEach((a,i)=>{
      a.meshes=a.skins.map(([m,world])=>{
        const c=new T.Mesh(m.geometry,m.material.isMeshBasicMaterial?m.material:paint);
        c.matrixAutoUpdate=false;c.matrixWorldAutoUpdate=true;c.frustumCulled=false;
        c.castShadow=!m.material.isMeshBasicMaterial;
        group.add(c);
        return [c,world];
      });
      const dx=a.center.x-x,dz=a.center.z-z,far=hypot(dx,dz);
      // Out from his middle, and away from the fist that did it.
      const out=far>.25?atan2(dx,dz):i*2.4+.8,scale=boss?1.5:1;
      const speed=(a.head?.35:3.4+(i*37%5)*.5)*scale*(reduce?.5:1),shove=(a.head?1.3:1.9)*power*(reduce?.4:1);
      a.vx=sin(out)*speed+sin(yaw)*shove;
      a.vz=cos(out)*speed+cos(yaw)*shove;
      a.land=a.head?life*.6:life*(.36+.045*(i*7%4));
      a.x=a.center.x;a.y=a.center.y;a.z=a.center.z;
      // The head falls hardest, so it can be thrown highest for the same beat.
      const g=a.g=a.head&&!boss?62:weight,drop=a.center.y-groundY-(a.head?.45:.25);
      // Thrown so that it touches down exactly on its beat.
      a.vy=min(15,max(1.5,(.5*g*a.land*a.land-max(0,drop))/a.land));
      a.rx=a.head?-.5:(3+i*29%4)*(i%2?1:-1);
      a.rz=(a.head?.9:4+i*17%5)*(dx<0?1:-1);
      if(reduce){a.rx*=.25;a.rz*=.25;}
      a.ax=a.az=0;a.hits=0;a.squash=0;
    });
    scene.add(group);
    const b={parts,group,paint,life,groundY,age:0};
    live.push(b);
    pose(b);
    return b;
  }
  function pose(b){
    const flash=1-ease(b.age/.09);
    b.paint.emissive.setRGB(flash*.75,flash*.7,flash*.55);
    for(const a of b.parts){
      const gone=a.head?ease((b.age-b.life*.84)/(b.life*.16)):ease((b.age-a.land-b.life*.1)/(b.life*.3));
      const swell=a.head?1+.22*ease(b.age/(b.life*.25)):1;
      const s=max(.0001,swell*(1-gone)),k=a.squash;
      spin.makeRotationFromEuler(turn.set(a.ax,0,a.az));
      press.makeScale(s*(1+.3*k),s*(1-.38*k),s*(1+.3*k)).multiply(spin);
      press.multiply(away.makeTranslation(-a.center.x,-a.center.y,-a.center.z));
      press.premultiply(away.makeTranslation(a.x,a.y,a.z));
      for(const [m,world] of a.meshes)m.matrix.multiplyMatrices(press,world);
      // How far this block reaches down at its present tilt.
      const e=a.meshes[0][0].matrix.elements;
      a.reach=abs(e[1])*a.half.x+abs(e[5])*a.half.y+abs(e[9])*a.half.z;
    }
  }
  function step(dt){
    for(let i=live.length-1;i>=0;i--){
      const b=live[i];
      b.age+=dt;
      if(b.age>=b.life){
        scene.remove(b.group);b.paint.dispose();
        live.splice(i,1);
        continue;
      }
      for(const a of b.parts){
        const h=min(dt,.05);
        a.vy-=a.g*h;
        a.x+=a.vx*h;a.y+=a.vy*h;a.z+=a.vz*h;
        a.ax+=a.rx*h;a.az+=a.rz*h;
        a.squash*=Math.exp(-13*h);
        const floor=b.groundY+(a.reach||0);
        if(a.y<floor&&a.vy<0&&a.y>floor-1.2){
          a.y=floor;a.hits++;
          if(a.head){
            // One neat hop, then sit.
            a.vy=a.hits===1?a.g*b.life*(b.life>1?.1:.065):0;
            if(a.hits===1)a.squash=reduce?0:1;
            a.vx*=.35;a.vz*=.35;a.rx=0;a.rz*=-.35;
          }else{
            a.vy=a.hits<3?min(5,-a.vy*.42):0;
            a.squash=.3;
            a.vx*=.6;a.vz*=.6;a.rx*=.6;a.rz*=.6;
          }
        }
      }
      pose(b);
    }
  }
  function clear(){
    for(const b of live){scene.remove(b.group);b.paint.dispose();}
    live.length=0;
  }
  return {burst,step,clear,get active(){return live.length;}};
}
