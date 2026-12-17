import * as T from 'three';
import {solid,bell} from './relayView.js';
import {makeSawRail} from './sawRail.js';
import {yardFloor,concertFloor} from './yardFloor.js';
import {highTide,makeRecital} from './islesStage.js';
import {makeCrownSweep,drawCrownWarning} from './crownSweep.js';
import {makeSoundcheck,drawCrossing} from './soundcheckView.js';
import {makeIslands,makeTriangle,spareHeart,voiceMotifs} from './islands.js';
import {courts as paints,rail,ivory,voiceColors,goldNote} from './palette.js';
import {yard,goldReady} from './yard.js';
import {SCORE} from './spellguard.js';
import {makeMachine} from './machinery.js';
import {heightAt} from './course.js';
import {makeLandmark} from './landmarks.js';
import {blocks,courts,voicesIn,found,openRoad,entryTime} from './city.js';
import {route,finale} from './song.js';

const {sin,cos,abs,PI,min,max,hypot}=Math;
const ink=0x153037,petrol=0x1c4349,spruce=0x386061,seafoam=0x77a795,rose=0xffb989;
const bronze=0x974c44,copper=0xdf784c,peach=0xffbc7e,cream=0xffefc1;
const pond=0x204353,pine=0x296661,jade=0x50a184,sage=0x94c88b,mint=0x9cf4ce;
const palettes=[
  [spruce,seafoam,0x95c7bc,0x91c2b6,0x6ea59d,0x517e83],
  [pine,jade,0xecba91,0xe6b28b,0xd49571,0xa56c5b],
  [pine,sage,0xb7d6a1,0xb3d29b,0x8fba87,0x618578],
  [0x803f36,0xdb784d,0xe6b296,0xdfaf8b,0xb6846b,0x965444],
  [0x1f565d,0x479687,0x91cbbb,0x89c3b4,0x70afaa,0x437d7c],
  [spruce,0xc98355,0xabe0bb,0xa5d9b6,0x82bc9e,0x4a8a80]
];
const lit=new T.MeshLambertMaterial({vertexColors:true});
const flat=new T.MeshBasicMaterial({vertexColors:true});
const ends=[-1,1];
const sat=x=>min(1,max(0,x));
const ease=x=>sat(x)**2*(3-2*sat(x));
const point=new T.Vector3();
function put(root,object,x,y,z){
  object.position.set(x,y,z);root.add(object);return object;
}
function lamp(box,drum,x,y,z,k=1){
  drum(x,y+.35*k,z,.42*k,.36*k,.72*k,ink);
  drum(x,y+.68*k,z,.4*k,.4*k,.16*k,peach);
  box(x,y+1.64*k,z,.23*k,2.1*k,.23*k,petrol);
  drum(x,y+2.56*k,z,.18*k,.61*k,.36*k,copper,6);
  drum(x,y+3*k,z,.47*k,.56*k,.74*k,cream,6);
  drum(x,y+3.56*k,z,.77*k,.13*k,.44*k,spruce,6);
  drum(x,y+3.92*k,z,.13*k,0,.35*k,peach,6);
}
function tree(box,drum,x,y,z,k,flower){
  drum(x,y+1.22*k,z,.38*k,.25*k,2.46*k,bronze,6);
  for(let j=0;j<3;j++){
    const u=x+[0,-.78,.8][j]*k,v=y+[3.27,2.27,2.5][j]*k,r=(j?.98:1.42)*k;
    drum(u,v-.39*r,z,.44*r,r,1.01*r,flower?0x9a4f3d:pine,7);
    drum(u,v+.48*r,z,r,.61*r,.74*r,flower?0xe77f61:jade,7);
    drum(u,v+1.03*r,z,.61*r,0,.36*r,flower?rose:sage,7);
  }
}
function court(district,index){
  const [wall,trim,tile,other,edge,line]=palettes[district];
  return solid((box,drum,panel)=>{
    box(0,-6.1,0,19,10,11,petrol,.91);
    for(let j=-4;j<=4;j++)box(j*2,-3.2,5.56,.98,4.8,.32,wall,.11);
    box(0,-1.2,0,19.7,.7,11.7,wall,.5);
    for(const [y,w,h,c] of [[-.89,20,.25,peach],[-.56,20.35,.46,petrol],[-.32,20.48,.13,trim],[-.17,20.2,.24,line]])
      box(0,y,0,w,h,w-8,c,.34);
    box(0,-.08,0,20,.12,12,line,.18);
    for(let i=0;i<10;i++)for(let j=0;j<6;j++){
      const rim=!i||!j||i===9||j===5;
      panel(i*2-9,-.001,j*2-5,1.96,1.96,rim?edge:(i+j)%2?tile:other);
    }
    const stripe=(x,z,w,d,c,a=0,y=.003)=>panel(x,y,z,w,d,c,false,a);
    for(const s of ends){
      stripe(0,s*5.62,18.63,.12,line);
      stripe(s*9.62,0,.12,10.63,line);
      for(const u of ends){
        stripe(s*9.47,u*5.47,.49,.12,line,-s*u*PI/4);
        stripe(s*9.01,u*5.01,.56,.56,cream,PI/4);
        for(let i=0;i<=index%4;i++)stripe(s*(8.29-i*.45),u*5.01,.25,.25,line,PI/4);
      }
    }
    // The clock is painted into the paving. Its hands point one tick short.
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      stripe(2.78*sin(a),2.78*cos(a),1.49,.103,edge,a);
      stripe(2.36*sin(a),2.36*cos(a),.13,i%3?.21:.46,edge,a);
    }
    if(district===0){
      stripe(.095,-.92,.12,1.94,edge,-PI/30);
      stripe(-.02,-.56,.23,1.17,edge,.036,.008);
      drum(0,.013,0,.28,.28,.006,edge);
    }else if(district===1){
      for(const s of ends)stripe(s*.87,0,.16,3.28,edge,-.21*s);
      for(let i=0;i<4;i++)stripe(0,-1.19+i*.78,1.59+i*.4,.15,edge,0,.01);
    }else if(district===2){
      for(let i=0;i<6;i++)stripe(1.04*sin(i*PI/3),1.04*cos(i*PI/3),.72,1.46,edge,i*PI/3);
    }else if(district===3){
      for(const [i,r] of [1.82,1.67,1.45,1.28,.61,.2].entries())drum(0,.005+i*.003,0,r,r,.002,i%2?tile:edge,24);
    }else if(district===4){
      stripe(0,0,.26,3.4,edge);
      stripe(0,-.82,2.07,.21,edge,0,.008);
      for(const s of ends)stripe(s*.81,1.15,1.87,.29,edge,.53*s,.012);
    }else{
      for(let i=-1;i<=1;i++)stripe(i*.96,-.11,.78,1.93,edge,-i*.33);
      stripe(0,1.16,2.7,.31,edge);
    }
  },lit);
}
function street(block){
  const {district,front,back}=block, [wall,trim]=palettes[district];
  return solid((box,drum)=>{
    for(const p of block.decks){
      if(p.type==='court')continue;
      const {w,d,x,y,z}=p;
      const key=p.type==='key'||p.type==='disc';
      drum(x,(y-10)/2,z,w*.36,w*.36,y+9,petrol,8);
      box(x,y-.94,z,w-.36,.84,d-.36,wall,.39);
      box(x,y-.68,z,w+.06,.17,d+.06,key?cream:peach,.45);
      box(x,y-.39,z,w,.41,d,key?bronze:petrol,.47);
      box(x,y-.12,z,w,.22,d,key?copper:trim,.52);
      box(x,y-.048,z,w-.36,.095,d-.36,key?peach:0x80b5a2,.44);
      if(key){
        box(x,y,z,1.29,.019,1.29,bronze,0,0,PI/4);
        box(x,y+.012,z,.94,.015,.94,cream,0,0,PI/4);
      }else{
        for(const s of ends)for(const u of ends)
          box(x+s*(w*.5-.77),y,z+u*(d*.5-.77),.39,.02,.39,cream,0,0,PI/4);
        for(let j=-2;j<=2;j++)box(x+j*1.34,y+.002,z,.062,.01,d-.77,pine);
      }
      if(p.type==='entry'){
        for(const s of ends){
          lamp(box,drum,5*s,y,z-3.08,1.15);
          box(5.51*s,y-.68,z+1.75,2.6,2,3.53,pine,.44);
          box(5.51*s,y+.42,z+1.75,2.8,.32,3.7,jade,.45);
          tree(box,drum,5.68*s,y+.47,z+1.75,1.15,district%2===0);
        }
      }
      if(p.type==='pier')lamp(box,drum,x+Math.sign(x)*(w/2-.88),y,z-d*.5+.76,.77);
    }
    for(const s of ends){
      // A pair of low noise barriers behind each side stage.
      const wing=courts[district*4+(s<0?1:2)];
      for(const u of ends){
        const x=wing.x+u*6.48,z=front-8.97,y=wing.y;
        box(x,y-3,z,6.36,7.3,4.65,wall,.58);
        box(x,y+.49,z,6.5,.31,4.8,copper,.62);
        box(x,y+.7,z,6.5,.16,4.8,jade,.62);
        tree(box,drum,x-1.36*u,y+.75,z,1.2,s>0);
        tree(box,drum,x+1.33*u,y+.75,z,.77,s>0);
        lamp(box,drum,wing.x+u*9.75,y,front-6.54,.99);
      }
      for(const u of ends){
        const x=7.68*u,z=(s<0?back:front)-8.95,y=s<0?block.last.y:0;
        box(x,y-3.12,z,5.2,6.58,4.61,wall,.65);
        box(x,y+.13,z,5.25,.25,4.68,pine,.64);
        tree(box,drum,x,y+.18,z,1.21+u*.12,district===2||s<0);
        lamp(box,drum,x+u*1.94,y+.18,z+2);
      }
      // Low planters and brass lamps lead the eye across the starting canal.
      for(const x of [4.14,8.68]){
        const z=front+8.61;
        drum(x*s,-2.63,z,1.16,1.43,5,wall);
        drum(x*s,-.11,z,1.5,1.5,.36,peach);
        drum(x*s,.15,z,1.42,1.32,.22,pine);
        if(x<5)lamp(box,drum,s*x,.18,z,.83);
        else tree(box,drum,s*x,.12,z,.82,false);
      }
    }
  },lit);
}
function ramp(r){
  if(r.gap){
    const pieces=new T.Group(),y=(r.a.y+r.b.y)/2;
    for(const [from,to] of [[r.from,r.gap.start],[r.gap.end,r.to]]){
      const at=u=>heightAt(r,u,u);
      const a={y:at(from)},b={y:at(to)};
      const part=ramp({...r,a,b,from,to,[r.span]:abs(to-from),gap:null,broken:true});
      const delta=(from+to)/2-r[r.axis];
      put(pieces,part,r.axis==='x'?delta:0,(a.y+b.y)/2-y,r.axis==='z'?delta:0);
    }
    return pieces;
  }
  const along=r.axis==='z', length=r[r.span],width=along?r.w:r.d;
  const rise=r.b.y-r.a.y, L=hypot(length,rise);
  const mesh=solid(box=>{
    if(r.isles){
      const edge=paints[r.gate>=0?24:r.x<0?1:r.x>0?2:0].accent;
      const dark=rail;
      box(0,-.51,0,width,1,L,dark,.21);
      box(0,-.16,0,width-.16,.32,L,0x35586b,.14);
      for(const s of ends){
        box(s*(width/2-.24),-.1,0,.52,.29,L-.05,dark,.1);
        box(s*(width/2-.68),.012,0,.17,.023,L-.06,ivory);
        box(s*(width/2-.24),.052,0,.23,.02,L*.61,edge);
      }
      // Leave the middle of Spike Crossing clear for the Wheel's lane.
      const n=r.broken?0:along?Math.max(2,Math.floor(L/2.9)):2;
      for(let j=0;j<n;j++)for(const s of ends){
        const z=along?(j+.5)*L/n-L/2:(2*j-1)*(L/2-1.5);
        box(s*.45,.012,z,1.26,.024,along?.46:.34,dark,0,0,.55*s);
        box(s*.45,.03,z,.99,.018,along?.24:.18,along?ivory:0x8dc9bc,0,0,.55*s);
      }
      return;
    }
    box(0,-.51,0,width,1,L,petrol);
    for(const s of ends){
      box(s*(width/2-.19),-.21,0,.47,.52,L,copper);
      box(s*(width/2-.19),.041,0,.32,.045,L,peach);
      box(s*(width/2-.55),.018,0,.09,.029,L,pine);
    }
    const n=Math.ceil(length/1.08);
    for(let j=0;j<n;j++)box(0,-.064,((j+.5)/n-.5)*L,width-.65,.13,L/n-.043,r.bonus?peach:j%2?0x8dc8a9:0x96ceb3);
    if(r.broken){
      for(const s of ends){
        box(0,-.06,s*(L/2-.17),width,.21,.33,copper);
        for(let j=-4;j<=4;j++)box(j*.64,.056,s*(L/2-.22),.3,.026,.36,cream,0,0,-.46);
      }
    }
    for(let j=0;j<3;j++)for(const s of ends)
      box(s*.29,.015,j*.7-.7,.8,.025,.23,r.bonus?bronze:0x346c68,0,0,s*.56);
  },lit);
  mesh.rotation.set(-Math.atan2(rise,length),along?r.dir>0?0:PI:r.dir*PI/2,0,'YXZ');
  return mesh;
}

