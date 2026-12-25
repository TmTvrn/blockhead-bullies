export const info = { id: 'melting-plate', size: [2.4, 1.2, 2.4], triangles: 14000, stages: [0, 1, 2, 3, 4] };
const { sin, cos, PI, pow, exp } = Math, tau = 2 * PI;

// The same angular landmarks on every ring keep the low points in register.
const lobes = [[.08,.13,.36],[.58,.18,.76],[.94,.08,.31],[1.72,.13,.61],[2.15,.09,.24],[2.76,.14,.9],[3.66,.21,.5],[3.99,.09,.34],[4.93,.12,.8],[5.6,.11,.34]];
const fall = a => lobes.reduce((h,[angle,width,height]) =>
  h + height * exp((cos(a-angle)-1) / (width*width)), 0);

export function make({ skin, Board, screw, at }, { stage = 0 } = {}) {
  const parts = [], hole = [0,0,.11,.5,.9][stage], hot = [0,.1,.26,.63,1][stage];
  const sag = [0,.12,.1,.055,.015][stage];
  function section(a) {
    const x = cos(a), z = sin(a), r = hole * (1 + .034*sin(5*a) + .022*cos(9*a));
    const square = 1 / pow(pow(x,32) + pow(z,32),1/32);
    const edge = k => k * square;
    const tip = -.185 - sag - hot * (.04 + .48 * fall(a));
    const rim = r + hot * .14 + (hole ? 0 : .055), low = -sag+.04*hot*hot;
    return [
      [r,low-.055], [r+.012*hot,low-.024], [r+.045*hot,low], [rim,low+.048*hot],
      [rim + (1.1-rim)*.45,low*.28], [edge(1.12),0],
      [edge(1.166),0], [edge(1.19),-.009], [edge(1.2),-.033],
      [edge(1.2),-.14], [edge(1.184),-.159], [edge(1.15),-.16],
      [rim+.04,-.16], [r+.08*hot,tip+.034*hot], [r+.047*hot,tip],
      [r+.014*hot,tip+.015*hot], [r,low-.055]
    ];
  }
  const strip = (kind, start, end) => parts.push(skin(kind,'rolled section '+start,(u,v)=>{
    const a = u*tau, rows = section(a), q = start + (end-start)*v;
    const i = Math.min(end-1,Math.floor(q)), f = q-i;
    const [r,y] = rows[i].map((x,j)=>x+(rows[i+1][j]-x)*f);
    return [r*cos(a),y,r*sin(a)];
  },128,end-start,true));
  strip('floor',3,12);
  if (hole) {
    strip('lilac',0,3);
    strip('lilac',12,16);
  } else {
    parts.push(skin('floor','middle',(u,v)=>[cos(tau*u)*(.14*hot+.055)*v,-sag+.04*hot*hot+.048*hot*v,sin(tau*u)*(.14*hot+.055)*v],128,1,true));
    parts.push(skin('floor','base',(u,v)=>[cos(tau*u)*(.14*hot+.095)*(1-v),-.16,sin(tau*u)*(.14*hot+.095)*(1-v)],128,1,true));
  }
  // A luminous meniscus follows the scallops inside the smoky rolled edge.
  if (hole) {
    parts.push(skin('slime','molten core',(u,v)=>{
      const a = u*tau, rows = section(a), rim = rows[0][0];
      const y = rows[14][1] - .013*hot, crest = -sag+.145*(1-hot)+.032*hot;
      const middle = (y+crest)/2, height = (crest-y)/2;
      const r = rim+.033*hot + .039*sin(v*tau);
      return [r*cos(a),middle+height*cos(v*tau),r*sin(a)];
    },128,12,true));
    for (const i of [1,3,5,8]) {
      const [a,w,h] = lobes[i], p = section(a)[14], r = p[0];
      const length = hot*(.15+.26*h) * (i===3?.55:1);
      const profile = [[0,.15],[.07,.14],[.06,.085],[.035,-.12],[.02,-.43],[.018,-.73],[.034,-.84],[.043,-.91],[.038,-.96],[.024,-.99],[0,-1]];
      const b = new Board();
      b.turned(profile.reverse().map(([radius,level])=>[radius*hot*(i===1?.68:1),level*length]),16,
        {at: at(r*cos(a),p[1],r*sin(a))});
      parts.push(b.take('slime','thread '+i));
    }
  }
  if (stage) {
    for (const [a,w,h] of lobes) {
      const r = section(a)[0][0]+.05*hot + (.12+.085*sin(a*4))*(1-hot);
      const radius = (.011+.065*h) * (.7+.5*hot);
      parts.push(skin(stage === 1 ? 'floor' : 'slime','blister',(u,v)=>{
        const d = radius * sin(v*PI);
        return [r*cos(a)+d*cos(u*tau),-sag*.72+radius*cos(v*PI)+.047*hot*hot,r*sin(a)+d*sin(u*tau)];
      },16,8,true));
    }
  }
  for (const x of [-1.03,1.03]) for (const z of [-1.03,1.03]) screw(parts,x,-.005,z,.065);
  if (!stage) {
    const b = new Board();
    b.turned([[.35,-.002],[.35,.003],[.357,.01,1],[.375,.012,1],[.386,.005],[.386,-.002],[.35,-.002]],64);
    parts.push(b.take('floor','warning ring'));
  }
  return { parts };
}

