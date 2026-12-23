import * as T from 'three';
import {blue,gold,ivory,red} from '../../core/palette.js';
import {ease,clamp01} from '../../core/math.js';
import {STAMPS} from '../../game/foes/walker.js';
import {registerMask} from '../faces.js';
import {ink,shape,linkage} from '../kit/builder.js';
import {PI,sin,cos,max,min,abs,half,beat,recoil,knock,now,span} from '../kit/curves.js';
import {air,back,gloat,jab,stamp} from '../kit/acts.js';
import {feel} from '../kit/feel.js';

registerMask('walker',{ // A second row of deep cuts opens into a big laugh
  eyes:['dart','wedge'],tense:['low','blade'],gasp:2,
  teeth:[-43,-5,-25,-18,-17,-10,-9,-18,0,-9,9,-18,17,-10,25,-18,43,-5,25,-38,17,-29,8,-38,0,-30,-9,-38,-17,-29,-25,-38]
});

// Seconds, for the picture alone: from the first stamp to the last, all four
// rockets, and from one to the next.
const WIND=1.48,VOLLEY=1.72,SHOT=.27;

// Up and down with every foot.
function thump(p){
  let sum=0;
  for(const v of STAMPS)sum+=beat(p,v-.022,v+.019,v+.026,v+.099);
  return sum;
}

