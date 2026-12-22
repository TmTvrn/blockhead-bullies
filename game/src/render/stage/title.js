// The title: Pip squares up in front of three bullies on the first lawn of
// Spring Valley. Its frame is built around the interface. Everything that
// matters sits in the 16:10 box the menu is laid out in, between the logo and
// the Play button, and other screen shapes only see more valley around it.
import * as T from 'three';
import {ease} from '../../core/math.js';
import {makeActor} from '../cast.js';
import {makePip} from '../rigs/pip.js';
import {makeFinish} from './finish.js';
import {makeLights} from './light.js';
import {makeMarbles} from './props.js';
import {makeScenery} from './scenery.js';
import {makeSky} from './sky.js';
import {makeTerrain} from './terrain.js';

const {sin,cos,PI,min,max,atan,tan,floor}=Math;
const BOX=1.6,FOV=30,EYE=[0,1.8,17.7],LOOK=[0,2.5,0];

const disc=(r,n,sx=1,sz=1)=>Array.from({length:n},(_,i)=>[r*sx*cos(i*2*PI/n),r*sz*sin(i*2*PI/n)]);
const solid=(skin,x,z,top,depth,poly,seed=1)=>({id:'title'+seed,skin,poly,x,z,top,depth,gx:0,gz:0,seed});
const solids=[
  // The lawn climbs behind them, so Pip's pale head sits on green while the
  // bullies' yellow ones stand up against the sky.
  {...solid('lawn',0,-13.5,1.3,8,[[-17,-7],[17,-7],[19,0],[17.5,7],[-17.5,7],[-19,0]],4),gz:-.19},
  solid('lawn',0,1.5,0,9,disc(12,26,1.4,.95),1),
  solid('lawn',-22.5,-24,3.2,7,disc(4.8,14),2),
  solid('lawn',9.5,-52,6.2,6,disc(4.6,14),3)
];
const decor=[
  {kind:'castle',x:59,y:23,z:-177,s:.62,yaw:-.25},
  {kind:'tree',x:-23.9,y:3.2,z:-25,s:1.15,v:0},{kind:'blossom',x:-20.7,y:3.2,z:-23.6,v:1},
  {kind:'cone',x:8,y:6.2,z:-53,s:1.2,v:1},{kind:'pennant',x:11.4,y:6.2,z:-51,v:2},
  {kind:'blossom',x:-14.6,y:0,z:-1.4,s:1.1,v:0},{kind:'tree',x:14.4,y:0,z:-2.2,s:1.1,v:1},
  {kind:'bush',x:-9.2,y:1.1,z:-12.4,v:1},{kind:'bush',x:9.8,y:1.6,z:-15,v:2},
  {kind:'flowers',x:-6.7,y:0,z:4.9},{kind:'flowers',x:6.3,y:0,z:4.9},{kind:'rock',x:10.2,y:0,z:2.2,v:1}
];
// Marbles in the grass, and why everybody is so cross about them.
const beads=[[2.75,3.2],[3.4,2.6],[4.35,3.5],[-6.1,2.6],[-4.75,4.9],[5.7,2.4]];

// A short turn on a shared clock: 0 outside, else seconds since it began.
const cue=(t,every,at,long)=>{const u=(t+every-at)%every;return u<long?u:-1;};

