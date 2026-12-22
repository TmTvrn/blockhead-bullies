import * as T from 'three';
import {classic,glacier} from '../../core/palette.js';
import {buildKiln} from '../../combat/kiln.js';
import {FIELD} from '../../combat/poles.js';
import {SALVO,STAMP,CAST,PINCH} from '../../combat/fight.js';
import {
  PI,sin,cos,max,min,half,sides,ramp,ease,pulse,beat,recoil,ice,snow,ink,joint,facePaint,linkage,makeBlade
} from './builder.js';

const {red,blue,gold}=classic;

export function buildPoles(part,body,face){
  const bridge=part(body,({poly})=>{
    for(const d of sides)poly(d<0?red:blue,[0,0,d*.64,.018,d*1.31,.422,d*1.413,.799,
      d*.61,.797,d*.379,.611,0,.607],-.396,.792);
  });
  const twins=sides.map(d=>{
    const boot=part(body,({poly})=>{
      poly(blue,[-.36,-.202,.33,-.202,.141,.107,-.199,.167],-.177,.354,0,0,0,half);
    },d*.49,.202);
    const arm=part(bridge,({poly,box})=>{
      const color=d<0?red:blue;
      poly(color,[-.428*d,-.063,.352*d,-.313,.516*d,.152,.516*d,1.733,-.367*d,1.733,
        -.367*d,.272],-.438,.872);
      box(color,d*.074,1.339,.498,.885,.87,.217);
    },d*.924,.717);
    const head=part(arm,({box})=>box(gold,0,0,0,1.04,1.04,.641));
    head.name=d<0?'north':'south';
    const act=face(head,1.04,.329,head.name);
    return {d,boot,arm,head,act};
  });
  return (t,k,p,m,_w,c)=>{
    const wind=k==='wind',fire=k==='strike',rest=k==='recover',stun=k==='stun';
    // One notices Pip, then the other. They lean apart under tension,
    // snap cheek to cheek on the hit frame, and pry themselves loose.
    const lift=wind?beat(p,0,.182,.24,.419):0;
    const charge=wind?ease((p-.194)/.437):fire?1-ease(p/FIELD.snap):0;
    const smack=fire?ease(p/FIELD.snap):rest||stun?1-ease((p-.245)/.222):0;
    const pop=(rest||stun)?beat(p,.343,.523,.531,.772):0;
    const rattle=wind?beat(p,.536,.793,.965,1)*sin(58*p):0;
    const spring=fire?recoil(ramp((p-FIELD.snap)/(1-FIELD.snap)),1.5):0;
    const step=m*sin(t*14);
    // Keep the cutout broad and both expressions visible on cross-court shots.
    bridge.rotation.set(-.103*charge+.21*smack-.26*spring-.178*pop,
      -c.yaw+.451*sin(c.yaw),.043*step+.065*sin(3*t)*(1-smack)-.08*lift+.193*spring);
    bridge.position.y=.261+.056*Math.abs(step)+.22*pop+.257*c.tuck-.057*charge;
    for(const {d,boot,arm,head,act} of twins){
      const north=d<0,peek=north?lift:wind?beat(p,.162,.343,.375,.622):0;
      const tilt=d*(-.084-.154*charge+.428*smack-.168*pop+.017*rattle-.081*peek);
      arm.rotation.z=tilt;
      head.rotation.set(-.194-.193*peek+.17*smack,-d*(.097+.217*charge-.097*smack),-tilt+d*(.069+.147*peek)*(1-smack));
      head.position.set(d*.068,1.367+.206*peek-.062*d*charge+.022*rattle,
        .794+.174*peek-.134*d*charge+.157*smack);
      head.scale.y=1+.105*peek+.113*spring;
      act(smack>.5?(fire?'shock':'dazed'):pop>.3?'shock':charge>.62?
        (north?'chuckle':'grit'):'idle');
      boot.position.y=.205+.174*max(0,d*step)+.145*c.tuck;
      boot.position.z=.195*d*step+.093*smack;
      boot.rotation.set(-d*.388*step,.146*d,d*(-.18*charge+.317*pop));
    }
  };
}

export function buildMimic(part,body,face){
  const jaw=part(body,({box,drum})=>{
    box(gold,0,-.264,0,1.585,.53,1.321);
    box(ink,0,0,0,1.448,.025,1.191);
    for(let i=-1;i<=1;i++)drum(red,.358*i,.182,.435,.203,0,.387,4,0,PI/4);
  });
  const lid=part(jaw,({box,drum})=>{
    box(gold,0,.276,.66,1.585,.553,1.321);
    box(ink,0,0,.66,1.448,.024,1.191);
    for(let i=0;i<4;i++)drum(red,.354*(i-1.5),-.17,1.104,0,.201,.379,4,0,PI/4);
  },0,0,-.66);
  const mask=joint(lid,0,.109,1.327);
  const act=face(mask,1.245,0);
  const legs=[];
  for(const d of sides)for(const f of sides){
    const leg=part(jaw,({box})=>{
      box(blue,.173*d,0,0,.402,.162,.181);
      box(blue,.378*d,-.194,0,.173,.477,.187,0,0,.259*d);
      box(blue,.447*d,-.437,0,.324,.129,.261);
    },.648*d,-.292,.423*f);
    legs.push({leg,sign:d*f,d});
  }
  return (t,k,p,m,w,c)=>{
    const strike=k==='strike'||k==='dash',recover=k==='recover';
    const leap=strike?beat(p,0,.177,.423,.867):0;
    const bite=strike?ease((p-.32)/.129):recover?1-ease((p-.428)/.34):0;
    const open=strike?1-bite:w;
    const rattle=recover?pulse(p,.134,.452)*sin(40*p):0;
    const jerk=recover?beat(p,.502,.729,.746,.941):0;
    const free=1-open-bite;
    const gape=(.641+.071*sin(t*5))*free+1.17*open+.031*bite+.088*Math.abs(rattle)+.265*jerk;
    jaw.position.set(.084*rattle,.798+.045*Math.abs(sin(t*14))*m-.113*w+.216*leap+.115*jerk,.689*leap+.175*bite);
    jaw.rotation.set(.086*leap+.1*bite,-.065*rattle,.05*rattle);
    lid.rotation.x=-gape-.151*c.tuck;
    // A bite pinches the eyes. Leave enough room above them for a wide
    // double take without drawing beyond the yellow lid.
    mask.position.y=.109+.092*bite;
    mask.scale.y=.777+.077*open-.336*bite;
    act(jerk>.24?'shock':recover?'dazed':bite>.36?'grit':open>.41?'angry':'idle');
    for(const {leg,sign,d} of legs){
      leg.rotation.x=sign*(m*.478*sin(t*16)+leap*.461+.958*rattle-.597*c.tuck);
      leg.rotation.z=d*(.309*w-.237*leap+.32*bite+.471*c.tuck);
      leg.position.y=-.292+.114*max(0,sign*sin(t*16))*m+.167*max(0,sign*rattle);
    }
  };
}

