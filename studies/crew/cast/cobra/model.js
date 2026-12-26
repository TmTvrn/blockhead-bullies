// The cobra: a red box head with a hood of sponges, on a chain of blue barrels, a steel ring on every second one. 1 unit = .43 m, he faces +z, his left is +x.
// Joints: all > seg0..N-1 (barrels, head end first; origin = middle, y towards the head, -z = his back), ring0..N (collars, one on every joint: plain blue, every second one steel),
//   head (ball at the top of the neck) > fangL/R (pin under the jaw), linkL/R (upright pin on the cheek) > wingL/R (upright pin at the end of the link)
//   > upL/R, lowL/R (the two arms of a hood frame on one pin: they close like scissors and squeeze the sponge between them); ball (at the tip of the tail).
// Two upright pins on each side let the hood spread wide, fold back, or close over his face like two hands.
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, bolt, pin, seat } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
import { sponge, goo, Tube } from '../../kit/stuff.js';
import { beam, loft, tile } from './shapes.js';
import { facing, stump, torn } from '../../kit/broken.js';
const { sin, cos, PI, max, min } = Math;
export const N = 20,
  R = Array.from({ length: N + 1 }, (_, i) => (i < 7 ? 0.58 + 0.014 * i : i < 11 ? 0.67 : 0.67 - 0.041 * (i - 10))),
  LONG = Array.from({ length: N }, (_, i) => min(0.88, max(0.56, 1.42 * R[i])));
export const BALL = 0.36,
  STALK = 0.62,
  HEAD = [3.1, 2.7],
  FANG = [0.82, 0.08, 0.92],
  HINGE = [1.72, 1.45, 0.62],
  LINK = 0.44,
  PIN = 0.3;
export const TIP = [0, -1.5, -0.12]; // of a fang, in its joint
// The two arms of a hood frame as lines round their pin (left side), 0 = at the pin, 1 = the outermost point where they pass each other.
const K = 0.93,
  even = (l, n) =>
    new T.SplineCurve(l.map(([x, y]) => new T.Vector2(x * K, y * K))).getSpacedPoints(n).map((p) => [p.x, p.y]);
export const ARM = {
  n: 18,
  up: even(
    [
      [0.1, 0.22],
      [-0.3, 0.85],
      [-0.2, 1.5],
      [0.4, 1.86],
      [1.25, 1.75],
      [1.9, 1.12],
      [2.12, 0.0],
    ],
    18,
  ),
  low: even(
    [
      [0.1, -0.22],
      [-0.28, -0.95],
      [-0.25, -1.85],
      [0.2, -2.55],
      [0.95, -2.25],
      [1.7, -1.25],
      [2.11, -0.04],
    ],
    18,
  ),
};