// The far bank is baked into one batch per neighborhood. Small windows and
// rooftops get a cooler value with distance from the playing surface.
function backdrop(block){
  const {district,front,back}=block;
  const [wall,trim]=palettes[district];
  return solid((box,drum,panel)=>{
    let seed=district*399+167;
    const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
    const house=(x,z,w,h,c)=>{
      box(x,h/2-4,z,w,h+8,5.5,c,.5);
      box(x,h-.18,z,w+.33,.41,5.84,petrol,.47);
      box(x,h+.14,z,w+.28,.24,5.7,trim,.48);
      const u=rand();
      if(u<.52){
        box(x+.55,h+.82,z-.39,w*.6,1.36,3.46,c,.21);
        box(x+.55,h+1.5,z-.39,w*.64,.2,3.58,ink,.13);
        if(u<.3)box(x,h+2.66,z,.24,2.46,.24,petrol);
      }else{
        drum(x,h+.96,z,2.58,1.38,1.55,pine,6);
        drum(x,h+2.62,z,1.33,0,1.91,jade,6);
      }
      for(let i=0;i<min(6,Math.ceil((h+3)/1.8));i++)for(let j=-1;j<=1;j++){
        const k=rand();
        panel(x+j*w*.255,h-1.28-i*1.69,z+2.8,w*.143,.89,k<.54?petrol:k<.76?trim:k<.91?peach:cream,true);
      }
    };
    for(const s of ends){
      for(let i=0;i<10;i++){
        const z=front+23-i*7.2;
        house(s*(52+rand()*3),z,7.9,rand()*14,[spruce,pine,wall,pond][i%4]);
      }
      for(let i=0;i<5;i++){
        const x=10.1+i*7.63;
        house(s*x,back-12.3-rand()*2,7.22,4+rand()*8,[wall,spruce,pine,petrol][i%4]);
        if(!district)house(s*x,front+13.5+rand()*4,6.75,1+rand()*3,[pine,wall,spruce][i%3]);
      }
      for(let i=0;i<3;i++){
        const x=12.8+i*5.31;
        if(s===block.side&&i>0)continue;
        house(s*x,front-9.73,4.95,s===block.side?1.32:3+rand()*3,i===0?wall:i===1?pine:petrol);
      }
    }
    // A deep plinth grounds the great clock and the other landmarks.
    box(0,-4,front-11.14,9.88,7.88,5.69,petrol,.6);
    box(0,-.62,front-11.14,10.09,.17,5.78,bronze,.6);
    // Lilypads catch the lamps below the bridges.
    for(let i=0;i<60;i++){
      const x=rand()*96-48,z=front+27-rand()*70;
      const y=-4.36+.02*rand();
      drum(x,y,z,1.42,1.42,.055,pine,7);
      drum(x+.59,y+.12,z-.5,.58,.88,.26,jade,6);
      if(i%4===0)drum(x+.59,y+.53,z-.5,.61,.12,.58,rose,6);
    }
  },lit);
}
function motif(box,index,x,y,z,scale,depth){
  for(const [dx,dy,w,h,angle,gleam] of voiceMotifs[index]){
    box(x+dx*scale,y+dy*scale,z+(gleam?depth*.25:0),w*scale,h*scale,gleam?depth*.6:depth,
      gleam?ivory:voiceColors[index],0,angle);
    z+=.024;
  }
}

// The cap and lip share one paint even when the bell is only a few
// pixels high. These parts bake into the bell mesh at all three stages.
export function voiceCrest(box,drum,index,caged=false){
  const color=voiceColors[index];
  drum(0,-.47,0,1.005,.956,.21,color);
  drum(0,.415,0,.696,.425,.275,color);
  motif(box,index,0,caged?.888:.5,.19,1,.42);
}