export function buildWizard(part,body,face){
  // The robe is a hanging bell. A clapper below the flared red rim
  // and two cupped mitts cue the ring even when Pip is across the room.
  const robe=part(body,({drum,poly})=>{
    drum(gold,0,-.347,.32,.111,.282,.217,6);
    drum(gold,0,-.087,.32,.282,.127,.305,6);
    drum(ink,0,.089,0,.974,.992,.121,8,0,PI/8);
    drum(red,0,.227,0,.991,.821,.158,8,0,PI/8);
    drum(blue,0,.703,0,.828,.371,.798,8,0,PI/8);
    drum(blue,0,1.198,0,.381,.669,.197,8,0,PI/8);
    drum(ink,0,1.31,0,.617,.617,.048,8,0,PI/8);
    // The four-point star on the belfry sits flush with this bell, too.
    poly(gold,[0,.332,.074,.075,.249,0,.074,-.075,0,-.332,-.074,-.075,-.249,0,-.074,.075],
      .563,0,0,.703,-.487);
  });
  const head=part(robe,({box,drum,add})=>{
    box(gold,0,0,0,.871,.871,.871);
    drum(red,0,.478,0,.962,.92,.151,8);
    drum(ink,0,.611,0,.574,.528,.164,8);
    // Lean each section by shifting its top ring. The elbow stays sealed.
    for(const [x,y,w,r,h,shift] of [[0,.689,.534,.266,.487,.16],[.16,1.176,.266,0,.238,.58]]){
      const section=new T.CylinderGeometry(r,w,h,7);
      const v=section.attributes.position;
      for(let i=0;i<v.count;i++)if(v.getY(i)>0)v.setX(i,v.getX(i)+shift);
      add(section,red,x,y+h/2,0);
    }
  },0,1.722,.048);
  const act=face(head,.871);
  const hands=sides.map(d=>part(robe,({shell,box})=>{
    shell([[-.322,.198,.183,ink],[-.184,.257,.241,ink],
      [.183,.286,.254,red],[.317,.218,.19,red]]);
    box(red,-d*.179,-.024,.244,.25,.281,.21,0,0,-d*.29);
  },1.149*d,1.107,.278));
  return (t,k,p,m,w,c)=>{
    const gate=c.mode==='gate', strike=k==='strike', recover=k==='recover';
    const clap=strike?ease(p/.219):recover?1-ease((p-.277)/.365):0;
    const pop=strike?beat(p,.239,.428,.465,.99):0;
    const recoilY=recover?recoil(p,1.42):0;
    const raise=max(w*(1-clap),clap);
    const sweep=strike?1-clap:w;
    const wobble=recover?beat(p,.15,.358,.474,.911):0;
    // The bell floats as one piece. Its brim and detached hands trail the sway.
    const drift=1-max(sweep,clap,c.tuck), hover=t*3.12;
    robe.position.set(.097*sin(hover*.5)*drift,
      .229+sin(hover)*.091*drift+.282*sweep+.153*pop,.045*cos(hover)*drift);
    robe.rotation.set((.087*m+.036*cos(hover))*drift+.139*clap-.193*pop,
      .115*sin(hover*.5-.63)*drift,.076*recoilY+.067*cos(hover*.5)*drift);
    head.rotation.set(-.425-.175*sweep-.23*clap-.165*pop,-.134*sin(t*1.56)*drift,
      -.152+.187*clap+.318*recoilY-.098*cos(hover*.5-.5)*drift);
    act(wobble>.32?'dazed':clap>.62?'shock':sweep>.62?'smug':'idle');
    for(let i=0;i<2;i++){
      const d=sides[i],h=hands[i];
      const gap=gate ? .74:.292;
      h.position.set(d*(1.149+.309*sweep-(1.149-gap)*clap+.094*pop+.173*wobble),
        1.157+1.017*sweep+.039*clap+.112*sin(hover-.98+d*.732)*(1-raise)-.206*pop+d*.179*recoilY+.286*c.tuck,
        .345+.854*clap+.16*sweep+.223*pop);
      h.rotation.set(sin(t*1.985)*.313*(1-raise),.177*d*(1-clap),d*(.335+.675*sweep)*(1-clap)+d*wobble*PI*2);
    }
  };
}

