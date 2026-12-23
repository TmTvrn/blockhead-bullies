import * as T from 'three';
import {blue,gold,red} from '../../core/palette.js';
import {clampSym,wrapAngle,ease} from '../../core/math.js';
import {registerMask} from '../faces.js';
import {ink,joint} from '../kit/builder.js';
import {PI,sin,cos,max,half,sides,pulse,beat,recoil,knock,now,span} from '../kit/curves.js';
import {air,back,gloat} from '../kit/acts.js';
import {aloft,tumble} from '../kit/body.js';
import {feel} from '../kit/feel.js';
import {DIP,offer} from '../../game/hums/teasing.js';

registerMask('imp',{
  eyes:['peak','drop'],tense:['dart','drop'],side:1,gasp:3,
  teeth:[-40,-6,-20,-14,-10,-7,6,-15,17,-9,34,-15,43,-10,31,-30,13,-27,3,-39,-15,-32,-20,-24]
});

export function buildImp(part,body,face){
  // A school beanie pulled down over a cube, with somebody's boots hanging
  // out of it. From above: red and blue wedges, a gold propeller, two boots.
  const rig=joint(body);
  const head=part(rig,({box,add})=>{
    box(gold,0,-.21,0,1.16,.92,1.1);
    box(blue,0,.24,.05,1.38,.1,1.36);
    // Eight dome wedges in turn, each two bands tall.
    const ring=(r,y,i)=>{const a=(i+.5)*PI/4;return [r*sin(a),y,r*cos(a)];};
    for(const [tint,odd] of [[red,0],[blue,1]]){
      const xyz=[];
      for(let i=odd;i<8;i+=2){
        const a=ring(.8,.26,i),b=ring(.8,.26,i+1),c=ring(.56,.68,i),d=ring(.56,.68,i+1);
        xyz.push(...a,...b,...d,...a,...d,...c,...c,...d,0,.88,0);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      add(g,tint,0,0,0);
    }
    box(ink,0,.93,0,.13,.3,.13);
  });
  const mood=face(head,1.08,.56);
  head.getObjectByName('face').position.y=-.25;
  const imp=part(head,({box,poly,drum})=>{
    for(const s of sides){
      // Paddles widen to the tip so a slow spin still reads as a propeller.
      poly(gold,[.1*s,.09,1.3*s,.25,1.3*s,-.25,.1*s,-.09],-.05,.1,0,0,half);
      box(ink,1.56*s,0,0,.55,.1,.5);
    }
    drum(red,0,.06,0,.24,.17,.24,6);
  },0,1.067,0);
  imp.name='propeller';
  const hips=joint(rig);
  // Long legs run up inside the block. A passenger just pulls out more leg.
  const boots=sides.map(d=>part(hips,({box,shell})=>{
    box(red,0,-.05,0,.17,.96,.17);
    shell([[-.96,.25,.4,ink,.12],[-.88,.25,.4,gold,.12],
      [-.68,.23,.35,gold,.09],[-.64,.2,.21,gold,-.03],[-.42,.24,.24,gold,-.03]]);
    // Pull tab on the heel. An invitation.
    box(ink,0,-.42,-.3,.2,.3,.1);
  },.32*d,-.58,0));

  const boot=(i,pitch,out=.1,twist=.1)=>boots[i].rotation.set(pitch,twist*sides[i],out*sides[i]);

  function carry(t,yaw){
    // Rated for one. The boots stretch, the blades beg, and he checks with
    // you, then with the cargo, then with you.
    const look=(t*.55)%1,fret=ease((look-.4)/.06)*(1-ease((look-.8)/.06));
    const heave=sin(t*5.2),you=clampSym(wrapAngle(-yaw),1.3);
    rig.position.y=1.78+.07*heave;
    head.rotation.set(-.36+.5*fret,you*(1-fret),.09*sin(t*3.1)+.025*sin(t*41));
    head.scale.set(.95,1.08+.04*heave,.95);
    imp.rotation.set(.05*sin(t*37),t*31,.05*cos(t*33));
    hips.rotation.y=0;hips.position.y=-.35-.05*heave;
    for(let i=0;i<2;i++)boots[i].rotation.set(.1*sin(t*3.1+i),0,.05*sin(t*3.1)-.03*sides[i]);
    mood(fret>.5?'grit':'shock');
  }

  function struggle(t,front){
    // Full throttle, and still not going anywhere.
    rig.position.y=1.5+.09*sin(t*8.3);rig.position.x=.09*sin(t*6.1);
    head.rotation.set(-.22+.1*sin(t*9),front+.3*sin(t*5),.17*sin(t*7.7));
    imp.rotation.set(-.12,t*30,.12*sin(t*21));
    boot(0,1.1*sin(t*16),.2);boot(1,-1.1*sin(t*16),.2);
  }

  function dive(t,k,p,front){
    if(k==='wind'){
      // Right overhead, feet together, waving goodbye with them.
      const set=ease((p-.55)/.2);
      rig.position.y=1.78+.25*set+.05*sin(t*14);
      head.rotation.set(.06,front,.12*sin(t*6)*(1-set));
      imp.rotation.set(0,t*24,0);
      boot(0,(.5*sin(t*13))*(1-set)-1.1*set,.06);boot(1,-(.5*sin(t*13))*(1-set)-1.1*set,.06);
      mood(p<.55?'haha':'smug');
    }else if(k==='strike'){
      rig.position.y=1.78+.1*(1-p);head.rotation.set(.1,front,0);head.scale.set(.93,1.12,.93);
      imp.rotation.set(0,.5,0);boot(0,0,0);boot(1,0,0);mood('bellow');
    }else{
      // Sat down harder than he meant to. The blades try, and try again.
      const up=ease((p-.8)/.2),sit=1-up,try1=beat(p,.38,.45,.5,.58)+beat(p,.62,.68,.72,.8);
      const ring=recoil(ease(p/.3),2);
      rig.position.y=1.78-.98*sit+.1*ring+.1*try1;
      head.rotation.set(-.1+.12*sit*sin(t*5),front,.2*sit*cos(t*5));head.scale.set(1+.14*ring,1-.2*ring,1+.14*ring);
      imp.rotation.set(.26*sit,p<.8?6*ease((p-.38)/.1)+7*ease((p-.62)/.1):t*22,.24*sit);
      boot(0,-1.42*sit,.4*sit);boot(1,-1.42*sit,.4*sit);
      mood(p<.36?'dazed':p<.8?(try1>.2?'grit':'stun'):'idle');
    }
  }

  function emote(t,k,p,f){
    rig.position.y+=f.hop*1.6-.5*f.squash;
    head.rotation.x+=1.5*f.lean;head.rotation.z+=f.roll*1.5;head.rotation.y+=f.look;
    head.scale.set(1+.6*f.squash,1-f.squash,1+.6*f.squash);
    if(f.on){boot(0,-.25-.6*sin(t*12),.14);boot(1,-1.35-.18*f.ha,.02,0);imp.rotation.y=t*(6+12*f.ha);}
    else if(k==='panic'){boot(0,.9*sin(t*30));boot(1,-.9*sin(t*30));imp.rotation.y=t*34;}
    else if(k==='fume'){const s=beat(p%.3,.05,.12,.16,.26);boot(0,-1.2*s);boot(1,0);rig.position.y+=.15*s;}
    else if(k==='ouch'){boot(0,.8*sin(p*30),.4);boot(1,-.8*sin(p*30),.4);}
    else{boot(0,-.5,.7*max(0,-f.squash)*4);boot(1,.4,.7*max(0,-f.squash)*4);}
    mood(f.mood);
  }

  function play(what,t,p){
    if(what==='tease'){
      // Hands you your friend, then remembers he can fly.
      const low=offer(p);
      rig.position.y=1.78+DIP.imp*(1-low);
      head.rotation.x=-.1;head.rotation.z=.14*sin(p*2*PI);imp.rotation.y=t*(low>.5?7:18);
      boot(0,-.08,-.1);boot(1,-.08,-.1);mood(low>.5?'wink':'haha');
    }else if(what==='pass'){
      const wide=span(p,.06,.13,.08),throwIt=beat(p,.13,.2,.25,.42),grab=knock(p,.74,.12);
      boot(1,.85*wide-1.5*throwIt-.7*grab,.02,0);boot(0,.3*throwIt-.6*grab,.05);
      head.rotation.x+=.2*wide-.28*throwIt;rig.position.y+=.12*throwIt-.16*grab;
      mood(throwIt>.2||p<.5?'haha':grab>.2?'grit':'smug');
    }else if(what==='bounce'){
      const up=air(p),land=knock(p,.5,.15);
      rig.position.y=1.6+.7*up-.28*land;boot(0,-.7*up,.12+.25*land);boot(1,-.7*up,.12+.25*land);
      head.scale.set(1+.13*land,1-.2*land,1+.13*land);imp.rotation.y=t*(5+12*up);
      mood(gloat(p,land));
    }else{
      const jab=beat(p,.36,.5,.55,.8);
      boot(1,.4*back(p)-1.15*jab,.02,0);boot(0,.2);head.rotation.x=-.08;rig.position.z=.16*jab;
      mood(jab>.3?'haha':'smug');
    }
  }

  function fidget(t,calm){
    // Look, no blades. He forgets every time that they were doing the work.
    const off=span(calm,.12,.5,.08),fall=ease((calm-.28)/.24)*(1-ease((calm-.52)/.12)),puff=span(calm,.7,.95);
    rig.position.y-=.62*fall;imp.rotation.y=calm<.5?t*7*(1-off):t*32;
    if(fall>.2){boot(0,.9*sin(t*32));boot(1,-.9*sin(t*32));}
    head.rotation.x-=.2*off*(1-fall)+.12*puff;
    mood(calm<.3?'smug':calm<.7?'shock':'wink');
  }

  return (t,k,p,m,_w,c)=>{
    const plunge=c.mode==='drop';
    const wind=k==='wind'&&!plunge,pass=k==='strike'&&!plunge,down=(k==='recover'&&!plunge)||k==='stun';
    const ready=wind?ease(p/.6):0;
    const lift=wind?beat(p,.18,.52,.81,1):0;
    const kick=pass?1:wind?ease((p-.74)/.26):down?1-ease(p/.18):0;
    const flop=down?pulse(p,.18,.61):0;
    const front=-c.yaw+.68*sin(c.yaw);
    const bob=sin(5.43*t)*(1-max(ready,kick,flop));
    rig.position.y=1.78+.093*bob-.106*kick-.33*flop;
    head.rotation.set(-.15-.191*lift+.12*m+.217*flop,
      front+.257*flop,
      .066*bob+(.235*lift-.233*kick+.256*flop)+.37*(down?recoil(p):0),'YXZ');
    imp.rotation.set(-.122,t*7,.071*bob+.352*flop*sin(18*t));
    hips.rotation.y=-.48*sin(c.yaw)*(1-kick);
    for(let i=0;i<2;i++){
      const d=sides[i];
      const scissor=d*(.34*sin(9*t)+.16)*(1-max(ready,kick,flop));
      boots[i].rotation.set(scissor+.33*m-1.33*lift-.59*kick-1.42*flop,
        .1*d+.44*d*flop,d*(.067+.31*lift+.17*kick+.41*flop));
    }
    if(k==='carry'){
      carry(t,c.yaw);
      return;
    }
    head.scale.set(1,1,1);hips.position.y=0;rig.position.x=rig.position.z=0;imp.position.y=1.067;
    const f=feel(t,k,p,c,12),calm=k==='idle'&&c.extra.calm?now(t,8,2.6,2):-1;
    body.position.x=body.position.z=0;
    if(k==='die'){
      // Hat first. The blades never believed in him anyway.
      imp.position.y=1.067+1.7*ease(p);imp.rotation.y=t*30;
      boot(0,-1.2*sin(p*20),.3);boot(1,1.2*sin(p*20),.3);
      tumble(body,p,c,2.6,.8);mood('ko');
      return;
    }
    if(k==='held'){
      struggle(t,front);mood(f.mood);
      return;
    }
    if(k==='thrown'){
      aloft(body,k,t,p,c,1.7);head.rotation.set(0,0,0);imp.rotation.set(.3,t*9,.3*sin(t*25));
      boot(0,.4*sin(t*31),1);boot(1,.4*sin(t*27),1);mood('shock');
      return;
    }
    if(plunge&&(k==='wind'||k==='strike'||k==='recover')){
      dive(t,k,p,front);
      return;
    }
    if(f.mood){
      emote(t,k,p,f);
      return;
    }
    if(k==='act'){
      play(c.extra.act,t,p);
      return;
    }
    if(calm>=0){
      fidget(t,calm);
      return;
    }
    mood(down?'dazed':pass?'manic':wind?(p<.5?'wink':'grit'):'idle');
  };
}
