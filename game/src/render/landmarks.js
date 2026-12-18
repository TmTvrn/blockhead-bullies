import * as T from 'three';

const {PI,sin,cos}=Math;
const ink=0x12323b,petrol=0x1a4247,spruce=0x386163,seafoam=0x79b1a4,salmon=0xf99878;
const bronze=0x964f47,copper=0xd87749,peach=0xffb771,light=0xffebbc;
const pond=0x1c4149,pine=0x246059,jade=0x428f78,sage=0x91be89,mint=0xb1f1cd;
const sides=[-1,1];

// A rigid assembly costs one draw. The rims run clockwise looking down
// the local Y axis. Turning a drum onto its side gives the face of a dial.
function bake(draw,material){
  const xyz=[],rgb=[],position=new T.Vector3(),color=new T.Color(),rotation=new T.Euler();
  function tri(a,b,c){
    xyz.push(...a,...b,...c);
    for(let i=0;i<3;i++)rgb.push(color.r,color.g,color.b);
  }
  function prism(x,y,z,base,top,h,c,polygon,roll,pitch,yaw,open){
    rotation.set(pitch,yaw,roll,'YXZ');
    const rim=(r,dy)=>polygon.map(([u,v])=>{
      position.set(u*r,dy,v*r).applyEuler(rotation);
      return [position.x+x,position.y+y,position.z+z];
    });
    const a=rim(base,-h/2),b=rim(top,h/2);
    color.setHex(c);
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      if(top)tri(a[i],b[i],b[j]);
      if(base)tri(a[i],b[j],a[j]);
      if(open||i<2)continue;
      if(base)tri(a[0],a[i-1],a[i]);
      if(top)tri(b[0],b[i],b[i-1]);
    }
  }
  function box(x,y,z,w,h,d,c,cut=0,roll=0,pitch=0,yaw=0){
    const u=w/2,v=d/2,k=cut;
    const outline=k?[[-u+k,-v],[u-k,-v],[u,-v+k],[u,v-k],[u-k,v],[-u+k,v],[-u,v-k],[-u,-v+k]]:
      [[-u,-v],[u,-v],[u,v],[-u,v]];
    prism(x,y,z,1,1,h,c,outline,roll,pitch,yaw);
  }
  function drum(x,y,z,base,top,h,c,n=8,roll=0,pitch=0,yaw=0,open=false){
    const rim=Array.from({length:n},(_,i)=>{
      const a=(i+.5)*2*PI/n;
      return [cos(a),sin(a)];
    });
    prism(x,y,z,base,top,h,c,rim,roll,pitch,yaw,open);
  }
  const disc=(x,y,z,r,d,c,n=12)=>drum(x,y,z,r,r,d,c,n,0,PI/2);
  draw(box,drum,disc);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  return new T.Mesh(geo,material);
}

// The hands stay a minute short of midnight even as the pendulum swings.
function clock({box,drum},move){
  const tilt=.33,cy=7.3,cz=.08;
  box(0,3.02,-.35,5.3,3.62,3.8,spruce,.46);
  box(0,3.13,1.56,3.4,3.9,.17,ink);
  for(const s of sides){
    box(s*2.22,3.16,1.36,.92,4,.96,bronze,.15);
    box(s*2.22,3.04,1.86,.42,3.46,.09,copper);
    box(s*3.61,2.47,-.62,1.76,2.65,3.8,petrol,.32);
    for(let i=0;i<2;i++)box(s*3.61,2+i*.89,1.3,1.14,.44,.13,i?light:jade);
    box(s*3.61,3.86,-.62,2.07,.42,4.13,copper,.28);
    box(s*3.61,4.19,-.62,1.75,.32,3.8,peach,.28);
    // The two bells lean outwards, with the striker between them.
    const a=-s*.58;
    const bell=(u,lo,hi,h,c)=>drum(s*2.78-u*sin(a),10.35+u*cos(a),-.56,lo,hi,h,c,10,a);
    bell(-.73,.2,.2,1.32,ink);
    bell(-.23,1.71,1.71,.28,bronze);
    bell(.16,1.65,1.34,.57,copper);
    bell(.64,1.35,.65,.44,peach);
    bell(.97,.28,.28,.38,bronze);
  }
  box(0,10.15,-.56,.22,1.25,.25,petrol);
  box(0,10.8,-.56,1.42,.59,.68,copper,.13);
  box(0,4.55,-.13,6.57,.52,4.54,petrol,.57);
  box(0,4.85,-.13,6.8,.2,4.66,peach,.63);
  const dial=(d,r,h,c)=>drum(0,cy+d*sin(tilt),cz+d*cos(tilt),r,r,h,c,20,0,PI/2-tilt);
  dial(-.26,3.68,2.64,pine);
  dial(.91,3.75,.47,petrol);
  dial(1.21,3.54,.3,copper);
  dial(1.37,3.29,.11,peach);
  dial(1.46,2.99,.13,ink);
  function mark(a,d,r,w,h,c){
    const u=r*cos(a);
    box(-r*sin(a),cy+u*cos(tilt)+d*sin(tilt),cz-u*sin(tilt)+d*cos(tilt),w,h,.075,c,0,a,-tilt);
  }
  for(let i=0;i<12;i++)mark(i*PI/6,1.58,2.57,i%3?.16:.28,i%3?.37:.55,i%3?peach:light);
  mark(PI/360,1.68,.62,.26,1.94,copper);
  mark(PI/30,1.77,.92,.13,2.65,light);
  dial(1.87,.34,.2,peach);
  dial(2,.15,.11,bronze);
  const p=move((b,_,d)=>{
    b(0,-1,0,.19,2,.17,peach);
    d(0,-2.02,0,.73,.36,copper);
    d(0,-2.02,.22,.54,.13,peach);
    b(0,-2.02,.33,.4,.4,.12,light,0,PI/4);
  });
  p.position.set(0,4.29,2.17);
  return t=>{p.rotation.z=.41*sin(PI*t);};
}