export function buildKick(part,body,face){
  const hip=part(body,({box})=>box(blue,0,0,0,.907,.29,.638));
  const head=part(hip,({box})=>box(gold,0,0,0,1.262,1.262,1.262),0,.744,0);
  const act=face(head,1.262);
  const legs=sides.map(d=>{
    const thigh=part(hip,({box,drum})=>{
      box(red,0,-.24,0,.228,.48,.229);
      drum(blue,0,-.456,0,.19,.19,.347,8,0,0,half);
    },d*.338,-.034);
    const shin=part(thigh,({box})=>box(red,0,-.202,0,.24,.442,.266),0,-.456);
    const boot=part(shin,({box,drum})=>{
      // A tapered toe cap over an eight-sided flared sole.
      drum(blue,0,-.249,.212,.496,.473,.158,8,0,PI/8);
      drum(red,0,-.102,.209,.437,.419,.187,8,0,PI/8);
      drum(red,0,.041,.209,.419,.327,.108,8,0,PI/8);
      box(red,0,.11,-.027,.545,.414,.453);
      box(red,0,.303,-.021,.7,.165,.64);
      box(blue,0,-.34,-.065,.53,.08,.22);
      for(let j=-1;j<2;j++)box(0x0e269c,0,-.334,.222+j*.219,.543,.024,.098);
    },0,-.433,0);
    boot.scale.set(.918,1,1.331);
    return {d,thigh,shin,boot};
  });
  return (t,k,p,m,w,c)=>{
    const strike=k==='strike'||k==='dash',recover=k==='recover';
    const flight=strike?sin(p*PI):0;
    const kick=strike?ease(p*4.1):recover?1-ease((p-.51)/.365):0;
    const squat=max(w*(1-kick),.842*c.tuck);
    const step=m*(1-kick)*(1-squat)*sin(t*11.45);
    const bounce=recover?Math.abs(recoil(p,1.86)):0;
    const scramble=recover?beat(p,.054,.223,.373,.518)*sin(p*37):0;
    hip.position.set(0,1.268-.319*squat*squat-.845*kick+.317*sin(PI*kick)+1.119*flight+.079*Math.abs(step)+.387*bounce,
      -.098*squat-.347*kick);
    hip.rotation.set(-.917*squat-.418*kick-.353*bounce,0,.075*scramble);
    head.rotation.set(-.11+.251*squat-.149*kick+.32*bounce,-.182*squat+.129*scramble,.09+.079*step+.234*squat);
    act(recover&&p<.49?'shock':recover&&p<.793?'dazed':kick>.38?'grit':squat>.8?'smug':'idle');
    for(const {d,thigh,shin,boot} of legs){
      const bend=.1+1.679*squat+.477*max(0,step*d);
      const lift=-.5*bend+(step*d)*.49-1.727*kick-.346*max(0,d*scramble);
      thigh.rotation.x=lift-hip.rotation.x;
      thigh.position.x=d*(.411+.056*squat+.044*kick+.063*bounce);
      shin.rotation.x=bend;
      boot.rotation.set(-lift-bend-1.515*kick,.143*d*(1-kick),.044*d*kick+.117*scramble);
    }
  };
}

export function buildDrill(part,body,face){
  const shell=part(body,({box,drum})=>{
    box(red,0,0,0,1.81,1.108,1.312);
    drum(red,0,-.643,0,1.01,1.158,.238,4,0,PI/4);
    for(const d of sides){
      drum(blue,.975*d,.164,0,.298,.298,.259,8,0,0,half);
      drum(red,1.286*d,.164,0,.509,.509,.55,12,0,0,half);
    }
  });
  const head=part(shell,({box})=>box(gold,0,0,0,1.213,1.213,1.213),0,.354,.206);
  const act=face(head,1.213);
  const drills=sides.map(d=>{
    const pivot=joint(shell,1.286*d,.164,0);
    const bit=part(pivot,({drum})=>{
      drum(blue,0,0,.472,.192,.192,.432,8,half);
      drum(blue,0,0,.801,.375,.354,.391,8,half);
      drum(blue,0,0,1.454,.342,0,1.08,8,half);
      for(let i=0;i<3;i++){
        const r=.415-.117*i;
        drum(gold,0,0,.962+i*.327,r,r-.022,.089,8,half,0,i*.25);
      }
    });
    return {pivot,bit,d};
  });
  const legs=[];
  for(const d of sides)for(const f of sides){
    const leg=part(shell,({box,drum})=>{
      box(blue,.357*d,0,0,.768,.204,.205);
      drum(blue,.809*d,-.316,0,.104,.173,.686,4,0,PI/4,.312*d);
    },.712*d,-.663,.479*f);
    legs.push({leg,d,f});
  }
  return (t,k,p,m,w,c)=>{
    const strike=k==='strike',recover=k==='recover';
    const stuck=recover?1-ease((p-.558)/.269):0;
    const rise=strike?beat(p,.48,.69,.874,.992):0;
    const dig=strike?1-rise:max(w,stuck);
    const flail=recover?beat(p,0,.112,.456,.669)*sin(PI*p*11):0;
    const free=recover?beat(p,.602,.807,.824,.995):0;
    const walk=sin(14*t)*m*(1-dig), sway=.041*walk+.025*flail;
    shell.visible=!(strike&&p>=.18&&p<.69);
    shell.position.set(sway,1.35-.315*dig+.035*sin(4*t)*(1-dig)+.06*Math.abs(walk)+.174*free,0);
    head.rotation.set(-.111+.129*dig-.194*rise-.24*free,.101*walk,.044*sin(t*4)*(1-dig)+flail*.182);
    act(recover&&p<.624?'shock':free>.18?'dazed':rise>.51?'grit':dig>.53?'angry':sin(16*t)>.3?'chatter':'idle');
    const spin=k==='wind'?p*p*4*PI:strike?12*PI*p:0;
    for(const {pivot,bit,d} of drills){
      pivot.rotation.set(.273+.387*dig-.931*rise-.344*free,
        .133*d*(1-dig)-.105*d*sin(PI*dig)+.377*d*c.tuck,0,'YXZ');
      bit.rotation.z=d*(spin+.108*flail);
    }
    for(const {leg,d,f} of legs){
      const stepBeat=d*f*walk;
      leg.rotation.set(.246*stepBeat+.608*d*f*flail,-.119*d*f+.175*stepBeat,
        d*(.368*dig+.146*max(0,stepBeat)+.376*rise+.428*stuck*ease(p/.144)+.424*c.tuck)+f*.284*flail);
    }
  };
}

