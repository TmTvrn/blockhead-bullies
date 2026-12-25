// The pressure splits the tube on four seams and pries the retaining band open.
export const info = { id: 'broken-nozzle', size: [1.4,1.6,1.4], triangles: 10000 };
const { PI, sin, cos } = Math;
const polar = (a,y,r) => [r*sin(a),y,r*cos(a)];
export function make({ Board, skin, T, own }) {
  const parts = [], b = new Board();
  b.turned([[0,0],[.388,0],[.413,.023,1],[.413,.132],[.394,.15,1],[.288,.15],[.288,.455],[.215,.455],[.215,.13],[0,.13]],48);
  parts.push(b.take('violet','socket'));
  // Closed bent plates, u across, v up, w through the wall.
  function strip(kind, name, form, n, m) {
    // Inset shell at the edge of each face, leaving a narrow chamfer.
    const f = (u,v,w) => {
      const inset = t => Math.max(0,1-2*Math.abs(t-.5));
      const edge = Math.max(0, 1-n*inset(u)/2, 1-m*inset(v)/2);
      return form(u,v,w+.12*edge*(1-2*w));
    };
    const face = (fn,x,y) => parts.push(skin(kind,name,fn,x,y));
    for (const side of [0,1]) {
      const dir = t => side ? t : 1-t;
      face((u,v)=>f(dir(u),v,side),n,m);
      face((v,w)=>f(side,dir(v),w),m,1);
      face((w,u)=>f(u,side,dir(w)),1,n);
    }
  }
  for (let i=0; i<4; i++) {
    const bend = [2.24,1.66,1.11,2.48][i];
    strip('violet','peeled pipe',(u,v,w)=>{
      const a = i*PI/2+.12 + (u-.5)*PI/2*(1-.56*v*v-.045*v*(1+sin(i+5*v)));
      const tear = .075*sin(11*u+2*i)+.05*sin(5*u+i);
      const arc = bend*v + tear*v*v;
      const r = .2515 + .55*(1-cos(arc))/bend;
      const y = .45 + .55*sin(arc)/bend;
      return polar(a,y-.073*(w-.5)*sin(arc),r+.073*(w-.5)*cos(arc));
    },12,12);
  }
  strip('steel','split clamp',(u,v,w)=>{
    const pull = Math.max(0, Math.abs(u-.5)*4-1)**2;
    return polar(.88+5.42*u,.28+.115*v+(.055+.125*u)*pull,.286+.032*w+.336*pull);
  },56,2);
  parts.push(skin('foam','jet',(u,v)=>{
    const r = .19-.077*v+.031*sin(v*PI*2.3)+.012*sin(2*PI*u*4+7*v);
    return [.407*v*v*v+r*sin(2*PI*u),.414+1.36*v-.464*v*v,.095*sin(PI*v)+r*cos(2*PI*u)];
  },40,19,true));
  const puff = (x,y,z,r)=>{
    const g = new T.SphereGeometry(r,r>.16?32:18,r>.16?14:r<.08?8:10);
    g.translate(x,y,z);
    parts.push(own('foam','puff',g));
  };
  puff(.417,1.342,.063,.234);
  puff(.281,1.264,.156,.144);
  puff(.372,1.283,-.113,.122);
  puff(-.102,.78,.106,.135);
  puff(.099,.872,.156,.092);
  puff(.223,1.371,.193,.078);
  // A small jet slips sideways past the main surge before breaking into beads.
  parts.push(skin('foam','side spurt',(u,v)=>{
    const r = .083-.059*v+.011*sin(v*PI*2);
    return [-.097-.252*v + r*sin(2*PI*u),.733+.447*v-.094*v*v,.078+.092*v+r*cos(2*PI*u)];
  },16,9,true));
  puff(-.351,1.089,.17,.067);
  puff(-.441,1.201,.206,.039);
  puff(-.392,1.26,.151,.023);
  // Retaining ears on the two separated ends of the band.
  for (const u of [0,1]) {
    const a = .88+5.42*u;
    const p = polar(a,.3925+.125*u,.637);
    const mat = new T.Matrix4().makeRotationY(a).setPosition(...p);
    b.box(0,0,0,.074,.133,.044,{bevel:.007,at:mat});
    parts.push(b.take('steel','rolled ear'));
    b.turned([[0,0],[.022,0],[.022,.007],[.017,.012,1],[0,.012]],16,
      {at:mat.multiply(new T.Matrix4().makeTranslation(0,0,.02)).multiply(new T.Matrix4().makeRotationX(PI/2))});
    parts.push(b.take('black','rivet'));
  }
  return { parts };
}
