import * as T from 'three';
import {rail as ink,ivory as cream} from '../core/palette.js';
import {solid} from './geometry.js';
import {sawDisk,sawSpray} from './sawRail.js';
import {PINCH} from '../combat/fight.js';
import {clamp01 as clamp,ease} from '../core/math.js';

const {PI,sin,cos,max}=Math;
const deep=0x075b58,jade=0x00ad79,mint=0x82ffb5;
const ice=0x75f5ff,teal=0x14728d,snow=0xe4ffff;
const rust=0xad353a,coral=0xff5b37,copper=0xff973e,peach=0xffb370;
const lit=new T.MeshLambertMaterial({vertexColors:true});
const glow=new T.MeshBasicMaterial({vertexColors:true});
const ends=[-1,1],parts=new Map();

// All copies of a machine share their rigid meshes. Only transforms change,
// including when rewinding, pausing a hit or switching to reduced motion.
function part(root,name,build,key=name){
  const cacheKey='machinery:'+key;
  if(!parts.has(cacheKey))parts.set(cacheKey,build());
  const mesh=parts.get(cacheKey).clone();
  mesh.name=name;
  root.add(mesh);
  return mesh;
}

// A common coiled silhouette ties the press and launch pad to Pogo Bonk.
function spring(){
  const points=[];
  for(let i=0;i<=48;i++){
    const a=i*PI/8;
    points.push(new T.Vector3(.63*cos(a),i/16,.36*sin(a)));
  }
  const tube=new T.TubeGeometry(new T.CatmullRomCurve3(points),30,.169,5).toNonIndexed();
  tube.computeVertexNormals();
  return new T.Mesh(tube,new T.MeshLambertMaterial({color:mint}));
}

