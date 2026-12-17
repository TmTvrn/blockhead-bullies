import * as T from 'three';
import {FIELD} from './poles.js';
import {makeRoll,drawRoll} from './backbeatView.js';
import {BAR} from './backbeat.js';
import {drawCatchDiamonds} from './catchCue.js';
import {drawCatchCue} from './firstCatch.js';
import {catchIn} from './timing.js';
import {SKATE} from './rotor.js';
import {KILN,coalArc} from './kiln.js';
import {SCORE} from './spellguard.js';
import {makeRelayView,solid,bell,note} from './relayView.js';
import {makeRocket,makeFire,flyRocket,rocketBursts} from './rockets.js';
import {makePrism,posePrism,spectrum} from './prism.js';
import {makeActor,makeStandby,makeBlade,makeHand} from './cast.js';
import {knockout,reassemble} from './knockout.js';
import {crownRoar,gloveSweep,punchGlint,spinArrows} from './crownFx.js';
import {makeRoom} from './room.js';
import {makeOverture,overture} from './overture.js';
import {makeTriangle,niches} from './islands.js';
import {CityView,voiceCrest} from './cityView.js';
import {voiceColors,stageOrder} from './palette.js';
import {prismRadius,KO,RIPOSTE,STAMP,CAST,POP,PINCH,PARADE,WHEEL_RADIUS,BLADE_RADIUS,BLAST_RADIUS,vaultArc,ECHO} from './fight.js';

const {sin,cos,PI,min,max,abs,hypot}=Math;
const coral=0xff4929, gold=0xffd638, cream=0xfffcd8, mint=0x59ffde, violet=0x542057;
const dark=0x28183f, berry=0x971737, emerald=0x065052;
const v=new T.Vector3(), bounds=new T.Box3(), pose=new T.Object3D(), tint=new T.Color();
const clamp=(n,l=0,h=1)=>max(l,min(n,h));
const ease=n=>{const t=clamp(n);return t*t*(3-2*t)};
const honey=0xffb624, danger=0xff2825;
const across=new T.Vector3(),tangent=new T.Vector3(),cameraDir=new T.Vector3();
// Cut corners repeat the stage bevel. Project a short shape along the
// key light and keep one darker contact patch under the feet.
const foot=[[-1,-.42],[-.54,-1],[.51,-1],[1,-.39],[1,.4],[.56,1],[-.57,1],[-1,.43]];
const reach={bonk:1.04,pincer:1.62,bunker:1.51,saw:1.24,walker:1.58,vault:1.1,
  wizard:.84,stepper:1,die:1.19,wheel:1.08};
const path=Array.from({length:17},()=>new T.Vector3());

// Alternating scarlet facets and crimson undersides keep the spinning
// diamonds readable even as they pass in front of the orange court trim.
function makeDiamond(){
  const geo=new T.OctahedronGeometry(1);
  const color=geo.attributes.position.clone();
  for(let i=0;i<color.count;i+=3){
    const top=geo.attributes.normal.getY(i)>0;
    tint.setHex(top?(i%2?0xff362f:0xff181c):0xd50b2d);
    for(let j=0;j<3;j++){
      const k=i+j;
      const shade=geo.attributes.position.getY(k)>0?1.32:1;
      color.setXYZ(k,tint.r*shade,tint.g*shade,tint.b*shade);
    }
  }
  geo.setAttribute('color',color);
  return new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));
}

function instances(scene,part,capacity){
  const batch=new T.InstancedMesh(part.geometry,part.material,capacity);
  batch.frustumCulled=false;
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  batch.count=0;
  scene.add(batch);
  return batch;
}

