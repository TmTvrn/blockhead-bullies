import {blue,gold,red} from '../../core/palette.js';
import {ease,clamp01,hop} from '../../core/math.js';
import {registerMask} from '../faces.js';
import {ink,joint} from '../kit/builder.js';
import {PI,sin,cos,max,abs,half,sides,beat,pulse,knock,now,span} from '../kit/curves.js';
import {air,gloat} from '../kit/acts.js';
import {aloft,tumble,wear} from '../kit/body.js';
import {feel} from '../kit/feel.js';

const SMIRK=[-33,-10,-19,-19,-7,-15,3,-21,14,-14,
  22,-17,36,-3,25,-28,12,-25,2,-35,-10,-26,-21,-30];
registerMask('bomb',{
  eyes:['drop','high'],tense:['low','peak'],side:1,gasp:2,
  teeth:[-28,-24,-17,-9,-6,-14,7,-7,23,-17,28,-32,14,-24,3,-31,-7,-23,-17,-31],
  // His own teeth droop at rest. That is no way to look pleased.
  grin:SMIRK,smirk:SMIRK
});

export function buildBomb(part,body,face){
  const rig=joint(body),orb=joint(rig);
  // Two red caps part to reveal a jagged gold grin around the equator.
  const upper=part(orb,({shell,poly,box})=>{
    shell([[0,.895,.794,red],[.37,.82,.773,red],[.84,.437,.416,red]]);
    // A collar round the wick, and a lid seam that shows from above.
    box(ink,0,.83,0,.52,.1,.5);
    box(ink,0,.41,0,1.61,.07,1.52);
    poly(ink,[-.075,.806,.085,.806,.036,1.132,-.306,1.391,-.366,1.263,-.117,1.041],-.093,.186);
  });
  const lower=part(orb,({shell,box,poly})=>{
    shell([[-.84,.451,.407,red],[-.37,.82,.773,red],[0,.895,.794,red]]);
    box(ink,0,.191,0,1.57,.416,1.453);
    const zigzag=[-.73,.025,-.382,.247,-.173,.179,.16,.364,.337,.253,.735,.367,
      .396,.098,.15,.193,-.109,.02,-.369,.112,-.73,.004];
    for(const side of sides)poly(gold,zigzag,0,0,.79*side,0,0,side*half);
    poly(gold,zigzag,.731);
  });
  const block=part(orb,({poly})=>poly(gold,[-.557,.557,.557,.557,.557,-.497,
    .387,-.646,-.387,-.646,-.557,-.497],-.159,.243),0,.036,.824);
  const act=face(block,1.117,.096);
  const star=part(upper,({poly})=>{
    const pts=[];
    for(let i=0;i<12;i++){
      const r=i%2?.154:.382;
      pts.push(r*sin(i*PI/6),r*cos(i*PI/6));
    }
    poly(gold,pts,-.094,.188);
  },-.355,1.347);
  const boots=sides.map(d=>{
    const boot=part(rig,({shell})=>shell([
      [-.207,.232,.42,ink,.073],[-.13,.232,.42,blue,.073],[-.034,.224,.411,blue,.073],
      [.092,.212,.316,blue,-.021],[.11,.197,.203,blue,-.135],[.308,.186,.192,blue,-.135]
    ]));
    boot.name=d<0?'leftBoot':'rightBoot';
    return boot;
  });
  // He always shows his face, so ahead is a direction, not an axis.
  let yaw=0,fx=0,fz=1;

  // One boot, from the point of view of where he is going.
  function put(i,along,up,pitch,out=.5){
    const d=sides[i];
    boots[i].position.set(d*out*(.45+.55*abs(fz))+fx*along,.218+up,fz*along+(d*out*fx*-.4));
    boots[i].rotation.set(pitch,yaw*.8,0,'YXZ');
  }

  function dangle(t,tick,roll,flick){
    // Upstairs and helpless. The kicks get faster as the wick gets shorter.
    const pace=t*13+tick*5;
    orb.position.y+=.24;
    orb.rotation.set(-.26+.1*sin(t*6),roll+.12*sin(t*9),.14*sin(t*7.4)+flick);
    act(tick>1.6?'shock':tick>.8?'grit':'angry');
    for(let i=0;i<2;i++){
      const d=sides[i],kick=sin(pace+i*PI);
      boots[i].position.set(d*.5,.4+.12*Math.abs(kick),.1+.36*kick);
      boots[i].rotation.set(-.95*kick,.1*d+roll,-.12*d);
    }
  }

  function laugh(t,f){
    // The lid flaps. One boot drums on the floor, the other one says who.
    upper.position.y=.06+.2*f.ha;lower.position.y=-.03;
    orb.position.y+=.1*f.ha-.12;orb.rotation.x-=.24*f.back-.06;
    put(0,-.1,.2*abs(sin(t*12)),.3*sin(t*12));put(1,.78+.1*sin(t*9),.42+.06*f.ha,-1.05,.36);
    act(f.mood);
  }

  function pop(t,p,roll,calm){
    // Knees up. This is the brave part.
    const spin=calm?0:2*PI*ease(p);
    orb.scale.setScalar(1.12+.22*p);orb.position.y=1.35;orb.rotation.set(-.3+spin,roll,0);
    star.scale.setScalar(1.5+.4*sin(t*50));
    for(let i=0;i<2;i++)put(i,.25,.45+.2*hop(p),-.9);
    act('bellow');
  }

  function play(what,p){
    if(what==='bounce'){
      const up=air(p),land=knock(p,.5,.17);
      orb.position.y=1.3+.6*up-.24*land;orb.scale.set(1+.14*land,1-.17*land,1+.14*land);
      upper.position.y=.18*land+.05*up;orb.rotation.x-=.12*up;
      for(let i=0;i<2;i++)put(i,.28*up,.6*up,-.9*up+.1);
      act(gloat(p,land));
    }else if(what==='shove'){
      // It is a bomb kicking you, and it thinks that is hilarious.
      const back=span(p,.12,.3,.12),kick=beat(p,.29,.4,.44,.72);
      put(1,-.55*back+.98*kick,.3*back+.36*kick,.8*back-1.1*kick,.3);
      orb.rotation.x+=.2*back-.34*kick;orb.position.y-=.1*back;orb.position.x=-fx*.2*kick;orb.position.z=-fz*.2*kick;
      upper.position.y=.16*span(p,.42,.8);
      act(p<.32?'grit':p<.84?'haha':'smug');
    }else{
      const a=p*2*PI;
      for(let i=0;i<2;i++){const s=sin(a+i*PI);put(i,.36*cos(a+i*PI),.34*max(0,s),-.7*max(0,s));}
      orb.position.y=1.38+.09*abs(cos(a));orb.rotation.z=.1*sin(a);orb.rotation.x-=.16;
      act('smug');
    }
  }

  function fidget(t){
    // A yawn as wide as a lid can go, then a little tap dance.
    const yawn=now(t,8.8,2.2,1.4),tap=now(t,8.8,1.8,5.2);
    if(yawn>=0){
      const gape=beat(yawn,0,.35,.62,.88);
      upper.position.y=.34*gape;lower.position.y=-.06*gape;orb.rotation.x-=.24*gape;orb.position.y+=.1*gape;
      act(yawn>.1&&yawn<.76?'yawn':'sleepy');
    }else if(tap>=0){
      const on=span(tap,.05,.95,.08),s=sin(tap*44);
      put(0,.2*max(0,s)*on,.24*max(0,s)*on,-.6*max(0,s)*on);put(1,.2*max(0,-s)*on,.24*max(0,-s)*on,-.6*max(0,-s)*on);
      orb.rotation.z+=.12*s*on;act('wink');
    }
  }

  return (t,k,p,m,_w,c)=>{
    const held=k==='held',wind=k==='wind';
    yaw=c.yaw;fx=sin(yaw);fz=cos(yaw);
    const tick=held?3*clamp01(c.extra.fuse??0):wind?p*3:0,blink=wind||held?pulse(tick%1,.137,.235):0;
    const swell=wind?(.118*blink+.052*tick+.176*ease((p-.882)/.118)):held?.13*blink+.07*tick:0;
    const run=wind?ease((tick-2)/.983):0;
    const panic=wind&&tick>=2;
    // Escape screen-left or screen-right even while the body faces Pip.
    rig.rotation.set(0,-c.yaw,0);
    const roll=.36*sin(c.yaw),flick=wind||held?.065*tick*sin(29*tick)*tick/3:0;
    orb.position.x=orb.position.z=0;
    orb.position.y=1.352+.054*sin(4.2*t)+.116*m*abs(sin(t*11))+.33*blink+.362*tick/3;
    orb.rotation.set(-.31+.072*blink,roll,
      .096*m*sin(11*t)+flick+.095*sin(3.52*t));
    orb.scale.set(1+swell,1+swell+.086*blink,1+swell);
    const gap=wind||held?.049*tick+.062*blink:0;
    upper.position.y=gap;lower.position.y=-gap;
    star.scale.setScalar(1+.365*blink+.27*tick/3);
    star.rotation.z=t*1.74+tick*.76+.725*blink;
    act(tick>2?'shock':tick>1?'grit':tick>.15?'angry':'idle');
    for(let i=0;i<2;i++){
      const boot=boots[i],d=sides[i],pace=panic?1:m;
      const step=d*pace*sin((panic?38:14)*t);
      const turn=wind?ease((tick-1.78)/.35):0;
      boot.position.set(4.76*run+d*(.581-.213*run)+.328*step*turn,
        .218+.041*pace+.246*abs(step)+.173*max(0,step),
        .129+.293*d*run+.256*step*(1-run));
      boot.rotation.set(-.598*step,turn*half+roll*(1-run)+.145*d,-.192*d*pace,'XYZ');
    }
    if(held)dangle(t,tick,roll,flick);
    const f=feel(t,k,p,c,12);
    if(k==='die'){tumble(body,p,c,2,.9);return;}
    if(k==='thrown'){
      aloft(body,k,t,p,c,1.3);
      for(let i=0;i<2;i++)put(i,.35*sin(t*31+i*PI),.1,-.9*sin(t*31+i*PI),.7);
      star.scale.setScalar(1.6);act('shock');
      return;
    }
    wear(body,f,.3);
    if(f.on){
      laugh(t,f);
    }else if(f.mood&&!held){
      upper.position.y=max(0,-f.squash)*1.1;orb.rotation.y+=f.look;act(f.mood);
      if(k==='panic')for(let i=0;i<2;i++)put(i,.2*sin(t*30+i*PI),.16*abs(sin(t*30+i*PI)),-.4*sin(t*30+i*PI));
    }else if(k==='strike'){
      pop(t,p,roll,c.reduce);
    }else if(k==='act'){
      play(c.extra.act,p);
    }else if(k==='idle'&&c.extra.calm){
      fidget(t);
    }
  };
}