// A lock for each missing note. Read these from either approach, in the
// same left-to-right order as the belfry. Both gates share the baked mesh.
function chorusGate(mask){
  return solid(box=>{
    box(0,1,0,5.97,1.9,.56,0x24173e,.23);
    for(const s of ends){
      box(s*2.66,1.16,0,.68,2.32,.81,0x733d93,.12);
      box(s*2.66,2.26,0,.69,.19,.87,0xffab80,.12);
      box(s*2.66,2.77,0,.58,.58,.56,0xff7da9,0,PI/4);
    }
    for(const i of [1,0,2]){
      const x=[0,-1.51,1.51][i],lit=!!(mask&(1<<i)),c=voiceColors[i];
      box(x,1.02,.32,1.34,1.43,.15,lit?c:0x714585,.16);
      box(x,1.02,.39,1.17,1.27,.18,0x251640,.13);
      if(lit){
        motif(box,i,x,1.85,.29,.86,.27);
        box(x-.13,.75,.52,.51,.37,.13,c,.03);
        box(x+.05,1.05,.52,.15,.82,.14,c);
        box(x+.18,1.4,.52,.44,.17,.13,c,0,-.31);
      }else{
        for(const s of ends)box(x,1.02,.52,.97,.2,.14,cream,0,s*PI/4);
      }
    }
  },lit);
}

function gate(){
  return solid((box,drum)=>{
    for(const s of ends){
      box(s*2.66,.82,0,.6,1.89,.63,spruce,.09);
      drum(s*2.66,1.89,0,.51,.35,.29,peach);
      for(let i=0;i<3;i++)box(s*(i+.4)*.78,.78,0,.39,1.27,.21,copper,0,.5*s);
    }
    for(const y of [.28,1.28])box(0,y,0,5.4,.17,.3,ink);
    box(0,1,.27,1.13,1.13,.18,cream,0,PI/4);
    for(const s of ends)box(0,1,.41,.88,.18,.13,ink,0,s*PI/4);
  },lit);
}
function fence(){
  return solid((box,drum)=>{
    for(const s of ends){
      for(const [v,h,c] of [[.04,.3,petrol],[.2,.085,peach]]){
        box(0,v,s*6.1,20.62,h,.33,c);
        box(s*10.1,v,0,.33,h,12,c);
      }
      for(let j=-5;j<=5;j++){
        const r=j===0?.19:.11;
        box(j*1.75,.26,6.09*s,.58,r,.27,cream);
      }
      for(let j=-5;j<=5;j+=2){
        box(s*10.76,-.48,j,1.34,1.35,1.97,petrol,.12);
        box(s*10.76,.22,j,1.39,.17,1.98,peach,.14);
      }
      for(const u of ends){
        drum(9.99*s,.08,6.02*u,.58,.45,.75,copper);
        drum(9.99*s,.5,6.02*u,.46,.46,.12,cream);
      }
    }
  },lit);
}
// Reuse the exact coral, icicles or vent that held the singer. The
// two sides are baked into the cage until the frame the lock breaks.
function cageSide(box,drum,island,s,shell){
  const light=voiceColors[island];
  const x=s*.88;
  box(x,0,0,.43,1.63,1.13,shell,.09);
  if(island===1){
    box(x,.24,.64,.34,1.4,.42,0x1baad0,.09,-.17*s);
    drum(x+s*.13,1.26,.64,.32,0,.71,light,4);
    drum(x+s*.06,.07,.68,0,.27,.99,cream,4);
  }else if(island===2){
    for(let i=0;i<3;i++){
      box(x,-.45+i*.57,0,.54,.14,1.22,light,.07);
      box(x,.32+i*.3,0,.51,.11,1.21,0x76363d,.06);
    }
    drum(x,1.17,0,.35,.3,.46,shell,6);
    drum(x,1.42,0,.28,.28,.06,light,6);
  }else{
    box(x,.56,.34,.26,1.21,.62,light,.08,.16*s);
    box(x+s*.22,.72,.34,.49,.28,.6,light,.08,.52*s);
    box(x+s*.39,.95,.34,.26,.61,.59,light,.07,-.12*s);
  }
}
const shellPaint=[0x086464,0x155281,0x34203b];
function freeCage(slot,group,age,y,scale){
  const p=slot.p;
  if(age>=.38)return;
  slot.sides??=ends.map(s=>{
    const m=solid((box,drum)=>cageSide(box,drum,p.index,s,shellPaint[p.index]),lit);
    m.name='Broken clasp';
    group.add(m);
    return m;
  });
  const u=sat(age/.38),pop=1-(1-u)**3;
  for(let i=0;i<2;i++){
    const s=ends[i],m=slot.sides[i];
    m.visible=true;
    m.position.set(p.bx+s*(.53+1.82*pop),y+2.63*u-3.44*u*u,p.bz-.35*u);
    m.rotation.set(-.32-.91*u,s*.46*u,-s*(.13+1.74*u));
    m.scale.setScalar(scale*(1-ease((u-.13)/.87)));
  }
}
function clearance(h,x,z){
  return (1-ease((abs(h.x-x)-.65)/1.84))*(1-ease((abs(h.z-z+.36)-1.18)/1.52));
}
function stand(p,t,h,clear,age,locked){
  const height=p.y+clear*.54*max(0,h.y);
  const held=3.07+.11*sin(t*2.7)+clear*1.65,base=1-.19*clear;
  const open=locked?0:ease(age/.39),pop=sin(PI*sat(age/.39));
  const hover=1.72+.19*sin(t*3)+clear*2.14;
  const lift=held+(hover-held)*open+.54*pop;
  return {height,base,held,lift,size:base*(1.14-.06*open+.19*pop)};
}
function noteOrigin(f){
  const h=f.ringFrom,p=yard.decks[f.checkpoint],t=f.sungAt;
  const {height,lift,size}=stand(p,t,h,clearance(h,p.bx,p.bz),h.age,false);
  const tilt=new T.Euler(-.32,.17*sin(t*1.8),.115*sin(t*4));
  const spot=new T.Vector3(0,2.13,.12).multiplyScalar(size).applyEuler(tilt);
  return {x:p.bx+spot.x,y:height+lift+spot.y,z:p.bz+spot.z,size:size*.49,tilt};
}
function islandSinger(slot,group,f,clear,reduce){
  const {p,singer:m}=slot,t=reduce?0:f.time;
  const age=!reduce&&p.index===f.opened?f.time-f.openedAt:Infinity;
  const saved=slot.style==='saved',locked=slot.style==='locked';
  const {height,base,held,lift,size}=stand(p,t,f.hero,clear,age,locked);
  freeCage(slot,group,age,height+held,1.14*base);
  // A hand can arrive during the pop. Blend the bell continuously from
  // the same height whether the rescue is immediate or several bars later.
  const arrival=saved&&!reduce&&f.sungAt&&p.index===f.checkpoint?f.time-f.sungAt:Infinity;
  const home=saved?ease(arrival/.52):0,bow=sin(PI*sat(arrival/.52));
  const rest=1.21+.42*max(0,sin(t*11.62))**3+clear*2.14;
  m.position.y=height+lift+(rest-lift)*home+1.14*bow;
  m.scale.setScalar(size+(.73*base-size)*home+.12*bow);
}
function singer(style,island,charged=false){
  return solid((box,drum)=>{
    bell(box,drum);
    const local=voiceMotifs[island]!=null;
    if(local)voiceCrest(box,drum,island,style==='locked');
    for(const s of ends){
      box(.285*s,.071,.845,local?.16:.12,.26,.075,mint,0,(local&&style==='locked'?-.32:.19)*s);
      if(style!=='locked'){
        box(.98*s,.22,0,.71,.26,.21,cream,0,.45*s);
        box(1.08*s,.043,0,.46,.19,.2,peach,0,.32*s);
      }
    }
    box(0,-.137,.852,.18,.131,.069,cream,0,style==='locked'?.6:0);
    if(style==='open'&&island!=null){
      // The same note is carried from its cage to its slot on the gate.
      // It is part of the singer's rigid mesh, even while the bell bobs.
      for(const rim of [true,false]){
        const shade=rim?rail:charged?goldNote:voiceColors[island]??ivory;
        const pad=rim?.15:0,z=rim?0:.12;
        const lift=local?.62:0;
        box(-.21,1.16+lift,z,.67+pad,.43+pad,.14,shade,0,.24);
        box(.01,1.57+lift,z,.2+pad,.95+pad,.14,shade);
        box(.21,1.93+lift,z,.61+pad,.28+pad,.14,shade,0,-.31);
      }
    }else if(style==='open'){
      for(const s of ends)box(s*.221,1.23,0,.65,.26,.2,cream,0,s*.63);
      box(0,1.96,0,.44,.44,.28,peach,0,PI/4);
    }else if(style==='locked'&&island!=null){
      // Keep the eyes and mouth clear behind coral, frost or a hot vent.
      const shell=shellPaint[island];
      // The small shackle carries the same silent X as the two bridges.
      // All three cages come off in one motion when a voice is unlocked.
      box(0,-.75,0,2.14,.27,1.19,shell,.09);
      box(0,-.84,.69,.86,.86,.21,rail,0,PI/4);
      for(const s of ends)box(0,-.84,.83,.77,.17,.12,ivory,0,PI/4*s);
      box(0,.74,0,1.98,.4,.83,shell,.1);
      for(const s of ends)cageSide(box,drum,island,s,shell);
    }else if(style==='locked'){
      for(const s of ends)box(.85*s,0,0,.4,1.58,.98,wallLock,.1);
      box(0,.74,0,1.98,.4,.83,petrol,.1);
    }else if(!local){
      box(.1,1,0,.16,.72,.15,mint);
      box(.231,1.3,0,.44,.24,.18,mint,0,-.29);
      box(-.035,.71,0,.41,.26,.22,mint,.06);
    }
  },lit);
}
const wallLock=0x325350;
function record(){
  const lp=solid((box,drum)=>{
    for(const [i,r] of [1.17,1.05,.93,.85,.53,.44,.12].entries()){
      drum(0,i*.035,0,r,r,.05,[peach,ink,spruce,ink,cream,copper,ink][i],20);
    }
    for(const s of ends)box(.67*s,.114,.33*s,.19,.02,.41,seafoam,0,0,-.39);
  },lit);
  lp.rotation.x=1.12;
  return lp;
}
// At the last stop the city runs out and an organ rises out of the canal.
// Its footlights pulse orange once the Bruiser loses his cool.
function organ(root,p=courts[finale]){
  const shell=solid((box,drum)=>{
    box(0,-2,-12,34,8,6,petrol,1.6);
    for(let j=-8;j<=8;j++){
      const x=j*1.76, h=5.3+abs(j)*.98+1.7*sin(j*j);
      drum(x,h*.5-1.95,-11,1.01,.91,h+4,j%2?spruce:pine,8);
      for(const [dy,r,c] of [[-.59,.98,bronze],[-.29,1.01,copper],[0,1.06,peach],[.16,.78,ink]])
        drum(x,h+dy,-11,r,r,.22,c);
      box(x,h-1.47,-10.09,.84,.85,.17,petrol);
      box(x,h-1.88,-10.01,.97,.12,.24,peach);
    }
    for(const s of ends){
      for(let j=1;j<=4;j++){
        const x=s*(12.58+j*1.8),z=-8.51+j*3,y=7.73-j*1.81;
        drum(x,y*.5-2.19,z,2.33,2.19,y+4.55,spruce);
        drum(x,y,z,2.36,2.36,.55,copper);
        drum(x,y+2,z,2.44,.11,3.52,pine);
        drum(x,y+3.94,z,.54,0,1.05,peach);
      }
      for(let j=0;j<3;j++)box(s*(3.7+j*1.52),5.38-j*.49,-8.28,1.16,1.14,.6,copper,0,PI/4);
      lamp(box,drum,s*9.67,.04,-8.27,1.38);
    }
    box(0,.41,-8.95,25,1.56,3.91,spruce,.49);
    box(0,.89,-8.92,25.28,.29,4.1,copper,.48);
    box(0,1.17,-8.92,25.44,.32,4.14,petrol,.48);
    for(let j=-11;j<=11;j++){
      box(j,1.38,-7.98,.91,.2,1.83,cream,.09);
      if(![2,6].includes((j+14)%7))box(j+.5,1.53,-8.3,.54,.32,1.23,petrol,.07);
    }
    box(0,4.43,-8.55,5.29,5.36,.91,bronze,0,PI/4);
    box(0,4.43,-8.08,4.68,4.71,.51,ink,0,PI/4);
    for(let j=-1;j<=1;j++){
      box(1.03*j,4.74,-7.69,.96,1.8,.44,copper,0,-j*.42);
      box(1.03*j,4.83,-7.46,.75,1.66,.18,peach,0,-j*.42);
      box(1.52*j,6.01-.12*abs(j),-7.51,.45,.45,.18,cream,0,PI/4);
    }
    box(0,3.38,-7.51,2.78,.47,.37,peach,.095);
  },lit);
  put(root,shell,p.x,p.y,p.z);
  const bulbs=solid(box=>{
    for(let j=-9;j<=9;j++)box(j,.54,-6.943,.49,.45,.12,cream,0,PI/4);
  },flat.clone());
  return put(root,bulbs,p.x,p.y,p.z);
}

