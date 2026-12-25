// Saw's pool: a low meniscus, an open centre for the feet, and a ragged
// crown of stretched strands where the saws have pulled the liquid upwards.
export const info = { id: 'slime-puddle', size: [5, .9, 3], triangles: 14000 };
const { sin, cos, PI, exp, pow } = Math;
const tau = 2 * PI;
function pool(u,v) {
  const a = tau * u;
  const wobble = 1 + .066 * sin(3*a+.2) + .085 * cos(5*a) + .037 * sin(8*a)
    + .029 * cos(10*a+2) + .028 * sin(14*a) + .015*cos(19*a);
  const x = 2.25 * cos(a) * wobble, z = 1.32 * sin(a) * wobble;
  const t = (v * 12 - 2) / 8;
  if (t < 0 || t > 1) {
    const f = t < 0 ? 4*t+1 : 5-4*t;
    return [f*x, t < 0 ? .03 : 0, f*z];
  }
  const r = .015 * sin(PI*t);
  return [x+r*cos(a), .015*(1+cos(PI*t)), z+r*sin(a)];
}

// Azimuth, distance to Saw, height, foot radius, inward pull, sideways shear.
const tongues = [
  [.03,.71,.76,.29,.19,.15], [.94,.7,.43,.24,.13,.07],
  [1.32,.77,.22,.15,.06,.025], [2.26,.68,.5,.23,.18,-.12],
  [3.22,.76,.83,.24,.05,-.18], [4.25,.59,.31,.27,.18,.05],
  [5.39,.72,.44,.26,.16,-.12],
];
export function make({skin}) {
  const parts = [skin('slime', 'Pool with rolled edge', pool, 160, 12, true)];
  for (const [a,d,h,w,pull,shear] of tongues) {
    const bead = .071*h + .018 + .011*cos(3*a);
    parts.push(skin('slime', 'Tongue', (u,v) => {
      const t = 1-v;
      const cap = Math.max(0, (t-.75)*tau);
      const q = Math.min(1,t/.75);
      const rise = q*q*(1.48-.48*q);
      const radial = d-pull*rise + .022*sin(2*PI*rise+a);
      const side = shear * (.22*rise+.78*rise*rise);
      const r = bead*cos(cap) * (.53+.47*exp(-85*(1-q)**2)) + w*pow(1-q,4);
      const flat = 1 + 1.15*sin(a+3)**2 * (1-q*q);
      const ra = r*cos(tau*u), rb = r*sin(tau*u)*flat;
      return [(radial+ra)*cos(a)-(side+rb)*sin(a), .027+(h-bead)*rise + bead*sin(cap),
        (radial+ra)*sin(a)+(side+rb)*cos(a)];
    },24,20,true));
  }
  for (const [x,z,r] of [[1.51,-.14,.18],[-1.12,.52,.108]]) {
    parts.push(skin('slime', 'Bubble', (u,v) => {
      const a = v*PI*.55, ring = r*(sin(a) + .5*pow(v,16));
      return [x+ring*cos(tau*u), .038+r*cos(a), z+ring*sin(tau*u)];
    }, 36, 16, true));
    // Pressure ridge around the bubble, dying away on the lee side.
    parts.push(skin('slime', 'Ripple', (u,v) => {
      const a = tau*u, ring = r*(1.25+.48*v+.05*sin(3*a));
      return [x+ring*cos(a), .028+r*.067*sin(PI*v)*(.7+.3*cos(a)), z+ring*sin(a)];
    }, 44, 6, true));
  }
  return {parts};
}
