// The boss ring. Blockheads think a fight needs ropes. The champion waits inside
// a ring that is always up, except for the way in on the south side: there the
// posts and ropes punch out of the ground in a wave and shut behind Pip.
// One mesh: the vertex shader does the wave and the wobble, so it costs one draw
// call (and one in the shadow pass) and nothing on the CPU.
import * as T from 'three';
import { red, blue, gold, ink, ivory } from '../../core/palette.js';
import { Forge } from '../works/forge.js';

const { PI, sin, cos, abs, max, min, atan2, hypot, round } = Math;
const NORTH = 1.02,
  SOUTH = 0.76,
  STRIPES = 8,
  HITS = 4;
// Posts shrink towards the camera, which always sits south (angle 0).
export const postHeight = (a) => {
  const u = 1 - min(PI, abs(a)) / PI;
  return NORTH + (SOUTH - NORTH) * u * u * (3 - 2 * u);
};

// Post angles, once round from one side of the way in to itself. A post stands
// exactly on each side of it, and never due south, between Pip and the lens.
export function postAngles(posts, gap) {
  const inner = max(1, 2 * round(((posts * gap) / PI - 1) / 2) + 1),
    outer = posts - inner,
    at = [];
  for (let i = 0; i < outer; i++) at.push(gap + (i * (2 * PI - 2 * gap)) / outer);
  for (let i = 0; i < inner; i++) at.push(2 * PI - gap + (i * 2 * gap) / inner);
  return at.map((a) => (a > PI ? a - 2 * PI : a));
}

const motion = `
uniform float uRise,uClock,uSnap;uniform vec4 uHits[${HITS}];
vec3 ringMove(vec3 p){
  float q=clamp(uRise*2.4-aux.x*1.4,0.,1.)-1.;
  // Out fast, a little too far, then home.
  float up=1.+q*q*((1.+uSnap)*q+uSnap);
  p.y-=aux.w*(1.-up)*(aux.y+.45);
  for(int i=0;i<${HITS};i++){
    float age=uClock-uHits[i].z;
    if(age<0.||age>1.6)continue;
    float near=max(0.,1.-distance(p.xz,uHits[i].xy)/5.2);
    float w=uHits[i].w*aux.z*near*exp(-3.6*age)*cos(age*24.)*min(1.,age*30.+.2);
    p.xz+=normalize(p.xz)*w;p.y+=w*.22;
  }
  return p;
}
`;
const move = (s) => {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 aux;' + motion)
    .replace('#include <begin_vertex>', 'vec3 transformed=ringMove(position);');
};

function build(r, posts, gap) {
  const f = new Forge(),
    aux = [],
    angles = postAngles(posts, gap),
    wrap = (a) => (a > PI ? a - 2 * PI : a);
  const paints = [red, blue],
    stripes = [ivory, red];
  // aux, four numbers a corner: x place in the wave (0 at the sides, 1 due south), y height to sink,
  // z how freely it swings, w 1 for the part that opens.
  const place = (a) => 1 - min(1, abs(wrap(a)) / gap);
  angles.forEach((a, i) => {
    const h = postHeight(a),
      w = 0.3 + (0.13 * (h - SOUTH)) / (NORTH - SOUTH) - 0.04,
      x = r * sin(a),
      z = r * cos(a);
    const post = [place(a), h, 0, abs(a) < gap - 1e-6 ? 1 : 0];
    const part = (y0, y1, s, k) => f.box(k, x, (y0 + y1) / 2, z, s, y1 - y0, s, k, a);
    // The base goes on down past the floor, the ring stands on grass 0.2 lower.
    part(-0.32, 0.1, w * 1.3, ink);
    part(0.1, h * 0.83, w, paints[i & 1]);
    part(h * 0.83, h - 0.17, w * 1.12, ink);
    part(h - 0.17, h, w * 1.32, gold);
    while (aux.length < f.n * 12) aux.push(...post);

    let step = angles[(i + 1) % posts] - a;
    if (step < 0) step += 2 * PI;
    const e = a + step,
      hn = postHeight(wrap(e)),
      X = r * sin(e),
      Z = r * cos(e),
      m = a + step / 2,
      ox = sin(m),
      oz = cos(m);
    const free = abs(wrap(m)) < gap ? 1 : 0,
      R = 0.042 + (0.02 * (h - SOUTH)) / (NORTH - SOUTH);
    for (const level of [0.38, 0.7]) {
      const at = (t) => ({
        c: [x + (X - x) * t, (h + (hn - h) * t) * level - 0.05 * sin(PI * t), z + (Z - z) * t],
        aux: [place(a + step * t), h + (hn - h) * t, sin(PI * t), free],
      });
      const corner = ({ c }, k) => [c[0] + ox * R * [1, 0, -1, 0][k], c[1] + R * [0, 1, 0, -1][k], c[2] + oz * R * [1, 0, -1, 0][k]];
      for (let j = 0; j < STRIPES; j++) {
        const p = at(j / STRIPES),
          q = at((j + 1) / STRIPES);
        for (let k = 0; k < 4; k++) {
          const l = (k + 1) % 4;
          f.quad(stripes[j & 1], corner(p, k), corner(q, k), corner(q, l), corner(p, l));
          for (const o of [p, q, q, p, q, p]) aux.push(...o.aux);
        }
      }
    }
  });
  const g = f.geometry();
  g.setAttribute('aux', new T.Float32BufferAttribute(aux, 4));
  return g;
}

export function makeRing({ r = 12.75, posts = 20, gap = 1.1, reduce = false } = {}) {
  const uniforms = {
    uRise: { value: 0 },
    uClock: { value: 0 },
    uSnap: { value: reduce ? 0 : 1.4 },
    uHits: { value: Array.from({ length: HITS }, () => new T.Vector4(0, 0, -99, 0)) },
  };
  const paint = new T.MeshLambertMaterial({ vertexColors: true }),
    shade = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  for (const m of [paint, shade]) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      move(s);
    };
    m.customProgramCacheKey = () => 'valley/ring';
  }
  const mesh = new T.Mesh(build(r, posts, gap), paint),
    root = new T.Group();
  mesh.name = 'ring';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.customDepthMaterial = shade;
  root.name = 'rope ring';
  root.add(mesh);
  let next = 0;
  return {
    root,
    // k 0 the way in is open, 1 it is shut. t is any running clock in seconds.
    pose(k, t) {
      uniforms.uRise.value = max(0, min(1, k));
      uniforms.uClock.value = t;
    },
    // Somebody hit the ropes at world (x, z). Power 1 is a good solid thump.
    bump(x, z, power = 1) {
      const dx = x - root.position.x,
        dz = z - root.position.z,
        a = hypot(dx, dz) > 0.01 ? atan2(dx, dz) : 0;
      uniforms.uHits.value[next].set(r * sin(a), r * cos(a), uniforms.uClock.value, (reduce ? 0.08 : 0.34) * max(0, min(1.6, power)));
      next = (next + 1) % HITS;
    },
    dispose() {
      mesh.geometry.dispose();
      paint.dispose();
      shade.dispose();
      root.removeFromParent();
    },
  };
}