function districtView(root,block){
  const {district:d,front}=block;
  const group=new T.Group();
  root.add(group);
  if(block.compact){
    group.add(solid((box,drum)=>{
      for(const p of block.steps.slice(1)){
        const {x,y,z,w,d}=p;
        drum(x,y-1.77,z,.08,1.52,1.86,0x152945,5);
        box(x,y-.65,z,w,1.22,d,0x193756,.49);
        box(x,y-.51,z,w+.08,.21,d+.08,cream,.48);
        box(x,y-.18,z,w,.34,d,0x007f84,.49);
        // Keep the mint rim, with a dark landing field behind Pip's mitts.
        box(x,y-.046,z,w-.3,.091,d-.3,0x58dec4,.39);
        drum(x,y,z,1.52,1.52,.021,0x134456,8);
        if(p===block.heart){
          box(x,y+.024,z,1.74,.026,.54,cream);
          box(x,y+.029,z,.54,.026,1.74,cream);
        }else for(const side of ends){
          box(x+.49*side,y+.022,z,1.22,.023,.38,cream,0,0,.56*side);
        }
      }
    },lit));
  }else group.add(street(block),backdrop(block));
  const landmark=block.compact?makeIslands():makeLandmark(d);
  if(block.compact)group.add(landmark.root);
  else put(group,landmark.root,0,-.06,front-11.14);
  const stages=[], gates=[],locks=block.compact?[chorusGate(0)]:null;
  let crossing;
  for(const r of block.roads){
    const span=put(group,ramp(block.compact?{...r,isles:true}:r),r.x,(r.a.y+r.b.y)/2,r.z);
    if(block.compact&&r.axis==='x')crossing=span;
    if(r.bonus)gates.push({r,span});
    if(r.gate>=0){
      const stop=put(group,locks?locks[0].clone():gate(),r.x,r.a.y,r.from-.14);
      gates.push({r,span,stop});
    }
  }
  const bonus=block.compact?block.heart:block.disc;
  const pickup=put(group,block.compact?spareHeart():record(),bonus.x,bonus.y+1.67,bonus.z);
  for(const p of block.decks)if(p.type==='court'){
    const floor=put(group,block.compact?yardFloor(p.index,p.w,p.d):court(d,p.index),p.x,p.y,p.z);
    stages.push({p,floor});
  }
  const bulbs=d===5?organ(group):null;
  const instrument=block.compact?makeSoundcheck(group,block.soundcheck,lit):null;
  return {group,stages,gates,locks,landmark,pickup,bonus,bulbs,crossing,instrument};
}
// On reaching a bell, Pip can face threats from either side, or a full
// court behind on Crown Peak. Bias the shot toward the middle of the deck.
// Use the continuous north/south coordinate so a bridge crossing, parry
// or automatic target swap never jolts the camera.
function courtPull(z){
  const middle=yard.decks[1],peak=yard.last;
  const depth=p=>ease((p.z+4.5-z)/(p.z+4.5-p.bz));
  return 3.35*depth(yard.first)*(1-ease((yard.first.bz-z)/12))+
    7.44*depth(middle)*(1-ease((middle.bz-z)/12))+
    7.55*depth(peak);
}

