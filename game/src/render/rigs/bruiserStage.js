// The Bruiser's acting for the castle roof. Each routine starts from his normal
// stance, already posed, and pulls the joints towards marks in body space, so a
// weight of zero always hands back to the old rig without a pop.
import * as T from 'three';
import {PI,sin,cos,max,min,half,ramp,ease,beat,shape,sharedPaint} from './builder.js';
import {WRIST,windSpring} from './bruiserHands.js';
import {POUND} from '../../stage/beats.js';

const {abs,sign}=Math;
const mix=(a,b,t)=>a+(b-a)*t;

// The lane each spring glove travels down, in rig units at scale 1.
export const LANE={x:1.05,y:.95};
// The glove rests cocked here, wide of the hips where a high camera sees it.
const COCKED=[1.62,1.02,-.72];

// Marks: time, x, y, z, yaw, pitch, roll, weight.
const GRABBED=[
  [0,  -1.5,1.6,.6, 0,0,0, 0],
  [.15,-1.5,1.6,.6, 0,0,0, 0],
  [.22,-1.3,2.45,.95, .75,-.95,0, 1],   // so what do I have here
  [.31,-1.3,2.45,.95, .75,-.95,.5, 1],
  [.39,-1.45,1.5,.7, 0,0,0, 1],
  [.5, -1.45,1.5,.7, 0,0,0, 1],
  [.565,-.42,1.5,1.32, half,0,0, 1],      // into the other hand
  [.6, -.5,1.5,1.32, half,0,0, 1],
  [.69,.35,1.62,1.42, half,0,.3, 1],     // and haul
  [.745,-1.3,3.35,.9, -2.4,-.6,-2.5, 1],  // pop
  [.81,-1.75,2.45,.7, -.2,0,0, 1],
  [.94,-1.75,2.2,.7, 0,0,0, 1],
  [1,  -1.7,2,.65, 0,0,0, 1]
];
const GRABBER=[
  [0,  1.5,1.6,.6, 0,0,0, 0],
  [.27,1.5,1.6,.6, 0,0,0, 0],
  [.34,1.3,2.45,.95, -.75,-.95,0, 1],
  [.42,1.3,2.45,.95, -.75,-.95,-.5, 1],
  [.5, 1.45,1.5,.7, 0,0,0, 1],
  [.565,.52,1.5,1.32, -half,0,0, 1],
  [.6, .44,1.5,1.32, -half,0,0, 1],
  [.69,1.3,1.62,1.42, -half,0,0, 1],
  [.73,2.3,2.1,.5, -.5,0,0, 1],
  [.785,1.3,2.3,1, -.75,-.95,0, 1],       // nobody left to pull this one
  [.825,.86,2.36,1.02, half,0,0, 1],      // teeth, then
  [.885,1.2,2.4,1.02, half,0,.2, 1],
  [.925,1.6,3.2,.9, 2.6,-.6,2.2, 1],
  [.97,1.75,2.3,.7, .2,0,0, 1],
  [1,  1.7,2,.65, 0,0,0, 1]
];
const SPLIT=[.7,.89];
const mark=new Float64Array(7);
function track(rows,p){
  let i=1;
  while(i<rows.length-1&&p>rows[i][0])i++;
  const a=rows[i-1],b=rows[i],u=ease((p-a[0])/(b[0]-a[0]));
  for(let j=0;j<7;j++)mark[j]=mix(a[j+1],b[j+1],u);
  return mark;
}

