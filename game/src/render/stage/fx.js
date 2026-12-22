// The stage answers every action. Pip's answers are round, ivory and mint. The
// bullies' answers are square, red, gold and ink.
import * as T from 'three';
import {valley,ivory,ink,mint,mintDeep,red,blue,gold} from '../../core/valley.js';
import {clamp01,ease} from '../../core/math.js';
import {Layer,makeMarks} from './marks.js';
import {makeMotes,DOT,PUFF,CUBE,STAR,GLASS} from './motes.js';
import {makeBursts} from './burst.js';

const {sin,cos,PI,max,min,ceil,random,exp}=Math,TAU=2*PI;
const mintPale=0x9af5e2,dust=0xf3e6cb,grit=0xd8c39c;
const bully=[red,gold,blue,red,ink,gold],party=[mint,ivory,mintPale,ivory,mintDeep];
const wood=[valley.wood,valley.plank[1],valley.trunk,red,gold];
const RINGS=40;

export function makeFx(scene,{reduce=false}={}){
  const lens=new T.Matrix4().makeRotationX(-.6);
  const marks=makeMarks(scene,lens),motes=makeMotes(scene),bursts=makeBursts(scene,{reduce});
  const ground=new Layer(scene,'Stage rings',{verts:7000,order:3});
  const air=new Layer(scene,'Stage flashes',{verts:7000,overlay:true,order:9});
  const {emit}=motes,some=n=>reduce?ceil(n*.4):n;
  let kick=0;

  // Rings are strokes that race out, then thin to nothing.
  const rings=Array.from({length:RINGS},()=>({live:false}));
  let nextRing=0;
  function ring(flat,x,y,z,r0,r1,w,life,outer,inner=0){
    const o=rings[nextRing];nextRing=(nextRing+1)%RINGS;
    o.live=true;o.flat=flat;o.x=x;o.y=y;o.z=z;o.r0=r0;o.r1=r1;o.w=w;o.life=life;o.age=0;
    o.outer=outer;o.inner=inner;o.square=false;o.hold=0;o.turn=0;o.edge=0;
    return o;
  }
  function drawRings(dt){
    ground.reset();air.reset();
    for(let i=0;i<RINGS;i++){
      const o=rings[i];
      if(!o.live)continue;
      o.age+=dt;
      if(o.age>=o.life){o.live=false;continue;}
      if(o.age<0)continue;
      let p=o.age/o.life;
      // A held ring snaps to size, waits a beat for the eye, then lets go.
      let q=1-(1-p)**3,thin=1-p*p;
      if(o.hold){
        const a=o.hold;
        q=p<.2?.72*(1-(1-p/.2)**3):p<.2+a?.72+.05*(p-.2)/a:.77+.23*ease((p-.2-a)/(.8-a));
        thin=p<.2+a?1:1-((p-.2-a)/(.8-a))**1.5;
      }
      p=o.r0+(o.r1-o.r0)*q;
      const w=o.w*thin,l=o.flat?ground.flat(o.x,o.y+.01,o.z):air.upright(o.x,o.y,o.z,lens);
      if(w<.004)continue;
      const lo=max(0,p-w),steps=o.square?4:44,a0=o.square?PI/4+o.turn:0,a1=a0+TAU;
      if(o.edge)l.tint(o.edge).arc(max(0,lo-.045*thin),p+.045*thin,a0,a1,steps);
      l.tint(o.outer).arc(lo,p,a0,a1,steps);
      if(o.inner)l.tint(o.inner).arc(lo,lo+(p-lo)*.5,a0,a1,steps);
    }
    ground.flush();air.flush();
  }

  // Small phrases the events are built from.
  function puffs(x,y,z,n,speed,size,color=dust,up=.5,life=.42){
    n=some(n);
    const turn=random()*TAU;
    for(let i=0;i<n;i++){
      const a=turn+i*TAU/n,v=speed*(.8+.4*random());
      const o=emit(PUFF,color,x+.16*sin(a),y+size*.5,z+.16*cos(a),v*sin(a),up*(.6+random()),v*cos(a),size*(.75+.5*random()),life*(.8+.4*random()));
      o.drag=6;o.swell=true;
    }
  }
  function dots(x,y,z,n,speed,size,palette,life=.45,up=0,g=0){
    n=some(n);
    const turn=random()*TAU;
    for(let i=0;i<n;i++){
      const a=turn+i*TAU/n,v=speed*(i%2?.72:1);
      const o=emit(DOT,palette[i%palette.length],x,y,z,v*sin(a),up+v*.25*random(),v*cos(a),size*(i%2?.7:1),life);
      o.drag=4.5;o.g=g;
    }
  }
  // The same burst in the plane of the lens, so it reads at full size.
  function rays(x,y,z,n,speed,size,palette,life=.35,stretch=1.6,shape=DOT){
    n=some(n);
    const e=lens.elements,turn=random()*TAU;
    for(let i=0;i<n;i++){
      const a=turn+i*TAU/n,c=cos(a),s=sin(a),v=speed*(i%2?.7:1);
      const dx=e[0]*c+e[4]*s,dy=e[1]*c+e[5]*s,dz=e[2]*c+e[6]*s;
      const o=emit(shape,palette[i%palette.length],x+dx*.2,y+dy*.2,z+dz*.2,dx*v,dy*v,dz*v,size,life);
      o.drag=5;o.stretch=stretch;
    }
  }
  function chips(x,y,z,n,speed,size,palette=bully,yaw=null,floor=y-1.2,life=.7){
    n=some(n);
    for(let i=0;i<n;i++){
      const a=yaw===null?random()*TAU:yaw+(random()-.5)*1.9,v=speed*(.55+.7*random());
      const o=emit(CUBE,palette[i%palette.length],x,y,z,v*sin(a),speed*(.55+.55*random()),v*cos(a),size*(.6+.8*random()),life*(.75+.5*random()));
      o.g=22;o.spin=(random()-.5)*26;o.floor=floor;
    }
  }
  function confetti(x,y,z,n,speed,palette=party){
    n=some(n);
    for(let i=0;i<n;i++){
      const a=random()*TAU,v=speed*random()*.55;
      const o=emit(DOT,palette[i%palette.length],x,y,z,v*sin(a),speed*(.6+.5*random()),v*cos(a),.045+.05*random(),1+.7*random());
      o.g=6.5;o.drag=1.3;
    }
  }
  const thump=k=>{if(!reduce)kick=max(kick,k);};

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
        if(z>s.z+(Math.abs(x-s.x)<1.1?-.6:1.2))z-=5;
        if(s.rain&&random()<.42){
          const o=emit(GLASS,[mint,0x4fd8ee,ivory][i%3],x,s.y+7+2*random(),z,0,-2,0,.17+.05*random(),2);
          o.g=15;o.floor=s.y;o.bounce=.55;
        }else{
          const o=emit(DOT,party[i],x,s.y+5+3*random(),z,random()-.5,-1,random()-.5,.05+.05*random(),2.1);
          o.g=1.6;o.drag=.6;o.floor=s.y;o.bounce=0;
        }
      }
    }
  }

  function along(e,n,reach,size,palette,gap=.012,stretch=0){
    const s=sin(e.yaw||0),c=cos(e.yaw||0);
    n=some(n);
    for(let i=0;i<n;i++){
      const d=reach*(i+.4)/n;
      const o=emit(DOT,palette[i%palette.length],e.x+s*d,e.y,e.z+c*d,s*.8,0,c*.8,size*(1-.45*i/n),.24);
      o.age=-i*gap;o.stretch=stretch;
    }
  }
  function speedlines(e,n,speed,palette){
    const s=sin(e.yaw||0),c=cos(e.yaw||0);
    n=some(n);
    for(let i=0;i<n;i++){
      const a=i*TAU/n+random(),r=.45+.3*random(),u=r*cos(a),v=r*sin(a);
      const o=emit(DOT,palette[i%palette.length],e.x+c*u-s*.6,e.y+v,e.z-s*u-c*.6,-s*speed,0,-c*speed,.045,.26);
      o.stretch=9;o.drag=2;o.age=-i*.012;
    }
  }

  const on={
    // ------------------------------------------------------------ Pip
    jump(e){puffs(e.x,e.y,e.z,8,3.2,.17);ring(true,e.x,e.y,e.z,.2,.85,.13,.26,ivory);},
    handup(e){
      // Two palm prints: a pad and four fingertips each.
      const s=sin(e.yaw||0),c=cos(e.yaw||0);
      for(const d of [-1,1]){
        for(let i=0;i<5;i++){
          const u=d*.36+(i?(i-2.5)*.13:0),v=i?.24-.03*Math.abs(i-2.5):0;
          const o=emit(DOT,i?mintPale:mint,e.x+c*u+s*v,e.y-.02,e.z-s*u+c*v,0,-.9,0,i?.075:.19,.46);
          o.drag=4;
        }
      }
      puffs(e.x,e.y-.15,e.z,8,6,.14,ivory,-.6);
      ring(true,e.x,e.y-.1,e.z,.25,1.15,.2,.34,mint,ivory);
    },
    land(e){
      const k=clamp01(((e.power??5)-2)/14);
      if(k<=0)return;
      puffs(e.x,e.y,e.z,6+8*k,2.2+4*k,.13+.16*k);
      if(k>.3)ring(true,e.x,e.y,e.z,.3,.8+1.1*k,.16,.3,ivory);
      if(k>.75)thump(.25*k);
    },
    skid(e){const s=sin(e.yaw||0),c=cos(e.yaw||0);for(let i=0;i<some(4);i++){
      const o=emit(PUFF,dust,e.x+(random()-.5)*.3,e.y+.08,e.z+(random()-.5)*.3,s*2.4,.8+random(),c*2.4,.13+.08*random(),.38);o.drag=5;o.swell=true;}},
    step(e){const o=emit(PUFF,dust,e.x,e.y+.05,e.z,(random()-.5)*.6,.55,(random()-.5)*.6,.1,.3);o.swell=true;o.drag=3;},
    ledge(e){dots(e.x,e.y+.05,e.z,6,2,.055,party,.3,1);puffs(e.x,e.y,e.z,3,1.2,.1);},
    hoist(e){puffs(e.x,e.y,e.z,6,2.2,.14);},
    punch(e){along(e,7,1.7,.1,[mint,ivory,mintPale]);},
    double(e){along(e,11,2.3,.15,[ivory,mint]);ring(false,e.x,e.y,e.z,.1,.6,.2,.2,ivory,mint);},
    mittBack(e){dots(e.x,e.y,e.z,3,1.1,.04,[mintPale,ivory],.22);},
    hit(e){
      const k=min(1.6,e.power||1);
      ring(false,e.x,e.y,e.z,.12,.62+.3*k,.5+.2*k,.24,ivory,mint).edge=ink;
      rays(e.x,e.y,e.z,10,7+3*k,.075,[ivory,mint],.28,2.2);
      chips(e.x,e.y,e.z,5+3*k,5.5,.15,bully,e.yaw??null,e.groundY??e.y-1);
      thump(.16*k);
    },
    clink(e){
      // Square and hollow: that did nothing, try another way.
      ring(false,e.x,e.y,e.z,.1,.58,.16,.26,gold,ivory).edge=ink;
      rings[(nextRing+RINGS-1)%RINGS].square=true;
      const o=ring(false,e.x,e.y,e.z,.1,.88,.06,.3,ink);o.square=true;o.turn=PI/4;
      for(let i=0;i<some(6);i++){
        const a=i*TAU/6,p=emit(CUBE,i%2?gold:ivory,e.x,e.y,e.z,5*sin(a),2+3*random(),5*cos(a),.085,.3);
        p.g=14;p.spin=18;
      }
    },
    clap(e){
      ring(false,e.x,e.y,e.z,.12,.62,.13,.22,ivory).edge=mintDeep;
      rays(e.x,e.y,e.z,6,4.5,.045,[ivory,mint],.2,1.6);
    },
    catch(e){
      const k=1+.16*(min(5,e.power||1)-1),floor=e.groundY??e.y-1;
      // A flash the size of Pip, a ring the size of the moment.
      ring(false,e.x,e.y,e.z,.25,.8*k,.8*k,.17,ivory).edge=mint;
      let o=ring(false,e.x,e.y,e.z,.4,1.35*k,.13,.4,mint,ivory);o.edge=mintDeep;
      o=ring(true,e.x,floor,e.z,.5,2.9*k,.28,.55,mint,ivory);o.hold=.15;o.edge=mintDeep;
      rays(e.x,e.y,e.z,14,12*k,.1,[ivory,mint],.42,2);
      dots(e.x,floor+.15,e.z,16,8*k,.105,[mint,ivory],.6,2.4,8);
      thump(.5);
    },
    bigmitts(e){
      for(const d of [-1,1]){
        const x=e.x+d*.55*cos(e.yaw||0),z=e.z-d*.55*sin(e.yaw||0);
        ring(false,x,e.y,z,.1,.62,.3,.36,mint,ivory);
        puffs(x,e.y-.1,z,6,1.8,.17,mintPale,1);
      }
      for(let i=0;i<some(10);i++){
        const a=i*TAU/10,o=emit(DOT,i%2?mint:ivory,e.x+.7*sin(a),e.y-.5,e.z+.7*cos(a),0,3.2,0,.06,.5);
        o.age=-i*.02;o.drag=2;
      }
    },
    zip(e){speedlines(e,14,9,[ivory,mint]);ring(false,e.x,e.y,e.z,.1,.75,.16,.28,mint,ivory);},
    fling(e){dots(e.x,e.y,e.z,10,4.5,.075,party,.4,2,7);puffs(e.x,e.y-.3,e.z,5,2.2,.14);},
    tug(e){rays(e.x,e.y,e.z,5,2.6,.04,[mint,ivory],.22,1);},
    yank(e){ring(false,e.x,e.y,e.z,.1,.8,.24,.26,ivory,mint);rays(e.x,e.y,e.z,10,7,.07,[ivory,mint],.3);thump(.18);},
    slingPull(e){
      const k=e.power??.5;
      const a=random()*TAU,o=emit(DOT,random()<.5?mint:ivory,e.x+.9*sin(a),e.y+.3*random(),e.z+.9*cos(a),-3.4*sin(a),0,-3.4*cos(a),.035+.04*k,.24);
      o.stretch=1;
    },
    slingGo(e){
      speedlines(e,22,13,[ivory,mint,ivory]);
      ring(false,e.x,e.y,e.z,.2,1.6,.5,.4,ivory,mint).edge=mintDeep;
      ring(true,e.x,e.groundY??e.y-.6,e.z,.3,2.3,.24,.45,ivory,mint);
      puffs(e.x,(e.groundY??e.y-.6),e.z,12,5,.26);
      thump(.55);
    },
    throw(e){along(e,6,1.2,.09,[ivory,mint]);ring(false,e.x,e.y,e.z,.1,.6,.14,.22,ivory);},
    hurt(e){
      const o=emit(STAR,0xffffff,e.x,e.y+.25,e.z,0,.8,0,.62,.4);o.spin=3;o.swell=true;
      ring(false,e.x,e.y+.25,e.z,.2,.95,.22,.3,ivory).edge=red;
      for(let i=0;i<some(4);i++){
        const a=i*TAU/4+.6,s=emit(STAR,0xffffff,e.x,e.y+.2,e.z,4*sin(a),4,4*cos(a),.16,.6);s.g=12;s.spin=9;
      }
      // Tufts of yarn drift after everything else has gone.
      for(let i=0;i<some(9);i++){
        const a=random()*TAU,s=emit(PUFF,i%3?mint:mintPale,e.x,e.y+.1,e.z,2.4*sin(a),2+2*random(),2.4*cos(a),.07+.05*random(),.9);
        s.drag=3;s.g=2.6;
      }
      thump(.45);
    },
    fall(e){puffs(e.x,e.y,e.z,7,2,.22,ivory,2.4,.7);},
    respawn(e){
      const o=ring(true,e.x,e.y,e.z,.2,1.5,.24,.6,mint,ivory);o.hold=.2;
      for(let i=0;i<some(14);i++){
        const a=i*TAU/7,s=emit(DOT,party[i%5],e.x+.6*sin(a),e.y+.1,e.z+.6*cos(a),0,3.4,0,.07,.55);
        s.age=-i*.022;s.drag=1.5;
      }
    },
    dead(e){on.hurt(e);puffs(e.x,e.y,e.z,12,3.4,.24,ivory);},
    checkpoint(e){
      const y=e.y+2;
      confetti(e.x,y,e.z,46,7.5);
      const o=ring(true,e.x,e.y,e.z,.4,2.9,.3,.8,mint,ivory);o.hold=.2;o.edge=mintDeep;
      for(let i=0;i<3;i++){const r=ring(false,e.x,y,e.z,.3,1.5,.1,.5,i%2?mint:ivory);r.age=-i*.13;}
      rays(e.x,y,e.z,10,7,.08,[ivory,mint],.4);
    },
    marble(e){
      // Every marble in a streak throws its sparkle a little higher.
      const k=min(10,e.power||1);
      ring(false,e.x,e.y,e.z,.08,.42+.02*k,.16,.24,ivory,mint);
      const n=some(5+(k>>1));
      for(let i=0;i<n;i++){
        const a=i*TAU/n+k,o=emit(DOT,i%2?ivory:mint,e.x+.2*sin(a),e.y,e.z+.2*cos(a),1.1*sin(a),2.2+.42*k,1.1*cos(a),.068+.003*k,.42+.02*k);
        o.age=-i*.018;o.drag=2.5;
      }
    },
    bigMarble(e){
      const o=ring(false,e.x,e.y,e.z,.3,2,.42,.7,mint,ivory);o.hold=.25;o.edge=mintDeep;
      rays(e.x,e.y,e.z,16,10,.11,[ivory,mint],.5);
      confetti(e.x,e.y,e.z,30,6.5);
      const s=emit(STAR,0xffffff,e.x,e.y+.4,e.z,0,2.4,0,.5,.7);s.spin=2;s.drag=2;s.swell=true;
    },
    yarn(e){
      for(let i=0;i<some(16);i++){
        // One strand of fluff winds itself up around Pip.
        const a=i*.8,o=emit(PUFF,i%3?mint:mintPale,e.x+.62*sin(a),e.y-.4+i*.07,e.z+.62*cos(a),1.4*cos(a),1.1,-1.4*sin(a),.085,.55);
        o.age=-i*.022;
      }
      ring(true,e.x,e.y-.5,e.z,.2,1.2,.2,.45,mint,ivory);
    },
    bounce(e){
      const k=e.power||1;
      ring(true,e.x,e.y,e.z,.25,1+.5*k,.2+.05*k,.34,ivory,mint);
      if(k>1)ring(true,e.x,e.y+.35,e.z,.2,.7+.4*k,.15,.4,ivory).age=-.05;
      puffs(e.x,e.y,e.z,6+2*k,2.6+k,.16+.02*k,ivory);
      for(let i=0;i<some(3+3*k);i++){
        const a=random()*TAU,o=emit(DOT,i%2?mint:ivory,e.x+.4*sin(a),e.y,e.z+.4*cos(a),0,6+3*k*random(),0,.045,.3);
        o.stretch=6;o.drag=3;
      }
      if(k>1)thump(.08*k);
    },
    swap(e){
      const o=ring(true,e.x,e.groundY??e.y,e.z,.4,6,.3,.5,ivory,blue);o.square=true;
      const s=ring(true,e.x,e.groundY??e.y,e.z,.4,6,.22,.5,red);s.square=true;s.age=-.08;
      rays(e.x,e.y,e.z,8,6,.06,[ivory],.25);
    },
    crate(e){chips(e.x,e.y,e.z,20,6.5,.27,wood,null,e.groundY??e.y-.7,.9);puffs(e.x,e.y-.4,e.z,8,3.4,.27,dust);
      ring(false,e.x,e.y,e.z,.2,1.05,.4,.24,ivory);thump(.2);},
    crown(e){
      const o=ring(false,e.x,e.y,e.z,.3,2,.24,.55,gold,ivory);o.hold=.1;
      rays(e.x,e.y,e.z,18,9,.11,[ivory,gold,mint],.6);
      confetti(e.x,e.y,e.z,34,6.5);
    },
    win(e){
      shower(e.x,e.groundY??e.y,e.z,3.4,64,5.5,true);
      // And a few for as long as anybody is still looking.
      shower(e.x,e.groundY??e.y,e.z,90,7,6);
      confetti(e.x,e.y+1,e.z,44,9);
      const o=ring(true,e.x,e.groundY??e.y,e.z,.5,5,.5,1,mint,ivory);o.hold=.3;o.edge=mintDeep;
    },

    // ------------------------------------------------------------ bullies
    notice(e){for(const [d,l] of [[-.5,1],[0,1.3],[.5,1]]){
      const o=emit(CUBE,gold,e.x+d*.5,e.y+.35,e.z,d*3,4.2*l,0,.075,.26);o.stretch=2.5;o.drag=5;}},
    lock(e){const o=ring(false,e.x,e.y,e.z,1.1,.35,.1,.22,red);o.square=true;o.edge=ink;},
    strike(e){chips(e.x,e.y,e.z,4,3.4,.1,[grit,dust],e.yaw??null,e.groundY??e.y-.6,.4);},
    slam(e){
      const r=e.power||2;
      const o=ring(true,e.x,e.y,e.z,.4,r*1.25,.34,.36,gold,red);o.square=true;o.edge=ink;
      const n=some(16);
      for(let i=0;i<n;i++){
        const a=i*TAU/n,p=emit(CUBE,i%3?grit:dust,e.x+.5*sin(a),e.y+.15,e.z+.5*cos(a),r*2.9*sin(a),1.6+random(),r*2.9*cos(a),.24+.16*random(),.5);
        p.drag=4.5;p.swell=true;p.spin=5;
      }
      chips(e.x,e.y+.1,e.z,8,5,.15,[ink,gold,red],null,e.y,.6);
      thump(min(.8,.3+.12*r));
    },
    wave(e){const o=ring(true,e.x,e.y,e.z,.3,1.3,.3,.2,gold);o.square=true;},
    timberFall(e){
      const s=sin(e.yaw||0),c=cos(e.yaw||0),n=some(18);
      for(let i=0;i<n;i++){
        const d=.4+4.2*(i>>1)/(n/2),w=i%2?1:-1;
        const o=emit(CUBE,i%3?grit:dust,e.x+s*d+c*.55*w,e.y+.12,e.z+c*d-s*.55*w,c*4.2*w,1.4+random(),-s*4.2*w,.26+.14*random(),.55);
        o.drag=4.5;o.swell=true;o.spin=4;
      }
      thump(.6);
    },
    thudSlam(e){
      const n=some(20);
      for(let i=0;i<n;i++){
        // Dust leaves by the four sides of the block, not in a circle.
        const side=i%4,u=((i>>2)/(n/4)-.4)*2.4,h=side*PI/2,s=sin(h),c=cos(h);
        const o=emit(CUBE,i%3?grit:dust,e.x+s*1.35+c*u,e.y+.14,e.z+c*1.35-s*u,s*5,1+random(),c*5,.28+.14*random(),.5);
        o.drag=4.5;o.swell=true;o.spin=4;
      }
      const o=ring(true,e.x,e.y,e.z,1.6,3,.26,.3,gold);o.square=true;o.edge=ink;
      thump(.55);
    },
    ah(e){
      const k=e.power||1,n=some(3+2*k);
      for(let i=0;i<n;i++){
        // Air is drawn in towards the nose.
        const a=i*TAU/n+k,r=.8+.15*k,o=emit(CUBE,k>2?gold:ivory,e.x+r*cos(a),e.y+r*sin(a),e.z+.3,-r*4*cos(a),-r*4*sin(a),-1,.07+.02*k,.24);
        o.spin=6;
      }
    },
    achoo(e){
      const s=sin(e.yaw||0),c=cos(e.yaw||0);
      for(let i=0;i<some(14);i++){
        const w=(random()-.5)*4.5,o=emit(CUBE,[gold,ivory,red][i%3],e.x,e.y,e.z,s*(5+5*random())+c*w,(random()-.3)*3.4,c*(5+5*random())-s*w,.13+.1*random(),.4);
        o.drag=4;o.spin=12;
      }
      const o=ring(false,e.x,e.y,e.z,.2,1.05,.34,.22,gold,ivory);o.square=true;o.edge=ink;
      thump(.2);
    },
    cube(e){chips(e.x,e.y,e.z,12,5.5,.2,[blue,blue,ink,gold],null,e.groundY??e.y-.4);
      const o=ring(false,e.x,e.y,e.z,.15,.8,.3,.22,ivory);o.square=true;},
    sawRev(e){sparks(e,4,3);},
    sawGo(e){sparks(e,10,6);const s=sin(e.yaw||0),c=cos(e.yaw||0);
      for(let i=0;i<some(5);i++){const o=emit(CUBE,grit,e.x,e.y+.1,e.z,-s*4+random()-.5,1+random(),-c*4+random()-.5,.2,.45);o.swell=true;o.drag=4;o.spin=4;}},
    sawStop(e){sparks(e,8,4);on.strike(e);},
    edge(e){for(let i=0;i<some(4);i++){const o=emit(CUBE,ivory,e.x+(i-1.5)*.35,e.y+1.6,e.z,(i-1.5)*1.2,2.6,0,.08,.4);o.stretch=2;o.drag=3;}},
    flap(e){const o=emit(CUBE,dust,e.x,e.y,e.z,(random()-.5)*2,-1.6,(random()-.5)*2,.1,.3);o.swell=true;},
    fuse(e){
      const k=e.power||1;
      for(let i=0;i<some(3+2*k);i++){const o=emit(CUBE,i%2?gold:red,e.x,e.y,e.z,(random()-.5)*4,2+3*random(),(random()-.5)*4,.07,.35);o.g=12;o.spin=14;}
      const o=ring(false,e.x,e.y,e.z,.1,.3+.16*k,.09,.2,k>2?red:gold);o.square=true;
    },
    boom(e){
      const r=e.power||2,y=e.y;
      // Three nested squares, hot to cold. Then soot, then nothing.
      let o=ring(false,e.x,y,e.z,.5,r*1.2,r*.7,.2,gold,ivory);o.square=true;o.edge=ink;
      o=ring(true,e.x,e.groundY??y-.5,e.z,.4,r*1.45,.4,.4,red,gold);o.square=true;o.edge=ink;
      for(let i=0;i<some(26);i++){
        const a=i*2.4,u=random(),v=(1.5+u*4)*r,hot=i<8?gold:i<17?red:ink;
        const p=emit(CUBE,hot,e.x,y,e.z,v*sin(a),(.4+random())*r*2.1,v*cos(a),(i<8?.72:.54)*(.6+.5*random())*r*.5,.34+.2*random());
        p.drag=4.5;p.swell=true;p.spin=5;p.age=i<8?0:-.03*(i%3);
      }
      for(let i=0;i<some(14);i++){
        const a=i*TAU/14,v=r*(.3+2.4*random()),p=emit(CUBE,i%3?dust:grit,e.x+.4*sin(a),y,e.z+.4*cos(a),v*sin(a),1.2+1.6*random(),v*cos(a),.34+.26*random(),.75);
        p.age=-.16-.08*random();p.drag=3;p.swell=true;p.spin=2.5;
      }
      chips(e.x,y,e.z,12,9,.16,[ink,red,gold],null,e.groundY??y-.5,.9);
      thump(1);
    },
    doorBash(e){on.strike(e);const o=ring(false,e.x,e.y,e.z,.2,.95,.24,.24,gold);o.square=true;o.edge=ink;thump(.25);},
    doorOff(e){
      chips(e.x,e.y,e.z,16,6,.16,[valley.wood,valley.trunk,red,ink],null,e.groundY??e.y-1,.8);
      for(let i=0;i<some(9);i++){
        // Long splinters.
        const a=random()*TAU,o=emit(CUBE,i%2?valley.wood:valley.plank[0],e.x,e.y,e.z,6*sin(a),2+5*random(),6*cos(a),.06,.5);
        o.stretch=4;o.g=14;
      }
      ring(false,e.x,e.y,e.z,.2,1.1,.36,.26,ivory,mint);
      thump(.25);
    },
    ko(e){
      ring(false,e.x,e.y,e.z,.3,1.5,.55,.24,ivory,gold).edge=ink;
      rays(e.x,e.y,e.z,12,11,.1,[ivory,gold],.34,2.4);
      chips(e.x,e.y,e.z,10,7,.17,bully,e.yaw??null,e.groundY??e.y-1,.8);
      puffs(e.x,(e.groundY??e.y-1),e.z,8,3.6,.25);
      thump(.4);
    },
    bossKO(e){
      let o=ring(false,e.x,e.y,e.z,.5,4.4,1.5,.42,ivory,gold);o.edge=ink;
      o=ring(true,e.x,e.groundY??e.y-1.5,e.z,.6,6.5,.6,1,gold,ivory);o.hold=.25;o.edge=ink;
      rays(e.x,e.y,e.z,22,17,.17,[ivory,gold,red],.55,2.6);
      chips(e.x,e.y,e.z,34,11,.27,bully,null,e.groundY??e.y-1.5,1.3);
      puffs(e.x,(e.groundY??e.y-1.5),e.z,16,7,.5,dust,1,.8);
      thump(1);
    },
    roar(e){for(let i=0;i<3;i++){const o=ring(false,e.x,e.y,e.z,.4,2.8,.2,.5,i%2?gold:red);o.square=true;o.age=-i*.12;o.edge=ink;}thump(.35);},
    bossPhase(e){on.roar(e);chips(e.x,e.y,e.z,18,8,.22,bully,null,e.groundY??e.y-1.5,1);thump(.7);},
    fistOff(e){on.doorBash(e);chips(e.x,e.y,e.z,8,5,.13,[red,ink,gold]);},
    fistOut(e){sparks(e,6,4);},
    fistBack(e){const o=ring(false,e.x,e.y,e.z,.7,.2,.14,.2,red);o.square=true;},
    shrug(e){
      // Off! Square, loud and outwards.
      const y=e.groundY??e.y,o=ring(true,e.x,y,e.z,.8,3.4,.3,.34,red,gold);o.square=true;o.edge=ink;
      for(let i=0;i<some(12);i++){
        const a=i*TAU/12,p=emit(CUBE,i%2?gold:ivory,e.x+1.1*sin(a),y+2.2,e.z+1.1*cos(a),6.5*sin(a),2.4,6.5*cos(a),.13,.34);p.g=12;p.spin=14;
      }
      thump(.22);
    },
    spin(e){
      const y=e.groundY??e.y;
      for(let i=0;i<3;i++){const o=ring(true,e.x,y,e.z,.9+.3*i,2.4+.4*i,.16,.4,i%2?ivory:gold);o.age=-i*.1;o.edge=ink;}
      for(let i=0;i<some(14);i++){
        // Dust is dragged round with him.
        const a=i*TAU/14,o=emit(PUFF,i%3?grit:dust,e.x+1.6*sin(a),y+.12,e.z+1.6*cos(a),5*cos(a),.8,-5*sin(a),.24+.1*random(),.5);o.drag=3;o.swell=true;
      }
    },
    topple(e){
      const y=e.groundY??e.y;
      puffs(e.x,y,e.z,12,4.6,.3);
      const o=ring(true,e.x,y,e.z,.6,2.6,.26,.36,ivory,gold);o.edge=ink;
      thump(.4);
    },
    stun(e){
      // Stars go round, the way they have to.
      for(let i=0;i<some(5);i++){
        const a=i*TAU/5,o=emit(STAR,0xffffff,e.x+.7*sin(a),e.y+.3,e.z+.7*cos(a),2.6*cos(a),.7,-2.6*sin(a),.3,.85);o.spin=5;o.drag=1.2;
      }
      ring(false,e.x,e.y,e.z,.15,.95,.2,.3,gold,ivory).edge=ink;
    },
    buckle(e){
      const y=e.groundY??e.y;
      const o=ring(true,e.x,y,e.z,.6,2.8,.28,.34,ivory,gold);o.square=true;o.edge=ink;
      chips(e.x,y+.8,e.z,12,5.5,.17,bully,null,y,.8);puffs(e.x,y,e.z,8,3.8,.26);
      thump(.35);
    },
    rocket(e){
      const s=sin(e.yaw||0),c=cos(e.yaw||0);
      for(let i=0;i<some(7);i++){const o=emit(PUFF,i%2?dust:ivory,e.x-s*.2,e.y,e.z-c*.2,-s*(1.5+2*random())+random()-.5,1+random(),-c*(1.5+2*random())+random()-.5,.2+.08*random(),.5);o.drag=3.5;o.swell=true;}
      sparks(e,6,5);
      const o=ring(false,e.x,e.y,e.z,.1,.6,.2,.2,gold,red);o.square=true;
    },
    grab(e){ring(false,e.x,e.y,e.z,.15,.72,.16,.24,mint,ivory).edge=mintDeep;dots(e.x,e.y,e.z,6,3,.055,[mint,ivory],.28);},
    drawer(e){
      const s=sin(e.yaw||0),c=cos(e.yaw||0);
      for(let i=0;i<some(10);i++){
        const w=i%2?1:-1,o=emit(PUFF,dust,e.x-s*(.3+.2*(i>>1))+c*1.5*w,e.y-.3+.5*random(),e.z-c*(.3+.2*(i>>1))-s*1.5*w,c*2.2*w+s,.7,-s*2.2*w+c,.2+.08*random(),.5);
        o.drag=4;o.swell=true;
      }
      ring(false,e.x,e.y,e.z,.15,.9,.18,.32,mint,ivory).edge=mintDeep;
      thump(.2);
    },
    wallBreak(e){
      const y=e.groundY??e.y-1.4;
      ring(false,e.x,e.y,e.z,.3,2.2,.7,.26,ivory,gold).edge=ink;
      chips(e.x,e.y+.5,e.z,22,7.5,.34,[red,blue,red,blue,ink],e.yaw??null,y,1.1);
      chips(e.x,e.y-.6,e.z,14,5,.24,[red,blue,ink],null,y,1);
      puffs(e.x,y,e.z,14,4.4,.36);
      thump(.6);
    },
    revive(e){puffs(e.x,e.groundY??e.y,e.z,6,2,.17);const o=ring(true,e.x,e.groundY??e.y,e.z,.2,.95,.14,.26,ivory);o.square=true;},
    rope(e){
      const k=min(1.4,(e.power||8)/9);
      ring(false,e.x,e.y,e.z,.15,.6+.3*k,.2,.24,ivory,red);
      puffs(e.x,e.groundY??e.y-.9,e.z,5,2.4,.16);
      thump(.16*k);
    },
    tugStart(e){ring(false,e.x,e.y,e.z,.2,1.4,.34,.4,mint,ivory).edge=ink;rays(e.x,e.y,e.z,12,7,.08,[mint,gold],.35);thump(.3);},
    snap(e){
      ring(false,e.x,e.y,e.z,.2,2.2,.8,.4,ivory,mint).edge=mintDeep;
      rays(e.x,e.y,e.z,18,14,.1,[ivory,mint],.4,2.6);
      for(let i=0;i<some(12);i++){const a=random()*TAU,o=emit(PUFF,mint,e.x,e.y,e.z,3*sin(a),1+3*random(),3*cos(a),.1,.8);o.drag=3;o.g=3;}
      thump(.7);
    }
  };
  function sparks(e,n,v){
    const s=sin(e.yaw||0),c=cos(e.yaw||0);
    for(let i=0;i<some(n);i++){
      const w=(random()-.5)*v,o=emit(CUBE,i%2?gold:ivory,e.x,e.y+.12,e.z,-s*v+c*w,1.5+2.5*random(),-c*v-s*w,.055,.28);
      o.g=14;o.stretch=2;
    }
  }

  const {begin,end,shadow,disc,lane,wave,reticle,landing}=marks;
  return {
    event(e){if(Object.hasOwn(on,e.type))on[e.type](e);},
    update(dt,camera){
      if(camera)lens.copy(camera.matrixWorld);
      kick*=exp(-7*dt);
      if(kick<.004)kick=0;
      pour(dt);
      motes.step(dt,lens);
      drawRings(dt);
      bursts.step(dt);
    },
    begin,end,shadow,disc,lane,wave,reticle,landing,
    burst:bursts.burst,
    handles:Object.keys(on),
    get kick(){return kick;},
    get count(){return motes.alive;},
    clear(){
      motes.clear();bursts.clear();kick=0;
      for(const o of rings)o.live=false;
      for(const s of showers)s.left=0;
    }
  };
}
