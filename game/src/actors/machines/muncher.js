// The Muncher: a road roller that grew teeth. Two spiked drums for a mouth,
// headlights for eyes, and a hopper at the back that is always full.
import {blue,gold,red} from '../../core/palette.js';
import {PI,sin,cos,max,abs,half,sides,ease,beat,ink,joint} from '../kit/builder.js';
import {drawnFace,navy,pair,wine} from '../kit/limbs.js';
import {buildBolt} from '../royals/bolt.js';
import {buildNut} from '../royals/nut.js';

const lamp=pts=>pair(pts,gold,.01),lid=pts=>pair(pts,ink);
const moods={
  idle:[...lid([8,4,46,4,46,34,8,18]),...lamp([14,8,38,8,38,24,14,14])],
  glad:[...lid([8,4,46,4,46,40,8,24]),...lamp([13,7,41,7,41,31,13,18])],
  shock:[...lid([6,2,46,2,46,46,6,46]),...lamp([11,7,41,7,41,41,11,41]),...pair([21,16,31,16,31,28,21,28],ink,.02)],
  down:[...lid([6,2,46,2,46,46,6,46]),...lamp([11,7,41,7,41,41,11,41]),...pair([21,7,31,7,31,17,21,17],ink,.02)],
  // Brows up in the middle. It would like to talk about this.
  sorry:[...lid([6,2,46,2,46,28,6,46]),...lamp([11,7,41,7,41,25,11,40]),...pair([14,12,28,12,28,28,14,30],ink,.02)]
};

