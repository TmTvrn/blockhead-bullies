import * as T from 'three';
import { MAX_KEYS } from './relay.js';

const { PI, sin, cos, min, max, atan2 } = Math;
const plum=0x52395f, grape=0x39284d, ink=0x17152e, mauve=0x89658b, bronze=0x9c5150;
const copper=0xe77a4b, apricot=0xffb571, cream=0xfff0c5, jade=0x25716c, cyan=0x75ffde;
const smooth=t=>{const p=max(0,min(1,t));return p*p*(3-2*p)};
const tint = new T.Color();

// Bake every rigid piece into one flat-shaded vertex-colour mesh. Chamfered
// organ keys and octagonal brass pipes share the same polygon extruder.
export function solid(draw,material) {
  const xyz=[],rgb=[];
  function prism(x,y,z,h,c,base,top,tilt=0) {
    const ct=cos(tilt),st=sin(tilt);
    const ring=(outline,dy)=>outline.map(([u,v])=>[x+u*ct-dy*st,y+dy*ct+u*st,z+v]);
    const a=ring(base,-h/2),b=ring(top,h/2);
    tint.setHex(c);
    function tri(i,j,k){
      xyz.push(...i,...j,...k);
      for(let n=0;n<3;n++)rgb.push(tint.r,tint.g,tint.b);
    }
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      tri(a[i],b[i],b[j]);tri(a[i],b[j],a[j]);
      if(i>1){tri(a[0],a[i-1],a[i]);tri(b[0],b[i],b[i-1])}
    }
  }
  function box(x,y,z,w,h,d,c,cut=0,tilt=0,yaw=0) {
    const u=w/2,v=d/2,k=cut;
    const p=k?[[-u+k,-v],[u-k,-v],[u,-v+k],[u,v-k],[u-k,v],[-u+k,v],[-u,v-k],[-u,-v+k]]
      :[[-u,-v],[u,-v],[u,v],[-u,v]];
    const q=yaw?p.map(([a,b])=>[a*cos(yaw)+b*sin(yaw),b*cos(yaw)-a*sin(yaw)]):p;
    prism(x,y,z,h,c,q,q,tilt);
  }
  function drum(x,y,z,r0,r1,h,c,n=8) {
    const rim=r=>Array.from({length:n},(_,i)=>{
      const a=(i+.5)*2*PI/n;
      return [r*cos(a),r*sin(a)];
    });
    prism(x,y,z,h,c,rim(r0),rim(r1));
  }
  // Fixed views see only the front of windows and the top of inlays.
  // Give each one two triangles instead of six faces of a thin box.
  function panel(x,y,z,w,d,c,upright=false,a=0){
    const ct=cos(a),st=sin(a);
    tint.setHex(c);
    for(const i of [0,2,1,1,2,3]){
      const u=(i&1?.5:-.5)*w,v=(i&2?.5:-.5)*d;
      if(upright)xyz.push(x+u,y-v,z);
      else xyz.push(x+u*ct+v*st,y,z+v*ct-u*st);
      rgb.push(tint.r,tint.g,tint.b);
    }
  }
  draw(box,drum,panel);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();
  return new T.Mesh(g,material);
}

function key(box,drum){
  drum(0,-2.13,0,.57,.57,2.98,0x472d58);
  drum(0,-1.46,0,.61,.61,.24,bronze);
  drum(0,-.92,0,.74,.9,.47,plum);
  box(0,-.65,0,1.78,.19,1.78,copper,.28);
  box(0,-.45,0,1.93,.3,1.93,0x26495b,.26);
  box(0,-.27,0,2,.11,2,0x34998a,.24);
  box(0,-.14,0,2,.17,2,jade,.21);
  box(0,-.06,0,1.93,.095,1.93,0xb8e8bf,.19);
  box(0,-.016,0,1.79,.031,1.79,0x80c8a9,.16);
  for(const s of [-1,1]){
    box(s*.72,.003,0,.043,.008,1.02,0x59a592,.015);
    box(0,.003,s*.77,.34,.008,.1,cream,.04);
  }
}

export function bell(box,drum){
  drum(0,-.83,0,.15,.25,.27,apricot);
  drum(0,-.56,0,.94,.91,.17,bronze);
  drum(0,-.42,0,.99,.93,.17,cream);
  drum(0,-.04,0,.85,.69,.63,copper);
  drum(0,.39,0,.69,.4,.29,apricot);
  drum(0,.55,0,.29,.29,.13,bronze);
  box(0,-.025,.65,1.24,.68,.35,ink,.065);
  for(const s of [-1,1])box(s*.48,-.16,.828,.14,.07,.04,copper);
}