function hammer(root){
  part(root,'Press mounts',()=>solid((box,drum,panel)=>{
    // Flush with the deck, below the warning painted by the game.
    box(0,-.07,0,4.36,.15,4,ink,1.03);
    box(0,-.05,0,4.03,.13,3.68,deep,.99);
    for(const s of ends)for(const d of ends)
      panel(d*.34,.022,s*1.35,.88,.29,cream,false,-s*d*.59);
    // A thick emerald cap, two swept fins and a big backlit diamond.
    // The bright broken stripe repeats the down arrow on the moving head.
    drum(0,6.05,0,1.09,1.53,.42,ink);
    drum(0,6.3,0,1.55,1.55,.12,mint);
    drum(0,6.59,0,1.58,1.78,.46,deep);
    drum(0,6.91,0,1.78,1.4,.18,jade);
    drum(0,7.05,0,1.09,.61,.23,mint);
    box(0,6.63,1.54,.81,.81,.17,ink,0,PI/4);
    box(0,6.63,1.64,.51,.51,.07,cream,0,PI/4);
    for(const d of ends){
      box(d*1.474,6.69,0,.56,1.06,1.26,jade,.15,-d*.54);
      box(d*1.73,7.112,0,.57,.224,1.27,mint,.15,-d*.54);
    }
  },lit));
  const coil=part(root,'Press spring',spring);
  // The dark spine makes the bright coil readable against the sky.
  const spine=part(root,'Press spine',()=>solid((box,drum)=>{
    drum(0,1.5,.015,.29,.29,3,ink,6);
    drum(0,2.53,.015,.35,.35,.94,jade,6);
  },lit));
  const head=part(root,'Drop stamp',()=>solid((box,drum)=>{
    box(0,.14,0,4.19,.28,3.84,ink,.99);
    box(0,.365,0,4.22,.17,3.87,cream,1);
    box(0,.885,0,4.06,.87,3.69,coral,.94);
    box(0,1.42,0,3.87,.2,3.54,peach,.88);
    drum(0,1.65,0,1.31,.98,.26,deep);
    drum(0,1.85,0,1.02,1.02,.15,jade);
    box(0,.9,1.82,1.72,.98,.23,ink,.1);
    for(const d of ends){
      box(d*.294,.9,1.95,.84,.271,.06,cream,0,d*.61);
      box(d*1.76,1.12,0,.74,.99,1.47,rust,.19);
      box(d*1.76,1.65,0,.74,.23,1.47,copper,.19);
    }
  },lit));
  const impact=part(root,'Press hit',()=>solid(box=>{
    // A single brief star of shards kicks out low. Keep the center
    // of the platform clear for the player's marks and the hand cue.
    for(const d of ends){
      box(d*2.28,.22,.01,.69,.143,.23,peach,0,d*.18);
      box(d*2.22,.59,.38,.6,.231,.243,cream,0,d*.78);
      box(d*1.81,.28,1.89,.331,.142,.2,cream,0,d*.68);
      box(d*1.34,.35,2.01,.141,.322,.2,mint,0,d*.57);
    }
  },glow));
  return (phase,p,t,reduce)=>{
    const wind=phase==='wind',hit=phase==='strike',up=phase==='recover';
    const cock=wind?ease((p-.13)/.42):0,fall=wind?clamp((p-.78)/.22)**3:0;
    const lift=up?ease((p-.06)/.74):0;
    const rest=wind?1-cock:up?lift:hit?0:1;
    const ring=up&&!reduce?sin(PI*lift)*sin(1.54*PI*lift):0;
    const strain=wind&&!reduce?sin(PI*clamp((p-.45)/.33))*sin(89*p):0;
    const bounce=hit&&!reduce?sin(PI*clamp(p/.38))**2:0;
    const squash=hit&&!reduce?(1-ease(p/.21))*.17:0;
    const dip=wind&&!reduce?.22*sin(PI*clamp(p/.27)):0;
    const y=.026-dip+rest*(2.56+(reduce?0:.09*sin(4*t)))+3.29*cock*(1-fall)
      +.14*bounce-.31*ring+.049*strain;
    // Draw the stamp back on its guides while it is safe to pass beneath.
    head.position.set(0,y,-.52*(rest+cock*(1-fall)));
    head.scale.set(1+squash*.45,1-squash,1+squash*.45);
    const bottom=y+1.85*head.scale.y;
    coil.position.set(0,bottom,head.position.z*.5);
    spine.position.copy(coil.position);
    spine.scale.y=coil.scale.y=(6.02-bottom)/3;
    impact.visible=hit&&p<.76&&!reduce;
    if(impact.visible){
      const u=p/.76,r=.89+.34*(1-(1-u)**3);
      impact.scale.set(r,1.16*4*u*(1-u),r);
    }
  };
}

function saw(root){
  part(root,'Split shoe',()=>solid((box,drum,panel)=>{
    box(0,-.04,0,2.77,.12,1.42,ink,.31);
    for(const d of ends){
      box(0,.09,d*.54,2.48,.16,.48,teal,.14);
      box(0,.2,d*.49,2.23,.1,.37,ink,.1);
      for(const s of ends)panel(s*.66,.257,d*.49,.51,.234,cream,false,-s*d*.24);
    }
  },lit));
  const wheel=part(root,'Bunker teeth',()=>sawDisk(true));
  wheel.scale.setScalar(1.25);
  const spray=part(root,'Ice chips',sawSpray);
  return (phase,p,t,reduce)=>{
    const wind=phase==='wind',hit=phase==='strike';
    const load=wind?ease(p/.52):0;
    const rise=wind?ease((p-.84)/.16):hit?1:phase==='recover'?1-ease(p/.69):0;
    const kick=hit&&!reduce?.11*sin(PI*clamp(p/.28)):0;
    wheel.position.y=-1.31+1.47*rise+.52*load*(1-rise)+kick;
    wheel.rotation.z=reduce?0:-(t*6+PI*2*(wind?p*p:hit?2*p:0));
    wheel.visible=wheel.position.y>-1.23;
    spray.visible=hit&&p<.53&&!reduce;
    if(spray.visible){
      const u=p/.53;
      spray.position.set(-1.05,.12,.14);
      spray.scale.set(.86*(1-(1-u)**3),.83*4*u*(1-u),1);
    }
  };
}

