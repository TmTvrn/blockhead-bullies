import { HOLE, LAYOUT } from '../../layout.js';

export const info = { id:'pool-surface', size:[9,.6,9], triangles:14000 };
const { sin, cos, hypot, exp } = Math;
const bell = x => exp(-x*x);

export function make({T,own}) {
  const [ox,,oz]=LAYOUT.find(p=>p.id===info.id).at;
  const path=new T.CatmullRomCurve3(HOLE.map(([x,z])=>new T.Vector3(x-ox,0,z-oz)),true);
  // Rays from inside the notch to just behind the shaft. The perimeter
  // folds down under itself to form the underside of the pool.
  const count=138, rows=45, xyz=[], faces=[],baseFaces=[], samples=[];
  const outline=Array.from({length:count},(_,i)=>path.getPointAt(i/count));
  const vertex=(x,z,level,mobility)=>{
    xyz.push(x,level,z);
    // Impacts measured at the bases of the boot and screw spills.
    const a=hypot(x+.707,z+.215), b=hypot(x-2.701,z+1.607);
    samples.push([x,z,level,mobility,a,b,bell(a/.28)+bell(b/.28),.032*bell(a/1.04),.030*bell(b/.91)]);
  };
  vertex(0,.85,0,1);
  for(let j=1;j<=rows+5;j++) {
    const [r,h,m]=j<=rows ? [j/rows,.077*bell((j-rows)/2.7),1-.5*bell((j-rows)/2.5)] :
      [[1.026,.096,.45],[1.065,.074,.27],[1.105,-.036,0],[1.106,-.183,0],[1.084,-.231,0]][j-rows-1];
    for(const {x,z} of outline) vertex(x*r,.85+(z-.85)*r,h,m);
    for(let i=0;i<count;i++) {
      const a=1+(j-1)*count+i,b=1+(j-1)*count+(i+1)%count;
      if(j===1) faces.push(0,b,a);
      else faces.push(a-count,b-count,b,a-count,b,a);
      if(j===rows+5) baseFaces.push(count,i,(i+1)%count);
    }
  }
  const base=new T.BufferGeometry();
  base.setAttribute('position',new T.Float32BufferAttribute([...xyz.slice(-3*count),0,-.231,.85],3));
  base.setIndex(baseFaces);
  base.computeVertexNormals();
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setIndex(faces);
  g.attributes.position.setUsage(T.DynamicDrawUsage);
  function swell(mesh,t) {
    const p=mesh.attributes.position;
    for(let i=0;i<samples.length;i++) {
      const [x,z,h,m,a,b,contact,wa,wb]=samples[i];
      if(!m) continue;
      const broad=.038*sin(3*x+1.2*z-.72*t+.45*cos(z*2.3))+.031*cos(3.6*z-1.6*x+.63*t)+.022*sin(4.8*x+3.9*z+.4*t+sin(2*z));
      const wave=wa*cos(14*a-2.2*t)+wb*cos(13*b-1.8*t-.91);
      p.setY(i,h+m*(broad*(1-contact)+wave+.034*contact));
    }
    p.needsUpdate=true;
    mesh.computeVertexNormals();
  }
  swell(g,0);
  g.attributes.normal.setUsage(T.DynamicDrawUsage);
  return {parts:[own("slime","Still base",base)],moving:[{name:'pool',at:[0,0,0],parts:[own('slime','Slow current',g)]}],
    tick(t,nodes){
      const surface=nodes.pool.children[0];
      if(surface) swell(surface.geometry,t);
    }};
}