export function buildMuncher(part,body,face){
  // z=0 is the front teeth, everything else is behind them.
  const all=joint(body,0,0,0),hull=joint(all);
  part(hull,({box,poly})=>{
    box(blue,0,2.5,-5.3,5.6,2.3,6.2);box(navy,0,1.3,-5.3,5.0,.5,6.4);
    box(gold,0,3.72,-5.3,5.9,.22,6.5);
    for(const d of sides){
      // Hazard stripes along the flank, one of them missing.
      for(let i=0;i<6;i++)if(i!==3||d<0)poly(i%2?ink:gold,[-.5,-.3,.1,-.3,.5,.3,-.1,.3],-3-i*.95,.05,d*2.82,3.35,0,d*half,0);
      box(ink,d*2.86,3.0,-5.3,.08,.16,5.6);
      for(let i=0;i<4;i++)box(red,d*2.86,2.1,-3.1-i*1.45,.1,.7,.7,PI/4,0,0);
    }
    // Hopper full of road.
    box(wine,0,4.3,-7.2,4.6,1.1,2.4);box(ink,0,4.88,-7.2,4.8,.14,2.6);
    for(const [x,z,c,a] of [[-1.3,-7.5,gold,.3],[.2,-6.9,ink,.8],[1.4,-7.4,gold,-.4],[-.4,-7.8,red,.1]])box(c,x,5.1,z,1,.7,.9,a,a*2,.2);
  });
  const tracks=sides.map(d=>part(all,({box})=>{
    box(ink,d*2.95,.75,-5.2,1.1,1.5,6.9);box(navy,d*2.98,.75,-5.2,1.16,.8,6.1);
    for(let i=0;i<5;i++)box(gold,d*3.1,.72,-2.7-i*1.25,1.0,.62,.62,PI/4,0,0);
  }));
  const plates=sides.map(d=>part(all,({box})=>{for(let i=0;i<9;i++)box(gold,d*2.95,1.56,-2.1-i*.76,1.16,.1,.3);}));
  // The head: a brow with lamps, cheeks, and the two drums between them.
  const head=joint(hull,0,2.2,-2.1);
  part(head,({box})=>{
    box(red,0,1.75,.35,6.6,1.5,2.0);box(wine,0,.98,.5,6.5,.16,1.9);
    for(const d of sides){box(red,d*3.15,-.1,.6,.4,3.0,2.3);box(gold,d*3.38,-.1,.6,.1,.5,.5,PI/4,0,0);box(ink,d*2.2,2.7,-.1,.4,.6,.4);}
  });
  const act=drawnFace(head,4.2,1.37,'muncher',moods).wear;head.getObjectByName('face').position.y=1.05;
  const drum=(y,z)=>part(head,({drum:d,box})=>{
    d(ink,0,0,0,.62,.62,5.8,8,0,0,half);
    for(let r=0;r<4;r++)for(let i=0;i<7;i++){const a=r*half+(i%2)*PI/4;box(gold,-2.5+i*.83,.74*sin(a),.74*cos(a),.42,.42,.42,PI/4-a,0,0);}
  },0,y,z);
  const over=drum(.25,1.15),under=drum(-1.25,.95);
  const stack=part(hull,({drum:d,box})=>{d(ink,0,.7,0,.28,.24,1.5,8);d(gold,0,1.45,0,.36,.36,.2,8);box(ink,0,0,0,.8,.2,.8);},2.0,3.9,-3.4);
  const cab=joint(hull,-.4,3.85,-4.2);
  part(cab,({box})=>{box(red,0,.3,0,3.0,.8,1.7);box(ink,0,.74,0,3.1,.12,1.8);for(const d of sides)box(ink,d*1.45,1.8,-.75,.12,2.2,.12);box(gold,0,2.95,-.2,3.4,.18,2.2);});
  const riders=[buildNut,buildBolt].map((make,i)=>{const seat=joint(cab,sides[i]*.75,i?-.35:.3,.1);seat.scale.setScalar(i?.78:.66);return {seat,play:make(part,seat,face)};});
  const boom=part(hull,({box})=>{box(ink,1.5,0,0,3.4,.2,.2);box(gold,3.1,0,0,.3,.34,.34);box(ink,3.2,-.55,0,.07,1.1,.07);},.1,4.7,-6.4);
  return (t,k,p,m,w,c)=>{
    const {extra,reduce}=c,still=reduce?.3:1,speed=extra.speed||0;
    all.rotation.set(0,0,0);all.position.set(0,0,0);hull.rotation.set(0,0,0);head.rotation.set(0,0,0);hull.position.set(0,0,0);
    const go=k==='walk'?Math.min(1,speed/6):0;
    let mood='glad',ride='laugh',rp=(t*.7)%1,chew=go,roll=t*(3+4*go);
    hull.position.y=.05*abs(sin(t*13))*go*still;hull.rotation.x=.012*sin(t*17)*go*still;
    if(k==='roar'){
      const u=beat(p,.42,.5,.8,1);all.rotation.x=-.5*(1-ease(p/.45));head.rotation.x=-.28*u;chew=1;roll=t*9;
    }else if(k==='spit'){
      head.rotation.x=-.3*beat(p,0,.06,.2,.6);chew=0;mood='shock';ride='bicker';rp=p;roll=-t*8*(1-p);
    }else if(k==='edge'){
      // Down. Then at us, for as long as it takes.
      const u=ease((p-.12)/.15)*(1-ease((p-.42)/.12)),us=ease((p-.5)/.14);
      head.rotation.x=.32*u;head.rotation.y=-.5*us;all.rotation.x=.05*sin(p*14)*still;
      mood=p<.45?'down':'shock';ride=p<.45?'bicker':'panic';chew=0;roll=0;
    }else if(k==='topple'){all.rotation.x=(extra.tip||0)*2.2;mood='sorry';chew=0;}
    else if(k==='idle'){mood='idle';ride='idle';}
    head.position.y=2.2+.12*max(0,sin(t*15))*chew*still;
    over.rotation.x=roll;under.rotation.x=-roll;
    const run=(t*speed*.5)%.76;plates.forEach(g=>g.position.z=run-.38);
    tracks.forEach((g,i)=>g.position.y=.02*sin(t*23+i*2)*go*still);
    stack.scale.y=1+.12*sin(t*19)*(go+.2)*still;
    boom.visible=!!extra.load;
    riders.forEach((r,i)=>{r.seat.visible=!extra.empty;if(extra.empty)return;r.play(t+i*.4,ride==='laugh'&&!i&&t%5>3?'bicker':ride,rp,0,0,c);});
    act(mood);
  };
}