// Offset hexagon rings draw hooked flames or split ice in one pass.
// Each row is x, y, z, radius, and the colour of the band below it.
function facets(draw){
  const xyz=[],rgb=[],tint=new T.Color();
  draw((...rows)=>{
    let last,radius;
    for(const [x,y,z,r,c] of rows){
      const rim=Array.from({length:6},(_,i)=>[x+r*cos(i*PI/3),y,z+r*sin(i*PI/3)]);
      if(last){
        for(let i=0;i<6;i++){
          const j=(i+1)%6;
          tint.setHex(Array.isArray(c)?c[i]:c);
          if(radius)xyz.push(...last[i],...rim[i],...last[j]);
          if(r)xyz.push(...last[j],...rim[i],...rim[j]);
          for(let n=0;n<(radius?3:0)+(r?3:0);n++)rgb.push(tint.r,tint.g,tint.b);
        }
      }
      last=rim;radius=r;
    }
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  return new T.Mesh(g,glow);
}

// The hearth on Big Bellows' chest repeats on every vent. Build the
// inlay and rim together, just below combat decals even at 2.85x scale.
function vent(){
  const xyz=[],rgb=[],color=new T.Color();
  function triangle(a,b,c,paint){
    xyz.push(...a,...b,...c);
    color.setHex(paint);
    for(let i=0;i<3;i++)rgb.push(color.r,color.g,color.b);
  }
  const at=(i,r,y)=>[sin((i+.5)*PI/4)*r,y,cos((i+.5)*PI/4)*r];
  for(let i=0;i<8;i++){
    const band=(r,y,R,Y,c)=>{
      const a=at(i,r,y),b=at(i,R,Y),d=at(i+1,R,Y),e=at(i+1,r,y);
      triangle(a,b,d,c);triangle(d,e,a,c);
    };
    triangle([0,.004,0],at(i,1.08,.004),at(i+1,1.08,.004),ink);
    band(1.08,.004,1.18,.008,0xf86726);
    band(1.18,.008,1.39,.011,i%2?0x5d3542:0x44293a);
    band(1.39,.011,1.54,.003,ink);
  }
  function mark(paint,y,pts){
    const points=pts.map(([x,z])=>new T.Vector2(x,z));
    const pos=points.map(p=>[p.x*2.24,y,-p.y*2.24]);
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(points,[]))
      triangle(pos[a],pos[b],pos[c],paint);
  }
  mark(0xd9512a,.007,[[-.32,-.18],[-.36,.15],[-.19,.012],[.01,.4],[.13,.08],
    [.32,.19],[.32,-.15],[.16,-.32],[-.15,-.32]]);
  mark(0xff9d43,.011,[[-.19,-.18],[-.06,.11],[.01,-.04],[.108,.03],[.18,-.2],[0,-.29]]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();
  return new T.Mesh(g,lit);
}

function flame(root){
  const firelight=0xffd144;
  part(root,'Obsidian vent',vent);

  // Three sharp silhouettes nested inside each other, like a flame emblem
  // made solid. The front edge stays white when viewed from high above.
  const plume=part(root,'Flare tongue',()=>facets(tongue=>{
    tongue([0,0,0,.78],[.09,.87,0,1.085,0xf64b20],[-.24,1.72,0,.91,0xff611b],
      [.05,2.48,0,.68,0xff7621],[.37,3.24,0,.438,0xff9527],
      [.28,3.76,0,.255,0xffad2c],[-.27,4.37,0,0,0xffbe2e]);
    tongue([0,0,.54,.566],[.08,.78,.61,.81,0xffab24],[-.15,1.58,.57,.711,0xffbd2a],
      [.17,2.19,.61,.43,firelight],[.34,2.81,.47,.25,0xffd850],
      [.12,3.53,.41,0,0xffe984]);
    tongue([0,0,1,.22],[-.014,.56,1.05,.49,0xffffbe],[.133,1.17,1.03,.276,cream],
      [-.172,2.09,.98,0,0xfffbdb]);
    // Split the lower edge into two hooked tongues.
    for(const d of ends){
      tongue([d*.21,0,.894,.204],[d*.49,.53,.997,.291,0xfff7b7],
        [d*.831,1.32,1,0,0xffed8d]);
    }
  }));
  const jets=part(root,'Flare lobes',()=>facets(tongue=>{
    for(const d of ends){
      const h=2.74+d*.39;
      tongue([.61*d,0,0,.386],[.89*d,.69,0,.585,0xd93726],
        [1.086*d,h*.53,0,.416,0xff5428],[1.22*d,h*.73,0,.192,0xff6920],
        [1.47*d,h,0,0,0xff7e23]);
      tongue([.62*d,0,.41,.323],[.88*d,.69,.48,.453,0xff9225],
        [1.045*d,h*.48,.37,.284,0xffad24],[1.32*d,h*.78,.21,0,0xffbf28]);
      tongue([.51*d,.17,.76,.154],[.755*d,.67,.832,.289,firelight],
        [1.25*d,h*.55,.677,0,0xffed89]);
    }
  }));
  const embers=part(root,'Rising embers',()=>solid(box=>{
    for(const d of ends){
      box(.92*d,2.99+d*.18,.45,.241,.33,.23,firelight,0,d*.62);
      box(1.399*d,2.28-d*.45,.52,.143,.15,.19,0xff8744,0,d*.49);
      box(1.123*d,1.38+d*.14,.83,.163,.194,.16,cream,0,d*.75);
    }
    box(-.13,3.49,-.2,.13,.21,.15,0xffbe34,0,.64);
  },glow));
  return (phase,p,t,reduce)=>{
    const wind=phase==='wind',hit=phase==='strike',out=phase==='recover';
    // Spit twice, gulp the flame inward, then erupt with a sharp upward accent.
    const spit=wind?.082*sin(PI*clamp((p-.08)/.25))+.147*sin(PI*clamp((p-.406)/.315)):0;
    const level=wind?.098*ease(p/.35)+spit+.902*ease((p-.85)/.15):hit?1:out?1-ease(p/.53):0;
    plume.visible=jets.visible=level>0;
    embers.visible=hit&&!reduce;
    if(!plume.visible)return;
    const blast=hit&&!reduce?.174*sin(PI*clamp(p/.3)):0;
    const flicker=reduce?0:.072*sin(t*20)+.034*sin(t*36);
    const w=.23+.77*Math.sqrt(level);
    plume.position.y=jets.position.y=.014;
    plume.scale.set(w,level*(1+flicker+blast),w);
    jets.scale.set(w,level**1.1*(1-flicker+blast*.66),w);
    plume.rotation.z=reduce?0:.074*sin(t*12);
    jets.rotation.y=reduce?0:.24*sin(t*7);
    if(embers.visible){
      const q=p*2%1;
      embers.position.y=.25+q*1.46;
      const s=sin(PI*q);
      embers.scale.set(1+.14*s,s**.22,1);
      embers.rotation.y=t*.76;
    }
  };
}

function launch(root){
  part(root,'Spring well',()=>solid((box,drum)=>{
    drum(0,.016,0,1.55,1.48,.067,deep);
    drum(0,.056,0,1.42,1.42,.038,ink);
  },lit));
  const coil=part(root,'Press spring',spring);
  const pad=part(root,'Launch cap',()=>solid((box,drum,panel)=>{
    drum(0,0,0,1.15,1.33,.13,jade);
    drum(0,.09,0,1.33,1.33,.065,mint);
    drum(0,.131,0,1.19,1.19,.032,deep);
    for(const d of ends)for(const i of [-1,1])
      panel(d*.32,.154,i*.359,.91,.292,cream,false,-d*.61);
  },lit));
  return (phase,p)=>{
    // Rise with Pip's first 0.16 seconds in the air before releasing.
    const kick=phase==='strike'?ease(p/.7)*(1-.22*ease((p-.7)/.3))
      :phase==='recover'?.78*(1-ease(p/.71)):0;
    pad.position.y=.016+kick*.95;
    coil.position.y=.056;
    coil.visible=kick>.07;
    coil.scale.y=max(.001,(pad.position.y-coil.position.y)/3);
  };
}

// Two hinged claws clasp a pool. A shared wrist tilt keeps both jaws
// legible from overhead and in the lower view looking up the beach.
function clam(root){
  const sea=0x008d9c,aqua=0x22e1cd,foam=0xf3ffed;
  part(root,'Tide pool',()=>solid((box,drum,panel)=>{
    drum(0,-.082,0,2.7,2.7,.17,deep,12);
    drum(0,.008,0,2.53,2.46,.012,aqua,12);
    drum(0,.016,0,2.29,2.22,.006,sea,12);
    for(const d of ends){
      for(const i of ends){
        panel(d*.78,.023,i*1.81,.73,.16,foam,false,d*i*.44);
        panel(d*1.28,.023,i*1.41,.26,.13,foam,false,d*i*.75);
      }
      drum(d*1.93,.136,0,.76,.57,.26,ink);
      drum(d*1.93,.334,0,.56,.66,.14,coral);
    }
  },lit));
  const claws=ends.map(d=>{
    const wrist=new T.Group();
    wrist.scale.x=-d;
    root.add(wrist);
    // Each ridge has its own baked highlight. The hooked ivory tips
    // meet in silhouette when a claw clicks shut.
    const shell=part(wrist,'Reef claw',()=>facets(stack=>{
      stack([0,-.66,0,0],[-.03,-.44,0,.55,deep],[-.13,-.15,0,.74,sea],
        [-.27,.31,0,.68,[aqua,aqua,0x4cffe5,aqua,sea,sea]],
        [-.47,.65,0,.49,0xff6d43],[-.46,1.13,0,.36,0xff9850],
        [-.27,1.52,0,.206,peach],[-.04,1.84,0,0,cream]);
      stack([-.13,.66,0,.21],[.16,.99,0,0,cream]);
    }));
    const hook=part(wrist,'Reef thumb',()=>facets(stack=>{
      stack([0,-.22,0,0],[.16,.13,0,.51,deep],[.35,.59,0,.367,sea],
        [.42,1.1,0,.243,aqua],[.06,1.8,0,0,foam]);
    }));
    return {wrist,shell,hook,d};
  });
  const spray=part(root,'Breaking foam',()=>facets(stack=>{
    for(let i=0;i<12;i++){
      const a=i*PI/6,x=sin(a),z=cos(a),h=i%2?.68:1.22;
      stack([x*1.5,0,z*1.5,.63],[x*2.16,.65*h,z*2.16,.34,aqua],
        [x*2.67,h,z*2.67,0,foam]);
      stack([x*2.53,h+.13,z*2.53,0],[x*2.62,h+.39,z*2.62,.13,ice],
        [x*2.74,h+.57,z*2.74,0,foam]);
    }
  }));
  return (phase,p,t,reduce)=>{
    const wind=phase==='wind',hit=phase==='strike',up=phase==='recover';
    const draw=wind?ease(p/.57):0;
    const snap=wind?clamp((p-.79)/.21)**3:hit?1:up?1-ease((p-.18)/.52):0;
    const rise=draw*(1-snap),kick=hit&&!reduce?sin(PI*p)*(1-p):0;
    const letGo=up&&!reduce?sin(PI*clamp((p-.22)/.67)):0;
    for(const [i,{wrist,shell,hook,d}] of claws.entries()){
      const q=p-PINCH.clicks[i];
      const click=wind?ease((q+.08)/.08)*(1-ease((q-.04)/.113)):0;
      const bob=reduce?0:.072*sin(4*t+d)*(1-max(snap,draw));
      const gap=(.23+.36*rise)*(1-snap)*(1-click)-.027*snap;
      wrist.position.set(d*(1.93+.4*rise-.31*snap-.17*click-.12*kick+.22*letGo),
        .9+.56*rise-.1*snap+.17*click+.22*kick+.21*letGo+bob,d*.17*snap);
      wrist.rotation.set(-.92,0,-d*(.11+.31*rise-.19*click-.1*snap-.13*kick));
      shell.rotation.z=-PI/2+gap;
      hook.rotation.z=-PI/2-gap;
    }
    spray.visible=hit&&!reduce;
    if(spray.visible){
      const reach=.37+.74*(1-(1-p)**3);
      spray.scale.set(reach,4*p*(1-p),reach);
    }
  };
}

function icicle(root){
  const blue=0x14789b;
  const cold=[0x42d4ed,0xa4fafe,0x24b7e1,blue,0x097ca7,0x1eafd7];
  const frost=[0x89fbff,0xffffff,0x60dcf3,0x90efff,0x1c9bc3,0x48d2ee];
  part(root,'Frozen fault',()=>solid((box,drum,panel)=>{
    drum(0,-.049,0,3.1,3.1,.12,ink,12);
    drum(0,.015,0,2.92,2.88,.01,blue,12);
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      panel(1.27*sin(a),.022,1.27*cos(a),.28,2.54,ice,false,a);
      for(const d of ends)panel(1.88*sin(a+d*.23),.023,1.88*cos(a+d*.23),
        .19,1.14,snow,false,a+d*.87);
    }
  },lit));
  // A cluster instead of a flat spike. Matching the smaller crystals
  // on the shore, each blade splits into a dark and a light face.
  const shard=part(root,'Glacier fang',()=>facets(stack=>{
    stack([0,0,0,0],[0,1.55,0,.76,frost],[0,3.91,0,1.68,cold],
      [0,4.27,0,1.76,blue],[0,4.44,0,1.81,snow],[0,4.98,0,1.6,frost],
      [0,5.23,0,1.33,snow],[0,5.35,0,.95,blue],[0,5.73,0,0,cold]);
    for(let i=0;i<6;i++){
      const x=sin(i*PI/3),z=cos(i*PI/3),b=i%2?.79:0;
      stack([x*1.29,1.09+b,z*1.29,0],[x*1.91,3.62+b,z*1.91,.81,cold],
        [x*1.93,4.06+b,z*1.93,.69,frost],[x*1.97,4.45+b,z*1.97,0,snow]);
    }
  }));
  const shards=part(root,'Fracture',()=>facets(stack=>{
    for(let i=0;i<12;i++){
      const x=sin(i*PI/6),z=cos(i*PI/6),h=i%2?.86:1.45;
      stack([x,0,z,0],[x*2.04,.36*h,z*2.04,.69,cold],[x*2.94,h,z*2.94,0,frost]);
      stack([x*2.55,h+.14,z*2.55,0],[x*2.72,h+.52,z*2.72,.23,ice],
        [x*2.84,h+.71,z*2.84,0,snow]);
    }
  }));
  return (phase,p,t,reduce)=>{
    const wind=phase==='wind',hit=phase==='strike',up=phase==='recover';
    const raise=wind?ease(p/.56):0;
    const fall=wind?clamp((p-.735)/.265)**2.75:hit?1:0;
    const hover=reduce?0:.135*sin(3*t)*(1-raise);
    const shake=wind&&!reduce?sin(76*p)*sin(PI*clamp((p-.44)/.31)):0;
    const form=up?ease((p-.16)/.84):hit?1-ease((p-.19)/.81):1;
    const stretch=wind?1+.117*fall:hit?1.117-.27*ease(p/.22):1;
    const width=form*(1.5-.5*stretch);
    shard.visible=form>0;
    shard.position.set(.075*shake,(3.88+1.46*raise+hover)*(1-fall)+(up?2.3*(1-form):0),0);
    shard.scale.set(width,stretch*form,width);
    shard.rotation.z=.024*shake;
    shards.visible=hit||up&&p<.27;
    if(shards.visible){
      const r=up?1+.29*p:.52+.48*(1-(1-p)**4);
      const height=up?1-ease(p/.27):ease(p/.24)*(1+(reduce?0:.35*sin(PI*p)));
      shards.scale.set(r,height,r);
    }
  };
}

const machines={hammer,saw,flame,spring:launch,clam,icicle};
export function makeMachine(kind){
  if(!Object.hasOwn(machines,kind))throw new RangeError(`Unknown machine kind: ${kind}`);
  const root=new T.Group();
  root.name=kind;
  const update=machines[kind](root);
  update('idle',0,0,false);
  return {root,update};
}
