import * as T from 'three';
import {rail as ink,ivory} from './palette.js';
import {solid} from './relayView.js';

const {abs,cos,sin,PI,min,max}=Math;
const beat=60/111,wind=2.25,roll=3.375,idle=2,cycle=9;
const duration=beat*roll,travel=10.8,radius=1.1,half=7;
const plum=0x462755,berry=0x8b2856;
const pink=0xfa5081,rose=0xff9987,mint=0x66ffcf;
const sides=[-1,1],clamp=x=>min(1,max(0,x));
const ease=x=>{const u=clamp(x);return u*u*(3-2*u)};

// The upper bell and the two approach lanes are outside the sweep.
// Only the leading edge has teeth. Jumping over it clears that whole pass.
export function createCrownSweep(surface){
  const {x,y}=surface,from=surface.z-3.3;
  return {kind:'crown',surface,x,home:x,y,z:from,from,scale:1,r:radius,halfWidth:half,
    phase:'idle',p:0,until:Infinity,contacts:new Set()};
}
function distance(phase,p){
  return phase==='strike'?p*travel:phase==='recover'?travel:0;
}

export function updateCrownSweep(f,m){
  if(f.soundcheck?.hit){
    // The returning keyboard drops the spikes where they are. Retire
    // the warning and collision on the same frame.
    if(m.phase!=='muted'){
      m.drop=m.phase==='strike'?1:m.phase==='wind'?ease(m.p/.52):
        m.phase==='recover'?1-ease(m.p/.46):0;
      m.contacts.clear();
      m.phase='muted';
      m.until=Infinity;
    }
    m.p=m.drop*(1-ease((f.time-f.soundcheck.hit)/.31));
    return;
  }
  const h=f.hero,t=f.time/beat%cycle,start=idle+wind,end=start+roll;
  const last=m.phase;
  m.phase=t<idle?'idle':t<start?'wind':t<end?'strike':'recover';
  m.p=t<idle?t/idle:t<start?(t-idle)/wind:t<end?(t-start)/roll:(t-end)/(cycle-end);
  m.z=m.from+distance(m.phase,m.p);
  const live=m.phase==='strike',near=abs(h.x-m.x)<half+5&&abs(h.z-m.z)<14;
  m.until=m.phase==='wind'?(start-t)*beat:Infinity;
  if(!live)m.contacts.clear();
  if(last!==m.phase&&near&&(live||m.phase==='wind')){
    f.event(live?'stamp':'lock',{x:m.x,y:m.y-f.height,z:m.z},'',live?.8:.5);
  }

  // Predict the first frame of overlap with the same edge painted below.
  // During travel a player can also step into the side of the drum.
  const ahead=h.z-m.z-m.r;
  if(abs(h.x-m.x)<=half&&!m.contacts.has(h)&&h.z>=m.z-m.r&&h.z<=m.from+travel+m.r){
    if(live&&ahead<=0){
      m.contacts.add(h);
      f.threat({x:h.x,z:m.z},true);
    }else if(live||m.phase==='wind'){
      const due=(live?0:m.until)+max(0,ahead)*duration/travel;
      f.dangerIn=min(f.dangerIn,due);
    }
  }
  if(!live)return;
  for(const a of f.foes){
    if(!a.hp||a.dormant||a.y<-.35||a.y>1.55||m.contacts.has(a))continue;
    if(abs(a.x-m.x)>half||abs(a.z-m.z)>m.r)continue;
    m.contacts.add(a);
    f.damage(a,5,{x:a.x,z:m.z},'BANK!');
  }
}

export function drawCrownWarning(f,m,d,still=false){
  if(m.phase==='muted'){
    // The keys land in the near slot. Light both tracks from the middle
    // out, so even an already retracted roller visibly switches off.
    const age=f.time-f.soundcheck.hit;
    for(const z of [m.from+travel,m.from]){
      const u=still?1:ease((age-(z===m.from?.11:0))/.28);
      if(!u)continue;
      d.strip(m.x,z,13.64*u,.46,0,mint,.88);
      d.strip(m.x,z,13.64*u,.13,0,ivory,.9);
    }
    return;
  }
  const wind=m.phase==='wind',hit=m.phase==='strike';
  if(!wind&&!hit)return;
  const h=f.hero,caught=hit&&m.contacts.has(h)&&h.inv&&h.riposte;
  const color=caught?mint:hit||m.p>.79?0xff4625:0xffae32;
  const back=m.z-m.r,front=m.z+m.r,end=m.from+travel+m.r;
  const mid=(end+back)/2,len=end-back,w=half*2;
  d.strip(m.x,mid,w,len,0,color,hit?.074:.11+.065*m.p);
  d.strip(m.x,m.z,w,m.r*2,0,color,hit?.46:.23);
  for(const s of sides){
    const x=m.x+s*half;
    d.strip(x,mid,.24,len,0,ink);
    d.strip(x,mid,.11,len,0,color);
    // Keep the middle clear for the Conductor's spell. One moving pair
    // tracks the actual teeth instead of a repeated pattern on the floor.
    if(end-front>1.35){
      d.arrow(x-s*.81,front+.86,0,1.16,ink);
      d.arrow(x-s*.81,front+.86,0,.83,caught?mint:ivory);
    }
  }
  // A quiet stop line at the far slot and a solid, bright advancing edge.
  // Keep the whole stroke inside the same leading bound as the simulation.
  d.strip(m.x,end-.08,w,.16,0,ink,.76);
  d.strip(m.x,front-.19,w,.38,0,ink);
  d.strip(m.x,front-.19,w,.26,0,color);
  if(!caught&&(hit||m.p>.79))d.strip(m.x,front-.19,w,.094,0,ivory);
}

