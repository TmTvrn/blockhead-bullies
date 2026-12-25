import { HOLE, POOL } from '../../layout.js';

export const info = { id: 'melted-rim', size: [12, 2.2, 8], triangles: 30000 };
const { sin, cos, PI, exp } = Math;
const bell = x => exp(-x*x);

export function make({ T, skin, noise, screw, Board, at }) {
  const parts = [];
  const path = new T.CatmullRomCurve3(HOLE.map(([x,z]) => new T.Vector3(x,0,z)), true);
  const n = HOLE.length;
  // Control point units follow the floor trace, starting near the camera on the left.
  function frame(s) {
    const t = ((s/n)%1 + 1)%1;
    const p = path.getPoint(t), tangent = path.getTangent(t);
    return (inset, y, along = 0) => [
      p.x - tangent.z*inset + tangent.x*along, y, p.z + tangent.x*inset + tangent.z*along
    ];
  }
  const tongues = [
    [2.71,.16,.12],[3.17,.11,.05],[4.34,.35,.31],[5.34,.125,.064],[5.66,.185,.204],
    [6.5,.19,.08],[7.4,.34,.18],[9.48,.155,.22],[10.12,.15,.13],
    [12.61,.21,.16],[13.5,.41,.32],[14.06,.13,.078],
    [16.8,.28,.316],[17.17,.12,.063],[18.88,.16,.19],[19.23,.11,.09],
    [21.77,.31,.298]
  ];
  function section(s) {
    const place = frame(s);
    let sag = 0;
    for(const [a,w,h] of tongues) sag += h*(.38*bell((s-a)/(1.6*w))+.62*Math.exp(-(((s-a)/(.79*w))**4)));
    const wave = noise(...place(0,0));
    // The softened area spreads over the plate, gathering in ridges at folds.
    const theta=2*PI*s/n;
    const fold=(.68*cos(31*theta+3*sin(7*theta))+.32*sin(46*theta+2*sin(5*theta)))*(.76+.24*cos(6*theta));
    const width=Math.max(.15,Math.min(.5,.313+.158*sin(6*theta)+.062*cos(11*theta)+.012*fold))-.106;
    const d=.232+.062*wave+sag, crest=.053+.014*fold;
    const r=.047+.011*wave+.193*sag;
    const shift=.022*sin(theta*9)+.075*sag;
    const edge=.108+.03*fold;
    const profile = [
      [-width,0],[-width*.92,.004],[-width*.68,crest*.42],[-width*.35,crest*.86],[.007,crest],[edge*.64,crest*.86],
      [edge,.014],[edge+.011,-.055],[edge+shift*.28,-d*.45],[.059+r*.63+shift,-d+r*1.72],
      [.055+r+shift,-d+r],[.055+.73*r+shift,-d+.28*r],[.055+shift,-d],
      [.055-.73*r+shift,-d+.28*r],[.055-r+shift,-d+r],[-.012,-d*.5],[-width*.35,-.086],
      [-width*.68,-.082],[-width,-.082],[-width,0]
    ];
    return v => {
      const j=(1-v)*(profile.length-1), i=Math.min(profile.length-2,Math.floor(j)), t=j-i;
      const [x,y]=profile[i], [X,Y]=profile[i+1];
      return place(x+t*(X-x),y+t*(Y-y));
    };
  }
  const cache = new Map();
  parts.push(skin('lilac','Rolled and softened floor',(u,v)=>{
    if(!cache.has(u)) cache.set(u,section(n*u));
    return cache.get(u)(v);
  }, 552, 19, true));
  // Elliptical sections turn through a right angle from a broad slick to a hanging rope.
  function spill(label,s,width,length,tail,branch=0) {
    const place=frame(s);
    // inward, y, half width, thickness radius, bend in degrees
    const rings=[
      [-.373,.031,0,0,0],[-.347,.034,width*.71,.039,0],[-.245,.031,width,.051,8],
      [-.085,.057,width*.94,.058,5],[.019,.068,width*.97,.062,-5],
      [.082,.047,width*.93,.047,-32],[.132,-.014,width*.91,.055,-65],
      [.153,-.087,width*.83,.059,-82],[.155,-.19,width*.61,.058,-90],
      [.15,-length*.49,width*.142,.044,-90],[.15,-length*.68,tail*.69,tail*.69,-90],
      [.15,-length*.77,tail*.62,tail*.62,-90],
    ];
    if(length===-POOL) rings.push(
      [.15,POOL+.15,tail*.74,tail*.74,-90],[.15,POOL+.054,tail,tail,-90],
      [.15,POOL+.008,tail*1.6,tail*1.6,-90],[.15,POOL-.012,tail*2,tail*2,-90],
      [.15,POOL-.02,0,0,-90]);
    else rings.push(
      [.15,-length+tail*1.6,tail*.88,tail*.88,-90],[.15,-length+tail,tail,tail,-90],
      [.15,-length+tail*.4,tail*.8,tail*.8,-90],[.15,-length+tail*.12,tail*.46,tail*.46,-90],
      [.15,-length,0,0,-90]);
    parts.push(skin('slime',label,(u,v)=>{
      const q=v*(rings.length-1), i=Math.min(rings.length-2,Math.floor(q));
      const [x,y,w,h,angle]=rings[i].map((f,j)=>f+(q-i)*(rings[i+1][j]-f));
      const a=u*PI*2, b=angle*PI/180, r=h*sin(a);
      const clearance = (s===13.50 || s===18.86 ? .075 : .034)*Math.min(1,Math.max(0,(-y-.03)*4));
      return place(x+clearance-sin(b)*r,y+cos(b)*r,branch*Math.min(1,Math.max(0,-y*2.7))+w*cos(a)+width*.12*sin(v*5+s)+.012*cos(s)*v);
    },32,16,true));
  }
  spill('Pooling beneath the boot',7.24,.36,-POOL,.042,-.119);
  spill('Companion under the boot',7.32,.268,.85,.054,.146);
  spill('Little neighbour',6.49,.12,.83,.021);
  spill('Slow glob',4.29,.136,.884,.079);
  spill('Fine thread',13.50,.13,-POOL,.082);
  spill('Backwash',18.86,.138,.83,.079);
  const fix=frame(12.99), [x,y,z]=fix(.099,-.153);
  const [fx,,fz]=fix(1), [ox,,oz]=fix(0);
  const yaw=Math.atan2(fx-ox,fz-oz);
  const washer=new Board();
  washer.turned([[0,-.035],[.176,-.035],[.176,.007,.6],[.165,.018,1],[.143,.018,.8],[.125,.006],[0,.006]],40,
    {at:at(x,y,z,PI/2,0,-yaw)});
  parts.push(washer.take('lilac','Softened screw seat'));
  screw(parts,x,y,z,.135,PI/2,0,-yaw);
  return { parts };
}


