import {classic} from '../../core/palette.js';
import {
  PI,sin,cos,max,half,sides,ease,pulse,ink,joint,ramp
} from './builder.js';

const {red,blue,gold}=classic;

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
  return (t,k,p,m,_w,c)=>{
    const held=k==='held',wind=k==='wind',pop=(k==='recover'||k==='stun')&&c.mode==='pop';
    const tick=held?3*ramp(c.extra.fuse??0):wind?p*3:0,blink=wind||held?pulse(tick%1,.137,.235):0;
    const swell=wind?(.118*blink+.052*tick+.176*ease((p-.882)/.118)):held?.13*blink+.07*tick:0;
    const flat=pop?1-ease((p-.55)/.328):0;
    const bounce=pop?Math.abs(sin(PI*3*p))*(1-p)**2:0;
    const run=wind?ease((tick-2)/.983):pop?1-ease((p-.121)/.558):0;
    const panic=wind&&tick>=2||pop&&p<.72;
    const dir=c.swing||1;
    // Escape screen-left or screen-right even while the body faces Pip.
    rig.rotation.y=-c.yaw;
    const roll=.36*sin(c.yaw),flick=wind||held?.065*tick*sin(29*tick)*tick/3:0;
    orb.position.y=1.352+.054*sin(4.2*t)+.116*m*Math.abs(sin(t*11))+.33*blink+.362*tick/3
      -.684*flat+.668*bounce-.147*c.tuck;
    orb.rotation.set(-.31+.072*blink-.122*flat,roll,
      .096*m*sin(11*t)+flick-.335*dir*flat+.095*sin(3.52*t));
    orb.scale.set(1+swell-.429*flat,1+swell-.508*flat+.086*blink,1+swell-.41*flat);
    const gap=wind||held?.049*tick+.062*blink:0;
    upper.position.y=gap;lower.position.y=-gap;
    star.scale.setScalar(1+.365*blink+.27*tick/3-.76*flat);
    star.rotation.z=t*1.74+tick*.76+.725*blink;
    act(flat>.26?'dazed':tick>2?'shock':tick>1?'grit':tick>.15?'angry':'idle');
    for(let i=0;i<2;i++){
      const boot=boots[i],d=sides[i],pace=panic?1:m;
      const step=d*pace*sin((panic?38:14)*t);
      const turn=wind?ease((tick-1.78)/.35):pop?1-2*ease(p/.137)+ease((p-.51)/.217):0;
      boot.position.set(dir*4.76*run+d*(.581-.213*run)+.328*step*dir*turn,
        .218+.041*pace+.246*Math.abs(step)+.173*max(0,step)+.203*c.tuck,
        .129+.293*d*run+.256*step*(1-run));
      boot.rotation.set(-.598*step+.28*c.tuck,dir*turn*half+roll*(1-run)+.145*d,-.192*d*pace);
    }
    if(held){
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
  };
}