export function buildWheel(part,body,face){
  const axle=.91;
  const tyre=part(body,({drum})=>{
    drum(red,0,0,0,.732,.732,1.058,12,0,0,half);
    for(const d of sides){
      drum(0xc11324,d*.533,0,0,.574,.574,.033,12,0,0,half);
      drum(red,d*.549,0,0,.477,.477,.048,12,0,0,half);
      drum(ink,d*.598,0,0,.223,.223,.126,8,0,0,half);
      for(let i=0;i<12;i++){
        const a=(i+.5)*PI/6;
        drum(gold,d*.306,.789*cos(a),.789*sin(a),.179,0,.24,4,a);
      }
    }
  },0,axle);
  const fork=part(body,({drum,box})=>{
    box(blue,0,1.002,-.257,1.517,.195,.608);
    for(const d of sides){
      drum(blue,.738*d,0,0,.178,.178,.203,8,0,0,half);
      drum(ink,.863*d,0,0,.109,.109,.077,8,0,0,half);
      box(blue,.713*d,.271,-.151,.167,.698,.213,-.48);
      box(blue,.713*d,.845,-.284,.188,.597,.231,.067);
      drum(blue,.774*d,1.083,-.256,.213,.213,.479,8,0,0,half);
    }
  },0,axle);
  const head=part(fork,({box})=>box(gold,0,0,0,1.086,1.086,1.086),0,1.51,-.179);
  const act=face(head,1.086);
  const brakes=sides.map(d=>{
    const arm=part(fork,({drum,box})=>{
      drum(ink,0,0,0,.134,.134,.106,8,0,0,half);
      box(blue,0,-.303,0,.166,.592,.185);
      box(red,0,-.587,0,.234,.223,.328);
      drum(red,.075*d,-.657,.04,.168,.168,.519,8,0,0,half);
    },d*1.035,1.083,-.256);
    return {arm,d};
  });
  return (t,k,p,m,w,c)=>{
    const wind=k==='wind',strike=k==='strike',bounce=k==='bounce',recover=k==='recover';
    const crash=recover?1-ease((p-.42)/.468):0;
    const squash=bounce?pulse(p,.208,.418):recover?pulse(p,.126,.336):0;
    const fling=wind?ease((p-.389)/.122):bounce?1-beat(p,0,.27,.43,.814):strike?1:crash;
    const brake=wind?beat(p,0,.265,.375,.483):bounce?beat(p,.14,.3,.412,.72):0;
    const snap=wind?beat(p,.438,.512,.54,.68):bounce?beat(p,.612,.82,.83,1):0;
    const drive=strike?ease(p/.11):bounce||recover?1-ease(p/.18):0;
    const flop=recover?recoil(p,1.73):0;
    const wiggle=.065*sin(t*5)*(1-max(brake,fling,crash))+flop*.426;
    // Spin in place as the brakes lift. Nine treads match the running pose.
    const rev=wind?ramp((p-.49)/.51)**2:0;
    tyre.rotation.x=c.travel/axle+1.5*PI*rev;
    fork.rotation.x=.088*m-.269*brake+.423*drive-.478*squash+.228*flop;
    fork.scale.y=1-.246*squash-.085*c.tuck;
    head.rotation.set(-.268-.70*fork.rotation.x-.149*brake,-.48*sin(c.yaw),wiggle+.102*fling-.327*crash*(1-drive));
    head.position.y=1.51+.025*cos(t*5)*(1-fling)-.071*brake+.042*snap;
    act(crash>.45?'dazed':squash>.32?'shock':brake>.45?'grit':drive>.47?'wink':rev>.08?'angry':'idle');
    for(const {arm,d} of brakes){
      arm.rotation.set(-.953+.793*brake-1.809*fling-.276*snap+.92*crash*(1-drive)+d*(wiggle+.209*c.tuck),
        .157*d,d*(.252-.863*fling+.48*crash*(1-drive)),'ZYX');
    }
  };
}

export function buildBunker(part,body,face,element){
  const frozen=element==='frost';
  const palette=frozen?glacier:classic;
  // Bunker hunkers down into an armored box. Wide flat boots and high
  // side cheeks give him a different profile from the narrow Dasher.
  const hull=part(body,({shell,box})=>{
    shell([[-.66,.858,.619,ink],[-.48,1.067,.792,ink],
      [.201,1.138,.856,palette.red],[.391,.947,.674,palette.red]]);
    box(ink,0,.39,0,1.31,.142,1.156);
    for(const d of sides){
      box(palette.blue,d*1.086,.078,0,.317,.445,.614);
      // The sloped shoulder plates keep the central pilot in a deep notch.
      box(palette.red,d*.881,.467,-.091,.411,.616,1.201,.245,0,-d*.141);
      if(frozen)box(ice,d*.924,.776,-.012,.411,.094,1.201,.245,0,-d*.141);
    }
  });
  const head=part(hull,({box})=>box(palette.gold,0,0,0,.917,.917,.917),0,.741,.119);
  const act=face(head,.917);
  const arms=sides.map(d=>{
    const shoe=part(body,({shell})=>{
      shell([[0,.439,.531,ink,.08],[.117,.463,.586,ink,.098],
        [.37,.438,.548,palette.blue,.071],[.492,.321,.334,palette.blue,-.061],[.733,.222,.26,palette.red,-.114]]);
    });
    const arm=part(hull,({drum})=>{
      drum(palette.blue,.344*d,0,0,.144,.189,.793,7,0,0,half);
      drum(palette.blue,.698*d,0,0,.219,.219,.126,8,0,0,half);
    },d*1.016,.068,.082);
    const blade=makeBlade(element);
    blade.material=hull.material;
    body.add(blade);
    return {d,shoe,arm,blade};
  });
  return (t,k,p,m,_w,c)=>{
    const strike=k==='strike',recover=k==='recover',wind=k==='wind';
    const plant=wind?ease(p/.437):strike?1:recover?1-ease((p-.244)/.537):0;
    const fire=strike?beat(p,0,.084,.126,.341):0;
    const wait=strike?beat(p,.173,.36,.697,1):0;
    const catchBack=recover?recoil(p,1.37):0;
    const step=m*sin(t*10)*(1-plant),rock=sin(t*3.76)*(1-plant);
    hull.position.set(.061*step,1.279+.036*rock-.258*plant+.107*fire+.134*Math.abs(catchBack),
      -.158*plant-.252*fire-.282*catchBack);
    hull.rotation.set(-.096*plant-.227*fire-.318*catchBack,.122*step,.092*catchBack);
    head.position.y=.815-.074*plant+.106*wait+.071*fire;
    head.rotation.set(-.25-.064*plant,-.413*sin(c.yaw)+.636*wait*sin(12*p),.069*rock+.307*catchBack);
    act(recover&&p<.38?'shock':recover&&p<.7?'dazed':wait>.43?'wink':wind&&p>.12?(p<.48?'grit':'angry'):'idle');
    for(const {d,shoe,arm,blade} of arms){
      shoe.position.set(d*(.561+.209*plant),.196*max(0,step*d)+.217*c.tuck,.123*d*(1-plant)+.148*step*d);
      shoe.rotation.set(.326*c.tuck,-d*(.203+.116*plant),-.193*d*c.tuck);
      arm.rotation.set(0,-d*(.366+.113*plant+.726*fire-.82*wait),-d*(.083+.448*wait-.278*catchBack));
      arm.scale.x=.802+.235*plant+.221*fire+.142*catchBack;
      blade.visible=!strike;
      blade.position.set(d*(1.696+.124*plant+.162*catchBack),1.06+.243*(1-plant)+.061*rock+.175*Math.abs(catchBack),
        .24+.183*(1-plant)-.419*catchBack);
      const rev=wind?2*p*p:recover?1-(1-p)**4:0;
      // Match the world clock of the detached disks, even for a second Bunker.
      blade.rotation.set(1.047*c.time+2*PI*rev,d*(.855-.515*plant+.322*catchBack),0,'YXZ');
    }
  };
}

