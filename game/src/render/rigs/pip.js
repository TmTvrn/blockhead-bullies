// Pip, the outlaw: a black ball in a pink bandana, one blade of cloth flying
// from the knot, and two fists that go wherever they like. The bandana's top
// edge is his brow. The camera lives behind him, so the blade has to say the
// same thing from the back.
import * as T from 'three';
import {clamp01,clampSym,ease,mix,wrapAngle} from '../../core/math.js';
import {weld} from '../weld.js';
import {beat} from './builder.js';
import {SHAPES,bodyShape,bootShape,headShape,knotShape,legShape,look,mittShape,tieShape} from './pip/parts.js';
import {makeSoft,moods} from './pip/soft.js';
import {MOODS} from './pip/moods.js';

const {PI,sin,cos,abs,max,min,hypot,sqrt,exp,atan2,floor}=Math, sides=[-1,1];

export {look};
// He takes the crown on his head this long after `win` begins.
export const CROWN_AT=1.4;
// How long the bandana stays out of his face for a friend.
const JOY=1.2;

// Conventions the sim relies on: mitt.pitch > 0 aims up, mitt.big is 0..1 (or a
// boolean), and pip.head is where a crown band about .42 m across comes to rest.
const KEYS=('px py pz rx ry rz pivot lean roll twist sq hx hy hz hup stick mp '+
  'lid slope gx gy pupil smirk brow mask bel baz bhook bess bcoil blimp stream front long wink blink happy strain shock dizzy').split(' ');
for(const i of [0,1])for(const k of ['fx','fy','fz','fp','fr','mx','my','mz','ma','mb','mc','ms','fist','grip','flat','up'])KEYS.push(k+i);
const TURNS=new Set(['rx','ry','ma0','mb0','mc0','ma1','mb1','mc1']);
const UP=new T.Vector3(0,1,0),DOWN=new T.Vector3(0,-1,0),REAR=new T.Vector3(0,0,-1);

// Every Pip is cut from the same cloth: shapes are baked once and outlive him.
const baked=new Map();
function shared(key,L,shape){
  if(!baked.has(L))baked.set(L,{});
  const set=baked.get(L);
  if(!set[key]){set[key]=shape();set[key].userData.shared=true;}
  return set[key];
}

