// Geyser: a hot-tempered old beam engine. Everything hangs together: the flywheel's crank pushes the rod, the rod rocks the beam, the beam
// carries his hammer head and pumps the glass bellows through a link. acting.js solves it all from ONE angle, the wheel's.
// Drawn standing at rest in his own space (soles on y = 0, facing +z) and moved into the space of its joint by `add`.
//
// Joints: all > base (bed and frame) > beam (pivot on the frame) > head (hinge) > mask, pop (lid on his crown); base > frame, rod (at the
//   tail pin), link, cap (of the bellows), wheel, valve. all > foot0..3 (front L, R, back L, R), leg0..3 (on base). chum0/1 sit on his beam later.
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, bolt, pin } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { clock, glass, rubber, sponge, tire } from '../../kit/stuff.js';
import { V } from '../../kit/acting/pieces.js';
import { marks } from './marks.js';
import { loose, facing, stump, torn } from '../../kit/broken.js';
const { sin, cos, PI, max } = Math;
export const BED = 1.3,
  PIVOT = [0, 5.0, -0.3],
  HEAD = [0, 5.0, 1.62],
  TAIL = [0, 4.95, -2.0],
  AXLE = [0, 2.02, -2.15],
  CRANK = 0.58,
  ROD = 2.93,
  PIN = [0, 4.55, 1.2],
  LINK = 1.05,
  FLOOR = 1.72,
  WHEEL = 1.8,
  FEET = [
    [1.22, 1.78],
    [-1.22, 1.78],
    [1.36, -1.95],
    [-1.36, -1.95],
  ],
  ANKLE = 0.62,
  SOCKET = 0.95,
  LEG = 0.5;
const X = (m, s = 1) => new T.Matrix4().makeRotationZ((-s * PI) / 2).premultiply(new T.Matrix4().setPosition(...m)),
  SIDE = (x) => new T.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)).setPosition(x, 0, 0); // outline z, y; thickness goes to -x