// Three distinct crowns, with a quarter turn of dark barrel between
// each sweep. The middle group strikes halfway between the outer two.
function roller(material){
  const xyz=[],rgb=[],color=new T.Color();
  function tri(c,a,b,d){
    color.setHex(c);
    xyz.push(...a,...b,...d);
    for(let i=0;i<3;i++)rgb.push(color.r,color.g,color.b);
  }
  function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,a,d,e)}
  const point=(x,r,a)=>[x,r*cos(a),r*sin(a)];
  const step=PI/4;
  for(let k=0;k<8;k++){
    const a=k*step,b=a+step,c=a+step*.5;
    // Concentric bands keep the barrel legible while it rolls toward Pip.
    const band=(l,r,from,to,tint)=>quad(tint,point(l,from,a),point(l,from,b),point(r,to,b),point(r,to,a));
    band(-5.97,5.97,.57,.57,ink);
    for(const s of sides){
      const rim=(l,r,from,to,tint)=>s>0?band(l,r,from,to,tint):band(-r,-l,to,from,tint);
      rim(5.97,6.18,.57,.89,plum);
      rim(6.18,6.67,.89,.89,pink);
      rim(6.67,6.83,.89,.89,ivory);
      rim(6.83,7,.89,.69,ink);
      tri(berry,point(s*7,.69,s>0?a:b),point(s*7,.69,s>0?b:a),[7*s,0,0]);
    }
    // Broad triangular cuts share a common root. Stagger by one facet
    // to keep the silhouette at the contact radius throughout the roll.
    for(const row of [-1,0,1]){
      if((row===0)!==(k%2===1))continue;
      for(const d of [-1,0,1]){
        const x=row*4+d*1.03;
        const tip=point(x+.43*d,d?1.02:radius,c);
        const left=point(x-.54,.55,c),right=point(x+.54,.55,c);
        const far=point(x,.57,a),near=point(x,.57,b);
        tri(d?rose:ivory,far,left,tip);
        tri(d?ivory:rose,right,far,tip);
        tri(d?berry:pink,near,right,tip);
        tri(d?pink:ivory,left,near,tip);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();
  return new T.Mesh(g,material);
}

function parts(){
  const lit=new T.MeshLambertMaterial({vertexColors:true});
  const glow=new T.MeshBasicMaterial({vertexColors:true});
  const bed=solid((box,drum,panel)=>{
    for(const z of [0,travel]){
      box(0,-.037,z,14.58,.09,1.71,ink,.38);
      for(const s of sides){
        panel(0,.014,z+s*.682,13.66,.12,berry);
        panel(s*6.42,.018,z,.43,.8,plum);
      }
    }
  },lit);
  bed.name='Crown bed';
  const spray=solid(box=>{
    for(const s of sides)for(let i=0;i<4;i++)
      box(s*(6.58-i*.22),.15+.24*((i+1)%3),-.88-i*.25,.125,.18+i*.025,.36,
        i%2?pink:ivory,0,s*(.24+i*.28));
  },glow);
  return {bed,spray,barrel:roller(lit)};
}

let source;
export function makeCrownSweep(){
  source??=parts();
  const root=new T.Group(),bed=source.bed.clone(),spray=source.spray.clone(),barrel=source.barrel.clone();
  root.name='crown';barrel.name='Crown roller';
  root.add(bed,barrel,spray);
  function update(phase,p,t,reduce,stoppedAt=0){
    const wind=phase==='wind',hit=phase==='strike',back=phase==='recover';
    const run=phase==='muted'?stoppedAt:distance(phase,p);
    // Keep both slots riveted to the ground while the root follows contact.
    bed.position.z=-run;
    const lift=wind?ease(p/.52):hit?1:back?1-ease(p/.46):phase==='muted'&&!reduce?p:0;
    const cock=wind?ease((p-.33)/.45)*(1-ease((p-.86)/.14)):0;
    const snap=wind&&!reduce?sin(PI*clamp((p-.17)/.44)):0;
    barrel.visible=lift>0;
    barrel.scale.y=max(.01,lift+.1*snap-.13*cock);
    barrel.position.set(0,.75*lift+.15*snap,-.24*cock);
    barrel.rotation.x=PI/8+(reduce?0:run/.82-.71*cock);
    spray.visible=hit&&!reduce;
    if(spray.visible){
      const s=ease(p/.12)*ease((1-p)/.09);
      spray.scale.set(1, s*(1+.27*sin(t*25)),s);
    }
  }
  update('idle',0,0,false);
  return {root,update};
}