// The deck hardware stays solid so a cutaway never erases the foothold
// or turns a dormant vent into a stack of overlapping transparent faces.
const fixtures=new Set(['Obsidian vent','Frozen fault','Tide pool','Split shoe','Rail bed','Crown bed']);
function cutaway(rig,m,f,overview,pull,{x:pan=0,y:lift=0,z:back=0}={}){
  const h=f.hero,kind=m.kind;
  const tall=kind==='hammer'||kind==='flame'||kind==='icicle';
  const radius=m.halfWidth||m.r;
  let enabled=!overview&&kind!=='spring';
  let top=m.y+2*m.scale,base=m.y;
  if(kind==='flame'){
    const plume=rig.plume??=rig.root.getObjectByName('Flare tongue');
    enabled=enabled&&plume.visible;
    top=m.y+m.scale*(plume.position.y+plume.scale.y*4.37);
  }else if(kind==='icicle'){
    const fang=rig.fang??=rig.root.getObjectByName('Glacier fang');
    if(fang.visible){
      base=m.y+m.scale*fang.position.y;
      top=base+m.scale*fang.scale.y*5.73;
    }
    if(m.phase==='strike'||m.phase==='recover')base=m.y;
  }else if(kind==='hammer')top=m.y+m.scale*7.18;

  // Sample the sightline at the obstacle's depth. Allow for a character's
  // shoulders and for the depth of the solid, especially on the wide press.
  function cover(a){
    const dz=m.z-a.z,run=h.z+13.4+pull+back-a.z;
    const depth=kind==='rail'||kind==='saw'?.28:m.r*.74;
    if(run<.1||dz<=-depth||dz>=run+depth)return 0;
    const ratio=max(0,dz)/run;
    const dx=abs(a.x+(h.x+pan-a.x)*ratio-m.x);
    const margin=kind==='hammer'&&a!==h?1.96:1.3;
    if(dx>=radius+margin)return 0;
    const floor=f.height+a.y+(a.level||0);
    const slope=(f.height+11.7+.39*pull+lift-floor)/run;
    const low=floor+max(0,dz-depth)*slope;
    const high=floor+2.2+(dz+depth)*slope;
    return ease((radius+margin-dx)/1.38)*ease((dz+depth)/min(1,depth+.32))*
      ease((top-low)/1.05)*ease((high-base)/1.03);
  }
  let fade=enabled?cover(h):0;
  // A guard thrown behind the plume keeps its health bar and can recover
  // into another attack. Keep the figure visible through the entire hit.
  if(enabled&&kind==='flame')for(const a of f.foes){
    if(!a.dormant&&a.hp)fade=max(fade,.69*cover(a));
  }
  // The pools stay solid. Cut away only the raised claws in front of
  // the blue crab. A closing snap still shows the full warning footprint.
  if(enabled&&kind==='clam'&&f.started)for(const a of f.foes){
    if(a.kind==='pincer'&&a.hp&&!a.dormant)fade=max(fade,.91*cover(a));
  }
  if(enabled&&kind==='hammer'&&f.started)for(const a of f.foes){
    if(a.dormant||!a.hp)continue;
    const near=1-ease((hypot(h.x-a.x,h.z-a.z)-4.5)/2.5);
    fade=max(fade,.64*near*cover(a));
  }
  // See the next star through a passing roller without losing its leading
  // teeth or its own lane. Ignore notes that have already sounded.
  if(enabled&&kind==='crown'&&m.phase!=='idle')for(const a of f.foes){
    if(a.mode!=='conductor'||!a.locked||a.phase!=='wind'&&a.phase!=='strike')continue;
    for(let i=0;i<a.stars.length;i++){
      const q=a.stars[i],dz=m.z-q.z;
      if(abs(m.x-q.x)>radius+1||a.phase==='strike'&&a.p*a.duration>=SCORE.beats[i])continue;
      fade=max(fade,.66*ease((dz+2)/1.6)*ease((4-dz)/1.8));
    }
  }
  if(enabled&&tall&&m.z-h.z>-10&&fade<.95)for(const a of f.foes){
    if(a.dormant||!a.hp||a.phase!=='wind'&&a.phase!=='strike')continue;
    const warning=a.phase==='wind'?ease(a.p/.19):1-ease((a.p-.68)/.32);
    fade=max(fade,.91*warning*cover(a));
  }
  if(fade<.01&&!rig.veils)return;
  if(!rig.veils){
    rig.veils=[];
    rig.root.traverse(mesh=>{
      if(!mesh.isMesh||fixtures.has(mesh.name))return;
      const solid=mesh.material,veil=solid.clone();
      veil.transparent=true;veil.depthWrite=false;
      rig.veils.push({mesh,solid,veil});
    });
  }
  const alpha=1-fade*(tall?.96+.04*ease((m.z-h.z-m.r-1.1)/1.78):.82);
  for(const {mesh,solid,veil} of rig.veils){
    veil.opacity=alpha;veil.visible=alpha>.005;
    mesh.material=fade<.01?solid:veil;
  }
}
function canal(){
  return solid((box,drum,panel)=>{
    panel(0,-4.41,0,220,180,0x276070);
    for(let i=1;i<330;i++){
      const x=sin(i*321)*60,z=cos(i*33)*73;
      panel(x,-4.39,z,.67+(i*7%15)*.25,.13,i%7===0?0x81b0aa:0x397986);
      if(i%2===0)panel(x-.61,-4.396,z+.43,1.58,.11,0x3f8889);
    }
  },flat);
}
function sky(){
  const mesh=solid((box,drum)=>{
    for(let i=1;i<=114;i++){
      const x=sin(i*788)*42,y=8+abs(cos(i*8))*12;
      const w=.045+.104*abs(cos(i));
      box(x,y,0,w,w,.02,cream,0,PI/4);
    }
    for(let i=0;i<14;i++){
      const v=(i-6.5)*.25;
      box(-12.8,12.19+v,0,2*Math.sqrt(3.03-v*v),.26,.1,cream);
    }
  },new T.MeshBasicMaterial({vertexColors:true,fog:false}));
  return mesh;
}

