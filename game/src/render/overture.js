// The title is a little theatre built for the orthographic title camera.
// Scenery is two untextured batches. All three performers are the live rigs.
import * as T from 'three';
import {solid} from './geometry.js';
import {BEAT,ease} from '../core/math.js';

const {sin,cos,PI}=Math;
const ink=0x161127,night=0x241737,plum=0x3a2056,grape=0x58316c;
const lilac=0xb17cab,peach=0xffac73,apricot=0xf27f61,cream=0xffefc1,teal=0x58ddbc;
const sides=[-1,1];

function fan(){
  // Back-painted proscenium. The two half arches come together in the
  // crown's three points. Leave an unbroken pool of light behind each face.
  const xyz=[],rgb=[],tint=new T.Color();
  function poly(color,points){
    tint.setHex(color);
    for(let i=2;i<points.length;i++)for(const p of [points[0],points[i-1],points[i]]){
      xyz.push(p[0],p[1],0);rgb.push(tint.r,tint.g,tint.b);
    }
  }
  const rect=(x,y,w,h,c)=>poly(c,[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]]);
  rect(0,0,16,10,ink);
  for(const s of sides){
    const cut=(c,...pts)=>poly(c,pts.map(([x,y])=>[x*s,y]));
    cut(night,[0,-3],[0,5],[5.8,5],[7.9,2.5],[7.9,-3]);
    // Wide ribbons form facets of the scalloped curtains.
    cut(plum,[.25,-2.1],[2.3,5],[4.2,5],[1.27,-2.1]);
    cut(0x34204f,[1.64,-2.1],[5.6,4.7],[6.32,4.34],[2.13,-2.1]);
    cut(0x563066,[2.42,-2.1],[7.65,3.95],[7.65,2.9],[3.18,-2.1]);
    cut(0x39285c,[4.2,-2.1],[7.7,1.65],[7.7,-2.1]);
    cut(0x824169,[.68,-2.1],[7.65,2.35],[7.65,2],[1.6,-2.1]);
    cut(0xe47964,[1.62,-2.1],[7.6,1.56],[7.6,1.43],[2,-2.1]);
    cut(grape,[.18,-1.9],[4.41,3.88],[5.12,3.6],[1.14,-1.9]);
    cut(0x884768,[.7,-2],[5.47,3.47],[5.67,3.36],[1.12,-2]);
    cut(0x9e587a,[.4,-2.45],[3.94,3.61],[4,3.36],[.62,-2.45]);
    // Restrained organ pipes either side of the logo. Lower ends fall
    // behind the performers and the illuminated edge of the stage.
    for(let i=0;i<3;i++){
      const x=6.55+.45*i,h=2.43-.26*i;
      cut(ink,[x-.1,-2],[x-.1,h],[x+.29,h+.3],[x+.29,-2]);
      cut(grape,[x,-2],[x,h],[x+.19,h+.13],[x+.19,-2]);
      cut(apricot,[x,h-.22],[x,h],[x+.19,h+.13],[x+.19,h-.09]);
    }
    // Suspended star glints use the same four-point stencil as Crown Peak.
    for(const [x,y,r,c] of [[5.19,2.58,.25,cream],[4.74,2.16,.091,peach],
      [5.9,1.85,.125,teal],[3.46,1.22,.114,cream],[6.85,.94,.165,peach]]){
      cut(c,[x-r*.72,y],[x,y+r*.18],[x+r*.72,y],[x,y-r*.18]);
      cut(c,[x,y-r],[x+r*.16,y],[x,y+r],[x-r*.16,y]);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,depthWrite:false}));
  const angle=Math.atan2(10-2.28,28);
  mesh.rotation.x=-angle;
  mesh.position.set(0,2.28-12*sin(angle),-12*cos(angle));
  mesh.renderOrder=-3;
  return mesh;
}

export function makeOverture(){
  const stage=new T.Group();
  stage.name='Crown theatre';
  const floor=solid((box,drum,panel)=>{
    box(0,-1.24,0,25,2.43,10,ink,.27);
    box(0,-.24,0,21,.37,9.6,0x291e48,.42);
    box(0,-.11,0,20,.12,9.35,plum,.52);
    // Long lit apron, with the three accents in gate order.
    for(const side of sides){
      box(5.96*side,.067,-4,8.08,.12,.51,0x865884,.11);
      box(5.96*side,.137,-3.74,8.08,.04,.11,lilac);
      box(5.96*side,.19,-3.94,8.08,.055,.21,side>0?peach:teal);
      for(let i=0;i<6;i++)panel(side*(2.66+i*1.18),-.033,-.5,.036,6.2,0x603b77,false,-side*.37);
    }
    // Nested painted islands, with exact contact height for the real shadows.
    for(let i=-1;i<=1;i++){
      const x=i*5.13,z=i?-.65:.62,r=i?2.25:2.66;
      drum(x,-.022,z,r,r,.014,ink,10);
      drum(x,-.012,z,r-.115,r-.115,.012,i<0?0x75cdcc:i>0?apricot:peach,10);
      drum(x,-.005,z,r-.18,r-.18,.01,i?0x694576:0x98607e,10);
    }
  },new T.MeshBasicMaterial({vertexColors:true}));
  stage.add(fan(),floor);
  stage.visible=false;
  return stage;
}

const hit=(u,a,b,c)=>(b===a?(u>=a?1:0):ease((u-a)/(b-a)))*(c===b?(u<b?1:0):1-ease((u-b)/(c-b)));
export function overture(v,clock){
  const t=v.reduce?0:clock,beat=t/BEAT;
  // Two bars. The drummer snaps the coil, the saw answers in sixteenths,
  // then the Bruiser steps into the foreground and challenges the player.
  const cycle=beat%8,call=hit(cycle,3.62,4.16,5.6),reply=hit(cycle,5.35,5.86,6.65);
  const nod=sin(beat*PI);
  const saw=.237+.071*sin(beat*PI)+.43*hit(cycle,1.45,2.18,3.52);
  const bob=hit(cycle,.48,1.16,1.94),lift=hit(cycle,1.24,1.55,2.08);
  const left=.63+.073*sin(t*2),right=-.475+.045*cos(t*1.4);
  v.actor('saw',-5.02,-.64,0,left,1.065,{time:t,yaw:left,phase:'wind',p:saw});
  v.actor('bonk',5.03,-.55,lift*.46,right,1.13,{time:t,yaw:right,phase:'wind',p:.153+.52*bob+.079*sin(beat*PI)});
  const yaw=-.225+.062*sin(beat*PI*.5)+.21*call-.16*reply;
  v.actor('bruiser',0,.84+.21*call,.015+.04*nod,yaw,1.32,
    {time:t,phase:'marquee',yaw,p:cycle/8,move:0});
}
