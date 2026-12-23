import * as T from 'three';
import {classic} from '../../core/palette.js';
import {ivory} from '../../core/valley.js';
import {wrapAngle,clampSym,mix,hop} from '../../core/math.js';
import {registerMask} from '../faces.js';
import {
  PI,sin,cos,max,abs,half,sides,ease,beat,recoil,ink,shape,sharedPaint,linkage
} from './builder.js';
import {DIP,offer} from '../../stage/acts.js';
import {feel,knock as bump,now as every,span,tumble,wear} from './feel.js';

const {red,blue,gold}=classic,pink=0xff2f9a;

registerMask('blockade',{ // Heavy lids over a crooked smirk nobody sees until the door goes
  eyes:['drop','low'],tense:['glare','hook'],side:1,gasp:1,
  teeth:[-30,-20,-14,-18,2,-16,18,-13,37,-3,30,-21,17,-26,1,-30,-15,-28]
});

// Centre of the slab at rest, and how far the knob travels before he lets go.
const DOOR={y:.99,z:.75,w:1.9,h:1.9,d:.28,pull:.72};

// Somebody's front door, still wearing the hinges it was torn off with.
// The knob sits proud of the middle and is the only pink on any bully.
function door({box,drum,add}){
  const {w,h,d}=DOOR,f=d/2;
  box(ink,0,0,0,w,h,d*.82);
  box(blue,0,.02,0,w-.13,h-.13,d);
  // Panels are cut as ink frames, so the lines hold at distance. The back
  // face gets the same two rails because the camera sees that side as well.
  for(const x of sides)for(const [y,tall] of [[.54,.5],[-.5,.58]]){
    box(ink,x*.45,y,0,.66,tall,d+.03);
    box(blue,x*.45,y,0,.5,tall-.16,d+.075);
  }
  box(gold,0,.54,f+.02,.1,.34,.09); // letter slot, turned on its end
  for(const y of [-.62,.02,.66]){
    box(gold,-w/2-.03,y,.05,.2,.25,.34);
    box(gold,-w/2-.19,y+.04,-.02,.2,.2,.09,0,.5,y*.4);
  }
  drum(gold,0,-.04,f+.03,.3,.3,.07,8,half,0,PI/8);
  drum(ink,0,-.04,f+.1,.12,.12,.1,6,half);
  add(new T.SphereGeometry(.215,9,6),pink,0,-.04,f+.24);
}