// Copper Line's shuttle rides the elevated track beneath a winged rail badge.
function station({box,drum,disc},move){
  box(0,4.25,-1.44,8.68,6.41,2.71,pond,.45);
  for(const s of sides){
    const x=s*4.35;
    box(x,4.59,-1.19,1.12,6.89,2.95,jade,.28);
    box(x,7.91,-1.19,1.47,.51,3.34,bronze,.35);
    drum(x,8.79,-1.19,.87,.31,1.26,copper);
    drum(x,9.64,-1.19,.29,.29,.46,peach);
    box(x,6.75,.3,.44,1.19,.15,light);
    box(x,2.43,1.23,.97,2.71,2.92,pine,.19);
  }
  for(let i=-3;i<=3;i++){
    box(i*1.04,6.81,-.05,.81,1.34,.14,i%2?jade:sage);
    box(i*1.04,2.27,-.05,.73,1.7,.13,i%2?petrol:jade);
  }
  box(0,3.46,1.31,10.26,.53,3.33,bronze,.23);
  box(0,3.74,1.31,10.42,.19,3.47,copper,.23);
  box(0,3.9,1.34,10.1,.19,1.83,ink);
  box(0,7.69,-.95,8.63,.41,3.51,bronze,.23);
  box(0,7.98,-.95,8.91,.19,3.7,peach,.27);
  for(const s of sides){
    box(1.85*s,8.63,-.95,4.3,.67,3.42,pine,.19,-s*.34);
    for(let j=0;j<3;j++)
      box(s*(2.23-.17*j),9.48-.53*j,.81,2.8-.41*j,.41,.5,j?copper:peach,.08,s*.27);
  }
  disc(0,9.05,.82,1.79,.96,bronze);
  disc(0,9.05,1.34,1.58,.18,peach);
  disc(0,9.05,1.46,1.32,.15,pond);
  for(const s of sides)box(s*.45,9.05,1.57,.15,1.94,.13,light,0,s*.23);
  for(let j=0;j<3;j++)box(0,8.53+j*.49,1.64,1.65-j*.27,.14,.07,peach);
  const train=move((b,_,d)=>{
    for(const s of sides){
      d(1.78*s,-1.03,.07,.4,.94,ink,8);
      d(1.78*s,-1.03,.61,.21,.19,copper,8);
      b(s*2.83,-.49,0,.33,.47,1.74,peach,.1);
      // Diamond pantograph.
      for(const dir of sides)b(s*.38,1.78+.27*dir,0,.99,.12,.14,petrol,0,-s*dir*.59);
    }
    b(0,0,0,5.78,2.05,1.94,copper,.31);
    b(0,1.06,0,5.97,.34,2.13,pine,.38);
    b(0,-.42,0,5.86,.15,2,light,.32);
    b(0,-.93,0,5.92,.18,2,bronze,.32);
    for(let i=-2;i<=2;i++){
      b(i,0.28,.99,.94,.99,.15,bronze);
      b(i,.31,1.09,.76,.77,.06,i?light:pond);
    }
  });
  train.position.set(0,5.41,1.42);
  return t=>{train.position.x=1.97*sin(t*1.16);};
}