export function buildVault(part,body,face,element){
  const lava=element==='lava';
  const chest=part(body,({box,drum,poly})=>{
    // Recess the spine into the four square pods.
    box(ink,0,0,0,1.457,1.457,.76);
    drum(blue,0,-.854,0,.362,.766,.302,6);
    for(const d of sides){
      if(lava){
        // Swept fins repeat the rocket's tail even in profile. The
        // central notch keeps the head separate from both red tips.
        const x=1.016*d-.282,y=.102*d;
        poly(blue,[-.37,-.43,.47,-.43,.74,.72,-.068,.72,-.37,.217],0,.6,x,y,0,half,-.35*d);
        poly(red,[-.068,.72,.74,.72,.87,1.315,.338,1.315],0,.6,x,y,0,half,-.35*d);
      }
      else{
        drum(ink,.862*d,0,0,.311,.311,.221,6,0,0,half);
        drum(red,.974*d,0,0,.191,.191,.071,6,0,0,half);
      }
      for(const row of sides){
        box(blue,d*.39,row*.39,0,.736,.736,.98);
        box(ink,d*.39,row*.39,0,.603,.603,1.043);
        if(!lava)box(red,d*.39,row*.39,-.536,.394,.394,.086);
      }
    }
  });
  chest.name='vaultChest';
  const size=lava?.946:.838;
  const head=part(chest,({box})=>box(gold,0,0,0,size,size,size),0,1.133,.048);
  const act=face(head,size);
  const boots=sides.map(d=>{
    const foot=part(body,({box,poly,shell})=>{
      if(lava){
        // The long red heels are the fulcrum when the chest snaps back.
        shell([[0,.453,.737,ink,.087],[.132,.453,.737,ink,.087],
          [.32,.425,.702,red,.07],[.612,.39,.46,red,-.151],
          [.715,.366,.416,ink,-.14]]);
        // The staggered heels reach back under the same chest.
        box(blue,-.214*d,.887,-.065-.184*d,.536,1.014,.51,0,0,.619*d);
        return;
      }
      box(blue,-.107*d,.721,-.061,.417,.796,.421,0,0,.46*d);
      // The out-turned square toes echo the shape of the four pods.
      box(ink,0,.555,-.071,.577,.127,.536);
      box(ink,0,.066,.136,.67,.132,1.055);
      poly(red,[.373,.121,.314,.549,-.19,.549,-.255,.337,-.592,.26,-.65,.121],0,.65,-.325,0,0,half);
    });
    foot.name=d<0?'vaultBootL':'vaultBootR';
    return {d,foot};
  });
  // Local order is upper left, upper right, lower left, lower right.
  const ammo=[];
  for(let i=0;i<4;i++){
    const tip=part(chest,({drum,box})=>{
      drum(red,0,0,0,lava?.432:.343,0,.343,4,half,0,PI/4);
      // Each red square on the back empties with its matching corner.
      if(lava)box(red,0,0,-1.208,.447,.447,.113);
    },i%2 ? .39:-.39,i<2 ? .39:-.39,.659);
    tip.name='vaultTip'+i;
    ammo.push(tip);
  }
  return (t,k,p,m,_w,c)=>{
    const strike=k==='strike',recover=k==='recover',wind=k==='wind';
    const seconds=p*SALVO.duration;
    const shot=min(3,Math.floor(seconds/SALVO.interval));
    const side=shot%2?1:-1;
    const dt=seconds-SALVO.interval*shot;
    const kick=strike?beat(dt,0,.061,.083,.295):0;
    const fall=recover?beat(p,0,.176,.266,.63):0;
    const brace=wind?ease(p/.568):strike?1:recover?1-ease((p-.46)/.467):0;
    const laugh=sin(t*11)*(1-.74*brace)+kick;
    const step=sin(t*(lava?7.5:10.48))*m*(1-brace);
    chest.position.set(.081*step-.066*kick*side,1.643+.017*brace+.058*Math.abs(step)+.066*kick-.234*fall,
      -.228*kick-.131*fall);
    chest.rotation.set(-.128-.202*brace-.16*kick+.272*fall+.06*c.tuck,0,
      (1-brace)*(.071*sin(t*3.5)+.103*step)+.185*side*kick+.092*fall);
    head.position.y=1.129+.052*laugh+.053*kick;
    head.rotation.set(-.162+.134*brace-.209*kick,-.477*sin(c.yaw),.108+.184*laugh+.292*side*kick-.442*fall);
    // Plant both heels, compress, and spring back onto the four fixed
    // release positions. The knees take the load without a hopping foot.
    const sit=lava&&wind?beat(p,.19,.51,.673,1):0;
    const spring=lava&&strike?beat(dt,.118,.197,.216,.313):0;
    if(lava){
      chest.position.y+=.155*(1-brace)-.409*sit-.331*kick+.127*spring;
      chest.position.z+=.132*sit-.196*kick+.119*spring;
      // Let the head throw back on the laugh while the shoulders
      // stay upright enough to see the remaining squares from behind.
      chest.rotation.x+=.284*sit+.207*kick+.096*spring;
      chest.rotation.z-=.143*side*kick;
      head.position.y+=.075+.104*kick;
      head.rotation.x-=.245*sit;
    }
    act(fall>.337?'dazed':strike&&seconds>1.426||recover&&p<.11?'shock':kick>.47?'chuckle':wind&&p>.44?'grit':'idle');
    for(const {d,foot} of boots){
      if(lava){
        const lift=max(0,d*step);
        foot.position.set(d*(.842+.167*brace),.263*lift+.203*c.tuck,
          -.046+d*(.127+.267*step+.172*brace));
        foot.rotation.set(-.214*lift+.286*c.tuck,d*(.219+.119*brace),0);
        foot.scale.y=1-.142*sit-.151*kick+.089*spring;
        continue;
      }
      const hop=d===side?kick:0;
      foot.position.set(d*(.698+.116*brace),.196*max(0,step*d)+.225*hop+.203*c.tuck,
        -.046+.118*step*d+.144*hop);
      foot.rotation.set(-.326*hop+.286*c.tuck,-.188*d,.091*d*hop);
    }
    for(let i=0;i<4;i++){
      const tip=ammo[i];
      const spent=strike&&seconds>=i*SALVO.interval;
      const reload=recover?ease((p-.262-i*.116)/.137):1;
      tip.visible=!spent&&reload>0;
      // Slide both ends of a lava pod together as the square fills.
      tip.scale.set(reload,reload,lava?1:reload);
      tip.position.z=.659-(lava?.3385:.167)*(1-reload)-.053*(1-brace);
    }
  };
}

