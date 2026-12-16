import * as T from 'three';
import {rail as ink,ivory as snow} from './palette.js';
import {solid} from './relayView.js';

const {PI,cos,sin,min,max}=Math;
const deep=0x135467,jade=0x128aa4,ice=0x61efff;
const blue=0x459ac1,coral=0xf08252;
const lit=new T.MeshLambertMaterial({vertexColors:true});
const glow=new T.MeshBasicMaterial({vertexColors:true});
const sides=[-1,1],clamp=x=>max(0,min(x,1));
const ease=x=>{const u=clamp(x);return u*u*(3-2*u)};
export const RAIL_RADIUS=1.8;
const travel=9;

// The simulation and the axle share this exact nine-metre run. Two short
// ramps keep the middle of the sweep at a predictable, constant speed.
export function railOffset(phase,p){
  let u=0;
  if(phase==='strike'){
    const ramp=.12,t=clamp(p),end=min(t,1-t);
    const d=(end<ramp?end*end/(2*ramp):end-ramp/2)/(1-ramp);
    u=t<.5?d:1-d;
  }else if(phase==='recover')u=1-ease((p-.32)/.59);
  return travel*(u-.5);
}

function bed(box,drum,panel){
  box(0,-.033,0,10.95,.13,1.92,ink,.32);
  for(const s of sides){
    box(0,.072,s*.631,10.55,.105,.553,deep);
    // Quiet quarter marks on the fixed rails. Only the moving carriage
    // cue below points across the glacier, and only during its windup.
    for(const x of [-2.25,0,2.25])panel(x,.129,s*.631,.15,.37,jade);
    for(const end of sides){
      const x=5.112*end;
      box(x,.174,s*.625,.44,.34,.675,ink,.106);
      panel(x,.35,s*.625,.21,.456,ice);
    }
  }
}

// Both kinds of saw have a chipped ice profile and three sweeping coral
// vanes. Mesh space is a unit disk so a rotating tooth never reaches past
// the gameplay radius. Side streets also need the back of the disk.
export function sawDisk(both=false){
  const xyz=[],rgb=[],tint=new T.Color();
  const point=(a,r,z)=>[cos(a)*r,sin(a)*r,z];
  function tri(c,a,b,d){
    tint.setHex(c);
    xyz.push(...a,...b,...d);
    for(let i=0;i<3;i++)rgb.push(tint.r,tint.g,tint.b);
  }
  function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,a,d,e)}
  const step=PI/6;
  for(let i=0;i<12;i++){
    const a=i*step,b=a+step;
    const tooth=z=>[point(a,.655,z),point(a+.077,1,z*.45),
      point(a+.214,.984,z*.45),point(b,.655,z)];
    const front=tooth(.06),back=tooth(-.06);
    // Diagonally split each tooth so a sliver of cyan follows the tip.
    tri(snow,front[0],front[1],front[2]);
    tri(ice,front[2],front[3],front[0]);
    for(let j=0;j<3;j++)quad(j===1?ink:j?blue:deep,
      front[j],back[j],back[j+1],front[j+1]);
    if(both){
      quad(snow,back[3],back[2],back[1],back[0]);
      tri(jade,[0,0,-.06],back[3],back[0]);
    }
    const band=(c,r,z,R,Z,turn=0)=>quad(c,point(a+turn,r,z),point(a,R,Z),point(b,R,Z),point(b+turn,r,z));
    band(ink,.57,.088,.655,.06);
    band(ink,.513,.097,.57,.088);
    band(i%4<2?coral:ink,.255,.103,.513,.097,-.32);
    band(ink,.176,.146,.255,.103);
    if(i%2===0){
      const c=a+step*2;
      quad(ice,point(a,.103,.16),point(a,.176,.146),point(c,.176,.146),point(c,.103,.16));
      tri(snow,[0,0,.16],point(a,.103,.16),point(c,.103,.16));
    }else tri(ink,point(a-step,.176,.146),point(a,.176,.146),point(b,.176,.146));
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geometry.computeVertexNormals();
  return new T.Mesh(geometry,lit);
}

// One rigid spray of diamond-shaped chips. Stretch and sweep backward
// while moving, then fold it into the slot at the end of travel.
export function sawSpray(){
  return solid(box=>{
    for(let i=0;i<5;i++){
      const x=.25+i*.235;
      box(-x,[.34,.59,.22,.82,.42][i],i%2?.2:-.1,
        .1+i*.014,.14+i*.049,.104,i%2?snow:ice,0,.56+i*.17);
    }
  },glow);
}

function build(){
  const track=solid(bed,lit),wheel=sawDisk(),spray=sawSpray();
  track.name='Rail bed';
  const sled=solid((box,drum,panel)=>{
    for(const s of sides){
      box(0,.197,s*.625,.92,.131,.553,ink,.09);
      panel(0,.266,s*.625,.749,.42,jade);
      panel(0,.271,s*.625,.35,.32,ice);
    }
  },lit);
  const cue=solid((box,drum,panel)=>{
    for(const s of sides)for(const d of sides)
      panel(s*.31,.049,d*.167,.67,.2,s>0?snow:coral,false,d*.61);
  },glow);
  return {track,wheel,sled,cue,spray};
}

let parts;
export function makeSawRail(){
  parts??=build();
  const root=new T.Group(),wheel=parts.wheel.clone(),sled=parts.sled.clone();
  const spray=parts.spray.clone(),cue=parts.cue.clone();
  root.name='rail';
  wheel.name='Bunker wheel';
  wheel.scale.setScalar(RAIL_RADIUS);
  root.add(parts.track.clone(),sled,wheel,cue,spray);
  function update(phase,p,t,reduce){
    const wind=phase==='wind',hit=phase==='strike',back=phase==='recover';
    const x=railOffset(phase,p);
    wheel.position.x=sled.position.x=x;
    // Let a few teeth peer out at rest. The blade dives clear of the
    // deck before the carriage snaps back. Peak height is two metres.
    wheel.position.y=wind?-1.31+.52*ease(p/.45)+.99*ease((p-.76)/.24):
      hit?.2:back?.2-2.07*ease(p/.32)+.56*ease((p-.91)/.09):-1.31;
    wheel.visible=wheel.position.y>-1.79;
    wheel.rotation.z=reduce?0:-PI*2*(t*.47+(wind?p*p:hit?2*p:0));
    cue.visible=wind;
    if(wind)cue.position.x=reduce?0:-3.08+7.28*ease(p);
    spray.visible=hit&&!reduce;
    if(spray.visible){
      spray.position.set(x-1.33,.13,.08);
      const amp=ease(p/.1)*ease((1-p)/.18);
      spray.scale.set(.94+.21*sin(t*23),amp*(.86+.21*sin(t*34)),1);
    }
  }
  update('idle',0,0,false);
  return {root,update};
}
