// The horizon and finale share the belfry's silhouette. The stage sits
// entirely outside the 20 by 12 combat rectangle, in Crown Peak coordinates.
import * as T from 'three';
import {BAR} from '../combat/backbeat.js';
import {solid} from './geometry.js';
import {voiceColors,stageOrder} from '../core/palette.js';
import {JAB,HOOK,KO,ECHO} from '../combat/fight.js';
import {makeFacade} from './crownFacade.js';
import {BEAT,clamp01 as sat,ease} from '../core/math.js';

const {PI,sin,cos,max,abs}=Math;
const sides=[-1,1];
const flat=new T.MeshBasicMaterial({vertexColors:true,fog:false});

// A disk behind the three spires, framed by high banks of cloud. Keep the
// negative space around the Crown clear from the beach to the springboard.
function skyline(){
  const xyz=[],rgb=[],paint=new T.Color();
  const v=(x,y,z,c)=>{
    xyz.push(x,y,z);
    paint.setHex(c);rgb.push(paint.r,paint.g,paint.b);
  };
  function stripe(x1,y1,x2,y2,z,a,b=a){
    v(x1,y1,z,a);v(x2,y1,z,a);v(x2,y2,z,b);
    v(x1,y1,z,a);v(x2,y2,z,b);v(x1,y2,z,b);
  }
  const sky=[[-35,0xf08e7b],[0,0xffbd8a],[8,0xffcca2],[15,0x63c8c8],[25,0x2e779f],[75,0x331c51]];
  for(let i=1;i<sky.length;i++)stripe(-140,sky[i-1][0],140,sky[i][0],-97,sky[i-1][1],sky[i][1]);
  for(const [r,z,c] of [[16.5,-92.1,0xffb378],[15.28,-92,0xffebbb]]){
    const n=18;
    for(let i=0;i<n;i++){
      const a=2*PI*i/n,b=2*PI*(i+1)/n;
      v(0,3.56,z,c);v(cos(a)*r,3.56+sin(a)*r,z,c);v(cos(b)*r,3.56+sin(b)*r,z,c);
    }
  }
  // Long, uninterrupted silhouettes instead of little bars between turrets.
  for(const s of sides){
    for(let k=0;k<3;k++){
      const x=s*(25+18*k),y=9.35+k*2.84+(s>0?.8:-.8),z=-79+k*7;
      for(const [dx,dy,w,h] of [[0,0,15,.36],[.9,.35,12,.91],[2.1,1.24,5.7,.67],[-4,-.86,5.5,.21]]){
        stripe(x+dx*s-w/2,y+dy,x+dx*s+w/2,y+dy+h,z,0xffddb1,0xffedc8);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  return new T.Mesh(g,flat.clone());
}

export function highTide(){
  const root=new T.Group(),sky=skyline();
  sky.name='Belfry sunset';
  const day=[0xffae87,0x53bdc6,0x197a8b,0x105974,0x10385d];
  const night=[0xbf80a0,0x643f81,0x443777,0x272859,0x171630];
  const g=new T.PlaneGeometry(292,164,1,day.length-1);
  const colors=list=>list.flatMap(hex=>{
    const rgb=new T.Color(hex).toArray();return [...rgb,...rgb];
  });
  const a=colors(day),b=colors(night),color=new T.Float32BufferAttribute(a,3);
  g.setAttribute('color',color);
  const sea=new T.Mesh(g,flat);
  sea.rotation.x=-PI/2;sea.position.set(0,-13,-21);
  const foam=solid((box,drum,panel)=>{
    // Breaks point in toward the channels. Keep them low and dark enough
    // to distinguish them from the mint stripes on real landing pads.
    for(let i=0;i<146;i++){
      const x=sin(i*98.11)*60,z=-23+cos(i*26.9)*51;
      const near=abs(x)<15&&z<0&&z>-43;
      const w=near?1.59+i%4*.66:2.82+i%5*.47;
      panel(x,-12.94,z,w,near?.11:.22,i%4?0x3a9ea8:0x79dad5,false,.038);
      if(i%5===1)panel(x-.65,-12.92,z+.47,w*.46,.12,0x9aebd9,false,.038);
    }
  },flat.clone());
  root.add(sky,sea,foam);
  let last=-1;
  root.dusk=(amount,t,overview)=>{
    sky.visible=!overview;
    foam.position.x=.48*sin(t*.82);
    foam.position.z=.34*cos(t*.67);
    if(amount===last)return;
    last=amount;
    sky.material.color.setRGB(1-.79*amount,1-.86*amount,1-.21*amount);
    for(let i=0;i<a.length;i++)color.array[i]=a[i]*(1-amount)+b[i]*amount;
    color.needsUpdate=true;
    foam.material.color.setRGB(1-.66*amount,1-.81*amount,1-.45*amount);
  };
  return root;
}

const velvet=0x30193e,grape=0x512d6e;
const navy=0x16132d,peach=0xffb57d,rose=0xd95a78;
const ledges=[[-10.98,-4.56,1],[-10.98,-1.92,0],[10.98,-4.56,2]];

// A small chamber organ. The keyboard wraps around the lower corners,
// leaving the center open for the health gauge and the final knockout.
function orchestra(box,drum,panel){
  box(0,2.29,-9.54,28,6.75,1.08,navy);
  box(0,.016,-7.82,26.4,.06,3.28,velvet);
  box(0,.18,-8.51,26.4,.29,.92,grape);
  for(const s of sides){
    const x=s*10.15,z=s*6.15;
    // Preserve one continuous pale line at the real edge. The decorative
    // keys sit behind the dark frame, lower than the warning floor.
    box(0,.048,z,20.65,.24,.4,navy);
    box(0,.166,z,20.45,.07,.09,peach);
    box(x,.048,0,.4,.24,12.58,navy);
    box(x,.166,0,.09,.07,12.38,peach);
    box(11.89*s,-.07,0,3.17,.22,12.5,velvet);
    box(0,.05,7.67*s,20.27,.07,2.56,navy);
    for(const dir of sides){
      drum(x,.21,dir*6.15,.51,.42,.45,navy,6);
      drum(x,.455,dir*6.15,.38,.288,.13,rose,6);
      drum(x,.653,dir*6.15,.29,0,.29,peach,6);
    }
    for(let i=0;i<6;i++){
      const u=s*(6.29+.652*i);
      box(u,.094,7.23,.606,.132,1.48,0xe4b797,.068);
      if(i<5&&i!==2)box(u+s*.326,.223,6.99,.29,.168,.918,navy,.05);
    }
    box(s*11.04,.07,7.54,1.68,.13,2.32,grape,.22);
    for(let i=0;i<3;i++)panel(s*11.05,.154,7.03+.41*i,.78,.144,rose);
    for(let i=0;i<3;i++){
      const u=1.42+1.56*i;
      panel(u*s,.112,6.92,1.15,.071,grape);
      panel(u*s,.114,7.19,1.15,.071,velvet);
    }
  }
  for(const [x,z,i] of ledges){
    drum(x,.14,z,.95,.92,.27,navy,8);
    drum(x,.283,z,.91,.91,.106,voiceColors[i],8);
    drum(x,.382,z,.89,.79,.15,grape,8);
    drum(x,.466,z,.74,.68,.045,navy,8);
  }
}

// Each pipe breathes on its own pivot. A single instanced draw covers
// both banks, including the narrow opening under the lip.
function organPipes(){
  const tube=solid((box,drum,panel)=>{
    box(0,.5,0,.96,1,.56,0xd5c4db,.15);
    box(0,.926,0,1.04,.13,.67,0xfff3ee,.14);
    panel(0,.42,.29,.22,.56,0xffebda,true);
    panel(0,.771,.29,.53,.079,0x392451,true);
  },new T.MeshLambertMaterial({vertexColors:true}));
  const pipes=new T.InstancedMesh(tube.geometry,tube.material,16);
  pipes.name='Echo pipes';
  pipes.frustumCulled=false;
  pipes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return pipes;
}

function swell(t,duration){
  const p=sat(t/duration);
  return 1.7*sin(p*PI)*(1-p);
}

// The pipes answer contact, not anticipation. Read the exact attack
// windows so a slowed replay and a normal fight hit the same beats.
function echo(phase,p,i){
  const delay=i*.021;
  switch(phase){
    case 'enter':return swell(p-.78-delay*.47,.17);
    case 'jab':return swell(p-JAB.start-delay,.62);
    case 'hook':return swell(p-HOOK.start-(7-i)*.024,.57);
    case 'spin':return sin(sat(p-delay)*PI*3)**2*sin(PI*p);
    case 'flat':return swell(p-.15-delay,.41)+swell(p-.85-delay*.34,.14);
    case 'roar':return swell(p-.43-delay*.45,.23)+swell(p-.67-delay*.66,.27);
    case 'die':return swell(p-KO.split-delay,.44)+swell(p-KO.land-delay*.66,.23);
    default:return 0;
  }
}

export function makeRecital(){
  const root=new T.Group();
  const frame=solid(orchestra,new T.MeshLambertMaterial({vertexColors:true}));
  frame.name='Concert organ';
  root.add(frame);
  const keys=new T.InstancedMesh(new T.BoxGeometry(.77,.08,1.17),new T.MeshBasicMaterial(),22);
  keys.name='Answering keys';
  keys.instanceMatrix.setUsage(T.DynamicDrawUsage);
  keys.frustumCulled=false;
  const pipes=organPipes(),hall=makeFacade();
  root.add(keys,pipes,hall);
  const pose=new T.Object3D(),lamp=new T.Color(),off=new T.Color(0x3c2858);
  const light=new T.Color(),fury=new T.Color(0xff8851);
  const hushed=new T.Color(0x724685),roar=new T.Color(0xae4565);
  const live=new T.Color(0xffac6d);
  const drape=[2.04,2.68,2.22,1.75,1.41,1.83,2.51,3.36];
  const prize=new T.Color(0xffdb55);
  const chord=stageOrder.map(i=>new T.Color(voiceColors[i]));
  root.play=(f,entry,reduce)=>{
    root.scale.y=.01+.99*entry;
    const boss=f.foes.find(a=>a.kind==='bruiser');
    const phase=boss?.phase,q=boss?.p||0;
    // Opening the wings is permanent for this fight. The Crown itself
    // falls with the knockout, revealing the cool sky behind the choir.
    const win=phase==='die'?(reduce?1:ease((q-KO.split)/.3)):0;
    const open=!boss?.enraged?0:phase==='roar'&&!reduce?ease((q-.18)/.48):1;
    const heat=open*(1-win);
    // The triangle strike lights the keys from the middle out. Continue
    // the same impulse up the pipes while the Bruiser is still airborne.
    const fanfare=!reduce&&(f.approach||phase==='enter');
    const downbeat=f.approach?entry-1:q*2;
    const time=f.time,beat=time/BEAT,e=f.crownEcho;
    const bells=e?.phase==='cue'?e.beat:e?.phase==='ring'?ECHO.beats:0;
    const dusk=phase==='roar'&&!reduce?ease((q-.03)/.145):open;
    hall.play(open,win,bells,dusk);
    // Catch the same light on the wooden frame and foreground piano.
    // The combat floor, strike markings and singer models stay untouched.
    frame.material.color.setRGB(1+.64*heat-.13*win,1-.15*heat+.27*win,1-.38*heat+.14*win);
    const count=!reduce&&e?.phase==='cue'?(time-e.at)*ECHO.beats/ECHO.cue:0;
    const age=time-f.hero.catchAt;
    const roll=f.backbeat;
    // The moving keys replace the stationary row as it rises. Give
    // the backlights room to reappear only after the key tails pass.
    keys.visible=!roll||roll.z>BAR.back+.71;
    const pump=roll&&!roll.returned&&!roll.passed?sat((time-roll.at)/BAR.lead):0;
    const reversal=roll?.returned?1-sat((time-roll.returned)/BAR.turn):0;
    const breath=reduce?0:sin(pump*PI);
    // The two wings rise toward the outside, leaving the recess behind
    // the Bruiser's face clear at the highest point of his entrance.
    for(let i=0;i<8;i++){
      const rest=(1.07+i*.38)*(1-open)+drape[i]*open;
      const rise=fanfare?swell(downbeat+.41-i*.108,.68):0;
      const hit=reduce?0:echo(phase,q,i);
      const prep=!reduce&&phase==='wind'?ease((q-.27-i*.032)/.41)*(1-ease((q-.85)/.15)):0;
      const middle=count?.55*swell(count-1-i*.04,.72):0;
      const h=rest*(1-.26*prep)+.91*breath+rise*1.07+hit*(.88+.39*heat)+.65*middle;
      for(let j=0;j<2;j++){
        const slot=i+8*j;
        const answer=count?swell(count-2*j-i*.04,.72):0;
        const x=3.22+1.11*i+(2.06-.269*i)*open;
        pose.position.set(sides[j]*x,0,-8.76);
        pose.scale.set(1-.234*open,h+.65*answer,1);
        pose.rotation.set(0,0,-sides[j]*.079*open);
        pose.updateMatrix();
        pipes.setMatrixAt(slot,pose.matrix);
        lamp.copy(hushed).lerp(roar,heat).multiplyScalar(i%2?.79:1)
          .lerp(live,.19*prep+.83*hit).lerp(chord[1],middle)
          .lerp(chord[j*2],max(win*(.29+.44*hit),.78*answer,rise))
          .lerp(live,.73*breath);
        pipes.setColorAt(slot,lamp);
      }
    }
    pipes.instanceMatrix.needsUpdate=true;
    pipes.instanceColor.needsUpdate=true;
    pose.scale.setScalar(1);
    pose.rotation.set(0,0,0);
    for(let i=0;i<keys.count;i++){
      const x=(i-10.5)*.879;
      const wave=reduce?0:max(0,sin(beat*PI-x*.38))**4;
      // Their answer starts at the point of contact and ripples outward.
      const travel=!reduce&&age>=0&&age<1?
        sat(1-abs(age-abs(x-(f.hero.catchX??f.hero.x))*.027-.07)*6.2):0;
      const overture=fanfare?swell(downbeat+.89-abs(x)*.061,.55):0;
      const p=breath+(.29+.19*heat+.26*win)*wave+travel*.92+overture;
      pose.position.set(x,.122+p*.26,-7.32);
      pose.rotation.x=-p*.23;
      pose.updateMatrix();
      keys.setMatrixAt(i,pose.matrix);
      const group=x< -3?0:x>3?2:1;
      light.copy(chord[group]).lerp(fury,heat*(1-travel));
      if(e?.phase==='cue'&&group<e.beat)lamp.copy(chord[group]);
      else lamp.copy(off).lerp(light,sat(.29+p*.83+win*.22));
      if(f.short?.golden&(1<<stageOrder[group])){
        const singing=e?.phase==='cue'&&group===e.beat-1;
        lamp.lerp(prize,singing?.74:.58*max(travel,win*wave));
      }
      if(roll)lamp.lerp(live,pump).lerp(chord[1],reversal);
      keys.setColorAt(i,lamp);
    }
    keys.instanceMatrix.needsUpdate=true;
    keys.instanceColor.needsUpdate=true;
  };
  return root;
}