// Four permanently hollow cheek ports flank an exposed cube. Each is
// animated independently so the last launch is readable even in profile.
export function buildWalker(part,body,face){
  const link=.95;
  const hips=part(body,({drum,box})=>{
    drum(blue,0,0,0,.624,.69,.342,8,0,PI/8);
    drum(ink,0,.237,0,.389,.389,.162,6);
    box(blue,0,.78,-.27,1.89,.523,.215);
  });
  hips.name='walkerHips';
  // The elite cut: chamfered corners, an ink gasket and a riveted hatch,
  // which is most of what the gameplay camera sees of him.
  const head=part(hips,({box,poly})=>{
    const cut=(r,c)=>[-r+c,-r,r-c,-r,r,-r+c,r,r-c,r-c,r,-r+c,r,-r,r-c,-r,-r+c];
    poly(gold,cut(.6,.13),-.595,1.19);
    poly(ink,cut(.63,.14),-.4,.12);
    box(ink,0,.6,.06,.76,.07,.62);
    box(red,0,.64,.06,.62,.12,.48);
    box(ink,0,.71,.06,.34,.05,.1);
  },0,.78,0);
  const act=face(head,1.197,.604);
  const legs=[];
  for(let i=0;i<4;i++){
    const d=i%2?1:-1,f=i<2?-1:1;
    const thigh=part(body,({box,drum})=>{
      box(blue,0,0,0,.349,1,.334);
      const r=.256;
      drum(ink,0,-.5,0,r*.8,r*.8,.42,6,0,0,half);
      // Red caps bolt every knee, so four bends count at a glance.
      drum(red,0,.5,0,r*1.12,r*1.12,.34,6,0,0,half);
      drum(ink,0,.5,0,r*.6,r*.6,.48,6,0,0,half);
    });
    // A splayed boot, tapered shin and heavy knee make each of the
    // four weight transfers legible before the corresponding shot.
    const shin=part(body,({shell})=>shell([
      [-.46,.145,.14,blue], [.214,.191,.183,blue], [.48,.161,.15,blue]
    ]));
    const foot=part(body,({shell,box})=>{
      shell([[0,.253,.448,ink,.088],[.094,.261,.447,ink,.088],
        [.165,.257,.414,blue,.079,gold],[.28,.206,.202,blue,-.014]]);
      box(ink,0,.283,0,.438,.146,.391);
    });
    foot.name='walkerBoot'+i;
    const barrel=loaded=>({drum,add})=>{
      drum(blue,0,0,-.954,.335,.335,.583,6,half,0,PI/6);
      drum(red,0,0,-1.311,.26,.26,.188,6,half,0,PI/6);
      const lip=[[.296,-.702],[.296,0],[.184,0],[.184,-.121]].map(([x,y])=>new T.Vector2(x,y));
      add(new T.LatheGeometry(lip,6,PI/6),red,0,0,0,half);
      add(new T.CircleGeometry(.185,6),ink,0,0,-.121);
      // A live round shows as a hot disc right behind the lip.
      if(loaded){
        add(new T.CircleGeometry(.183,6),gold,0,0,-.05,0,0,PI/6);
        add(new T.CircleGeometry(.1,6),ivory,0,0,-.043,0,0,PI/6);
      }
    };
    const port=part(hips,barrel(true));
    // Reuse the two spent shells. No per-frame geometry or extra draws.
    const loaded=port.geometry,empty=shape('walker/spent/'+f,barrel(false));
    port.name='walkerPort'+i;
    legs.push({i,d,f,thigh,shin,foot,port,loaded,empty});
  }
  const hip=new T.Vector3(),ankle=new T.Vector3(),knee=new T.Vector3();
  const between=linkage();
  // What the feet and the barrels do for fun: which foot is up, how far, how
  // hard he puffs, and whether all four leave the floor.
  let fun,kickFoot,ahead,high,puff,all,trot;

  function laugh(t,f){
    // Four barrels guffaw in turn while a front foot does the pointing.
    hips.position.y+=.12*f.ha-.1;hips.rotation.x+=-.13*f.back+.1*(1-f.back);head.rotation.x-=.28*f.back;head.rotation.z+=.1*sin(t*3.7);
    puff=1;kickFoot=3;high=.86+.12*f.ha;ahead=.62;
  }

  function collapse(p){
    // One knee, the other three, and then the rest of him.
    const sink=ease(p/.16)*.24+ease((p-.2)/.16)*.3+ease((p-.42)/.2)*.4,rock=recoil(clamp01((p-.55)/.45),2);
    hips.position.y-=sink-.07*rock;hips.rotation.z=.26*ease(p/.16)*(1-ease((p-.2)/.2))+.09*rock;
    hips.rotation.x=.2*ease((p-.4)/.2);head.rotation.set(.16*sin(p*13),1.1*sin(p*11)*(1-p),.3*ease((p-.5)/.3));
  }

  function play(what,p){
    if(what==='march'){trot=1;hips.position.y+=.07*Math.abs(cos(p*2*PI));hips.rotation.x-=.1;hips.rotation.z+=.07*sin(p*2*PI);head.rotation.x-=.16;fun='smug';}
    else if(what==='bounce'){
      const up=air(p),land=knock(p,.5,.16);
      all=.75*up;hips.position.y+=.75*up-.42*land;hips.rotation.x-=.08*up;fun=gloat(p,land);
    }else{
      const lean=back(p),out=jab(p);
      kickFoot=3;high=.42+.1*lean;ahead=-.2*lean+.75*out;hips.rotation.y-=.1*out;hips.position.z+=.1*out-.06*lean;head.rotation.x+=.14;
      fun=out>.3?'haha':'smug';
    }
  }

  function fidget(t){
    // Drums a foot, then clears all four throats.
    const drum=now(t,8.4,2.2,1),cough=now(t,8.4,1.6,5);
    if(drum>=0){kickFoot=2;high=.16*Math.abs(sin(drum*30))*span(drum,.05,.95);head.rotation.y+=.35*span(drum,.1,.9);fun='smug';}
    else if(cough>=0){puff=1.4*span(cough,.15,.8);hips.position.y-=.1*span(cough,.1,.8);fun=cough>.12&&cough<.8?'stun':'idle';}
  }

  return (t,k,p,m,_w,c)=>{
    const wind=k==='wind',strike=k==='strike',recover=k==='recover'||k==='stun';
    const sec=p*VOLLEY;
    const shot=min(3,Math.floor(sec/SHOT));
    const shotSide=shot%2?1:-1;
    const kick=strike?beat((sec-shot*SHOT)/SHOT,0,.21,.328,.91):0;
    const step=wind?thump(p):0;
    const brace=wind?ease(p/.77):strike?1:recover?1-ease((p-.25)/.545):0;
    const fold=strike?ease((p-.675)/.325):recover?1-ease((p-.23)/.397):0;
    const wobble=recover?recoil(p,1.64):0;
    const gait=t*11.6;
    const strut=m*sin(gait)*(1-brace);
    const sway=sin(t*3.48)*(1-brace);
    const cock=wind?beat(p,.637,.764,.862,1):0;
    hips.position.set(.054*strut-.074*shotSide*kick+.154*wobble,
      1.54+.108*(1-brace)+.037*sway+.044*abs(strut)-.152*step+.103*kick-.338*fold-.121*cock,
      -.195*kick-.101*cock+.134*fold);
    hips.rotation.set(-.063*(1-brace)-.192*kick+.111*fold+.16*wobble,
      .076*strut,.115*strut+.134*shotSide*kick-.174*fold+.137*wobble);
    // A knee goes. He drops on to that corner, the other three lock, he stares
    // at the traitor, then heaves himself level again.
    const bad=k==='buckle'?legs[c.extra.leg??0]:null;
    const give=bad?ease(p/.16)*(1-ease((p-.72)/.28)):0;
    const jolt=bad?recoil(clamp01(p/.7),2.2)*ease(p/.06):0;
    if(bad){
      hips.position.x+=bad.d*(.34*give+.08*jolt);
      hips.position.z+=bad.f*(.26*give+.05*jolt);
      hips.position.y-=.52*give+.12*jolt;
      hips.rotation.x+=bad.f*(.3*give+.09*jolt);
      hips.rotation.z-=bad.d*(.36*give+.1*jolt);
    }
    head.rotation.set(-.187-.156*kick-.059*fold,-.307*sin(c.yaw),.082*sway+.194*shotSide*kick+.222*wobble);
    head.position.y=.78+.079*kick+.072*step;
    if(bad){
      head.rotation.x+=.2*give;
      head.rotation.y+=bad.d*(bad.f>0?.4:.75)*give;
      head.rotation.z+=bad.d*.16*give+.1*jolt;
    }
    const f=feel(t,k,p,c,7.5);
    fun=f.mood;kickFoot=-1;puff=ahead=high=all=trot=0;
    if(f.on){
      laugh(t,f);
    }else if(k==='die'){
      collapse(p);
    }else if(k==='act'){
      play(c.extra.act,p);
    }else if(f.mood){
      hips.position.y+=f.hop*.8-1.1*f.squash;hips.rotation.x+=f.lean*.6;hips.rotation.z+=f.roll*.6;head.rotation.y+=f.look;
      if(k==='fume'){kickFoot=2;high=.4*stamp(p);}
    }else if(k==='idle'&&c.extra.calm){
      fidget(t);
    }
    act(fun||(bad&&give>.1?(p<.42?'shock':'grit'):fold>.3?'shock':recover&&p<.68?'dazed':strike?kick>.33?'chuckle':'manic':
      wind?p>.69?'angry':p>.4?'grit':'wink':'idle'));
    for(const {i,d,f:front,thigh,shin,foot,port,loaded,empty} of legs){
      const land=STAMPS[i];
      const up=wind?beat(p,max(0,land-.154),land-.046,land-.028,land):0;
      const planted=wind?ease((p-land+.105)/.105):brace;
      const fire=i===shot?kick:0;
      port.position.set(d*(.90+.119*up),i<2?1.07:.49,.82-.332*fire-.163*(1-brace)+.069*cock);
      port.rotation.set(-.148*up-.102*(1-brace),d*(.216*up+.099*(1-brace)),0);
      const sag=k==='die'?ease((p-.1*i)/.3):0,toot=puff*max(0,sin(t*15-i*1.5));
      port.position.z+=.16*toot;port.scale.setScalar(1+.14*toot);port.rotation.x+=.55*sag;
      const walk=m*d*front*(1-brace),swing=sin(gait)*walk;
      const rise=max(0,walk*cos(gait))*.258
        +.483*up+.421*fire;
      foot.position.set(d*(1.077-.107*front+.238*planted+.094*up+.162*fire),rise,
        front*(.89+.154*planted+.247*fire)+.287*swing);
      if(trot){
        const s=p*2*PI+(d*front>0?0:PI);
        foot.position.y+=.3*max(0,sin(s));foot.position.z+=.32*cos(s);
      }
      foot.position.y+=all+(i===kickFoot?high:0);
      if(i===kickFoot)foot.position.z+=ahead;
      if(k==='die')foot.position.x+=d*.42*sag;
      // A tube goes dark as its rocket leaves and reloads in stamping order.
      const lead=strike?i*SHOT-sec:wind?i*SHOT+(1-p)*WIND:1;
      port.geometry=(strike&&lead<=0||k==='recover'&&p<.36+i*.117)?empty:loaded;
      if(bad){
        // The bad foot skates out from under him. The rest stay nailed down.
        const own=bad.i===i?give:0;
        foot.position.x+=d*.3*own;foot.position.z+=front*.24*own;
      }
      foot.rotation.set(-.26*rise,-.053*d+d*(front>0?.59:2.54),.257*d*rise,'YXZ');
      // Solve a two-link knee in its radial plane. Planting another
      // foot or lifting a cheek never drags the other toes along.
      hip.set(.459*d,0,.329*front).applyQuaternion(hips.quaternion).add(hips.position);
      ankle.set(0,.165,0).applyQuaternion(foot.quaternion).add(foot.position);
      const x=ankle.x-hip.x,y=ankle.y-hip.y,z=ankle.z-hip.z;
      const r=Math.hypot(x,z),dist=Math.hypot(r,y);
      const out=Math.sqrt(max(0,link**2-dist**2/4))/dist;
      knee.lerpVectors(hip,ankle,.5);
      knee.x-=y*x/r*out;knee.z-=y*z/r*out;knee.y+=r*out;
      between(thigh,hip,knee);
      between(shin,knee,ankle);
    }
  };
}