// The glass bellows: rows of rings whose shape is set anew whenever the beam moves.
export class Bellows {
  constructor(folds = 5, rows = 9, sides = 30) {
    const g = (this.g = new T.BufferGeometry()),
      n = folds * rows,
      I = [];
    Object.assign(this, { folds, n, sides });
    this.P = new Float32Array((n + 1) * (sides + 1) * 3);
    this.N = new Float32Array(this.P.length);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < sides; j++) {
        const a = i * (sides + 1) + j,
          b = a + sides + 1;
        I.push(a, a + 1, b, a + 1, b + 1, b);
      }
    g.setIndex(I);
    g.setAttribute('position', new T.BufferAttribute(this.P, 3));
    g.setAttribute('normal', new T.BufferAttribute(this.N, 3));
    this.dense = { value: 0.4 };
    this.heat = { value: 0 };
    this.glass = glass(g, { tint: '#d9efff', strength: 0.2 });
    const m = new T.MeshStandardMaterial({ color: '#f4f6f8', roughness: 1, transparent: true, depthWrite: false });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uT: clock, uK: this.dense, uH: this.heat });
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying vec3 vP;uniform float uT,uK,uH;float h3(vec3 p){p=fract(p*.3183+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`,
        )
        .replace(
          '#include <map_fragment>',
          '{vec3 q=vP*2.6+vec3(0.,-uT*(.7+3.2*uK),uT*.3);float f=n3(q+1.6*n3(q*1.1+uT*.4))*.6+n3(q*2.3)*.4;float c=smoothstep(.60-.60*uK,.78-.50*uK,f);diffuseColor.rgb=mix(vec3(.62,.68,.76),vec3(1.),smoothstep(.3,.8,f));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.50,.22),uH*.95*smoothstep(.8,.25,f));diffuseColor.a=c*(.5+.5*uK);}',
        )
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.9,.16,.02)*uH*.5;');
    };
    this.cloud = new T.Mesh(g, m);
    this.cloud.scale.set(0.86, 1, 0.86);
    this.cloud.renderOrder = 3;
    this.cloud.frustumCulled = false;
    this.hoops = new T.InstancedMesh(
      new T.TorusGeometry(1, 0.055, 7, 28).rotateX(PI / 2),
      new T.MeshPhysicalMaterial({ color: '#c79a4c', metalness: 1, roughness: 0.28 }),
      folds - 1,
    );
    this.hoops.castShadow = true;
    this.hoops.frustumCulled = false;
    this.m = new T.Matrix4();
  }
  // From the floor (y 0) to height h; `swell` 1 = calm; `sag` lets it hang to one side.
  set(h, swell = 1, sag = 0, wob = 0) {
    const front = max(0, swell - 1) * 0.8;
    const { n, sides, folds, P, N } = this,
      amp = max(0.06, Math.min(0.24, 0.3 - 0.1 * h)) * (0.6 + 0.4 * swell),
      at = (u) => {
        const b = sin(PI * u),
          s = 1 + (swell - 1) * b ** 0.7 + wob * b * sin(u * 9);
        return [(0.8 - amp * cos(2 * PI * u * folds)) * s, sag * b, u * h, front * b];
      };
    for (let i = 0, k = 0; i <= n; i++) {
      const u = i / n,
        [r, x, y, z] = at(u),
        [r1] = at(Math.min(1, u + 0.004)),
        [r0] = at(max(0, u - 0.004)),
        dr = r1 - r0,
        dy = 0.008 * h,
        l = Math.hypot(dr, dy) || 1;
      for (let j = 0; j <= sides; j++, k += 3) {
        const a = (j / sides) * 2 * PI,
          s = sin(a),
          c = cos(a);
        P[k] = x + s * r;
        P[k + 1] = y;
        P[k + 2] = z + c * r;
        N[k] = (s * dy) / l;
        N[k + 1] = -dr / l;
        N[k + 2] = (c * dy) / l;
      }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
    for (let i = 1; i < folds; i++) {
      const [r, x, y, z] = at(i / folds);
      this.hoops.setMatrixAt(i - 1, this.m.makeScale(r + 0.01, 1, r + 0.01).setPosition(x, y, z));
    }
    this.hoops.instanceMatrix.needsUpdate = true;
  }
}

export function makeModel() {
  const W = {
      all: [0, 0, 0],
      base: [0, BED, 0],
      frame: [0, 1.6, -0.3],
      beam: PIVOT,
      head: HEAD,
      rod: TAIL,
      link: PIN,
      cap: [0, 3.5, PIN[2]],
      wheel: AXLE,
      valve: [1.5, 1.36, 0.05],
      pop: [0, 7.02, 2.2],
    },
    nodes = [],
    parts = [],
    b = new Board();
  const node = (name, parent, shade = name, turn) => {
      const w = W[name],
        p = W[parent] ?? [0, 0, 0];
      nodes.push({ name, parent, at: w.map((v, i) => v - p[i]), shade, ...(turn ? { turn } : {}) });
    },
    local = (n, p) => p.map((v, i) => v - W[n][i]);
  const add = (name, kind, label, o = {}) => {
      const p = b.take(name, kind, label, o);
      p.geometry.translate(...W[name].map((v) => -v));
      parts.push(p);
      return p;
    },
    own = (name, mesh, label) => {
      mesh.name = label;
      parts.push({ node: name, mesh, name: label });
      return mesh;
    };
  node('all');
  node('base', 'all');
  node('frame', 'base');
  node('beam', 'base');
  node('head', 'beam');
  node('pop', 'head', 'head');
  node('rod', 'base');
  node('link', 'base');
  node('cap', 'base');
  node('wheel', 'base');
  node('valve', 'base');
  FEET.forEach(([x, z], i) => {
    W['foot' + i] = [x, 0, z];
    W['leg' + i] = [x, SOCKET, z];
    node('foot' + i, 'all');
    node('leg' + i, 'base', 'foot' + i);
  });
  W.chum0 = [0, 7.7, 2.2];
  W.chum1 = [0, 5.72, -1.7];
  node('chum0', 'head', 'head');
  node('chum1', 'beam', 'beam');

  // ---- the bed: one thick red casting in front, two rails at the back that hold the wheel between them
  b.block(
    [
      [-1.5, 1.0, -0.36],
      [1.5, 1.0, -0.36],
      [-1.5, 1.6, -0.36],
      [1.5, 1.6, -0.36],
      [-1.5, 1.0, 1.7],
      [1.5, 1.0, 1.7],
      [-1.5, 1.6, 1.7],
      [1.5, 1.6, 1.7],
      [-0.95, 0.96, 2.36],
      [0.95, 0.96, 2.36],
      [-0.95, 1.6, 2.36],
      [0.95, 1.6, 2.36],
    ],
    { bevel: 0.055, band: 0.09 },
  );
  for (const s of [-1, 1]) {
    b.block(
      [
        [0.66, 1.02, -0.3],
        [1.44, 1.02, -0.3],
        [0.66, 1.6, -0.3],
        [1.44, 1.6, -0.3],
        [0.72, 1.02, -2.95],
        [1.3, 1.02, -2.95],
        [0.72, 1.42, -2.95],
        [1.3, 1.42, -2.95],
      ].map(([x, y, z]) => [s * x, y, z]),
      { bevel: 0.05, band: 0.08 },
    );
    b.block(
      [
        [0.72, 1.4, -2.68],
        [1.06, 1.4, -2.68],
        [0.72, 1.4, -1.62],
        [1.06, 1.4, -1.62],
        [0.72, 2.2, -2.42],
        [1.02, 2.2, -2.42],
        [0.72, 2.2, -1.88],
        [1.02, 2.2, -1.88],
      ].map(([x, y, z]) => [s * x, y, z]),
      { bevel: 0.045 },
    );
  }
  add('base', 'red', 'bed');
  b.box(0, 0.99, 0.9, 2.5, 0.1, 2.4, { bevel: 0.03 });
  add('base', 'black', 'pan');
  for (const s of [-1, 1])
    for (const z of [0.3, 1.35])
      parts.push(
        ...rivet('base', { at: local('base', [s * 1.5, 1.44, z]), out: [s, 0, 0], r: 0.075, n: 9, gap: false }),
      );
  // ---- the frame: two blue A shapes with a brass bearing at the top
  for (const s of [-1, 1]) {
    const o = { at: SIDE(s * 0.86 + 0.17), bevel: 0.055, band: 0.09 };
    b.plate(
      [
        [-1.0, 1.6],
        [0.5, 1.6],
        [0.16, 5.04],
        [0.02, 5.36],
        [-0.3, 5.48],
        [-0.62, 5.36],
        [-0.76, 5.04],
      ],
      0,
      0.34,
      o,
    );
    add('frame', 'blue', 'frame');
    b.turned(
      [
        [0.12, 0],
        [0.42, 0, 1],
        [0.42, 0.09, 1],
        [0.34, 0.14, 1],
        [0.2, 0.14],
        [0.19, 0.24, 1],
        [0.12, 0.29],
        [0, 0.3],
      ],
      20,
      { at: X([s * 1.02, PIVOT[1], PIVOT[2]], s) },
    );
    add('frame', 'brass', 'bearing', {
      axis: [
        [0, PIVOT[1], PIVOT[2]],
        [1, 0, 0],
      ],
    });
    b.turned(
      [
        [0.12, 0],
        [0.36, 0, 1],
        [0.36, 0.08, 1],
        [0.3, 0.12, 1],
        [0.12, 0.12],
      ],
      18,
      { at: X([s * 1.04, AXLE[1] - 0.0, AXLE[2]], s) },
    );
    add('base', 'brass', 'axle box', { axis: [AXLE, [1, 0, 0]] });
    for (const z of [-0.72, 0.34])
      parts.push(...bolt('frame', { at: local('frame', [s * 1.02, 1.86, z]), out: [s, 0, 0], r: 0.12, gap: false }));
  }
  // ---- four blunt steel nozzles on the corners of the bed that blow along the floor
  const NOZZLES = [
    [1, 1.0, 0.45],
    [-1, 1.0, 0.45],
    [1, -0.95, -0.45],
    [-1, -0.95, -0.45],
  ].map(([s, z, d]) => ({ s, p: [s * 1.62, 1.14, z + d * 0.14], d: [s * 0.86, -0.42, d] }));
  for (const { p, d } of NOZZLES)
    b.turned(
      [
        [0, -0.3],
        [0.26, -0.3],
        [0.27, 0.0, 1],
        [0.35, 0.05, 1],
        [0.35, 0.3, 1],
        [0.24, 0.3],
        [0.17, 0.06],
        [0, 0.05],
      ],
      14,
      {
        at: new T.Matrix4().compose(
          V(...p),
          new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...d).normalize()),
          V(1, 1, 1),
        ),
      },
    );
  add('base', 'steel', 'nozzles');

  // ---- the beam: a red girder with deep windows, steel pins, and at its end the hammer that is his head
  const girder = [
    [1.62, 4.62],
    [1.9, 4.72],
    [1.9, 5.3],
    [1.5, 5.42],
    [0.3, 5.62],
    [-0.3, 5.66],
    [-0.9, 5.56],
    [-2.0, 5.27],
    [-2.24, 5.18],
    [-2.32, 4.95],
    [-2.22, 4.7],
    [-2.0, 4.62],
    [-0.8, 4.42],
    [0.8, 4.36],
  ];
  b.plate(girder, -0.36, 0.36, { at: SIDE(0), bevel: 0.05, band: 0.08 }, [
    [
      [0.36, 4.76],
      [1.3, 4.84],
      [1.3, 5.16],
      [0.36, 5.28],
    ],
    [
      [-1.62, 4.82],
      [-0.94, 4.76],
      [-0.94, 5.24],
      [-1.62, 5.08],
    ],
  ]);
  add('beam', 'red', 'girder');
  b.box(0, 5.0, 0.84, 0.24, 0.62, 1.1, { bevel: 0.03 });
  b.box(0, 4.98, -1.28, 0.24, 0.56, 0.84, { bevel: 0.03 });
  add('beam', 'blue', 'web');
  for (const s of [-1, 1]) {
    b.turned(
      [
        [0.16, 0],
        [0.4, 0, 1],
        [0.4, 0.05, 1],
        [0.34, 0.08, 1],
        [0.16, 0.08],
      ],
      18,
      { at: X([s * 0.35, PIVOT[1], PIVOT[2]], s) },
    );
  }
  b.turned(
    [
      [0.13, -1.05],
      [0.13, 1.05],
    ],
    12,
    { at: X(PIVOT) },
  );
  b.turned(
    [
      [0, -0.74],
      [0.15, -0.72, 1],
      [0.17, -0.64, 1],
      [0.12, -0.62],
      [0.12, 0.62],
      [0.17, 0.64, 1],
      [0.15, 0.72, 1],
      [0, 0.74],
    ],
    12,
    { at: X(TAIL) },
  );
  b.turned(
    [
      [0, -0.52],
      [0.11, -0.5, 1],
      [0.11, 0.5, 1],
      [0, 0.52],
    ],
    12,
    { at: X(PIN) },
  );
  add('beam', 'steel', 'pins', {
    axis: [
      [0, 5, 0],
      [1, 0, 0],
    ],
  });
  for (const s of [-1, 1]) b.box(s * 0.26, 4.5, 1.2, 0.14, 0.34, 0.34, { bevel: 0.03 });
  add('beam', 'red', 'link eye');
  parts.push(
    ...pin('beam', {
      from: local('beam', [-0.72, 5.0, HEAD[2]]),
      to: local('beam', [0.72, 5.0, HEAD[2]]),
      r: 0.13,
      caps: 0.21,
      bare: true,
      n: 14,
    }),
  );
  // Hammer: one big square block with a neck fork, a steel striking plate below, the big face in front.
  b.block(
    [
      [-1.42, 3.98, 1.76],
      [1.42, 3.98, 1.76],
      [-1.5, 3.94, 2.86],
      [1.5, 3.94, 2.86],
      [-1.5, 6.78, 2.86],
      [1.5, 6.78, 2.86],
      [-1.4215, 6.86, 1.78],
      [1.4215, 6.86, 1.78],
      [-1.41, 5.2, 1.62],
      [1.41, 5.2, 1.62],
    ],
    { bevel: 0.075, band: 0.11, wear: 0.5 },
  );
  for (const s of [-1, 1]) b.box(s * 0.56, 5.0, 1.6, 0.32, 0.74, 0.62, { bevel: 0.05 });
  add('head', 'red', 'hammer');
  b.box(0, 3.88, 2.3, 2.7, 0.24, 1.08, { bevel: 0.05 });
  add('head', 'steel', 'striker');
  for (const s of [-1, 1])
    parts.push(...bolt('head', { at: local('head', [s * 1.46, 5.36, 2.3]), out: [s, 0, 0], r: 0.24, gap: false }));
  const f = [1.36, 1.36, 0.24],
    fy = 5.36;
  b.plate(
    [
      [-f[0] + f[2], -f[1]],
      [f[0] - f[2], -f[1]],
      [f[0], -f[1] + f[2]],
      [f[0], f[1] - f[2]],
      [f[0] - f[2], f[1]],
      [-f[0] + f[2], f[1]],
      [-f[0], f[1] - f[2]],
      [-f[0], -f[1] + f[2]],
    ].map(([x, y]) => [x, y + fy]),
    2.8,
    3.02,
    { bevel: 0.055, band: 0.09 },
  );
  add('head', 'yellow', 'face plate');
  [
    [-1.12, 1.12],
    [1.12, 1.12],
    [-1.12, -1.12],
    [1.12, -1.12],
  ].forEach(([x, y], i) =>
    parts.push(...screw('head', { at: local('head', [x, y + fy, 3.02]), r: 0.1, spin: 0.7 + i * 1.3, n: 14 })),
  );
  const f0 = local('head', [0, fy + 0.02, 3.02]),
    face = makeFace('saw', { node: 'head', size: 2.66, x: f0[0], y: f0[1], z: f0[2] });
  parts.push(...face.parts);
  // The hatch on his crown, with a thick lid that hops when he boils.
  b.turned(
    [
      [0.62, 6.78],
      [0.62, 6.94, 1],
      [0.54, 7.0, 1],
      [0.34, 7.0],
      [0.3, 6.9],
      [0, 6.9],
    ],
    8,
    { at: at(0, 0, 2.2, 0, PI / 8, 0) },
  );
  add('head', 'black', 'collar');
  b.turned(
    [
      [0, 7.0],
      [0.5, 7.0, 1],
      [0.56, 7.08, 1],
      [0.56, 7.2, 1],
      [0.44, 7.3, 1],
      [0, 7.3],
    ],
    8,
    { at: at(0, 0, 2.2, 0, PI / 8, 0), wear: 0.45 },
  );
  add('pop', 'blue', 'lid');

  // ---- rods. The conrod is a pair of blue bars with brass eyes; the link pushes the cap.
  for (const s of [-1, 1]) {
    b.block(
      [
        [0.4, 4.8, -2.24],
        [0.6, 4.8, -2.24],
        [0.4, 4.8, -1.76],
        [0.6, 4.8, -1.76],
        [0.4, TAIL[1] - ROD + 0.1, -2.21],
        [0.6, TAIL[1] - ROD + 0.1, -2.21],
        [0.4, TAIL[1] - ROD + 0.1, -1.79],
        [0.6, TAIL[1] - ROD + 0.1, -1.79],
      ].map(([x, y, z]) => [s * x, y, z]),
      { bevel: 0.035 },
    );
  }
  add('rod', 'blue', 'rod');
  for (const s of [-1, 1])
    for (const y of [0, -ROD])
      b.turned(
        [
          [0.12, -0.12],
          [0.31, -0.12, 1],
          [0.31, 0.12, 1],
          [0.12, 0.12],
        ],
        16,
        { at: X([s * 0.5, TAIL[1] + y, TAIL[2]]) },
      );
  add('rod', 'brass', 'rod eyes', { axis: [TAIL, [1, 0, 0]] });
  b.block(
    [
      [-0.17, 4.55, 1.03],
      [0.17, 4.55, 1.03],
      [-0.17, 4.55, 1.37],
      [0.17, 4.55, 1.37],
      [-0.17, 3.6, 1.03],
      [0.17, 3.6, 1.03],
      [-0.17, 3.6, 1.37],
      [0.17, 3.6, 1.37],
    ],
    { bevel: 0.03 },
  );
  add('link', 'blue', 'link');
  for (const y of [PIN[1], PIN[1] - LINK])
    b.turned(
      [
        [0.1, -0.17],
        [0.22, -0.17, 1],
        [0.22, 0.17, 1],
        [0.1, 0.17],
      ],
      14,
      { at: X([0, y, 1.2]) },
    );
  add('link', 'brass', 'link eyes', { axis: [PIN, [1, 0, 0]] });
  for (const s of [-1, 1]) b.box(s * 0.27, 3.46, 1.2, 0.14, 0.4, 0.4, { at: at(0, 0, 0), bevel: 0.03 });
  b.turned(
    [
      [0.5, 3.28],
      [0.86, 3.12, 1],
      [0.92, 3.08, 1],
      [0.92, 2.94, 1],
      [0.8, 2.92],
      [0, 2.94],
    ].reverse(),
    26,
    { at: at(0, 0, 1.2) },
  );
  b.turned(
    [
      [0.5, 3.27],
      [0.4, 3.33, 1],
      [0, 3.33],
    ],
    20,
    { at: at(0, 0, 1.2) },
  );
  b.turned(
    [
      [0, -0.4],
      [0.1, -0.39, 1],
      [0.1, 0.39, 1],
      [0, 0.4],
    ],
    10,
    { at: X([0, 3.5, 1.2]) },
  );
  add('cap', 'red', 'cap', {
    axis: [
      [0, 3, 1.2],
      [0, 1, 0],
    ],
  });
  b.turned(
    [
      [0.75, 1.6],
      [1.08, 1.6, 1],
      [1.08, 1.68, 1],
      [0.94, 1.76, 1],
      [0.8, 1.74],
      [0, 1.7],
    ],
    26,
    { at: at(0, 0, 1.2) },
  );
  add('base', 'blue', 'seat', {
    axis: [
      [0, 1.6, 1.2],
      [0, 1, 0],
    ],
  });
  const bell = new Bellows();
  for (const [m, n] of [
    [bell.cloud, 'steam'],
    [bell.hoops, 'hoops'],
    [bell.glass, 'glass'],
  ]) {
    m.position.set(...local('base', [0, FLOOR, 1.2]));
    own('base', m, n);
  }
  bell.set(1.25);

  // ---- the flywheel: blue rubber round a brass rim, six broad spokes, and the crank pin that goes right through it
  own('wheel', rubber(tire({ r: WHEEL / 1.045, width: 0.5, lugs: 20, rim: 0.84 })), 'tire');
  {
    const M = X(AXLE);
    b.turned(
      [
        [1.2, -0.2],
        [1.49, -0.22, 1],
        [1.545, -0.18],
        [1.545, 0.18],
        [1.49, 0.22, 1],
        [1.2, 0.2, 1],
        [1.2, -0.2, 1],
      ],
      32,
      { at: M },
    );
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      b.block(
        [
          [0.3, 0.28],
          [1.28, 0.36],
        ].flatMap(([r, w]) =>
          [-1, 1].flatMap((s) =>
            [-0.15, 0.15].map((x) => {
              const z = cos(a) * r - sin(a) * w * s,
                y = sin(a) * r + cos(a) * w * s;
              return [x, AXLE[1] + y, AXLE[2] + z];
            }),
          ),
        ),
        { bevel: 0.045, band: 0.07, wear: 0.6 },
      );
    }
    add('wheel', 'red', 'rim', { axis: [AXLE, [1, 0, 0]] });
    b.turned(
      [
        [0, -0.36],
        [0.28, -0.35, 1],
        [0.42, -0.27, 1],
        [0.42, 0.27, 1],
        [0.28, 0.35, 1],
        [0, 0.36],
      ],
      16,
      { at: M },
    );
    add('wheel', 'brass', 'hub', { axis: [AXLE, [1, 0, 0]] });
    b.turned(
      [
        [0, -0.655],
        [0.12, -0.645, 1],
        [0.12, 0.645, 1],
        [0, 0.655],
      ],
      12,
      { at: X([0, AXLE[1], AXLE[2] + CRANK]) },
    );
    b.turned(
      [
        [0, -1.18],
        [0.11, -1.17, 1],
        [0.11, 1.17, 1],
        [0, 1.18],
      ],
      12,
      { at: M },
    );
    add('wheel', 'steel', 'crank pin', { axis: [AXLE, [1, 0, 0]] });
    for (const s of [-1, 1])
      parts.push(...bolt('wheel', { at: [s * 1.17, 0, 0], out: [s, 0, 0], r: 0.24, h: 0.75, gap: false }));
  }

  // ---- the relief valve on his left side: what you hit
  {
    const M = X([1.46, 1.36, 0.05]);
    b.turned(
      [
        [0.2, 0],
        [0.44, 0, 1],
        [0.44, 0.1, 1],
        [0.3, 0.16, 1],
        [0.26, 0.4],
        [0.34, 0.44, 1],
        [0.34, 0.56, 1],
        [0.12, 0.6],
        [0.1, 0.76],
      ],
      20,
      { at: M },
    );
    add('valve', 'brass', 'valve', {
      axis: [
        [0, 1.36, 0.05],
        [1, 0, 0],
      ],
    });
    b.plate(
      circle(0.46, 16),
      0,
      0.1,
      {
        at: new T.Matrix4().makeRotationY(PI / 2).premultiply(new T.Matrix4().setPosition(2.16, 1.36, 0.05)),
        bevel: 0.03,
      },
      [0, 1, 2, 3].map((i) => circle(0.12, 8, cos((i * PI) / 2 + 0.78) * 0.26, sin((i * PI) / 2 + 0.78) * 0.26)),
    );
    add('valve', 'blue', 'hand wheel');
    parts.push(...bolt('valve', { at: local('valve', [2.26, 1.36, 0.05]), out: [1, 0, 0], r: 0.12, gap: false }));
  }
  b.turned(
    [
      [0.23, 0.02],
      [0, 0.02],
    ],
    14,
    { at: X([1.5, 1.36, 0.05]) },
  );
  add('base', 'black', 'hole');

  // ---- feet
  FEET.forEach(([x, z], i) => {
    const F = 'foot' + i,
      O = { at: at(x, 0, z) },
      o = (w, back, tip, y, nose = 0.17) => shoe(w * 1.3, back * 1.3, tip * 1.3, y, nose),
      shoe = (w, back, tip, y, nose) => [
        [-w, y, back],
        [w, y, back],
        [w, y, tip - 2 * nose],
        [w - nose, y, tip],
        [-w + nose, y, tip],
        [-w, y, tip - 2 * nose],
      ];
    b.block([...o(0.52, -0.48, 0.74, 0.01), ...o(0.52, -0.48, 0.74, 0.1)], { ...O, bevel: 0.02 });
    add(F, 'black', 'sole');
    b.block([...o(0.5, -0.46, 0.72, 0.1), ...o(0.48, -0.45, 0.69, 0.34), ...o(0.34, -0.36, 0.3, 0.62, 0.1)], {
      ...O,
      bevel: 0.05,
      band: 0.08,
      wear: 0.4,
    });
    add(F, 'blue', 'boot');
    b.turned(
      [
        [0.26, 0.6],
        [0.26, 0.7, 1],
        [0.2, 0.73, 1],
        [0.14, 0.73],
      ],
      16,
      O,
    );
    add(F, 'brass', 'cuff', {
      axis: [
        [x, 0, z],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [0, SOCKET - LEG],
        [0.135, SOCKET - LEG, 1],
        [0.135, SOCKET + 0.12, 1],
        [0, SOCKET + 0.12],
      ],
      12,
      O,
    );
    add('leg' + i, 'chrome', 'leg', {
      axis: [
        [x, 0, z],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [0.14, 0.86],
        [0.27, 0.86, 1],
        [0.32, 0.98, 1],
        [0.32, 1.2, 1],
        [0.22, 1.32, 1],
        [0, 1.34],
      ],
      16,
      { ...O, wear: 0.4 },
    );
    add('base', 'blue', 'socket', {
      axis: [
        [x, 0, z],
        [0, 1, 0],
      ],
    });
  });
  const chums = [0, 1].map((i) => {
    const m = own(
        'chum' + i,
        sponge(new T.BoxGeometry(0.8, 0.84, 0.6, 3, 3, 3), { color: i ? '#f0a02c' : '#f2c531' }),
        'chum',
      ),
      e = new T.InstancedMesh(
        new T.SphereGeometry(0.1, 10, 8),
        new T.MeshStandardMaterial({ color: '#0b0a0c', roughness: 0.15 }),
        2,
      );
    [-1, 1].forEach((s, k) => e.setMatrixAt(k, new T.Matrix4().setPosition(s * 0.17, 0.1, 0.29)));
    m.add(e);
    const q = m.geometry.attributes.position;
    for (let k = 0; k < q.count; k++) {
      const v = V().fromBufferAttribute(q, k),
        r = v.length();
      v.multiplyScalar(0.72 + (0.28 * 0.5) / r);
      q.setXYZ(k, v.x, v.y, v.z);
    }
    m.geometry.computeVertexNormals();
    return m;
  });
  const jet = (n, o) => ({
    fx: 'steam',
    node: 'base',
    live: 'jet',
    o: { at: local('base', n.p), dir: n.d, r: 0.4, ...o },
  });
  for (const p of parts) if (['steam'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // The valve was knocked off its pipe: a torn flange.
  stump(
    { nodes, parts },
    { after: 'valve', parent: 'base', at: [1.46, 0.06, 0.05], turn: facing([1, 0, 0]) },
    (b, take) => {
      b.turned(
        [
          [0.2, -0.04],
          [0.42, -0.04, 1],
          [0.42, 0.07, 1],
          [0.28, 0.12, 1],
        ],
        14,
      );
      torn(b, 0.27, { y: 0.06, high: 0.46, n: 7, wide: 0.9, thick: 0.05, seed: 5 });
      take('brass', 'torn flange');
      loose(b, at(0, 0.06, 0.34, 0.5, 0, 0), 0.09);
      take('steel', 'loose screw');
    },
  );
  // The wheel left its axle behind, bent.
  stump({ nodes, parts }, { after: 'wheel', parent: 'base', at: [0, 0.72, -2.15], turn: [0, 0, 0] }, (b, take) => {
    b.hose(
      [
        [-1.18, 0, 0],
        [-0.7, 0, 0],
        [-0.3, -0.05, -0.05],
        [-0.1, -0.24, -0.2],
      ],
      0.11,
      8,
      { steps: 7 },
    );
    b.hose(
      [
        [1.18, 0, 0],
        [0.75, 0, 0],
        [0.45, 0.06, -0.06],
        [0.3, 0.22, -0.26],
      ],
      0.11,
      8,
      { steps: 7 },
    );
    take('steel', 'bent axle');
  });
  return {
    nodes,
    parts,
    face,
    bell,
    chums,
    clock,
    nozzles: NOZZLES.map((n) => ({ at: local('base', n.p), dir: n.d })),
    marks: marks(nodes, parts, local),
    core: { node: 'head', at: f0, r: 1.36 },
    mounts: [
      { node: 'valve', at: [0.5, 0, 0], r: 0.5 },
      { node: 'wheel', at: [1.25, 0, 0], r: 0.36 },
      { node: 'wheel', at: [-1.25, 0, 0], r: 0.36 },
    ],
    sockets: [
      ...NOZZLES.map((n) => jet(n)),
      { fx: 'steam', node: 'head', live: 'toot', o: { at: local('head', [0, 7.0, 2.2]), dir: [0.05, 1, 0], r: 0.28 } },
      {
        fx: 'steam',
        node: 'base',
        live: 'leak',
        o: { at: local('base', [1.55, 1.36, 0.05]), dir: [1, 0.15, 0], r: 0.24 },
      },
      { fx: 'stars', node: 'head', live: 'dizzy', o: { at: local('head', [0, 7.4, 2.2]), r: 1.6, size: 0.34 } },
    ],
  };
}
