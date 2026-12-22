import * as T from 'three';
import {classic} from '../../core/palette.js';
import {PARADE} from '../../combat/fight.js';
import {ivory} from '../../core/valley.js';
import {
  PI,sin,cos,max,min,half,ease,beat,recoil,ink,ramp,shape,linkage
} from './builder.js';

const {red,blue,gold}=classic;

// Four permanently hollow cheek ports flank an exposed cube. Each is
// animated independently so the last launch is readable even in profile.
export function buildWalker(part,body,face,element){
  const lava=element==='lava';
  // Longer links keep a bent knee visible above the wider lava stance.
  const link=lava?1.158:.95;
  const hips=part(body,({drum,box})=>{
    drum(blue,0,0,0,.624,.69,.342,8,0,PI/8);
    drum(ink,0,.237,0,.389,.389,.162,6);
    box(blue,0,.78,-.27,lava?2.1:1.89,.523,.215);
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
      box(blue,0,0,0,lava?.417:.349,1,lava?.382:.334);
      const r=lava?.296:.256;
      drum(ink,0,-.5,0,r*.8,r*.8,lava?.47:.42,6,0,0,half);
      // Red caps bolt every knee, so four bends count at a glance.
      drum(red,0,.5,0,r*1.12,r*1.12,lava?.4:.34,6,0,0,half);
      drum(ink,0,.5,0,r*.6,r*.6,lava?.52:.48,6,0,0,half);
    });
    // A splayed boot, tapered shin and heavy knee make each of the
    // four weight transfers legible before the corresponding shot.
    const shin=part(body,({shell})=>shell(lava?[
      [-.46,.211,.202,blue],[-.092,.222,.219,blue],[.48,.143,.137,blue]
    ]:[
      [-.46,.145,.14,blue], [.214,.191,.183,blue], [.48,.161,.15,blue]
    ]));
    const foot=part(body,({shell,box})=>{
      shell([[0,.253,.448,ink,.088],[.094,.261,.447,ink,.088],
        [.165,.257,.414,blue,.079,lava?blue:gold],[.28,.206,.202,blue,-.014]]);
      box(ink,0,.283,0,.438,.146,.391);
    });
    if(lava)foot.scale.set(1.32,1.19,1.21);
    foot.name='walkerBoot'+i;
    const barrel=loaded=>({drum,add})=>{
      if(lava){
        // Stagger the lower pair toward the camera. Broad flared mouths
        // keep all four plugs legible even from high behind the Walker.
        const depth=i<2?.39:.75;
        add(new T.CylinderGeometry(.32,.29,.592,6,1,true),blue,0,0,-.944,half,0,PI/6);
        add(new T.CylinderGeometry(.29,.368,depth,6,1,true),red,0,0,-1.24-depth/2,half,0,PI/6);
        add(new T.CircleGeometry(.368,6),ink,0,0,-1.24-depth,0,PI);
        if(loaded)add(new T.CircleGeometry(.209,6),gold,0,0,-1.247-depth,0,PI);
      }else{
        drum(blue,0,0,-.954,.335,.335,.583,6,half,0,PI/6);
        drum(red,0,0,-1.311,.26,.26,.188,6,half,0,PI/6);
      }
      const lip=[[.296,-.702],[.296,0],[.184,0],[.184,-.121]].map(([x,y])=>new T.Vector2(x,y));
      add(new T.LatheGeometry(lip,6,PI/6),red,0,0,0,half);
      add(new T.CircleGeometry(.185,6),ink,0,0,-.121);
      // A live round shows as a hot disc right behind the lip.
      if(loaded&&!lava){
        add(new T.CircleGeometry(.183,6),gold,0,0,-.05,0,0,PI/6);
        add(new T.CircleGeometry(.1,6),ivory,0,0,-.043,0,0,PI/6);
      }
    };
    const port=part(hips,barrel(true));
    // Reuse the two spent shells. No per-frame geometry or extra draws.
    const loaded=port.geometry,empty=shape((lava?'lava/':'')+'walker/spent/'+f,barrel(false));
    port.name='walkerPort'+i;
    legs.push({i,d,f,thigh,shin,foot,port,loaded,empty});
  }
  const hip=new T.Vector3(),ankle=new T.Vector3(),knee=new T.Vector3();
  const between=linkage();
  return (t,k,p,m,_w,c)=>{
    const wind=k==='wind',strike=k==='strike',recover=k==='recover'||k==='stun';
    const sec=p*PARADE.duration;
    const shot=min(3,Math.floor(sec/PARADE.interval));
    const shotSide=shot%2?1:-1;
    const kick=strike?beat((sec-shot*PARADE.interval)/PARADE.interval,0,.21,.328,.91):0;
    const step=wind?PARADE.stamps.reduce((n,v)=>n+beat(p,v-.022,v+.019,v+.026,v+.099),0):0;
    const brace=wind?ease(p/.77):strike?1:recover?1-ease((p-.25)/.545):0;
    const fold=strike?ease((p-.675)/.325):recover?1-ease((p-.23)/.397):0;
    const wobble=recover?recoil(p,1.64):0;
    const gait=t*(lava?8.38:11.6);
    const strut=m*sin(gait)*(1-brace);
    const sway=sin(t*3.48)*(1-brace);
    const cock=wind?beat(p,.637,.764,.862,1):0;
    hips.position.set(.054*strut-.074*shotSide*kick+.154*wobble,
      1.54+.108*(1-brace)+.037*sway+.044*Math.abs(strut)-.152*step+.103*kick-.338*fold-.121*cock,
      -.195*kick-.101*cock+.134*fold);
    hips.rotation.set(-.063*(1-brace)-.192*kick+.111*fold+.16*wobble,
      .076*strut,.115*strut+.134*shotSide*kick-.174*fold+.137*wobble);
    if(lava){
      // Throw the weight onto the other three feet. Each port is back
      // over its original mark before the following shot leaves.
      hips.position.x+=.121*strut-.189*shotSide*kick;
      hips.position.y+=.105*Math.abs(strut)-.102*step+.116*kick-.141*cock;
      hips.position.z-=.107*kick;
      hips.rotation.z+=.091*strut+.121*shotSide*kick;
      hips.rotation.y+=.134*shotSide*kick;
    }
    // A knee goes. He drops on to that corner, the other three lock, he stares
    // at the traitor, then heaves himself level again.
    const bad=k==='buckle'?legs[c.extra.leg??0]:null;
    const give=bad?ease(p/.16)*(1-ease((p-.72)/.28)):0;
    const jolt=bad?recoil(ramp(p/.7),2.2)*ease(p/.06):0;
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
    act(bad&&give>.1?(p<.42?'shock':'grit'):fold>.3?'shock':recover&&p<.68?'dazed':strike?kick>.33?'chuckle':'manic':
      wind?p>.69?'angry':p>.4?'grit':'wink':'idle');
    for(const {i,d,f,thigh,shin,foot,port,loaded,empty} of legs){
      const land=PARADE.stamps[i];
      const up=wind?beat(p,max(0,land-.154),land-.046,land-.028,land):0;
      const planted=wind?ease((p-land+.105)/.105):brace;
      const fire=i===shot?kick:0;
      port.position.set(d*(.90+.119*up),i<2?1.07:.49,.82-.332*fire-.163*(1-brace)+.069*cock);
      port.rotation.set(-.148*up-.102*(1-brace),d*(.216*up+.099*(1-brace)),0);
      const walk=m*d*f*(1-brace),swing=sin(gait)*walk;
      const rise=max(0,walk*cos(gait))*(lava?.433:.258)
        +(lava?.739:.483)*up+(lava?.793:.421)*fire+.29*c.tuck;
      foot.position.set(d*(1.077-.107*f+.238*planted+.094*up+.162*fire),rise,
        f*(.89+.154*planted+.247*fire)+.287*swing);
      // A tube goes dark as its rocket leaves and reloads in stamping order.
      const lead=strike?i*PARADE.interval-sec:wind?i*PARADE.interval+(1-p)*PARADE.wind:1;
      port.geometry=(strike&&lead<=0||k==='recover'&&p<.36+i*.117)?empty:loaded;
      if(lava){
        // The matching tube snaps up before its shot.
        const aim=beat(-lead,-.22,-.085,-.058,0);
        foot.position.x+=d*(.094+.206*fire);
        foot.position.z+=f*(.129-.49*fire)+.144*swing;
        port.position.x+=d*(.189*(1-brace)+.209*fire+.092*aim);
        port.position.z-=.216*fire;
        port.rotation.x+=(i<2?.223:.097)+.113*aim;
        port.rotation.y-=d*(.124+.19*(1-brace)+.214*up+.179*fire);
      }
      if(bad){
        // The bad foot skates out from under him. The rest stay nailed down.
        const own=bad.i===i?give:0;
        foot.position.x+=d*.3*own;foot.position.z+=f*.24*own;
      }
      foot.rotation.set(-.26*rise,-.053*d+d*(f>0?.59:2.54),.257*d*rise,'YXZ');
      // Solve a two-link knee in its radial plane. Planting another
      // foot or lifting a cheek never drags the other toes along.
      hip.set(.459*d,0,.329*f).applyQuaternion(hips.quaternion).add(hips.position);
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
