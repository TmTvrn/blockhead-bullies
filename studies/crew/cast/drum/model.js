// The drum: a red marching drum on two blue treads, two jointed arms with felt beaters, and a cast hood from shoulder to shoulder that is his cap and brow, with three shutters in it.
// Drawn standing at rest in his own space (belts on y = 0, facing +z) and moved into the space of its joint by `add`.
// Joints: all > body (middle of the drum's floor) > front (half shell + face), back (half shell + key), hoop (head hoop + skin), low (pan + keel), visor > lidA, lidB, lidC (three shutters that slide down out of it), tuner;
//   all > treadL/R (on the floor) > wheel L/R 0..2, rod L/R (coupling rod);
//   on the root itself, placed by acting.js because they come off: upperL/R, foreL/R, handL/R, stickL/R, toy, floor (rings), nuts ride in `body`.
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { Tread, Tube, sponge, steelSkin } from '../../kit/stuff.js';
import { facing, strap, stump, torn } from '../../kit/broken.js';
import { marks } from './marks.js';
const { sin, cos, PI, hypot, max, min } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z);
export const FLOOR = 2.05,
  UP = 0.85,
  SKIN = 4.42 + UP,
  RS = 1.88,
  SHOULDER = [2.72, 4.1, 0],
  L1 = 1.4,
  L2 = 1.35,
  LS = 1.75,
  BALL = 0.51,
  TREAD = 1.6,
  HUB = 0.72,
  WR = 0.55,
  CRANK = 0.27,
  WHEELS = [1.15, 0, -1.15],
  SPRINGS = [0.66, -0.66],
  SADDLE = 1.66,
  HOLD = 0.385,
  NUTS = 3,
  TOY = 0.45,
  FEET = 0.86,
  LIDS = [0.61, 0.61, 0.61],
  RINGS = 5,
  RSEG = 48;
export const PIVOT = [0, FLOOR, 0],
  VISOR = [0, 4.1, 0];
const SPOT = [PI / 4, -PI / 4, (3 * PI) / 4, (-3 * PI) / 4];

