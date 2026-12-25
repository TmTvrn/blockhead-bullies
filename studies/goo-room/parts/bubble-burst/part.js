export const info = { id: 'bubble-burst', size: [1.6, 1.2, 1.6], triangles: 8000, stages: [0,1,2,3,4] };
const {sin, cos, PI} = Math, turn = 2*PI;
const point = (a, r, y) => [r*sin(a), y, r*cos(a)];
export function make({skin, T, own}, {stage=0}={}) {
  const parts = [];
  const wet = (name, f, m, n) => parts.push(skin('slime', name, f, m, n, true));
  wet('pool', (u,v) => {
    const a = turn*u, r = (1-v)*.78;
    const crest = stage===4 ? .66 : .586+.012*sin(4*a);
    const wave = Math.exp(-(((r-crest)/.064)**2));
    return point(a,r,.002 + wave * (stage===4 ? .037 : .107+.026*cos(a*3))
      + (stage===4 ? .019*Math.exp(-(((r-.422)/.056)**2)) : 0));
  },64,18);

  if (stage<2) {
    const film = (u, v, extra=0) => {
      const a = turn*u, end = stage ? 1.13+.071*sin(5*a)+.034*cos(3*a) : PI/2;
      return point(a,.578*cos(end*v)+extra,(stage ? .668 : .62)*sin(end*v));
    };
    parts.push(skin('clear','soap film', film,64,16,true));
    parts.push(skin('clear','inside', (u,v) => {
      const thickness = .014*(stage ? .18+.82*v : 1);
      return film(u,1-v).map(c=>c*(1-thickness));
    },64,15,true));
    if(stage) wet('opening',(u,v) => {
      const p = film(u,1,.022*cos(turn*v));
      p[1]+=.02*sin(turn*v);
      return p;
    },64,8);
  }
  // A single folded surface traces the outside and returns along the inside.
  // Keep each peak aligned with the spray as the crown falls.
  if(stage===2 || stage===3) {
    const collapse = stage===3;
    const peak = a => (.5+.5*cos(7*a+.5*sin(3*a)))**2 * (.73+.21*sin(3*a));
    wet('broken wall',(u,v) => {
      const a = u*turn, k = peak(a);
      const h = (.24 + k*.63)*(collapse?.33:1);
      const t = PI*v, rise = sin(t);
      const r = .56 - (collapse?.012:.093)*sin(rise*PI) + k*(collapse?.16:.105)*rise;
      return point(a+.1*rise*k*sin(2*a),r + (.04 + .026*(1-rise))*cos(t),h*rise);
    },112,16);
    for (const j of [0,1,2,3,4,6]) {
      let angle = j*turn/7;
      // Invert the angle variation used in peak().
      for(let step=0;step<5;step++) angle = (j*turn-.5*sin(3*angle))/7;
      const k = peak(angle);
      const pos = point(angle+.04,.585+(collapse?.18:.13)*k,collapse?.2+k*.205:.41+k*.71);
      const size = j===2 ? .018 : .029+.027*sin(j+1)**2;
      const drop = new T.SphereGeometry(size,16,11);
      const p = drop.attributes.position;
      for (let i=0;i<p.count;i++) {
        const w = 1+.24*p.getY(i)/size;
        p.setXYZ(i,p.getX(i)*w,p.getY(i)*1.32,p.getZ(i)*w);
      }
      drop.computeVertexNormals();
      parts.push(own('slime', 'spray '+j, drop.translate(...pos)));
    }
  }
  return {parts};
}




