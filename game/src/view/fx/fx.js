// The stage answers every action, in cut paper. Pip's answers are round or
// bladed, white and pink. The bullies' answers are square, yellow and red.
// Everything snaps open, holds for a beat and is gone.
import * as T from 'three';
import {ink,red,blue,gold} from '../../core/palette.js';
import {clamp01} from '../../core/math.js';
import {SHOUT} from '../../game/foes/hires.js';
import {makeMarks} from './marks.js';
import {makeMotes,DOT,CUBE,GLASS} from './motes.js';
import {makeBursts} from './burst.js';
import {makeCuts} from './cuts.js';

const {sin,cos,abs,PI,max,min,ceil,floor,random,exp,hypot,tan}=Math,TAU=2*PI;
const white=0xffffff,pink=0xff2f9a,rose=0xc4126f;
const dust=0xfff1d6,shade=0xe2bd92,soot=0x4a4358;
const bully=[red,gold,blue,red,ink,gold],party=[pink,white,ink,white,pink],wood=[0xd98e4f,0x9c5a3a,red,gold];
const quiet=()=>{};
// One long smear in three bristles: across, how far back, how wide, colour.
const bristles=[[0,1,.27,white],[.15,.78,.1,pink],[-.17,.6,.08,white]];

export function makeFx(scene,{reduce=false}={}){
  const lens=new T.Matrix4().makeRotationX(-.6);
  const marks=makeMarks(scene,lens),motes=makeMotes(scene),cuts=makeCuts(scene,lens,{reduce});
  const {cut,facing,streak}=cuts,{emit}=motes,some=n=>reduce?ceil(n*.4):n;
  const bursts=makeBursts(scene,{reduce,cut});
  let kick=0,flow=0,clock=0,gust=0,felled=-9;
  // What makes him faster also makes the frame of the picture surge.
  const boosts=new Set(['flowUp','fling','slingGo','follow','hook','cable','counter','kick','bounce']);
  const thump=k=>{if(!reduce)kick=max(kick,k);};
  const ground=(e,below=1)=>e.groundY??e.y-below;

  // ---------------------------------------------------------------- phrases
  function star(x,y,z,r,life,a=white,b=pink,n=9){const o=cut('star',x,y,z,r,life,a,b);o.n=n;return o;}
  // One blow, one star. A hit, a counter and a knock-out can all land on the same
  // spot at once, and only the greatest of them is drawn.
  const last={o:null,rank:0,x:0,y:0,z:0,at:-1,life:0};
  const fresh=e=>last.o&&clock-last.at<.07&&hypot(e.x-last.x,e.y-last.y,e.z-last.z)<1.8;
  function claim(o,rank,e){
    // The pool hands shapes out again: only end the one it still is.
    if(fresh(e)&&last.o!==o&&last.o.kind==='star'&&last.o.life===last.life)last.o.live=false;
    last.o=o;last.rank=rank;last.x=e.x;last.y=e.y;last.z=e.z;last.at=clock;last.life=o.life;
    return o;
  }
  function blow(rank,e,r,life,n=9,a=white,b=pink){
    if(fresh(e)&&last.rank>rank)return null;
    const o=star(e.x,e.y,e.z,r,life,a,b,n);
    o.aim=facing(e.yaw||0);o.pull=1.2;
    return claim(o,rank,e);
  }
  function shards(x,y,z,r,life,n,w=.05,a=white,b=pink){const o=cut('shards',x,y,z,r,life,a,b);o.n=some(n);o.w=w;return o;}
  function ring(x,y,z,r,life,w,a=white,b=pink){const o=cut('ring',x,y,z,r,life,a,b);o.w=w;return o;}
  function floorRing(x,y,z,r,life,w,a=white,b=pink){const o=ring(x,y,z,r,life,w,a,b);o.flat=true;o.aim=random()*TAU;return o;}
  // The bullies' own ring is a box.
  function box(x,y,z,r,life,w,a=gold,b=red,flat=false){const o=ring(x,y,z,r,life,w,a,b);o.square=true;o.even=true;o.turn=PI/4;o.flat=flat;if(flat)o.turn=0;return o;}
  function puffs(x,y,z,n,speed,size,life=.42,a=dust,b=shade){
    n=some(n);
    const turn=random()*TAU;
    for(let i=0;i<n;i++){
      const t=turn+i*TAU/n,v=speed*(.8+.4*random()),k=size*(.75+.5*random());
      const o=cut('cloud',x+.2*sin(t),y+k*.7,z+.2*cos(t),k,life*(.8+.4*random()),a,b,0);
      o.vx=v*sin(t);o.vz=v*cos(t);o.vy=.5;o.n=5+i%3;o.hold=.3;o.drag=6;
    }
  }
  function chips(x,y,z,n,speed,size,palette=bully,yaw=null,floorY=y-1.2,life=.7){
    n=some(n);
    for(let i=0;i<n;i++){
      const a=yaw===null?random()*TAU:yaw+(random()-.5)*1.9,v=speed*(.55+.7*random());
      const o=emit(CUBE,palette[i%palette.length],x,y,z,v*sin(a),speed*(.55+.55*random()),v*cos(a),size*(.6+.8*random()),life*(.75+.5*random()));
      o.g=22;o.spin=(random()-.5)*26;o.floor=floorY;
    }
  }
  function confetti(x,y,z,n,speed,palette=party){
    n=some(n);
    for(let i=0;i<n;i++){
      const a=random()*TAU,v=speed*random()*.55;
      const o=emit(DOT,palette[i%palette.length],x,y,z,v*sin(a),speed*(.6+.5*random()),v*cos(a),.05+.05*random(),1+.7*random());
      o.g=6.5;o.drag=1.3;
    }
  }
  // Square sparks off iron: hot, thin, thrown backwards.
  function sparks(e,n,v,hot=gold){
    const s=sin(e.yaw||0),c=cos(e.yaw||0);
    for(let i=0;i<some(n);i++){
      const w=(random()-.5)*v,o=emit(CUBE,i%2?hot:white,e.x,e.y+.12,e.z,-s*v+c*w,1.5+2.5*random(),-c*v-s*w,.055,.3);
      o.g=14;o.stretch=2;
    }
  }
  function crack(x,y,z,r,n=6,w=.07,life=.9){const o=cut('crack',x,y,z,r,life,ink,0,0);o.flat=true;o.n=n;o.w=w;o.hold=.62;o.turn=random()*TAU;return o;}

  // Long celebrations run themselves.
  const showers=Array.from({length:3},()=>({left:0}));
  function shower(x,y,z,left,rate,spread,rain){
    const s=showers.find(o=>o.left<=0)||showers[0];
    s.left=left;s.x=x;s.y=y;s.z=z;s.rate=reduce?rate*.35:rate;s.spread=spread;s.rain=rain;s.owed=0;
  }
  function pour(dt){
    for(const s of showers){
      if(s.left<=0)continue;
      s.left-=dt;s.owed+=dt*s.rate;
      while(s.owed>=1){
        s.owed--;
        const a=random()*TAU,r=s.spread*Math.sqrt(random()),i=(random()*party.length)|0;
        const x=s.x+r*sin(a);
        let z=s.z-1.5+r*cos(a);
        // Behind him, never on the lens or in front of his face.
        if(z>s.z+(abs(x-s.x)<1.1?-.6:1.2))z-=5;
        if(s.rain&&random()<.42){
          const o=emit(GLASS,[pink,white,rose][i%3],x,s.y+7+2*random(),z,0,-2,0,.17+.05*random(),2);
          o.g=15;o.floor=s.y;o.bounce=.55;
        }else{
          const o=emit(DOT,party[i],x,s.y+5+3*random(),z,random()-.5,-1,random()-.5,.05+.05*random(),2.1);
          o.g=1.6;o.drag=.6;o.floor=s.y;o.bounce=0;
        }
      }
    }
  }

  const on={
    // ------------------------------------------------------------ Pip moves
    jump(e){puffs(e.x,e.y,e.z,4,3,.19,.3);floorRing(e.x,e.y,e.z,.8,.24,.12,white,0).c=0;},
    handup(e){
      // His own two palms were the step.
      const s=sin(e.yaw||0),c=cos(e.yaw||0);
      for(const d of [-1,1]){const o=star(e.x+d*.34*c,e.y-.05,e.z-d*.34*s,.34,.24,white,pink,6);o.r0=.6;}
      floorRing(e.x,e.y-.1,e.z,1.2,.34,.2);
    },
    land(e){
      const k=clamp01(((e.power??5)-2)/14);
      if(k<=0)return;
      puffs(e.x,e.y,e.z,4+4*k,2.4+4*k,.17+.17*k,.34+.1*k);
      if(k>.3)floorRing(e.x,e.y,e.z,.9+1.1*k,.28,.15,white,0);
      if(k>.75){crack(e.x,e.y,e.z,.8+.5*k,5,.05,.6);thump(.25*k);}
    },
    skid(e){
      const s=sin(e.yaw||0),c=cos(e.yaw||0);
      for(let i=0;i<some(3);i++){
        const o=cut('cloud',e.x+(random()-.5)*.3,e.y+.14,e.z+(random()-.5)*.3,.17+.08*random(),.34,dust,shade,0);
        o.vx=s*2.4;o.vz=c*2.4;o.vy=.8;o.n=5;o.hold=.3;
      }
    },
    step(e){const o=cut('cloud',e.x,e.y+.1,e.z,.11,.24,dust,shade,0);o.n=5;o.hold=.25;o.vy=.4;},
    ledge(e){shards(e.x,e.y+.05,e.z,.42,.18,5,.035);puffs(e.x,e.y,e.z,2,1.2,.11,.28);},
    hoist(e){puffs(e.x,e.y,e.z,3,2.2,.15,.3);},
    bounce(e){
      const k=e.power||1;
      floorRing(e.x,e.y,e.z,.9+.45*k,.32,.2+.05*k);
      const o=shards(e.x,e.y+.1,e.z,1+.5*k,.26,3+2*k,.05);o.aim=PI/2;o.fan=1.3;
      puffs(e.x,e.y,e.z,3+k,2.6+k,.17+.03*k,.32);
      if(k>1)thump(.08*k);
    },
    fall(e){puffs(e.x,e.y,e.z,5,2,.3,.6,white,0xffc2dd);},
    respawn(e){
      const o=floorRing(e.x,e.y,e.z,1.5,.6,.24);o.hold=.5;
      for(let i=0;i<some(12);i++){
        const a=i*TAU/6,s=emit(DOT,party[i%5],e.x+.6*sin(a),e.y+.1,e.z+.6*cos(a),0,3.4,0,.07,.55);
        s.age=-i*.022;s.drag=1.5;
      }
    },

    // ------------------------------------------------------------ Pip's fists
    punch:quiet,
    double(e){const o=shards(e.x,e.y,e.z,1.1,.18,4,.07);o.aim=facing(e.yaw||0);o.fan=.8;},
    mittBack(e){const o=star(e.x,e.y,e.z,.17,.12,white,0,5);o.edge=.03;},
    hit(e){
      const k=min(1.6,e.power||1),aim=facing(e.yaw||0);
      // A star that leans the way the blow was going, and splinters ahead of it.
      const o=blow(1,e,.42+.17*k,.2+.03*k);
      if(o){o.wide=.55;o.hold=.45;}
      const s=shards(e.x,e.y,e.z,1.35+.4*k,.24,4+k,.075);s.aim=aim;s.fan=1.5;s.r0=.42;
      chips(e.x,e.y,e.z,3+3*k,5.5,.16,bully,e.yaw??null,ground(e));
      thump(.16*k);
    },
    // He read the bully right. The best hit in the game.
    counter(e){
      const k=e.power>1?1.25:1,aim=facing(e.yaw||0);
      let o=cut('slash',e.x,e.y,e.z,3.3*k,.3,white,pink);o.aim=aim;o.w=.17*k;o.hold=.35;o.pull=1.2;
      o=cut('slash',e.x,e.y,e.z,1.8*k,.26,white,0);o.aim=aim+PI/2;o.w=.11*k;o.hold=.3;o.pull=1.2;
      o=blow(3,e,1.1*k,.32,12);
      if(o){o.r0=.4;o.wide=.5;o.hold=.45;}
      o=shards(e.x,e.y,e.z,2.5*k,.36,11,.09);o.r0=.5;
      floorRing(e.x,ground(e),e.z,2.2*k,.4,.26);
      thump(.42*k);
    },
    clink(e){
      // Square and hollow: that did nothing, try another way.
      const o=box(e.x,e.y,e.z,.5,.24,.15,white,gold);o.hold=.5;
      const s=cut('shards',e.x,e.y,e.z,.95,.2,gold,white);s.n=4;s.turn=PI/4;s.w=.04;s.aim=PI/4;s.r0=.7;
      sparks(e,6,3);
    },
    clap(e){
      for(let i=0;i<2;i++){const o=ring(e.x,e.y,e.z,.62+.42*i,.24,.15-.05*i,i?pink:white,0);o.age=-.045*i;}
      const s=shards(e.x,e.y,e.z,1,.22,8,.045);s.r0=.55;
    },
    catch(e){
      const k=1+.16*(min(5,e.power||1)-1),floorY=ground(e);
      const o=star(e.x,e.y,e.z,1.05*k,.3,white,pink,10);o.hold=.5;o.r0=.55;
      ring(e.x,e.y,e.z,1.75*k,.36,.17).r0=.6;
      const f=floorRing(e.x,floorY,e.z,2.9*k,.5,.34);f.hold=.5;
      shards(e.x,e.y,e.z,2.3*k,.34,12,.07).r0=.55;
      thump(.5);
    },
    bigmitts(e){
      // Only sparkles: his new hands are the picture.
      const s=sin(e.yaw||0),c=cos(e.yaw||0);
      for(const d of [-1,1]){const o=shards(e.x+d*.7*c,e.y,e.z-d*.7*s,1,.36,7,.06);o.r0=.7;}
      floorRing(e.x,ground(e,.8),e.z,1.6,.4,.24);
      thump(.2);
    },
    grab(e){ring(e.x,e.y,e.z,.6,.24,.15).r0=.7;shards(e.x,e.y,e.z,.75,.2,6,.045).r0=.6;},
    throw(e){const o=shards(e.x,e.y,e.z,1.3,.22,5,.07);o.aim=facing(e.yaw||0);o.fan=.9;o.r0=.2;ring(e.x,e.y,e.z,.65,.2,.14);},
    // Up, over the head and after him.
    haul(e){const o=cut('slash',e.x,e.y+.8,e.z,1.5,.24,white,pink);o.aim=PI/2;o.w=.16;puffs(e.x,e.y,e.z,5,2.8,.2,.34);thump(.12);},
    follow(e){
      const aim=facing(e.yaw||0);
      const o=cut('slash',e.x,e.y,e.z,2.4,.26,white,pink);o.aim=aim;o.w=.15;
      const s=shards(e.x,e.y,e.z,1.5,.24,6,.07);s.aim=aim;s.fan=1.1;
    },
    kick(e){
      if(e.kind){on.strike(e);const o=star(e.x,e.y,e.z,.5,.18,gold,white,7);o.aim=facing(e.yaw||0);o.wide=.5;return;}
      const aim=facing(e.yaw||0),o=star(e.x,e.y,e.z,.75,.22);o.aim=aim;o.wide=.7;
      const s=shards(e.x,e.y,e.z,1.6,.24,6,.08);s.aim=aim;s.fan=1.2;thump(.22);
    },

    // ------------------------------------------------------------ lines, hooks, slings
    hook(e){star(e.x,e.y,e.z,.5,.2,white,pink,7);sparks(e,8,4,pink);},
    cable(e){star(e.x,e.y,e.z,.55,.2,white,pink,7);sparks(e,12,6,pink);},
    zip(e){const o=cut('slash',e.x,e.y,e.z,1.9,.24,white,pink);o.aim=facing(e.yaw||0);o.w=.12;ring(e.x,e.y,e.z,.7,.24,.14);},
    fling(e){
      const o=shards(e.x,e.y,e.z,1.4,.28,7,.07);o.aim=facing(e.yaw||0,.6);o.fan=2;
      puffs(e.x,e.y-.3,e.z,3,2.2,.17,.32,white,0xffc2dd);
    },
    tug(e){shards(e.x,e.y,e.z,.6,.16,5,.035);},
    yank(e){blow(2,e,.85,.24);shards(e.x,e.y,e.z,1.6,.28,8,.06);thump(.18);},
    slingPull(e){
      const k=e.power??.5,a=random()*TAU;
      const o=cut('shards',e.x+.9*sin(a),e.y+.3*random(),e.z+.9*cos(a),.3+.25*k,.16,random()<.5?pink:white,0,0);
      o.n=1;o.w=.03+.03*k;o.aim=facing(a+PI);o.fan=.1;o.r0=.1;
    },
    slingGo(e){
      const aim=facing(e.yaw||0,.5),y=ground(e,.6);
      let o=star(e.x,e.y,e.z,1.35,.32,white,pink,12);o.aim=aim;o.wide=1.1;o.hold=.4;
      o=cut('slash',e.x,e.y,e.z,3.6,.32,white,pink);o.aim=aim;o.w=.2;
      floorRing(e.x,y,e.z,2.5,.44,.3);
      puffs(e.x,y,e.z,8,5.5,.34,.44);crack(e.x,y,e.z,1.2,6);
      thump(.55);
    },
    tugStart(e){star(e.x,e.y,e.z,1,.28,white,pink,10);ring(e.x,e.y,e.z,1.6,.36,.2);thump(.3);},
    snap(e){
      star(e.x,e.y,e.z,1.8,.36,white,pink,13).hold=.5;
      shards(e.x,e.y,e.z,3.4,.42,14,.1).r0=.5;
      thump(.7);
    },

    // ------------------------------------------------------------ Pip gets hurt
    hurt(e){
      // Behind him: the face he makes is the point.
      const y=e.y+.35,o=star(e.x,y,e.z,1.5,.32,gold,red,10);o.hold=.5;o.r0=.58;o.core=.7;o.pull=-.7;
      box(e.x,y,e.z,1.35,.3,.12,red,0).pull=-.6;
      chips(e.x,y,e.z,6,5,.11,[pink,white],null,ground(e),.8);
      thump(.45);
    },
    dead(e){on.hurt(e);puffs(e.x,e.y,e.z,9,3.4,.34,.5);const o=ring(e.x,e.y+.4,e.z,2.2,.5,.2,white,0);o.age=-.06;},
    // Everything he had stays in the air for one more moment.
    flowDown:quiet,
    flowUp(e){
      const k=e.power||1,y=ground(e,0);
      const o=floorRing(e.x,y,e.z,1.4+.55*k,.44,.2+.06*k);o.hold=.5;
      const s=shards(e.x,e.y+.8,e.z,1.3+.6*k,.34,6+3*k,.05+.015*k);s.r0=.55;
      if(k>2){star(e.x,e.y+.8,e.z,1.5,.34,white,pink,13).core=.7;thump(.2);}
    },

    // ------------------------------------------------------------ finding and freeing
    checkpoint(e){
      const y=e.y+2;
      confetti(e.x,y,e.z,40,7.5);
      star(e.x,y,e.z,1.3,.36,white,pink,12);
      const o=floorRing(e.x,e.y,e.z,2.9,.7,.32);o.hold=.55;
      for(let i=0;i<2;i++){const r=ring(e.x,y,e.z,1.7+.5*i,.44,.13);r.age=-.1-i*.13;}
    },
    marble(e){
      // Every marble in a streak throws its sparkle a little higher.
      const k=min(10,e.power||1),o=star(e.x,e.y,e.z,.3+.02*k,.2,white,0,4);o.even=true;o.r0=.3;o.spin=.8;o.close=true;o.edge=.035;
      const n=some(3+(k>>1));
      for(let i=0;i<n;i++){
        const a=i*TAU/n+k,d=emit(DOT,i%2?white:pink,e.x+.2*sin(a),e.y,e.z+.2*cos(a),1.1*sin(a),2.2+.42*k,1.1*cos(a),.066,.4+.02*k);
        d.age=-i*.018;d.drag=2.5;
      }
    },
    bigMarble(e){
      const o=star(e.x,e.y,e.z,1.7,.5,white,pink,4);o.even=true;o.r0=.24;o.spin=PI/2;o.hold=.55;o.close=true;
      ring(e.x,e.y,e.z,2.1,.5,.24).age=-.06;
      confetti(e.x,e.y,e.z,26,6.5);
    },
    // He found what nobody was meant to find.
    secret(e){on.bigMarble({...e,y:e.y+1});floorRing(e.x,e.y,e.z,2.4,.6,.28).hold=.5;},
    yarn(e){
      for(let i=0;i<some(12);i++){
        const a=i*.9,o=emit(DOT,i%3?pink:white,e.x+.62*sin(a),e.y-.4+i*.09,e.z+.62*cos(a),1.4*cos(a),1.1,-1.4*sin(a),.075,.5);
        o.age=-i*.022;
      }
      floorRing(e.x,ground(e,.5),e.z,1.3,.42,.2);
    },
    swap(e){
      const y=ground(e,0);
      box(e.x,y,e.z,5,.4,.3,white,blue,true);box(e.x,y,e.z,5,.4,.22,red,0,true).age=-.07;
    },
    crate(e){chips(e.x,e.y,e.z,18,6.5,.27,wood,null,ground(e,.7),.9);star(e.x,e.y,e.z,.95,.24,white,gold).pull=.4;puffs(e.x,e.y-.4,e.z,5,3.4,.27,.36);thump(.2);},
    // Fingers find the bars.
    cageGrab(e){for(const d of [-1,1]){const c=cos(e.yaw||0),s=sin(e.yaw||0);star(e.x+d*.45*c,e.y,e.z-d*.45*s,.32,.18,white,pink,6);}},
    cageRip(e){
      const o=cut('slash',e.x,e.y+.3,e.z,2.2,.3,white,pink);o.aim=PI/2+.18;o.w=.24;
      shards(e.x,e.y+.3,e.z,2,.32,9,.08);
      chips(e.x,e.y+.4,e.z,12,7,.16,[ink,red,gold],e.yaw??null,ground(e),.9);
      thump(.32);
    },
    cageBreak(e){
      star(e.x,e.y+.7,e.z,1.25,.3,white,pink,11);
      chips(e.x,e.y+.7,e.z,20,7,.2,[ink,red,gold,ink],null,ground(e,0),.95);
      puffs(e.x,ground(e,0),e.z,6,3.2,.24,.36);
      thump(.28);
    },
    humFree(e){
      const o=ring(e.x,e.y,e.z,1.5,.5,.2);o.age=-.08;
      confetti(e.x,e.y,e.z,22,5.5,[pink,white]);
      shards(e.x,e.y,e.z,1.7,.4,10,.045).age=-.08;
    },
    gateOpen(e){floorRing(e.x,e.y,e.z,3,.7,.3).hold=.55;confetti(e.x,e.y+1.5,e.z,24,7);},
    round(e){const o=floorRing(e.x,e.y,e.z,4.5,.6,.34);o.hold=.5;},
    roundClear(e){
      confetti(e.x,e.y+1.4,e.z,e.kind==='clean'?44:22,8);
      floorRing(e.x,e.y,e.z,3.2,.6,.32).hold=.5;
      if(e.kind==='clean')star(e.x,e.y+1.2,e.z,1.7,.4,white,pink,13);
    },
    crown(e){
      const o=star(e.x,e.y,e.z,1.9,.55,gold,white,4);o.even=true;o.r0=.22;o.spin=PI/2;o.close=true;
      shards(e.x,e.y,e.z,2.6,.5,12,.06,gold,white);
      confetti(e.x,e.y,e.z,30,6.5);
    },
    crownLand(e){const o=star(e.x,e.y,e.z,.5,.3,gold,white,4);o.even=true;o.r0=.26;o.spin=PI/2;o.close=true;},
    win(e){
      const y=ground(e,0);
      shower(e.x,y,e.z,3.4,64,5.5,true);
      // And a few for as long as anybody is still looking.
      shower(e.x,y,e.z,90,7,6);
      confetti(e.x,e.y+1,e.z,44,9);
      const o=floorRing(e.x,y,e.z,5,1,.5);o.hold=.5;
      star(e.x,e.y+1,e.z,2.4,.45,white,pink,14);
    },

    // ------------------------------------------------------------ bullies
// The mark over his head is in emotes.js.
    notice:quiet,
    lock(e){const o=box(e.x,e.y,e.z,.6,.18,.1,red,0);o.r0=1.8;},
    gag:quiet,ouch:quiet,laugh:quiet,gasp:quiet,panic:quiet,fume:quiet,
    hop(e){puffs(e.x,e.y,e.z,3,2,.17,.28);},
    foeDrop(e){puffs(e.x,ground(e,0),e.z,5,3,.24,.36);crack(e.x,ground(e,0),e.z,.8,5,.05,.6);thump(.12);},
    drop(e){box(e.x,e.y,e.z,1,.34,.16,gold,0,true);puffs(e.x,e.y,e.z,5,3,.24,.36);thump(.1);},
    strike(e){puffs(e.x,ground(e,.6),e.z,3,3.2,.2,.32);},
    // The hammer comes round low.
    sweep(e){
      const y=e.y+.1,r=e.power||2;
      const o=floorRing(e.x,y,e.z,r,.34,.5,white,gold);o.r0=.85;
      puffs(e.x,e.y,e.z,7,r*2,.24,.36);
    },
    slam(e){
      const r=e.power||2;
      box(e.x,e.y,e.z,r*.95,.34,.3,gold,red,true);
      const o=star(e.x,e.y+.35,e.z,.55*r,.24,gold,white,10);o.r0=.5;
      crack(e.x,e.y,e.z,r*.95,8,.09,1.1);
      puffs(e.x,e.y,e.z,9,r*3,.3+.04*r,.44);
      chips(e.x,e.y+.1,e.z,8,5,.16,[ink,gold,red],null,e.y,.6);
      thump(min(.8,.3+.12*r));
    },
    wave(e){box(e.x,e.y,e.z,1.2,.2,.24,gold,0,true);},
    timberFall(e){
      const s=sin(e.yaw||0),c=cos(e.yaw||0),n=some(10);
      for(let i=0;i<n;i++){
        const d=.5+4.2*(i>>1)/(n/2),w=i%2?1:-1;
        const o=cut('cloud',e.x+s*d+c*.55*w,e.y+.2,e.z+c*d-s*.55*w,.3+.14*random(),.46,dust,shade,0);
        o.vx=c*4.4*w;o.vz=-s*4.4*w;o.vy=.8;o.n=6;o.hold=.3;
      }
      for(let i=1;i<4;i++)crack(e.x+s*1.3*i,e.y,e.z+c*1.3*i,.9,5,.06,1);
      const o=star(e.x+s*3.4,e.y+.4,e.z+c*3.4,1,.22,gold,white,9);o.r0=.5;
      thump(.6);
    },
    thudSlam(e){
      const n=some(12);
      for(let i=0;i<n;i++){
        // Dust leaves by the four sides of the block, not in a circle.
        const h=(i%4)*PI/2,u=((i>>2)/(n/4)-.33)*2.2,s=sin(h),c=cos(h);
        const o=cut('cloud',e.x+s*1.35+c*u,e.y+.25,e.z+c*1.35-s*u,.32+.12*random(),.44,dust,shade,0);
        o.vx=s*5.4;o.vz=c*5.4;o.vy=.7;o.n=6;o.hold=.3;
      }
      box(e.x,e.y,e.z,2.3,.32,.26,gold,red,true).r0=.7;
      crack(e.x,e.y,e.z,2.4,8,.09,1);
      thump(.55);
    },
    ah(e){
      const k=e.power||1;
      // Air is drawn in towards the nose.
      const o=box(e.x,e.y,e.z,.35,.2,.07,k>2?gold:white,0);o.r0=2.6+.5*k;
    },
    achoo(e){
      const aim=facing(e.yaw||0),o=star(e.x,e.y,e.z,.9,.24,gold,white,10);o.aim=aim;o.wide=1;
      const s=shards(e.x,e.y,e.z,2.3,.3,9,.09,white,gold);s.aim=aim;s.fan=1.1;
      thump(.2);
    },
    cube(e){chips(e.x,e.y,e.z,12,5.5,.2,[blue,blue,ink,gold],null,ground(e,.4));star(e.x,e.y,e.z,.7,.2,gold,white,8);},
    sawRev(e){sparks(e,4,3);},
    sawGo(e){sparks(e,10,6);const o=cut('slash',e.x,e.y+.2,e.z,1.7,.22,gold,white);o.aim=facing(e.yaw||0);o.w=.1;puffs(e.x,ground(e,.5),e.z,3,2.5,.2,.3);},
    sawStop(e){sparks(e,10,4);on.strike(e);star(e.x,e.y+.2,e.z,.6,.2,gold,white,8);},
    edge(e){const o=cut('shards',e.x,e.y+1.6,e.z,.8,.3,white,0);o.n=4;o.aim=PI/2;o.fan=2.2;o.w=.05;o.r0=.5;},
    flap:quiet,
    fuse(e){
      const k=e.power||1,o=star(e.x,e.y,e.z,.24+.12*k,.16,k>2?red:gold,white,7);o.edge=.035;
      for(let i=0;i<some(2+2*k);i++){const p=emit(CUBE,i%2?gold:red,e.x,e.y,e.z,(random()-.5)*4,2+3*random(),(random()-.5)*4,.07,.35);p.g=12;p.spin=14;}
    },
    boom(e){
      const r=e.power||2,y=e.y,floorY=ground(e,.5);
      // Soot first, so the fire lies on top of it. The star eats itself, the soot stays.
      for(let i=0;i<some(9);i++){
        const a=i*2.4,v=r*(1.6+1.6*random()),o=cut('cloud',e.x+.3*sin(a),y+.2+.5*random(),e.z+.3*cos(a),r*(.34+.2*random()),.62+.2*random(),i%3?soot:ink,i%3?ink:0,0);
        o.vx=v*sin(a);o.vz=v*cos(a);o.vy=1.4+random();o.n=7;o.hold=.34;o.age=-.03*(i%3);
      }
      let o=star(e.x,y,e.z,r*1.3,.34,red,0,15);o.r0=.66;o.hold=.4;
      o=star(e.x,y,e.z,r*.98,.4,gold,white,13);o.hold=.45;o.r0=.58;o.core=.62;
      box(e.x,floorY,e.z,r*1.35,.42,.4,red,gold,true);
      crack(e.x,floorY,e.z,r*1.1,9,.12,1.3);
      chips(e.x,y,e.z,14,9,.18,[ink,red,gold],null,floorY,.9);
      thump(1);
    },
    doorBash(e){on.strike(e);const o=star(e.x,e.y,e.z,.95,.24,gold,red,9);o.aim=facing(e.yaw||0);o.wide=.6;thump(.25);},
    doorOff(e){
      chips(e.x,e.y,e.z,14,6,.17,[blue,blue,gold,ink],null,ground(e),.8);
      star(e.x,e.y,e.z,1.25,.3,white,pink,11);shards(e.x,e.y,e.z,2.2,.32,9,.07);
      thump(.25);
    },
    // Off he goes. The strokes behind him are drawn while he flies.
    knock(e){
      const k=e.power||1,aim=facing(e.yaw||0,.35);
      const o=blow(2,e,.8+.18*k,.26,11);
      if(o)o.wide=.4;
      const s=shards(e.x,e.y,e.z,1.9+.5*k,.28,6,.1);s.aim=aim+PI;s.fan=1.7;s.r0=.4;
      puffs(e.x,ground(e),e.z,5,4,.26,.36);
      thump(.25+.1*k);
    },
    // Skittles.
    bowl(e){
      const o=blow(2,e,1,.28,10,gold,white);
      if(o)o.wide=.6;
      shards(e.x,e.y,e.z,2,.3,8,.09,gold,red);
      chips(e.x,e.y,e.z,6,6,.16,bully,e.yaw??null,ground(e));
      thump(.35);
    },
    ko(e){
      const y=e.y+.7,floorY=e.groundY??e.y,k=e.power>1?1.2:1;
      let o=star(e.x,y+.25,e.z,2.5*k,.36,white,pink,15);o.hold=.42;o.r0=.52;o.core=.6;
      o=shards(e.x,y,e.z,3.6*k,.42,13,.12,gold,white);o.r0=.5;o.age=-.03;
      const f=floorRing(e.x,floorY,e.z,2.7*k,.42,.3);f.hold=.45;
      chips(e.x,y,e.z,9,8,.17,bully,null,floorY,.8);
      puffs(e.x,floorY,e.z,6,4.6,.3,.42);
      crack(e.x,floorY,e.z,1.3*k,7,.07,.9);
      thump(.45);
    },
    // The one picture everybody should remember. For a beat the world behind him
    // is only ink, and everything white in it points at the blow.
    bossKO(e){
      const floorY=ground(e,1.5);
      felled=clock;
      const wall=(o,pull,edge)=>{o.pull=pull;o.wall=true;o.edge=edge;if(!edge)o.c=0;return o;};
      // A picture that goes dark all at once is not for everybody.
      if(!reduce){
        let o=wall(star(e.x,e.y,e.z,70,.52,ink,0,20),-4.6,0);o.r0=.99;o.hold=.66;
        for(let i=0;i<2;i++){o=wall(shards(e.x,e.y,e.z,26+10*i,.62,22,.5,white,i?gold:pink),-4.2,0);o.r0=.32;}
      }
      let o=wall(star(e.x,e.y,e.z,7.4,.62,white,gold,15),-3,.14);o.r0=.6;o.hold=.6;o.core=.74;
      o=shards(e.x,e.y,e.z,7.5,.7,18,.2,gold,white);o.r0=.6;o.pull=-2.6;
      o=floorRing(e.x,floorY,e.z,6.5,1,.6,white,gold);o.hold=.55;
      crack(e.x,floorY,e.z,4.5,11,.18,1.8);
      chips(e.x,e.y,e.z,30,11,.27,bully,null,floorY,1.3);
      puffs(e.x,floorY,e.z,12,8,.6,.6);
      thump(1);
    },
    blastOff(e){
      // Whoever goes up with the big picture already has his star.
      if(clock-felled>.1)star(e.x,e.y,e.z,2.6,.42,white,gold,15).hold=.5;
      shards(e.x,e.y,e.z,4.4,.5,14,.15,gold,white).r0=.5;
      chips(e.x,e.y,e.z,16,9,.22,bully,null,ground(e,1.5),1.1);
      thump(.7);
    },
    // Far away and very small, and still the last word.
    twinkle(e){
      const k=e.power>2?1.5:1,o=star(e.x,e.y,e.z,2.3*k,.72+.2*(k-1),white,gold,4);
      o.even=true;o.r0=.17;o.spin=PI/2;o.hold=.5;o.close=true;o.edge=.16;o.core=.5;
      const s=shards(e.x,e.y,e.z,2.8*k,.5,8,.07,gold,white);s.r0=.72;s.age=-.1;s.edge=.12;
    },
    // Behind him, so that his face stays in the middle of the noise.
    roar(e){for(let i=0;i<3;i++){const o=box(e.x,e.y,e.z,1.7+.8*i,.44,.2,i%2?red:gold,0);o.age=-i*.1;o.pull=-1.6;}thump(.35);},
    // HO, HO, HO.
    ho(e){const k=e.power||1,o=box(e.x,e.y,e.z,.45+.3*k,.32,.09+.03*k,gold,0);o.hold=.45;},
    // The airship: a hole in the bag, a bully out of the hatch, and down.
    leak(e){
      star(e.x,e.y,e.z,1.8,.34,gold,white,12);
      const o=shards(e.x,e.y,e.z,3.4,.5,8,.14,white,gold);o.aim=PI/2;o.fan=1.2;
      puffs(e.x,e.y,e.z,8,5,.6,.7);thump(.4);
    },
    foeOut(e){puffs(e.x,e.y,e.z,3,2.4,.24,.34);},
    airshipDown(e){on.boom({...e,power:4});puffs(e.x,e.y,e.z,12,8,.9,.9);},
    // The muncher bites a piece out of the floor, and chokes on the last one.
    munch(e){
      box(e.x,e.y,e.z,1.6,.3,.24,gold,red);
      chips(e.x,e.y,e.z,10,7,.24,[ink,gold,red],null,ground(e,2),.9);
      puffs(e.x,e.y,e.z,5,4,.4,.45);thump(.3);
    },
    muncherDown(e){on.boom({...e,power:3.4});},
    oomSmile:quiet,
    // The Queen fights with her fan, and loses her hair, a shoe and the argument.
    // What is left of her without it is the joke, so the star stays behind her.
    gust(e){const o=shards(e.x,e.y,e.z,2.4,.34,7,.1,white,gold);o.aim=facing(e.yaw||0);o.fan=1;puffs(e.x,ground(e),e.z,4,3.4,.24,.36);},
    hairOff(e){claim(star(e.x,e.y,e.z,1.9,.34,gold,red,12),4,e).pull=-1.1;chips(e.x,e.y,e.z,10,6,.18,[red,gold,red],null,ground(e,2),.9);thump(.2);},
    shoeOff(e){star(e.x,e.y,e.z,.6,.24,gold,white,8);puffs(e.x,ground(e),e.z,3,2.4,.18,.3);},
    queenDown(e){on.topple(e);star(e.x,e.y+1,e.z,2,.36,white,pink,13);},
    // The ending: he lands on a soft mountain, the chains go, the mountain wakes.
    bump(e){star(e.x,e.y,e.z,1.6,.32,gold,white,12);puffs(e.x,ground(e,.5),e.z,8,5,.45,.5);thump(.4);},
    chainsOff(e){
      star(e.x,e.y,e.z,1.7,.36,white,pink,13).hold=.5;
      shards(e.x,e.y,e.z,3.4,.42,13,.11).r0=.5;
      chips(e.x,e.y,e.z,16,8,.2,[ink,gold,ink],null,ground(e,1.5),1.2);thump(.45);
    },
    oomStir(e){puffs(e.x,e.y,e.z,10,5,.6,.8);thump(.35);},
    oomWake(e){puffs(e.x,e.y,e.z,14,8,.9,1);const o=floorRing(e.x,ground(e,.5),e.z,8,1,.6);o.hold=.55;confetti(e.x,e.y+1,e.z,36,9);thump(.8);},
    squeak(e){star(e.x,e.y+.6,e.z,.4,.2,gold,white,6);},
    // The hired hands: a shouter, a net, a pair of juggling balls.
    inhale(e){on.ah({...e,power:2});},
    shout(e){
      const aim=facing(e.yaw||0),o=star(e.x,e.y,e.z,.8,.24,gold,white,9);o.aim=aim;o.wide=1;
      const s=shards(e.x,e.y,e.z,1.8,.26,7,.09,gold,white);s.aim=aim;s.fan=.9;s.r0=.3;
      thump(.25);
    },
    // His own voice comes back out of the horn.
    feedback(e){for(let i=0;i<3;i++){const o=box(e.x,e.y,e.z,1.1+.6*i,.4,.16,i%2?white:gold,0);o.r0=1.4;o.age=-i*.07;o.pull=-1.2;}const f=floorRing(e.x,ground(e,2.4),e.z,e.power||8,.5,.5,gold,white);f.r0=.1;f.hold=.5;thump(.3);},
    ladder(e){puffs(e.x,e.y,e.z,3,2.2,.18,.3);},
    net(e){box(e.x,e.y+.05,e.z,1.05,.3,.18,gold,red,true);puffs(e.x,e.y,e.z,5,2.8,.2,.32);thump(.14);},
    hooded(e){star(e.x,e.y,e.z,1.1,.3,white,pink,10).hold=.5;thump(.2);},
    conkBack(e){on.counter(e);},
    // A claw out of the sky takes the hill away.
    clawShade:quiet,
    clawGrab(e){
      star(e.x,e.y,e.z,3,.4,gold,red,14).hold=.5;
      const o=shards(e.x,e.y,e.z,5,.45,12,.16,gold,white);o.r0=.55;
      puffs(e.x,e.y,e.z,9,6,.7,.6);chips(e.x,e.y,e.z,12,8,.3,wood,null,e.y-2,1.1);thump(.7);
    },
    hillLift(e){puffs(e.x,e.y,e.z,12,8,.9,.8);chips(e.x,e.y,e.z,20,9,.35,wood,null,e.y-6,1.3);thump(.8);},
    trialWon(e){on.checkpoint(e);},
    // The crane, and the two who drive it.
    entrance:quiet,bicker:quiet,engineOn:quiet,engineOff:quiet,
    stuck(e){
      const y=e.y,o=star(e.x,y+.5,e.z,1.8,.32,gold,white,12);o.r0=.5;
      crack(e.x,y,e.z,3,9,.12,2);puffs(e.x,y,e.z,8,5,.4,.5);
      chips(e.x,y+.3,e.z,10,6,.2,[ink,gold,red],null,y,.8);thump(.6);
    },
    unstuck(e){puffs(e.x,e.y,e.z,5,3,.3,.4);chips(e.x,e.y+.2,e.z,6,5,.15,[ink,gold],null,e.y,.7);thump(.2);},
    haywire(e){sparks(e,14,7);star(e.x,e.y,e.z,.9,.2,gold,red,10).pull=1.2;on.roar(e);},
    boomDown(e){
      const s=sin(e.yaw||0),c=cos(e.yaw||0);
      on.slam({...e,power:3});
      for(let i=1;i<some(9);i++)for(const w of [-1,1]){
        const o=cut('cloud',e.x-s*1.5*i+c*w*.6,e.y+.3,e.z-c*1.5*i-s*w*.6,.45+.2*random(),.55,dust,shade,0);
        o.vx=c*w*5;o.vz=-s*w*5;o.vy=.8;o.n=6;o.hold=.3;o.age=-.012*i;
      }
      thump(.8);
    },
    tantrum:quiet,cry:quiet,order:quiet,shriek:quiet,crownOff:quiet,queenOff:quiet,
    bossPhase(e){on.roar(e);chips(e.x,e.y,e.z,18,8,.22,bully,null,ground(e,1.5),1);const o=star(e.x,e.y+.4,e.z,4.2,.44,gold,red,15);o.pull=-1.8;o.r0=.6;o.hold=.5;thump(.7);},
    fistOff(e){on.doorBash(e);chips(e.x,e.y,e.z,8,5,.13,[red,ink,gold]);},
    fistOut(e){sparks(e,6,4);const o=cut('slash',e.x,e.y,e.z,1.5,.2,gold,white);o.aim=facing(e.yaw||0);o.w=.14;},
    fistBack(e){box(e.x,e.y,e.z,.3,.18,.12,red,0).r0=2.2;},
    shrug(e){
      // Off! Square, loud and outwards.
      const y=e.groundY??e.y;
      box(e.x,y,e.z,3,.36,.34,red,gold,true);
      const o=shards(e.x,y+1.8,e.z,3.2,.34,10,.1,gold,white);o.r0=.6;
      thump(.22);
    },
    spin(e){
      const y=e.groundY??e.y;
      for(let i=0;i<2;i++){const o=floorRing(e.x,y,e.z,2.2+.6*i,.36,.34,i?white:gold,0);o.r0=.8;o.age=-i*.1;}
      puffs(e.x,y,e.z,7,5,.3,.42);
    },
    topple(e){
      const y=e.groundY??e.y;
      puffs(e.x,y,e.z,9,5,.38,.46);crack(e.x,y,e.z,2.2,8,.1,1.2);
      box(e.x,y,e.z,2.2,.36,.26,white,gold,true);thump(.4);
    },
    stun(e){star(e.x,e.y-.4,e.z,.75,.24,white,pink,9).hold=.45;},
    buckle(e){
      const y=e.groundY??e.y;
      star(e.x,y+1,e.z,1.5,.32,white,pink,12);
      box(e.x,y,e.z,2.4,.34,.28,white,gold,true);
      chips(e.x,y+.8,e.z,12,5.5,.17,bully,null,y,.8);puffs(e.x,y,e.z,6,3.8,.3,.4);
      thump(.35);
    },
    rocket(e){
      const s=sin(e.yaw||0),c=cos(e.yaw||0);
      for(let i=0;i<some(5);i++){
        const o=cut('cloud',e.x-s*.2,e.y,e.z-c*.2,.22+.08*random(),.4,dust,shade,0);
        o.vx=-s*(2+2*random())+random()-.5;o.vz=-c*(2+2*random())+random()-.5;o.vy=1;o.n=5;o.hold=.3;
      }
      sparks(e,6,5);star(e.x,e.y,e.z,.5,.18,gold,red,7);
    },
    drawer(e){
      const s=sin(e.yaw||0),c=cos(e.yaw||0);
      for(let i=0;i<some(6);i++){
        const w=i%2?1:-1,o=cut('cloud',e.x-s*(.3+.2*(i>>1))+c*1.5*w,e.y-.3+.5*random(),e.z-c*(.3+.2*(i>>1))-s*1.5*w,.22+.08*random(),.4,dust,shade,0);
        o.vx=c*2.2*w+s;o.vz=-s*2.2*w+c;o.vy=.7;o.n=5;o.hold=.3;
      }
      ring(e.x,e.y,e.z,.9,.3,.18);
      thump(.2);
    },
    wallBreak(e){
      const y=ground(e,1.4);
      star(e.x,e.y,e.z,2,.34,white,pink,13);
      chips(e.x,e.y+.5,e.z,22,7.5,.34,[red,blue,red,blue,ink],e.yaw??null,y,1.1);
      chips(e.x,e.y-.6,e.z,14,5,.24,[red,blue,ink],null,y,1);
      puffs(e.x,y,e.z,9,4.4,.42,.5);
      thump(.6);
    },
    revive(e){const y=e.groundY??e.y;puffs(e.x,y,e.z,4,2,.2,.32);box(e.x,y,e.z,.8,.26,.14,white,0,true);},
    rope(e){
      const k=min(1.4,(e.power||8)/9);
      star(e.x,e.y,e.z,.6+.3*k,.22,white,red,8);puffs(e.x,ground(e,.9),e.z,4,2.4,.2,.34);
      thump(.16*k);
    }
  };

  // ---------------------------------------------------------------- what moves by itself
  // A thrown fist drags a smear behind it: longer, wider and edged at full flow.
  function smears(stage){
    const e=lens.elements;
    for(const m of stage.mitts){
      if(m.phase!=='out'||m.dist<.25)continue;
      const k=.55+.45*flow,big=1+(m.big||0)*.9,back=min(m.dist,(1.5+1.7*flow)*big);
      // Across the flight, as the lens sees it.
      const X=m.dx*e[0]+m.dy*e[1]+m.dz*e[2],Y=m.dx*e[4]+m.dy*e[5]+m.dz*e[6],d=hypot(X,Y)||1,nx=-Y/d,ny=X/d;
      for(let pass=flow>.6?0:1;pass<2;pass++)for(const [off,len,w,color] of bristles){
        const o=off*big*k,l=back*len,ox=(e[0]*nx+e[4]*ny)*o,oy=(e[1]*nx+e[5]*ny)*o,oz=(e[2]*nx+e[6]*ny)*o;
        const x=m.x+ox,y=m.y+oy,z=m.z+oz,edge=pass?0:.045;
        streak(cuts.top,x,y,z,x-m.dx*(l+edge*3),y-m.dy*(l+edge*3),z-m.dz*(l+edge*3),w*big*k+edge,edge*.4,pass?color:ink);
      }
    }
  }
  // Three strokes behind anybody on his way out.
  function comets(stage){
    for(const f of stage.foes){
      if(!f.doomed||f.dead||f.big||f.age>.4)continue;
      const t=min(f.age,.17);
      if(t<.02)continue;
      const c=cos(f.out||0),s=sin(f.out||0);
      for(let i=-1;i<2;i++){
        const w=i*.42*f.r/.6,y=f.y+f.h*(.5+.24*(i&1)),l=t*(i?.75:1.15);
        const x=f.x+c*w,z=f.z-s*w;
        streak(cuts.low,x,y,z,x-f.vx*l,y-(f.vy+12*l)*l,z-f.vz*l,i?.07:.13,0,i?white:pink);
      }
    }
  }
  // What the shouter shouts is the attack: walls of sound running down his lane,
  // exactly as wide as it hurts.
  function shouts(stage){
    for(const f of stage.foes){
      if(f.kind!=='oi'||f.phase!=='strike'||!(f.front>0)||f.front>=SHOUT.reach)continue;
      const half=SHOUT.wide/2;
      for(let i=0;i<3;i++){
        const r=f.front-i*.75,w=.3-.07*i;
        if(r<.6)continue;
        const l=cuts.low.flat(f.x,f.y+.04,f.z,f.yaw);
        for(let pass=0;pass<2;pass++){
          const e=pass?0:.05;
          l.tint(pass?(i?gold:white):ink);
          l.quad(-half-e,r-w-.3-e,-half-e,r-.3+e,0,r+e,0,r-w-e);l.quad(0,r-w-e,0,r+e,half+e,r-.3+e,half+e,r-w-.3-e);
        }
      }
    }
  }
  // The faster he is, the more the frame of the picture leans in: the outer
  // quarter only, and never where he is.
  function rush(stage,camera){
    const h=stage.hero,v=hypot(h.vx||0,h.vz||0),k=clamp01((flow-.6)/.38)*clamp01((v-4.5)/4)*(.35+.65*gust);
    if(reduce||k<=.04)return;
    const e=lens.elements,l=cuts.top,H=tan(camera.fov*PI/360),A=camera.aspect,frame=floor(clock*15);
    const dx=h.x-e[12],dy=h.y+.7-e[13],dz=h.z-e[14],deep=-(dx*e[8]+dy*e[9]+dz*e[10])||1;
    const px=(dx*e[0]+dy*e[1]+dz*e[2])/deep,py=(dx*e[4]+dy*e[5]+dz*e[6])/deep,clear=1.5/deep;
    l.upright(e[12]-e[8],e[13]-e[9],e[14]-e[10],lens);
    const n=ceil(9+15*k);
    for(let i=0;i<n;i++){
      const g=sin(frame*37.7+i*91.3)*4375.5,r=g-floor(g),q=abs(g*7.13%1),a=(i+r)*TAU/n,c=cos(a),s=sin(a);
      const edge=1/max(abs(c),abs(s)),reach=1-.24*(.35+.65*k)*(.35+.65*q),w=(.004+.009*r)*(1+.5*k);
      const x0=A*H*c*edge*1.1,y0=H*s*edge*1.1,x1=A*H*c*edge*reach,y1=H*s*edge*reach,d=hypot(x1-x0,y1-y0)||1;
      // Nearest point of the stroke to him.
      const u=clamp01(((px-x0)*(x1-x0)+(py-y0)*(y1-y0))/(d*d));
      if(hypot(x0+(x1-x0)*u-px,y0+(y1-y0)*u-py)<clear)continue;
      const ux=-(y1-y0)/d*w,uy=(x1-x0)/d*w;
      l.tint(i%4===0?pink:white);
      l.tri(x0+ux,y0+uy,x0-ux,y0-uy,x1,y1);
    }
  }

  const {begin,end,shadow,disc,lane,wave,reticle,landing}=marks;
  return {
    event(e){
      if(boosts.has(e.type))gust=1;
      if(Object.hasOwn(on,e.type))on[e.type](e);
    },
    // `stage` lets fists, flying bullies and flow leave their own marks.
    update(dt,camera,stage){
      if(camera)lens.copy(camera.matrixWorld);
      clock+=dt;
      kick*=exp(-7*dt);gust*=exp(-1.1*dt);
      if(kick<.004)kick=0;
      pour(dt);
      motes.step(dt,lens);
      cuts.begin(dt,stage?.hero);
      if(stage){
        flow+=((stage.flow||0)-flow)*min(1,dt*8);
        smears(stage);comets(stage);shouts(stage);
        if(camera)rush(stage,camera);
      }
      cuts.end();
      bursts.step(dt,lens);
    },
    begin,end,shadow,disc,lane,wave,reticle,landing,
    burst:bursts.burst,
    handles:Object.keys(on),
    get kick(){return kick;},
    get count(){return motes.alive;},
    clear(){
      motes.clear();bursts.clear();cuts.clear();kick=0;felled=-9;flow=gust=0;last.o=null;
      for(const s of showers)s.left=0;
    }
  };
}