export function buildPincer(part,body,face){
  const shell=part(body,({add})=>{
    const layer=(r,R,y,h,color)=>add(new T.CylinderGeometry(R,r,h,8)
      .rotateY(PI/8).scale(1.52,1,.99),color,0,y,0);
    layer(.61,.97,-.291,.462,red);
    layer(.97,.99,-.01,.10,ink);
    layer(1.034,.58,.354,.628,red);
  });
  const head=part(shell,({box})=>{
    box(ink,0,0,-.157,1.152,1.114,1.057);
    box(gold,0,0,0,1.03,1.03,.845);
  },0,.062,.602);
  const act=face(head,1.03,.43);
  const legs=[];
  for(const d of sides)for(let i=-1;i<=1;i++){
    const leg=part(body,({poly})=>{
      poly(gold,[-.07*d,.059,.379*d,.145,.656*d,.013,.848*d,-.69,.408*d,-.238,.021*d,-.196],-.163,.326);
    });
    legs.push({d,i,leg});
  }
  const arms=sides.map((d,i)=>{
    const arm=part(body,({box})=>box(blue,0,0,0,.435,1,.471));
    const wrist=joint(body);
    // The claw has two separate, toothed profiles. Canting the wrist
    // makes the negative space between the jaws read from above.
    const jaws=sides.map(s=>part(wrist,({poly,drum})=>{
      const width=s>0?.741:.666;
      poly(blue,[.243,.037*s,.068,.429*s,-.518,.49*s,-1.124,.091*s,
        -.93,-.019*s,-.618,.154*s,-.389,-.007*s,-.088,.054*s],
        0,width,-width/2,0,0,half);
      // Place the axle on the hinge axis. It can follow the upper half
      // even when both claws meet and pull in opposite directions.
      if(s>0)drum(ink,0,0,0,.297,.297,.824,8,0,0,half);
    }));
    wrist.name=d<0?'clawL':'clawR';
    return {d,i,wrist,jaws,arm};
  });
  const pin=new T.Vector3(),between=linkage();
  return (t,k,p,m,_w,c)=>{
    const wind=k==='wind',strike=k==='strike',down=k==='recover'||k==='stun';
    const ready=wind?ease(p/.65):strike?1:0;
    const hit=strike?ramp(p/PINCH.beat):0;
    const snap=hit**2.55;
    const close=strike?ease((hit-.58)/.42):0;
    // The fingertips meet over the actual strike marker. The wrists
    // overshoot on different levels, hook together and then tug free.
    const stuck=down?1-ease((p-.56)/.24):0;
    const grab=snap+stuck;
    const cross=strike?ease((p-PINCH.beat)/.21):stuck;
    const rattle=strike?recoil(ramp((p-PINCH.beat-.21)/.41),1.52):0;
    const tug=down?beat(p,.05,.176,.196,.312)+beat(p,.32,.451,.46,.568):0;
    const free=down?beat(p,.567,.737,.755,1):0;
    const spread=(1-snap)*ready;
    const side=c.swing||1;
    const sidle=wind?side*sin(4*PI*p)*beat(p,0,.135,.453,.682):0;
    const effort=wind?beat(p,.48,.698,.906,1)*sin(62*p):0;
    const lean=.243*sidle+.069*sin(t*15)*m;
    const lift=.046*sin(4.8*t)*(1-max(ready,stuck))+.052*Math.abs(sidle);
    const height=1.021+lift-.112*spread+.198*grab+.144*cross+.181*free+.063*tug+.132*rattle;
    shell.position.set(lean,height,-.227*spread+.369*grab-.432*cross-.214*tug-.091*free);
    shell.rotation.set(-.103-.162*spread+.142*grab-.267*free,0,-.221*lean+.078*tug);
    head.rotation.set(-.139-.117*grab,-.26*sin(c.yaw)-.178*sidle,.17*sidle+.19*tug-.144*free+.19*rattle);
    act(down?p<.29?'shock':p<.71?'grit':'dazed':cross>.19?'shock':
      strike?'manic':wind?p<.293?'wink':p<.57?'chatter':'angry':'idle');
    for(const {d,i,leg} of legs){
      const wave=d*sin(t*16+i*2.21)*m+d*sin(8*PI*p+i*1.91)*Math.abs(sidle);
      const foot=.222*max(0,wave)+.246*c.tuck+.233*free;
      leg.position.set(shell.position.x+d*(i?.62:.94),height-.313,shell.position.z+.48*i);
      leg.scale.set(1+.136*spread,(leg.position.y-foot)/.69,1);
      leg.rotation.y=-d*i*.769+.252*wave;
    }
    for(const {d,i,wrist,jaws,arm} of arms){
      const when=PINCH.clicks[side>0?i:1-i];
      const click=wind?beat(p,when-.067,when,when+.031,when+.112):0;
      const reach=PINCH.reach-.794;
      const span=1.343+.109*spread-.549*grab-.512*cross+.272*free+.159*tug;
      wrist.position.set(d*span+.149*sidle,
        .993+.079*sin(4.27*t+d)*(1-grab)+.264*spread+.182*click-.206*grab+(.153+.388*d)*cross+.231*free+.132*tug+.09*c.tuck,
        .823-.203*spread+(reach-.823)*grab+.42*cross+.267*click-.132*tug+.048*effort*d+.121*rattle);
      wrist.rotation.set(.046+.139*click+.116*tug,
        d*(.392+.465*spread-(PI/4+.392)*grab-.345*cross-.216*tug),
        d*(-.759-.025*spread+.759*grab+.279*free),'YXZ');
      const open=(1-click)*(.316+.443*spread)*(1-max(close,stuck));
      jaws[0].rotation.x=open;
      jaws[1].rotation.x=-open;
      pin.set(.92*d,-.039,.275).applyQuaternion(shell.quaternion).add(shell.position);
      between(arm,pin,wrist.position);
    }
  };
}