// ---- part of a turned ring: `line` = closed outline [r, y, worn] counterclockwise seen with r to the right (up the outside, in over the top). Both ends are closed and beveled.
function sector(b, line, a0, a1, cut = 0.035) {
  const m = line.length,
    o = {},
    mid = line.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m], [0, 0]),
    small = line.map(([r, y]) => {
      const l = hypot(r - mid[0], y - mid[1]) || 1;
      return [r - ((r - mid[0]) / l) * cut * 1.1, y - Math.sign(y - mid[1]) * min(cut * 0.6, Math.abs(y - mid[1]))];
    });
  const am = (a0 + a1) / 2,
    P = (l, i, a) => {
      const r = l[i][0] / cos(a - am);
      return V(sin(a) * r, l[i][1], cos(a) * r);
    },
    d = cut / line[0][0];
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m,
      [r0, y0, w0 = 0] = line[i],
      [r1, y1, w1 = 0] = line[j],
      l = hypot(r1 - r0, y1 - y0);
    if (l < 1e-6) continue;
    const nr = (y1 - y0) / l,
      ny = (r0 - r1) / l,
      e = [w0 || 0, w1 || 0];
    const N = () => V(sin(am) * nr, ny, cos(am) * nr),
      A = [a0 + d, a0 + d * 3.2, a1 - d * 3.2, a1 - d];
    const rows = A.map((a, k) => {
      const end = k === 0 || k === A.length - 1;
      return [b.put(P(line, i, a), N(a), o, end ? 1 : e[0]), b.put(P(line, j, a), N(a), o, end ? 1 : e[1])];
    });
    for (let k = 1; k < rows.length; k++) {
      const [p, q] = rows[k - 1],
        [s, t] = rows[k];
      b.tri(p, s, t);
      b.tri(p, t, q);
    }
    for (const [a, c, s] of [
      [a0, a0 + d, -1],
      [a1, a1 - d, 1],
    ]) {
      const g = V(cos(a) * s, 0, -sin(a) * s),
        nn = N(c).add(g).normalize(),
        q = [
          b.put(P(small, i, a), nn, o, 0.8),
          b.put(P(small, j, a), nn, o, 0.8),
          b.put(P(line, i, c), nn, o, 1),
          b.put(P(line, j, c), nn, o, 1),
        ];
      if (s < 0) {
        b.tri(q[0], q[2], q[3]);
        b.tri(q[0], q[3], q[1]);
      } else {
        b.tri(q[2], q[0], q[1]);
        b.tri(q[2], q[1], q[3]);
      }
    }
  }
  for (const [a, s] of [
    [a0, -1],
    [a1, 1],
  ]) {
    const g = V(cos(a) * s, 0, -sin(a) * s),
      v = small.map((_, i) => b.put(P(small, i, a), g, o, 0));
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(
      small.map(([r, y]) => new T.Vector2(r, y)),
      [],
    ))
      s < 0 ? b.tri(v[i], v[j], v[k]) : b.tri(v[i], v[k], v[j]);
  }
}
// A whole hoop: round (n sides), or cast with eight flats and narrow chamfers between them, like the shell. Same outline; r = half the width over the flats.
function ring(b, line, n = 0) {
  const o = {},
    A = [];
  if (n) for (let k = 0; k < n; k++) A.push([(k / n) * 2 * PI, ((k + 1) / n) * 2 * PI, 0]);
  else
    for (let k = 0; k < 8; k++) {
      const q = (k * PI) / 4,
        h = PI / 8 - 0.05;
      A.push([q - h, q + h, 0], [q + h, q + PI / 4 - h, 1]);
    }
  line.forEach(([r0, y0, w0 = 0], i) => {
    const [r1, y1, w1 = 0] = line[(i + 1) % line.length],
      l = hypot(r1 - r0, y1 - y0),
      nr = (y1 - y0) / l,
      ny = (r0 - r1) / l;
    for (const [a, c, e] of A) {
      const k = n ? 1 : 1 / cos(PI / 8 - 0.05),
        p = (q, r, y, w) => {
          const m = n ? q : e ? (q === a ? a - (PI / 8 - 0.05) : c + (PI / 8 - 0.05)) : (a + c) / 2;
          return b.put(V(sin(q) * r * k, y, cos(q) * r * k), V(sin(m) * nr, ny, cos(m) * nr), o, max(w, e * 0.35));
        },
        v = [p(a, r0, y0, w0), p(c, r0, y0, w0), p(c, r1, y1, w1), p(a, r1, y1, w1)];
      b.tri(v[0], v[1], v[2]);
      b.tri(v[0], v[2], v[3]);
    }
  });
}
// A wheel's spoke: a ridge from hub to rim, standing on the dish.
function rib(b, M) {
  const o = { at: M },
    w = 0.12,
    p = (x, y, z, n, e = 0) => b.put(V(x, y, z), n, o, e),
    quad = (l, n, e) => {
      const v = l.map(([x, y, z], i) => p(x, y, z, n, e[i]));
      b.tri(v[0], v[1], v[2]);
      b.tri(v[0], v[2], v[3]);
    };
  quad(
    [
      [-w, 0.18, 0.17],
      [-w, 0.18, 0.37],
      [w, 0.18, 0.37],
      [w, 0.18, 0.17],
    ],
    V(0, 1, 0),
    [1, 1, 1, 1],
  );
  for (const s of [1, -1]) {
    const l = [
      [s * w, 0.18, 0.17],
      [s * w, 0.18, 0.37],
      [s * (w + 0.04), 0.07, 0.37],
      [s * (w + 0.04), 0.07, 0.17],
    ];
    quad(s > 0 ? l : l.reverse(), V(s, 0.35, 0).normalize(), s > 0 ? [1, 1, 0, 0] : [0, 0, 1, 1]);
  }
}
const NOISE = `float dh(vec3 p){p=fract(p*.3183+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float dn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function formula(o, body, tag) {
  const m = new T.MeshPhysicalMaterial(o);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vQ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vQ;float qR,qM;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 p=vQ;qR=roughness;qM=metalness;${body}}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=qR;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=qM;');
  };
  m.customProgramCacheKey = () => 'drum' + tag;
  return m;
}
// A steel shaft with a black rubber grip; the head is felt with a sewn seam round its middle, gray where it hits.
const stickSkin = () =>
  formula(
    { color: '#ffffff', roughness: 0.4, clearcoat: 0 },
    `float g=dn(vec3(p.x*9.,p.y*60.,p.z*9.)),h=dn(p*8.),grip=1.-smoothstep(-1.40,-1.385,p.y),ball=smoothstep(-.47,-.455,p.y),col=smoothstep(-.80,-.795,p.y);float f=dn(p*34.),k=dn(p*6.),q=dn(p*90.);vec3 c=mix(vec3(.70,.60,.44),vec3(.88,.81,.68),f)*(.86+.22*q);c*=1.-.30*smoothstep(.55,.85,k);
 vec3 s=vec3(.58,.56,.53)*(.75+.35*g+.2*h);s=mix(s,vec3(.018,.018,.02)*(1.+h),grip);s=mix(s,vec3(.60,.33,.075)*(.8+.35*g+.2*h),col);diffuseColor.rgb=mix(s,c,ball);qR=mix(mix(.26+.2*g,.7,grip),.96,ball);qM=(1.-ball)*(1.-grip);`,
    'stick',
  );
// Calfskin: cream, warmer to the middle where the beaters land. `color` of a corner = how high the wave stands there.
const headSkin = () =>
  formula(
    {
      color: '#ffffff',
      roughness: 0.5,
      sheen: 0.35,
      sheenColor: new T.Color('#ffd9a0'),
      sheenRoughness: 0.4,
      clearcoat: 0.35,
      clearcoatRoughness: 0.3,
      vertexColors: true,
      side: T.DoubleSide,
    },
    `float k=vColor.r*2.-1.,r=length(p.xz),a=dn(p*2.4+4.),b=dn(p*17.),c=dn(vec3(p.x*46.,0.,p.z*9.));vec3 s=mix(vec3(.74,.57,.36),vec3(.90,.76,.55),a*.7+b*.3)*(.94+.1*c);s=mix(s,vec3(.62,.36,.13),.30*smoothstep(1.0,.25,abs(r-.70)*2.4)*b);s=mix(s,vec3(1.3,.95,.62),smoothstep(.02,.14,k)*.8);s=mix(s,vec3(1.35,.50,.05),smoothstep(.14,.30,k)*.95);s=mix(s,vec3(.40,.12,.03),smoothstep(-.04,-.26,k)*.9);diffuseColor.rgb=s;qR=.42+.22*b;totalEmissiveRadiance+=vec3(.9,.34,.03)*smoothstep(.2,.9,k)*.5;`,
    'head',
  );
const shadow = (m) => {
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
};

export function makeModel() {
  const W = {
      all: [0, 0, 0],
      body: PIVOT,
      front: PIVOT,
      back: PIVOT,
      hoop: [0, SKIN, 0],
      low: PIVOT,
      visor: VISOR,
      floor: [0, 0, 0],
      toy: [0, 0, 0],
    },
    nodes = [],
    parts = [],
    b = new Board();
  const node = (name, parent, shade = name) => {
    const w = W[name],
      p = W[parent] ?? [0, 0, 0];
    nodes.push({ name, parent, at: w.map((v, i) => v - p[i]), shade });
  };
  const add = (name, kind, label, o = {}) => {
    const p = b.take(name, kind, label, o);
    p.geometry.translate(...W[name].map((v) => -v));
    parts.push(p);
    return p;
  };
  const own = (name, mesh, label, move = true) => {
    if (move) mesh.geometry.translate(...W[name].map((v) => -v));
    mesh.name = label;
    parts.push({ node: name, mesh, name: label });
    return mesh;
  };
  const local = (name, p) => p.map((v, i) => v - W[name][i]),
    up = (p) => [p, [0, 1, 0]];
  node('all');
  node('body', 'all');
  for (const n of ['front', 'back', 'hoop', 'low']) node(n, 'body', 'body');
  node('visor', 'body');

  // ---- the shell: eight staves in two halves, a raised belt all round, seams under the lugs
  const stave = [
    [1.93, 2.1],
    [1.93, 2.44],
    [2.0, 2.5, 1],
    [2.0, 2.57],
    [2.0, 3.91 + UP],
    [2.0, 3.98 + UP, 1],
    [1.93, 4.04 + UP],
    [1.93, 4.18 + UP],
    [1.74, 3.92 + UP],
    [1.74, 2.1],
  ];
  for (let k = 0; k < 8; k++) {
    sector(b, stave, (k - 0.5) * (PI / 4) + 0.004, (k + 0.5) * (PI / 4) - 0.004, 0.04);
    add([7, 0, 1].includes(k) ? 'front' : 'back', 'red', 'shell');
  }
  // Tension lugs: a cast block on the belt, a claw over each hoop, a real rod through all three with a hex head on top.
  // The two in front stand further out, so that the face has calm space round it.
  const lug = (i) =>
    at(sin(SPOT[i]) * 2.0, 0, cos(SPOT[i]) * 2.0, 0, SPOT[i], 0).multiply(at([0.4, -0.4, 0, 0][i], 0, 0));
  SPOT.forEach((q, i) => {
    const half = i < 2 ? 'front' : 'back',
      M = lug(i),
      O = { at: M },
      foot = V(0, 0, 0.19).applyMatrix4(M).toArray();
    b.block(
      [
        [-1, 3.15, 0.36, 0.27],
        [1, 3.15, 0.36, 0.27],
        [1, 3.85, 0.36, 0.27],
        [-1, 3.85, 0.36, 0.27],
      ].flatMap(([s, y, d, w]) => [
        [s * w, y, d],
        [s * (w + 0.06), y + (y < 3.4 ? -0.1 : 0.1), -0.03],
      ]),
      { ...O, bevel: 0.035 },
    );
    b.box(0, 4.44 + UP, 0.15, 0.46, 0.38, 0.34, { ...O, bevel: 0.035 });
    b.box(0, 2.13, 0.18, 0.46, 0.32, 0.34, { ...O, bevel: 0.035 });
    add(half, 'brass', 'lug');
    b.turned(
      [
        [0.11, 2.0],
        [0.11, 4.6 + UP],
      ],
      10,
      { at: M.clone().multiply(at(0, 0, 0.19)) },
    );
    b.turned(
      [
        [0, 1.88],
        [0.17, 1.9, 1],
        [0.17, 2.02, 1],
      ],
      6,
      { at: M.clone().multiply(at(0, 0, 0.19)) },
    );
    add(half, 'steel', 'tension rod', { axis: up(foot) });
    if (i) {
      b.plate(circle(0.18, 6), 0, 0.17, { at: M.clone().multiply(at(0, 4.6 + UP, 0.19, -PI / 2, 0, 0)), bevel: 0.025 });
      add(half, 'steel', 'rod head');
    }
  });
  // The rod he tunes has a head of its own: a brass T he can turn.
  {
    W.tuner = V(0, 4.6 + UP, 0.19)
      .applyMatrix4(lug(0))
      .toArray();
    node('tuner', 'front', 'body');
    nodes.at(-1).at = local('front', W.tuner);
    const M = at(...W.tuner);
    b.turned(
      [
        [0.16, 0],
        [0.16, 0.05, 1],
        [0.09, 0.08],
        [0.09, 0.2],
      ],
      14,
      { at: M },
    );
    b.block(
      [
        [-0.36, 0.16],
        [0.36, 0.16],
        [0.36, 0.36],
        [-0.36, 0.36],
      ]
        .flatMap(([x, y]) => [
          [x, y, -0.13],
          [x, y, 0.13],
        ])
        .concat([
          [0, 0.14, 0.17],
          [0, 0.38, 0.17],
          [0, 0.14, -0.17],
          [0, 0.38, -0.17],
        ]),
      { at: M, bevel: 0.035 },
    );
    add('tuner', 'brass', 'tuner');
  }

  // ---- hoops. The head hoop has a rolled lip; the skin goes in under it.
  ring(
    b,
    [
      [1.95, 4.12, 0.5],
      [2.1, 4.12, 1],
      [2.14, 4.16, 1],
      [2.14, 4.24, 0.5],
      [2.1, 4.27],
      [2.1, 4.42],
      [2.14, 4.45, 0.5],
      [2.14, 4.54, 1],
      [2.1, 4.58, 1],
      [1.9, 4.58, 1],
      [1.86, 4.54, 1],
      [1.86, 4.4],
    ].map(([r, y, e]) => [r, y + UP, e]),
  );
  add('hoop', 'steel', 'head hoop');
  ring(b, [
    [1.9, 1.98],
    [2.1, 1.98, 1],
    [2.14, 2.02, 1],
    [2.14, 2.1, 0.5],
    [2.1, 2.13],
    [2.1, 2.24],
    [2.14, 2.27, 0.5],
    [2.14, 2.35, 1],
    [2.1, 2.39, 1],
    [1.9, 2.39],
  ]);
  add('low', 'steel', 'low hoop');
  // The pan under him, and a keel between the treads.
  b.turned(
    [
      [0, 2.0],
      [2.05, 2.0, 0.2],
      [2.05, 2.1],
    ],
    8,
    { at: at(0, 0, 0, 0, PI / 8, 0) },
  );
  add('low', 'black', 'pan');
  b.block(
    [
      [-0.84, 2.02, 1.35],
      [0.84, 2.02, 1.35],
      [-0.84, 2.02, -1.35],
      [0.84, 2.02, -1.35],
      [-0.84, 1.5, 1.28],
      [0.84, 1.5, 1.28],
      [-0.84, 1.5, -1.28],
      [0.84, 1.5, -1.28],
      [-0.5, 1.05, 0.95],
      [0.5, 1.05, 0.95],
      [-0.5, 1.05, -0.95],
      [0.5, 1.05, -0.95],
    ],
    { bevel: 0.05 },
  );
  add('low', 'red', 'keel');
  for (const s of [-1, 1])
    for (const z of [0])
      parts.push(...rivet('low', { at: local('low', [s * 0.845, 1.76, z]), out: [s, 0, 0], r: 0.1, n: 8, gap: false }));
  for (const s of [-1, 1])
    for (const z of SPRINGS)
      b.turned(
        [
          [0.36, 1.9],
          [0.4, 1.92, 1],
          [0.4, 2.02],
        ],
        12,
        { at: at(s * TREAD, 0, z) },
      );
  add('low', 'steel', 'spring cups');

  // ---- the face plate on a cast mount that is cut to the curve of the shell
  const FY = 3.53,
    FZ = 2.42,
    H = 1.22,
    c = 0.27;
  b.block(
    [
      [-1, FY - 0.98],
      [1, FY - 0.98],
      [1, FY + 0.98],
      [-1, FY + 0.98],
    ].flatMap(([s, y]) => [
      [s * 1.05, y, 2.3],
      [s * 1.12, y + (y < FY ? -0.04 : 0.04), 1.7],
    ]),
    { bevel: 0.04 },
  );
  add('front', 'red', 'mount');
  b.plate(
    [
      [-H + c, -H],
      [H - c, -H],
      [H, -H + c],
      [H, H - c],
      [H - c, H],
      [-H + c, H],
      [-H, H - c],
      [-H, -H + c],
    ].map(([x, y]) => [x, y + FY]),
    2.24,
    FZ,
    { bevel: 0.055, band: 0.085 },
  );
  add('front', 'yellow', 'face plate');
  [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].forEach(([x, y], i) =>
    parts.push(
      ...screw('front', { at: local('front', [x * 0.97, FY + y * 0.98, FZ]), r: 0.105, n: 10, spin: 0.4 + i * 1.3 }),
    ),
  );
  const face = makeFace('walker', { node: 'front', size: 2.32, x: 0, y: FY - FLOOR, z: FZ });
  parts.push(...face.parts);

  // ---- shoulders: a cast flange on the shell, the neck the visor turns on, a socket with a latch pin (this is where you hit him)
  for (const s of [-1, 1]) {
    const M = at(s * 1.9, SHOULDER[1], 0, 0, 0, (-s * PI) / 2);
    b.plate(circle(0.72, 8, 0, 0, PI / 8), 0.02, 0.17, {
      at: at(s * 1.9, SHOULDER[1], 0, 0, (s * PI) / 2, 0),
      bevel: 0.05,
    });
    add('back', 'red', 'shoulder boss');
    b.plate(circle(0.55, 8, 0, 0, PI / 8), 0.15, 0.25, {
      at: at(s * 1.9, SHOULDER[1], 0, 0, (s * PI) / 2, 0),
      bevel: 0.03,
    });
    add('back', 'steel', 'shoulder flange');
    b.turned(
      [
        [0.25, 0.2],
        [0.25, 0.44],
        [0.4, 0.46, 1],
        [0.42, 0.5, 1],
        [0.42, 0.74, 1],
        [0.38, 0.78, 1],
        [0.3, 0.78, 1],
        [0.26, 0.62],
        [0, 0.56],
      ],
      18,
      { at: M },
    );
    add('back', 'brass', 'socket', {
      axis: [local('back', [0, SHOULDER[1], 0]).map((v, i) => (i === 0 ? 0 : v)), [1, 0, 0]],
    });
    for (let i = 0; i < 4; i++) {
      const q = PI / 4 + (i * PI) / 2;
      parts.push(
        ...rivet('back', {
          at: local('back', [s * 2.14, SHOULDER[1] + sin(q) * 0.425, cos(q) * 0.425]),
          out: [s, 0, 0],
          r: 0.075,
          n: 5,
          gap: false,
        }),
      );
    }
    b.turned(
      [
        [0.07, -0.16],
        [0.07, 0.1],
        [0.11, 0.12, 1],
        [0.11, 0.2, 1],
        [0.05, 0.23],
      ],
      12,
      { at: at(s * 2.52, SHOULDER[1] + 0.4, 0) },
    );
    add('back', 'steel', 'latch pin');
  }
  // ---- the visor: a cast hood from shoulder to shoulder. Its own space: turned level, front on +z; at rest it is parked up against the head hoop.
  // `span` bends a wall round a line of points [x, z, low, high]: each piece is a solid with mitred ends. d0, d1 = distance of its two skins from the line.
  const span = (P, d0, d1, o) => {
    const dir = (u, v) => {
        const l = hypot(v[0] - u[0], v[1] - u[1]);
        return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l];
      },
      off = P.map((p, i) => {
        const n0 = i ? dir(P[i - 1], p) : dir(p, P[1]),
          n1 = i < P.length - 1 ? dir(p, P[i + 1]) : n0,
          k = 1 / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
        return [(n0[0] + n1[0]) * k, (n0[1] + n1[1]) * k];
      });
    for (let i = 0; i < P.length - 1; i++)
      b.block(
        [i, i + 1].flatMap((j) =>
          [
            [d0, 0],
            [d1, 0.035],
          ].flatMap(([d, s]) =>
            [P[j][2] + s, P[j][3] - s].map((y) => [P[j][0] + off[j][0] * d, VISOR[1] + y, P[j][1] + off[j][1] * d]),
          ),
        ),
        o,
      );
  };
  const both = (l) => [...l.map(([x, ...q]) => [-x, ...q]), ...[...l].reverse()],
    ARM = [2.3, -0.24, -0.27, 0.27],
    WAIST = [2.3, 0.95, -0.2, 0.36],
    CHEEK = [1.46, 2.66, -0.09, 0.42];
  // Low in front, so that light falls on the plate and the camera above him sees brows and eyes.
  span(both([ARM, WAIST, CHEEK]), 0, 0.27, { bevel: 0.045 });
  add('visor', 'red', 'visor');
  span(
    both([
      [2.3, 0.95, -0.31, -0.15],
      [1.46, 2.66, -0.2, -0.03],
    ]),
    0.02,
    0.33,
    { bevel: 0.035 },
  );
  add('visor', 'steel', 'visor lip');
  for (const s of [-1, 1])
    b.turned(
      [
        [0.27, -0.03],
        [0.27, 0.3],
        [0.34, 0.3, 1],
        [0.37, 0.26, 1],
        [0.37, -0.03],
      ]
        .reverse()
        .map(([r, y]) => [r, y, 0.6]),
      16,
      { at: at(s * 2.28, VISOR[1], 0, 0, 0, (-s * PI) / 2) },
    );
  add('visor', 'brass', 'visor bush');
  for (const x of [-1.15, 1.15])
    b.turned(
      [
        [0.12, 0],
        [0.12, 0.04, 1],
        [0.07, 0.09],
        [0, 0.1],
      ],
      10,
      { at: at(x, VISOR[1] + 0.19, 2.92, PI / 2, 0, 0) },
    );
  add('visor', 'brass', 'visor rivets');
  // Three shutters ride inside it, one behind the other. They only come out when he hides.
  for (const [n, z, w] of [
    ['lidA', 2.587, 1.41],
    ['lidB', 2.521, 1.385],
    ['lidC', 2.455, 1.36],
  ]) {
    W[n] = VISOR;
    node(n, 'visor');
    span(
      both([
        [w + 0.2, z - 0.42, -0.17, 0.41],
        [w, z, -0.2, 0.47],
      ]),
      0,
      0.06,
      { bevel: 0.022 },
    );
    add(n, 'red', 'shutter');
  }

  // ---- the key at the back: it turns in time with the song
  {
    const KY = 3.62,
      slab = (w, h, z0, z1, c) =>
        b.plate(
          [
            [-w + c, -h],
            [w - c, -h],
            [w, -h + c],
            [w, h - c],
            [w - c, h],
            [-w + c, h],
            [-w, h - c],
            [-w, -h + c],
          ],
          z0,
          z1,
          { at: at(0, KY, 0, 0, PI, 0), bevel: 0.045 },
        );
    slab(0.86, 0.96, 1.8, 2.1, 0.24);
    add('back', 'red', 'key boss');
    slab(0.72, 0.82, 2.08, 2.17, 0.2);
    add('back', 'steel', 'key plate');
    const k = key('walker', { parent: 'back', at: local('back', [0, KY, -2.17]), out: [0, 0, -1], size: 1.9, n: 14 });
    k.node.shade = 'body';
    nodes.push(k.node);
    parts.push(...k.parts);
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        parts.push(
          ...rivet('back', {
            at: local('back', [x * 0.54, KY + y * 0.64, -2.17]),
            out: [0, 0, -1],
            r: 0.085,
            n: 6,
            gap: false,
          }),
        );
  }

  // ---- treads
  const belts = {};
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const N = 'tread' + n;
    W[N] = [s * TREAD, 0, 0];
    node(N, 'all');
    const X = (x) => s * (TREAD + x);
    // Inner wall and saddle over the belt are one casting; the lip on the outside keeps the belt on.
    const wall = [
      [-1.42, 0.5],
      [-1.2, 0.34],
      [1.2, 0.34],
      [1.42, 0.5],
      [1.42, 0.95],
      [1.05, 1.3],
      [1.05, 1.52],
      [-1.05, 1.52],
      [-1.05, 1.3],
      [-1.42, 0.95],
    ];
    b.plate(
      wall.map(([z, y]) => [z, y]),
      -0.065,
      0.065,
      { at: at(X(-0.64), 0, 0, 0, -PI / 2, 0), bevel: 0.035 },
    );
    b.block(
      [
        [-1, 1.3],
        [1, 1.3],
        [1, 1.12],
        [-1, 1.12],
      ].flatMap(([e, z]) =>
        z > 1.2
          ? [
              [X(-0.7), 1.47, e * z],
              [X(0.68), 1.47, e * z],
            ]
          : [
              [X(-0.7), 1.67, e * z],
              [X(0.68), 1.67, e * z],
            ],
      ),
      { bevel: 0.045 },
    );
    b.block(
      [
        [-1, 1.05],
        [1, 1.05],
      ].flatMap(([e, z]) => [
        [X(0.57), 1.28, e * z * 0.9],
        [X(0.68), 1.28, e * z * 0.9],
        [X(0.57), 1.52, e * z],
        [X(0.68), 1.52, e * z],
      ]),
      { bevel: 0.03 },
    );
    add(N, 'blue', 'tread frame');
    b.block(
      [
        [-1.25, 0.45],
        [1.25, 0.45],
        [1.25, 0.97],
        [-1.25, 0.97],
      ].flatMap(([z, y]) => [
        [X(-0.6), y, z],
        [X(-0.12), y, z],
      ]),
      { bevel: 0.03 },
    );
    add(N, 'black', 'beam');
    for (const z of WHEELS)
      b.turned(
        [
          [0.16, -0.14],
          [0.16, 0.2],
        ],
        6,
        { at: at(X(0), HUB, z, 0, 0, (-s * PI) / 2) },
      );
    for (const z of SPRINGS) {
      b.turned(
        [
          [0.4, 1.64],
          [0.4, 1.72, 1],
          [0.36, 1.76, 1],
          [0.2, 1.74],
        ],
        14,
        { at: at(X(0), 0, z) },
      );
    }
    add(N, 'steel', 'axles');
    for (const z of SPRINGS)
      b.turned(
        [
          [0.14, 1.7],
          [0.14, 2.75, 1],
          [0, 2.75],
        ],
        12,
        { at: at(X(0), 0, z) },
      );
    add(N, 'chrome', 'posts', { axis: up([0, 0, 0]) });
    for (const z of [-0.93, 0.93])
      for (const x of [-0.45, 0.45])
        parts.push(...rivet(N, { at: local(N, [X(x), 1.67, z]), out: [0, 1, 0], r: 0.085, n: 6, gap: false }));
    WHEELS.forEach((z, i) => {
      const w = `wheel${n}${i}`;
      W[w] = [X(0.2), HUB, z];
      node(w, N, N);
      const M = at(X(0.2), HUB, z, 0, 0, (-s * PI) / 2),
        r = 0.475;
      b.turned(
        [
          [r, -0.3],
          [r, 0.2, 1],
          [r - 0.03, 0.23, 1],
          [r - 0.1, 0.23, 1],
          [r - 0.13, 0.08],
          [0.2, 0.1],
          [0.19, 0.25, 1],
          [0.15, 0.27, 0.8],
          [0, 0.27],
        ],
        16,
        { at: M },
      );
      for (let j = 0; j < 3; j++) rib(b, M.clone().multiply(at(0, 0, 0, 0, (j * 2 * PI) / 3 + PI / 3, 0)));
      add(w, 'brass', 'wheel', { axis: [local(w, [X(0.2), HUB, z]), [1, 0, 0]] });
      b.turned(
        [
          [0.075, 0.05],
          [0.075, 0.51, 1],
          [0, 0.53],
        ],
        8,
        { at: M.clone().multiply(at(0, 0, CRANK)) },
      );
      add(w, 'steel', 'crank pin');
    });
    // The coupling rod: all three wheels turn together, as on an engine.
    const R = 'rod' + n;
    W[R] = [X(0.2), HUB, 0];
    node(R, N, N);
    b.plate(
      [
        [-1.32, -0.1],
        [-1.24, -0.16],
        [-1.06, -0.16],
        [-0.98, -0.08],
        [-0.17, -0.08],
        [-0.1, -0.16],
        [0.1, -0.16],
        [0.17, -0.08],
        [0.98, -0.08],
        [1.06, -0.16],
        [1.24, -0.16],
        [1.32, -0.1],
        [1.32, 0.1],
        [1.24, 0.16],
        [1.06, 0.16],
        [0.98, 0.08],
        [0.17, 0.08],
        [0.1, 0.16],
        [-0.1, 0.16],
        [-0.17, 0.08],
        [-0.98, 0.08],
        [-1.06, 0.16],
        [-1.24, 0.16],
        [-1.32, 0.1],
      ],
      -0.05,
      0.05,
      { at: at(X(0.2 + 0.4), HUB, 0, 0, PI / 2, 0), bevel: 0.022 },
    );
    add(R, 'steel', 'coupling rod');
    for (const z of WHEELS)
      b.turned(
        [
          [0.12, 0],
          [0.12, 0.05, 1],
          [0.076, 0.07],
        ],
        8,
        { at: at(X(0.65), HUB, z, 0, 0, (-s * PI) / 2) },
      );
    add(R, 'brass', 'rod eyes');
    const t = new Tread({ wheels: WHEELS.map((z) => [z, HUB, WR]), width: 1.0, link: 0.4, thick: 0.15 });
    belts[n] = t;
    own(N, t.mesh, 'belt', false);
  }
  // Four springs, one mesh.
  const coils = [],
    g = new T.BufferGeometry();
  {
    for (let i = 0; i < 4; i++) coils.push(new Tube(27, 0.062, steelSkin(), 5));
    const len = coils[0].P.length,
      P = new Float32Array(len * 4),
      N = new Float32Array(len * 4),
      I = [];
    coils.forEach((q, i) => {
      P.set(q.P, i * len);
      N.set(q.N, i * len);
      for (const v of q.g.index.array) I.push(v + (i * len) / 3);
      q.P = P.subarray(i * len, (i + 1) * len);
      q.N = N.subarray(i * len, (i + 1) * len);
    });
    g.setIndex(I);
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
  }
  const springs = own('all', shadow(new T.Mesh(g, steelSkin())), 'springs', false);

  // ---- arms. Each bone runs along +y from its joint, its hinge along z.
  for (const n of ['L', 'R']) {
    for (const p of ['upper', 'fore', 'hand', 'stick']) {
      W[p + n] = [0, 0, 0];
      node(p + n);
    }
    const U = 'upper' + n,
      F = 'fore' + n,
      G = 'hand' + n;
    b.block(
      [
        [0.22, 0.28],
        [0.33, 0.44],
        [0.29, L1 - 0.42],
        [0.26, L1 - 0.3],
      ].flatMap(([w, y]) => [
        [-w, y, -w],
        [w, y, -w],
        [w, y, w],
        [-w, y, w],
      ]),
      { bevel: 0.04 },
    );
    for (const s of [-1, 1])
      b.plate(
        [
          [-0.28, L1 - 0.5],
          [0.28, L1 - 0.5],
          [0.3, L1],
          [0.18, L1 + 0.24],
          [-0.18, L1 + 0.24],
          [-0.3, L1],
        ],
        s * 0.24 - 0.075,
        s * 0.24 + 0.075,
        { bevel: 0.03 },
      );
    add(U, 'blue', 'upper arm');
    b.turned(
      [
        [0, -0.3],
        [0.16, -0.255],
        [0.26, -0.15],
        [0.3, 0],
        [0.26, 0.15],
        [0.16, 0.25],
        [0.16, 0.34],
      ],
      16,
    );
    add(U, 'steel', 'shoulder ball', { axis: up([0, 0, 0]) });
    b.turned(
      [
        [0.28, 0.3, 0.6],
        [0.28, 0.37, 1],
        [0.24, 0.4, 1],
        [0, 0.4],
      ],
      8,
      { at: at(0, L1, 0, PI / 2, 0, 0) },
    );
    b.turned(
      [
        [0, -0.4],
        [0.24, -0.4, 1],
        [0.28, -0.37, 1],
        [0.28, -0.3, 0.6],
      ],
      8,
      { at: at(0, L1, 0, PI / 2, 0, 0) },
    );
    add(U, 'brass', 'elbow caps', {
      axis: [
        [0, L1, 0],
        [0, 0, 1],
      ],
    });
    b.plate(
      [
        [-0.24, 0],
        [-0.15, -0.2],
        [0.15, -0.2],
        [0.24, 0],
        [0.22, 0.4],
        [-0.22, 0.4],
      ],
      -0.155,
      0.155,
      { bevel: 0.03 },
    );
    b.block(
      [
        [0.24, 0.34],
        [0.31, 0.47],
        [0.26, L2 - 0.42],
        [0.22, L2 - 0.34],
      ].flatMap(([w, y]) => [
        [-w, y, -w],
        [w, y, -w],
        [w, y, w],
        [-w, y, w],
      ]),
      { bevel: 0.04 },
    );
    for (const s of [-1, 1])
      b.plate(
        [
          [-0.2, L2 - 0.44],
          [0.2, L2 - 0.44],
          [0.2, L2],
          [0.12, L2 + 0.16],
          [-0.12, L2 + 0.16],
          [-0.2, L2],
        ],
        s * 0.27 - 0.065,
        s * 0.27 + 0.065,
        { bevel: 0.025 },
      );
    b.box(0, L2 - 0.42, 0, 0.4, 0.14, 0.66, { bevel: 0.03 });
    add(F, 'blue', 'forearm');
    // The hand: a split brass sleeve round the stick, two pivots, two clamp bolts.
    ring(
      b,
      [
        [0.13, -0.24],
        [0.2, -0.24, 1],
        [0.225, -0.215, 1],
        [0.225, 0.215, 1],
        [0.2, 0.24, 1],
        [0.13, 0.24],
      ],
      14,
    );
    for (const s of [-1, 1])
      b.turned(
        [
          [0.1, 0.12],
          [0.12, 0.35, 1],
          [0.09, 0.38, 1],
          [0, 0.38],
        ],
        8,
        { at: at(0, 0, 0, (s * PI) / 2, 0, 0) },
      );
    b.box(0.24, 0, 0, 0.14, 0.34, 0.2, { bevel: 0.03 });
    add(G, 'brass', 'hand');
    const O = -LS;
    b.turned(
      [
        [0, O - 0.64],
        [0.15, O - 0.62],
        [0.2, O - 0.55],
        [0.2, O - 0.38],
        [0.13, O - 0.27],
        [0.13, O + 0.28],
        [0.165, O + 0.36],
        [0.165, -0.8],
        [0.25, -0.78],
        [0.285, -0.73],
        [0.285, -0.56],
        [0.25, -0.5],
        [0.25, -0.44],
      ],
      10,
    );
    const e = [];
    for (let i = 0; i <= 10; i++) {
      const a = -1.05 + (i / 10) * (1.05 + PI / 2),
        r = BALL * (i === 5 ? 0.965 : 1);
      e.push([max(0, cos(a) * r), sin(a) * r]);
    }
    b.turned(e, 16);
    const p = b.take('stick' + n, 'red', 'stick'),
      m = shadow(new T.Mesh(p.geometry, stickSkin()));
    own('stick' + n, m, 'stick', false);
  }

  // ---- the skin: rings of corners, the first is the middle; acting.js moves them
  const RN = 12,
    AN = 48,
    P = [0, 0, 0],
    I = [];
  for (let i = 1; i <= RN; i++)
    for (let j = 0; j < AN; j++) {
      const a = (j / AN) * 2 * PI,
        r = ((RS * i) / RN) * (1 + (1 / cos(((a + PI / 8) % (PI / 4)) - PI / 8) - 1) * (i / RN) ** 3);
      P.push(sin(a) * r, 0, cos(a) * r);
    }
  for (let j = 0; j < AN; j++) {
    const q = (j + 1) % AN;
    I.push(0, 1 + j, 1 + q);
    for (let i = 1; i < RN; i++) {
      const a = 1 + (i - 1) * AN,
        d = a + AN;
      I.push(a + j, d + j, d + q, a + j, d + q, a + q);
    }
  }
  const sg = new T.BufferGeometry();
  sg.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  sg.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      P.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  sg.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      P.map(() => 0.5),
      3,
    ),
  );
  sg.setIndex(I);
  const skin = own('hoop', shadow(new T.Mesh(sg, headSkin())), 'skin', false);
  // Loose nuts on it.
  W.nuts = [0, SKIN, 0];
  node('nuts', 'body');
  b.plate(circle(0.21, 6), 0, 0.17, { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.03 }, [circle(0.11, 6)]);
  const ng = b.take('nuts', 'brass').geometry;
  ng.deleteAttribute('edge');
  const nuts = shadow(
    new T.InstancedMesh(ng, new T.MeshPhysicalMaterial({ color: '#d9a03c', metalness: 1, roughness: 0.28 }), NUTS),
  );
  own('nuts', nuts, 'nuts', false);

  // ---- rings over the floor: brush strokes with a dark heel. Radius and width come from acting.js.
  node('floor');
  const fp = new Float32Array(RINGS * (RSEG + 1) * 3 * 3),
    fc = new Float32Array(fp.length),
    fi = [];
  for (let r = 0; r < RINGS; r++)
    for (let j = 0; j < RSEG; j++)
      for (let e = 0; e < 2; e++) {
        const a = r * (RSEG + 1) * 3 + j * 3 + e;
        fi.push(a, a + 1, a + 4, a, a + 4, a + 3);
      }
  for (let i = 0; i < fc.length / 3; i++)
    fc.set(
      [
        [0.55, 0.16, 0.02],
        [1, 0.62, 0.1],
        [1, 0.93, 0.72],
      ][i % 3],
      i * 3,
    );
  const fg = new T.BufferGeometry();
  fg.setAttribute('position', new T.BufferAttribute(fp, 3));
  fg.setAttribute('color', new T.BufferAttribute(fc, 3));
  fg.setIndex(fi);
  const rings = own(
    'floor',
    new T.Mesh(
      fg,
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    ),
    'rings',
    false,
  );
  rings.frustumCulled = false;
  rings.visible = false;
  // Light inside, only seen when his staves part.
  const core = own(
    'low',
    new T.Mesh(
      new T.CylinderGeometry(1.7, 1.7, 2.9, 8, 1, true).rotateY(PI / 8).translate(0, 3.6, 0),
      new T.MeshBasicMaterial({ color: '#ff9a2a' }),
    ),
    'core',
  );
  core.visible = false;

  // ---- the little one who jumps on him: a clean cast toy, fresh from the box. Painted corners, one mesh. Soles at -FEET.
  node('toy');
  const kid = [],
    paint = (hex) => {
      const g = b.take('toy', 'red').geometry,
        c = new T.Color(hex),
        e = g.attributes.edge,
        C = new Float32Array(e.count * 3);
      for (let i = 0; i < e.count; i++)
        for (let j = 0; j < 3; j++) C[i * 3 + j] = min(1, c.toArray()[j] * (1 + 0.35 * e.getX(i)) + 0.05 * e.getX(i));
      g.setAttribute('color', new T.BufferAttribute(C, 3));
      kid.push(g);
    };
  const oct = (w, d, c, y) =>
    [
      [w - c, d],
      [w, d - c],
      [w, c - d],
      [w - c, -d],
      [c - w, -d],
      [-w, c - d],
      [-w, d - c],
      [c - w, d],
    ].map(([x, z]) => [x, y, z]);
  b.block(
    [
      ...oct(0.46, 0.42, 0.16, -0.5),
      ...oct(0.6, 0.54, 0.2, -0.3),
      ...oct(0.6, 0.54, 0.2, 0.26),
      ...oct(0.5, 0.45, 0.17, 0.46),
    ],
    { bevel: 0.05 },
  );
  for (const s of [-1, 1])
    b.hose(
      [
        [s * 0.5, -0.02, 0],
        [s * 0.74, 0.1, 0.06],
        [s * 0.84, 0.32, 0.1],
      ],
      0.1,
      6,
      { steps: 2 },
    );
  paint('#ff8a1c');
  for (const s of [-1, 1]) {
    b.block(
      [
        [-0.17, -FEET, -0.24],
        [0.17, -FEET, -0.24],
        [-0.19, -FEET, 0.36],
        [0.19, -FEET, 0.36],
        [-0.17, -0.66, 0.38],
        [0.17, -0.66, 0.38],
        [-0.13, -0.5, 0.06],
        [0.13, -0.5, 0.06],
        [-0.14, -0.5, -0.2],
        [0.14, -0.5, -0.2],
      ].map(([x, y, z]) => [s * 0.25 + x, y, z]),
      { bevel: 0.035 },
    );
    b.box(s * 0.87, 0.42, 0.11, 0.26, 0.28, 0.28, { bevel: 0.05 });
  }
  {
    const M = at(0, 0.02, -0.03, -0.14, 0, 0);
    b.block([...oct(0.6, 0.56, 0.2, 0.36), ...oct(0.6, 0.56, 0.2, 0.52), ...oct(0.4, 0.37, 0.14, 0.78)], {
      at: M,
      bevel: 0.045,
    });
    b.block(
      [
        [-0.44, 0.38, 0.45],
        [0.44, 0.38, 0.45],
        [-0.44, 0.5, 0.45],
        [0.44, 0.5, 0.45],
        [-0.3, 0.36, 0.95],
        [0.3, 0.36, 0.95],
        [-0.3, 0.44, 0.95],
        [0.3, 0.44, 0.95],
      ],
      { at: M, bevel: 0.03 },
    );
  }
  paint('#1f55e0');
  for (const s of [-1, 1]) b.plate(circle(0.16, 12, s * 0.175, 0.13), 0.52, 0.565, { bevel: 0.015 });
  paint('#fffaf0');
  for (const s of [-1, 1]) b.plate(circle(0.09, 10, s * 0.16, 0.15), 0.55, 0.585, { bevel: 0.01 });
  {
    const arc = (r, k) =>
      Array.from({ length: 8 }, (_, i) => {
        const a = -PI * 0.88 + ((k ? 7 - i : i) / 7) * PI * 0.76;
        return [cos(a) * r, sin(a) * r * 0.8 - 0.04];
      });
    b.plate([...arc(0.265, 0), ...arc(0.195, 1)], 0.52, 0.56, { bevel: 0.01 });
  }
  paint('#1a1210');
  b.turned(
    [
      [0.12, 0.76],
      [0.12, 0.84, 1],
      [0.07, 0.88],
      [0, 0.88],
    ],
    8,
  );
  paint('#e0a93c');
  const kg = new T.BufferGeometry();
  {
    const all = { position: [], normal: [], color: [] },
      I = [];
    for (const g of kid) {
      const n = all.position.length / 3;
      for (const k in all) for (const v of g.attributes[k].array) all[k].push(v);
      for (const i of g.index.array) I.push(i + n);
    }
    for (const k in all) kg.setAttribute(k, new T.Float32BufferAttribute(all[k], 3));
    kg.setIndex(I);
  }
  const ball = own(
    'toy',
    shadow(
      new T.Mesh(
        kg,
        new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12 }),
      ),
    ),
    'toy',
    false,
  );

  const mounts = [1, -1].map((s) => ({
    node: 'body',
    at: [s * SHOULDER[0], SHOULDER[1] - FLOOR, 0],
    r: 0.55,
    tool: ['upper', 'fore', 'hand', 'stick'].map((n) => n + (s > 0 ? 'L' : 'R')),
  }));
  for (const p of parts) if (['springs', 'rings'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // The arm is gone: its brass sleeve is torn off in the socket, and one bent strap still points at where it was.
  for (const s of [-1, 1])
    stump(
      { nodes, parts },
      {
        after: 'upper' + (s > 0 ? 'L' : 'R'),
        parent: 'back',
        at: local('back', [s * 2.4, SHOULDER[1], 0]),
        turn: facing([s, 0, 0.1]),
      },
      (b, take) => {
        torn(b, 0.38, { y: 0.1, high: 0.62, n: 4, wide: 0.9, thick: 0.1, seed: s + 5 });
        take('brass', 'torn sleeve');
        strap(
          b,
          [
            [-0.1, -0.1],
            [0.75, -0.06],
            [1.05, 0.75],
          ],
          0.5,
          0.15,
          { tear: 0.12 },
        );
        take('steel', 'bent strap');
      },
    );
  return {
    nodes,
    parts,
    face,
    belts,
    coils,
    springs,
    skin,
    nuts,
    rings,
    toy: ball,
    SKINMESH: [RN, AN],
    marks: marks(nodes, parts, { local }),
    mounts,
    core: { node: 'front', at: [0, FY - FLOOR, FZ], r: 1 },
    glow: core,
    sockets: [{ fx: 'stars', node: 'hoop', live: 'dizzy', o: { at: [0, 1.7, 0], r: 1.5, size: 0.4 } }],
  };
}
