// The words every answer is made of: stars, splinters, rings, clouds, chips.
import {ink,red,gold} from '../../core/palette.js';
import {white,pink,rose,dust,shade,bully,party} from './colours.js';
import {DOT,CUBE,GLASS} from './motes.js';

const {ceil,sin,cos,abs,PI,random,hypot}=Math,TAU=2*PI;

export function makePhrases({cut,facing,emit,reduce,thump}){
  let clock=0;
  const some=n=>reduce?ceil(n*.4):n;
  const ground=(e,below=1)=>e.groundY??e.y-below;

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

  return {
    reduce,cut,facing,emit,thump,some,ground,star,claim,blow,shards,ring,floorRing,box,puffs,chips,confetti,sparks,crack,shower,
    get clock(){return clock;},
    step(dt){clock+=dt;pour(dt);},
    clear(){last.o=null;for(const s of showers)s.left=0;}
  };
}
