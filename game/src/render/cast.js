import * as T from 'three';
import {buildConductor} from '../combat/spellguard.js';
import {CAST,KO} from '../combat/fight.js';
import {
  PI,sin,ramp,ease,pulse,beat,
  cache,facePaint,sharedPaint,shape,joint,expression,makeHand,makeBlade
} from './rigs/builder.js';
import {buildHero} from './rigs/hero.js';
import {buildBruiser} from './rigs/bruiser.js';
import {buildBonk} from './rigs/bonk.js';
import {buildSaw} from './rigs/saw.js';
import {buildRotor} from './rigs/rotor.js';
import {buildBomb} from './rigs/bomb.js';
import {buildWalker} from './rigs/walker.js';
import {buildBoing} from './rigs/boing.js';
import {buildTimber} from './rigs/timber.js';
import {buildThud} from './rigs/thud.js';
import {buildBlockade} from './rigs/blockade.js';
import {buildAchoo} from './rigs/achoo.js';
import {
  buildPincer,buildPoles,buildStepper,buildDie,
  buildWheel,buildBunker,buildVault,buildDrill,buildKick,
  buildMimic,buildWizard
} from './rigs/enemies.js';

export {makeHand,makeBlade};

// Stage bullies read their own numbers (coil length, blocks left) from here.
const none=Object.freeze({});

const models={
  pincer:buildPincer,walker:buildWalker,bomb:buildBomb,poles:buildPoles,
  stepper:buildStepper,die:buildDie,wheel:buildWheel,bunker:buildBunker,
  vault:buildVault,drill:buildDrill,kick:buildKick,hero:buildHero,
  bonk:buildBonk,saw:buildSaw,bruiser:buildBruiser,mimic:buildMimic,
  wizard:buildWizard,rotor:buildRotor,
  boing:buildBoing,timber:buildTimber,thud:buildThud,
  blockade:buildBlockade,achoo:buildAchoo
};