// Opaque bands of cut glass keep the conservatory cheap to draw. Its
// rooftop flower lifts its head a little further with each restored voice.
function garden({box,drum},move){
  box(0,2.31,-.25,7.87,2.6,4.9,pine,.74);
  for(let i=-2;i<=2;i++){
    box(i*1.24,2.38,2.21,1.06,1.98,.12,pond);
    box(i*1.24,2.36,2.32,.84,1.65,.14,i?jade:peach);
    box(i*1.24,2.36,2.44,.13,1.77,.15,pine);
  }
  box(0,3.69,-.25,8.26,.38,5.14,copper,.78);
  box(0,3.95,-.25,8.42,.18,5.19,peach,.81);
  drum(0,4.73,-.07,3.25,2.95,1.44,jade,10);
  drum(0,5.41,-.07,3.03,3.03,.16,pine,10);
  drum(0,5.95,-.07,2.96,2.21,1.04,sage,10);
  drum(0,6.45,-.07,2.32,2.32,.13,pine,10);
  drum(0,6.87,-.07,2.19,.78,.82,mint,10);
  drum(0,7.26,-.07,1.06,1.06,.26,copper,10);
  drum(0,7.73,-.07,.46,.31,.9,pine);
  for(let i=0;i<10;i++){
    const a=i*PI/5;
    for(const [r,y,len,angle] of [[2.99,4.72,1.5,-.2],[2.5,5.97,1.38,-.62],[1.46,6.89,1.64,-1.02]])
      box(r*sin(a),y,r*cos(a)-.07,.13,len,.17,pine,0,0,angle,a);
  }
  for(const s of sides){
    const x=s*4.03;
    drum(x,2.22,1.14,.84,1.05,2.06,bronze);
    drum(x,3.13,1.14,1.16,1.16,.42,peach);
    drum(x,3.95,1.14,1.14,.55,1.55,pine);
    drum(x,4.86,1.14,1.03,0,2.45,jade);
    drum(x,5.72,1.14,.68,0,1.94,sage);
    drum(s*1.48,7.67,-.3,.19,.79,2.58,pine,6,-s*1.06);
    drum(s*2.99,8.52,-.3,.79,0,1.06,jade,6,-s*1.06);
  }
  const flower=move((b,d,dc)=>{
    for(let i=0;i<7;i++){
      const a=i*2*PI/7;
      const petal=(r,lo,hi,h,c)=>d(-r*sin(a),r*cos(a),0,lo,hi,h,c,6,a);
      petal(1.45,.38,.94,1.69,i%2?seafoam:salmon);
      petal(2.55,.94,.42,.54,i%2?salmon:0xffc9b0);
    }
    dc(0,0,.18,1.21,1.73,bronze,10);
    dc(0,0,1.06,1,.27,peach,10);
    b(0,0,1.24,.73,.73,.18,light,0,PI/4);
  });
  flower.position.set(0,9.04,.05);
  return (t,n)=>{
    flower.rotation.x=-.1-.098*n+.092*sin(t*1.6);
    flower.rotation.z=.2*sin(t*1.05);
    flower.scale.setScalar(.85+.045*n);
  };
}