// Transparent floor shapes are drawn in insertion order, in one dynamic mesh.
// Local +Z always points down the attack lane, matching Fight's yaw convention.
class Decals {
  constructor(scene){
    const geo=new T.BufferGeometry();
    const attr=(name,size)=>{
      const data=new T.BufferAttribute(new Float32Array(12288*size),size);
      geo.setAttribute(name,data.setUsage(T.DynamicDrawUsage));
      return data;
    };
    this.pos=attr('position',3);
    this.color=attr('color',4);
    this.indices=new T.BufferAttribute(new Uint16Array(36864),1).setUsage(T.DynamicDrawUsage);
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
  reset(){this.n=this.i=0}
  flush(){
    this.mesh.geometry.setDrawRange(0,this.i);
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
      this.gradient=(p.b.y-p.a.y)/(p.to-p.from);
      this.origin=p.from;
    }
  }
  point(x,z,opacity,y=.038,air=false){
    const r=this.slope;
    if(!air&&r&&y<.16)y+=((r.axis==='x'?x:z)-this.origin)*this.gradient;
    this.pos.setXYZ(this.n,x,air?y:y+(this.offset||0),z);
    this.color.setXYZW(this.n++,tint.r,tint.g,tint.b,opacity);
  }
  quad(n){
    const indices=this.indices.array;
    indices[this.i++]=n;indices[this.i++]=n+1;indices[this.i++]=n+2;
    indices[this.i++]=n+1;indices[this.i++]=n+3;indices[this.i++]=n+2;
  }
  footprint(p,x,z,w,d,lean,opacity){
    tint.setHex(0x170f36);
    const n=this.n,ix=this.indices.array;
    const left=p.x-p.w*.5+.09,right=p.x+p.w*.5-.09;
    const back=p.z-p.d*.5+.09,front=p.z+p.d*.5-.09;
    for(let i=0;i<8;i++){
      const [u,v]=foot[i];
      const l=lean*(1-v);
      this.point(clamp(x+w*u+l,left,right),clamp(z+d*v-l*.73,back,front),opacity,.025);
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
    const u=sin(angle),v=cos(angle);
    tint.setHex(color);
    for(let j=-1;j<=1;j+=2)for(let k=-1;k<=1;k+=2){
      const a=w*k*.5,b=(d*j+k*slant)*.5;
      this.point(x+a*v+b*u,z-a*u+b*v,opacity,y);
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
    tint.setHex(color);
    for(let j=0;j<=steps;j++){
      const a=start+j*angle/steps,u=sin(a),v=cos(a)*aspect;
      this.point(x+inner*u,z+inner*v,opacity,y);
      this.point(x+r*u,z+r*v,opacity,y);
      if(j)this.quad(this.n-4);
    }
  }
  disk(x,z,r,color,alpha=1,aspect=1){
    if(r<=0||alpha<=0)return;
    // A shared center also removes a degenerate triangle per step.
    const center=this.n,ix=this.indices.array,steps=Math.ceil(2*PI*clamp(r*3,6,16));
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
    const s=sin(a),c=cos(a);
    tint.setHex(color);
    for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){
      const u=j*width*.5,v=i*height*.5,b=v*c-u*s;
      this.point(x+u*c+v*s,z-.63*b,alpha,y+.78*b,true);
    }
    this.quad(this.n-4);
  }
  // Taper each trail in screen space, even when the flight heads up-court.
  streak(direction,width,color,opacity,rush=false){
    const last=path.length-1;
    tint.setHex(color);
    for(let i=0;i<=last;i++){
      const f=i/last,point=path[i];
      tangent.subVectors(path[min(last,i+1)],path[max(0,i-1)]);
      across.crossVectors(direction,tangent).normalize();
      const r=width*(rush?Math.sqrt(f):f)*(1-ease((f-.79)/.21));
      const alpha=opacity*(rush?min(1,2.5*f):f);
      const dx=r*across.x,dy=r*across.y,dz=r*across.z;
      this.point(point.x+dx,point.z+dz,alpha,point.y+dy,true);
      this.point(point.x-dx,point.z-dz,alpha,point.y-dy,true);
      if(i)this.quad(this.n-4);
    }
  }
}

export class View {
  constructor(canvas,overlay){
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,stencil:true});
    this.renderer.localClippingEnabled=true;
    this.ctx=overlay.getContext('2d');
    this.scene=new T.Scene();
    this.scene.background=new T.Color(0x261e39);
    this.cam=new T.OrthographicCamera(-11.7,11.7,7.3125,-7.3125,.1,100);
    this.perspective=new T.PerspectiveCamera(49,1.6,.1,80);
    this.room=makeRoom();
    this.scene.add(this.room);
    this.relay=makeRelayView(this.scene);
    const singer=index=>solid((box,drum)=>{
      bell(box,drum);
      for(const side of [-1,1])box(.28*side,.06,.85,.15,.24,.044,0x90ffef);
      box(0,-.18,.85,.16,.1,.044,cream);
      if(index==null)box(0,.74,0,.31,.31,.3,cream,0,PI/4);
      else voiceCrest(box,drum,index);
    },new T.MeshLambertMaterial({vertexColors:true}));
    this.choir=instances(this.scene,singer(),24);
    this.choir.name='Rescued singers';
    // Left to right as on the Crown gate. Each crest is part of the bell.
    this.trio=stageOrder.map(singer);
    const prize=solid((box,drum)=>note(box,drum,gold),new T.MeshBasicMaterial({vertexColors:true}));
    for(const singer of this.trio){
      singer.userData.prize=prize.clone();
      singer.add(singer.userData.prize);
    }
    this.bowTriangle=makeTriangle();
    this.scene.add(...this.trio,this.bowTriangle);
    this.hands=[makeHand(-1),makeHand(1)];
    this.prism=makePrism();
    this.scene.add(this.prism,...this.hands);
    this.lamps=this.room.getObjectByName('Marquee lamps')?.material;
    this.scene.add(new T.HemisphereLight(0xfffaff,0xe5c6ec,1.97));
    const key=new T.DirectionalLight(0xfff5de,2.27);
    key.position.set(-5,9,4);
    this.scene.add(key);
    const edge=new T.DirectionalLight(0xdceeff,.87);
    edge.position.set(2,3,-4); this.scene.add(edge);
    this.actors={};
    this.floor=new Decals(this.scene);
    this.sparks=instances(this.scene,new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()),128);
    this.blades=instances(this.scene,makeBlade(),4);
    this.standardBlade=this.blades.geometry;
    this.diamonds=instances(this.scene,makeDiamond(),8);
    this.rockets=instances(this.scene,makeRocket(),8);
    this.plumes=instances(this.scene,makeFire(),8);
    this.clear();
    this.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.touch=matchMedia('(pointer:coarse)').matches;
    new ResizeObserver(()=>this.size()).observe(canvas);
    this.size();
  }
  size(){
    const c=this.renderer.domElement,dpr=min(devicePixelRatio,2,2048/max(1,c.clientWidth));
    this.renderer.setSize(max(1,c.clientWidth*dpr),max(1,c.clientHeight*dpr),false);
  }
  clear(){
    this.focus=null;
    this.choir.count=0;
    this.bowTriangle.visible=false;
    for(const bell of this.trio)bell.visible=false;
    this.seed=0xc0ffee;
    this.spentWaves=new WeakMap();
    this.lift=this.lastFrameTime=0;
    this.facing=null;
    this.texts=[];this.hits=[];this.bits=[];
    this.red=this.shake=this.sparks.count=this.blades.count=this.diamonds.count=0;
    this.rockets.count=this.plumes.count=0;
    this.lamps?.color.setHex(0xffffff);
  }
  random(){
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }
  actor(kind,x,z,y,yaw,scale,state){
    const key=state.rigKey||kind;
    const model=state.standby?(this.actors['far/'+key]??=makeStandby(kind,state.element)):
      (this.actors[key]??=makeActor(kind,state.element));
    if(!model.root.parent){
      this.scene.add(model.root);
      if(kind==='hero'){
        // Stamp visible player pixels first. The veil and its expanded contour
        // then draw once per occluded pixel, leaving large enemy faces readable.
        const stamp={stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp};
        const xray={...stamp,stencilFunc:T.NotEqualStencilFunc,transparent:true,
          depthWrite:false,depthFunc:T.GreaterDepth};
        const veil=new T.MeshBasicMaterial({...xray,color:0xbaffed,opacity:.82});
        const rim=new T.MeshBasicMaterial({...xray,color:mint,opacity:.96});
        this.playerRim=rim;
        // In a melee, preserve the internal depth of the real painted
        // robot. Move only its depth values toward the lens. A flat veil
        // through a claw used to erase the seam between visor and boots.
        this.pipDepth={value:0};
        this.outlineMeshes=[];
        const parts=[];
        model.root.traverse(o=>{if(o.isMesh)parts.push(o)});
        const paint=parts[0].material;
        paint.onBeforeCompile=shader=>{
          shader.uniforms.pipDepth=this.pipDepth;
          shader.vertexShader='uniform float pipDepth;\n'+shader.vertexShader.replace(
            '#include <project_vertex>','#include <project_vertex>\n gl_Position.z -= gl_Position.w * pipDepth;');
        };
        for(const m of parts){
          Object.assign(m.material,stamp);
          m.renderOrder=2;
          const hidden=new T.Mesh(m.geometry,veil);
          hidden.renderOrder=3;
          const edge=new T.Mesh(m.geometry,rim);
          edge.renderOrder=4;
          m.geometry.computeBoundingBox();
          const box=m.geometry.boundingBox,center=box.getCenter(new T.Vector3());
          const size=box.getSize(new T.Vector3());
          for(const axis of ['x','y','z']){
            const margin=.144/max(.22,size[axis]);
            edge.scale[axis]=1+margin;
            edge.position[axis]=-center[axis]*margin;
          }
          m.add(hidden,edge);
          this.outlineMeshes.push(hidden,edge);
        }
        const marker=new T.Mesh(new T.RingGeometry(.69,.764,32),rim);
        marker.rotation.x=-PI/2;
        marker.renderOrder=5;
        model.root.add(marker);
        this.shadowMarker=marker;this.outlineMeshes.push(marker);
      }
    }
    const {root}=model;
    // Wizard already bobs inside the robe. Add a little clearance in phase
    // with that motion, without changing the simulation's grounded target.
    if(kind==='wizard'){
      const p=state.p;
      const float=state.phase==='enter'?ease((p-.52)/.36):
        state.phase==='die'?1-ease(p):1;
      const settle=state.phase==='recover'||state.phase==='stun'?sin(PI*p):0;
      y+=scale*float*(.56+(this.reduce?0:.083*sin(state.time*3.12))-.28*settle);
      // His bell hits a full circle. Cheat the pose toward the audience so
      // the hat never hides the expression or lines up both hands on a cast.
      yaw=.78*sin(yaw);
      scale*=.84;
    }
    root.visible=true;
    root.position.set(x,y,z);
    root.rotation.set(0,yaw,0,'YXZ');root.scale.setScalar(scale);
    if(state.kickback&&!this.reduce){
      const k=state.kickback,p=clamp((state.time-k.at)/.32);
      const hop=4*p*(1-p),lean=sin(PI*Math.sqrt(p));
      const dir=k.yaw-yaw,weight=k.strength?.48:.21;
      root.rotation.x=cos(dir)*lean*weight;
      root.rotation.z=-sin(dir)*lean*weight;
      root.position.y+=hop*weight;
      root.scale.y*=1+.12*lean-.13*sin(PI*clamp((p-.78)/.22));
    }
    if(kind==='hero'){
      this.pipDepth.value=0;
      this.shadowMarker.position.y=(.06-y)/scale;
    }
    if(model.loose)reassemble(model);
    if(state.phase==='die'){
      // Snap the reaction toward the audience before the parts separate.
      const face=1-ease(state.p/KO.split);
      // On an island the final blow can come from behind. Hold the
      // expression in three-quarter view during the hit stop, then let
      // the head square up as the body pops apart.
      const island=this.isles&&kind!=='bruiser';
      root.rotation.y=(island?.61*sin(yaw):root.rotation.y)*face;
      // Keep the launch pose beneath the flight so procedural idles
      // cannot change the trajectory once a piece is loose.
      model.pose({...state,yaw:island?root.rotation.y:state.yaw*face,
        time:state.time-state.duration*max(0,state.p-KO.split)});
      knockout(model,state,this.floor,this.reduce);
      return;
    }
    if(state.standby&&!this.reduce)root.scale.y*=1+.025*sin(3.7*state.time+x);
    else model.pose(state);
    y-=state.level||0;
    if(y<-.1||this.isles&&kind!=='hero')return;
    const rad=scale*(kind==='hero'?.63:kind==='bruiser'?1.56:kind==='saw'?1.66:kind==='wizard'?.86:kind==='vault'||kind==='walker'?1.42:1.16);
    const aspect=kind==='wizard'?.51:.76;
    this.floor.disk(x,z,rad,0x230f35,.34/(1+.3*y),aspect);
    this.floor.disk(x,z,rad*.74,0x14102b,.22/(1+.4*y),aspect);
  }
  menu(t,practice){
    this.clear();
    const c=this.cam;
    this.camera=c;
    c.zoom=practice?1.66:1.56;
    c.updateProjectionMatrix();
    c.position.set(0,10,28);c.lookAt(0,practice?1.72:2.28,0);
    if(practice==='dawn'||practice==='alleyDawn'){
      // Only the rescued singers come down for the curtain call.
      const short=practice==='alleyDawn';
      const beat=t*111/60;
      if(short)this.performTrio(t,true);
      this.choir.count=short?0:24;
      for(let i=0;i<this.choir.count;i++){
        const x=i%12-5.5,j=i<12?1:0;
        const hop=this.reduce?0:max(0,sin(beat*2*PI-x*.53))**3;
        pose.position.set(x*1.07,j*1.05+.65+hop*.37,-2.26-j*1.6);
        pose.rotation.set(-.24,-x*.046,-.17+.34*hop);
        pose.scale.setScalar(.56);
        pose.updateMatrix();
        this.choir.setMatrixAt(i,pose.matrix);
      }
      this.choir.instanceMatrix.needsUpdate=true;
      this.actor('bruiser',1.6,1.61,0,-.19,1.1,
        {time:t,phase:'bow',p:(beat%8)/8,triangle:short,reduce:this.reduce});
      if(short){
        const m=this.bowTriangle;
        const swing=this.reduce?0:.19*sin(beat*PI);
        m.visible=true;
        this.actors.bruiser.root.getObjectByName('hookGlove').getWorldPosition(m.position);
        m.position.x+=.9*sin(swing);
        m.position.y-=1.18;
        m.position.z+=.31;
        m.rotation.set(-.29,0,swing);
        m.scale.setScalar(.48*(this.reduce?1:ease((t-.35)/.175)));
      }
      const yaw=.25+(short&&!this.reduce?.68*(1-ease((t-.43)/.35)):0);
      const reach=short&&!this.reduce?1-ease((t-.54)/.27):0;
      this.actor('hero',short?-2.15-.44*reach:-1.82,1.93,this.reduce?0:.24*abs(sin(beat*PI)),yaw,1.44,
        {time:t,yaw,phase:'show',p:.5,triangle:short,reduce:this.reduce});
      if(short&&!this.reduce&&t>.515&&t<.705){
        // A fist bump echoes the opening jab.
        const u=(t-.515)/.19,s=ease(u*6)*(1-u);
        this.actors.bruiser.root.getObjectByName('jabGlove').getWorldPosition(v);
        for(let j=0;j<4;j++){
          const a=j*PI/2+.23,l=.61+.39*u;
          this.floor.fleck(v.x-.41+sin(a)*l,v.y+.32+.78*cos(a)*l,v.z+1-.63*cos(a)*l,
            a,.156*s,.62*s,j%2?mint:gold);
        }
      }
      for(const m of this.outlineMeshes)m.visible=false;
      return;
    }
    if(practice==='album'){
      this.actor('hero',3.34,.95,.07,-.29+.19*sin(t*1.8),1.8,
        {time:t,yaw:-.29+.19*sin(t*1.8),phase:'show',p:.5});
      for(const m of this.outlineMeshes)m.visible=false;
      return;
    }
    if(practice==='die'){
      // A steeper view lets the player read the settled top before sparring.
      c.position.set(0,19,27);c.lookAt(0,1.45,0);
      const cycle=t%3.04,mode=t%6.08<3.04?'flame':'frost';
      const phase=cycle<1.44?'wind':cycle<2.04?'strike':'recover';
      const p=cycle<1.44?cycle/1.44:cycle<2.04?(cycle-1.44)/.6:cycle-2.04;
      this.actor(practice,0,0,0,0,.97,{time:t,phase,p,mode});
      return;
    }
    if(practice==='bomb'){
      const age=t%(POP.wind+POP.recover+.58),wind=age<POP.wind;
      const pop=!wind&&age<POP.wind+POP.recover;
      const phase=wind?'wind':pop?'recover':'idle',mode=pop?'pop':'bomb';
      const p=wind?age/POP.wind:pop?(age-POP.wind)/POP.recover:0;
      this.actor(practice,0,0,0,.49,1.055,{time:t,yaw:.49,phase,mode,p,swing:1});
      return;
    }
    if(practice==='pincer'||practice==='walker'){
      const claw=practice==='pincer',spec=claw?PINCH:PARADE;
      const {wind,duration,recover,lock}=spec,yaw=claw?-.25:.42;
      const age=t%(wind+duration+recover+.54),elapsed=age-wind;
      const phase=age<wind?'wind':elapsed<duration?'strike':elapsed<duration+recover?'recover':'idle';
      const p=age<wind?age/wind:elapsed<duration?elapsed/duration:min(1,(elapsed-duration)/recover);
      this.actor(practice,0,claw?-1.2:-.66,0,yaw,claw?1.08:1.01,
        {time:t,yaw,phase,mode:practice,p,locked:age>=wind-lock});
      return;
    }
    if(practice==='stepper'){
      const yaw=.39,cycle=t%4.08;
      const first={side:1,x:STAMP.side,z:STAMP.reach};
      const second=cycle>=1.51;
      const stamp=second?{side:-1,x:-STAMP.side,z:STAMP.reach+.54,second,previous:first,oldYaw:yaw}:first;
      const age=second?cycle-1.51:cycle,wind=second?STAMP.followWind:1.17;
      const phase=age<wind?'wind':age<wind+.6?'strike':'recover';
      const p=age<wind?age/wind:age<wind+.6?(age-wind)/.6:(age-wind-.6)/1.25;
      this.actor(practice,-.42,-2.61,0,yaw,.97,{time:t,phase,p,yaw,stamp});
      return;
    }
    if(practice){
      const yaw=.4*sin(t*1.3)-.12;
      this.actor(practice,0,0,0,yaw,1.23,
        {time:t,yaw,phase:'wind',p:.5+.47*sin(t*3)});
      return;
    }
    overture(this,t);
  }
  event(e){
    const {x,z,type,label,power=1}=e;
    const brilliant=type==='keyReturn'||type==='repulse'||type==='parry'||type==='encore'||type==='rescue';
    const color=brilliant?mint:type==='hurt'||type==='roar'||type==='fireClack'?coral:
      type==='iceClack'||type==='ice'||type==='clink'?0x75eaff:
      ['heal','perfect','dash','skid','guard'].includes(type)?mint:
      type==='spell'?0xe79aff:['arrive','land','jump'].includes(type)?cream:gold;
    if(type==='hurt')this.red=.2;
    if(label){
      const time=type==='ko'?.77:type==='rescue'?.76:.53;
      this.texts.push({x,z,label,time,duration:time,
        color:type==='hurt'?'#ff9066':label.includes('+ GOLD')?'#ffea53':
          label.includes('BANK')||color===mint?'#70ffe1':'#ffea53'});
    }
    const count={keyReturn:16,triangle:12,goldNote:9,duetHit:14,clink:6,pinch:16,plant:4,repulse:10,pop:24,snap:13,ko:10,bonk:16,erupt:19,smash:10,hit:5,hurt:9,dash:5,skid:5,
      fireClack:9,iceClack:9,heel:11,stamp:18,ice:15,parry:23,encore:11,guard:3,relayLand:4,rescue:24,bounce:12,blast:8,catch:5,
      jump:5,wall:7,spell:9,land:10,roar:25,boss:18,perfect:10,heal:8,lock:4,arrive:4}[type];
    if(!count)return;
    const heavy=['pinch','pop','snap','stamp','parry','ko','bonk','erupt','smash','hurt','wall','roar','land','bounce'].includes(type);
    // Damage can reach 18 on a Chorus. Keep the rail in frame as the
    // player chains catches and let the rays carry the extra weight.
    if(heavy&&!this.reduce)this.shake=max(this.shake,type==='smash'?min(.185,power*.047):power*(type==='land'?.047:.091));
    if(type==='duetHit'&&!this.reduce)this.shake=max(this.shake,.187);
    const soft=['plant','skid','jump','land','dash','arrive','heal','heel','fireClack','iceClack'].includes(type);
    const rise=type==='rescue'||type==='heal'||type==='roar'||type==='boss';
    const n=this.reduce?Math.ceil(count*.42):count;
    for(let i=0;i<n;i++){
      const angle=i*2.4+this.random()*.32;
      if(type==='goldNote'||type==='triangle'){
        const dir=i*2*PI/n,dx=sin(dir),dz=cos(dir);
        this.bits.push({x:x+dx*1.06,z:z+dz*1.06,y:(e.y||0)+1.17,angle:dir,dx:dx*2,dz:dz*2,
          dy:5.5+1.16*cos(i*3),life:.59,age:0,color:i%3?gold:cream,size:.16,rise:true});
        continue;
      }
      if(type==='duetHit'&&!this.reduce){
        const yaw=e.yaw+1.15*sin(i*4.54),dx=sin(yaw),dz=cos(yaw);
        const speed=5.7+4.8*this.random(),pitch=.72*sin(angle);
        this.bits.push({x:x+dx*.81,z:z+dz*.81,y:e.y+1.6+pitch,
          angle:yaw,pitch,dx:dx*speed,dz:dz*speed,dy:2+pitch*speed,
          life:.22+.13*this.random(),age:0,color:i%3===1?cream:i%3?gold:0xff80df,size:.117});
        continue;
      }
      // Burst from the shell rather than inside Pip. A second and third
      // catch add more rays without a separate mesh or a full-screen flash.
      if(type==='parry'&&!this.reduce&&i<8+3*power){
        const pitch=.46*sin(i*4.82),dx=sin(angle),dz=cos(angle);
        this.bits.push({x:x+dx*1.9,z:z+dz*1.9,y:e.y+1.18+pitch*1.68,
          angle,pitch,dx:dx*6,dz:dz*6,dy:pitch*6+1.7,life:.127+.064*this.random(),age:0,
          color:i%2?0xffffff:spectrum[i%8],size:.119});
        continue;
      }
      const speed=rise?1.4:soft?3.5:3+this.random()*5;
      const shell=type==='parry'?1.58:0;
      this.bits.push({x:x+sin(angle)*shell,z:z+cos(angle)*shell,y:(e.y||0)+(type==='clink'?0:soft?.1:1.05),angle,
        dx:sin(angle)*speed,dz:cos(angle)*speed,dy:(soft?1:3)+this.random()*(heavy?6:2),
        life:(rise?.58:heavy?.32:.17)+this.random()*.12,age:0,
        color:brilliant?spectrum[i%8]:i%3===0?cream:type==='ko'&&i%3===1?coral:color,
        size:heavy?.156:.097,rise});
    }
    if(this.bits.length>128)this.bits.splice(0,this.bits.length-128);
    if(type==='duetHit'){
      this.hits.push({x,z,y:e.y||0,yaw:e.yaw,returnPower:power,color:mint,age:0,life:.399,r:2.46});
      return;
    }
    if(['goldNote','lock','skid','guard','encore','hit','catch','clink'].includes(type))return;
    const blast=type==='blast'||type==='pop'||type==='pinch';
    this.hits.push({x,z,y:e.y||0,color,returnPower:type==='smash'&&power>=5?power:0,
      impact:type==='bonk'||type==='erupt'||blast,r:blast?power:type==='roar'?5:type==='bonk'?2.54:type==='erupt'?2.24:
      type==='ko'?2.75:type==='smash'?1.06:soft?1.24:1.68,age:0,life:rise?.53:.25,heavy:heavy&&type!=='smash'});
  }
  effects(dt,f){
    const clear=f&&f.time-f.hero.catchAt<.3?f.hero:null;
    let count=0;
    for(let i=this.bits.length-1;i>=0;i--){
      const b=this.bits[i],t=b.age+=dt;
      if(t>=b.life){this.bits.splice(i,1);continue}
      const p=t/b.life,size=b.size*min(1,2.1*(1-p));
      pose.position.set(b.x+t*b.dx,max(.06,b.y+t*(b.dy-(b.rise?3:15)*t)),b.z+t*b.dz);
      // Leave the visor legible through the shell. In the fixed camera
      // plane an upward spark can cross Pip even several feet in front.
      if(clear&&abs(pose.position.x-clear.x)<.83&&
         abs((pose.position.y-clear.y-1.41)*.78-(pose.position.z-clear.z)*.63)<.8)continue;
      if(b.pitch!==undefined){
        pose.rotation.set(-b.pitch,b.angle,.79,'YXZ');
        pose.scale.set(size,size,size*7*(1-p));
      }else{
        pose.rotation.set(-.35+p*2,b.angle,p*3,'YXZ');
        pose.scale.set(size,size,size*(1+3*(1-p)**2));
      }
      pose.updateMatrix();
      this.sparks.setMatrixAt(count,pose.matrix);
      this.sparks.setColorAt(count++,tint.setHex(b.color));
    }
    this.sparks.count=count;
    if(count){
      this.sparks.instanceMatrix.needsUpdate=true;
      this.sparks.instanceColor.needsUpdate=true;
    }
    for(const e of this.hits){
      const p=min(1,(e.age+=dt)/e.life),r=e.r*(1-.76*(1-p)**2);
      if(e.returnPower)this.returnBurst(e,p);
      if(e.impact){
        // Keep the actual damage boundary visible as the inner ripple expands.
        this.floor.disk(e.x,e.z,e.r,coral,.28*(1-p));
        this.floor.arc(e.x,e.z,e.r,.24,danger,1-p);
        this.floor.arc(e.x,e.z,e.r-.054,.135,cream,1-p);
      }
      this.floor.arc(e.x,e.z,r,.22*(1-p)+.06,e.color,1-p);
      if(e.heavy)for(let j=0;j<9;j++){
        const a=j*2*PI/9,d=r*(1+.15*(j%2));
        this.floor.strip(e.x+d*sin(a),e.z+d*cos(a),.11,.75*(1-p),a,cream,1-p);
      }
    }
    this.hits=this.hits.filter(e=>e.age<e.life);
    this.red=max(0,this.red-dt);this.shake=max(0,this.shake-1.65*dt);
    this.texts=this.texts.filter(e=>(e.time-=dt)>0);
  }

  // The two flight ribbons split apart at contact. Keep the center open
  // so the expression and the next incoming fist stay readable.
  returnBurst(e,p){
    const duet=e.returnPower>6&&Number.isFinite(e.yaw);
    const strength=1-ease((p-.34)/.66);
    const step=this.reduce?.38:1-(1-p)**3;
    const count=duet&&!this.reduce?12:6;
    const heading=duet?Math.atan2(sin(e.yaw),-.63*cos(e.yaw)):.27;
    for(let j=0;j<count;j++){
      const angle=heading+2*PI*j/count;
      const long=j%2===0;
      const gap=(duet?1.53:1.04)+step*(duet?1.57:.87);
      const radius=gap*(long?1.11:.86);
      const x=e.x+radius*sin(angle),y=e.y+1.18+.78*radius*cos(angle),z=e.z-.63*radius*cos(angle);
      const color=j<count/2?0xff80df:gold;
      const length=(duet?1.48:.78)*(long?1:.58)*strength;
      this.floor.fleck(x,y,z,angle,.245*strength,length,dark,strength);
      this.floor.fleck(x,y,z,angle,.156*strength,.88*length,color,strength);
      if(long)this.floor.fleck(x,y,z,angle,.07*strength,.72*length,cream,strength);
    }
  }

  // The painted edge is the last unsafe position for the hero's center.
  // Gold dashes track. A solid red rail closes at lock, then flashes at impact.
  outline(x,z,r,start,angle,locked,beat,offset=0,lava=false){
    const d=this.floor;
    if(locked){
      // On Lava Launch the rocks and caldera are already orange.
      // Ink the outside of each landing and keep all paint inside r.
      d.arc(x,z,r,lava?.35:.28,lava?0x100e20:berry,1,start,angle);
      d.arc(x,z,r-(lava?.09:.039),.19,lava?0xff1749:danger,1,start,angle);
      d.arc(x,z,r-(lava?.216:.17),(lava?.108:.085)+.061*beat,cream,1,start,angle);
      return;
    }
    const n=Math.ceil(angle*r/1.07),step=angle/n;
    for(let i=0;i<n;i++){
      const a=start+offset+(i+.12)*step;
      d.arc(x,z,r,.2,dark,.95,a,step*.76);
      d.arc(x,z,r-.044,.112,gold,1,a+.055*step,step*.65);
    }
  }
  target(x,z,r,locked,progress,t,punch){
    const d=this.floor,beat=ease((progress-.78)/.22);
    const offset=locked||this.reduce?0:t*.45;
    d.disk(x,z,r,locked?berry:honey,locked?.48+.21*beat:.15);
    this.outline(x,z,r,0,2*PI,locked,beat,offset);
    if(!locked)return;
    if(punch)return punchGlint(d,punch,x,z,r,this.reduce);
    for(let i=0;i<4;i++){
      const a=i*PI/2,h=r+.27-.13*beat;
      d.arrow(x+sin(a)*h,z+cos(a)*h,a+PI,.68,berry);
      d.arrow(x+sin(a)*h,z+cos(a)*h,a+PI,.46,cream);
    }
    d.arc(x,z,r-.27,.068,gold,.97,PI,2*PI*progress);
    d.arc(x,z,.24+(r-.58)*(1-progress),.091+.055*beat,cream,.94);
  }
  lane(x,z,angle,length,r,locked,p,t,{preview,flatEnds,from}={}){
    const d=this.floor,u=sin(angle),v=cos(angle);
    const cx=x+u*length/2,cz=z+v*length/2,beat=ease((p-.78)/.22);
    const fill=locked?berry:honey,alpha=preview?.14:locked?.47+.21*beat:.15;
    d.strip(cx,cz,r*2,length,angle,fill,alpha);
    for(const s of [-1,1]){
      const start=angle+(s>0?0:PI)-PI/2;
      const ex=cx+s*u*length/2,ez=cz+s*v*length/2;
      if(!flatEnds){
        d.arc(ex,ez,r,r,fill,alpha,start,PI);
        // During the Crown spin the live disk closes the near end.
        if(!from||s>0)this.outline(ex,ez,r,start,PI,locked,beat);
      }
      const dx=s*v,dz=-s*u;
      if(locked){
        d.strip(cx+dx*(r-.12),cz+dz*(r-.12),.24,length,angle,berry);
        d.strip(cx+dx*(r-.114),cz+dz*(r-.114),.15,length,angle,danger);
        d.strip(cx+dx*(r-.2),cz+dz*(r-.2),.06+.061*beat,length,angle,cream);
        const k=length*p*.5;
        d.strip(x+dx*(r-.29)+u*k,z+dz*(r-.29)+v*k,.066,k*2,angle,gold,.95);
      }else{
        const n=Math.ceil(length/1.07),step=length/max(n,1);
        for(let i=0;i<n;i++){
          const k=(i+.5)*step,px=x+dx*(r-.1)+u*k,pz=z+dz*(r-.1)+v*k;
          d.strip(px,pz,.2,step*.76,angle,dark,.95);
          d.strip(px,pz,.112,step*.65,angle,gold);
        }
      }
    }
    const gap=locked?1.56:2.45,pulse=this.reduce?0:t*(locked?3.75:1.45);
    // Let the spinner overtake the chevrons at their original speed.
    // In reduced motion the chevrons remain fixed to the floor.
    const travelled=from?hypot(x-from.x,z-from.z):0;
    for(let n=.32+pulse%gap-travelled;n<length;n+=gap){
      const ahead=from?n-r-.27:n;
      if(ahead<=0)continue;
      const opacity=min(1,ahead,length-n)*(preview?.63:1);
      const px=x+u*n,pz=z+v*n;
      d.arrow(px,pz,angle,locked?1.12:.76,locked?berry:dark,opacity);
      d.arrow(px,pz,angle,locked?.91:.58,locked?cream:gold,opacity);
    }
  }
  crownSpin(a,r,t,end){
    if(end){
      // Keep the locked rails and far cap until Pip clears the hit.
      this.lane(a.x,a.z,a.yaw,hypot(end.x-a.x,end.z-a.z),r,true,1,t,{from:a.from});
    }
    // The curved arrows belong to the windup. On release they give way
    // to one bright leading edge. Its outer radius is always the contact
    // radius. The weight of the stroke settles inward after takeoff.
    const d=this.floor,front=a.yaw-PI/2,back=a.yaw+PI/2;
    const snap=this.reduce?0:1-ease(a.p/.16);
    d.disk(a.x,a.z,r,coral,.58+.25*snap);
    d.arc(a.x,a.z,r,.2,berry,1,back,PI);
    d.arc(a.x,a.z,r-.043,.11,gold,1,back,PI);
    d.arc(a.x,a.z,r,.49+.22*snap,dark,1,front,PI);
    d.arc(a.x,a.z,r-.07,.34+.18*snap,gold,1,front,PI);
    d.arc(a.x,a.z,r-.07,.15+.11*snap,cream,1,front,PI);
  }
  route(from,to,r,locked,progress,t,preview=false){
    const dx=to.x-from.x,dz=to.z-from.z;
    this.lane(from.x,from.z,Math.atan2(dx,dz),hypot(dx,dz),r,locked,progress,t,{preview});
  }
  magnet(a,t,r){
    const {x,z,p,yaw}=a,d=this.floor,u=sin(yaw),v=cos(yaw);
    const wind=a.phase==='wind',length=FIELD.end-FIELD.start;
    if(wind||p<FIELD.snap){
      // Chevrons rake towards Red until Blue takes the lead.
      const lead=FIELD.duration*FIELD.snap;
      const progress=(wind?p*a.wind:a.wind+p*FIELD.duration)/(a.wind+lead);
      const start=wind?FIELD.end:FIELD.start;
      this.lane(x+start*u,z+start*v,wind?yaw+PI:yaw,length,r,a.locked,progress,t);
      if(!a.locked)return;
    }
    // Slivers of the field lift off both rails, then reverse in a burst.
    // Their far ends fade with the pulse. No new lane stays live after it.
    const blast=wind?0:ease((p-FIELD.snap)/(1-FIELD.snap));
    const alpha=1-blast;
    if(!wind&&p>=FIELD.snap){
      d.strip(x+u*(FIELD.end+FIELD.start)/2,z+v*(FIELD.end+FIELD.start)/2,
        2*r,length,yaw,0x427aff,.42*alpha);
      for(const side of [-1,1]){
        const end=side===1?FIELD.end:FIELD.start;
        d.arc(x+end*u,z+end*v,r,r,0x427aff,.42*alpha,yaw-side*PI/2,PI);
      }
    }
    const stream=wind?-(a.p-1)*a.duration*1.07:p*.68+blast*.67;
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const q=this.reduce?(i+.5)/4:(stream+i/4)%1;
      const along=FIELD.start+length*q;
      const across=side*(r-.62+.68*sin(q*PI));
      const px=x+along*u+across*v,pz=z+along*v-across*u;
      const h=.125+1.35*(1-q)**2,size=.45+.33*sin(PI*q);
      const angle=yaw+side*.29*cos(PI*q),fade=alpha*min(1,(1-q)*7,q*7);
      d.strip(px,pz,.168,size,angle,wind?berry:0x244bff,fade,h);
      d.strip(px,pz,.094,size*.85,angle,cream,fade,h+.009);
    }
  }
  wheel(a,t,r){
    const [start,wall,finish]=a.path,wind=a.phase==='wind';
    const locked=!wind||a.locked;
    if(locked){
      // Keep the return visible during the first leg. Reverse the chevrons
      // before takeoff, then trim the spent part of the lane as it rolls.
      const p=a.phase==='bounce'?a.p:a.leg===1&&!wind?1:0;
      if(!wind&&a.leg===1)this.route(a,finish,r,true,p,t);
      else{
        // When the wheel doubles straight back, avoid drawing opposite
        // chevrons on top of each other. Reveal the return as it passes.
        const dx=finish.x-wall.x,dz=finish.z-wall.z,len=hypot(dx,dz);
        const vx=a.x-wall.x,vz=a.z-wall.z;
        const dot=dx*vx+dz*vz;
        const overlap=dot>0&&abs(dx*vz-dz*vx)<len*r;
        if(!overlap)this.route(wall,finish,r,true,0,t,true);
        else if(dot<len*len)this.route({x:wall.x+dx*dot/(len*len),z:wall.z+dz*dot/(len*len)},finish,r,true,0,t,true);
      }
      if(wind||a.leg===0||a.phase==='bounce'){
        this.floor.disk(wall.x,wall.z,.55,berry,.96);
        this.floor.strip(wall.x,wall.z,.56,.56,PI/4,cream);
        this.floor.strip(wall.x,wall.z,.32,.32,PI/4,danger);
      }
    }
    if(wind||a.leg===0)this.route(wind?start:a,wall,r,locked,wind?a.p:1,t);
    if(!wind){
      const d=this.floor;
      d.arc(a.x,a.z,r,.19,berry);
      d.arc(a.x,a.z,r-.05,.085,cream);
      if(a.phase==='bounce')d.arc(a.x,a.z,r-.21,.11,gold,1,PI,2*PI*a.p);
      else this.wake(a,gold,.62);
    }
  }
  bunker(a,t,r){
    const wind=a.phase==='wind',d=this.floor;
    // Only the Glacier uses crystal blades. Share the same instance
    // buffer with the normal City and Arcade discs.
    this.blades.geometry=a.element==='frost'?(this.iceBlade??=makeBlade('frost').geometry):this.standardBlade;
    for(const b of a.blades){
      if(b.blocked)continue;
      if(wind){
        this.route(b.from,b.to,r,a.locked,a.p,t);
        continue;
      }
      const turn=a.p>=.45&&a.p<=.55;
      const back=b.returning||turn;
      this.route(b,back?b.from:b.to,r,true,turn?(a.p-.45)*10:1,t);
      const dx=b.to.x-b.from.x,dz=b.to.z-b.from.z;
      const yaw=Math.atan2(dx,dz)+(back?PI:0);
      // Match the angle of the Bunker's wrists at release and catch, then
      // lean the rolling disks slightly to expose their hubs head-on.
      const toe=.34*b.side*(1-ease(min(a.p,1-a.p)/.15));
      const lean=.16*b.side*sin(PI*a.p);
      const roll=hypot(b.x-b.from.x,b.z-b.from.z)/1.05;
      pose.rotation.set(1.047*t+roll,a.yaw+toe,lean,'YZX');
      pose.position.set(b.x,1.06+(a.level||0),b.z);
      pose.scale.setScalar(1);
      pose.updateMatrix();
      this.blades.setMatrixAt(this.blades.count++,pose.matrix);
      d.disk(b.x,b.z,.67,dark,.44,.78);
      d.arc(b.x,b.z,r,.17,berry);
      d.arc(b.x,b.z,r-.036,.092,turn?gold:cream);
      if(!turn){
        const start=back?b.to:b.from;
        const tail=min(.86,hypot(b.x-start.x,b.z-start.z)*.5);
        d.strip(b.x-tail*sin(yaw),b.z-tail*cos(yaw),.12,tail*2,yaw,gold);
      }
    }
  }
  // The salvo footprints overlap. Split them at perpendicular bisectors so
  // every patch of floor gets one coat of tint and only exposed edges get ink.
  salvoZone(shot,live,locked,next,t,r,lava=false){
    const {x,z}=shot.aim,d=this.floor;
    const steps=72,angle=PI*2/steps;
    const p=shot.launched?shot.p:0,active=shot===next;
    let start=-1;
    // Keep the shared perimeter intact. Give the next impact a hotter
    // patch so the order still reads when Pip covers its center mark.
    tint.setHex(locked?(lava?active?0xff4823:0xf01448:danger):honey);
    const opacity=locked?(lava?.32+.18*p+(active?.21:0):.22+.21*p):.15;
    for(let i=0;i<=steps;i++){
      const u=sin(i*angle),v=cos(i*angle);
      let size=r;
      for(const other of live){
        if(other===shot)continue;
        const dx=other.aim.x-x,dz=other.aim.z-z,k=dx*u+dz*v;
        if(k>0)size=min(size,(dx*dx+dz*dz)/(2*k));
      }
      d.point(x,z,opacity);
      d.point(x+size*u,z+size*v,opacity);
      if(i)d.quad(d.n-4);
    }
    // Trace the visible portions of each disk, including edges revealed
    // when the preceding diamond has landed.
    const base=d.n-2*(steps+1);
    for(let i=0;i<=steps;i++){
      const k=base+i*2+1;
      const edge=hypot(d.pos.getX(k)-x,d.pos.getZ(k)-z)>r-.001;
      if(start<0&&edge)start=i;
      if(start>=0&&(!edge||i===steps)){
        this.outline(x,z,r,start*angle,(i-start)*angle,locked,ease((p-.71)/.29),0,lava);
        start=-1;
      }
    }
    const size=active?(lava?.63:.51):lava?.42:.32;
    d.strip(x,z,size,size,PI/4,lava?0x100e20:locked?berry:dark);
    d.strip(x,z,size*.62,size*.62,PI/4,locked?cream:gold);
    if(lava&&!active&&!shot.launched)d.arc(x,z,.5,.083,berry);
    if(active||shot.launched){
      const rad=active?.74+.045*sin(t*15):.57;
      d.arc(x,z,rad,.136,berry);
      d.arc(x,z,rad-.03,.077,cream,1,PI,2*PI*(1-p));
    }
  }
  salvo(a,t,r){
    const live=a.shots.filter(b=>!b.landed);
    const d=this.floor,lava=a.element==='lava',level=a.level||0;
    if(lava)rocketBursts(d,a,level,this.reduce);
    for(const b of live){
      if(a.mode==='walker'&&b!==live[0]){
        const x=b.aim.x-1.05*sin(a.yaw),z=b.aim.z-1.05*cos(a.yaw);
        d.arrow(x,z,a.yaw,.81,dark);
        d.arrow(x,z,a.yaw,.55,cream);
      }
      this.salvoZone(b,live,a.locked||a.phase==='strike',live[0],t,r,lava);
      if(!b.launched)continue;
      if(lava)flyRocket(this.rockets,this.plumes,b,level,this.reduce);
      else{
        pose.position.set(b.x,b.y+level,b.z);
        pose.rotation.set(0,PI*3*b.p+.37,0);
        pose.scale.set(.345,.495,.345);
        pose.updateMatrix();
        this.diamonds.setMatrixAt(this.diamonds.count++,pose.matrix);
      }
      d.disk(b.x,b.z,.32,dark,.47,.72);
      for(let i=0;i<path.length;i++){
        const u=max(0,b.p-(lava?.34:.19)*(1-i/(path.length-1)));
        vaultArc(b,u,path[i]);
        path[i].y+=level;
      }
      this.camera.getWorldDirection(cameraDir);
      if(lava){
        d.streak(cameraDir,.245,0x100e20,.9,true);
        d.streak(cameraDir,.168,0xff751e,1,true);
        d.streak(cameraDir,.085,0xfffcdc,1,true);
      }else{
        d.streak(cameraDir,.143,honey,.92);
        d.streak(cameraDir,.067,cream,1);
      }
    }
  }
  skatingLane(a,t,reach){
    const d=this.floor,{x,z,r,start,dir}=a.orbit;
    const wind=a.phase==='wind',locked=a.locked;
    const p=wind?0:a.p,now=start+dir*2*PI*p;
    // Draw only the unspent arc. A boot-sized cap at either end keeps the
    // projected danger honest as Pip steps across the Imp's wake.
    const arc=2*PI*(1-p),begin=dir>0?now:start;
    const light=wind?ease((a.p-.77)/.23):1;
    d.arc(x,z,r+reach,reach*2,locked?danger:honey,locked?.29+.12*light:.14,begin,arc);
    for(const s of [-1,1]){
      const edge=r+s*reach;
      this.outline(x,z,edge+(s<0?.21:0),begin,arc,locked,light);
    }
    const offset=this.reduce?0:t*(locked?1.82:.8);
    for(let i=0;i<8;i++){
      const f=((i+offset)%8)/8;
      if(f<p)continue;
      const u=start+dir*f*2*PI;
      const px=x+r*sin(u),pz=z+r*cos(u),angle=u+dir*PI/2;
      d.arrow(px,pz,angle,1.14,locked?berry:dark);
      d.arrow(px,pz,angle,.87,locked?cream:gold);
    }
    if(!wind){
      d.disk(a.x,a.z,reach,danger,.36);
      d.arc(a.x,a.z,reach,.103,cream);
      const endX=x+r*sin(start),endZ=z+r*cos(start);
      d.arc(endX,endZ,reach,reach,danger,.39,start+(dir<0?PI:0),PI);
      d.arc(endX,endZ,reach,.133,berry,1,start+(dir<0?PI:0),PI);
      // Twin curved heel tracks, clipped to the stretch already skated.
      const trail=min(.88,2*PI*p);
      for(const s of [-1,1]){
        d.arc(x,z,r+.51*s,.137,gold,.87,now-(dir>0?trail:0),trail,.084);
        d.arc(x,z,r+.51*s,.071,cream,.97,now-(dir>0?trail:0),trail,.093);
      }
    }
  }
  wavePreview(x,z,p,locked){
    const d=this.floor;
    this.outline(x,z,1.79,0,2*PI,locked,ease((p-.78)/.22));
    for(let i=0;i<2;i++){
      const u=(p*2+i)%2;
      const r=1.84+u*.92;
      d.arc(x,z,r,.105,locked?cream:gold,.92*(1-u*.5));
    }
  }
  fireball(a,t){
    // One pooled, faceted coal per kiln. The tapered trail uses the same
    // trajectory as the core, even at the very top of a steep lob.
    const key='coal/'+a.rigKey;
    if(!this.actors[key]){
      const root=solid((box,drum)=>{
        drum(0,-.4,0,.22,.643,.42,0xff4725);
        drum(0,-.02,0,.643,.716,.34,0xff9624);
        drum(0,.269,0,.716,.533,.238,0xffde35);
        drum(0,.612,0,.534,.06,.449,cream,6);
        for(let i=0;i<3;i++){
          const angle=2*PI*i/3;
          drum(.46*sin(angle),.446,.46*cos(angle),.29,.01,.76,0xff7421,5);
        }
      },new T.MeshBasicMaterial({vertexColors:true}));
      this.actors[key]={root};
      this.scene.add(root);
    }
    const {root}=this.actors[key],p=a.p;
    root.visible=true;
    coalArc(a,p,root.position);
    const heat=this.reduce?0:sin(27*t)*.069;
    root.scale.setScalar((.6+.4*ease(p/.166))*(1+heat));
    root.rotation.set(0,this.reduce?0:7*p,heat);
    this.floor.disk(root.position.x,root.position.z,.51,dark,.4,.68);
    for(let i=0;i<path.length;i++)coalArc(a,max(0,p-.23*(1-i/(path.length-1))),path[i]);
    this.camera.getWorldDirection(cameraDir);
    this.floor.streak(cameraDir,.466,coral,.96,true);
    this.floor.streak(cameraDir,.239,gold,.99,true);
  }
  telegraph(a,t,gate,heroRadius){
    const {x,z,mode,yaw,p,phase}=a,d=this.floor;
    const b=a.zone||{x:0,z:0,w:20,d:12};
    if(a.zone)d.surface(a.zone,this.streetHeight);
    if(phase==='enter'&&a.landing&&p<.78){
      const b=a.landing,r=a.r+.49;
      d.disk(b.x,b.z,r,violet,.17);
      d.arc(b.x,b.z,r,.15,dark,.85);
      d.arc(b.x,b.z,r-.035,.08,cream,.91,PI,2*PI*p/.78);
      for(let i=0;i<4;i++)d.arc(b.x,b.z,r+.12+(1-p/.78)*.68,.082,cream,.87,i*PI/2,.85);
      return;
    }
    if(phase==='bound'){
      // A dark target shadow marks a harmless landing. The scarlet lane
      // appears only on the following tell.
      const b=a.landing;
      d.disk(b.x,b.z,a.r+.19,dark,.32);
      for(const side of [-1,1]){
        const x=b.x+side*(1.66+.75*(1-p));
        d.arrow(x,b.z,-side*PI/2,.83,dark);
        d.arrow(x,b.z,-side*PI/2,.57,cream);
      }
      return;
    }
    if(phase==='roar'){
      crownRoar(d,a,this.reduce);
      // The boss hops to this exact point before releasing the shockwave.
      if(p<.67)this.wavePreview(0,-1.1,p/.67,true);
      return;
    }
    const wind=phase==='wind',strike=phase==='strike';
    if(mode==='conductor'&&(wind||strike)){
      const elapsed=(wind?p-1:p)*a.duration,r=SCORE.r+heroRadius;
      for(let i=0;i<SCORE.beats.length;i++){
        const q=a.stars[i],due=SCORE.beats[i]-elapsed;
        if(due>0){
          const next=a.stars[i+1];
          if(next){
            const dx=next.x-q.x,dz=next.z-q.z;
            const angle=Math.atan2(dx,dz),len=hypot(dx,dz);
            d.strip(q.x+dx/2,q.z+dz/2,.164,len,angle,dark,.85);
            d.strip(q.x+dx/2,q.z+dz/2,.08,len,angle,gold);
            d.arrow(q.x+dx*.31,q.z+dz*.31,angle,.75,cream);
          }
          // Only the next note gets the full countdown and catch arrows.
          if(!i||elapsed>=SCORE.beats[i-1]){
            this.target(q.x,q.z,r,a.locked,1-due/(i?SCORE.beats[i]-SCORE.beats[i-1]:a.wind+SCORE.beats[i]),t);
          }else{
            d.disk(q.x,q.z,r,a.locked?danger:honey,.13);
            this.outline(q.x,q.z,r,0,2*PI,a.locked,0);
          }
          // A four-point star matches the book and baton. The next note
          // grows out of the mark, then bursts vertically on the downbeat.
          const size=.59+.64*ease(1-due/.35);
          for(let j=0;j<2;j++){
            d.strip(q.x,q.z,.25,size+.13,j*PI/2,berry);
            d.strip(q.x,q.z,.111,size,j*PI/2,a.locked?cream:gold);
          }
          d.strip(q.x,q.z,.44*size,.44*size,PI/4,a.locked?cream:gold);
        }else if(due>-.25){
          const fade=1+due/.25,y=(a.level||0)+1.45-.97*fade;
          d.arc(q.x,q.z,r*(1-.7*fade),.24,cream,fade);
          d.fleck(q.x,y,q.z,0,.27,3.6*fade,gold,fade);
          d.fleck(q.x,y,q.z,PI/2,.17,2.4*fade,cream,fade);
          d.fleck(q.x,y,q.z,PI/4,.71*fade,.71*fade,cream,fade);
        }
      }
      return;
    }
    if(mode==='kiln'&&(wind||strike)){
      if(wind&&p<KILN.inhale)return;
      const duration=(1-KILN.inhale)*a.wind+KILN.flight;
      const left=(1-p)*a.duration+(wind?KILN.flight:0);
      this.target(a.aim.x,a.aim.z,KILN.r+heroRadius,a.locked,1-left/duration,t);
      if(strike)this.fireball(a,t);
      return;
    }
    if((wind||strike)&&(a.kind==='stepper'||a.kind==='die')){
      const step=a.kind==='stepper',hit=step?STAMP.beat:CAST.beat;
      if(wind&&!step&&p<CAST.land)return;
      const start=step?0:CAST.land,pre=step&&a.stamp.second?STAMP.followWind:a.wind;
      const progress=(wind?(p-start)*pre:(1-start)*pre+p*.6)/((1-start)*pre+hit*.6);
      const q=a.aim,locked=strike||a.locked;
      if(strike&&p>=hit){
        if(mode==='frost'&&p<hit+.45){
          const opacity=1-ease((p-hit)/.45);
          for(let j=0;j<2;j++){
            const x=j?b.x:q.x,z=j?q.z:b.z,angle=j*PI/2,len=j?b.w:b.d;
            d.strip(x,z,2*(CAST.cross+heroRadius),len,angle,0x4cd7ff,.7*opacity);
            d.strip(x,z,.33,len,angle,cream,opacity,.19);
            for(let k=1;k<len;k+=2)
              d.strip(j?x+k-len/2:x,j?z:z+k-len/2,.59,.61,PI/4,cream,opacity,.32);
          }
        }
        return;
      }
      if(mode==='frost'){
        const r=CAST.cross+heroRadius;
        const ends={flatEnds:!!a.zone};
        this.lane(q.x,b.z-b.d/2,0,b.d,r,locked,progress,t,ends);
        this.lane(b.x-b.w/2,q.z,PI/2,b.w,r,locked,progress,t,ends);
      }else{
        this.target(q.x,q.z,(step?STAMP.r:CAST.circle)+heroRadius,locked,progress,t);
        if(step){
          // Mirror the actual toe and three bold tread bars of the raised boot.
          const u=sin(yaw),v=cos(yaw);
          d.strip(q.x,q.z,1.03,1.47,yaw,berry,.9);
          d.strip(q.x+.54*u,q.z+.54*v,1.08,.38,yaw,coral);
          for(const k of [-.47,-.14,.19])d.strip(q.x+k*u,q.z+k*v,.77,.15,yaw,cream);
          if(a.stamp.second){
            const out=this.reduce?.25:(t*2)%1;
            d.arc(q.x,q.z,STAMP.r+heroRadius+.31+out*.78,.101,cream,.99*(1-out));
          }
        }
      }
      return;
    }
    if(mode==='rotor'&&(wind||strike))return this.skatingLane(a,t,SKATE.boot+heroRadius);
    if(mode==='wheel'&&(wind||strike||phase==='bounce'))return this.wheel(a,t,WHEEL_RADIUS+heroRadius);
    if(mode==='bunker'&&(wind||strike))return this.bunker(a,t,BLADE_RADIUS+heroRadius);
    if(mode==='pincer'&&(wind||strike)){
      if(strike&&p>=PINCH.beat)return;
      const r=PINCH.r+heroRadius,q=a.aim;
      const progress=(wind?p*PINCH.wind:PINCH.wind+p*PINCH.duration)/(PINCH.wind+PINCH.duration*PINCH.beat);
      this.target(q.x,q.z,r,a.locked,progress,t);
      // Two jaws close in from opposite sides as the arms extend.
      const gap=1.22-.9*ease((progress-.68)/.32);
      for(const side of [-1,1]){
        const u=yaw+side*PI/2;
        d.arc(q.x,q.z,r+gap,.28,berry,1,u-.54,1.08);
        d.arc(q.x,q.z,r+gap-.05,.14,cream,1,u-.54,1.08);
      }
      return;
    }
    if(mode==='walker'&&(wind||strike))return this.salvo(a,t,PARADE.r+heroRadius);
    if(mode==='vault'&&(wind||strike))return this.salvo(a,t,BLAST_RADIUS+heroRadius);
    if(mode==='poles'&&(wind||strike))return this.magnet(a,t,FIELD.r+heroRadius);
    if(mode==='bomb'&&wind){
      // Three star ticks go dark one at a time. The outer rail stays put.
      const r=POP.r+heroRadius;
      this.target(x,z,r,true,p,t);
      for(let i=0;i<3;i++){
        const sx=x+(i-1)*.72,sz=z+(z>2?-1:1)*2.32;
        const lit=i+1>3*p;
        const size=lit?.53:.31;
        d.disk(sx,sz,.347,berry,.96);
        for(let j=0;j<3;j++)d.strip(sx,sz,.143,size,j*PI/3,lit?cream:dark);
      }
      return;
    }
    if(strike&&mode==='wizard'&&p<.23){
      this.wavePreview(x,z,1,true);
      return;
    }
    if(mode==='drill'&&strike&&p<.755){
      const u=clamp((p-.18)/.51);
      for(let i=0;i<6;i++){
        const f=clamp(u-i*.052),r=(1-i*.136)*(.57+.06*sin(35*t+i));
        const bx=a.from.x+(a.aim.x-a.from.x)*f,bz=a.from.z+(a.aim.z-a.from.z)*f;
        d.disk(bx,bz,r,dark,.68);
        d.arc(bx,bz,r,.081,gold,.88);
      }
    }
    const u=sin(yaw),v=cos(yaw);
    if(a.deflected)return;
    if(phase==='hook'&&p<.74||phase==='jab'&&p<.48){
      const hook=phase==='hook',reach=hook?1.07:1.42;
      const r=(hook?1.98:1.2)+heroRadius;
      const cx=x+u*reach,cz=z+v*reach;
      d.disk(cx,cz,r,coral,.31);
      d.arc(cx,cz,r,.148,berry);
      d.arc(cx,cz,r-.04,.08,gold);
      return;
    }
    const sliding=phase==='flat'&&p<.15;
    if(!wind&&!sliding&&!(strike&&((mode==='bonk'&&p<.61)||(mode==='drill'&&p<.755))))return;
    const locked=!wind||a.locked;
    if(mode==='gate')return;
    if(mode==='wizard'){
      this.wavePreview(x,z,p,locked);
      return;
    }
    if(mode==='bonk'||mode==='drill'){
      const bonk=mode==='bonk',impact=bonk?.61:.755;
      const pre=a.wind,flight=(bonk?.72:1.33)*impact;
      const progress=wind?p*a.duration/(a.duration+flight):(pre+min(1,p/impact)*flight)/(pre+flight);
      this.target(a.aim.x,a.aim.z,(bonk?1.98:1.68)+heroRadius,locked,progress,t);
      return;
    }
    if(mode==='jab'||mode==='hook'){
      const jab=mode==='jab',reach=a.length;
      this.target(x+u*reach,z+v*reach,(jab?1.2:1.98)+heroRadius,locked,p,t,a);
      return;
    }
    const g=gate?.saw===a&&!gate.used?gate:null;
    const low=mode==='spin'||mode==='flat',offset=low?0:.51;
    const wall=min((b.w/2-a.r-Math.sign(u)*(x-b.x))/max(abs(u),.001),(b.d/2-a.r-Math.sign(v)*(z-b.z))/max(abs(v),.001));
    const len=g?hypot(x-g.entrance.x,z-g.entrance.z):min(a.length,wall+offset);
    this.lane(x+u*offset,z+v*offset,yaw,max(0,len-offset),heroRadius+(low?1.65:1.02),locked,sliding?1:p,t);
  }
  get singerCount(){
    return this.choir.count+this.trio.filter(m=>m.visible).length;
  }
  performTrio(t,bow,echo){
    for(let i=0;i<3;i++){
      const m=this.trio[i],x=(i-1)*3,side=i===2?1:-1;
      const hop=this.reduce?0:max(0,sin(t*111/60*2*PI-x*.53))**3;
      const u=echo?.phase==='cue'?clamp((t-echo.at)*ECHO.beats/ECHO.cue-i):0;
      const sing=this.reduce?0:sin(PI*u);
      m.visible=true;
      m.scale.setScalar(bow?.84:.54+.15*sing);
      if(bow){
        m.position.set(x*1.37-.18,1.87+hop*.37,-3.86);
        m.rotation.set(-.24,-x*.046,-.17+.34*hop);
        if(!this.reduce&&t<.58){
          // One spark from each singer on the three notes before the chime.
          const p=clamp((t-i*.108)/.324),arc=sin(p*PI);
          m.scale.setScalar(.84+.13*arc);
          if(p>0&&p<1){
            const cx=m.position.x*(1-p)+1.6*p,cy=1.82+.66*arc,cz=-3.62+6.58*p;
            const color=voiceColors[stageOrder[i]];
            this.floor.fleck(cx,cy,cz,PI/4,.55*arc,.55*arc,dark);
            this.floor.fleck(cx,cy,cz,PI/4,.42*arc,.42*arc,color);
            this.floor.fleck(cx,cy,cz,0,.1*arc,.33*arc,cream);
          }
        }
      }else{
        m.position.set(side*10.98,1.02+.14*hop+.69*sing,i===1?-1.92:-4.56);
        m.rotation.set(-.46,-side*.47,side*(.09-.17*hop-.32*sing));
      }
      const prize=m.userData.prize;
      prize.visible=!!(this.golden&(1<<stageOrder[i]));
      if(prize.visible){
        // Keep quavers beside the crests, clear of the curtain-call title.
        if(bow)prize.position.set(1.03,.53+.08*hop,.82);
        else prize.position.set(.56,1.31+.14*hop,.35);
        prize.rotation.z=-m.rotation.z-.13;
        prize.scale.setScalar(bow?1.04:1.22+.29*sing);
      }
    }
  }
  // The three instruments leave the belfry for their seats. While the
  // camera pulls back, the arena is still in island coordinates.
  seatTrio(f){
    this.performTrio(f.time,false);
    for(const [i,m] of this.trio.entries()){
      const p=this.reduce?1:ease((f.approach-.09-.018*i)/.34);
      const u=1-p,hop=sin(p*PI),start=niches[stageOrder[i]];
      m.position.x+=u*(start-m.position.x);
      m.position.y+=u*(3.27-m.position.y)+hop*(i===1?2.18:.74);
      m.position.z+=f.entering.z+u*(-11.43-m.position.z)+1.46*hop;
      m.rotation.z+=hop*(i===2?-.45:.45);
      m.scale.multiplyScalar(1+u*.49);
    }
  }
  audience(count,t,short,echo){
    if(short){this.choir.count=0;this.performTrio(t,false,echo);return}
    for(const bell of this.trio)bell.visible=false;
    // Two seats per row. Fill the quiet back rows first and keep all
    // twenty-four singers in one draw, even during the last chorus.
    this.choir.count=count;
    if(!count)return;
    for(let i=0;i<count;i++){
      const side=i%2?1:-1,j=Math.floor(i/4),slot=i%4<2?-.43:.43;
      const beat=this.reduce?0:max(0,sin(t*PI*2*111/60-.41*j))**4;
      pose.position.set(side*10.76,.82+.12*beat,j*2-5+slot);
      pose.rotation.set(-.48,-side*.42,side*(.09-.12*beat));
      pose.scale.setScalar(.384);
      pose.updateMatrix();
      this.choir.setMatrixAt(i,pose.matrix);
    }
    this.choir.instanceMatrix.needsUpdate=true;
  }
  // The singers count from left to right. The three colored segments
  // stay at the real launch point even if Pip pushes the Bruiser away.
  echoMarks(e,t){
    if(!Number.isFinite(e.x)||!Number.isFinite(e.z))return;
    const d=this.floor,arc=2*PI/3;
    const age=t-e.at,rise=e.phase==='ring';
    const charge=e.phase==='cue'?clamp(age/ECHO.cue):0;
    const r=rise?e.wave.r-.215:1.59+.57*(1-charge);
    for(let j=0;j<3;j++){
      const offset=j*arc-arc*1.5+.049;
      const color=voiceColors[stageOrder[j]];
      if(rise){
        // The three notes leave a band of short piano keys inside
        // the moving wave. Its outside edge is still the collision line.
        if(r>.54){
          const n=1+2*min(10,Math.floor(1.9*r));
          for(let i=0;i<n;i++){
            const a=offset+(i+.5)*(arc-.098)/n;
            const length=min(.64,r-.5)*(.56+.44*sin(i*1.713)**2);
            const mid=r-.21-length*.5,w=(arc-.098)*mid/n*.76;
            const x=e.x+sin(a)*mid,z=e.z+cos(a)*mid;
            d.strip(x,z,w+.062,length+.08,a,dark);
            d.strip(x,z,w,length,a,i%4?color:cream);
          }
        }
        continue;
      }
      const on=e.beat>j;
      d.arc(e.x,e.z,r,.265,dark,.94,offset,arc-.098);
      d.arc(e.x,e.z,r-.055,.149,on?color:cream,on?1:.45,offset+.035,arc-.168);
      if(!on)continue;
      const pulse=this.reduce?0:sin(PI*clamp(charge*3-j));
      // Float above a standing Pip's raised glove in both cameras.
      const x=e.x+(e.x>0?-3.55:3.55)+(j-1)*.82,z=min(5.6,e.z+1.43),y=2.96+.41*pulse;
      for(const pad of [.095,0]){
        const ink=pad?dark:color;
        d.fleck(x,y,z,-.42,.41+pad,.298+pad,ink);
        d.fleck(x+.158,y+.237,z-.193,.06,.116+pad,.67+pad,ink);
        d.fleck(x+.265,y+.443,z-.364,1.88,.156+pad,.305+pad,ink);
      }
    }
  }
  battle(f,dt,close){
    this.effects(dt,f);
    const h=f.hero,t=f.time;
    // Only after the last live hit, let the near rail kick the Bruiser's
    // pieces back onto the stage. The same point anchors the crown split.
    const lead=f.crownDuel;
    const finale=lead?.phase==='die'&&!this.reduce;
    const rebound=finale?ease((lead.p-.079)/.498):0;
    const leadX=finale?lead.x+(clamp(lead.x,-5.22,5.22)-lead.x)*rebound:0;
    const leadZ=finale?lead.z+(clamp(lead.z,-2.16,2.16)-lead.z)*rebound:0;
    this.camera=f.city?this.town.follow(f,dt,close,this.reduce):close?this.perspective:this.cam;
    const c=this.camera;
    const jitter=this.shake*sin(t*427);
    if(f.city){
      if(f.compact)this.floor.shadows(f);
      if(!close){c.position.x+=jitter;c.position.y+=this.shake}
      this.town.warnings(this.floor,f);
    }else if(close){
      // Frame both ends of the shot without ever rotating the player's axes.
      // The opening jump starts outside targeting range. Frame the pair
      // from takeoff so the close view can follow the whole landing.
      const a=lead||f.targetFoe||f.foes.find(a=>a.phase==='die')||h;
      const lift=lead?.phase==='enter'?1-ease((lead.p-.5)/.31):
        lead?.phase==='conduct'?ease(lead.y/1.1):0;
      const x=(h.x+(finale?leadX:a.x))*.5,z=(h.z+(finale?leadZ:a.z))*.5;
      const span=max(1,(abs(h.x-a.x)+5)/13,(abs(h.z-a.z)+5)/9)+.21*lift;
      const focus=this.focus??={x,z,span};
      const chase=this.reduce?1:1-Math.exp(-dt*8);
      focus.x+=(x-focus.x)*chase;focus.z+=(z-focus.z)*chase;
      focus.span+=(span-focus.span)*chase;
      // A target swap must never pan Pip off screen.
      focus.x=clamp(focus.x,h.x-4*focus.span,h.x+4*focus.span);
      focus.z=clamp(focus.z,h.z-3.4*focus.span,h.z+3.4*focus.span);
      c.position.set(focus.x+jitter,1.08+6.75*focus.span+this.shake,focus.z+8.8*focus.span);
      c.lookAt(focus.x,1.08,focus.z);
    }else{
      // Reserve headroom before the leap. This depends on simulation progress
      // rather than frame rate, and never follows routine ground movement.
      let lift=0;
      for(const a of f.foes){
        if(a.phase==='die'&&a.kind==='bruiser'){
          lift=max(lift,ease(a.p/.24)*(1-ease((a.p-.55)/.37)));
        }else if(a.phase==='enter'&&a.kind==='bruiser'){
          lift=max(lift,ease(a.p/.25)*ease((.79-a.p)/.34));
        }else if(a.kind==='bonk'&&(a.phase==='wind'||a.phase==='strike')){
          const height=a.phase==='wind'?ease((a.p-.17)/.64):ease((1-a.p)/.57);
          lift=max(lift,height*ease((-min(a.from.z,a.aim.z)-1.05)/3.1));
        }else if(a.kind==='drill'&&a.phase==='strike'){
          lift=max(lift,.46*ease((a.p-.2)/.47)*ease((1-a.p)/.16)*ease((-a.aim.z-2)/2));
        }
      }
      // Avoid snapping back to ground level if a bank interrupts the leap.
      const elapsed=max(0,t-this.lastFrameTime);
      this.lastFrameTime=t;
      lift=this.lift=this.reduce?1:max(lift,this.lift-2.5*elapsed);
      // Dollies use simulation time. Hold on the first bounce, then let
      // the organ and the three seats come back in for the last chord.
      const push=finale?ease(lead.p/.395)*(1-ease((lead.p-.67)/.33)):0;
      const span=finale?abs(h.x-leadX):0;
      const room=1-ease((span-6)/8);
      c.zoom=.978-.046*lift+.285*push*room;
      const pan=finale?clamp(.56*leadX+.44*h.x,-3.9,3.9)*push*room:0;
      const offset=.73+1.22*lift-(finale?.34*push*leadZ:0);
      c.updateProjectionMatrix();
      c.position.set(pan+jitter,19+offset+this.shake,24);c.lookAt(pan+jitter,.41+offset,0);
    }
    const gate=f.gate,d=this.floor;
    const fury=f.foes.some(a=>a.hp&&a.enraged);
    if(this.lamps){
      const pulse=this.reduce?.5:(1+sin(t*5))*.5;
      this.lamps.color.setRGB(1,fury?.15+.23*pulse:1,fury?.09:1);
    }
    // Lay tracking marks beneath committed lanes, and impact zones on top.
    for(const a of f.foes)if(a.hp&&(a.phase==='enter'||a.phase==='wind'&&!a.locked))this.telegraph(a,t,gate,h.r);
    for(const a of f.foes){
      if(!a.hp||a.phase==='enter'||a.phase==='wind'&&!a.locked)continue;
      if(a.kind!=='drill'&&a.kind!=='bonk')this.telegraph(a,t,gate,h.r);
    }
    for(const a of f.foes)if(a.hp&&(a.kind==='drill'||a.kind==='bonk')&&
      (a.phase==='strike'||a.phase==='wind'&&a.locked))this.telegraph(a,t,gate,h.r);
    if(gate){
      const start=gate.exit,end=gate.wizard;
      const yaw=Math.atan2(end.x-start.x,end.z-start.z);
      const dist=hypot(end.x-start.x,end.z-start.z);
      for(let k=1.3;k<dist;k+=.85)
        d.arrow(start.x+sin(yaw)*k,start.z+cos(yaw)*k,yaw,.64,violet,.85);
      for(const [b,side] of [[gate.entrance,1],[gate.exit,-1]]){
        const r=1.18+.06*sin(14*t);
        d.disk(b.x,b.z,r,violet,.95);
        d.arc(b.x,b.z,r,.145,side===1?mint:gold);
        for(let i=0;i<4;i++){
          const theta=i*PI/2+side*t*2.35;
          d.arrow(b.x+.67*sin(theta),b.z+.67*cos(theta),theta+(side===1?PI:0),.49,cream);
        }
      }
    }
    for(const a of f.foes){
      if(a.phase==='die'&&a.p>=1)continue;
      if(f.city)d.surface(a.zone,f.height);
      const exposed=a.hp>0&&(a.phase==='recover'||a.phase==='stun'||a.deflected);
      if(exposed){
        const r=a.r+.51;
        // During the count the three wedges already locate the source.
        // Keep the damaging front visually separate from the Open ring.
        if(a!==lead||!f.crownEcho){
          d.arc(a.x,a.z,r,.2,emerald,.89);
          d.arc(a.x,a.z,r-.038,.12,mint,1,PI,2*PI*(1-a.p));
        }
        if((a.phase==='stun'||a.deflected)&&!(t-a.duetAt<.42)){
          // An inked pair of sparks rotates over a broken guard. Keep the
          // incoming attack paint on any other opponent that is still live.
          const spin=this.reduce?.5:t*8;
          for(const side of [-1,1]){
            // Orbit the small rigs. On the Bruiser the eyes are the
            // reaction, so frame his temples without crossing his face.
            const big=a.kind==='bruiser';
            const x=a.x+side*(big?1.27+.122*cos(spin):.87*cos(spin));
            const z=a.z+(big?.24:side*.56*sin(spin));
            const y=(a.level||0)+a.y+(big?3.61+side*.14*sin(spin):2.84);
            for(const ink of [true,false]){
              const c=ink?dark:mint,pad=ink?.105:0;
              d.fleck(x,y,z,.18,.14+pad,.54+pad,c);
              d.fleck(x,y,z,.18,.42+pad,.14+pad,c);
            }
          }
        }
      }else if(a.enraged&&a.hp&&!f.crownEcho){
        for(let i=0;i<8;i++){
          const angle=i*PI/4+t*.84;
          d.arc(a.x,a.z,1.57,.22,coral,.98,angle,.53);
          d.arc(a.x,a.z,1.48,.08,gold,.92,angle,.39);
        }
      }
      // The solo sweep can hit Pip only once. Its cuffs still block stray
      // shots after a slip, but the floor is safe until the next attack.
      const spent=a===lead&&(a.phase==='spin'||a.phase==='flat')&&a.contacts.has(h);
      const sweep=!spent&&!a.deflected&&(a.phase==='spin'||(a.phase==='flat'&&a.p>=.15&&a.p<.85));
      if(a===lead&&a.phase==='wind'&&a.mode==='spin'&&a.locked)
        spinArrows(d,a,1.65+h.r,this.reduce);
      if(sweep){
        const r=1.65+h.r;
        if(a===lead&&a.phase==='spin'){
          this.crownSpin(a,r,t,f.crownEcho?.phase==='spin'?f.crownEcho:null);
        }else{
          d.disk(a.x,a.z,r,coral,.33);
          d.arc(a.x,a.z,r,.2,berry);
          d.arc(a.x,a.z,r-.043,.11,gold);
          for(let j=0;j<4;j++)d.arc(a.x,a.z,r-.19,.095,cream,.97,j*PI/2+t*9,.87);
        }
      }
      if(sweep||(a.phase==='strike'&&['kick','saw','mimic'].includes(a.mode)))this.wake(a,gold,.86);
      // Wake the sentry rig a little before the 11.5-unit trigger.
      // Its resting silhouette is a single batch across the beach.
      const standby=f.compact&&a.dormant&&a.hp>0&&hypot(a.x-h.x,a.z-h.z)>(a.kind==='pincer'?12.4:18);
      const guarded=a===f.crownDuel&&f.crownGuard;
      const bow=finale&&a===lead;
      const conduct=a===lead&&a.phase==='conduct'&&f.backbeat;
      const echo=conduct?clamp((t-conduct.at)/BAR.lead,0,1.24):
        a===lead&&a.phase==='recover'&&t-a.echoAt<=ECHO.cue+ECHO.rest?(t-a.echoAt)/ECHO.cue:-1;
      const turn=conduct||echo<0?0:ease(echo/.29)*(1-ease((echo-1.01)/.23));
      const yaw=turn?a.yaw-turn*Math.atan2(sin(a.yaw),cos(a.yaw)):a.yaw;
      const duetAge=a===lead&&a.hp&&t-a.duetAt<.42?t-a.duetAt:Infinity;
      this.actor(a.kind,bow?leadX:a.x,bow?leadZ:a.z,a.y+(a.level||0),yaw,1,
        {...a,time:t,yaw,standby,guarded,crown:a===lead,echo,duetAge,reduce:this.reduce,flash:a.flash*12});
      if(a.kind==='bruiser'&&!spent)gloveSweep(d,a,this.actors[a.rigKey||a.kind].root,this.camera,path,this.reduce,a===lead);
    }
    if(f.city)d.surface(f.surface,f.height);
    if(f.backbeat){
      if(!this.roll)this.scene.add(this.roll=makeRoll());
      drawRoll(this.roll,d,f.backbeat,t,this.reduce);
    }
    // The next three notes take over the end of the lane only after the
    // sweep no longer threatens Pip. Never paint over its active rail.
    if(f.crownEcho&&(f.crownEcho.phase!=='spin'||lead.contacts.has(h)))
      this.echoMarks(f.crownEcho,t);
    for(const w of f.rings){
      if(w.passed){
        if(!this.spentWaves.has(w))this.spentWaves.set(w,t);
        const alpha=1-(t-this.spentWaves.get(w))/.18;
        if(alpha>0)for(let i=0;i<24;i++)
          d.arc(w.x,w.z,w.r,.12,mint,.6*alpha,i*PI/12,.13*alpha);
        continue;
      }
      if(w.echo){
        const r=w.r+.28;
        d.arc(w.x,w.z,r,.67,dark);
        d.arc(w.x,w.z,r-.064,.52,0xff2450);
        d.arc(w.x,w.z,r-.105,.103,cream,1,0,2*PI,.128);
        if(r>1)for(let j=0;j<9;j++){
          const a=j*2*PI/9,x=w.x+sin(a)*(r-.36),z=w.z+cos(a)*(r-.36);
          d.arrow(x,z,a,.78,berry);
          d.arrow(x,z,a,.61,cream);
        }
        continue;
      }
      d.arc(w.x,w.z,w.r+.28,.5,berry,.9);
      d.arc(w.x,w.z,w.r+.21,.34,coral);
      d.arc(w.x,w.z,w.r+.14,.14,gold);
      d.arc(w.x,w.z,w.r+.09,.08,cream,1,0,2*PI,.135);
    }
    if(!h.hp){
      const p=clamp((f.powerDown||0)/.91),fall=clamp((p-.06)/.51);
      const turn=1-ease((p-.04)/.42),yaw=Math.atan2(sin(h.yaw),cos(h.yaw))*turn;
      const y=(1-ease(p/.48))*h.y+(this.reduce?0:.82*sin(PI*fall));
      this.actor('hero',h.x,h.z,y,yaw,1.08,{phase:'powerdown',time:t+p,p,yaw,flash:1-ease(p/.18)});
      for(const m of this.outlineMeshes)m.visible=true;
      const ring=clamp((p-.57)/.31);
      if(ring){
        d.arc(h.x,h.z,.76+1.66*ring,.16,mint,1-ring);
        for(const s of [-1,1])d.disk(h.x+s*1.74,h.z+.47,.38,dark,.32);
      }
      return;
    }
    if(h.launch)this.slipstream(h,t);
    if(f.pulse?.bell){
      const wave=f.pulse,age=t-wave.at;
      const r=min(4.6,prismRadius(age)),a=1-ease((age-.11)/.08);
      d.arc(wave.x,wave.z,r,.28,emerald,a);
      d.arc(wave.x,wave.z,r-.06,.14,mint,a);
      for(let i=0;i<6;i++)
        d.arc(wave.x,wave.z,r-.43,.093,cream,a,i*PI/3,.73);
    }
    const aim=f.targetFoe;
    if(aim?.hp&&aim.y>=-.35&&!f.crownEcho&&!f.lesson?.label){
      // Two open brackets, never a second complete danger ring.
      const r=aim.r+.33+.05*sin(t*7);
      for(const side of [-1,1]){
        const angle=side*PI/2-.51;
        d.arc(aim.x,aim.z,r,.24,dark,1,angle,1.02);
        d.arc(aim.x,aim.z,r-.058,.124,h.riposte?gold:mint,1,angle+.056,.908);
      }
    }
    // The lock and hand launch use the true aim. Let the body take the
    // short way round when a dash swaps the closest enemy behind Pip.
    const age=h.launch?t-h.launch.time:1;
    if(this.facing===null||age>.34||this.reduce||h.phase==='fire'||!dt)this.facing=h.yaw;
    else{
      const turn=h.yaw-this.facing;
      this.facing+=Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-dt*33));
    }
    this.actor('hero',h.x,h.z,h.y,this.facing,1.08,{...h,time:t,yaw:this.facing,flash:h.flash*8+(h.inv>.2&&sin(t*42)>.2?.51:0)});
    // Most frames need no extra player passes. Only draw the stencil overlays
    // when a foreground opponent could cover the hero, or the camera is close.
    const scenery=f.city&&(!f.compact||f.surface.type!=='court'||f.approach||f.fall||
      f.nearby.some(m=>m.z>h.z-2.8&&m.z<h.z+10&&
        (m.kind==='rail'||m.kind==='crown'||abs(m.x-h.x)<m.r+2.4))||
      this.town.nearSingers.some(m=>abs(m.position.x-h.x)<2&&abs(m.position.z-h.z)<3));
    const mayCover=scenery||close||this.blades.count>0||this.diamonds.count>0||this.rockets.count>0||
      f.foes.some(a=>a.y>-.6&&abs(a.x-h.x)<3.55&&a.z>h.z-(f.city?2.7:1.95)&&a.z<h.z+(f.city?7.1:5.5));
    // During the catch, stencil a crisp silhouette even against pale panes.
    const caught=t-h.catchAt<.29;
    const inCrowd=caught||f.foes.some(a=>a.hp&&!a.dormant&&abs(a.x-h.x)<2.6&&a.z>h.z-1.45&&a.z<h.z+3.35);
    const foreground=mayCover&&inCrowd&&!f.fall&&h.y>=0;
    if(foreground)this.pipDepth.value=c.isPerspectiveCamera?.016:.153;
    this.playerRim.depthFunc=inCrowd?T.AlwaysDepth:T.GreaterDepth;
    this.playerRim.color.setHex(inCrowd?0x12152e:mint);
    for(const m of this.outlineMeshes)m.visible=(mayCover||caught)&&(!foreground||m.material===this.playerRim);
    this.volley(f.hands);
    if(h.y<0)return;
    this.guard(h,t);
    d.arc(h.x,h.z,.87,.21,emerald);
    d.arc(h.x,h.z,.82,.106,0xffffff);
    const due=catchIn(f);
    if(h.riposte>0&&!f.relay){
      // The ring measures how long the duet can be held.
      for(let i=0;i<h.chord;i++){
        const x=h.x+(i-(h.chord-1)/2)*.39;
        d.strip(x,h.z+.96,.37,.37,PI/4,dark,1,.08);
        d.strip(x,h.z+.96,.24,.24,PI/4,spectrum[i*3],1,.085);
      }
      const left=clamp(h.riposte/(h.riposteSpan||RIPOSTE));
      d.arc(h.x,h.z,1.06,.205,dark,.97);
      d.arc(h.x,h.z,1.018,.122,gold,1,PI,2*PI*left);
      if(due>.42)for(const side of [-1,1]){
        const x=h.x+side*1.18;
        d.arrow(x,h.z,-PI,.54,dark);
        d.arrow(x,h.z,-PI,.39,gold);
        d.arrow(x,h.z+.27,-PI,.54,dark);
        d.arrow(x,h.z+.27,-PI,.39,gold);
      }
    }else if(h.counter>0){
      d.arc(h.x,h.z,1,.15,emerald,.93);
      d.arc(h.x,h.z,.978,.105,gold,1,PI,2*PI*clamp(h.counter/1.65));
    }
    const px=h.x+sin(h.yaw)*.95,pz=h.z+cos(h.yaw)*.95;
    d.arrow(px,pz,h.yaw,.75,emerald);
    d.arrow(px,pz,h.yaw,.51,mint);
  }
  guard(h,t){
    const prism=this.prism,u=prism.material.uniforms;
    if(!posePrism(prism,h,t,this.reduce))return;
    const age=u.age.value,success=u.caught.value;
    if(prism.position.y>1.34||age>=1-1e-9)return;
    // The six mint rails burn down over the actual catch window. The shell
    // can keep folding after that, with no active markings under the player.
    const r=success?.88*prism.scale.x:1.19;
    const width=success?1.06*r:1.23*(1-age);
    const alpha=success?u.opacity.value:.95;
    for(let j=0;j<6;j++){
      const a=j*PI/3+prism.rotation.y;
      const x=prism.position.x+r*sin(a),z=prism.position.z+r*cos(a);
      this.floor.strip(x,z,width,success?.28:.17,a,success?spectrum[j]:emerald,alpha);
      this.floor.strip(x,z,width,.1,a,success?cream:mint,alpha);
    }
  }
  slipstream(h,t){
    const start=h.launch,age=t-start.time,{trail,duration}=start;
    if(this.reduce||age>duration+.139||h.phase==='stun'||trail.length<2)return;
    const d=this.floor,last=trail.length-1;
    const level=this.streetHeight;
    const fade=1-ease((age-duration*.69)/.18);
    const lift=ease(age/.047);
    const first=last*ease((age-.064)/(duration+.063));
    this.camera.getWorldDirection(cameraDir);
    // The ribbons follow the sampled path including its height on bridges.
    // Once the boots plant, the tail runs into that spot, independent of Pip.
    for(let j=-1;j<=1;j++){
      for(let i=0;i<path.length;i++){
        const f=i/(path.length-1),at=first+(last-first)*f;
        const n=min(last-1,Math.floor(at)),a=trail[n],b=trail[n+1],u=at-n;
        const off=j*(.47+.38*sin(f*PI))*fade;
        const y=a.y+(b.y-a.y)*u-level+.82+j*.37+.21*sin(f*PI);
        path[i].set(a.x+(b.x-a.x)*u+off*cos(a.yaw),y,a.z+(b.z-a.z)*u-off*sin(a.yaw));
      }
      const w=fade*lift*(j?.84:1);
      d.streak(cameraDir,.297*w,dark,.77*fade,true);
      d.streak(cameraDir,.231*w,start.prism?spectrum[2+j*2]:mint,fade,true);
      d.streak(cameraDir,.093*w,cream,fade,true);
    }
    // Paired skate marks fan out at takeoff. They sit below the shield and
    // never borrow the circular language of a hit warning.
    const spark=1-ease(age/.175),at=trail[0],a=start.yaw;
    if(spark>0&&at.y-level<.48)for(const side of [-1,1]){
      const angle=a+side*.36,r=.12+1.03*(1-spark);
      const x=at.x+side*.34*cos(a)-r*sin(angle),z=at.z-side*.34*sin(a)-r*cos(angle);
      d.strip(x,z,.21*spark,1.32*spark,angle,emerald,spark);
      d.strip(x,z,.092*spark,1.13*spark,angle,cream,spark);
    }
  }
  volley(hands){
    this.camera.getWorldDirection(cameraDir);
    for(let j=0;j<hands.length;j++){
      const b=hands[j],model=this.hands[j],d=this.floor;
      if(b.phase==='dock')continue;
      const out=b.phase==='out',s=b.power?1.34:out?1.06:.92;
      const reach=min(b.age*25,out?2.36:1.54),u=sin(b.yaw),v=cos(b.yaw);
      model.visible=true;
      model.position.set(b.x,b.y,b.z);
      model.rotation.set(0,b.yaw,b.side*(out?.18:.56)*sin(16*b.age),'YXZ');
      model.scale.set(s,s,s*(1+.39*(1-ease(b.age/.105))));
      d.disk(b.x,b.z,.39*s,emerald,.3,.75);
      if(reach<.04)continue;
      // The returning hand winds a fine coil. A charged pair leaves two
      // contrasting ribbons so its route stays legible across a red warning.
      for(let i=0;i<path.length;i++){
        const f=1-i/(path.length-1),q=f*reach;
        const amplitude=(out?.054:.132)*sin(PI*f),a=q*11-b.age*26;
        const bend=amplitude*sin(a);
        path[i].set(b.x-u*q+v*bend,b.y+amplitude*cos(a),b.z-v*q-u*bend);
      }
      d.streak(cameraDir,.28*s,out?dark:emerald,.85);
      d.streak(cameraDir,.218*s,b.power?j?0xff80df:gold:mint,.99);
      d.streak(cameraDir,.092*s,0xffffff,.95);
    }
  }
  wake(a,color,width,yaw=a.yaw){
    const d=this.floor,u=sin(yaw),v=cos(yaw);
    for(let i=-1;i<=1;i++){
      const length=min(1,a.p*7)*(i===0?2.26:1.64);
      const x=a.x+i*width*v,z=a.z-i*width*u;
      d.strip(x-u*length*.5,z-v*length*.5,.17,length,yaw,color,.72);
      d.strip(x-u*length*.49,z-v*length*.49,.074,length*.92,yaw,cream,.91);
    }
  }
  screen(x,y,z){
    v.set(x,y,z).project(this.camera);
    return [(1+v.x)*800,(1-v.y)*500];
  }

  // Project only visible parts, so an invisible extended limb cannot push the
  // bar into the HUD. Use the same rectangles to keep text clear of the hero.
  box(actor){return this.meshBox(this.actors[actor.rigKey||actor.kind].root)}
  meshBox(root){
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    root.traverseVisible(o=>{
      if(!o.isMesh||o.material.depthFunc===T.GreaterDepth)return;
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      bounds.copy(o.geometry.boundingBox);
      for(let i=0;i<8;i++){
        v.set((i&1?bounds.max:bounds.min).x,(i&2?bounds.max:bounds.min).y,
          (i&4?bounds.max:bounds.min).z).applyMatrix4(o.matrixWorld).project(this.camera);
        const x=(1+v.x)*800,y=(1-v.y)*500;
        left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y);
      }
    });
    return {left,right,top,bottom};
  }
  indicator(x,y,danger){
    const c=this.ctx,dx=x-800,dy=y-500;
    const k=min(756/max(1,abs(dx)),350/max(1,abs(dy)));
    c.save();
    c.translate(800+dx*k,500+dy*k);
    c.rotate(Math.atan2(dy,dx));
    c.beginPath();c.moveTo(20,0);c.lineTo(-13,-16);c.lineTo(-8,0);c.lineTo(-13,16);c.closePath();
    c.fillStyle=danger?'#ff6033':'#ffde45';c.strokeStyle='#251437';c.lineWidth=10;
    c.stroke();c.fill();c.restore();
  }
  labels(f){
    const c=this.ctx;
    if(this.red){c.fillStyle='rgba(255, 40, 20,'+this.red*.7+')';c.fillRect(0,0,1600,1000)}
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    const busy=[this.box(f.hero)];
    if(f.compact){
      // The minimap is drawn after this pass. Reserve the note and its
      // singer too, especially when a catch unlocks a bell directly above Pip.
      busy.push({left:26,top:95,right:213,bottom:302});
      for(const singer of this.town.nearSingers)busy.push(this.meshBox(singer));
    }
    const free=(x,y,w,h)=>!busy.some(b=>x+w>b.left-7&&x-w<b.right+7&&y+h>b.top-7&&y-h<b.bottom+7);
    const reserve=(x,y,w,h)=>busy.push({left:x-w,right:x+w,top:y-h,bottom:y+h});
    // Project from the same foot ring as the guard. Draw just the two
    // diamonds above the world so a foreground claw cannot swallow one.
    const h=f.hero,due=catchIn(f);
    if(h.hp&&h.y>=0&&due<.42&&!h.parry&&h.phase!=='dash'&&h.phase!=='stun'){
      const [cx,cy]=this.screen(h.x,.093,h.z);
      if(f.lesson?.label){
        const y=min(850,cy+156);
        const w=drawCatchCue(c,f.lesson,cx,y,this.reduce);
        reserve(cx,y,w,39);
      }
      drawCatchDiamonds(this,h,cx,due,reserve);
    }
    const bars=[];
    for(const a of f.foes){
      if(!a.hp||a.dormant||a.y<-.35)continue;
      if(a.phase==='strike'&&a.kind==='bunker'){
        for(const b of a.blades){
          if(b.blocked)continue;
          const [x,y]=this.screen(b.x,1.06,b.z);
          const close=this.camera===this.perspective;
          const goal=b.returning||a.p>=.45?b.from:b.to;
          if(close&&(x<0||x>1600||y>950||y<60)&&
             (goal.x-b.x)*(f.hero.x-b.x)+(goal.z-b.z)*(f.hero.z-b.z)>0)
            this.indicator(x,y,true);
          reserve(x,y,close?104:70,close?114:74);
        }
      }
      if(a.phase==='strike'&&(a.kind==='vault'||a.kind==='walker')){
        for(const b of a.shots){
          if(b.launched&&!b.landed)reserve(...this.screen(b.x,b.y+(a.level||0),b.z),34,41);
        }
      }
      const [rawX,rawY]=this.screen(a.x,this.actors[a.rigKey||a.kind].root.position.y+1,a.z);
      if((f.city||this.camera===this.perspective)&&(rawX<0||rawX>1600||rawY>950||rawY<60)){
        this.indicator(rawX,rawY,!['enter','idle','recover','stun'].includes(a.phase));
        continue;
      }
      const box=this.box(a);
      if(!Number.isFinite(box.top))continue;
      busy.push(box);
      if(a.kind!=='bruiser'&&a.phase!=='enter')bars.push({a,box,rawX});
    }
    for(const {a,box,rawX} of bars){
      const w=f.compact?98:clamp(a.max*11,72,121),x=clamp(rawX,85,1515);
      const y=[box.top-18,box.bottom+18,box.top-42].find(y=>y>=98&&y<=867&&free(x,y,w/2+4,8));
      if(y===undefined)continue;
      const locked=a===f.targetFoe;
      reserve(x,y,w/2+(locked?23:4),10);
      if(locked){
        c.fillStyle=f.hero.riposte?'#fff880':'#63ffea';
        c.strokeStyle='#251437';c.lineWidth=7;
        for(const side of [-1,1]){
          const edge=x+side*(w/2+7);
          c.beginPath();c.moveTo(edge,y);c.lineTo(edge+side*14,y-10);c.lineTo(edge+side*14,y+10);
          c.closePath();c.stroke();c.fill();
        }
      }
      if(f.compact){
        // Solid quarters stay legible against sky, ice and the fire trail.
        // A sliver of health still has its exact proportional width.
        const left=Math.round(x-w/2),top=Math.round(y)-4;
        c.fillStyle='#141830';c.fillRect(left-4,top-4,w+8,16);
        c.fillStyle='#493953';c.fillRect(left,top,w,8);
        c.fillStyle=['stun','recover'].includes(a.phase)?'#78ffda':'#ffda58';
        c.fillRect(left,top,w*a.hp/a.max,8);
        c.fillStyle='#141830';
        for(let i=1;i<4;i++)c.fillRect(left+Math.round(i*w/4)-1,top,2,8);
        continue;
      }
      c.fillStyle='#251437';c.fillRect(x-w/2-4,y-8,w+8,16);
      c.fillStyle=['stun','recover'].includes(a.phase)?'#78ffda':'#ffdc3b';
      const step=w/a.max;
      for(let i=0;i<a.hp;i++)c.fillRect(x-w/2+i*step,y-4,step-1.7,8);
    }
    // Placement of the remaining enemies' health bars takes priority. Keep
    // floating KO text away from the face at the crest of its last bounce.
    if(this.texts.length)for(const a of f.foes){
      if(a.phase==='die'&&a.p<.83)busy.push(this.box(a));
    }
    if(f.compact)this.town.rescueTag(this,free,reserve);
    for(const e of this.texts){
      const [sx,sy]=this.screen(e.x,2.44,e.z);
      if(sx<-80||sx>1680||sy>1100)continue;
      c.font='italic 1000 44px Arial Black, sans-serif';
      const w=c.measureText(e.label).width/2+13,h=35+.09*w;
      const x=clamp(sx,w+28,1572-w);
      const y=clamp(sy-120-112*(e.duration-e.time),110+h,848-h);
      const options=[[x,y],[x,y-80],[x,y-160],[sx-w-117,y+46],[sx+w+117,y+46],[x,sy+224]];
      if(f.crownDuel&&e.label==='SLIP!'){
        const hero=busy[0],mid=(hero.top+hero.bottom)/2;
        options.push([hero.left-20-w,mid],[hero.right+20+w,mid]);
      }
      const spot=options.find(([px,py])=>px>w+12&&px<1588-w&&py>94+h&&py<866-h&&free(px,py,w,h));
      if(!spot)continue;
      reserve(...spot,w,h);
      c.save();
      c.translate(...spot);c.rotate(-.09);c.globalAlpha=min(1,e.time*6);
      c.lineWidth=11;c.strokeStyle='#251437';c.strokeText(e.label,0,0);
      c.fillStyle=e.color;c.fillText(e.label,0,0);c.restore();
    }
  }
  render(t,dt,f,practice,close){
    this.floor.reset();
    if(this.roll)this.roll.visible=false;
    this.blades.count=this.diamonds.count=0;
    this.rockets.count=this.plumes.count=0;
    for(const {root} of Object.values(this.actors))root.visible=false;
    const inCity=f?.city||f?.stop;
    this.isles=!!f?.compact;
    this.floor.mesh.material.clippingPlanes=f?.city?null:this.floor.planes;
    this.streetHeight=f?.height||0;
    this.floor.surface(f?.city?f.surface:null,this.streetHeight);
    const title=!f&&!practice;
    if(title&&!this.theatre)this.scene.add(this.theatre=makeOverture());
    if(this.theatre)this.theatre.visible=title;
    this.room.visible=!inCity&&!title;
    if(inCity){
      const town=this.town??=new CityView(this.scene);
      town.root.visible=true;
      town.update(f,f.city&&close,this.reduce);
      this.scene.background.copy(town.fog.color);
      this.scene.fog=town.fog;
    }else if(this.town){
      this.town.root.visible=false;
      this.scene.background.setHex(0x261e39);
      this.scene.fog=null;
    }
    if(f)this.audience(f.stop&&!f.relay?f.voices:0,f.time,f.short&&!f.city,f.crownEcho);
    if(f?.compact&&f.approach>=.09)this.seatTrio(f);
    this.relay.update(f?.relay||null,f?.time||0);
    this.prism.visible=this.hands[0].visible=this.hands[1].visible=false;
    if(f)this.battle(f,dt,close&&!f.relay);
    else this.menu(t,practice);
    this.floor.flush();
    if(this.blades.count)this.blades.instanceMatrix.needsUpdate=true;
    if(this.diamonds.count)this.diamonds.instanceMatrix.needsUpdate=true;
    if(this.rockets.count){
      this.rockets.instanceMatrix.needsUpdate=true;
      this.plumes.instanceMatrix.needsUpdate=true;
    }
    this.renderer.render(this.scene,this.camera);
    this.ctx.clearRect(0,0,1600,1000);
    if(f&&(!f.city||!close))this.labels(f);
    if(f?.city)this.town.labels(this,f,close);
  }
}