export function makeDoor(){
  const m=new T.Mesh(shape('blockade/door',door),sharedPaint);
  m.name='door';
  return m;
}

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
  const a=new T.Vector3(),b=new T.Vector3(),cover=new T.Vector3(),wave=new T.Vector3();
  const flat=new T.Quaternion(),up=new T.Quaternion(),e=new T.Euler();
  // Remember when a phase began, but only if it followed on from another. A
  // single posed frame shows the settled version.
  let was='',last=-9,entered=-9;
  return (t,k,p,m,w,c)=>{
    const now=c.extra.door===false?'bare':k;
    if(now!==was||t<last){entered=t-last>=0&&t-last<.1?t:-9;was=now;}
    last=t;
    const age=t-entered;
    const f=feel(t,k,p,c,{rate:9.5}),what=k==='act'?c.extra.act:'';
    for(const o of wild)o.on=0;
    const x=c.extra,bare=k==='bare'||x.door===false;
    const wind=k==='wind'&&!bare,strike=k==='strike'&&!bare,recover=k==='recover'&&!bare,stun=k==='stun';
    const pull=k==='tug'?x.tug??0:0,tugging=k==='tug';
    // Without the door he is a much shorter bully. Behind it he is on tiptoe.
    const tall=bare?0:1;
    // Seconds since he lost the door drive the slow realisation.
    const since=bare?x.since??age:0;
    const freeze=bare?1-ease((since-.62)/.1):0;          // still holding a door that is gone
    const check=bare?beat(since,.2,.28,.42,.5):0;        // looks at his hands
    const down=bare?beat(since,.42,.52,.66,.74):0;       // looks at his shorts
    const yelp=bare?beat(since,.64,.74,.8,.98):0;
    const ashamed=bare?1-freeze:0;

    const step=t*(bare?21:13),shuffle=m*(1-w);
    const haul=wind?ease(p/.55):strike?1-ease(p/.2):0;
    const rattle=wind&&!c.reduce?sin(p*70)*.02*ease((p-.3)/.4):0;
    const shove=strike?ease((p-.06)/.3):recover?1-ease((p-.5)/.42):0;
    // He overcommits: the door drags him on to his toes, teeters, and thumps back.
    const teeter=recover?beat(p,0,.2,.42,.68):0;
    const thump=recover?recoil(max(0,(p-.66)/.34),1.5):0;
    const slump=stun&&!bare?1-ease((p-.72)/.28):0;
    // Every few seconds he drops out of sight and pops back up, one brow first.
    const turn=t%4.6,still=k==='idle'&&!bare?(1-m)*ease(age/.5):0;
    const duck=still*beat(turn,3.1,3.28,3.62,3.86),peek=still*beat(turn,.7,.95,2.1,2.5);
    const strain=tugging?max(pull,.25*ease(age/.12))+.12*pull*(1-pull):0,shake=c.reduce?0:strain*sin(t*47);
    const hopping=Math.abs(sin(step));

    let doorX=0,doorY=0,doorZ=0,doorTip=0,doorYaw=0,doorRoll=0,fun='',raise=0,ahead=0,tip=0,nod=0,side=0;
    const lend=(i,on,px,py,pz,rx=0,ry=0,rz=0)=>{const o=wild[i];o.on=on;o.at.set(px,py,pz);o.x=rx;o.y=ry;o.z=rz;};
    if(!bare)fun=play();
    slab.visible=!bare;
    slab.position.set(.035*shuffle*sin(step)+.03*shake,
      DOOR.y+.07*shuffle*hopping+.2*haul+.05*shove+.1*pull-.03*teeter+.05*thump+.09*slump+.02*pull,
      DOOR.z-.24*haul+.5*shove+DOOR.pull*pull+.12*strain*sin(t*31)*(1-pull));
    slab.position.x+=doorX;slab.position.y+=doorY;slab.position.z+=doorZ;
    slab.rotation.set(-.33*haul+.15*shove+.2*teeter-.11*thump-.1*pull+.09*slump,
      .05*shuffle*sin(step)+rattle*2,.055*shuffle*sin(step)+rattle+.03*shake-.13*slump+.012*sin(t*2.1)*still);
    slab.rotation.x+=doorTip;slab.rotation.y+=doorYaw;slab.rotation.z+=doorRoll;

    const pant=ashamed*(1-m)*(.02*sin(t*17));
    const y=.62+.17*tall+.018*sin(t*2.1)-.3*duck-.16*haul+.06*shove+.1*teeter-.14*pull-.22*slump
      +shuffle*(bare?.12:.06)*hopping+.36*yelp-.08*ashamed*(1-m)-.05*freeze+pant;
    trunk.position.set(.05*shuffle*sin(step+.6)-.14*peek,y,
      -.02-.2*haul+.4*shove+.13*teeter+.32*pull-.12*strain+.3*freeze);
    trunk.position.y+=raise;trunk.position.z+=ahead*.7;
    trunk.rotation.set(tip-.22*haul+.2*shove+.24*teeter-.62*pull-.12*strain-.4*freeze+.16*ashamed*(1-m)-.22*ashamed*m,
      ashamed*m*.22*sin(step*.5),.07*shuffle*sin(step)-.05*peek+.06*ashamed*(1-m)*sin(t*19)*.4);
    trunk.scale.set(1-.12*yelp,1+.2*yelp-.1*thump,1-.12*yelp);

    // Mortified, he checks whether you are looking. You are.
    const you=clampSym(wrapAngle(-c.yaw),1.15),guilt=ashamed*(1-.75*m);
    head.position.y=1.14-.1*haul+.05*peek;
    head.rotation.set(nod+.1*haul-.18*shove-.3*teeter+.34*pull+.62*down+.24*freeze-.18*ashamed*m+.12*duck+.4*slump,
      side+f.look+.3*peek-.55*check*sin((since-.2)*20)+you*guilt+.4*ashamed*m*sin(t*6),
      -.13*peek+.08*sin(t*1.7)*still+.05*shake+.25*slump*sin(p*9)+.09*guilt);
    blush.visible=bare&&since>.6;
    const lift=.05*peek-.1*haul+.13*pull+.16*yelp+.12*down+.09*ashamed+.1*teeter;
    for(let i=0;i<2;i++){
      const d=sides[i],sly=i?still*(.09+.05*peek):0;
      brows[i].position.y=.3+lift+sly;
      // Scowling slopes in, pleading slopes out.
      brows[i].rotation.z=d*(.08+.34*(haul+shove*.7)+.16*strain*(1-pull)-.42*(ashamed+pull*.8+teeter*.7))+d*sly;
    }

    const hopping2=i=>what==='bounce'?max(0,raise):what==='march'?.2*max(0,sin(p*2*PI+i*PI)):k==='fume'&&i?.3*beat(p%.3,.05,.12,.16,.25):0;
    const flail=t*2.6%2<1?0:1;                            // which hand has given up on covering
    const swapT=(t*2.6%1),swap=ease(swapT/.22);
    for(let i=0;i<2;i++){
      const {d,arm,leg,boot,hook,open}=limbs[i],s=d*sin(step);
      const holding=!ashamed;
      hook.visible=holding;open.visible=!holding;
      if(holding){
        if(bare){
          // Exactly where the door was.
          b.set(d*(.95-.06*check),1.42,DOOR.z+DOOR.pull-.12*check);
          e.set(-.1,.5*d*check,0);hook.quaternion.setFromEuler(e);
        }else{
          b.set(d*DOOR.w/2,.34,0).applyQuaternion(slab.quaternion).add(slab.position);
          hook.quaternion.copy(slab.quaternion);
        }
        const o=wild[i];
        if(o.on>0){
          b.lerp(o.at,o.on);
          hook.visible=o.on<.5;open.visible=!hook.visible;
          open.position.copy(b);open.scale.setScalar(1);open.quaternion.setFromEuler(e.set(o.x,o.y,o.z));
        }
        hook.position.copy(b);
      }else{
        // One hand in front and one behind. On the run they take turns to panic.
        // Standing still, the left one cannot decide which side is worse.
        const seat=d>0?0:m>.5?1:ease((t*.8%1-.5)/.1)*(1-ease((t*.8%1-.9)/.1));
        cover.set(d*(.13-.05*seat)-.5*hop(seat)*(d<0),-.02,mix(.5,-.53,seat)).applyQuaternion(trunk.quaternion).add(trunk.position);
        wave.set(d*(.86+.12*sin(t*23)),1.5+.16*cos(t*27),.08).applyQuaternion(trunk.quaternion).add(trunk.position);
        const out=max(m*(flail===i?swap:1-swap),yelp);
        b.lerpVectors(cover,wave,out);
        e.set(.12,0,d*(1.25-.2*d*sin(t*17)*(1-m)));flat.setFromEuler(e);
        e.set(.2*sin(t*23),0,d*-.32+.4*sin(t*23+i));up.setFromEuler(e);
        open.quaternion.slerpQuaternions(flat,up,out);
        open.position.copy(b);open.scale.setScalar(.86+.2*out);
      }
      a.set(.46*d,.62,0).applyQuaternion(trunk.quaternion).add(trunk.position);
      between(arm,a,b);

      const dig=max(strain,freeze),knock=ashamed*(1-m);
      const lift2=hopping2(i)+max(0,s)*m*(bare?.34:.15)+(d>0?.17*teeter+.12*haul*(wind?1-ease((p-.75)/.2):1):.26*teeter)+.24*yelp;
      boot.position.set(d*(.3+.06*haul+.05*shove+.12*dig-.03*knock+.14*yelp),lift2,
        -.02+m*(bare?.42:.18)*-d*cos(step)+.2*d*shove*-1+.62*dig*(.5+.5*pull+.5*freeze)-.2*teeter+.02*shake);
      boot.rotation.set(m*(bare?.7:.25)*max(0,s)+.42*teeter-.42*dig,d*(.18-.75*knock),0);
      // Heels dug in: keep the sole's back edge on the floor.
      boot.position.y+=max(0,sin(-boot.rotation.x))*.24+max(0,sin(boot.rotation.x))*.44;
      a.set(.22*d,-.06,0).applyQuaternion(trunk.quaternion).add(trunk.position);
      b.set(0,.3,-.03).applyQuaternion(boot.quaternion).add(boot.position);
      between(leg,a,b);
    }

    if(k==='die'){
      // Even upside down, one hand stays where it matters.
      tumble(body,p,c,bare?1.5:2,.75);
    }else wear(body,f,.35);
    act(fun||f.mood?fun||f.mood:bare?(since<.42?(check>.4?'blink':'smug'):since<.95?'shock':m>.5?(t%1.4<.9?'shock':'grit'):(t%1.9<1.2?'shock':'stun')):
      stun?'dazed':tugging?(pull>.62?'shock':'grit'):teeter>.35?'shock':recover&&p<.9?'dazed':
      shove>.2||haul>.4?'angry':peek>.3?'smug':'idle');

    // Everything he does for his own amusement, door included.
    function play(){
      if(f.on){
        // The door shakes with it. One hand comes over the top to say who.
        doorY=.05*f.ha;doorRoll=.05*sin(t*19);doorTip=-.1*f.back;raise=.1+.05*f.ha;tip=-.1*f.back;nod=-.24*f.back+.12;side=.1*sin(t*3.7);
        lend(1,1,.52,1.5+.06*f.ha,1.5,1.25,0,-.1);
        return f.mood;
      }
      if(k==='panic'){doorRoll=.05*sin(t*43);doorY=-.05;raise=-.2;return f.mood;}
      if(f.mood){doorY=max(0,-f.squash)*.5;raise=max(0,-f.squash);return f.mood;}
      if(what==='shove'){
        const back=span(p,.1,.28,.12),go=beat(p,.28,.4,.46,.85),jolt=recoil(max(0,(p-.4)/.6),3);
        doorZ=-.26*back+.62*go;doorTip=-.24*back+.16*go;doorRoll=p>.4?.07*jolt:0;ahead=-.2*back+.6*go;tip=-.3*back+.4*go;raise=.2*go;nod=-.42*go;
        return p<.32?'grit':p<.85?'haha':'smug';
      }
      if(what==='poke'){
        const back=span(p,.16,.34,.1),jab=beat(p,.37,.5,.55,.8);
        doorYaw=.38;doorX=-.3;doorZ=-.04;raise=.02;side=.12;
        lend(1,1,.52,1.02,1.02-.3*back+.62*jab,1.35,0,0);
        return jab>.3?'haha':'smug';
      }
      if(what==='tease'){
        // One hand is quite enough door. The other one is having fun.
        const low=offer(p);
        doorTip=-.06;doorRoll=.04*sin(p*2*PI);raise=.12*(1-low);tip=.12*low;nod=-.2*(1-low)+.16*low;side=.25;
        lend(1,1,.95,2.62-DIP.blockade*low,.75,low>.5?1.4:.2,0,0);
        return low>.5?'wink':'haha';
      }
      if(what==='bounce'){
        const air=hop((p+.5)%1),land=bump(p,.5,.17);
        raise=.55*air-.16*land;doorY=.55*air-.02*land;doorTip=-.2*air;doorRoll=.08*sin(p*2*PI);nod=-.18*air;
        return land>.2||p<.25?'haha':'chuckle';
      }
      if(what==='march'){
        // Nose up, door out front like a breastplate, chain over the shoulder.
        const q=p*2*PI;
        doorY=.05*abs(cos(q));doorRoll=.06*sin(q);doorTip=-.12;raise=.06*abs(cos(q))+.04;tip=-.2;nod=-.22;side=.08*sin(q);
        lend(1,1,.86,1.3+.04*sin(q*2),-.42,-.5,PI,0);
        return 'smug';
      }
      const rap=k==='idle'&&c.extra.calm?every(t,9.2,3.4,4.9):-1;
      if(rap>=0){
        // Knocks on his own door. Wonders who it is. Looks. Nobody. Again.
        const on=span(rap,.05,.42,.06),tap=on*max(0,sin(rap*3.4*22)),look=span(rap,.5,.88,.06);
        doorZ=.035*tap;doorTip=.03*tap;raise=-.12*on+.2*look;tip=.3*look;side=1*sin(rap*17)*look;nod=.12*look;
        lend(1,on,.3,1.05,.42+.12*tap,.9,PI,0);
        return look>.4?'shock':on>.4?'smug':'';
      }
      return '';
    }
  };
}