export function makeTitle(renderer,{reduce=false}={}){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(FOV,BOX,.3,900);
  const lights=makeLights(scene,{span:15}),finish=makeFinish(),sky=makeSky(scene);
  const terrain=makeTerrain(solids,finish),scenery=makeScenery(solids,{decor,finish,seed:5,clear:[[[-7,1.5],[7,1.5]]]});
  scene.add(terrain.root,scenery.root);
  const casts=root=>root.traverse(o=>{if(o.isMesh&&o.name!=='face')o.castShadow=o.receiveShadow=true;});

  const cast=[['saw',-6.6,-2.6,.34,1.04],['bruiser',.15,-3.6,-.04,1.2],['bonk',6.1,-2,-.3,1.12],['boing',3.35,-3.4,-.3,1]];
  const [saw,bruiser,bonk,boing]=cast.map(([kind,x,z,yaw,scale])=>{
    const a=makeActor(kind);
    a.root.position.set(x,0,z);a.root.rotation.y=yaw;a.root.scale.setScalar(scale);
    casts(a.root);scene.add(a.root);
    a.state={yaw,reduce,extra:{},time:0,phase:'idle',p:0};
    return a;
  });
  bruiser.state.extra={stage:true,crown:true};

  const pip=makePip();
  casts(pip.root);scene.add(pip.root);
  const far=Infinity;
  const hero={x:-2.88,y:0,z:4.1,yaw:.2,vx:0,vy:0,vz:0,run:0,state:'ground',age:0,air:far,land:far,handup:far,
    clap:far,caught:far,punch:[far,far],charged:0,carry:null,inv:0,stretch:0,groundY:0,crowned:false};
  const mitts=[-1,1].map(side=>({side,phase:'dock',age:0,x:0,y:0,z:0,yaw:0,pitch:0}));

  // His hands are up. The rig only knows that pose with Big Mitts on, so the
  // title sets the two mittens itself, and now and then he throws a one-two.
  const fists=['mittL','mittR'].map(n=>pip.root.getObjectByName(n));
  const wrist=new T.Euler(0,0,0,'YXZ'),turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),hero.yaw);
  function guard(t){
    const u=reduce?-1:cue(t,13,7.7,1);
    fists.forEach((m,i)=>{
      const d=i*2-1,k=u-.34*i,jab=k>0&&k<.3?sin(PI*(k/.3)**.6):0,bob=.035*sin(t*2.7+i*2.2);
      m.position.set(d*(.84-.34*jab),.86+bob+.06*jab,.34+.75*jab).applyQuaternion(turn);
      m.position.x+=hero.x;m.position.z+=hero.z;
      m.quaternion.setFromEuler(wrist.set(-.3+.3*jab,-d*.3*(1-jab),-d*.6*(1-jab))).premultiply(turn);
      m.scale.setScalar(1.32);
      m.morphTargetInfluences.fill(0);m.morphTargetInfluences[0]=1;
    });
  }

  const marbles=makeMarbles(beads.length);
  marbles.count=beads.length;
  beads.forEach(([x,z],i)=>marbles.set(i,x,.27,z,i*1.7,1.3));
  scene.add(marbles.mesh);
  lights.follow(0,1,-.5);

  const act=(a,time,phase,p=0)=>{a.state.time=time;a.state.phase=phase;a.state.p=p;a.pose(a.state);};
  let clock=0;
  function perform(){
    const t=reduce?clock*.45:clock;
    // Bonk cannot help showing off, and gets the hammer stuck every time.
    const b=reduce?-1:cue(t,13,4,3.3);
    if(b<0)act(bonk,t,'idle');
    else if(b<1)act(bonk,t,'wind',b);
    else if(b<1.55)act(bonk,t,'strike',(b-1)/.55);
    else act(bonk,t,'recover',(b-1.55)/1.75);
    // The saw answers with a rev that never leaves the spot.
    const s=reduce?-1:cue(t,13,9.4,2.1);
    if(s<0)act(saw,t,'idle');
    else act(saw,t,'wind',.62*ease(s/.7)*(1-ease((s-1.35)/.75)));
    // Knuckles together, then a finger for Pip. The routine is 2.7 s long and
    // starts and ends at rest, so it only ever swaps in on its own downbeat.
    act(bruiser,t,!reduce&&floor(t/2.7)%4===2?'taunt':'idle');
    act(boing,t,'sleep');
  }

  function frame(){
    const {width,height}=renderer.domElement,aspect=width/max(1,height);
    if(camera.aspect===aspect)return;
    camera.aspect=aspect;
    // Narrower than the menu's box: hold the width and show more sky and lawn.
    camera.fov=2*atan(tan(FOV*PI/360)*max(1,BOX/aspect))*180/PI;
    camera.updateProjectionMatrix();
  }

  return {
    scene,camera,
    draw(dt){
      clock+=dt;
      frame();
      const d=reduce?0:1;
      camera.position.set(EYE[0]+d*.28*sin(clock*.23),EYE[1]+d*.07*sin(clock*.31),EYE[2]);
      camera.lookAt(LOOK[0],LOOK[1],LOOK[2]);camera.updateMatrixWorld();
      perform();
      // Short of the moment he gets bored and starts patting his own head.
      hero.age=.6+clock%13.9;
      pip.update(hero,mitts,min(dt,.05),{reduce});guard(reduce?clock*.45:clock);
      scenery.update(clock,hero,{reduce});sky.update(reduce?0:clock,camera,0);
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
      renderer.autoClear=true;renderer.toneMapping=T.NoToneMapping;
      renderer.setRenderTarget(null);
      renderer.render(scene,camera);
    },
    dispose(){
      terrain.dispose();scenery.dispose();sky.dispose();finish.dispose();
      lights.sun.shadow.map?.dispose();
      pip.root.traverse(o=>{o.geometry?.dispose();});
      scene.clear();
    }
  };
}
