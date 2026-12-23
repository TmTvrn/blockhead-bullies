import * as T from 'three';
import {blue,gold,ivory,red} from '../../core/palette.js';
import {clampSym,ease,hop,mix,wrapAngle} from '../../core/math.js';
import {DIP,offer} from '../../game/hums/teasing.js';
import {registerMask} from '../faces.js';
import {air,back,gloat,jab,jolt,push,stamp} from '../kit/acts.js';
import {tumble,wear} from '../kit/body.js';
import {ink,linkage} from '../kit/builder.js';
import {PI,abs,beat,clock,cos,knock,max,now,recoil,sides,sin,span} from '../kit/curves.js';
import {feel} from '../kit/feel.js';
import {door} from '../props/door.js';

registerMask('blockade',{ // Heavy lids over a crooked smirk nobody sees until the door goes
  eyes:['drop','low'],tense:['glare','hook'],side:1,gasp:1,
  teeth:[-30,-20,-14,-18,2,-16,18,-13,37,-3,30,-21,17,-26,1,-30,-15,-28]
});

// Centre of the slab at rest, and how far the knob travels before he lets go.
const DOOR={y:.99,z:.75,wide:1.9,pull:.72};

export function buildBlockade(part,body,face){
  // Vest, boxers and head move as one trunk. Everything he hides is under it.
  const trunk=part(body,({box,shell})=>{
    shell([[.44,.42,.31,red],[.66,.5,.36,red],[.82,.3,.28,red]]);
    box(ink,0,.43,0,1.02,.1,.74);
    box(ivory,0,.22,0,.98,.34,.7);
    for(const d of sides)box(ivory,.255*d,-.05,0,.47,.22,.7);
    // Each check runs right through, so front and seat match.
    for(const [x,y] of [[-.33,.27],[-.02,.22],[.32,.29],[-.33,-.04],[.18,-.05],[.42,.08]])box(red,x,y,0,.13,.13,y<0?.74:.73);
    for(const [z,y] of [[-.17,.15],[.16,.26],[.02,-.05]])box(red,0,y,z,1.05,.12,.12);
  });
  const head=part(trunk,({box,poly})=>{
    box(gold,0,0,0,.98,.98,.98);
    poly(ink,[-.16,0,.14,0,.3,.2,.06,.13,-.04,.26,-.14,.12,-.32,.17],-.09,.18,0,.47,-.05);
  },0,1.14,.02);
  const act=face(head,.98);
  const blush=part(head,({box})=>{for(const d of sides)box(red,.37*d,-.1,0,.17,.12,.02);},0,0,.49);
  const brows=sides.map(d=>part(head,({box})=>box(ink,0,0,0,.36,.105,.1),.235*d,.31,.52));
  const slab=part(body,door);
  slab.name='door';
  const between=linkage(.04);
  const limbs=sides.map(d=>{
    const arm=part(body,({box})=>box(gold,0,0,0,.2,1,.2));
    const leg=part(body,({box})=>box(gold,0,0,0,.19,1,.19));
    const boot=part(body,({shell})=>shell([
      [0,.23,.34,ink,.1],[.08,.23,.34,blue,.1],[.2,.2,.28,blue,.06],[.23,.19,.2,blue,-.03],[.31,.2,.21,blue,-.03]
    ]));
    // Two hands: hooked over the edge of a door, and open with nothing to hold.
    const hook=part(body,({box})=>{
      box(red,.13*d,0,-.04,.26,.56,.44);
      for(const y of [-.19,0,.19])box(red,-.09*d,y,.23,.38,.155,.17);
      box(ink,.13*d,0,-.28,.21,.4,.07);
    });
    const open=part(body,({box})=>{
      box(red,0,0,0,.42,.36,.22);
      for(const x of [-.145,0,.145])box(red,x,.28,.02,.115,.25,.17,0,0,-x*1.4);
      box(red,-.25*d,.06,.05,.14,.24,.15,0,0,.7*d);
      box(ink,0,-.2,0,.3,.07,.2);
    });
    return {d,arm,leg,boot,hook,open};
  });

  // A hand that has something better to do than hold a door.
  const wild=sides.map(()=>({on:0,at:new T.Vector3(),x:0,y:0,z:0}));
  const lend=(i,on,x,y,z,rx=0,ry=0,rz=0)=>{const o=wild[i];o.on=on;o.at.set(x,y,z);o.x=rx;o.y=ry;o.z=rz;};
  const a=new T.Vector3(),b=new T.Vector3(),cover=new T.Vector3(),wave=new T.Vector3();
  const flat=new T.Quaternion(),up=new T.Quaternion(),e=new T.Euler();
  // What he does for his own amusement: where the door goes, and what he adds
  // to it himself.
  const D={x:0,y:0,z:0,tip:0,yaw:0,roll:0,raise:0,ahead:0,lean:0,nod:0,side:0};
  // How far into everything he is, 0 to 1 each.
  const M={};

  function measure(t,k,p,m,c,age){
    const x=c.extra,bare=k==='bare'||x.door===false;
    const wind=k==='wind'&&!bare,strike=k==='strike'&&!bare,recover=k==='recover'&&!bare,tug=k==='tug';
    M.bare=bare;M.step=t*(bare?21:13);
    // Seconds since he lost the door drive the slow realisation: still holding
    // it, a look at his hands, a look at his shorts, and then it sinks in.
    const since=M.since=bare?x.since??age:0;
    M.freeze=bare?1-ease((since-.62)/.1):0;
    M.check=bare?beat(since,.2,.28,.42,.5):0;
    M.down=bare?beat(since,.42,.52,.66,.74):0;
    M.yelp=bare?beat(since,.64,.74,.8,.98):0;
    M.ashamed=bare?1-M.freeze:0;

    M.haul=wind?ease(p/.55):strike?1-ease(p/.2):0;
    M.rattle=wind&&!c.reduce?sin(p*70)*.02*ease((p-.3)/.4):0;
    M.shove=strike?ease((p-.06)/.3):recover?1-ease((p-.5)/.42):0;
    // He overcommits: the door drags him on to his toes, teeters, and thumps back.
    M.teeter=recover?beat(p,0,.2,.42,.68):0;
    M.thump=recover?recoil(max(0,(p-.66)/.34),1.5):0;
    M.slump=k==='stun'&&!bare?1-ease((p-.72)/.28):0;
    // Every few seconds he drops out of sight and pops back up, one brow first.
    const turn=t%4.6;
    M.still=k==='idle'&&!bare?(1-m)*ease(age/.5):0;
    M.duck=M.still*beat(turn,3.1,3.28,3.62,3.86);M.peek=M.still*beat(turn,.7,.95,2.1,2.5);
    const pull=M.pull=tug?x.tug??0:0;
    M.strain=tug?max(pull,.25*ease(age/.12))+.12*pull*(1-pull):0;
    M.shake=c.reduce?0:M.strain*sin(t*47);
  }

  function holdDoor(t,shuffle){
    const {step,haul,shove,teeter,thump,slump,pull,strain,shake,rattle,still}=M;
    slab.position.set(.035*shuffle*sin(step)+.03*shake+D.x,
      DOOR.y+.07*shuffle*abs(sin(step))+.2*haul+.05*shove+.1*pull-.03*teeter+.05*thump+.09*slump+.02*pull+D.y,
      DOOR.z-.24*haul+.5*shove+DOOR.pull*pull+.12*strain*sin(t*31)*(1-pull)+D.z);
    slab.rotation.set(-.33*haul+.15*shove+.2*teeter-.11*thump-.1*pull+.09*slump+D.tip,
      .05*shuffle*sin(step)+rattle*2+D.yaw,.055*shuffle*sin(step)+rattle+.03*shake-.13*slump+.012*sin(t*2.1)*still+D.roll);
  }

  function moveTrunk(t,m,shuffle){
    const {bare,step,haul,shove,teeter,thump,slump,pull,strain,peek,duck,yelp,freeze,ashamed}=M,rest=ashamed*(1-m);
    // Without the door he is a much shorter bully. Behind it he is on tiptoe.
    trunk.position.set(.05*shuffle*sin(step+.6)-.14*peek,
      .62+(bare?0:.17)+.018*sin(t*2.1)-.3*duck-.16*haul+.06*shove+.1*teeter-.14*pull-.22*slump
        +shuffle*(bare?.12:.06)*abs(sin(step))+.36*yelp-.08*rest-.05*freeze+rest*(.02*sin(t*17))+D.raise,
      -.02-.2*haul+.4*shove+.13*teeter+.32*pull-.12*strain+.3*freeze+D.ahead*.7);
    trunk.rotation.set(D.lean-.22*haul+.2*shove+.24*teeter-.62*pull-.12*strain-.4*freeze+.16*rest-.22*ashamed*m,
      ashamed*m*.22*sin(step*.5),.07*shuffle*sin(step)-.05*peek+.06*rest*sin(t*19)*.4);
    trunk.scale.set(1-.12*yelp,1+.2*yelp-.1*thump,1-.12*yelp);
  }

  function moveHead(t,p,m,c,look){
    const {bare,since,haul,shove,teeter,slump,pull,strain,shake,still,peek,duck,yelp,freeze,check,down,ashamed}=M;
    // Mortified, he checks whether you are looking. You are.
    const you=clampSym(wrapAngle(-c.yaw),1.15),guilt=ashamed*(1-.75*m);
    head.position.y=1.14-.1*haul+.05*peek;
    head.rotation.set(D.nod+.1*haul-.18*shove-.3*teeter+.34*pull+.62*down+.24*freeze-.18*ashamed*m+.12*duck+.4*slump,
      D.side+look+.3*peek-.55*check*sin((since-.2)*20)+you*guilt+.4*ashamed*m*sin(t*6),
      -.13*peek+.08*sin(t*1.7)*still+.05*shake+.25*slump*sin(p*9)+.09*guilt);
    blush.visible=bare&&since>.6;
    const lift=.05*peek-.1*haul+.13*pull+.16*yelp+.12*down+.09*ashamed+.1*teeter;
    for(let i=0;i<2;i++){
      const d=sides[i],sly=i?still*(.09+.05*peek):0;
      brows[i].position.y=.3+lift+sly;
      // Scowling slopes in, pleading slopes out.
      brows[i].rotation.z=d*(.08+.34*(haul+shove*.7)+.16*strain*(1-pull)-.42*(ashamed+pull*.8+teeter*.7))+d*sly;
    }
  }

  // Hooked over the edge of the door, or exactly where the door was.
  function grip(i){
    const {d,hook,open}=limbs[i],o=wild[i];
    if(M.bare){
      b.set(d*(.95-.06*M.check),1.42,DOOR.z+DOOR.pull-.12*M.check);
      hook.quaternion.setFromEuler(e.set(-.1,.5*d*M.check,0));
    }else{
      b.set(d*DOOR.wide/2,.34,0).applyQuaternion(slab.quaternion).add(slab.position);
      hook.quaternion.copy(slab.quaternion);
    }
    const free=o.on>0;
    if(free){
      b.lerp(o.at,o.on);
      open.position.copy(b);open.scale.setScalar(1);open.quaternion.setFromEuler(e.set(o.x,o.y,o.z));
    }
    hook.visible=!free||o.on<.5;open.visible=!hook.visible;
    hook.position.copy(b);
  }

  // One hand in front and one behind. On the run they take turns to panic.
  // Standing still, the left one cannot decide which side is worse.
  function hide(i,t,m){
    const {d,hook,open}=limbs[i],beatOf=t*2.6,swap=ease(beatOf%1/.22),panicking=(beatOf%2<1?0:1)===i;
    hook.visible=false;open.visible=true;
    const seat=d>0?0:m>.5?1:ease((t*.8%1-.5)/.1)*(1-ease((t*.8%1-.9)/.1));
    cover.set(d*(.13-.05*seat)-(d<0?.5*hop(seat):0),-.02,mix(.5,-.53,seat)).applyQuaternion(trunk.quaternion).add(trunk.position);
    wave.set(d*(.86+.12*sin(t*23)),1.5+.16*cos(t*27),.08).applyQuaternion(trunk.quaternion).add(trunk.position);
    const out=max(m*(panicking?swap:1-swap),M.yelp);
    b.lerpVectors(cover,wave,out);
    flat.setFromEuler(e.set(.12,0,d*(1.25-.2*d*sin(t*17)*(1-m))));
    up.setFromEuler(e.set(.2*sin(t*23),0,d*-.32+.4*sin(t*23+i)));
    open.quaternion.slerpQuaternions(flat,up,out);
    open.position.copy(b);open.scale.setScalar(.86+.2*out);
  }

  // `own` is how high he lifts this foot for fun.
  function moveLeg(i,m,wind,p,own){
    const {d,leg,boot}=limbs[i],{bare,step,haul,shove,teeter,yelp,strain,freeze,pull,shake,ashamed}=M;
    const s=d*sin(step),dig=max(strain,freeze),knees=ashamed*(1-m);
    boot.position.set(d*(.3+.06*haul+.05*shove+.12*dig-.03*knees+.14*yelp),
      own+max(0,s)*m*(bare?.34:.15)+(d>0?.17*teeter+.12*haul*(wind?1-ease((p-.75)/.2):1):.26*teeter)+.24*yelp,
      -.02-m*(bare?.42:.18)*d*cos(step)-.2*d*shove+.62*dig*(.5+.5*pull+.5*freeze)-.2*teeter+.02*shake);
    boot.rotation.set(m*(bare?.7:.25)*max(0,s)+.42*teeter-.42*dig,d*(.18-.75*knees),0);
    // Heels dug in: keep the sole's back edge on the floor.
    boot.position.y+=max(0,sin(-boot.rotation.x))*.24+max(0,sin(boot.rotation.x))*.44;
    a.set(.22*d,-.06,0).applyQuaternion(trunk.quaternion).add(trunk.position);
    b.set(0,.3,-.03).applyQuaternion(boot.quaternion).add(boot.position);
    between(leg,a,b);
  }

  // The door shakes with it. One hand comes over the top to say who.
  function laugh(t,f){
    D.y=.05*f.ha;D.roll=.05*sin(t*19);D.tip=-.1*f.back;D.raise=.1+.05*f.ha;D.lean=-.1*f.back;D.nod=-.24*f.back+.12;D.side=.1*sin(t*3.7);
    lend(1,1,.52,1.5+.06*f.ha,1.5,1.25,0,-.1);
  }

  function emote(t,k,f){
    if(k==='panic'){D.roll=.05*sin(t*43);D.y=-.05;D.raise=-.2;}
    else{D.raise=max(0,-f.squash);D.y=D.raise*.5;}
  }

  const acts={
    shove(p){
      const lean=span(p,.1,.28,.12),go=push(p);
      D.z=-.26*lean+.62*go;D.tip=-.24*lean+.16*go;D.roll=p>.4?.07*jolt(p):0;D.ahead=-.2*lean+.6*go;D.lean=-.3*lean+.4*go;D.raise=.2*go;D.nod=-.42*go;
      return p<.32?'grit':p<.85?'haha':'smug';
    },
    poke(p){
      const out=jab(p);
      D.yaw=.38;D.x=-.3;D.z=-.04;D.raise=.02;D.side=.12;
      lend(1,1,.52,1.02,1.02-.3*back(p)+.62*out,1.35);
      return out>.3?'haha':'smug';
    },
    // One hand is quite enough door. The other one is having fun.
    tease(p){
      const low=offer(p);
      D.tip=-.06;D.roll=.04*sin(p*2*PI);D.raise=.12*(1-low);D.lean=.12*low;D.nod=-.2*(1-low)+.16*low;D.side=.25;
      lend(1,1,.95,2.62-DIP.blockade*low,.75,low>.5?1.4:.2);
      return low>.5?'wink':'haha';
    },
    bounce(p){
      const u=air(p),land=knock(p,.5,.17);
      D.raise=.55*u-.16*land;D.y=.55*u-.02*land;D.tip=-.2*u;D.roll=.08*sin(p*2*PI);D.nod=-.18*u;
      return gloat(p,land);
    },
    // Nose up, door out front like a breastplate, chain over the shoulder.
    march(p){
      const q=p*2*PI;
      D.y=.05*abs(cos(q));D.roll=.06*sin(q);D.tip=-.12;D.raise=.06*abs(cos(q))+.04;D.lean=-.2;D.nod=-.22;D.side=.08*sin(q);
      lend(1,1,.86,1.3+.04*sin(q*2),-.42,-.5,PI);
      return 'smug';
    }
  };
  const lifted=(i,k,what,p)=>what==='bounce'?max(0,D.raise):what==='march'?.2*max(0,sin(p*2*PI+i*PI)):k==='fume'&&i?.3*stamp(p):0;

  // Knocks on his own door. Wonders who it is. Looks. Nobody. Again.
  function rap(u){
    const on=span(u,.05,.42,.06),tap=on*max(0,sin(u*3.4*22)),look=span(u,.5,.88,.06);
    D.z=.035*tap;D.tip=.03*tap;D.raise=-.12*on+.2*look;D.lean=.3*look;D.side=sin(u*17)*look;D.nod=.12*look;
    lend(1,on,.3,1.05,.42+.12*tap,.9,PI);
    return look>.4?'shock':on>.4?'smug':'';
  }

  function amuse(t,k,p,c,f){
    for(const key in D)D[key]=0;
    for(const o of wild)o.on=0;
    if(M.bare)return f.mood;
    if(f.on)laugh(t,f);
    else if(f.mood)emote(t,k,f);
    else if(k==='act')return acts[c.extra.act]?.(p)??'';
    else if(k==='idle'&&c.extra.calm){
      const u=now(t,9.2,3.4,4.9);
      if(u>=0)return rap(u);
    }
    return f.mood;
  }

  function mood(t,k,p,m){
    const {since}=M;
    if(M.bare){
      if(since<.42)return M.check>.4?'blink':'smug';
      if(since<.95)return 'shock';
      return m>.5?(t%1.4<.9?'shock':'grit'):t%1.9<1.2?'shock':'stun';
    }
    if(k==='stun')return 'dazed';
    if(k==='tug')return M.pull>.62?'shock':'grit';
    if(M.teeter>.35)return 'shock';
    if(k==='recover'&&p<.9)return 'dazed';
    return M.shove>.2||M.haul>.4?'angry':M.peek>.3?'smug':'idle';
  }

  const since=clock();
  return (t,k,p,m,w,c)=>{
    measure(t,k,p,m,c,since(t,c.extra.door===false?'bare':k));
    const f=feel(t,k,p,c,9.5),fun=amuse(t,k,p,c,f),what=k==='act'?c.extra.act:'',shuffle=m*(1-w);
    slab.visible=!M.bare;
    holdDoor(t,shuffle);
    moveTrunk(t,m,shuffle);
    moveHead(t,p,m,c,f.look);
    for(let i=0;i<2;i++){
      if(M.ashamed)hide(i,t,m);else grip(i);
      a.set(.46*sides[i],.62,0).applyQuaternion(trunk.quaternion).add(trunk.position);
      between(limbs[i].arm,a,b);
      moveLeg(i,m,k==='wind'&&!M.bare,p,lifted(i,k,what,p));
    }
    // Even upside down, one hand stays where it matters.
    if(k==='die')tumble(body,p,c,M.bare?1.5:2,.75);
    else wear(body,f,.35);
    act(fun||mood(t,k,p,m));
  };
}
