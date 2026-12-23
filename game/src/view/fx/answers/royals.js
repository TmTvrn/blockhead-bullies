// The household: King, Queen, the two with the machines, and the end.
import {ink,red,gold} from '../../../core/palette.js';
import {white,pink,dust,shade,bully,wood,quiet} from '../colours.js';

const {sin,cos,PI,min,random}=Math;

export function royals(say,on){
  const {cut,facing,some,thump,ground,star,claim,shards,floorRing,box,puffs,chips,confetti,sparks,crack}=say;
  // When the big picture was drawn.
  let felled=-9;
  return {
    // The one picture everybody should remember. For a beat the world behind him
    // is only ink, and everything white in it points at the blow.
    bossKO(e){
      const floorY=ground(e,1.5);
      felled=say.clock;
      const wall=(o,pull,edge)=>{o.pull=pull;o.wall=true;o.edge=edge;if(!edge)o.c=0;return o;};
      // A picture that goes dark all at once is not for everybody.
      if(!say.reduce){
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
      if(say.clock-felled>.1)star(e.x,e.y,e.z,2.6,.42,white,gold,15).hold=.5;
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
    // A claw out of the sky takes the hill away.
    clawShade:quiet,
    clawGrab(e){
      star(e.x,e.y,e.z,3,.4,gold,red,14).hold=.5;
      const o=shards(e.x,e.y,e.z,5,.45,12,.16,gold,white);o.r0=.55;
      puffs(e.x,e.y,e.z,9,6,.7,.6);chips(e.x,e.y,e.z,12,8,.3,wood,null,e.y-2,1.1);thump(.7);
    },
    hillLift(e){puffs(e.x,e.y,e.z,12,8,.9,.8);chips(e.x,e.y,e.z,20,9,.35,wood,null,e.y-6,1.3);thump(.8);},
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
    rope(e){
      const k=min(1.4,(e.power||8)/9);
      star(e.x,e.y,e.z,.6+.3*k,.22,white,red,8);puffs(e.x,ground(e,.9),e.z,4,2.4,.2,.34);
      thump(.16*k);
    }
  };
}
