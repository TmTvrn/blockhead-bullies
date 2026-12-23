// What the course does.
import {ink,red,blue} from '../../../core/palette.js';
import {white,pink,dust,shade} from '../colours.js';

const {sin,cos,random}=Math;

export function course(say){
  const {cut,some,thump,ground,star,ring,puffs,chips}=say;
  return {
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
    }
  };
}