export function buildStepper(part,root,face){
  // A successful catch pitches the whole stilt assembly over its center.
  const axle=joint(root,0,1.46),body=joint(axle,0,-1.46);
  const head=part(body,({box})=>box(gold,0,0,0,1.278,1.278,1.278));
  const act=face(head,1.278);
  const beam=({box})=>box(red,0,0,0,.251,1,.244);
  const legs=sides.map(d=>{
    const knee=part(body,({drum})=>drum(blue,0,0,0,.205,.205,.412,6,0,0,half));
    const foot=part(body,({box})=>{
      box(blue,0,.182,0,.909,.364,1.117);
      box(blue,0,.426,-.166,.6,.225,.57);
      // Raised tread matches the printed sole in the warning circle.
      box(red,0,.196,.482,.929,.365,.224);
      for(const s of [-.31,0,.31])box(gold,.046*d,-.006,s,.632,.023,.136);
    });
    foot.name=d>0?'bootR':'bootL';
    return {d,knee,foot,thigh:part(body,beam),shin:part(body,beam)};
  });
  const between=linkage(.061),pin=new T.Vector3();
  return (t,k,p,m,_w,c)=>{
    const wind=k==='wind',strike=k==='strike',recover=k==='recover';
    const s=c.stamp,side=s?.side||1;
    const second=!!s?.second;
    const trip=k==='stun'&&s?.tripped?beat(p,0,.226,.712,1):0;
    const bounce=trip&&p>.226?recoil(ramp((p-.226)/.39),1.67):0;
    axle.rotation.z=side*(PI*trip+.19*bounce+.08*sin(33*t)*trip);
    axle.position.y=1.46+.75*sin(trip*PI)+.29*bounce;
    const gather=wind?beat(p,0,.145,.178,.397):0;
    const fall=strike?ramp(p/STAMP.beat)**2:0;
    const up=wind?ease((p-.122)/.48):strike?1-fall:0;
    const press=strike?fall:recover?1-ease((p-.676)/.276):0;
    const transfer=wind&&second?1-ease(p/.52):0;
    const rebound=strike&&p>STAMP.beat?recoil((p-STAMP.beat)/(1-STAMP.beat),1.58):0;
    // Two failed tugs, then the stamp comes free in a small backward hop.
    const tug=recover?beat(p,.09,.231,.248,.347)+beat(p,.36,.512,.535,.617):0;
    const free=recover?beat(p,.651,.788,.81,.987):0;
    const blink=wind&&!second&&p>.286;
    const tilt=.108*sin(t*3.72)+side*(.224*up+.142*gather-.124*press+.188*tug);
    const step=sin(t*13.56)*m*(1-max(up,press));
    head.position.set(side*(-.34*up+.23*press-.23*transfer)+.057*step,
      2.24+.316*up-.231*gather-.32*(press+transfer)-.226*rebound+.211*tug+.235*free+.049*Math.abs(step),
      -.056*up+(second?.76:.465)*press+.465*transfer-.137*tug-.143*free);
    head.rotation.set(-.18+.312*press-.101*tug-.124*up+.169*rebound,
      (-c.yaw+.643*sin(c.yaw))*(1-2*trip)+.145*up-.104*press,tilt,'YXZ');
    act(blink?'wink':up>.01||tug>.25?'grit':free>.22?'shock':press>.4?'dazed':'idle');
    for(const {d,knee,foot,thigh,shin} of legs){
      const lead=d===side,h=lead?up:0,plant=lead?press:transfer;
      const stride=d*step;
      const lift=max(0,d*cos(t*13.56))*m;
      // The first foot stays pinned in world space while he starts the
      // turn. Unweight the heel and peel it away as the next knee rises.
      const mark=lead?s:s?.previous;
      const turn=!lead&&transfer?s.oldYaw-c.yaw:0;
      const x=mark?mark.x*cos(turn)+mark.z*sin(turn):d*STAMP.side;
      const z=mark?mark.z*cos(turn)-mark.x*sin(turn):STAMP.reach;
      const flick=sin(PI*transfer)*(lead?0:1);
      const flail=sin(25*t+d)*trip;
      foot.position.set(d*(.525*(1-plant)+.646*h+.045*gather+.27*trip)+x*plant,
        1.782*h+.271*lift+.443*c.tuck+(lead?.434:0)*free+.451*flick+.25*flail,
        .147+.271*stride+(second?2.17:1.68)*h+(z-.147)*plant+.42*flail);
      foot.rotation.set(-1.688*h-.266*lift+.319*c.tuck-.249*free+.38*flick+.38*flail,
        d*.103*(1-plant)+turn*plant,.054*stride+.142*h*d);
      const sole=1+(second?.74:.52)*h+.39*plant;
      foot.scale.set(sole,1+.34*h+.18*plant,sole);
      knee.position.set(d*(.562+.65*h+.25*plant)+.096*tug+.18*flail,
        1.104+1.463*h+.195*lift-.196*press+.144*tug+.111*free+.19*flick,
        .268+.636*h+.54*z*plant+.272*stride+.22*press+.25*flail);
      knee.rotation.x=.224*stride+.144*tug;
      pin.set(d*.314,-.478,.016).add(head.position);
      between(thigh,pin,knee.position);
      pin.set(0,.445,-.166).multiply(foot.scale).applyQuaternion(foot.quaternion).add(foot.position);
      between(shin,knee.position,pin);
    }
  };
}

