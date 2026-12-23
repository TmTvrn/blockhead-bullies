// Faces for the HUD, the cards and the menus: the real models, posed, framed and
// sent through the print shop. Every picture is made once and kept.
import * as T from 'three';
import {makePrinter} from './printer.js';
import {makeActor} from '../actors/cast.js';
import {makePip} from '../actors/pip/pip.js';
import {HINTS} from './hints.js';

const {max,min,tan,sin,cos,PI}=Math;
const LENS=24;
// phase, how far through it, how far he turns away, how far the lens looks up.
const MOODS={
  ready:['idle',0,.42,.06],laugh:['laugh',.35,.34,-.1],hurt:['ouch',.3,.5,.08],angry:['fume',.45,.3,.02],scared:['panic',.4,.42,.1],ko:['die',.42,.4,.05]
};
// What somebody never goes out without.
const DRESS={king:{stage:true,side:1,reach:0,both:false,fists:[true,true],strain:0,crown:true}};
// Hats and crowns need headroom.
const ROOM={king:2.5,queen:2.5,bolt:2.1,timber:2};
const faces=new Set(['face','eyes']);

function limits(root,pick){
  const box=new T.Box3(),v=new T.Vector3();
  root.updateMatrixWorld(true);
  root.traverse(m=>{
    // Welded skins only copy what the joints below them already are.
    if(!m.isMesh||!m.visible||m.isInstancedMesh||m.isSkinnedMesh||(pick&&!pick(m)))return;
    const p=m.geometry.attributes.position,step=max(1,(p.count/400)|0);
    for(let i=0;i<p.count;i+=step){
      box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld));
    }
  });
  return box;
}
// The block the face is painted on.
function headOf(root){
  let face=null;
  root.traverse(m=>{if(m.isMesh&&faces.has(m.name)&&m.visible)face??=m;});
  if(!face)return null;
  const box=limits(root,m=>m===face),reach=box.getSize(new T.Vector3()).length();
  // Wherever he turns it in this pose, the lens goes with him.
  const e=face.matrixWorld.elements,l=Math.hypot(e[8],e[9],e[10])||1;
  return {center:box.getCenter(new T.Vector3()),reach,yaw:Math.atan2(e[8],e[10]),pitch:Math.asin(max(-1,min(1,e[9]/l)))};
}

export function makePortraits(renderer){
  const printer=makePrinter(renderer),kept=new Map(),cast=new Map(),lens=new T.PerspectiveCamera(LENS,1,.05,200);
  const middle=new T.Vector3(),size=new T.Vector3();
  let pip=null;

  function aim(center,height,yaw,pitch){
    const d=height/2/tan(LENS*PI/360);
    lens.position.set(center.x+d*sin(yaw)*cos(pitch),center.y+d*sin(pitch),center.z+d*cos(yaw)*cos(pitch));
    lens.lookAt(center);
    return lens;
  }
  function kindly(key,make){
    let c=kept.get(key);
    if(!c)kept.set(key,c=make());
    return c;
  }
  const print=(root,px,look,sun)=>printer.print({root,camera:lens,w:px,h:px,sun},look);

  function foePicture(kind,mood,px,frame){
    let actor=cast.get(kind);
    if(!actor)cast.set(kind,actor=makeActor(kind));
    const [phase,p,yaw,pitch]=MOODS[mood]??MOODS.ready;
    // The first call after another mood eases over; the second one has arrived.
    actor.pose({time:0,phase,p,move:'',mode:kind,yaw:0,extra:DRESS[kind]??{}});
    actor.pose({time:9.31,phase,p,move:'',mode:kind,yaw:0,extra:DRESS[kind]??{}});
    const box=limits(actor.root),head=frame==='full'?null:headOf(actor.root);
    box.getCenter(middle);box.getSize(size);
    if(head){
      middle.copy(head.center);middle.y+=head.reach*((ROOM[kind]??1.75)-1.75)*.32;
      aim(middle,min(head.reach*(ROOM[kind]??1.75),max(size.x,size.y)*1.1),head.yaw+yaw,head.pitch*.6+pitch);
    }else aim(middle,max(size.y,size.x*.95)*1.12,yaw*.8,pitch-.06);
    return print(actor.root,px,{},[5,5,2.4]);
  }
  // One of his moves, whole, with whatever he needs for it.
  function hintPicture(name,px){
    const hint=HINTS[name],scene=new T.Group(),props=new T.Group();
    for(const m of hint.props())props.add(m);
    pip??=makePip();
    pip.portrait(hint);
    scene.add(pip.root,props);
    const box=limits(scene);
    box.getCenter(middle);box.getSize(size);
    aim(middle,max(size.y,size.x*cos(hint.yaw)+size.z*sin(hint.yaw))*1.1,hint.yaw,hint.lift??.02);
    const picture=print(scene,px,{shine:1},[5*sin(hint.yaw+.45),4.5,5*cos(hint.yaw+.45)]);
    scene.remove(pip.root);
    props.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});
    return picture;
  }
  function pipPicture(mood,px,frame){
    pip??=makePip();
    pip.portrait(mood);
    const full=frame==='full';
    if(full){const box=limits(pip.root);box.getCenter(middle);box.getSize(size);}else{pip.head.getWorldPosition(middle);middle.y-=.05;}
    aim(middle,full?max(size.x,size.y)*1.12:1.8,full?.1:-.1,-.04);
    return print(pip.root,px,{shine:1},[5,5,2.4]);
  }

  return {
    pip:(mood='ready',px=256,frame='head')=>kindly('pip/'+mood+px+frame,()=>HINTS[mood]?hintPicture(mood,px):pipPicture(mood,px,frame)),
    foe:(kind,mood='ready',px=256,frame='head')=>kindly(kind+'/'+mood+px+frame,()=>foePicture(kind,mood,px,frame)),
    dispose(){printer.dispose();kept.clear();cast.clear();pip?.dispose?.();pip=null;}
  };
}