export function note(box,drum,color=cream){
  box(-.08,-.14,-.095,.47,.375,.15,grape,.07);
  box(.065,.16,-.095,.197,.75,.15,grape);
  box(.22,.39,-.095,.46,.27,.15,grape,0,-.36);
  box(-.08,-.14,0,.39,.29,.15,color,.07);
  box(.065,.16,0,.104,.65,.15,color);
  box(.22,.39,0,.37,.18,.15,color,0,-.36);
}

function batch(parent,part){
  const mesh=new T.InstancedMesh(part.geometry,part.material,MAX_KEYS);
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(mesh);
  return mesh;
}

export function makeRelayView(scene) {
  const group=new T.Group();
  group.name='Choir loft';
  group.visible=false;
  scene.add(group);
  const lit=new T.MeshLambertMaterial({vertexColors:true});
  const glow=new T.MeshBasicMaterial({vertexColors:true});
  const keys=batch(group,solid(key,lit));
  keys.setColorAt(0,tint.setHex(0xffffff));
  const rails=batch(group,solid(box=>{
    for(const s of [-1,1]){
      box(.67*s,-.44,0,.14,.11,2,bronze);
      for(const end of [-1,1])box(.67*s,-.34,end*.97,.19,.12,.1,apricot);
    }
  },lit));
  const arrows=batch(group,solid(box=>{
    for(const s of [-1,1]){
      box(s*.149,.011,0,.43,.01,.17,jade,0,0,s*.62);
      box(s*.149,.011,-.29,.43,.01,.13,jade,0,0,s*.62);
    }
  },lit));
  const guide=solid((box,drum)=>note(box,drum),glow);
  const socket=solid((box,drum)=>{
    drum(0,.006,0,1.49,1.49,.004,bronze);
    drum(0,.01,0,1.39,1.39,.004,apricot);
    drum(0,.014,0,1.23,1.23,.004,cream);
    drum(0,.018,0,1.12,1.12,.004,copper);
    box(0,.021,0,.58,.002,.58,cream,0,0,PI/4);
  },glow);
  const stage=new T.Group();
  const kid=new T.Group();
  const shell=solid(bell,lit);
  // Four silhouettes per district, from a single pom to a little tiara.
  const crests=Array.from({length:4},(_,i)=>solid((box,drum)=>{
    if(i===0 || i===3)box(0,.76,0,.34,.34,.32,cream,0,PI/4);
    if(i===1)drum(0,.745,0,.325,.2,.26,cyan);
    if(i>=2)for(const s of [-1,1])
      box(.25*s,.71,0,.21,i===2?.43:.25,.17,cream,0,-s*.5);
  },lit));
  const hush=solid(box=>{
    for(const s of [-1,1]){
      box(s*.261,.073,.85,.11,.23,.042,cyan,0,s*.24);
      box(0,-.165,.85,.215,.079,.042,cream,0,s*.71);
    }
  },glow);
  const sing=solid((box,drum)=>{
    for(const s of [-1,1])for(const dir of [-1,1])
      box(s*.285+dir*.066,.097,.85,.16,.079,.052,cyan,0,-dir*.82);
    drum(0,-.126,.855,.113,.113,.191,cream);
  },glow);
  const perch=solid((box,drum)=>{
    drum(0,-1.95,0,.56,.83,3,grape);
    drum(0,-.56,0,1.13,1.24,.42,bronze);
    drum(0,-.26,0,1.42,1.42,.28,plum);
    drum(0,-.09,0,1.34,1.34,.11,copper);
    drum(0,-.012,0,1.19,1.19,.09,grape);
  },lit);
  const clamp=solid(box=>{
    box(0,.7,0,.28,1.5,.66,plum,.09);
    box(-.1,1.23,0,.56,.66,.78,bronze,.09);
    box(-.1,1.62,0,.59,.17,.81,apricot,.09);
    box(-.1,1.22,.4,.25,.25,.06,cyan,0,PI/4);
  },lit);
  const wing=solid(box=>{
    box(.28,.08,0,.75,.23,.28,cream,.06,.34);
    box(.23,-.16,0,.6,.16,.26,apricot,.06,.12);
  },lit);
  const wings=[wing,wing.clone()],clasps=[clamp,clamp.clone()],notes=[guide.clone(),guide.clone()];
  // The pulse reaches Pip’s foot ring at the same instant the guard is tested.
  const ripple=new T.Group();
  const planes=[
    new T.Plane(new T.Vector3(1,0,0),9.92),new T.Plane(new T.Vector3(-1,0,0),9.92),
    new T.Plane(new T.Vector3(0,0,1),6.2),new T.Plane(new T.Vector3(0,0,-1),6.2)
  ];
  function ring(inner,outer,y,color){
    const mesh=new T.Mesh(new T.RingGeometry(inner,outer,56),
      new T.MeshBasicMaterial({color,clippingPlanes:planes}));
    mesh.rotation.x=-PI/2;
    mesh.position.y=y;
    ripple.add(mesh);
    return mesh;
  }
  ring(.84,1,.062,ink);
  const band=ring(.875,.985,.068,apricot);
  ring(.962,.98,.074,cream);
  stage.add(perch,kid,...clasps,...notes,ripple);
  kid.add(shell,hush,sing,...wings,...crests);
  group.add(guide,stage,socket);
  const pose=new T.Object3D();
  function update(r,t){
    group.visible=!!r;
    if(!r)return;
    const age=r.celebrate;
    const free=smooth(age/.32);
    const up=sin(PI*min(1,age/.96));
    keys.count=r.pads.length;
    rails.count=arrows.count=0;
    guide.visible=!r.rescued && r.on!==r.last;
    for(let i=0;i<r.pads.length;i++){
      const p=r.pads[i],next=r.pads[i+1],s=p.half;
      pose.rotation.set(0,0,0);
      pose.position.set(p.x,0,p.z);
      pose.scale.set(s,1,s);
      pose.updateMatrix();
      keys.setMatrixAt(i,pose.matrix);
      keys.setColorAt(i,tint.setHex(i<=r.furthest?0xe1ffff:0xffffff));
      if(next){
        pose.rotation.y=atan2(next.x-p.x,next.z-p.z);
        pose.updateMatrix();
        arrows.setMatrixAt(arrows.count++,pose.matrix);
      }
      if(p.amplitude){
        pose.rotation.y=0;
        pose.position.z=p.base;
        pose.scale.z=s+p.amplitude;
        pose.updateMatrix();
        rails.setMatrixAt(rails.count++,pose.matrix);
      }
      if(i===r.on+1){
        guide.position.set(p.x,1+.13*sin(5*t),p.z);
        guide.rotation.set(-.43,.41*sin(t*2),.16*sin(t*4));
        guide.scale.setScalar(1.4);
      }
    }
    keys.instanceMatrix.needsUpdate=keys.instanceColor.needsUpdate=true;
    rails.instanceMatrix.needsUpdate=arrows.instanceMatrix.needsUpdate=true;
    const goal=r.pads[r.last];
    socket.position.set(goal.x,0,goal.z);
    stage.position.set(r.bell.x,0,r.bell.z);
    const charge=r.on===r.last && !r.wave ? smooth(1-r.delay/.48):0;
    const chime=r.wave ? sin(PI*min(1,r.wave/1.4)):0;
    kid.position.y=1.35+.063*sin(3*t)-.17*charge+.22*chime+1.3*up;
    kid.rotation.set(-.43+.07*charge,(r.bell.x<0?.17:-.17)*(1-free),(.08+.14*free)*sin(t*(4+6*free)));
    kid.scale.set(1+.14*charge,1-.18*charge+.11*chime,1);
    hush.visible=!r.rescued;
    sing.visible=r.rescued;
    for(let i=0;i<crests.length;i++)crests[i].visible=i===r.index%4;
    for(let i=0;i<2;i++){
      const s=2*i-1;
      const wing=wings[i],clasp=clasps[i],note=notes[i];
      wing.position.set(.79*s,-.1,0);
      wing.scale.x=clasp.scale.x=s;
      wing.rotation.z=s*(-1.22+free*(1.6+.49*sin(18*t)));
      clasp.position.set(1.18*s,0,0);
      clasp.rotation.z=-s*free*1.42;
      note.visible=r.rescued;
      note.position.set(s*(1.32+age*.74),2.5*free+age*.82,-.12);
      note.rotation.set(-.44,0,s*.3);
      note.scale.setScalar(1.3*up);
    }
    ripple.visible=r.wave>0 && !r.rescued;
    ripple.scale.set(r.wave,1,r.wave);
    band.material.color.setHex(r.missed?mauve:r.until<.15?cyan:copper);
  }
  return {update};
}