export function buildDie(part,body,face,element){
  if(element==='kiln')return buildKiln(part,body,face);
  const frozen=element==='frost',fiery=element==='flame';
  const palette=frozen?glacier:classic;
  const float=joint(body),cube=part(float,({box,poly})=>{
    box(palette.gold,0,0,0,1.78,1.78,1.78);
    for(const side of sides){
      if(element){
        box(frozen?palette.blue:ink,0,side*.89,0,1.78,.008,1.78);
        box(frozen?palette.red:ink,side*.89,0,0,.008,1.78,1.78);
      }
      poly(frozen?ice:fiery?palette.red:ink,[-.568,0,-.129,.155,0,.58,.124,.155,.568,0,.124,-.134,0,-.58,-.129,-.134],
        0,0,.898*side,0,0,side*half);
    }
  });
  cube.name='dieBody';
  const hood=joint(cube,0,0,.896),reverse=joint(cube,0,0,-.896);
  const front=face(hood,1,0),back=face(reverse,1,0);
  const jaw=part(hood,({poly})=>{
    poly(palette.gold,[-.344,.118,-.287,.118,-.232,.008,-.172,-.01,-.172,.033,-.088,.033,-.088,-.023,
      -.05,-.023,-.05,.022,.05,.022,.05,-.023,.088,-.023,.088,.033,.172,.033,.172,-.01,
      .232,.008,.287,.118,.344,.118,.281,-.077,.123,-.185,-.123,-.185,-.281,-.077],.007);
  });
  jaw.material=facePaint;
  // The skull on the rear face is upside down so that either landing
  // gives the audience a grin. Both sides use the same baked geometry.
  const backJaw=jaw.clone();
  reverse.rotation.x=PI;
  reverse.add(backJaw);
  const flame=part(cube,({poly})=>{
    poly(palette.red,[-.57,-.192,-.397,.287,-.289,.081,-.102,.424,-.011,.739,.286,.427,.298,.097,
      .461,.258,.578,-.195,.449,-.496,.202,-.69,-.224,-.69,-.476,-.469]);
    poly(palette.gold,[-.319,-.307,-.208,.009,-.121,-.122,.019,.259,.126,-.137,.237,-.051,.289,-.314,
      .154,-.523,-.132,-.523],.006);
  });
  const frost=part(cube,({poly})=>{
    for(let i=0;i<6;i++)poly(frozen?snow:palette.blue,[-.073,0,-.073,.285,-.212,.398,-.212,.559,-.073,.448,
      -.073,.707,0,.778,.073,.707,.073,.448,.212,.559,.212,.398,.073,.285,.073,0],0,0,0,0,0,0,i*PI/3);
  });
  // Neither glyph changes faces during a roll. Three half turns swap
  // their physical positions and restore the upright skull each time.
  flame.name='flame';flame.rotation.x=half;flame.position.y=-.899;
  frost.name='frost';frost.rotation.x=-half;frost.position.y=.899;
  flame.material=frost.material=facePaint;
  // Local specialists have one marked face. A full turn lands on it
  // again without snapping to another spell at the start of each toss.
  if(frozen)flame.visible=false;
  if(fiery)frost.visible=false;
  const rags=part(float,({drum})=>{
    for(let i=-1;i<=1;i++)drum(fiery?palette.red:palette.blue,i*.462,-1.118,.379,0,.356,i?.694:.957,4,0,PI/4,.286*i);
    if(element){
      // One blunt, ice-tipped fin per side. Keep the top face clear so
      // the snowflake reads at a distance before and after the tumble.
      for(const d of sides){
        if(frozen){
          drum(palette.red,d*.962,.446,-.48,.413,.273,1.12,4,0,PI/4,-d*.537);
          drum(ice,d*1.351,1.102,-.48,.273,0,.412,4,0,PI/4,-d*.537);
        }else{
          drum(palette.red,d*.84,.65,-.675,.494,0,1.92,4,0,PI/4,-d*.468);
          drum(palette.gold,d*.928,.41,-.227,.23,0,1.107,4,0,PI/4,-d*.75);
        }
      }
      if(fiery){
        drum(palette.red,.008,.938,-1.229,.566,.301,.875,5,0,0,.212);
        drum(palette.red,.009,1.605,-1.229,.32,0,.716,5,0,0,-.31);
        drum(palette.gold,.055,1.006,-.967,.311,0,1.027,4,0,PI/4,.125);
      }
    }
  });
  const hands=sides.map(()=>part(float,({box,drum})=>{
    box(palette.red,0,0,0,.442,.44,.391);
    box(palette.red,.13,.042,.196,.217,.234,.127);
    if(element){
      drum(frozen?palette.blue:ink,0,.224,0,.388,.341,.22,6);
      drum(frozen?ice:palette.gold,0,.516,0,.314,0,.608,4,0,PI/4,.249);
    }
  }));
  return (t,k,p,m,_w,c)=>{
    const wind=k==='wind',strike=k==='strike',recover=k==='recover';
    const roll=wind?ramp((p-.064)/(CAST.land-.064)):1;
    const toss=4*roll*(1-roll);
    const cast=strike?beat(p,0,CAST.beat,CAST.beat+.056,.91):0;
    const lift=wind?ease(roll):strike?1:recover?1-ease(p/.78):0;
    const charge=wind?ease(p/.466):strike?1-ease(p/CAST.beat):0;
    const wobble=sin(t*3.8)*(1-lift);
    const spin=((element||c.mode)==='flame'?PI:0)-(wind?(element?2:3)*PI*(1-ease(roll)):0);
    const squash=wind?.18*beat(p,CAST.land,CAST.land+.03,CAST.land+.033,CAST.land+.106):0;
    float.rotation.y=-c.yaw-.27+.12*sin(c.yaw)*(1-lift);
    // Keep the underside of the cube flush on the landing beat. Only
    // the hands and jaw move during the read and the actual spell.
    float.position.y=.89*(1-squash)+.808*(1-lift)+.086*wobble+1.29*toss;
    cube.scale.set(1+.1*squash,1-squash,1+.1*squash);
    cube.rotation.set(spin,.043*wobble,.116*wobble+.39*toss);
    // Only the airborne tumble needs both skulls submitted for drawing.
    hood.visible=toss>0||cos(spin)>0;
    reverse.visible=toss>0||cos(spin)<0;
    const eyes=toss>.08?'shock':charge>.3?'grit':cast>.18?'chuckle':recover&&p<.51?'dazed':'idle';
    front(eyes);back(eyes);
    backJaw.position.y=jaw.position.y=-.393-.039*Math.abs(sin(7*t))-.145*cast-.076*charge;
    const tuck=wind?ease(p/.105):lift;
    rags.visible=tuck<1;
    rags.position.y=.88*tuck;
    rags.rotation.x=.034*sin(5*t)+.075*m;
    if(element){
      rags.scale.y=(1-tuck)*(fiery?1+.081*sin(13*t)+.042*sin(24*t):1);
      rags.scale.x=rags.scale.z=1-tuck;
    }
    for(let i=0;i<2;i++){
      const d=sides[i],fist=hands[i];
      fist.position.set(d*(1.478+.39*toss+.187*charge-.075*cast),
        -.247+.118*sin(3.8*t+.824*d)+1.071*charge-.467*cast-.74*toss,.402+.35*cast);
      fist.rotation.set(-.254*charge+.293*cast,.73*(1+d),d*(.241+.594*charge-.379*cast));
    }
  };
}