function gramophone({box,drum,disc},move){
  box(0,2.61,0,9.5,3,5.38,spruce,.68);
  box(0,2.61,2.7,7.81,2.51,.17,petrol);
  for(let i=-6;i<=6;i++){
    const h=1.02+.88*(.5+.5*cos(i*1.98));
    box(i*.55,2.61,2.83,.32,h,.18,i%2?copper:peach);
  }
  box(0,4.23,0,9.73,.58,5.83,bronze,.64);
  box(0,4.58,0,9.84,.19,5.98,peach,.72);
  // The sound travels up the neck then opens toward the viewer's left.
  drum(2.64,6.33,-1.31,.69,.69,3.54,copper);
  drum(2.64,5.05,-1.31,1.02,.95,.77,bronze);
  disc(2.64,8.12,-1.31,.86,1.48,peach,8);
  const yaw=-1.03,pitch=PI/2-.52;
  function horn(d,r0,r1,length,c,open=true){
    const r=sin(pitch)*d;
    drum(2.64+sin(yaw)*r,8.12+cos(pitch)*d,-1.31+cos(yaw)*r,r0,r1,length,c,12,0,pitch,yaw,open);
  }
  horn(.88,.45,.96,1.76,bronze,false);
  horn(2.04,.96,1.49,.56,copper);
  horn(2.64,1.49,2.34,.64,peach);
  horn(3.16,2.34,3.71,.4,copper);
  horn(3.47,3.71,3.71,.22,peach);
  horn(3.61,3.71,3.36,.06,peach);
  // Build back down the inside with reversed winding so the horn has
  // a real throat when seen from the path along the side of the mill.
  horn(3.46,3.36,2.12,-.36,bronze);
  horn(2.96,2.12,1.25,-.64,spruce);
  horn(2.21,1.25,.71,-.86,petrol);
  horn(1.77,.71,.71,.04,ink,false);
  // Tone arm reaching across the edge of the platter.
  drum(3.46,5.12,1.65,.57,.53,.99,spruce);
  box(2.18,5.56,1.43,2.73,.26,.32,copper,0,0,0,-.16);
  box(.75,5.4,1.22,.71,.51,.56,light,.09);
  const record=move((b,d)=>{
    d(0,-.19,0,2.94,2.94,.32,petrol,20);
    d(0,.015,0,2.95,2.95,.15,ink,20);
    d(0,.12,0,1.09,1.09,.13,copper,16);
    d(0,.21,0,.21,.21,.24,peach);
    for(const s of sides){
      b(s*.63,.19,0,.25,.02,.25,light,0,0,0,PI/4);
      for(let j=0;j<3;j++)
        b(s*(1.45+j*.53),.106,0,.33,.029,.65+j*.32,spruce,0,0,0,.12);
    }
  });
  record.position.set(-1.35,5,0);
  return t=>{record.rotation.y=-t*2.15;};
}

function harbor({box,drum},move){
  const level=(y,r0,r1,h,c)=>drum(-1.67,y,-.38,r0,r1,h,c,10);
  level(1.62,2.56,2.46,.96,pond);
  for(let i=0;i<4;i++)
    level(2.82+i*1.46,2.17-.19*i,1.98-.19*i,1.46,i%2?0xffcb94:copper);
  for(let j=0;j<3;j++){
    box(-1.67,3.04+j*1.94,1.6-j*.24,.82,1.07,.18,pond,0,0,-.13);
    box(-1.67,3.04+j*1.94,1.69-j*.24,.51,.76,.12,j?light:jade,0,0,-.13);
  }
  level(8.02,1.49,2.04,.62,pine);
  level(8.43,2.12,2.12,.28,jade);
  level(8.69,1.53,1.53,.3,bronze);
  level(9.62,1.22,1.22,1.78,peach);
  level(10.58,1.84,1.84,.27,pond);
  level(11.34,1.89,.34,1.32,pine);
  level(12.22,.16,.16,.77,bronze);
  level(12.75,.36,.19,.46,peach);
  // Low waves under the little schooner.
  for(let j=0;j<3;j++){
    box(2.56,1.34+.21*j,-.93+j*1.33,4.79,.36,2.06,j%2?pine:jade,.4);
    for(let k=0;k<3;k++)
      box(1.13+k*1.48,1.63+.21*j,-.17+j*1.33,1.13,.19,.68,mint,.16,0,0,.16);
  }
  const lamp=move((b,_,dc)=>{
    for(let i=0;i<6;i++)b(1.34*sin(i*PI/3),0,1.34*cos(i*PI/3),.16,1.82,.16,pond);
    for(const s of sides){
      dc(0,0,s*1.28,.85,.44,copper,8);
      dc(0,0,s*1.56,.68,.27,light,8);
    }
  });
  lamp.position.set(-1.67,9.64,-.38);
  const ship=move((b,d)=>{
    b(0,.09,0,3.74,.51,1.92,petrol,.61);
    b(0,.52,0,4.51,.58,2.22,copper,.71);
    b(0,.9,0,4.73,.19,2.35,peach,.76);
    b(-.29,3.51,0,.18,5.48,.2,bronze);
    // A four-sided cone laid broadside forms each folded sail.
    d(.85,3.49,0,1.67,0,4.18,light,4,.37);
    d(-1.19,2.91,0,1.16,0,2.84,sage,4,-.41);
    b(.43,6.14,0,1.46,.62,.17,salmon,0,-.11);
  });
  ship.position.set(2.43,2.22,.42);
  return t=>{
    lamp.rotation.y=t*1.19;
    ship.position.y=2.22+.097*sin(2*t);
    ship.rotation.z=.079*sin(t*2+.6);
  };
}