export function makeActor(kind,element){
  if(!Object.hasOwn(models,kind))throw new Error('Unknown actor '+kind);
  const design=element?element+'/'+kind:kind;
  const root=new T.Group(),body=joint(root);
  root.name=kind;
  const material=new T.MeshLambertMaterial({vertexColors:true});
  let n=0,reaction='',blinkTime=-1,flinch=0;
  function mesh(parent,geo,x=0,y=0,z=0){
    const m=new T.Mesh(geo,material);
    parent.add(m);m.position.set(x,y,z);
    return m;
  }
  function part(parent,build,x,y,z){
    return mesh(parent,shape(design+'/'+n++,build),x,y,z);
  }
  function face(parent,size,depth=size*.5+.007,id=kind){
    const panel=mesh(parent,expression(id,'idle',element),0,0,depth);
    panel.name='face';
    panel.material=facePaint;
    panel.scale.setScalar(size);
    // Stagger the idle blinks so partners never close their eyes in unison.
    const blinkAt=.58+.085*((id.charCodeAt(0)+id.charCodeAt(2))%23);
    let previous='idle';
    return mood=>{
      const closed=blinkTime>=blinkAt&&blinkTime<blinkAt+.091;
      const next=reaction||(closed?'blink':mood);
      if(next!==previous){
        panel.geometry=expression(id,next,element);
        previous=next;
      }
      if(id!=='die')panel.scale.set(size*(1-.06*flinch),size*(1+.12*flinch),size);
    };
  }
  const build=kind==='stepper'&&element==='arcane'?buildConductor:models[kind];
  const animate=build(part,body,face,element);
  const c={mode:'',swing:0,jump:0,tuck:0,land:0,anger:0,roar:0,yaw:0,travel:0};
  // A wall can cut short any dash. Save the last transforms only for a short
  // interrupted transition, never smooth the contact frames of a normal strike.
  const joints=[];
  body.traverse(o=>{
    if(o.matrixAutoUpdate)joints.push({o,pos:new T.Vector3(),q:new T.Quaternion(),scale:new T.Vector3()});
  });
  let previous='',lastP=0,lastT=-Infinity,blendStart=-Infinity,blendTime=.087;
  let lastRig=kind,stagger=0;
  function pose({time:t=0,phase:k='idle',p=0,move:m=0,flash=0,mode='',swing=0,jump=0,enraged=false,yaw=0,locked=false,travel=0,stamp,
                 moveYaw=yaw,hands,side=0,launch,dashYaw=moveYaw,catchAt=-Infinity,riposte=0,rigKey=kind,
                 deflected=false,deflectAt=-Infinity,guarded=false,crown=false,triangle=false,echo=-1,duetAge=Infinity,duetYaw=yaw+PI,reduce=false,extra=none}={}){
    // City names copies kind#1, kind#2, ... Offset blinks and walking
    // cycles while keeping attack progress and hit-stop on the shared clock.
    if(lastRig!==rigKey){
      lastRig=rigKey;
      stagger=.217*(Number(rigKey.split('#')[1])||0);
    }
    const loop=t+stagger;
    c.time=t;c.extra=extra;
    c.deflected=deflected;c.deflectAt=deflectAt;c.guarded=guarded;c.crown=crown;c.triangle=triangle;c.echo=echo;
    c.duetAge=duetAge;c.duetYaw=duetYaw;c.reduce=reduce;
    if(previous!==k||t<lastT){
      blendStart=-Infinity;
      const cancel=kind==='hero'&&previous==='fire'&&(k==='parry'||k==='dash');
      const follow=kind==='hero'&&(previous==='deflect'&&k==='fire'||k==='deflect'&&previous==='parry');
      blendTime=cancel ? .035:follow ? .048:.087;
      if(t>=lastT&&t-lastT<.12&&(
        cancel||follow||(k==='recover'&&lastP<.955)||k==='stun'||k==='die'||k==='roar'||
        (k==='wind'&&previous!=='jab')||(k==='idle'&&previous==='stun'))){
        blendStart=k==='die'?t-p*(kind==='bruiser'?KO.boss:KO.regular):t;
        for(const j of joints){
          j.pos.copy(j.o.position);j.q.copy(j.o.quaternion);j.scale.copy(j.o.scale);
        }
      }
    }
    previous=k;lastP=p;lastT=t;
    const wind=k==='wind',enter=k==='enter',roar=k==='roar';
    const charge=wind?ease(p/.65):0;
    const w=wind?charge:k==='strike'||k==='jab'||k==='hook'?1-ease(p/.216):0;
    c.mode=mode;c.swing=swing;c.jump=jump;c.yaw=yaw;c.travel=travel;c.stamp=stamp;
    c.moveYaw=moveYaw;c.hands=hands;c.side=side;c.riposte=riposte;
    c.launch=launch;c.dashYaw=dashYaw;c.catchAt=catchAt;
    c.tuck=enter?beat(p,0,.257,.514,.775):k==='bound'?beat(p,0,.2,.49,.84):0;
    c.land=enter?beat(p,.685,.788,.799,.933)-.24*beat(p,.862,.928,.942,1):
      k==='bound'?beat(p,.765,.84,.861,1):0;
    c.roar=roar?beat(p,.178,.345,.76,.976):0;
    c.anger=kind==='bruiser'?(roar?ease((p-.23)/.126):+enraged):0;
    const preload=wind?beat(p,0,.164,.168,.432):0;
    const lock=wind?(kind==='bunker'||kind==='vault'?beat(p,.262,.353,.363,.463):beat(p,.431,.571,.579,.65)):0;
    const recoilHit=k==='stun'?pulse(p,.117,.31):0;
    // Squeeze on the catch, then wobble. A knockout has its own beat,
    // wide-eyed disbelief first and crosses on the big pop.
    reaction=k==='die'?(p<KO.split?'shock':'ko'):k==='stun'?(p<.32?'stun':'dazed'):
      k==='idle'&&flash>.42?'stun':'';
    blinkTime=k==='idle'?loop%2.96:-1;
    flinch=k==='die'?beat(p,0,.079,.103,KO.split):-recoilHit;
    // Lighten the original palette instead of bleaching the silhouette. Only the
    // hero's actual stun gets the squash; the invulnerability pulse is light only.
    const light=ramp(flash);
    material.color.setScalar(1+.57*light);
    material.emissive.setRGB(.086*light,.054*light,.031*light);
    const safe=k==='idle'||k==='recover'||k==='stun';
    const groundedDie=kind==='die'&&element!=='kiln'&&wind&&p>=CAST.land;
    const impact=kind==='hero'||groundedDie ? 0 : safe ? light : wind&&!locked ? .46*light*(1-charge) : 0;
    const press=groundedDie?0:.252*c.land+.071*preload-.036*lock+.105*recoilHit+.164*impact;
    body.rotation.set(-.248*recoilHit+.125*c.tuck-.107*impact,0,.1*c.tuck+.158*recoilHit*sin(22*t));
    // The wide stances need room for rear toes to clear the floor.
    const hop=kind==='walker'?.66:kind==='pincer'?.54:.218;
    body.position.y=(k==='show' ? .04*sin(t*4):0)+hop*recoilHit;
    if(element==='lava'&&(kind==='walker'||kind==='vault')){
      // Account for the longer heels when the entire rig pitches on a hit.
      body.position.y+=(kind==='walker'?.15:.196)*recoilHit+(kind==='walker'?.257:.132)*impact;
    }
    body.scale.set(1+.435*press,1-press,1+.361*press);
    animate(loop,k,p,m,w,c);
    const blend=1-ease((t-blendStart)/blendTime);
    if(blend>0)for(const j of joints){
      j.o.position.lerp(j.pos,blend);j.o.quaternion.slerp(j.q,blend);j.o.scale.lerp(j.scale,blend);
    }
  }
  pose();
  return {root,pose};
}

// Across the water a sleeping guard needs one draw. Bake the resting
// silhouette once per design. The full rig takes over before it wakes up.
export function makeStandby(kind,element){
  const key='sentry/'+(element?element+'/':'')+kind;
  if(!cache.has(key)){
    const {root}=makeActor(kind,element);
    root.updateMatrixWorld(true);
    const point=new T.Vector3(),xyz=[],rgb=[],materials=new Set();
    root.traverseVisible(m=>{
      if(!m.isMesh)return;
      const {position,color}=m.geometry.attributes;
      for(let i=0;i<position.count;i++){
        point.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld);
        xyz.push(point.x,point.y,point.z);
        rgb.push(color.getX(i),color.getY(i),color.getZ(i));
      }
    });
    root.traverse(m=>{
      if(m.isMesh&&m.material&&m.material!==facePaint&&m.material!==sharedPaint)
        materials.add(m.material);
    });
    // Dispose per-actor tint material so baking standby silhouettes does not leak GPU state.
    for(const mat of materials)mat.dispose();
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();
    cache.set(key,g);
  }
  const root=new T.Mesh(cache.get(key),sharedPaint);
  return {root,pose:()=>{}};
}