export function stageActing({body,chest,head,crown,cape,wings,limbs,act}){
  // Square tears. They fly in arcs, one eye after the other.
  const tears=Array.from({length:8},()=>{
    const m=new T.Mesh(shape('bruiser/tear',({box})=>box(0x3b68ff,0,0,0,.17,.17,.17)),sharedPaint);
    m.visible=false;body.add(m);return m;
  });
  const center=new T.Vector3(),wrist=new T.Vector3(),goal=new T.Vector3();
  const frame=new T.Matrix4(),inverse=new T.Matrix4();
  const aim=new T.Quaternion(),hold=new T.Quaternion(),turn=new T.Euler(0,0,0,'YXZ');
  const p0=new T.Vector3(),p1=new T.Vector3(),p2=new T.Vector3(),p3=new T.Vector3(),dir=new T.Vector3();
  const spring={turns:6,radius:.33,gauge:.2,ripple:0,phase:0};

  function settle(){
    chest.updateMatrix();
    frame.copy(chest.matrix);
    inverse.copy(frame).invert();
  }
  // Send a hand to a mark. The shoulder and the wrist solve themselves around
  // it, unless the hand has come off and has nothing left to pull on.
  function send(limb,x,y,z,yaw,pitch,roll,weight){
    if(weight<=0)return;
    const {d,shoulder,fist}=limb;
    hold.copy(chest.quaternion).multiply(shoulder.quaternion);
    center.copy(fist.position).applyQuaternion(shoulder.quaternion).add(shoulder.position).applyMatrix4(frame);
    center.lerp(goal.set(x,y,z),weight);
    aim.setFromEuler(turn.set(pitch,yaw,roll,'YXZ'));
    hold.multiply(fist.quaternion).slerp(aim,weight);
    wrist.set(0,0,-WRIST*fist.scale.z).applyQuaternion(hold).add(center).applyMatrix4(inverse).sub(shoulder.position);
    if(!limb.off)
      shoulder.rotation.set(0,Math.atan2(-d*wrist.z,d*wrist.x),Math.atan2(d*wrist.y,Math.hypot(wrist.x,wrist.z)));
    center.applyMatrix4(inverse).sub(shoulder.position);
    fist.position.copy(center).applyQuaternion(aim.copy(shoulder.quaternion).invert());
    fist.quaternion.copy(chest.quaternion).multiply(shoulder.quaternion).invert().multiply(hold);
  }
  // Keep a toe on its mark while the pyramid heaves about above it.
  function plant({d,foot},x,y,z,splay,pitch,weight=1){
    if(weight<=0)return;
    aim.setFromEuler(turn.set(pitch,0,d*splay,'XYZ'));
    goal.set(0,.87,0).applyQuaternion(aim);
    goal.x+=x;goal.y+=y;goal.z+=z;
    goal.applyMatrix4(inverse);
    foot.position.lerp(goal,weight);
    aim.premultiply(hold.copy(chest.quaternion).invert());
    foot.quaternion.slerp(aim,weight);
  }
  const stand=(weight,wide=.72,z=0,splay=.45)=>{
    for(const limb of limbs)plant(limb,limb.d*wide,0,z,splay,0,weight);
  };

  // Rig units per metre: the sim speaks metres, the root may be scaled.
  const metres=v=>(v||0)/(body.parent?.scale.z||1);

  function lane(t,k,p,c){
    const x=c.extra,both=!!x.both,s=x.side<0?-1:1,r=metres(x.reach),still=c.reduce?0:1;
    const wind=k==='wind',back=k==='recover';
    const enter=wind?ease(p/.24):1;
    const raise=wind?beat(p,0,.27,.4,.62):0,set=wind?ease((p-.4)/.24):1;
    const brace=wind?ease((p-.6)/.12):1;
    const go=ease(r/1.4),far=ramp(r/5);
    // Home again. The glove knocks him back, then he has to get his breath.
    const thump=back?beat(p,0,.1,.13,.36):0;
    const puff=back?beat(p,.2,.36,.72,1):0;
    const keep=back?1-ease((p-.14)/.24):1;
    const shake=wind?still*brace*sin(t*58)*.028:0;
    const twist=both?0:s*(.62*set*(1-go)-.5*go)*keep;
    const cock=set*(1-go)*keep;
    chest.position.y+=.16*raise-(both?.36:.3)*set*keep+.1*go*keep-.26*puff+.05*puff*sin(t*9);
    chest.position.z+=(.42*go-.24*cock)*keep-.3*thump;
    chest.rotation.x+=(-.2*raise+(both?-.24:-.06)*cock+.3*go)*keep-.42*thump+.17*puff;
    chest.rotation.y=chest.rotation.y*(1-enter*keep)+twist;
    chest.rotation.z+=both?0:s*(.15*raise-.2*cock+.1*go)*keep;
    chest.scale.y*=1-.1*cock+.07*go*keep-.12*thump;
    settle();
    head.rotation.y=head.rotation.y*(1-enter*keep)-twist*.94;
    head.rotation.x+=.1*raise+.16*cock-.24*go*keep-.5*thump+.14*puff+.07*puff*sin(t*9);
    head.rotation.z+=both?0:s*(.2*cock-.1*raise)*keep;
    head.position.y+=.05*raise-.09*cock+.12*go*keep;
    head.position.z+=.12*go*keep;
    head.scale.multiplyScalar(1+.05*cock+.12*go*keep);
    stand(wind?enter:back?1-ease((p-.82)/.18):1,.82);
    for(const limb of limbs){
      const {d,fist}=limb;
      if(both||d===s){
        // Lift it where everybody can see it, drag it down to the hip and
        // wind the spring. The size does the shouting.
        fist.scale.multiplyScalar(1+.38*enter*keep*(1+.12*raise)+.03*brace*still*sin(t*31)*cock);
        limb.coil=back?1-ease((p-.3)/.2):enter;
        const y=mix(2.95,COCKED[1],set),z=mix(.1,COCKED[2],set);
        send(limb,d*mix(COCKED[0],LANE.x,go)+shake,mix(y,LANE.y,go)+shake,mix(z,r,go)-.1*brace*(1-go),
          0,-.85*(1-set)*(1-go),0,back?keep:enter);
        limb.ripple=still*(.17*far+.16*thump);
        limb.radius=.35-.03*far;
      }else{
        // The other hand guards, then swings away as a counterweight.
        send(limb,d*mix(1.02,1.7,go),mix(1.85,1.75,go),mix(.95,-.55,go),0,-.5*(1-go),0,enter*keep*.95);
      }
      if(puff)send(limb,d*1.38,.72+.06*sin(t*9),.42,0,.32,0,puff);
    }
    act(wind?(brace>.4?'grit':set>.3?'angry':raise>.2?'smug':'idle'):
      back?(thump>.2?'shock':puff>.25?'dazed':'idle'):go>.3?'bellow':'grit');
  }

  // Knuckles on the floor. Wind-up and landing share it, so the hop leaves from
  // and returns to the same silhouette.
  function crouch(a,t,shiver){
    chest.position.y-=.62*a;
    chest.rotation.x+=.16*a;
    chest.scale.y*=1-.17*a;chest.scale.x*=1+.07*a;chest.scale.z*=1+.07*a;
    head.rotation.x-=.1*a;
    settle();
    stand(a,.86,-.1,.6);
    for(const limb of limbs)
      send(limb,limb.d*1.36+shiver,.56,.62,0,.12,0,a);
  }
  function hop(p){
    const up=ease(p/.2),swing=ramp((p-.72)/.26)**2;
    const air=up*(1-swing),tuck=beat(p,.12,.42,.62,.96);
    chest.position.y-=.62*(1-up)+.34*swing;
    chest.rotation.x+=.16*(1-up)-.34*air+.34*swing;
    chest.scale.y*=1-.17*(1-up)+.13*air-.06*swing;
    head.rotation.x+=-.1+.2*air+.12*swing;
    head.position.y+=.1*air;
    settle();
    for(const limb of limbs){
      const {d}=limb;
      plant(limb,d*mix(.86,.62,air),.62*tuck,mix(-.1,-.34,air),.6-.2*tuck,.9*tuck,1);
      limb.fist.scale.multiplyScalar(1+.22*air+.22*swing);
      // One hammer made of two fists, all the way up and all the way through.
      const over=sin(PI*swing);
      send(limb,d*(mix(mix(1.36,.64,up),.8,swing)+.55*(sin(PI*up)+sin(PI*swing))),mix(mix(.56,4.05,up),.68,swing),
        mix(mix(.62,-.1,up),1.05,swing)+.9*over,0,mix(mix(.12,-1.5,up),.25,swing),0,1);
    }
    act(swing>.05?'bellow':p<.2?'grit':'smug');
  }
  function slam(t,p,c){
    const hit=beat(p,0,.045,.12,.34),down=1-ease((p-.58)/.2);
    // The fists are stuck. Two honest heaves, then they come out all at once.
    const heave=beat(p,.3,.38,.4,.46)+beat(p,.45,.53,.55,.6);
    const pop=beat(p,.57,.68,.72,1);
    chest.position.y-=.34*down+.62*hit-.26*heave-.2*pop;
    chest.rotation.x+=.34*down+.1*hit-.42*heave-.24*pop;
    const wide=.24*hit;
    chest.scale.x*=1+wide;chest.scale.z*=1+wide;chest.scale.y*=1-.06*down-.3*hit+.12*heave+.08*pop;
    head.rotation.x+=.02*down+.24*hit+.2*heave-.2*pop;
    head.position.y-=.12*hit-.08*heave;
    head.scale.x*=1+.14*hit;head.scale.y*=1-.2*hit;
    settle();
    const buzz=c.reduce?0:.03*heave*sin(t*60);
    for(const limb of limbs){
      const {d,fist}=limb;
      stand(max(down,hit),.86,-.1,.6);
      fist.scale.multiplyScalar(1+.22*down);
      fist.scale.y*=1-.24*hit;
      send(limb,d*(.8+.12*hit+.72*pop)+buzz,mix(.68,3,pop),1.05-.7*pop,0,mix(.25,-.7,pop),0,max(down,pop));
    }
    act(p<.24?'bellow':p<.57?'grit':pop>.3?'shock':'smug');
  }

  function rip(t,p,c){
    const still=c.reduce?0:1;
    const peer=beat(p,.01,.07,.12,.18),left=beat(p,.16,.22,.29,.34),right=beat(p,.28,.35,.4,.46);
    const plot=beat(p,.42,.47,.51,.56),haul=beat(p,.58,.66,.69,.715),free=beat(p,.7,.735,.75,.82);
    const alone=beat(p,.75,.79,.8,.83),bite=beat(p,.8,.83,.87,.895),glee=beat(p,.89,.93,.97,1);
    const buzz=still*(haul+.7*bite)*sin(t*64);
    chest.rotation.x+=.24*peer+.1*haul-.16*free-.2*glee;
    chest.rotation.y+=.2*(right-left)-.34*haul-.3*free;
    chest.rotation.z+=.06*(left-right)-.1*haul+.2*free+.05*plot*sin(t*26)*still;
    chest.position.y+=-.2*haul+.2*free+.24*glee*(still?abs(sin(t*13)):.5)-.12*bite;
    chest.position.x+=.03*buzz;
    chest.scale.y*=1-.07*haul+.06*free;
    settle();
    head.position.z+=.3*peer;
    head.rotation.x+=-.16*peer+.3*(left+right+alone)-.3*plot-.12*glee+.12*haul+.2*bite;
    head.rotation.y+=-.82*left+.82*(right+alone)-chest.rotation.y*(haul+free)+(.3*bite+.22*still*bite*sin(t*34));
    head.rotation.z+=.16*left-.16*right+.18*peer+.06*buzz+(-.2+.14*still*sin(t*34))*bite;
    head.scale.multiplyScalar(1+.08*plot+.1*(free+glee));
    stand(max(haul,bite)*.9,.86,.1,.55);
    limbs.forEach((limb,i)=>{
      const split=SPLIT[i];
      const m=track(i?GRABBER:GRABBED,p);
      limb.coil=ease((p-(i?.8:.52))/.05);
      // Torn off, the fist flies by itself and the arm keeps the bare spring.
      const lift=.12*(p>split?1:0)*sin(t*6+i*2);
      limb.off=p>split;
      if(limb.off){
        const flail=beat(p,split,split+.03,split+.05,split+.17)*still;
        limb.shoulder.rotation.set(0,-limb.d*.25,limb.d*(.45+.4*glee+.5*flail*sin(t*30)));
        limb.whip=.35+flail;
      }
      if(i&&p>.5&&p<.74)limb.shape=limb.open;
      send(limb,m[0]+(i?.02:-.02)*buzz,m[1]+lift+.02*buzz,m[2],m[3],m[4],m[5],m[6]);
      limb.ripple=.05*abs(buzz);
    });
    act(free>.1?'shock':haul>.12?'grit':alone>.35?'dazed':bite>.15?'grit':glee>.1||plot>.2?'chuckle':
      peer>.25?'shock':left+right>.3?'smug':'idle');
  }

  function loose(t,c){
    const have=c.extra.fists||[false,false],still=c.reduce?.3:1;
    const gone=2-have.filter(Boolean).length;
    // With nothing on the ends he conducts them from where he stands.
    const bar=t*5.2;
    chest.position.y+=(.05+.03*gone)*still*abs(sin(bar));
    chest.rotation.y+=.13*still*sin(bar*.5);
    chest.rotation.z+=.05*still*sin(bar);
    settle();
    head.rotation.z+=.12*still*sin(bar+.6);
    limbs.forEach((limb,i)=>{
      const {d,shoulder}=limb;
      limb.coil=1;
      if(have[i])return;
      limb.off=true;limb.fist.visible=false;
      limb.whip=still;
      shoulder.rotation.set(0,-d*(.5+.3*sin(bar*.5+i)),d*(.42+.42*still*sin(bar+i*PI)));
    });
    act(gone===2?'chuckle':'smug');
  }

  function tug(t,c){
    const s=ramp(c.extra.strain),r=max(.9,metres(c.extra.reach)),still=c.reduce?0:1;
    const panic=ease((s-.45)/.4),lead=1-ease(s/.5);
    const buzz=still*(.012+.045*s*s)*sin(t*62);
    chest.position.y-=.3-.12*panic;
    chest.position.z+=mix(-.42,.5,ease(s))+buzz;
    chest.rotation.x+=mix(-.42,.4,ease(s));
    chest.rotation.y=.05*still*sin(t*3)*lead+buzz;
    chest.rotation.z+=still*.07*panic*sin(t*17);
    chest.scale.y*=1+.1*panic;
    settle();
    head.position.y+=.1*panic;
    head.rotation.x+=mix(.18,-.42,ease(s));
    head.rotation.y=-chest.rotation.y+still*.3*panic*sin(t*23);
    head.rotation.z+=.14*lead*sin(t*2.4);
    head.scale.multiplyScalar(1+.12*panic);
    limbs.forEach((limb,i)=>{
      const {d}=limb,run=t*19+i*PI;
      // Heels dug in, then dragged, then running backwards for his life.
      const skid=.1*still*sin(t*7+i*2)*(1-panic);
      plant(limb,d*(.74+.1*s),still*panic*.34*max(0,sin(run)),
        mix(.62,.05,panic)+skid+still*panic*.42*cos(run),.5,mix(-.5,.35,panic),1);
      limb.shape=limb.open;limb.coil=1;
      limb.radius=mix(.34,.2,s);
      limb.ripple=still*.05*(1-s);
      limb.fist.scale.multiplyScalar(1.12);
      send(limb,d*.6+buzz,LANE.y+buzz,r,-d*.12,.05,0,1);
    });
    act(s<.28?'smug':s<.62?'grit':'shock');
  }

  function taunt(t,c){
    const u=(t%2.7)/2.7,still=c.reduce?.35:1;
    // Knock knock, then: you. Yes, you. Come here.
    const guard=beat(u,.02,.12,.36,.46),knock=beat(u,.12,.17,.175,.25)+beat(u,.25,.3,.305,.39);
    const call=beat(u,.42,.52,.9,.99),flick=call*still*max(0,sin((u-.5)*5*PI));
    chest.position.y+=.09*knock-.06*call+.07*flick;
    chest.rotation.x+=.06*guard-.1*call;
    chest.rotation.y+=-.3*call;
    chest.rotation.z+=.07*call;
    settle();
    head.rotation.y+=.3*call;
    head.rotation.x+=-.12*knock-.14*flick;
    head.rotation.z+=-.22*call+.05*knock;
    stand(max(guard,call),.76);
    for(const limb of limbs){
      const {d}=limb;
      limb.fist.scale.multiplyScalar(1+.07*knock);
      send(limb,d*mix(1.18,.62,knock),1.72+.08*knock,1.16,-d*.95,-.1,0,guard);
      if(d>0){
        if(call>.12)limb.shape=limb.open;
        send(limb,1.3,1.62+.16*flick,1.18,-.25,-.12-.95*flick,PI,call);
      }else send(limb,-1.34,1.18,.15,1.25,.35,0,call);
    }
    act(knock>.3?'chuckle':call>.6?(flick>.45?'wink':'smug'):'idle');
  }

  function weep(t,x,y,z,k){
    tears.forEach((m,i)=>{
      const d=i%2?1:-1,u=(t*1.15+i/8)%1;
      m.visible=k>.05;
      m.position.set(x+d*(.34+1.6*u),y+2.3*u-3.7*u*u,z+.8*u);
      m.rotation.set(u*5,0,d*u*6);
      m.scale.setScalar(k*(1.5-.5*u));
    });
  }
  // Down on his tummy. The tip of the pyramid points at the sky behind him and
  // his feet kick on the end of it.
  function floor(t,a,kick){
    chest.position.set(0,mix(chest.position.y,1,a),mix(chest.position.z,-.55,a));
    chest.rotation.set(mix(chest.rotation.x,1.28,a),mix(chest.rotation.y,0,a),chest.rotation.z*(1-a));
    chest.scale.lerp(center.set(1,1,1),a);
    head.position.y+=.12*a;
    head.rotation.set(mix(head.rotation.x,-1.56,a),mix(head.rotation.y,0,a),head.rotation.z*(1-a));
    head.scale.lerp(center.set(1.3,1.3,1.3),a);
    settle();
    limbs.forEach(({d,foot})=>{
      foot.rotation.x+=a*(.5+kick*.75*sin(t*17+d*half));
      foot.rotation.z+=a*d*.35;
    });
  }
  function tantrum(t,p,c){
    const still=c.reduce?.3:1,a=ease(p/.05),u=(p*POUND.count)%1;
    const up=ease(u/.42)*(1-ramp((u-.6)/(POUND.at-.6))**2),hit=beat(u,POUND.at-.03,POUND.at+.02,POUND.at+.06,1);
    floor(t,a,still);
    chest.position.y+=.22*hit-.1*up;
    chest.rotation.x-=.24*up;
    head.rotation.x+=.1*up-.2*hit;head.rotation.z+=.16*still*sin(t*13);
    head.scale.y*=1-.16*hit;
    settle();
    for(const limb of limbs){
      limb.fist.scale.multiplyScalar(1.2+.12*up);
      send(limb,limb.d*mix(1.5,1.9,up),mix(.62,3.5,up),mix(1.65,1.1,up),0,mix(.5,-.9,up),0,a);
    }
    weep(t,0,2,1,a);
    act('bawl');
  }
  // Cried out. One cheek on the floor, one fist giving up.
  function sob(t,p,c){
    const a=1-ease((p-.86)/.14),still=c.reduce?.3:1,heave=still*max(0,sin(t*7))**3;
    floor(t,a,.18);
    chest.position.y+=.1*heave*a;head.position.z+=.03;
    head.rotation.z+=.34*a;head.rotation.x+=.3*a-.16*heave*a;
    settle();
    for(const limb of limbs)
      send(limb,limb.d*1.85,.62+(limb.d>0?.5*max(0,sin(t*3.4))**8:0),1.2,limb.d*.5,.4,0,a);
    weep(t,.1,1.6,1.1,.75*a);
    act(p>.88?'angry':'bawl');
  }
  // She is up there. Fists under the chin, no idea what he is standing on.
  function adore(t,c){
    const aside=c.extra.look||0,sway=.09*sin(t*2.1);
    chest.position.y+=.05*sin(t*4.2);chest.rotation.y+=aside*.35;chest.rotation.z+=sway;
    settle();
    head.rotation.y+=aside*.6;head.rotation.x-=.12;head.rotation.z+=.2+sway;
    for(const limb of limbs){
      const x=limb.d*.52,a=aside*.7;
      send(limb,x*cos(a)+1.35*sin(a),1.72+.05*sin(t*4.2),1.35*cos(a)-x*sin(a),a-limb.d*.7,-.9,0,1);
    }
    act('love');
  }
  // One word from her and he fits into half of himself.
  function meek(t,p,c){
    const a=beat(p,0,.12,.72,.95),aside=c.extra.look||0,still=c.reduce?0:1;
    chest.position.y-=.5*a;chest.scale.y*=1-.12*a;chest.position.x+=.02*a*still*sin(t*47);
    settle();
    head.position.y-=.2*a;head.rotation.y+=aside*.75*a;head.rotation.x-=.16*a;
    stand(a,.5);
    for(const limb of limbs)send(limb,limb.d*.5,.95,1.3,0,.5,0,a);
    crown.position.y+=.12*beat(p,.04,.1,.12,.24);
    act(a>.2?'meek':'angry');
  }
  // Backwards through the sky by his own springs.
  function blast(t,p,c){
    const flap=c.reduce?0:sin(t*31);
    chest.rotation.x=-.5;chest.rotation.y=0;
    settle();
    head.rotation.x+=.3;head.rotation.y=0;
    for(const limb of limbs){
      limb.coil=1;limb.ripple=.14;limb.shape=limb.open;
      send(limb,limb.d*1.7,2.6+.25*flap*limb.d,2.3,limb.d*.4,-.4,flap*.3,1);
      limb.foot.rotation.x+=.9*sin(t*23+limb.d);
    }
    act('shock');
  }

  // Seeing stars: everything that can hang, hangs.
  function reel(t,p,c){
    const a=ease(p/.12)*(1-ease((p-.84)/.16)),still=c.reduce?.25:1;
    const u=t*5.4;
    chest.position.y-=.24*a;
    chest.rotation.x+=a*(.12+.1*still*sin(u));
    chest.rotation.z+=a*.15*still*cos(u);
    settle();
    head.rotation.x+=a*(.24+.22*still*sin(u-.7));
    head.rotation.z+=a*.34*still*cos(u-.7);
    stand(a,.84,0,.6);
    for(const limb of limbs){
      const {d}=limb;
      limb.coil=ease(a/.3);
      limb.ripple=.05*a*still;
      send(limb,d*1.42+.14*a*still*cos(u-1.3),.62+.05*still*sin(u*2),.35+.16*still*sin(u-1.3),d*.2,.5,0,a);
    }
  }
  function burst(t,p,c){
    const a=ease(p/.08),shiver=c.reduce?0:.05*sin(t*50);
    chest.position.y+=.25*a;chest.rotation.x-=.24*a;
    settle();
    head.position.y+=.18*a;head.rotation.x-=.1*a;
    for(const limb of limbs){
      const {d}=limb;
      limb.coil=1;limb.ripple=.12;
      if(c.extra.fists?.[d<0?0:1]===false){
        limb.off=true;limb.fist.visible=false;limb.whip=1;
        limb.shoulder.rotation.set(0,0,d*.9);
        continue;
      }
      limb.shape=limb.open;
      send(limb,d*2.15,3.1+shiver,.45,d*.5,-1.1,0,a);
    }
  }

  // Cross-fade the soft changes of heart here. Strikes and landings must begin
  // on their first frame, and the actor already covers the rest.
  const joints=[chest,head,...wings,...limbs.flatMap(l=>[l.shoulder,l.fist,l.foot])]
    .map(o=>({o,pos:new T.Vector3(),q:new T.Quaternion(),scale:new T.Vector3()}));
  const crisp=new Set(['punch','slam','leap','spin','flat','jab','hook','die','blast']);
  let last='',lastT=-Infinity,since=-Infinity;
  function fade(t,k){
    if(k!==last){
      since=!crisp.has(k)&&t>=lastT&&t-lastT<.12?t:-Infinity;
      if(since===t)for(const j of joints){
        j.pos.copy(j.o.userData.pos);j.q.copy(j.o.userData.q);j.scale.copy(j.o.userData.scale);
      }
    }
    last=k;lastT=t;
    const a=1-ease((t-since)/.16);
    for(const {o,pos,q,scale} of joints){
      if(a>0){o.position.lerp(pos,a);o.quaternion.slerp(q,a);o.scale.lerp(scale,a);}
      o.userData.pos.copy(o.position);o.userData.q.copy(o.quaternion);o.userData.scale.copy(o.scale);
    }
  }
  for(const {o} of joints)o.userData={pos:new T.Vector3(),q:new T.Quaternion(),scale:new T.Vector3()};

  function arms(t){
    settle();
    limbs.forEach((limb,i)=>{
      const {d,shoulder,stem,fist,coil}=limb;
      if(limb.shape)fist.geometry=limb.shape;
      limb.spring.visible=coil>.02;
      wrist.set(0,0,-WRIST).multiply(fist.scale).applyQuaternion(fist.quaternion).add(fist.position);
      const reach=limb.off?.5:wrist.length();
      const stub=mix(reach,min(reach,.2),coil);
      stem.scale.x=stub;
      if(!coil)return;
      dir.set(d,0,0).applyQuaternion(shoulder.quaternion);
      p0.copy(dir).multiplyScalar(stub).add(shoulder.position).applyMatrix4(frame);
      dir.transformDirection(frame);
      if(limb.off){
        // A bare end. It lags, droops and never quite stops.
        const w=limb.whip,a=t*21+i*1.7;
        p1.copy(p0).addScaledVector(dir,.25);
        p2.copy(p0).addScaledVector(dir,.48);p2.y+=.12*w*sin(a);
        p3.copy(p0).addScaledVector(dir,.66);
        p3.y+=-.07+.24*w*sin(a-.8);p3.z+=.2*w*cos(a-.8);
        spring.turns=3.5;
      }else{
        p3.copy(wrist).applyQuaternion(shoulder.quaternion).add(shoulder.position).applyMatrix4(frame);
        const pull=.36*p0.distanceTo(p3);
        p1.copy(p0).addScaledVector(dir,pull);
        dir.set(0,0,1).applyQuaternion(fist.quaternion).applyQuaternion(shoulder.quaternion).transformDirection(frame);
        p2.copy(p3).addScaledVector(dir,-pull);
        spring.turns=6;
      }
      spring.radius=limb.radius;
      spring.ripple=limb.ripple;spring.phase=t*30;
      windSpring(limb.spring.geometry,p0,p1,p2,p3,spring);
    });
  }

  // Dizzy, he lands on his own fist. Let it carry him instead of the floor
  // swallowing it.
  function prop(){
    settle();
    let sink=0;
    for(const {shoulder,fist} of limbs){
      center.copy(fist.position).applyQuaternion(shoulder.quaternion).add(shoulder.position).applyMatrix4(frame);
      sink=max(sink,.68*fist.scale.x-center.y);
    }
    chest.position.y+=sink;
  }

  // The poster: both fists up in front of the shoulders, square to the crowd,
  // never across his face.
  function poster(call,answer,sway){
    settle();
    for(const limb of limbs){
      const {d,fist,stem}=limb,up=d>0?1-call:call;
      fist.scale.setScalar(1.13+.094*up);
      send(limb,d*(1.51+.06*d+.04*sway*d),2.02+.5*up+.16*answer+.05*sway,.55+.2*(1-up),-d*.16,-.08,-d*.1,1);
      stem.scale.x=wrist.length();
    }
  }

  const own=new Set(['punch','leap','slam','loose','rip','tug','taunt','lane','tantrum','sob','adore','meek','blast']);
  const hops=new Set(['leap','slam']);
  return {
    poster,
    // Phases the old rig has never heard of start from his idle stance.
    owns:(k,c)=>own.has(k)||(k==='wind'||k==='recover')&&(c.mode==='lane'||hops.has(c.mode)),
    reset(){
      crown.position.y=.38;
      for(const limb of limbs){
        limb.coil=0;limb.off=false;limb.shape=null;limb.ripple=0;limb.radius=.33;limb.whip=0;
        limb.fist.visible=true;limb.spring.visible=false;
        // The old rig only drives these two joints up and down.
        limb.foot.position.x=.341*limb.d;limb.foot.position.z=0;
      }
      head.position.x=head.position.z=0;
      crown.visible=false;
      cape.rotation.set(.2,0,0);
      if(tears[0].visible)for(const m of tears)m.visible=false;
    },
    pose(t,k,p,m,c){
      settle();
      const {mode}=c;
      if(k==='punch'||(k==='wind'||k==='recover')&&mode==='lane')lane(t,k,p,c);
      else if(k==='wind'&&hops.has(mode)){
        const a=ease(p/.5);
        crouch(a,t,c.reduce?0:.02*ease((p-.55)/.2)*sin(t*56));
        act(p>.55?'grit':'smug');
      }else if(k==='leap')hop(p);
      else if(k==='slam')slam(t,p,c);
      else if(k==='rip')rip(t,p,c);
      else if(k==='loose')loose(t,c);
      else if(k==='tug')tug(t,c);
      else if(k==='taunt')taunt(t,c);
      else if(k==='tantrum')tantrum(t,p,c);
      else if(k==='sob')sob(t,p,c);
      else if(k==='adore')adore(t,c);
      else if(k==='meek')meek(t,p,c);
      else if(k==='blast')blast(t,p,c);
      else if(k==='recover'&&mode==='spin')prop();
      else if(k==='stun')reel(t,p,c);
      else if(k==='die')burst(t,p,c);
      fade(t,k);
      arms(t);
      // The cape is a board with a hinge. It hangs, streams and slaps.
      cape.rotation.x=k==='tantrum'||k==='sob'?.12+.3*abs(sin(t*9)):k==='leap'?1.5*sin(PI*p):
        .2+.12*sin(t*2.7)+.3*m+(k==='spin'?.9:k==='roar'?.7*beat(p,.2,.34,.7,.95):k==='blast'?1.2+.3*sin(t*29):0);
      if(c.extra.crown){
        const ring=crown.position.y;
        crown.visible=true;
        // It is not his size. It rides a beat behind the head.
        crown.position.y=.38+(k==='meek'?ring-.38:0)+.05*abs(sin(t*4.3))*sign(m)+(k==='slam'?.34*beat(p,.02,.12,.14,.3):k==='roar'?.2*beat(p,.2,.34,.4,.6):0);
        crown.rotation.set(.02,.06,-.07+.05*sin(t*3.1));
      }
    }
  };
}
