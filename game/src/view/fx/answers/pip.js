// What Pip does: moves, fists, lines and slings, and what hits him.
import {red,gold} from '../../../core/palette.js';
import {clamp01} from '../../../core/math.js';
import {white,pink,dust,shade,bully,party,quiet} from '../colours.js';
import {DOT} from '../motes.js';

const {sin,cos,PI,min,random}=Math,TAU=2*PI;

export function pip(say,on){
  const {cut,facing,emit,some,thump,ground,star,blow,shards,ring,floorRing,box,puffs,chips,sparks,crack}=say;
  return {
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
    }
  };
}