export function makeModel() {
  const nodes = [{ name: 'all', at: [0, 0, 0] }],
    parts = [],
    b = new Board(),
    node = (name, parent, p, shade) => nodes.push({ name, parent, at: p, ...(shade ? { shade } : {}) }),
    add = (n, kind, label, o) => parts.push(b.take(n, kind, label, o));
  const Y = {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  };
  // A plain small rivet, 30 triangles.
  const stud = (n, p, out, r, kind = 'brass') => {
    b.turned(
      [
        [r, 0],
        [r * 0.78, r * 0.42, 1],
        [0, r * 0.6],
      ],
      6,
      { at: seat(p, out) },
    );
    add(n, kind, 'stud');
  };
  // ---- the chain
  for (let i = 0; i < N; i++) {
    const r = R[i],
      q = R[i + 1],
      h = LONG[i] / 2,
      s = 'seg' + i;
    node(s, 'all', [0, 0.7 + i, -9]);
    // A barrel: domed ends that hide in the collars, a belly.
    b.turned(
      [
        [0, -h - 0.03],
        [0.84 * q, -h - 0.02],
        [0.955 * q, -h + 0.16, 0.7],
        [r, 0],
        [0.955 * r, h - 0.16, 0.7],
        [0.84 * r, h + 0.02],
        [0, h + 0.03],
      ],
      i < 12 ? 16 : 13,
    );
    add(s, 'blue', 'barrel');
    // A scale on every second back.
    if (i < N - 1 && !(i % 2)) {
      const w = 0.46 * r,
        l = h - 0.17;
      tile(b, w, l, 0.78 * r, r * 1.13, 0.05, at(0, 0, 0, 0, PI, 0));
      add(s, 'red', 'scale');
    }
  }
  for (let i = 0; i <= N; i++) {
    const r = R[i],
      w = i === 0 ? 0.13 : 0.155 + 0.05 * r,
      s = 'ring' + i,
      n = i < 12 ? 16 : 13;
    node(s, 'all', [3, 0.7 + i, -9]);
    b.turned(
      [
        [0.86 * r, -w],
        [1.035 * r, -w, 1],
        [1.075 * r, -w + 0.035, 1],
        [1.075 * r, w - 0.035, 1],
        [1.035 * r, w, 1],
        [0.86 * r, w],
        [0.86 * r, -w],
      ],
      n,
    );
    add(s, i % 2 ? 'steel' : 'blue', 'collar', Y);
  }
  // The golden ball he sets so much store by.
  node('ball', 'all', [6, 1, -9]);
  b.turned(
    [
      [0.1, -0.3],
      [0.1, 0],
      [0, 0.02],
    ],
    10,
  );
  b.turned(
    [
      [0.13, -0.2],
      [0.17, -0.18, 1],
      [0.17, -0.1, 1],
      [0.13, -0.08],
    ],
    12,
  );
  add('ball', 'steel', 'stalk', Y);
  {
    const B = BALL,
      y = -STALK,
      l = [];
    for (let i = 0; i <= 10; i++) {
      const a = -PI / 2 + (i / 10) * PI;
      l.push([max(0, cos(a) * B), y + sin(a) * B, 0]);
    }
    b.turned(l, 20);
    b.turned(
      [
        [B * 0.98, y - 0.075],
        [B * 1.09, y - 0.055, 1],
        [B * 1.09, y + 0.055, 1],
        [B * 0.98, y + 0.075],
      ],
      16,
    );
    b.turned(
      [
        [0.13, y + B * 0.9],
        [0.19, y + B * 0.95, 1],
        [0.17, y + B + 0.1, 1],
        [0.11, y + B + 0.12],
      ],
      14,
    );
    add('ball', 'brass', 'ball', Y);
  }

  // ---- the head
  const [W, H] = HEAD,
    y0 = 0.12,
    y1 = y0 + H,
    my = (y0 + y1) / 2,
    hw = W / 2,
    hh = H / 2;
  node('head', 'all', [0, 4, 0], 'head');
  const oct = (w, h, c, y = my) =>
    [
      [-w + c, -h],
      [w - c, -h],
      [w, -h + c],
      [w, h - c],
      [w - c, h],
      [-w + c, h],
      [-w, h - c],
      [-w, -h + c],
    ].map(([x, v]) => [x, v + y]);
  b.block(
    [-0.86, 0.75].flatMap((z) => oct(hw - 0.12, hh - 0.1, 0.18).map(([x, y]) => [x, y, z])),
    { bevel: 0.055, band: 0.1 },
  );
  add('head', 'red', 'box');
  // Front slab, with the yellow plate on it.
  b.plate(oct(hw, hh, 0.24), 0.62, 0.98, { bevel: 0.055, band: 0.02 });
  add('head', 'red', 'frame');
  b.plate(oct(hw - 0.09, hh - 0.13, 0.2), 0.94, 1.0, { bevel: 0.02 });
  add('head', 'black', 'gasket');
  b.plate(oct(hw - 0.155, hh - 0.195, 0.18), 0.96, 1.12, { bevel: 0.045, band: 0.08 });
  add('head', 'yellow', 'plate');
  for (const [i, [x, y]] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].entries()) {
    parts.push(
      ...screw('head', { at: [x * (hw - 0.34), my + y * (hh - 0.38), 1.12], r: 0.095, spin: i * 1.3 + 0.4, n: 14 }),
    );
  }
  const face = makeFace('walker', { node: 'head', size: 2.5, z: 1.12, y: my + 0.03, inside: 0.4 });
  parts.push(...face.parts);
  // Back: a bolted hatch with louvres.
  b.plate(oct(0.92, 0.82, 0.2), 0.84, 1.0, { at: at(0, 0, 0, 0, PI, 0), bevel: 0.045 });
  add('head', 'red', 'hatch');
  for (const [x, y] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ])
    stud('head', [x * 0.7, my + y * 0.62, -0.998], [0, 0, -1], 0.1, 'steel');
  for (let i = 0; i < 4; i++) tile(b, 0.44, 0.055, 0.99, 1.03, 0.012, at(0, my + 0.36 - i * 0.24, 0, 0, PI, 0));
  add('head', 'black', 'louvres');
  // Neck socket, with the ball of the first barrel in it.
  b.turned(
    [
      [0.62, -0.16],
      [0.7, -0.16, 1],
      [0.76, -0.1, 1],
      [0.76, 0.1, 1],
      [0.84, 0.14, 1],
      [0.84, 0.24],
    ],
    26,
  );
  add('head', 'black', 'socket');
  for (const [s, k] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    // Fang: a brass cup on a pin under the jaw, a hollow steel needle bent back. The cup is what comes off.
    const [fx, fy, fz] = FANG,
      F = 'fang' + k;
    for (const d of [-1, 1])
      b.block(
        [
          [fy - 0.13, fz - 0.14],
          [fy - 0.13, fz + 0.12],
          [fy + 0.2, fz + 0.18],
          [fy + 0.2, fz - 0.24],
        ].flatMap(([y, z]) => [
          [s * fx + d * 0.38, y, z],
          [s * fx + d * 0.27, y, z],
        ]),
        { bevel: 0.02 },
      );
    add('head', 'red', 'jaw');
    node(F, 'head', [s * fx, fy - 0.02, fz], 'head');
    parts.push(
      ...pin('head', {
        from: [s * fx - 0.38, fy - 0.02, fz],
        to: [s * fx + 0.38, fy - 0.02, fz],
        r: 0.07,
        caps: 0.11,
        n: 7,
      }),
    );
    b.turned(
      [
        [0.21, -0.42],
        [0.265, -0.4, 1],
        [0.265, -0.24, 1],
        [0.2, -0.18, 1],
        [0.2, 0.0],
        [0.15, 0.1],
        [0, 0.14],
      ],
      16,
    );
    add(F, 'brass', 'cup', Y);
    loft(b, [[0, -0.34, 0], [0, -0.72, 0.05], [0, -1.12, 0.02], TIP], (u) => 0.215 - 0.155 * u ** 1.15, 14, 9);
    add(F, 'chrome', 'fang');
    b.turned(
      [
        [0.055, 0],
        [0, 0.001],
      ],
      10,
      { at: at(...TIP, PI - 0.36, 0, 0) },
    );
    add(F, 'dark', 'bore');
    // Slime pipe from the hood's hinge down to the fang.
    b.hose(
      [
        [s * 1.43, 0.86, 0.2],
        [s * 1.6, 0.45, 0.24],
        [s * 1.5, 0.12, 0.5],
        [s * 1.18, 0.04, 0.8],
      ],
      0.085,
      8,
      { steps: 8 },
    );
    add('head', 'blue', 'pipe');
    // First upright pin: blue iron on the cheek, two knuckles.
    const [wx, wy, wz] = HINGE,
      l = 'link' + k,
      w = 'wing' + k;
    b.block(
      [
        [-0.5, 0.5],
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
      ].flatMap(([y, z]) => [
        [s * 1.38, wy + y * 1.2, wz - 0.3 + z * 0.9],
        [s * 1.52, wy + y * 1.08, wz - 0.3 + z * 0.8],
      ]),
      { bevel: 0.03 },
    );
    for (const y of [-0.34, 0.34]) {
      b.box(s * 1.6, wy + y, wz, 0.24, 0.22, 0.26, { bevel: 0.02 });
      b.turned(
        [
          [0.07, -0.11],
          [0.15, -0.11, 1],
          [0.17, -0.09, 1],
          [0.17, 0.09, 1],
          [0.15, 0.11, 1],
          [0.07, 0.11],
        ],
        9,
        { at: at(s * wx, wy + y, wz) },
      );
    }
    add('head', 'blue', 'hinge');
    for (const [y, z] of [
      [0.4, -0.58],
      [-0.4, -0.58],
    ])
      stud('head', [s * 1.515, wy + y, wz + z + 0.02], [s, 0, 0], 0.085, 'steel');
    parts.push(
      ...pin('head', {
        from: [s * wx, wy - 0.5, wz],
        to: [s * wx, wy + 0.5, wz],
        r: 0.07,
        caps: 0.13,
        kind: 'brass',
        n: 9,
      }),
    );
    // The link, and the second pin at its end.
    node(
      l,
      'head',
      HINGE.map((v, i) => (i ? v : s * v)),
      'head',
    );
    node(w, l, [s * LINK, 0, 0], 'head');
    b.turned(
      [
        [0.08, -0.21],
        [0.16, -0.21, 1],
        [0.16, 0.21, 1],
        [0.08, 0.21],
      ],
      14,
    );
    b.box((s * LINK) / 2, 0, 0, LINK - 0.2, 0.36, 0.22, { bevel: 0.03 });
    for (const y of [-0.22, 0.22])
      b.turned(
        [
          [0.07, -0.075],
          [0.15, -0.075, 1],
          [0.165, -0.055, 1],
          [0.165, 0.055, 1],
          [0.15, 0.075, 1],
          [0.07, 0.075],
        ],
        9,
        { at: at(s * LINK, y, 0) },
      );
    add(l, 'blue', 'link');
    parts.push(...pin(l, { from: [s * LINK, -0.31, 0], to: [s * LINK, 0.31, 0], r: 0.065, caps: 0.1, n: 7 }));
    b.turned(
      [
        [0.075, -0.13],
        [0.15, -0.13, 1],
        [0.15, 0.13, 1],
        [0.075, 0.13],
      ],
      14,
    );
    b.box(s * 0.15, 0, 0, 0.26, 0.24, 0.24, { bevel: 0.02 });
    b.turned(
      [
        [0, -0.34],
        [0.27, -0.34, 1],
        [0.29, -0.31, 1],
        [0.29, -0.28, 1],
        [0.12, -0.27],
        [0.12, 0.27],
        [0.29, 0.28, 1],
        [0.29, 0.31, 1],
        [0.27, 0.34, 1],
        [0, 0.34],
      ],
      15,
      { at: at(s * PIN, 0, 0, PI / 2, 0, 0) },
    );
    add(w, 'blue', 'boss');
    parts.push(
      ...bolt(w, { at: [s * PIN, 0, 0.34], r: 0.13, gap: false }),
      ...bolt(w, { at: [s * PIN, 0, -0.34], out: [0, 0, -1], r: 0.13, gap: false }),
    );
    // The arms: heavy red bars, the upper one in front of the lower, each with one blue clamp that bites the sponge.
    for (const [n, line, z] of [
      ['up' + k, ARM.up, 0.14],
      ['low' + k, ARM.low, -0.14],
    ]) {
      node(n, w, [s * PIN, 0, 0], 'head');
      const l = line.map(([x, y]) => [s * x, y]),
        zu = (u) => z * (1 - 0.93 * T.MathUtils.smoothstep(u, 0.5, 0.95));
      beam(b, l, { w: (u) => 0.32 - 0.09 * u, d: 0.27, c: 0.055, z: zu });
      if (n[0] === 'l') {
        const q = Math.abs(l[l.length - 1][0]),
          a = [0, 1, 2, 3].map((i) => [s * q * cos(0.14 * i - 0.04), q * sin(0.14 * i - 0.04)]);
        beam(b, a, { w: 0.17, d: 0.2, c: 0.03, start: false });
      }
      /* its thin end slides into the upper one */ b.turned(
        [
          [0.12, -0.13],
          [0.23, -0.13, 1],
          [0.25, -0.11, 1],
          [0.25, 0.11, 1],
          [0.23, 0.13, 1],
          [0.12, 0.13],
        ],
        16,
        { at: at(0, 0, z * 0.92, PI / 2, 0, 0) },
      );
      add(n, 'red', 'arm');
      for (const i of n[0] === 'u' ? [10] : [8]) {
        const p = l[i],
          a = Math.atan2(l[i + 1][1] - l[i - 1][1], l[i + 1][0] - l[i - 1][0]);
        b.box(0, 0, 0, 0.23, 0.41, 0.37, { at: at(p[0], p[1], zu(i / ARM.n), 0, 0, a), bevel: 0.03 });
        add(n, 'blue', 'clamp');
      }
    }
  }
  // ---- soft things, moved by acting.js: two sponges, the slime (two arcs in one mesh, a puddle, drops), and a small guest for later
  const wet = { value: 1 },
    soaked = (m, u) => {
      const old = m.material.onBeforeCompile;
      m.material.onBeforeCompile = (s) => {
        old(s);
        s.uniforms.uWet = u;
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec3 rest;')
          .replace('vP=position;', 'vP=rest;');
        s.fragmentShader = s.fragmentShader
          .replace('uniform float uT;', 'uniform float uT;uniform float uWet;')
          .replace(
            'gRough=.9;',
            'gHigh*=.5*smoothstep(.045,.006,length(fwidth(p)));float so=smoothstep(.74-.22*uWet-.05*p.y,.80-.22*uWet-.05*p.y,fb(p*vec3(2.6,1.1,2.6)+9.))*smoothstep(0.,.25,uWet);vec3 sl=vec3(.20,.72,.012);diffuseColor.rgb=mix(diffuseColor.rgb,sl*(.7+.5*n3(p*3.)),max(so*.9,ho*uWet*.6));gGlow=sl*.10*so;gRough=mix(.9,.30,so);gHigh*=1.-so;',
          );
      };
      m.material.customProgramCacheKey = () => 'cobra pad';
      return m;
    };
  const pads = ['L', 'R'].map((k) => {
    const m = soaked(sponge(grid(k === 'R'), { color: '#ef8a14' }), wet);
    m.name = 'sponge';
    parts.push({ node: 'wing' + k, mesh: m, name: 'sponge' });
    return m;
  });
  const slime = goo({ color: '#6fe00c', glow: 0.2 }),
    jets = new Tube(56, 0.13, slime, 6),
    drops = new T.InstancedMesh(
      new T.SphereGeometry(1, 8, 5),
      new T.MeshPhysicalMaterial({
        color: '#5fc40c',
        roughness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        emissive: '#2c6a04',
        emissiveIntensity: 0.5,
      }),
      25,
    );
  drops.castShadow = true;
  drops.frustumCulled = false;
  const pool = new T.Mesh(disc(), slime);
  pool.castShadow = pool.receiveShadow = true;
  pool.frustumCulled = false;
  const guest = sponge(new T.IcosahedronGeometry(0.42, 2), { color: '#f0a01c' });
  {
    const P = guest.geometry.attributes.position,
      v = new T.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      const k = 0.36 / max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
      v.multiplyScalar(0.35 + 0.65 * k);
      P.setXYZ(i, v.x, v.y, v.z);
    }
    guest.geometry.computeVertexNormals();
    guest.visible = false;
  }
  for (const [m, n] of [
    [jets.mesh, 'jets'],
    [drops, 'drops'],
    [pool, 'puddle'],
    [guest, 'guest'],
  ]) {
    m.name = n;
    parts.push({ node: 'all', mesh: m, name: n });
  }
  // ---- his history
  const m = (kind, n, ...a) => mark(kind, nodes, n, ...a),
    f = 0.98,
    mine = [
      m('knock', 'head', [1.5, 2.6, f], [1.28, 2.62, f], 0.2, 1),
      m('knock', 'head', [-1.5, 0.14, f], [-1.26, 0.12, f], 0.17, 0.9),
      m('scrape', 'head', [-0.9, 2.5, f], [-0.3, 2.53, f], 0.07, 0.8),
      m('dent', 'head', [1.38, 2.1, -0.2], null, 0.22, 0.8),
      m('cut', 'head', [0.72, 0.62, 1.12], [1.05, 0.82, 1.12], 0.012, 0.7),
      m('bleed', 'head', [-1.34, 2.46, f], [-1.34, 2.15, f], 0.05, 0.7),
      m('bleed', 'head', [1.34, 0.28, f], [1.34, 0.12, f], 0.05, 0.7),
      m('scuff', 'head', [-0.4, 2.3, 1.12], [0.2, 2.4, 1.12], 0.08, 0.5),
      m('scrape', 'upL', [...ARM.up[10], 0.28], [...ARM.up[12], 0.28], 0.06, 0.9),
      m('knock', 'lowR', [-ARM.low[7][0], ARM.low[7][1], 0], null, 0.16, 0.9),
      ...[3, 6, 9, 11, 13].map((i, k) =>
        m(
          k % 2 ? 'scrape' : 'dent',
          'seg' + i,
          [sin(k * 2.1) * R[i], 0, cos(k * 2.1) * R[i]],
          k % 2 ? [sin(k * 2.1 + 0.5) * R[i], 0.1, cos(k * 2.1 + 0.5) * R[i]] : null,
          k % 2 ? 0.05 : 0.16,
          0.8,
        ),
      ),
      ...[8, 10, 14].map((i) => m('scuff', 'seg' + i, [0.2, 0.1, R[i]], [-0.3, 0, R[i] * 0.9], 0.08, 0.8)),
    ];
  const marks = [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => ['box', 'frame', 'plate', 'hatch', 'arm', 'scale', 'hinge'].includes(p.name)),
      { room: 96 - mine.length, amount: 0.5, bleeds: false },
    ),
  ];
  for (const p of parts) {
    const k = { barrel: 0.62, collar: 0.86 }[p.name],
      e = p.geometry?.attributes.edge;
    if (k && e) for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * k);
  } // round links go blotchy when their edges are worn
  for (const p of parts) if (['jets', 'drops', 'puddle'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // A knocked out tooth: the brass cup torn open, a jagged root in it.
  for (const [s, k] of [
    [1, 'L'],
    [-1, 'R'],
  ])
    stump(
      { nodes, parts },
      {
        after: 'fang' + k,
        parent: 'head',
        at: [s * FANG[0], FANG[1] - 0.02, FANG[2]],
        turn: facing([0.1 * s, -1, 0.12], [0, 0, 1]),
      },
      (b, take) => {
        b.turned(
          [
            [0, -0.12],
            [0.2, -0.1],
            [0.21, 0.16, 1],
            [0.17, 0.17],
          ],
          14,
        );
        torn(b, 0.235, { y: 0.1, high: 0.26, n: 7, wide: 0.9, thick: 0.045, seed: s + 3 });
        take('brass', 'torn cup');
        torn(b, 0.15, { y: 0.1, high: s > 0 ? 0.62 : 0.4, n: 5, wide: 0.05, thick: 0.13, seed: s + 7 });
        take('chrome', 'root');
      },
    );
  return {
    nodes,
    parts,
    marks,
    face,
    pads,
    wet,
    jets,
    drops,
    pool,
    guest,
    core: { node: 'head', at: [0, my, 1.12], r: 1.15 },
    mounts: ['L', 'R'].map((k) => ({ node: 'fang' + k, at: [0, -0.2, 0], r: 0.34 })),
    sockets: [{ fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 3.5, 0], r: 1.5, size: 0.34 } }],
  };
}
// A sponge between two arms: t along them, k from the lower to the upper, two faces. acting.js puts its corners in place; `rest` keeps the pores where they are.
export const PAD = { t: 13, k: 8 };
function grid(flip) {
  const { t, k } = PAD,
    P = [],
    I = [],
    w = k + 1,
    n = (t + 1) * w;
  for (const s of [1, -1]) for (let i = 0; i <= t; i++) for (let j = 0; j <= k; j++) P.push(0, 0, s);
  for (let i = 0; i < t; i++)
    for (let j = 0; j < k; j++) {
      const a = i * w + j;
      I.push(
        a,
        a + w,
        a + 1,
        a + 1,
        a + w,
        a + w + 1,
        n + a,
        n + a + 1,
        n + a + w,
        n + a + 1,
        n + a + w + 1,
        n + a + w,
      );
    }
  for (let i = 0; i < t; i++)
    for (const j of [0, k]) {
      const a = i * w + j,
        c = a + w;
      j ? I.push(a, c, n + a, c, n + c, n + a) : I.push(a, n + a, c, c, n + a, n + c);
    }
  if (flip) for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
  const g = new T.BufferGeometry();
  for (const a of ['position', 'rest', 'normal'])
    g.setAttribute(a, new T.Float32BufferAttribute(a === 'position' ? P : new Float32Array(P.length), 3));
  g.setIndex(I);
  return g;
}
// A flat drop with an uneven edge, radius about 1, height 1.
export function disc() {
  const P = [0, 1, 0],
    I = [],
    n = 40,
    prof = [
      [0.55, 0.92],
      [0.85, 0.66],
      [0.97, 0.34],
      [1, 0],
    ];
  for (const [r, y] of prof)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        e = 1 + r * (0.13 * sin(3 * a + 1) + 0.09 * sin(5 * a + 2) + 0.05 * sin(9 * a));
      P.push(cos(a) * r * e, y, sin(a) * r * e);
    }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    I.push(0, 1 + j, 1 + i);
    for (let q = 0; q < 3; q++) {
      const a = 1 + q * n + i,
        c = 1 + q * n + j;
      I.push(a, c, a + n, c, c + n, a + n);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
