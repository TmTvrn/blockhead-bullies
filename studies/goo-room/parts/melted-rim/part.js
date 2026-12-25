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
    [1.2,.24,.14],[2.55,.20,.25],[3.4,.34,.09],[4.34,.25,.47],[5.34,.125,.064],[5.66,.205,.322],
    [6.5,.19,.13],[7.4,.34,.28],[9.18,.12,.073],[9.48,.17,.34],[10.12,.15,.23],[10.82,.19,.08],
    [12.61,.23,.32],[13.18,.17,.15],[13.5,.33,.46],[14.07,.16,.11],
    [15.74,.21,.18],[16.02,.14,.12],[16.8,.21,.37],[17.66,.28,.09],
    [18.88,.2,.28],[19.2,.16,.14],[19.71,.11,.22],[21.8,.24,.33],[22.24,.15,.11]
  ];
  function section(s) {
    const place = frame(s);
    let sag = 0;
    for(const [a,w,h] of tongues) sag += h*(.38*bell((s-a)/(1.6*w))+.62*Math.exp(-(((s-a)/(.79*w))**4)));
    const wave = noise(...place(0,0));
    const d = .254+.107*wave+sag, crest=.042+.028*wave;
    const r = .047+.018*wave+.061*sag;
    const shift = .025*sin(2*PI*s*9/n) + .072*sag;
    const profile = [
      [-.23,0],[-.17,.003],[-.114,.024],[-.062,crest*.81],[.007,crest],[.067,crest*.87],
      [.11,.014],[.126,-.055],[.115+shift*.28,-d*.5],[.063+r+shift,-d+r*1.6],
      [.06+r+shift,-d+r],[.06+.73*r+shift,-d+.28*r],[.06+shift,-d],
      [.06-.73*r+shift,-d+.28*r],[.06-r+shift,-d+r],[-.012,-d*.5],[-.055,-.098],
      [-.127,-.082],[-.23,-.082],[-.23,0]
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
  function spill(label,s,width,length,tail) {
    const place=frame(s);
    // inward, y, half width, thickness radius, bend in degrees
    const rings=[
      [-.32-width*.44,.001,0,0,0],[-.262-width*.29,.005,width*.62,.012,0],[-.177,.019,width,.024,8],
      [-.063,.05,width*.91,.032,5],[.019,.066,width*.75,.038,-5],
      [.082,.047,width*.62,.044,-32],[.132,-.014,width*.49,.051,-65],
      [.153,-.087,width*.41,.054,-82],[.155,-.19,width*.33,.053,-90],
      [.15,-length*.49,width*.24,.044,-90],[.15,-length*.68,tail*.69,tail*.69,-90],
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
      const clearance = s===13.50 ? .073*Math.min(1,Math.max(0,(-y-.10)*3)) : 0;
      return place(x+clearance-sin(b)*r,y+cos(b)*r,w*cos(a)+width*.12*sin(v*5+s)+.012*cos(s)*v);
    },32,16,true));
  }
  spill('Pooling beneath the boot',7.43,.39,-POOL,.042);
  spill('Companion under the boot',7.61,.185,.79,.061);
  spill('Little neighbour',6.49,.12,.83,.021);
  spill('Slow glob',4.29,.136,.884,.079);
  spill('Fine thread',13.50,.13,-POOL,.082);
  spill('Backwash',18.86,.129,.735,.064);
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