export function makePip(L=look){
  const root=new T.Group(),all=new T.Group();root.name='pip';root.add(all);
  const paint=new T.MeshLambertMaterial({vertexColors:true,emissive:0x100e18});
  const skin=paint.clone();skin.emissive.set(0x26263a);
  const cloth=paint.clone();cloth.emissive.set(0x3a0822);cloth.side=T.DoubleSide;
  const mesh=(parent,g,m,name)=>{const o=new T.Mesh(g,m);o.castShadow=true;o.name=name;parent.add(o);return o;};

  // body: where he stands. pose: the whole of him tips about a pivot.
  // trunk: ball, head and knot lean and squash above planted boots.
  const body=new T.Group(),pose=new T.Group(),trunk=new T.Group(),skull=new T.Group(),head=new T.Group();
  all.add(body);body.add(pose);pose.add(trunk);trunk.add(skull);skull.add(head);
  pose.rotation.order='XZY';skull.rotation.order='YXZ';
  head.position.y=L.head*.86;
  mesh(trunk,shared('body',L,()=>bodyShape(L)),paint,'body');
  mesh(skull,shared('head',L,()=>headShape(L)),paint,'head');
  const knot=mesh(skull,shared('knot',L,knotShape),paint,'knot');knot.position.set(...L.knot);
  const boot=shared('boot',L,bootShape),boots=sides.map(d=>{const b=mesh(pose,boot,paint,d<0?'bootL':'bootR');b.rotation.order='YXZ';return b;});
  const leg=shared('leg',L,legShape),legs=sides.map(d=>mesh(pose,leg,paint,d<0?'legL':'legR'));
  const mitts=sides.map(d=>{const m=mesh(all,shared('mitt'+d,L,()=>mittShape(d)),skin,d<0?'mittL':'mittR');m.frustumCulled=false;m.updateMorphTargets();return m;});
  const ties=sides.map((d,i)=>{const t=mesh(mitts[i],shared('tie'+d,L,()=>tieShape(d)),paint,d<0?'tieL':'tieR');t.position.set(d*.09,.13,-.13);return t;});
  const soft=makeSoft(L),rag=mesh(all,soft.geometry,cloth,'soft');rag.frustumCulled=false;
  // Ball, head, knot, boots, legs and ties reach the screen in one draw.
  const whole=weld(all,paint);whole.body.frustumCulled=false;whole.body.castShadow=true;

  // --- state that outlives a frame
  const P={},was={},off={};for(const k of KEYS)P[k]=was[k]=off[k]=0;
  const hold=sides.map(()=>({p:new T.Vector3(),q:new T.Quaternion(),op:new T.Vector3(),oq:new T.Quaternion(),since:9,span:.08,phase:'',swell:0,sv:0,last:new T.Vector3(),drift:new T.Vector3()}));
  const sp={x:0,y:0,z:0,ax:0,ay:0,az:0};       // sprung copy of his velocity
  const nod={x:0,z:0,vx:0,vz:0};               // sprung head
  let clock=0,stride=0,pace=0,held=false,since=9,state='',yaw=0,yawOff=0,rate=0,impact=0,falling=0,first=true,lx=0,ly=0,lz=0,joy=99,still=null,sore=false,rolls=true;
  let look0=0;                                 // where the camera is, south unless told
  let lastLand=0;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();

  // --- layering helpers. Each blends the pose so far towards a new one.
  const to=(k,x,w)=>{P[k]+=(x-P[k])*w;};
  const boot1=(i,w,x,y,z,p=0,r=0)=>{to('fx'+i,x,w);to('fy'+i,y,w);to('fz'+i,z,w);to('fp'+i,p,w);to('fr'+i,r,w);};
  const mitt1=(i,w,x,y,z,pa=.6,pb=0,pc=.25)=>{to('mx'+i,x,w);to('my'+i,y,w);to('mz'+i,z,w);to('ma'+i,pa,w);to('mb'+i,pb,w);to('mc'+i,pc,w);};
  const both=(fn,...r)=>{fn(0,...r);fn(1,...r);};
  const fingers=(i,w,id)=>{for(const k of ['fist','grip','flat','up'])to(k+i,k===id?1:0,w);};
  const mood=(id,w=1)=>{for(const m of moods)to(m,m===id?1:0,w);};
  const R=L.reach;

  function act(h,hs,reduce){
    for(const k of KEYS)P[k]=0;
    const t=h.age,s=h.state,run=pace,T0=clock;
    const sy=sin(yaw),cy=cos(yaw);
    const lf=(h.vx-sp.x)*sy+(h.vz-sp.z)*cy,ls=(h.vx-sp.x)*cy-(h.vz-sp.z)*sy;
    const vf=h.vx*sy+h.vz*cy,big=clamp01(max(hold[0].swell,hold[1].swell));
    const wave=sin(T0*2.7),late=sin(T0*2.7-.9);
    // An actor's trick: seen from the side he turns his eyes a little to the lens.
    const side=sin(look0-yaw),cheat=Math.sign(side)*ease((abs(side)-.25)/.5);
    P.pivot=.5;P.bel=1.02;P.baz=.98;P.bhook=.6;P.bess=.22;P.lid=.04;
    // Base: at ease. Breath rises through the bell, then the head, then hands.
    P.sq=.016*wave;P.hup=.008*late;
    for(const i of [0,1]){
      const f=sin(T0*2.7-1.3-.7*i);
      mitt1(i,1,R,.63+.035*f,.06+.012*late,1.28+.07*f,.1,.22);
      boot1(i,1,.155,0,.03,0,.2);
      P['ms'+i]=1;
    }
    // Blink on a loose rhythm: usually one, sometimes two.
    const beatNo=floor(T0/2.9),bt=T0-beatNo*2.9-.7*abs(sin(beatNo*12.9)),bl=x=>x>0&&x<.13?sin(PI*x/.13):0;
    let blink=still?0:max(bl(bt),beatNo%3===1?bl(bt-.21):0);

    if(s==='ground'){
      const idle=1-run;
      const calm=clamp01(1-run*8)*ease((h.land-.35)/.4)*ease((h.clap-.6)/.5)*ease((min(h.punch[0],h.punch[1])-.6)/.5)*(1-big);
      if(calm>0&&!h.carry){
        // At ease, never at rest. Weight on one leg, chin up, hands with
        // nothing to hit.
        const w=ease(t/.6)*calm,sway=sin(T0*.9),u=t%17;
        P.roll+=.045*sway*w;P.px+=.018*sway*w;P.hz-=.05*sway*w;P.hx-=.05*w;P.bhook+=.25*sway*w;
        boot1(1,.8*w,.2,0,.1,0,.5);
        // A look back at whoever holds the controller. One lid drops.
        const peek=beat(u,2.4,2.62,3.7,3.95),back=clampSym(wrapAngle(look0-yaw),2.2),way=Math.sign(back||1);
        P.hy+=back*.8*peek*w;P.twist+=back*.2*peek*w;P.hx-=.12*peek*w;P.hz-=.12*way*peek*w;
        P.smirk=way*beat(u,2.8,2.9,3.5,3.62)*w;P.hx+=.2*beat(u,3.0,3.12,3.16,3.36)*w;
        P.bel+=.3*beat(u,3.5,3.62,3.7,4.1)*w;P.baz-=.7*way*beat(u,2.4,2.7,3.6,4.1)*w;
        // Rolls a fist at the wrist, twice round, and watches it.
        {const f=u-5.2,k=beat(f,0,.2,1.35,1.6)*w;
          if(k>0){mitt1(1,k,.62,.92,.42,-.5+.3*sin(f*9.5),.25,.3+.45*cos(f*9.5));fingers(1,k,'fist');P.hy+=.35*k;P.hx+=.1*k;P.twist+=.1*k;}}
        // Cracks his knuckles: palm over fist, neck to the left, to the right.
        {const f=u-8.6,k=beat(f,0,.22,1.35,1.6)*w,squeeze=beat(f,.35,.42,.5,.62)+beat(f,.85,.92,1,1.15);
          if(k>0){mitt1(0,k,.2-.03*squeeze,.72,.6,-.25,-1.2,.2);mitt1(1,k,.2-.05*squeeze,.72,.6,-.4,-.9,.9);fingers(0,k,'fist');fingers(1,k,'grip');
            P.hz+=k*(.24*beat(f,.3,.42,.6,.78)-.24*beat(f,.78,.92,1.1,1.3));P.sq-=.05*squeeze;P.lid+=.12*k;P.bel-=.25*squeeze;}}
        // Tugs the knot tight behind his head. The blade snaps to attention.
        {const f=u-12.4,k=beat(f,0,.24,1.05,1.35)*w,pull=beat(f,.34,.42,.46,.62)+beat(f,.68,.76,.8,1);
          if(k>0){both(mitt1,k,.2+.13*pull,1.03+.03*pull,-.62,-.2,-2.5,.3);both(fingers,k,'grip');
            P.hx+=.22*k-.1*pull;P.bel+=.35*pull;P.bhook-=.5*pull;P.lid+=.1*k;P.brow+=.5*pull;}}
      }
      if(run>0){
        const w=run,ph=stride,sn=sin(ph),bob=abs(cos(ph));
        // Contact squashes, the pass between steps floats.
        P.py+=(.035+.085*(1-bob**1.6))*w;P.sq+=(.06-.115*bob**3)*w;
        P.lean+=.2*w;P.roll+=.085*sn*w;P.twist+=.17*sn*w;
        P.hx-=.1*w;P.hy-=.15*sn*w;P.hz-=.07*sn*w;P.hup+=.018*cos(2*ph+.7)*w;
        for(const i of [0,1]){
          const k=ph+(i?PI:0),swing=cos(k),lift=max(0,-sin(k));
          boot1(i,w,.135,.21*lift,.33*swing-.04,-.4*swing*(1-lift)+lift*(.6-.6*swing),.1);
          // Counter-swing in an arc: up and in at the front, low and wide behind.
          const g=-cos(k-.35);
          mitt1(i,w,R-.05-.07*g,.62+.16*g*g+.09*g,.03+.35*g,.85-.7*g,.25+.25*g,.62);
          fingers(i,.72*w,'fist');
        }
        to('slope',-.35,.6*w);to('lid',.1,w);
        // Flat out the blade lies on the wind, off to one side so it draws a
        // slash across the picture and never hides his feet.
        P.stream+=.92*w;P.hy+=.34*cheat*w;P.brow+=.25*w;
      }
      // Speed changes throw his weight about.
      const push=clampSym(lf*.075,.42);
      P.lean+=push;P.roll+=clampSym(ls*-.055,.3)*(1-.2*idle);
      const skid=clamp01((-lf-.8)/1.5)*clamp01(vf/2);
      if(skid>0){
        boot1(0,skid,.2,.02,.3,-.5,.25);boot1(1,skid,.18,0,.16,-.3,.25);
        P.lean-=.16*skid;P.py-=.05*skid;P.hx+=.2*skid;
        both(mitt1,.85*skid,R+.12,.86,.24,-.55,0,.3);both(fingers,skid,'flat');to('slope',-.6,skid);to('lid',.2,skid);P.bel+=.5*skid;P.baz-=.5*skid;
      }
      // Down at more than running speed: one knee deep, one fist ploughing the
      // floor, and out of it at a run.
      const fast=clamp01((vf-7.8)/4)*(h.carry?0:1),slide=beat(h.land,-.02,.05,.2,.46)*fast;
      if(slide>0){
        P.py-=.15*slide;P.lean+=.3*slide;P.sq-=.06*slide;P.hx-=.42*slide;P.roll-=.1*slide;
        boot1(0,slide,.26,0,-.34,.6,.2);boot1(1,slide,.18,0,.36,-.12,.2);
        mitt1(0,slide,.66,.17,.2,.35,.2,.1);fingers(0,slide,'fist');mitt1(1,slide,.86,.95,-.42,-.5,-.3,.6);fingers(1,slide,'flat');
        to('slope',-.7,slide);to('lid',.18,slide);P.brow+=.5*slide;
      }
      // Lean into a turn, head first.
      const turn=clampSym(rate,9);
      P.roll+=-.024*turn*run;P.hy+=.05*turn;P.twist+=.018*turn;
    }

    if(s==='air'||s==='hoist'){
      const rise=clamp01(h.vy/8),fall=clamp01((-h.vy-1)/9),apex=(1-rise)*(1-fall),n=h.air;
      const pop=beat(n,-.01,.05,.09,.34)*clamp01(h.vy/4);
      P.sq+=.2*pop+.07*rise-.035*apex+.075*fall;
      P.lean+=.1*run*rise-.08*fall+clampSym(vf*.012,.14);
      // Takeoff: boots trail, mittens whip up. Apex: everything floats up and
      // tucks. Fall: mittens high, boots paddling for the floor.
      boot1(0,1,.125,.02+.13*apex-.02*rise,-.11*rise+.13*apex,.75*rise-.25*apex,.12);
      boot1(1,1,.125,-.0+.2*apex+.05*rise,.1*rise+.02*apex,.2*rise+.3*apex,.12);
      both(mitt1,1,R-.03+.07*apex,.62+.26*pop+.13*rise+.24*apex,.06-.05*rise,.75-1.05*apex,0,.4);
      if(fall>0){
        const k=sin(T0*21)*.09*fall;
        boot1(0,fall,.14,-.03+k,.05-k,.5+2*k,.15);boot1(1,fall,.14,-.03-k,.05+k,.5-2*k,.15);
        const flap=sin(T0*17)*.05;
        mitt1(0,fall,R+.12,1.3+flap,-.05,-1.05-flap*2,-.35,.5);mitt1(1,fall,R+.12,1.3-flap,-.05,-1.05+flap*2,-.35,.5);
        both(fingers,fall,'flat');
        P.hx+=.2*fall;P.hup+=.03*fall;P.gy-=.022*fall;P.pupil+=.25*fall;
      }
      P.hx-=.16*rise;P.gy+=.016*rise;P.hup+=.02*apex;
      P.bel+=-.5*rise+.2*apex+.35*fall;P.baz-=.3*fall;P.bhook-=.3*rise;
      both(fingers,.6*rise*(1-fall),'fist');
      if(n<.3)blink=0;
      // Thrown by his own hands: crouch on the palms, then unwind like a top.
      const u=h.handup;
      if(u<.7){
        const sit=beat(u,-.02,.045,.075,.14),go=beat(u,.08,.16,.2,.5);
        P.sq+=-.3*sit+.24*go;P.py-=.05*sit;
        boot1(0,max(sit,go*.8),.13,0,.05*sit,.1*go,.1);boot1(1,max(sit,go*.8),.13,0,.05*sit,.35*go,.1);
        P.hx+=.2*sit-.35*go;to('strain',1,sit);to('slope',-.7,go);P.bcoil+=.5*sit;P.stream=.9*go;
        if(!reduce&&u>.09)P.ry+=2*PI*(1-ease((u-.09)/.46));
        both(mitt1,.8*go,R+.1,.4,-.05,1.35,-.1,.2);both(fingers,.9*go,'flat');
      }
    }

    if(s==='hoist'){
      // Haul, tuck the knees over the lip, stand.
      const pull=beat(t,-.02,.07,.13,.3),tuck=beat(t,.1,.2,.26,.42);
      P.sq=.17*pull-.2*tuck;P.lean=.12*pull+.42*tuck;P.hx=-.3*pull-.2*tuck;
      boot1(0,1,.15,.04+.3*tuck,.3*tuck-.1*pull,-.3*tuck+.6*pull,.15);boot1(1,1,.15,.18*tuck,.08*tuck-.05*pull,.5*pull,.15);
      both(mitt1,1,.5,mix(1.1,.32,ease(t/.2)),.42-.2*ease((t-.2)/.2),.2,.1,.1);both(fingers,1,'flat');
      mood('strain',pull);to('slope',-.4,1);to('lid',.1,1);
    }

    if(s==='hang'||s==='ride'){
      // Hung from the mittens: the bell swings like the clapper it nearly is.
      const kick=s==='hang'?max(1-ease((t-.35)/.4),beat(t%4,2.6,2.7,3.1,3.3)):.35,k=sin(T0*24)*kick;
      P.pivot=1.35;P.rx=clampSym(lf*.09+vf*.035*(s==='ride'),.75)+.06*sin(T0*2.3)+.3*exp(-3.2*t)*sin(8*t);
      P.rz=clampSym(ls*-.08,.5)+.05*sin(T0*1.7);
      P.sq=.09+.06*exp(-7*t)*cos(16*t);
      boot1(0,1,.12,-.05+.1*max(0,k),.03+.13*k,.55+.5*k,.1);boot1(1,1,.12,-.05+.1*max(0,-k),.03-.13*k,.55-.5*k,.1);
      P.hx=-.42;P.hup=-.01;P.gy=.022;P.bel=-.5+.5*exp(-5*t);P.bhook=.9;P.baz=.45;
      to('slope',.3*kick,1);to('pupil',.2*kick,1);
      if(s==='ride'){P.hx=-.18;P.hy=.25*sin(T0*1.3);P.bel=.35;to('slope',.1,1);P.smirk=ease((t-.45)/.15);P.brow=-.3;}
    }

    if(s==='zip'||s==='fly'){
      // His long axis follows the flight, so he is an arrow and never a chair.
      const sp3=hypot(h.vx,h.vz),dive=atan2(max(sp3,.01),h.vy);
      P.pivot=.75;
      P.rx=min(dive,1.75)*ease(t/.13+.12);
      P.sq=.13+.15*beat(t,-.01,.05,.1,.3);P.mp=1;
      
      // Neck back first, then round to the lens, so his eyes stay level. With
      // the lens behind him he looks over his shoulder once: did you see that?
      const boast=s==='fly'?beat(t,.5,.64,1,1.16)*ease((-cos(look0-yaw)-.1)/.5):0;
      e.set(-mix(1.02,1.32,abs(cheat))*sin(min(dive,PI/2)),mix(cheat*min(1.4,.63*abs(wrapAngle(look0-yaw))),clampSym(wrapAngle(look0-yaw),2.3),boast),0,'XYZ');q.setFromEuler(e);e.setFromQuaternion(q,'YXZ');
      P.hx=e.x;P.hy=e.y;P.hz=e.z;P.hup=.02;P.stream=ease(t/.06);
      const k=sin(T0*26);
      boot1(0,1,.1,-.06,-.02+.07*k,1.05+.3*k,.05);boot1(1,1,.1,-.06,-.02-.07*k,1.05-.3*k,.05);
      if(s==='zip'){
        P.rz=.06*sin(T0*19);to('slope',-.6,1);to('lid',.06,1);P.brow+=.4;
        const g=h.zip?.grip;
        if(g?.kind==='foe'){
          // After his own fist, and over the top of it: boots first.
          const near=1-clamp01((hypot(g.x-h.x,g.y-h.y-.9,g.z-h.z)-.8)/2.6),k2=ease(near);
          P.rx+=PI*k2*(reduce?.6:1);P.hx=mix(P.hx,.5,k2);P.sq-=.1*k2;to('lid',.2,k2);
          boot1(0,k2,.12,.0,.02,.2,.05);boot1(1,k2,.12,-.02,.05,.1,.05);
        }
        both(mitt1,1,.3,1.9,.05,-1.4,0,.2);both(fingers,1,'grip');
      }else{
        // Superhero: one fist leads, the other a hand behind it.
        mitt1(0,1,.33,2.02,.1,-1.5,.05,.3);mitt1(1,1,.36,1.72,.1,-1.5,.05,.3);both(fingers,1,'fist');
        // One roll for a camera behind him. From the side it would only hide his
        // face, and that is where the great moments are filmed from.
        if(t<.05)rolls=!reduce&&abs(cheat)<.5;
        if(rolls)P.ry=2*PI*(1-ease(t/.5));
        to('slope',-.55,1);to('lid',.12,1);P.smirk=boast;
      }
    }

    if(s==='swing'){
      // The whole of him hangs in line with his arms and kicks the swing on.
      const g=h.swing,face=cos(wrapAngle(atan2(g?.dx??sy,g?.dz??cy)-yaw)),an=(g?.a??0)*face,go=clampSym((g?.w??0)*face*.32,1);
      const front=max(0,go),rear=max(0,-go),in_=ease(t/.12);
      P.pivot=1.3;P.rx=-(an+.28*go)*in_;P.sq=.13+.05*abs(go)+.1*exp(-7*t)*cos(15*t);P.lean=-.1*go;
      P.hx=.2*go-.12;P.gy=.012;P.hup=.02;
      // Boots lead on the way out and trail on the way back.
      boot1(0,1,.12,.02+.16*front,-.03+.36*front-.2*rear,-.75*front+.8*rear,.08);boot1(1,1,.12,-.04+.1*front,-.05+.26*front-.3*rear,-.55*front+.95*rear,.08);
      both(mitt1,1,.25,2,.05,-1.4,0,.2);both(fingers,1,'grip');
      to('slope',-.55,1);to('lid',.1,1);P.brow+=.35;P.bel=.9;P.bhook=.5;P.baz=.6;P.stream=.85*abs(go);P.hy+=.5*cheat;
    }

    if(s==='cable'){
      // One fist does the work. Leaning back, boots out front, and the free
      // hand has time to wave at the view or hit something.
      const v=clamp01((h.line?.v??9)/16),in_=ease(t/.14),hum=(reduce?.3:1)*sin(T0*47)*.008*v,sw=sin(T0*3.1);
      P.pivot=1.25;P.rx=(-.42*v-.1)*in_+.05*sw+.3*exp(-6*t)*cos(13*t)*(1-in_);P.rz=.1*sin(T0*2.3)+hum;P.sq=.1+hum;
      P.hx=.24*v-.05;P.hz=-.1*sw;P.lean=.06*sw;
      boot1(0,1,.13,.1+.03*sw,.34,-.75,.1);boot1(1,1,.13,.02-.03*sw,.22,-.6,.14);
      for(const i of [0,1]){mitt1(i,1,.98,.98+.05*sin(T0*4.3+i),-.12,-.35,-.35,.35);fingers(i,1,'flat');}
      to('slope',-.5,1);to('lid',.08,1);P.brow+=.3;P.stream=.95;P.hy+=.5*cheat;
    }

    if(s==='sling'||s==='tug'){
      const x=clamp01(h.stretch),shake=(reduce?.25:1)*x*x*sin(T0*61)*.014;
      const heave=s==='tug'?.5+.5*sin(T0*7.5):0;
      P.pivot=.1;P.rx=-(.12+.5*x)-.12*heave;P.px=shake;P.pz=-.05*x;P.rz=shake*1.5;
      P.sq=-.09*x-.06*heave+shake;P.lean=.12+.1*x;P.hx=.26*x-.08*heave;P.hz=shake*3;
      if(s==='sling'){P.bcoil=ease(x*1.15);P.bel=mix(1.1,.35,x);}else{P.bel=1.1-.8*heave;P.bhook=.3;}P.brow+=.6*x;
      // Heels in, toes up. The boots stay flat to the floor as the body goes.
      boot1(0,1,.2,.0,.2+.1*x,-.35-.25*x,.3);boot1(1,1,.17,.0,.05+.08*x,-.1-.3*x,.3);
      both(mitt1,1,.5,.75,.5,.1,.1,.4);both(fingers,1,'grip');
      to('slope',-.5,1);to('lid',.16,1);if(s==='tug')mood('strain',ease((x-.45)/.2+.4*heave*(x>.3)));else to('lid',.24,x);
    }

    if(h.carry&&(s==='ground'||s==='air')){
      const w=sin(T0*6.1)*.045+sin(stride)*.05*run;
      P.sq-=.085;P.lean-=.15*(1-.4*run);P.roll+=w;P.hx-=.06;P.hz-=.7*w;P.gy+=.02;
      both(boot1,(1-run)*(s==='ground'),.21,0,.04,0,.35);
      both(mitt1,1,.33,1.86,.02,-.2,.25,PI-.35);both(fingers,1,'flat');
      to('slope',-.3,1);to('lid',.1,1);
      if(h.carry.kind==='bully'){
        // This one kicks. Wide hands, wide stance, quite a grin in the eyes.
        const k=sin(T0*15)*.05;P.roll+=k;P.px+=.4*k;P.hz-=1.2*k;P.sq-=.04;P.smirk=1;both(boot1,.6*(1-run)*(s==='ground'),.27,0,.05,0,.45);
      }
    }

    // Big Mitts: fists up, chest out, bouncing on his toes.
    if(big>0&&!h.carry&&(s==='ground'||s==='air')){
      const j=sin(T0*9);
      for(const i of [0,1]){
        P['mx'+i]+=.12*big;P['my'+i]+=(.1+.025*(i?j:-j))*big;fingers(i,.95*big,'fist');
        if(s==='ground')mitt1(i,.85*(1-run)*big,R+.1,.8+.045*(i?j:-j),.26,-.35,.32,.75);
      }
      P.py+=.03*abs(j)*(1-run)*big;P.lean-=.06*(1-run)*big;to('slope',-.6,big);to('lid',.14,big);
    }

    // Punch. The bell is the counterweight: shoulder in, then flung back.
    const p0=h.punch[0],p1=h.punch[1],twin=abs(p0-p1)<.04&&p0<1;
    for(const i of [0,1]){
      const u=h.punch[i],d=sides[i];if(u>.6)continue;
      const hit=beat(u,-.03,.035,.075,.27),back=beat(u,.13,.26,.3,.55);
      if(twin){
        if(i)continue;
        P.lean+=.34*beat(u,-.02,.03,.06,.15)-.42*beat(u,.06,.13,.18,.46);P.sq+=-.2*beat(u,-.03,.02,.05,.13)+.13*beat(u,.05,.11,.15,.36);
        P.pz-=.16*beat(u,.04,.11,.16,.45);P.hx-=.2*hit;
        if(s==='ground'){boot1(0,hit,.22,0,.2,0,.25);boot1(1,hit,.22,0,-.14,.25,.25);}
      }else{
        P.twist+=-d*(.95*hit-.3*back);P.lean+=.17*hit-.1*back;P.roll+=d*.13*hit;P.sq+=-.08*hit+.05*back;
        P.hy+=d*(.8*hit-.2*back);P.pz+=.05*hit-.05*back;
        if(s==='ground'){boot1(i,hit*(1-run),.16,0,.24,0,.1);boot1(1-i,hit*(1-run),.17,0,-.17,.35,.35);}
        // The hand that stays home winds up for its turn.
        mitt1(1-i,.85*hit,R-.06,.78,-.2,-.1,.3,.7);fingers(1-i,hit,'fist');
      }
      to('slope',-.65,hit);to('lid',.17,hit);P.brow+=.7*hit;P.baz+=.9*d*hit-.5*d*back;P.bhook+=.8*back;
    }

    // Clap: knees soft, chin down, arms do the work. Then see if it stuck.
    if(h.clap<.5&&s!=='hurt'&&s!=='dead'&&s!=='win'){
      const u=h.clap,hit=beat(u,-.03,.03,.1,.3),ring=beat(u,.05,.08,.1,.24)*sin(u*70);
      P.sq-=.15*hit-.05*ring;P.lean+=.12*hit-.16*beat(u,.05,.1,.16,.4);P.hx+=.1*hit;
      if(s==='ground'){boot1(0,hit,.24,0,.13,-.05,.35);boot1(1,hit,.22,0,-.12,.1,.35);}
      const gap=mix(.62,.1,ease(u/.05))+.5*ease((u-.17)/.16);
      both(mitt1,1-ease((u-.2)/.2),max(gap,.14),.8,.62,-.55,.1,PI/2);both(fingers,1-ease((u-.2)/.2),'flat');
      to('blink',1,beat(u,.02,.05,.08,.15));to('slope',-.5,hit);to('lid',.14,hit);
    }
    if(h.caught<.75&&s==='ground'&&h.clap>=h.caught){
      // Got it. Chest out, chin up, and a hop he can not quite hide.
      const u=h.caught,w=beat(u,.1,.2,.5,.72);
      P.sq+=.11*w-.1*beat(u,0,.03,.06,.14);P.lean-=.2*w;P.hx-=.16*w;P.py+=.13*max(0,sin(PI*(u-.14)/.24))*(u>.14&&u<.38);
      P.smirk=w;P.bel+=.3*w;
    }

    // Landing squash, scaled by the drop, with one rebound.
    if(h.land<.55&&s==='ground'){
      const k=impact,u=h.land,down=beat(u,-.012,.035,.07,.21),reb=beat(u,.16,.25,.27,.45);
      P.sq+=k*(-.4*down+.12*reb);P.lean+=.1*k*down;P.hx+=k*(.24*beat(u,.02,.08,.1,.25)-.12*reb);P.hup-=.05*k*beat(u,.01,.07,.09,.2);
      for(const i of [0,1]){P['fx'+i]+=.07*k*down*(1-run);P['mx'+i]+=.1*k*down;P['my'+i]+=k*(-.26*beat(u,.02,.1,.12,.27)+.12*reb);P['ma'+i]+=.4*k*down;}
      if(k>.65)to('strain',1,down);
    }

    if(s==='hurt'){
      // A star for two frames, so the hit reads, then heels over head.
      const star=1-ease((t-.1)/.16),k=(reduce?0:1);
      P.pivot=.75;P.rx=-.25*star-2*PI*k*ease((t-.08)/.42)-(1-k)*.4*beat(t,.05,.15,.25,.45);
      P.mp=1;P.sq=.17*star-.14*beat(t,.15,.25,.35,.5);
      boot1(0,1,.15+.17*star,.06*star+.1,.06+.1*star,-.6*star,.7*star);boot1(1,1,.15+.17*star,.06*star+.1,.06+.1*star,-.6*star,.7*star);
      both(mitt1,1,R-.05+.2*star,.75+.52*star,.15,-1.1*star,-.6*star,.2);both(fingers,1,'flat');
      P.hz=.2*sin(t*30)*star;P.bel=1.5*star-.2;P.bhook=-1.4*star;P.brow=-.6;mood('shock',star);to('strain',1,ease((t-.12)/.1)*(1-ease((t-.44)/.1)));
    }

    if(s==='dead')topple(t);

    if(s==='rest'){
      const w=1,slow=sin(T0*1.6);
      P.py=-.135;P.sq=-.05+.02*slow;P.lean=-.07+.02*slow;P.hx=.09+.05*slow;P.hz=.1*sin(T0*.55);P.hy=.22*sin(T0*.37);
      const tap=max(0,sin(T0*3.4))*.12*(sin(T0*.7)>0);
      boot1(0,w,.17,.13,.36,-1.15-tap,.32);boot1(1,w,.17,.13,.36,-1.15+tap*.2,.32);
      mitt1(0,w,.27,.4+.012*slow,.47,.25,.85,.05);mitt1(1,w,.2,.47+.012*slow,.45,.25,.85,.05);
      to('lid',.14,1);const doze=(t%9)-6;if(doze>0)to('blink',1,beat(doze,0,.35,1.6,1.75));
    }

    if(s==='win')promote(t,reduce);

    // Somebody is free. Bandana down, a grin over the shoulder, a nod, bandana
    // up. It lies on top of whatever he is doing and never costs him a step.
    if(joy<JOY&&s!=='hurt'&&s!=='dead'&&s!=='win'){
      const u=joy,k=beat(u,.02,.16,.96,1.18),nod1=beat(u,.42,.54,.58,.74),busy=s==='ground'?1-.55*run:.35;
      const back=clampSym(wrapAngle(look0-yaw),2.35);
      P.mask=k;P.hy+=(back-P.hy)*k*(s==='ground'||s==='air'?1:.6);P.hx+=-.1*k+.34*nod1;P.hz+=.14*k*Math.sign(back||1);
      mood('happy',k);P.brow=mix(P.brow,-.8,k);P.bel+=.5*beat(u,.1,.22,.5,.9);
      // The hand that pulls it down, and up.
      const tug=max(beat(u,-.02,.08,.14,.3),beat(u,.86,.98,1.04,1.2))*busy;
      if(!h.carry){mitt1(1,tug,.14,.86,.62,.3,-.9,.2);fingers(1,tug,'grip');}
    }

    // Eyes: a blink sits on top of any open mood.
    const shut=max(P.happy,P.strain,P.blink,P.dizzy);
    if(blink>shut&&s!=='dead')to('blink',1,blink*(1-shut)*(1-P.shock));
    // Follow-through on the head, always behind the body.
    const free=s==='zip'||s==='fly'||s==='dead'||s==='hurt'?0:1;
    P.hx+=clampSym(-nod.x*.055,.3)*free;P.hz+=clampSym(nod.z*.05,.3)*free;
    P.hup+=clampSym(-(h.vy-sp.y)*.006,.05)*free;
  }

  // The knees go, he goes over backwards, boots in the air. One fist still
  // wants to argue, and then that is down too.
  function topple(t){
    const wob=beat(t,0,.1,.16,.34),u=clamp01((t-.18)/.4),fall=u*u*(.55+.45*u),hit=t-.58;
    const knock=hit>0?abs(sin(hit*12))*exp(-hit*6)*.13:0;
    P.stick=1;P.pivot=0;
    P.rx=-(PI/2-.3)*(fall-knock)+.14*wob*sin(t*30);P.rz=.16*wob*sin(t*23);P.ry=.18*ease(hit/.3);
    P.sq=.1*beat(t,0,.07,.12,.25)-.12*beat(t,.18,.26,.3,.45)-.09*beat(t,.56,.6,.63,.8);
    const up=beat(t,.34,.6,.72,1.12);
    for(const i of [0,1])boot1(i,1,.15+.08*fall,-.02+.1*up,.05+.42*up+(i?.03:-.02)*sin(t*20)*up,-.5*up+.1*fall,.25+.3*fall);
    P.hx=.3*wob-.12*beat(t,.56,.62,.66,.9);P.hy=.35*ease((t-1.5)/.3);
    // The hands let go of the idea of floating and drop a beat later.
    for(const i of [0,1]){
      const n=t-.32-.09*i,g=clamp01(n/.34),y=mix(1.15,.17,g*g)+(n>.34?abs(sin((n-.34)*15))*exp(-(n-.34)*9)*.16:0);
      mitt1(i,1,i?.8:.92,mix(y,.9,1-ease(t/.14)),-.62-.2*i,.1+.4*(1-g),-.3-.5*i,.05);fingers(i,1-.6*ease((t-.7)/.3),'flat');
    }
    const last=beat(t,.95,1.2,1.42,1.6);
    if(last>0){mitt1(0,last,.8,.72+.03*sin(t*31),-.5,-1.3,-.2,.2);fingers(0,last,'fist');}
    // Even the blade gives up.
    P.blimp=ease((t-.2)/.4);P.bel=.4;P.brow=-.5;
    mood('shock',1-ease((t-.56)/.05));to('dizzy',1,ease((t-.6)/.07)*(1-ease((t-1.6)/.15)));to('blink',1,ease((t-1.6)/.15));
  }

  // Promotion. He sees it, he reaches, it lands, and he is somebody else.
  function promote(t,reduce){
    const see=ease(t/.25)*(1-ease((t-CROWN_AT)/.06)),u=t-CROWN_AT;
    const shuffle=sin(t*17)*beat(t,.25,.4,CROWN_AT-.35,CROWN_AT-.1);
    P.px+=.05*sin(t*5.6)*see;P.roll+=.06*sin(t*5.6)*see;P.hx-=.52*see;P.gy+=.024*see;P.pupil+=.35*see;P.lean-=.1*see;P.slope+=.7*see;P.brow-=.7*see;
    boot1(0,see,.16,max(0,shuffle)*.07,.03,0,.2);boot1(1,see,.16,max(0,-shuffle)*.07,.03,0,.2);
    // One hand shades his eyes. Two beside his head would be ears.
    mitt1(1,see,.24,1.5,.4,-.15,1.35,.3);fingers(1,see,'flat');mitt1(0,see,R-.02,.6,.1,1.2,.1,.22);
    if(u<0)return;
    // The weight of it.
    const thud=beat(u,-.01,.04,.09,.26),pop=beat(u,.2,.3,.32,.45);
    P.sq+=-.3*thud+.1*pop;P.hup-=.05*thud;to('strain',1,thud);
    both(mitt1,1-ease((u-.12)/.12),R+.1,.95,.12,-.5,-.2,.3);both(fingers,1-ease((u-.1)/.1),'flat');
    // Three hops with both hands in the air, then one thumb for you.
    const cheer=beat(u,.24,.34,1.55,1.8),k=(u-.34)/.42,air=cheer>0&&k>0&&k<3?abs(sin(PI*k)):0;
    P.py+=.42*air*(reduce?.3:1)*cheer;P.sq+=(.13*air-.16*(k>0&&k<3)*(1-air)**4)*cheer;
    for(const i of [0,1]){
      const flick=sin(u*15+i*2)*.05;
      mitt1(i,cheer,.88+flick,1.98+.16*air,.05,-1.35,-.15+flick,.3);fingers(i,cheer,air>.5?'flat':'fist');
      boot1(i,cheer*air,.24,.05,.06*(i?1:-1),.4,.4);
    }
    P.hx-=.16*cheer;P.roll+=.07*sin(PI*k)*cheer*(k<3);
    const thumb=ease((u-1.72)/.16),snap=beat(u,1.74,1.88,1.92,2.1);
    mitt1(1,thumb,1.0,.84+.09*snap+.015*sin(clock*3),.32,-.05,.35,PI/2-.1);fingers(1,thumb,'up');P.ms1+=.16*snap+.1*thumb;
    mitt1(0,thumb,.5,.62,.1,.3,.6,.6);fingers(0,thumb,'fist');
    P.hz+=.13*thumb;P.roll-=.05*thumb;P.lean-=.07*thumb;P.sq+=.04*thumb+.05*snap;
    P.mask=max(cheer,ease((u-1.72)/.16));P.brow=-.6*P.mask;
    // The crown gets the middle, so the blade flies out beside it.
    P.front=P.mask;P.baz+=.5*P.mask;P.bel-=.3*P.mask;P.bess+=.5*P.mask;P.long=.2*P.mask;
    mood('happy',max(cheer,ease((u-1.8)/.07)*(1-ease((u-3.1)/.1)*(sin(u*1.3)>0))));
    P.wink=beat(u,2.04,2.12,2.95,3.05);
  }

  // ------------------------------------------------------- placing the parts

  function seat(){
    pose.position.set(P.px,P.pivot+P.py,P.pz);
    pose.rotation.set(P.rx,P.ry,P.rz);
    trunk.position.y=-P.pivot;
    const s=1+max(-.42,min(.24,P.sq)),w=1/sqrt(max(.4,s));
    trunk.scale.set(w,s,w);
    trunk.rotation.set(P.lean,P.twist,P.roll);
    // The head keeps its own roundness: it takes under half of the squash.
    const hs=1+.34*P.sq,hw=1/sqrt(hs);
    skull.position.set(0,L.headY+P.hup-(L.head*.28)*max(0,-P.sq),0);
    skull.scale.set(hw/w,hs/s,hw/w);
    skull.rotation.set(P.hx,P.hy,P.hz);
    if(P.stick>0){
      // Lying down, head and ball carry him. Drop him onto whichever is lower.
      const z=min(PI/2,hypot(P.rx,P.rz)),low=min(cos(z)*L.headY-L.head,cos(z)*L.ballY-L.ball,-sin(z)*.13);
      pose.position.y+=(-low-pose.position.y)*P.stick;
    }
    // Boots do not ride along with a bob, they reach for the floor.
    const bob=P.py&&!P.rx&&!P.rz?P.py*.8:0;
    trunk.updateMatrix();
    for(const i of [0,1]){
      const d=sides[i],f=boots[i],l=legs[i];
      f.position.set(d*(P['fx'+i]+L.stance),P['fy'+i]-P.pivot-bob,P['fz'+i]);f.rotation.set(P['fp'+i],d*P['fr'+i],0);
      // A tilting sole pivots on toe or heel instead of digging in.
      f.position.y+=abs(sin(P['fp'+i]))*.13;
      a.set(d*L.hipX,L.hipY,0).applyMatrix4(trunk.matrix);
      b.set(0,.12,-.03).applyEuler(f.rotation).add(f.position).sub(a);
      const n=b.length();l.position.copy(a);l.scale.set(1,max(.05,n),1);l.quaternion.setFromUnitVectors(DOWN,b.divideScalar(n||1));
    }
  }

  function placeMitt(i,h,m,dt,jump){
    const d=sides[i],o=hold[i],me=mitts[i],phase=m.phase||'dock';
    let sx=1,sy=1,sz=1;
    const w=o.swell;
    if(phase==='dock'){
      a.set(d*P['mx'+i],P['my'+i],P['mz'+i]);
      e.set(P['ma'+i],-d*P['mb'+i],-d*P['mc'+i],'YXZ');q.setFromEuler(e);
      if(P.mp>0){
        // In flight the hands belong to the tipped body, not to the floor.
        b.copy(a);b.y-=P.pivot;b.applyQuaternion(pose.quaternion).add(pose.position);
        a.lerp(b,P.mp);
        tilt.identity().slerp(pose.quaternion,P.mp);q.premultiply(tilt);
      }
      a.applyAxisAngle(UP,yaw);q.premultiply(turn);
      a.x+=h.x;a.y+=h.y;a.z+=h.z;
      // Nothing holds them on, so they arrive late and overshoot.
      if(h.state!=='dead'){a.x-=clampSym((h.vx-sp.x)*.032,.24);a.y-=clampSym((h.vy-sp.y)*.02,.2);a.z-=clampSym((h.vz-sp.z)*.032,.24);}
      if(h.state==='dead'||h.state==='ground')a.y=max(a.y,h.groundY+.17);
    }else{
      a.set(m.x,m.y,m.z);
      const y=m.yaw??h.yaw,pt=m.pitch||0;
      // From his chest to the hand: the yarn tugs the cuff along this line.
      const ax=m.x-h.x,ay=m.y-h.y-.7,az=m.z-h.z,flat=hypot(ax,az),ay0=flat>.05?atan2(ax,az):y,ap=atan2(ay,max(flat,.001));
      if(phase==='out'){e.set(-pt,y,-d*.25,'YXZ');sz=1.16;sx=sy=.95;}
      else if(phase==='back'){e.set(.35+.25*sin(m.age*22),ay0+.3*sin(m.age*17+i),-d*.2+.3*sin(m.age*15),'YXZ');}
      else if(m.role==='rip'){e.set(-.2,y-d*.5,-d*1.2,'YXZ');}
      else if(phase==='latch'){e.set(-ap,ay0,-d*.15,'YXZ');}
      else if(phase==='ledge'){e.set(-.85,y,-d*.06,'YXZ');}
      else if(phase==='under'){e.set(-.05,y+d*.55,PI,'YXZ');sz=1.05;}
      else if(phase==='hold'){e.set(-.25,y-d*.3,d*(PI-.4)*-1,'YXZ');}
      else{e.set(-.55,y,-d*PI/2,'YXZ');}
      if(phase==='clap'){
        // Palms may meet but never pass through each other.
        const cx=(seenMitts[0].x+seenMitts[1].x)/2,cz=(seenMitts[0].z+seenMitts[1].z)/2,rx=cos(y),rz=-sin(y);
        const g=((a.x-cx)*rx+(a.z-cz)*rz)*d,need=.135*(1+.5*w)-g;
        if(need>0){a.x+=rx*d*need;a.z+=rz*d*need;}
      }
      q.setFromEuler(e);
    }
    if(o.phase!==phase||jump){
      if(jump||first||o.p.distanceToSquared(a)>9){o.op.set(0,0,0);o.oq.identity();}
      else{o.op.subVectors(o.p,a);o.oq.copy(q).invert().premultiply(o.q);}
      o.since=0;o.span=phase==='clap'||phase==='out'?.045:phase==='dock'?.11:.065;o.phase=phase;
    }else o.since+=dt;
    const k=1-ease(o.since/o.span);
    if(k>0){a.addScaledVector(o.op,k);tilt.identity().slerp(o.oq,k);q.premultiply(tilt);}
    o.p.copy(a);o.q.copy(q);
    me.position.copy(a);me.quaternion.copy(q);
    const size=L.mitt*(phase==='dock'?P['ms'+i]:1)*(1+.5*w);
    me.scale.set(size*sx,size*sy,size*sz);
    const inf=me.morphTargetInfluences,want=phase==='dock'?-1:m.role==='rip'?1:phase==='out'?0:phase==='latch'||phase==='ledge'?1:phase==='back'?-2:2;
    const blend=1-exp(-dt/.022);
    for(let n=0;n<4;n++){
      const x=want===-1?P[SHAPES[n]+i]:n===want?1:0;
      inf[n]=first?x:inf[n]+(x-inf[n])*blend;
    }
  }
  const turn=new T.Quaternion(),tilt=new T.Quaternion();
  let seenMitts=null;

  // The loose ends on his wrists blow away from wherever the fist is going.
  function blow(i,dt,jump){
    const o=hold[i],tie=ties[i];
    if(first||jump||dt<=0)o.last.copy(o.p);
    if(dt>0){a.subVectors(o.p,o.last).divideScalar(dt);o.drift.lerp(a,1-exp(-dt/.05));}
    o.last.copy(o.p);
    q.copy(o.q).invert();
    b.copy(o.drift).multiplyScalar(-.16);b.y-=.3;b.applyQuaternion(q);b.z-=.7;
    // At rest they stick out to the side, a little crooked.
    b.x+=sides[i]*.75*exp(-o.drift.length()*.6);
    b.x+=.14*sin(clock*11+i*2);b.y+=.12*sin(clock*9+i);b.normalize();
    // Never forward through his own knuckles.
    b.z=min(b.z,-.3);
    tie.quaternion.setFromUnitVectors(REAR,b.normalize());
  }

  function cords(h,hs){
    for(let t=0;t<2;t++){
      const d=sides[t],o=hold[t],phase=hs[t].phase||'dock';
      a.set(d*.2,.66,.02).applyMatrix4(trunk.matrixWorld);
      b.set(0,0,-.24*mitts[t].scale.z).applyQuaternion(o.q).add(o.p);
      const span=a.distanceTo(b),pulled=h.state==='sling'||h.state==='tug',taut=phase==='latch'?(pulled?.55+.45*clamp01(h.stretch):.9):phase==='out'?.72:phase==='ledge'||phase==='hold'?1:0;
      const thick=(span<.5||(phase==='hold'&&span<1.4)?0:.034)*max(.5,ease((span-.5)/.2))*mix(1,.68,taut*clamp01(span/4))*(phase==='dock'&&h.state!=='dead'?1-ease(o.since/.14):1);
      if(thick<=.001||still){soft.hide(t,a);continue;}
      cord.thick=thick;cord.taut=taut;cord.age=hs[t].age;cord.clock=clock;cord.yaw=yaw;
      cord.slack=(1-taut)*min(.4,.1+.09*span,max(.1,(a.y+b.y)/2-h.groundY)*.6);
      cord.buzz=taut*clamp01(h.stretch||0)*.022;
      // Close overhead, the strand goes round his head and not through it.
      cord.bow=.56*d*clamp01((b.y-a.y)/.5)*clamp01((2.2-span)/.5);
      cord.floorY=h.y>=h.groundY-.05?h.groundY+.03:-1e9;
      soft.strand(t,a,b,cord);
    }
  }
  const cord={};

  function update(h,hs,dt,{reduce=false,eye=null}={}){
    dt=min(max(dt||0,0),.1);clock+=dt;since+=dt;joy+=dt;seenMitts=hs;
    const dx=h.x-lx,dy=h.y-ly,dz=h.z-lz,jump=!first&&hypot(dx,dy,dz)>3;
    if(first||jump){sp.x=h.vx;sp.y=h.vy;sp.z=h.vz;sp.ax=sp.ay=sp.az=0;}
    lx=h.x;ly=h.y;lz=h.z;

    const see=eye?atan2(eye.x-h.x,eye.z-h.z):0;
    // A cut in the film is a cut for him too: nothing eases in, because the
    // clock may be standing still on that very frame.
    const swing=wrapAngle(see-look0),cut=first||jump||abs(swing)>.7;
    look0+=swing*(cut?1:1-exp(-9*dt));
    if(cut&&abs(sin(look0-h.yaw))>.5)rolls=false;
    // A snap turn becomes a very quick one.
    const raw=first?0:wrapAngle(h.yaw-yaw+yawOff);
    if(abs(raw)>.45&&!jump)yawOff=clampSym(wrapAngle(yaw-h.yaw),PI);
    yawOff*=exp(-dt/.035);if(jump||first)yawOff=0;
    const face=h.yaw+yawOff;
    if(dt>0){const r=wrapAngle(face-yaw)/dt;rate+=(clampSym(first?0:r,14)-rate)*(1-exp(-dt/.06));}
    yaw=face;turn.setFromAxisAngle(UP,yaw);

    // Second-order springs in small steps: they lag, overshoot and settle.
    const n=max(1,Math.ceil(dt*120)),s=dt/n;
    for(let i=0;i<n&&dt>0;i++){
      for(const [k,av,want] of AXES){const g=h[want];sp[av]+=((g-sp[k])*230-sp[av]*15)*s;sp[k]+=sp[av]*s;}
      const lf=(h.vx-sp.x)*sin(yaw)+(h.vz-sp.z)*cos(yaw),ls=(h.vx-sp.x)*cos(yaw)-(h.vz-sp.z)*sin(yaw);
      nod.vx+=((lf-nod.x)*260-nod.vx*13)*s;nod.x+=nod.vx*s;nod.vz+=((ls-nod.z)*260-nod.vz*13)*s;nod.z+=nod.vz*s;
    }
    const speed=hypot(h.vx,h.vz);
    if(h.state==='ground')stride=(stride+min(speed*3.6,30)*dt)%(2*PI);
    if(h.state!=='ground')falling=max(0,-h.vy);
    if(h.land<lastLand)impact=clamp01(.25+falling/15);

    for(let i=0;i<2;i++){
      const g=hold[i],big=max(Number(hs[i].big)||0,h.charged>0?1:0),low=h.charged>0&&h.charged<1.4;
      const goal=big*(1+(reduce?.02:.07)*sin(clock*(low?26:9)+i*PI)*(low?1.8:1));
      if(first)g.swell=goal;
      for(let j=0;j<n&&dt>0;j++){g.sv+=((goal-g.swell)*420-g.sv*21)*s;g.swell+=g.sv*s;}
      g.swell=max(-.1,g.swell);
    }

    pace=first||jump?clamp01(h.run||0):pace+(clamp01(h.run||0)-pace)*(1-exp(-dt/.045));
    act(h,hs,reduce);
    still?.(P,{boot1,mitt1,fingers,mood,to});
    // Inertial blending. Poses are exact functions of time, and only the seam
    // between two of them is bridged, so contact frames never arrive late.
    let seam=h.state!==state||held!==!!h.carry;held=!!h.carry;
    for(let i=0;i<7;i++){const x=i<5?h[EVENTS[i]]:h.punch[i-5];if(x<seenAge[i])seam=true;seenAge[i]=x;}
    lastLand=h.land;
    if(seam&&!first&&!jump){
      for(const k of KEYS){off[k]=was[k]-P[k];if(TURNS.has(k))off[k]=wrapAngle(off[k]);}
      since=0;
    }
    if(cut)since=9;
    state=h.state;
    const w=1-ease(since/.09);
    for(const k of KEYS){if(w>0)P[k]+=off[k]*w;was[k]=P[k];}

    body.position.set(h.x,h.y,h.z);body.rotation.y=yaw;
    seat();
    root.updateMatrixWorld(true);
    placeMitt(0,h,hs[0],dt,jump);placeMitt(1,h,hs[1],dt,jump);
    blow(0,dt,jump);blow(1,dt,jump);
    const m=skull.matrixWorld;
    soft.face(m,P);soft.bandana(m,P,clampSym(-nod.z*.05-rate*.02,.35));
    c.set(0,L.ballY,0).applyMatrix4(trunk.matrixWorld);
    soft.fly(m,P,h,sp,dt,clock,jump,dx,dy,dz,reduce,c);soft.skinBlade(m,P);
    cords(h,hs);soft.light();
    // A soft flicker while he can not be hit again. Hurt itself stays solid.
    // He is also safe after a clean clap or at the end of a duel. Only pain blinks.
    if(!(h.inv>0))sore=false;
    all.visible=!(sore&&h.state!=='hurt'&&h.state!=='dead'&&sin(clock*(reduce?16:44))>.45);
    whole.sync();
    first=false;
  }
  const AXES=[['x','ax','vx'],['y','ay','vy'],['z','az','vz']],EVENTS=['air','land','handup','clap','caught'],seenAge=new Float64Array(7).fill(Infinity);

  // Things that happened to somebody else but show on his face.
  function event(ev){
    if(ev.type==='hurt')sore=true;
    if(ev.type!=='humFree')return;
    // Two friends at once hold the grin, they do not start it over.
    joy=joy<.96?min(joy,.5):joy<JOY?.3:0;
  }

  // One still for a print, at the origin and facing the camera. `mood` is a name
  // from pip/moods.js or an entry of the same shape, `t` lets the cloth and the breathing move on.
  function portrait(name,t=0){
    if(typeof name==='string'&&!Object.hasOwn(MOODS,name))throw new Error('No such mood '+name);
    const far=Infinity,{act:bend,wind=0}=typeof name==='string'?MOODS[name]:name;
    const h={x:0,y:0,z:0,yaw:0,vx:0,vy:0,vz:0,run:0,state:'ground',age:.3,air:far,land:far,handup:far,clap:far,caught:far,punch:[far,far],charged:0,carry:null,inv:0,stretch:0,groundY:0,crowned:false};
    const hs=sides.map(side=>({side,phase:'dock',role:'',age:9,x:0,y:0,z:0,yaw:0,pitch:0,big:0}));
    first=true;joy=99;sore=false;clock=t;look0=0;still=bend;soft.reset();
    // The cloth needs a moment to settle, and the wind is only pretended.
    for(let i=0;i<50;i++){soft.wind.set(0,0,-wind);update(h,hs,1/60);clock=t;}
    soft.wind.set(0,0,0);still=null;first=true;
    return root;
  }

  return {root,update,event,portrait,sync:whole.sync,nodes:soft.nodes,head,body,mitts,crownAt:CROWN_AT,dispose};
  function dispose(){rag.geometry.dispose();paint.dispose();skin.dispose();cloth.dispose();}
}