// In combat the district slides under the court's local origin. Simulation,
// floor warnings and both combat cameras all retain their usual coordinates.
export class CityView{
  constructor(scene){
    this.root=new T.Group();
    this.root.name='The singing city';
    scene.add(this.root);
    this.camera=new T.PerspectiveCamera(51,1.6,.16,176);
    this.map=new T.OrthographicCamera(-59,59,36.875,-36.875,.1,180);
    this.fog=new T.Fog(0x477e82,24,74);
    this.districts=[];
    this.rim=fence();
    this.canal=canal();
    this.sky=sky();
    this.root.add(this.rim,this.canal,this.sky);
    this.pool=[];
    this.nearSingers=[];
    this.bells={open:singer('open'),saved:singer('saved'),locked:singer('locked')};

  }
  follow(f,dt,overview,reduce){
    const block=f.block,h=f.hero;
    const cam=this.camera,stage=f.entering;
    const blend=stage?ease(f.approach/entryTime):0;
    const fresh=f!==this.last;
    if(fresh){
      this.x=h.x;this.z=h.z;this.y=f.height;
      this.fork=new T.Vector3();
      this.last=f;this.trail=0;
      this.vista=ease((h.z+2)/9.65);
    }
    // Follow a burst promptly without pitching the horizon at dash speed.
    // A small amount of room behind Pip keeps a pursuer above the HUD.
    const k=reduce||!dt?1:1-Math.exp(-dt*(f.compact?13:11));
    this.x+=(h.x-this.x)*k;this.z+=(h.z-this.z)*k;this.y+=(f.height-this.y)*k;
    if(f.compact){
      const target=ease((this.z+2)/9.65);
      const cap=dt?dt*1.92:1;
      this.vista+=max(-cap,min(cap,(target-this.vista)*(dt?1-Math.exp(-dt*5):1)));
    }
    if(overview&&!stage){
      const map=this.map;
      const z=block.compact?-23.9:min((block.front+block.back)/2+5,h.z+22);
      map.zoom=block.compact?.82:1;
      map.updateProjectionMatrix();
      map.position.set(0,77,z+20);
      map.lookAt(0,0,z);
      return map;
    }
    const vista=f.compact?this.vista:ease((this.z-block.front-5)/11);
    const pull=f.compact?courtPull(this.z):0;
    const degrees=34-(f.compact?12:14.7)*vista+.76*pull;
    const angle=(degrees+(37.76-degrees)*blend)*PI/180;
    const dist=16.7+16*blend;
    const elevation=this.y-f.height;
    // Let the rear of the shot linger for a knockout if Pip sprints
    // away. Never pan to a remote defeat or change the horizon pitch.
    let tail=0;
    if(f.compact&&!reduce&&!stage){
      for(const a of f.foes){
        if(a.phase!=='die')continue;
        const depth=a.z-h.z,far=max(abs(a.x-h.x)-4,depth-11);
        tail=max(tail,3.42*ease((depth-6.8)/4.1)*(1-ease(far/6))*(1-ease((a.p-.63)/.3)));
      }
    }
    const focus=tail-this.trail;
    const follow=focus>0?8.1:4.5;
    this.trail+=reduce||!dt?focus:Math.sign(focus)*min(8.7*dt,abs(focus)*(1-Math.exp(-dt*follow)));
    const centerZ=this.z+pull+this.trail;
    cam.position.set(this.x+(stage?stage.x-this.x:0)*blend,
      (11.7+elevation+.39*pull-(f.compact?1.55:2.05)*vista)*(1-blend)+(1.14+dist*sin(angle))*blend,
      centerZ+(stage?stage.z-centerZ:0)*blend+(13.4*(1-blend)+dist*cos(angle)*blend));
    // From the first freed side bell, show the two ways across. Slide
    // inward at walking speed and ease back along the same sightline.
    // The extra room at the north rim keeps the bridge above the HUD.
    const fork=this.fork;
    const wings=f.mask&6,side=wings===2?-1:wings===4?1:0;
    const target=f.compact&&!reduce&&!stage?
      -side*8*ease((side*this.x-12)/16)*ease((-18-this.z)/10):0;
    const depth=hypot(fork.y,fork.z);
    const dx=target-fork.x,dz=abs(target)*(.46+.5*ease((-30-this.z)/5.5))-depth;
    const travel=hypot(dx,dz);
    const pan=fresh||reduce||stage||travel<.0001?1:min(7.2*dt/travel,1-Math.exp(-dt*6));
    const back=depth+dz*pan;
    fork.set(fork.x+dx*pan,back*sin(angle),back*cos(angle));
    cam.position.add(fork);
    cam.rotation.set(-angle,0,0);
    cam.fov=50+6*vista-(50+6*vista-25.75)*blend;
    cam.updateProjectionMatrix();
    return cam;
  }
  machinery(f,overview,reduce){
    // Reuse rigid parts as they scroll into range. There is no permanent
    // scene tree full of machines spanning all six districts.
    for(const part of this.pool)part.root.visible=false;
    if(!f.city)return;
    const pull=f.compact?courtPull(f.hero.z):0;
    for(const m of f.nearby){
      if(!overview&&(m.z>f.hero.z+12||abs(m.x-f.hero.x)>24+m.r))continue;
      let rig=this.pool.find(o=>!o.root.visible&&o.root.name===m.kind);
      if(!rig){
        rig=m.kind==='rail'?makeSawRail():m.kind==='crown'?makeCrownSweep():makeMachine(m.kind);
        rig.root.name=m.kind;
        this.pool.push(rig);this.root.add(rig.root);
      }
      const {root}=rig,r=m.surface;
      root.visible=true;
      root.scale.setScalar(m.scale);
      root.position.set(m.home,m.y,m.z);
      const angle=r.axis?Math.atan((r.b.y-r.a.y)/(r.to-r.from)):0;
      root.rotation.set(r.axis==='z'?-angle:0,0,r.axis==='x'?angle:0);
      if(m.kind==='spring'&&r.axis==='x')root.rotateY(-r.dir*PI/2);
      else if(m.kind==='saw'&&r.axis==='x')root.rotateY(PI/2);
      rig.update(m.phase,m.p,f.time,reduce,m.phase==='muted'?m.z-m.from:0);
      cutaway(rig,m,f,overview||!f.compact,pull,!reduce&&this.last===f?this.fork:undefined);
      if(f.compact&&f.approach){
        // Sink the roller into the arena on the way into the solo fight.
        root.scale.y*=max(.001,1-ease(f.approach/(entryTime*.65)));
        root.position.y-=ease(f.approach/(entryTime*.77));
      }
    }
  }
  warnings(d,f){
    if(f.approach)return;
    if(f.compact)drawCrossing(this.districts[6].instrument,d,f,this.still);
    for(const m of f.nearby){
      const {x,z,r,p,phase}=m;
      if(abs(x-f.hero.x)>17||abs(z-f.hero.z)>19||m.kind==='spring')continue;
      d.surface(m.surface,f.height);
      if(m.kind==='crown'){drawCrownWarning(f,m,d,this.still);continue}
      const hit=phase==='strike',wind=phase==='wind';
      if(!wind&&!hit)continue;
      const caught=hit&&m.contacts.has(f.hero)&&f.hero.inv&&f.hero.riposte;
      const color=caught?mint:hit||p>.79?0xff4625:0xffae32;
      d.disk(x,z,r,color,hit?.51:.16+.16*p);
      // Outline the exact contact radius on the outside of the metal lip.
      const fire=m.kind==='flame'&&f.compact,outer=r+(fire?.34:.22);
      d.arc(x,z,outer,fire?.44:.27,ink);
      d.arc(x,z,outer-(fire?.09:.04),fire?.24:.16,color,1,PI,2*PI*(hit?1:p));
      if(fire&&wind&&p>.79)d.arc(x,z,outer-.16,.09,cream,1,PI,2*PI*p);
      if(m.kind==='rail'){
        const end=m.home+4.5,len=end-x;
        d.strip((end+x)/2,z,len,2*r,0,color,.23);
        for(const side of ends){
          d.strip((end+x)/2,z+side*r,len,.19,0,ink);
          d.strip((end+x)/2,z+side*r,len,.1,0,color);
        }
      }
      if(wind)for(let j=0;j<4;j++){
        const a=j*PI/2,l=r+.47+.63*(1-p);
        d.arrow(x+l*sin(a),z+l*cos(a),a+PI,.64,ink);
        d.arrow(x+l*sin(a),z+l*cos(a),a+PI,.45,p>.84?cream:color);
      }
    }
    d.surface(f.surface,f.height);
    // Mint matches the open music stand. Amber stays with danger.
    // The floor route remains visible when a nearer enemy owns the lock.
    const p=f.surface;
    if(f.compact&&p.type==='court'&&f.ringing(p.index)&&!f.approach){
      const dx=p.bx-f.hero.x,dz=p.bz-f.hero.z,len=hypot(dx,dz);
      const a=Math.atan2(dx,dz);
      const phase=this.still?0:(f.time*1.8)%1;
      for(let j=0;j<3&&len>3.7;j++){
        const k=1.66+(j+phase)*(len-3)/3;
        const x=f.hero.x+sin(a)*k,z=f.hero.z+cos(a)*k;
        const alpha=.89*sin(PI*(j+phase)/3);
        d.arrow(x,z,a,1.12,ink,alpha);
        d.arrow(x,z,a,.82,mint,alpha);
      }
      // An open music stand, never another round blast radius. The
      // mint route ends here. The inked quaver matches the gate inlays.
      const x=p.bx,z=p.bz;
      if(p===yard.last){
        for(const rim of [true,false]){
          const c=rim?rail:mint,w=rim?.38:.17;
          d.strip(x-.72,z,w,2.45+w,-.63,c);
          d.strip(x+.51,z-.29,w,1.73+w,.63,c);
          d.strip(x,z+.99,2.88+w,w,0,c);
        }
        return;
      }
      for(const rim of [true,false]){
        const c=rim?rail:mint,w=rim?.32:.16;
        for(const s of ends){
          d.strip(x+s*1.31,z,w,1.44+w,0,c);
          d.strip(x+s*.99,z+.72,.64+w,w,0,c);
        }
        const pad=rim?.18:0,paint=rim?rail:ivory;
        d.strip(x-.2,z+.59,.68+pad,.51+pad,.27,paint);
        d.strip(x+.04,z,.22+pad,1.39+pad,0,paint);
        d.strip(x+.29,z-.57,.71+pad,.32+pad,-.31,paint);
      }
    }
  }
  update(f,overview,reduce){
    this.still=reduce;
    this.tagged=null;
    this.machinery(f,overview,reduce);
    const explore=!!f.city,isles=!!(f.compact||f.short),stage=explore?null:isles?yard.last:courts[f.index];
    const mask=f.mask||0,t=reduce?0:f.time;
    const x=explore?0:stage.x,y=explore?f.height:stage.y,z=explore?0:stage.z;
    const heroZ=explore?f.hero.z:z;
    this.nearSingers.length=0;
    this.root.position.set(-x,-y,-z);
    if(isles&&(!explore||f.approach)&&!this.recital){
      const p=yard.last;
      this.recital=put(this.root,makeRecital(),p.x,p.y,p.z);
    }
    if(this.recital){
      this.recital.visible=isles&&(!explore||!!f.approach);
      if(this.recital.visible)this.recital.play(f,explore&&!reduce?ease(f.approach/entryTime):1,reduce);
    }
    this.rim.visible=!isles&&!explore&&!f.relay;
    this.rim.position.set(x,y,z);
    this.rim.scale.y=reduce?1:.1+.9*ease(f.time*2.8);
    this.canal.position.z=Math.round(heroZ/50)*50;
    this.sky.visible=!isles&&explore&&!overview;
    this.canal.visible=!isles;
    if(isles&&!this.tide)this.root.add(this.tide=highTide());
    if(this.tide){
      this.tide.visible=isles;
      if(isles)this.tide.dusk(overview?0:ease((-heroZ-32)/10),t,overview);
    }
    this.fog.color.setHex(isles?0x86a3bf:0x477e82);
    this.sky.position.set(f.hero.x*.82,0,heroZ-38);
    this.fog.near=overview?95:isles?26:explore?30:34;
    this.fog.far=overview?165:isles?127:explore?79:60;
    const d=f.district;
    for(const district of this.districts)if(district)district.group.visible=false;
    for(const block of isles?[yard]:blocks){
      const j=block.compact?6:block.district;
      const visible=block.compact||d===j||explore&&heroZ>block.back-(overview?26:15)&&heroZ<block.front+(overview?53:50);
      if(!visible)continue;
      const district=this.districts[j]??=districtView(this.root,block);
      const {group,gates,landmark,stages,pickup,bonus}=district;
      group.visible=true;
      if(district.crossing){
        district.instrument.update(f,explore&&!f.approach&&mask===7,reduce);
        // Send the arrows toward the missing singer whichever side Pip took.
        const west=!!(mask&2),east=!!(mask&4);
        // With two equal choices, keep the last direction on the bridge.
        // Passing the middle of a platform shouldn't spin the chevrons.
        if(west!==east)district.crossing.rotation.y=east?-PI/2:PI/2;
        else if(f.surface===yard.decks[2])district.crossing.rotation.y=-PI/2;
        else if(f.surface===yard.first||f.surface===yard.decks[1])district.crossing.rotation.y=PI/2;
      }
      if(district.bulbs){
        const fury=f.foes.some(a=>a.enraged);
        district.bulbs.material.color.setRGB(1,fury?.25+.22*sin(t*6):1,fury?.17:1);
      }
      for(const {span,r,stop} of gates){
        span.visible=openRoad(mask,r,f.records);
        if(stop){
          stop.visible=!span.visible;
          if(block.compact){
            if(stop.visible)stop.geometry=(district.locks[mask]??=chorusGate(mask)).geometry;
            const open=f.sungAt&&!reduce?ease((f.time-f.sungAt)/.49):1;
            span.position.y=(r.a.y+r.b.y)/2-4*(1-open);
          }
        }else if(span.visible){
          const rise=!reduce&&f.pickedAt&&j===d?ease((f.time-f.pickedAt)/.38):1;
          span.position.y=(r.a.y+r.b.y)/2-6*(1-rise);
        }
      }
      pickup.visible=explore&&(block.compact?!f.heart:!found(f.records,block.district));
      pickup.rotation.y=(block.compact?.29:.54)*sin(t*2.25);
      pickup.position.y=bonus.y+1.63+.22*sin(3.31*t);
      if(block.compact&&pickup.visible){
        const pulse=t*1.36%1;
        const thump=sin(PI*sat(pulse/.18))+.51*sin(PI*sat((pulse-.24)/.16));
        const near=overview?1:ease((12-hypot(f.hero.x-bonus.x,heroZ-bonus.z))/5);
        pickup.scale.setScalar(.63+near*(.37+.107*thump));
      }
      if(!block.compact)landmark.root.visible=overview||heroZ>block.front-16;
      if(block.compact){
        if(this.ringFrom!==f.ringFrom){
          this.ringFrom=f.ringFrom;
          this.origin=f.ringFrom?noteOrigin(f):null;
        }
        landmark.update(t,explore?mask:7,reduce,heroZ,overview,f.hero.x,f.checkpoint,f.sungAt,
          !explore||f.approach>=.09,{golden:f.short?.golden,origin:this.origin});
        if(landmark.note.visible)this.nearSingers.push(landmark.note);
      }
      else landmark.update(t,voicesIn(mask,block.district),reduce,heroZ,overview);
      for(const slot of stages){
        const {p,floor}=slot;
        if(slot.sides)for(const part of slot.sides)part.visible=false;
        floor.visible=!(f.relay&&stage===p);
        if(block.compact&&p===yard.last){
          concertFloor(slot,!explore?1:reduce?Number(!!f.approach):ease(f.approach/entryTime));
        }
        if(!explore){
          if(slot.singer)slot.singer.visible=false;
          continue;
        }
        const style=f.ringing(p.index)?
          'open':found(mask,p.index)?'saved':'locked';
        const charged=block.compact&&style==='open'&&goldReady(f,p.index);
        const key=charged?'gold':style;
        if(key!==slot.style){
          if(slot.singer)group.remove(slot.singer);
          slot.style=key;
          slot.singer=block.compact?((slot.models??={})[key]??=
            p===yard.last?makeTriangle(style==='open'):singer(style,p.index,charged)):this.bells[style].clone();
          group.add(slot.singer);
        }
        const m=slot.singer, active=style==='open', saved=style==='saved';
        const captive=block.compact&&style==='locked'&&p!==yard.last;
        m.visible=p!==f.entering||f.approach<.31;
        m.position.set(p.bx??p.x,p.y,p.bz??p.z);
        // A singer floats above Pip when he runs underneath. Leave the
        // hit point, feet and Prism readable even on a point-blank rescue.
        const h=f.hero;
        const clear=overview?0:clearance(h,m.position.x,m.position.z);
        const unlock=!reduce&&active&&f.opened===p.index?sin(PI*sat((f.time-f.openedAt)/.38)):0;
        if(block.compact&&p!==yard.last)islandSinger(slot,group,f,clear,reduce||overview);
        else if(!block.compact){
          const lift=saved?.42*max(0,sin(t*11.62))**3:active?.19*sin(t*3):0;
          const s=(active?1.08:saved?.73:.87)*(p===f.entering?1-ease(f.approach/.31):1);
          const rescue=saved&&f.checkpoint===p.index&&f.sungAt&&!reduce?
            sin(PI*sat((f.time-f.sungAt)/.52)):0;
          m.position.y+= (saved?1.21:active?1.72:.97)+lift+rescue*1.76+unlock*.77+clear*(2.14+.54*max(0,h.y));
          m.scale.setScalar(s*(1+.31*rescue+.26*unlock-.19*clear));
        }
        if(block.compact&&!overview&&!f.approach&&p!==yard.last){
          const intro=p===yard.first&&captive&&(!f.started||f.time-f.startedAt<.9);
          if(intro||f.bell?.index===p.index)this.tagged={m,id:p.index,intro,charged};
        }
        if(block.compact&&m.visible&&hypot(h.x-p.bx,h.z-p.bz)<11)this.nearSingers.push(m);
        if(p===yard.last){
          // The arch is already full. Swing beneath Kit’s alcove, then
          // kick back and lift away as the concert stage folds out.
          const strike=f.approach,hit=reduce?0:sin(PI*sat(strike/.22));
          const swing=reduce?0:.074*sin(t*3);
          m.scale.setScalar((active?.88:.72)*(1+.19*unlock+.21*hit)*(1-ease((strike-.135)/.2)));
          m.position.y=p.y+1.59+1.48*clear+.42*unlock+1.29*ease(strike/.3);
          m.position.x+=1.37*swing+.51*hit;
          m.rotation.set(-.56-.24*hit,.76*hit,swing+.42*hit);
        }else m.rotation.set(-.32,saved?.34*sin(t*4):.17*sin(t*1.8),active?.115*sin(t*4):0);
      }
    }
  }
  // Anchor the first introduction and the rescue prompt to the projected
  // singer. Unlock, jump and rescue can move its crest by several metres.
  // The bar and the action pose take priority over the name.
  rescueTag(view,free,reserve){
    if(!this.tagged)return;
    const {m,id,intro,charged}=this.tagged,c=view.ctx;
    const {top,left,right,bottom}=view.meshBox(m);
    const singer=route[id].name.toUpperCase();
    const name=intro?singer:charged?'GOLD READY':view.touch?'TAP RING':'V  ·  FREE '+singer;
    c.save();
    c.font='italic 1000 30px Arial Black, sans-serif';
    const w=Math.ceil(c.measureText(name).width/2)+19;
    const x=(left+right)/2+(intro?18:0),y=top-42;
    const ink='#10162e',color=charged?'#ffde43':'#73ffe0';
    // If the open note is against the HUD, tuck the name on the
    // outside of the stand instead of drawing it through the note.
    const side=id===2?1:-1;
    const poses=[[x,y,0]];
    if(!intro)poses.push([side>0?right+w+25:left-w-25,(top+bottom)/2,side]);
    for(const [px,py,edge] of poses){
      if(px<w+20||px>1580-w||py<117||py>818||!free(px,py,w+8,31))continue;
      reserve(px,py,w+8,31);
      c.translate(px,py);
      c.beginPath();c.moveTo(7-w,-23);c.lineTo(w+7,-23);c.lineTo(w-7,23);
      if(!edge){c.lineTo(10,23);c.lineTo(0,34);c.lineTo(-10,23)}
      c.lineTo(-w-7,23);c.closePath();
      c.lineWidth=6;c.strokeStyle=ink;c.stroke();
      c.fillStyle=intro||charged?color:ink;c.fill();
      c.fillStyle=intro||charged?ink:color;c.fillText(name,0,1);
      break;
    }
    c.restore();
  }
  labels(view,f,overview){
    if(f.approach)return;
    const c=view.ctx,block=f.block;
    const panel='#132f36',mint='#76ffe0',gold='#ffde43',pale='#fff3d5';
    c.save();
    c.lineJoin='round';c.lineCap='round';c.textAlign='center';c.textBaseline='middle';
    function tag(x,y,text,color){
      c.font='italic 1000 28px Arial Black, sans-serif';
      const half=c.measureText(text).width*.5+18;
      if(x-half<14||x+half>1586||y<112||y>819)return;
      c.fillStyle=panel;c.beginPath();
      c.moveTo(x-half+4,y-23);c.lineTo(x+half+4,y-23);c.lineTo(x+half-4,y+23);
      c.lineTo(x+10,y+23);c.lineTo(x,y+34);c.lineTo(x-10,y+23);c.lineTo(x-half-4,y+23);
      c.closePath();c.fill();
      c.fillStyle=color;c.fillText(text,x,y+1);
    }
    for(const p of block.decks){
      if(p.type!=='court')continue;
      const n=p.index, active=f.ringing(n), saved=found(f.mask,n);
      if(block.compact&&!overview&&n!==finale)continue;
      const h=f.hero;
      if(!overview&&(!active||f.targetFoe&&f.targetFoe.kind!=='bell'||hypot(h.x-p.x,h.z-p.z)>24||abs(h.x-p.x)<2.1&&h.z<p.z-1))continue;
      point.set(p.bx??p.x,p.y-f.height+(overview?4.8:5.25),p.bz??p.z).project(view.camera);
      if(point.z>1||point.z< -1||point.y>.89)continue;
      const title=block.compact&&n===finale?(overview?'CROWN PEAK':'DUEL'):(saved?'♫  ':'')+route[n].name.toUpperCase();
      tag(800+point.x*800,overview?max(114,500-point.y*500-(block.compact&&n===finale?69:39)):500-point.y*500,title,saved?mint:active?gold:'#91b5b5');
    }
    if(overview){
      const [x,y]=view.screen(f.hero.x,1,f.hero.z);
      c.fillStyle=panel;c.beginPath();c.arc(x,y,19,0,2*PI);c.fill();
      c.fillStyle='white';c.beginPath();c.arc(x,y,12,0,2*PI);c.fill();
      if(block.compact?!f.heart:!found(f.records,f.district)){
        const p=block.compact?block.heart:block.disc,[a,b]=view.screen(p.x,p.y-f.height+2,p.z);
        tag(a,b-37,block.compact?'SPARE HEART':'SHORTCUT',block.compact?'#ff9db8':pale);
      }
    }else{
      // The street map uses the collision graph. No separate waypoint list.
      const mid=block.compact?-24.8:min((block.front+block.back)/2+3,f.hero.z+22);
      const scale=block.compact?2.16:2.8;
      if(block.compact){
        // Clear a sightline while the local cage or an attacking guard
        // crosses under the map. The full map is always available on F.
        const clear=(x,y,z)=>{
          point.set(x,y,z).project(view.camera);
          const dx=abs(680+point.x*800),dy=abs(300-point.y*500);
          c.globalAlpha=min(c.globalAlpha,ease((max(dx,dy)-109)/69));
        };
        const p=f.surface;
        if(p.type==='court'&&!found(f.mask,p.index))clear(p.bx,2.7,p.bz);
        for(const a of f.foes)if(!a.dormant&&a.hp&&(a.phase==='wind'||a.phase==='strike'))
          clear(a.x,1.65+a.y+a.level,a.z);
      }
      c.translate(block.compact?120:177,200);
      c.fillStyle=block.compact?'rgba(17,22,47,.87)':'rgba(14,45,47,.88)';
      const half=block.compact?87:146;
      c.beginPath();c.roundRect(-half,-94,2*half,188,17);c.fill();
      c.beginPath();c.roundRect(6-half,-88,2*half-12,176,12);c.clip();
      c.scale(scale,scale);c.translate(0,-mid);
      const line=(a,b,color,w)=>{
        c.strokeStyle=color;c.lineWidth=w;c.beginPath();
        c.moveTo(a.x,a.z);c.lineTo(b.x,b.z);c.stroke();
      };
      if(block.compact){
        const floor=(p,col,inset=0)=>{
          c.fillStyle=col;c.beginPath();
          c.roundRect(p.x-p.w/2+inset,p.z-p.d/2+inset,p.w-2*inset,p.d-2*inset,1.2);c.fill();
        };
        for(const r of block.roads){
          if(openRoad(f.mask,r))floor(r,'#8ed3b5');
          if(r.gap){c.fillStyle=panel;c.fillRect(r.x-r.w/2,r.gap.end,r.w,r.gap.start-r.gap.end)}
        }
        for(const p of block.decks){
          if(p.type!=='court'){
            if(p.requires&&!openRoad(f.mask,p))continue;
            if(p===block.soundcheck){
              floor(p,f.soundcheck?.returned?'#67f8c4':'#ffeacc');
              for(const x of [-2,0,2]){
                c.fillStyle=panel;
                c.fillRect(x-.48,p.z-p.d*.5,.96,2.18);
              }
              continue;
            }
            floor(p,p===block.heart&&!f.heart?'#ff6493':'#7ad6be');
            if(p===block.heart&&!f.heart){
              c.fillStyle='#fffbe8';c.fillRect(p.x-1.45,p.z-.47,2.9,.94);c.fillRect(p.x-.47,p.z-1.45,.94,2.9);
            }
            continue;
          }
          const saved=found(f.mask,p.index);
          const open=f.ringing(p.index);
          floor(p,saved?'#5fdaba':open?'#f7d86a':'#79a399');
          floor(p,'#'+paints[p.index].field.toString(16),.8);
          c.fillStyle=saved?mint:open?gold:p.index===finale?'#8da1a1':pale;
          if(p===yard.last){
            c.beginPath();c.moveTo(p.bx+2.8,p.bz+.39);c.lineTo(p.bx,p.bz-4.28);
            c.lineTo(p.bx-3.6,p.bz+1.94);c.lineTo(p.bx+3.6,p.bz+1.94);
            c.strokeStyle=open?mint:gold;c.lineWidth=1.37;c.lineJoin='round';c.stroke();
            continue;
          }
          c.save();c.translate(p.bx,p.bz);c.rotate(PI/4);
          c.fillRect(-2,-2,4,4);
          if(!saved&&!open){c.fillStyle=panel;c.fillRect(-1,-1,2,2)}
          c.restore();
        }
      }else{
        for(const r of block.roads)if(openRoad(f.mask,r,f.records))line(r.a,r.b,r.bonus?'#ffad6a':'#78aba2',2.8);
        if(found(f.mask,block.last.index))line(block.last,{x:0,z:block.back-22},mint,3);
        for(const p of block.steps.slice(1)){
          c.fillStyle=found(f.records,f.district)?'#78aba2':'#ffac70';
          c.fillRect(p.x-1.5,p.z-1.5,3,3);
        }
        for(const p of block.decks)if(p.type==='court'){
          const n=p.index;
          c.fillStyle=panel;c.fillRect(p.x-5,p.z-4.6,10,9.2);
          c.fillStyle=found(f.mask,n)?mint:f.ringing(n)?gold:'#627f81';
          c.fillRect(p.x-4,p.z-3.5,8,7);
        }
      }
      for(const a of f.foes)if(a.hp){
        c.fillStyle='#ff804d';c.beginPath();c.arc(a.x,a.z,1.37,0,2*PI);c.fill();
      }
      const h=f.hero;
      c.translate(h.x,block.compact?h.z:min(mid+29,max(mid-29,h.z)));c.rotate(-h.yaw);
      c.fillStyle='#fff';c.strokeStyle=panel;c.lineWidth=1.2;
      c.beginPath();c.moveTo(0,5.5);c.lineTo(3.6,-3.1);c.lineTo(0,-1.87);c.lineTo(-3.6,-3.1);c.closePath();c.stroke();c.fill();
    }
    c.restore();
  }
}