function palace({box,drum,disc},move){
  box(0,4.12,-.42,7.47,5.98,4.93,spruce,.5);
  box(0,7.01,-.42,7.7,.51,5.1,bronze,.53);
  box(0,7.46,-.42,7.97,.33,5.25,peach,.59);
  for(const s of sides){
    const x=s*3.85;
    const turret=(y,r0,r1,h,c)=>drum(x,y,-.04,r0,r1,h,c);
    turret(3.98,1.32,1.32,5.67,petrol);
    turret(1.77,1.57,1.35,1.19,spruce);
    turret(6.94,1.34,1.62,.76,seafoam);
    turret(7.39,1.69,1.69,.22,copper);
    turret(8.82,1.61,.05,2.68,pine);
    turret(10.29,.29,.29,.41,peach);
    box(x,4.81,1.18,.68,1.91,.15,spruce);
    box(x,4.89,1.31,.38,1.45,.16,light);
    box(s*2.34,4.55,2.13,.47,4.85,.43,seafoam,.07);
    for(let i=0;i<2;i++)box(s*(.91+i*1.59),7.96,1.41,.95,.74,.96,spruce,.13);
  }
  // Crown Court's sealed portal.
  for(const [r,z,c] of [[2.1,2.13,petrol],[1.85,2.34,copper],[1.63,2.51,peach],[1.43,2.68,pond]]){
    disc(0,4.13,z,r,.19,c);
    box(0,2.72,z+.013,r*1.94,2.88,.19,c);
  }
  box(0,3.23,2.82,.13,4.39,.13,ink);
  for(const s of sides)box(.38*s,3.22,2.92,.28,.28,.17,peach,0,PI/4);
  box(0,6.59,2.16,.76,.76,.52,salmon,0,PI/4);
  const crown=move((b,d)=>{
    d(0,0,0,2,2.12,.49,bronze,10);
    d(0,.41,0,2.03,2.31,.64,copper,10);
    d(0,.78,0,2.43,2.43,.19,peach,10);
    for(let i=0;i<5;i++){
      const a=i*2*PI/5,x=sin(a),z=cos(a),h=i?2.13:2.75;
      d(2.11*x,.79+h/2,2.11*z,1.25,0,h,peach,4,0,.18,a);
      d(2.35*x,.86+h,2.35*z,.37,.3,.57,light,6);
      b(2.28*x,.42,2.28*z,.65,.65,.31,i?mint:salmon,0,PI/4,0,a);
    }
  });
  crown.position.y=8.76;
  return t=>{
    crown.position.y=8.76+.22*sin(t*1.95);
    crown.rotation.set(-.28,.27*sin(t*1.36),.083*sin(t*1.6));
  };
}

const sites=[clock,station,garden,gramophone,harbor,palace];

export function makeLandmark(district){
  if(!Number.isInteger(district)||district<0||district>=sites.length)
    throw new RangeError(`Invalid landmark district: ${district}`);
  const root=new T.Group();
  const lit=new T.MeshLambertMaterial({vertexColors:true});
  function move(draw){
    const mesh=bake(draw,lit);
    root.add(mesh);
    return mesh;
  }
  let animate;
  move((box,drum,disc)=>{
    box(0,.38,0,10.21,.76,6.07,ink,.57);
    box(0,.96,0,10.51,.57,6.26,petrol,.63);
    box(0,1.14,0,10.55,.15,6.32,copper,.63);
    for(const s of sides)box(s*3.66,.54,3.02,1.32,.27,.19,bronze);
    for(let i=0;i<4;i++)box((i-1.5)*1.42,.55,3.1,.65,.65,.14,spruce,0,PI/4);
    animate=sites[district]({box,drum,disc},move);
  });
  // One stud per voice. Revealing the fronts never rebuilds geometry.
  const lights=bake(box=>{
    for(let i=0;i<4;i++)box((i-1.5)*1.42,.55,3.2,.48,.48,.11,light,0,PI/4);
  },new T.MeshBasicMaterial({vertexColors:true}));
  root.add(lights);
  function update(t,restored=0,reduce=false){
    const count=Math.min(4,Math.max(0,restored));
    lights.visible=count>0;
    lights.geometry.setDrawRange(0,count*lights.geometry.attributes.position.count/4);
    animate(reduce?0:t,count);
  }
  update(0);
  return {root,update};
}
