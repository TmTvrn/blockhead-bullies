export const info = { id: 'sagging-pipe', size: [3, 1.8, .8], triangles: 10000 };
const { PI, sin, cos, exp, max, abs, sqrt } = Math;
const height = x => 1.48 - .63 * (1+cos(PI*Math.min(1,abs(x)/1.16))) / 2;
const gap = x => .61*sqrt(max(0,1-(x/.1875)**2));

// The longitudinal seam opens into an oval at the belly.
function wall(x,a,inside=0) {
  const fold = exp(-5*x*x)*(.046*sin(21*x+1.5*sin(a))+.016*cos(16*x+3*a));
  const radius = .304 - inside*.04 + fold;
  return [Math.max(-1.485,Math.min(1.485,x)),height(x)-cos(a)*radius,sin(a)*radius];
}

export function make({skin, Board, at, screw}) {
  const parts = [];
  for(const side of [0,1]) {
    parts.push(skin('clear',side?'bore':'wall',(u,v)=>{
      const s = (side?v:1-v)*2-1;
      // Concentrate loops around the folds while keeping straight sockets.
      const x = abs(s)<=.6 ? s*1.25 : Math.sign(s)*(.75+(abs(s)-.6)*1.875);
      const g=gap(x);
      return wall(x,g+u*(2*PI-2*g),side);
    },40,40));
    parts.push(skin('clear','rolled socket',(u,v)=>{
      const x = side?-1.5:1.5, a = 2*PI*u;
      const p = wall(x,a,side?v:1-v);
      p[0]+=.015*sin(v*PI)*Math.sign(x);
      return p;
    },40,4,true));
    parts.push(skin('clear','rupture',(u,v)=>{
      const x = .375*(u-.5);
      return wall(x,(side?-1:1)*gap(x),side?v:1-v);
    },6,1));
  }
  const band = new Board();
  const t = -.61;
  const mount = at(t,height(t),0,0,0,1.57-.68);
  band.turned([[.277,-.11],[.35,-.11],[.368,-.09],[.368,-.073],[.356,-.063],[.356,.063],[.368,.073],[.368,.09],[.35,.11],[.277,.11],[.277,-.11]],40,{at:mount});
  parts.push(band.take('violet','slipped ferrule'));
  const liquid = new Board();
  liquid.turned([[0,0],[.035,.008],[.053,.028],[.058,.060],[.049,.085],[.026,.13],[.016,.22],
    [.034,.36],[.055,.47],[.107,.555],[.158,.60],[.18,.65],[.14,.685],[0,.7]],24);
  const drip = liquid.take('slime','leak');
  const P = drip.geometry.attributes.position;
  for (let i=0;i<P.count;i++) P.setX(i,P.getX(i)+.031*sin(PI*P.getY(i)/.7));
  drip.geometry.computeVertexNormals();
  parts.push(drip);
  parts.push(skin('slime','trapped acid',(u,v)=>{
    const x = -.44*cos(PI*v), f=sin(PI*v);
    return [x,.82-.093*f*f+.094*f*cos(u*2*PI),.179*f*sin(u*2*PI)];
  },40,8,true));
  screw(parts,t,height(t),.35,.055,PI/2);
  screw(parts,t,height(t),-.35,.055,-PI/2);
  return {parts};
}

