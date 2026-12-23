// What Pip finds, frees and wins.
import {ink,red,blue,gold} from '../../../core/palette.js';
import {white,pink,wood} from '../colours.js';
import {DOT} from '../motes.js';

const {sin,cos,PI,min}=Math,TAU=2*PI;

export function finds(say,on){
  const {cut,emit,some,thump,ground,star,shards,ring,floorRing,box,puffs,chips,confetti,shower}=say;
  return {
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
    trialWon(e){on.checkpoint(e);}
  };
}
