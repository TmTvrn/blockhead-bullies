// The pile driver: he IS the hammer. A heavy red block with a face slides between two blue rails; a steel ram on a spring under his chin,
// a chain over his head, a winch with a key at his back, blue treads that straddle the work. Soles on y = 0, he faces +z, his left is +x.
//
// Joints: all > base > wheels, drum, key; base > mast (rocks on the frame) > railL/R, crown > sheaves, gateL/R (two shutters on hinges: his hands),
//   head (origin: middle of his chin) > ram. `ground` never moves: rubble, shock ring, fence posts.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
import { calm } from '../../kit/acting/floor.js';
import { Tread, Coil } from '../../kit/stuff.js';
import { stump, chainLink } from '../../kit/broken.js';
const { PI, sin, cos } = Math,
  SIDE = at(0, 0, 0, 0, -PI / 2, 0); // a plate drawn in [z, y], standing along x
export const REST = 2.0,
  LOW = 1.25,
  HIGH = 3.4,
  TALL = 3.15,
  Z = 0.2,
  RAM = 1.25,
  WHEELS = [-1.6, -0.05, 1.5],
  WHEEL = { y: 0.606, r: 0.46 },
  MAST = [0, 1.25, Z],
  RAIL = 2.12,
  CROWN = 6.7;
export const DRUM = [0, 2.2, -1.86],
  REEL_R = 0.36,
  FRONT = [0, CROWN + 0.4, Z - 0.3],
  BACK = [0, CROWN + 0.4, -1.64],
  SHEAVE = 0.3,
  EYE = 0.3,
  LINK = 0.27,
  GATE = [1.98, 0, 1.76],
  POST = 2.0,
  FOOT = RAM - 0.59;

// One chain link, long along y.
function link() {
  const g = new T.TorusGeometry(0.085, 0.036, 4, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sign(Math.round(p.getY(i) * 1e3)) * 0.075);
  g.computeVertexNormals();
  return g;
}
// Broken floor round the place he hits: slabs tilted up, lowest inside.
function rubble() {
  const l = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 2 * PI + 0.3 * sin(i * 5.1),
      r = 0.93 + 0.12 * sin(i * 3.7),
      s = 0.34 + 0.1 * sin(i * 2.3);
    const g = new T.CylinderGeometry(s * 0.8, s, 0.24, 5, 1);
    g.rotateY(i * 1.7);
    g.applyMatrix4(
      at(sin(a) * r, 0.12 + 0.05 * sin(i * 4), cos(a) * r, 0, a, 0).multiply(
        at(0, 0, 0, -0.5 - 0.2 * sin(i * 2.9), 0, 0),
      ),
    );
    l.push(g.toNonIndexed());
  }
  const g = mergeGeometries(l),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.max(-0.02, p.getY(i)));
  g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#8d8984', roughness: 0.9 }));
  m.castShadow = m.receiveShadow = true;
  return m;
}
function posts() {
  const g = mergeGeometries(
    [
      new T.CylinderGeometry(0.24, 0.26, POST - 0.16, 8, 1).translate(0, (POST - 0.16) / 2, 0),
      new T.CylinderGeometry(0.17, 0.24, 0.16, 8, 1).translate(0, POST - 0.08, 0),
    ].map((x) => x.toNonIndexed()),
  );
  g.computeVertexNormals();
  const p = g.attributes.position,
    c = new Float32Array(p.count * 3),
    k = [new T.Color('#a8171a'), new T.Color('#1a3f9a')];
  for (let t = 0; t < p.count; t += 3) {
    const y = (p.getY(t) + p.getY(t + 1) + p.getY(t + 2)) / 3;
    for (let j = 0; j < 3; j++) (y > POST - 0.2 ? k[1] : k[0]).toArray(c, (t + j) * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  const m = new T.InstancedMesh(
    g,
    new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    4,
  );
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}

export function makeModel() {
  const W = {
      ground: [0, 0, 0],
      all: [0, 0, 0],
      base: [0, 0, 0],
      drum: DRUM,
      mast: MAST,
      railL: [RAIL, 1.25, Z],
      railR: [-RAIL, 1.25, Z],
      crown: [0, CROWN, Z],
      sheaveF: FRONT,
      sheaveB: BACK,
      gateL: [GATE[0], 1.4, GATE[2]],
      gateR: [-GATE[0], 1.4, GATE[2]],
      head: [0, REST, Z],
      eye: [0, REST + TALL, Z],
      ram: [0, REST, Z],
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
  const own = (name, mesh, label, [x, y, z] = [0, 0, 0]) => {
    const w = W[name];
    mesh.position.set(x - w[0], y - w[1], z - w[2]);
    mesh.name = label;
    parts.push({ node: name, mesh, name: label });
    return mesh;
  };
  const local = (name, p) => p.map((v, i) => v - W[name][i]),
    hw = (make, name, p, o) => parts.push(...make(name, { ...o, at: local(name, p) }));
  node('ground');
  node('all');
  node('base', 'all');
  node('drum', 'base');
  node('mast', 'base');
  node('railL', 'mast');
  node('railR', 'mast');
  node('crown', 'mast');
  node('sheaveF', 'crown');
  node('sheaveB', 'crown');
  node('gateL', 'mast');
  node('gateR', 'mast');
  node('head', 'mast');
  node('ram', 'head');
  node('eye', 'head', 'head');

  // ---- two blue treads with a gate between them: what he works on stands in the middle
  const treads = [-1, 1].map((s) => {
    const t = new Tread({
      wheels: WHEELS.map((z) => [z, WHEEL.y, WHEEL.r - 0.08]),
      width: 1.04,
      link: 0.26,
      thick: 0.13,
      x: s * 2.16,
    });
    own('base', t.mesh, 'tread');
    return t;
  });
  for (const s of [-1, 1])
    WHEELS.forEach((z, i) => {
      const n = `wheel${s > 0 ? 'L' : 'R'}${i}`;
      W[n] = [s * 2.16, WHEEL.y, z];
      node(n, 'base', 'wheels');
      const M = at(s * 2.16, WHEEL.y, z, 0, 0, (-s * PI) / 2),
        r = WHEEL.r - 0.075;
      b.turned(
        [
          [0.12, 0.2],
          [r - 0.13, 0.22, 0.4],
          [r - 0.09, 0.4, 1],
          [r - 0.02, 0.44, 1],
          [r, 0.4, 1],
          [r, -0.4, 1],
          [r - 0.05, -0.44],
        ],
        14,
        { at: M },
      );
      b.turned(
        [
          [0.19, 0.2],
          [0.19, 0.46, 1],
          [0.15, 0.51, 1],
          [0, 0.53],
        ],
        8,
        { at: M },
      );
      for (let k = 0; k < 4; k++)
        b.box(0.21, 0.27, 0, 0.18, 0.14, 0.09, {
          at: M.clone().multiply(at(0, 0, 0, 0, (k * PI) / 2, 0)),
          bevel: 0.015,
        });
      add(n, 'brass', 'wheel', {
        axis: [
          [s * 2.16, WHEEL.y, z],
          [1, 0, 0],
        ],
      });
    });
  for (const s of [-1, 1]) {
    b.plate(
      [
        [1.75, 0.42],
        [1.93, 0.6],
        [1.89, 1.0],
        [1.65, 1.2],
        [-2.1, 1.2],
        [-2.25, 1.05],
        [-2.2, 0.6],
        [-2.0, 0.42],
      ],
      s * 1.46 - 0.14,
      s * 1.46 + 0.14,
      { at: SIDE, bevel: 0.045 },
    );
    b.block(
      [-1, 1].flatMap((z) => [
        [s * 1.3, 1.1, z > 0 ? 1.3 : -1.0],
        [s * 2.62, 1.1, z > 0 ? 1.3 : -1.0],
        [s * 1.3, 1.3, z > 0 ? 1.22 : -0.92],
        [s * 2.54, 1.3, z > 0 ? 1.22 : -0.92],
      ]),
      { bevel: 0.04 },
    );
  }
  b.plate(
    [
      [-1.16, 1.05],
      [-1.04, 1.17],
      [-1.04, 1.33],
      [-1.14, 1.45],
      [-2.38, 1.45],
      [-2.5, 1.31],
      [-2.44, 1.05],
    ],
    -1.58,
    1.58,
    { at: SIDE, bevel: 0.045 },
  );
  for (const s of [-1, 1])
    b.plate(
      [
        [-1.32, 1.4],
        [-1.56, 2.27],
        [-1.74, 2.47],
        [-1.98, 2.47],
        [-2.16, 2.27],
        [-2.4, 1.4],
      ],
      s * 0.62 - 0.09,
      s * 0.62 + 0.09,
      { at: SIDE, bevel: 0.03 },
    );
  add('base', 'red', 'frame');
  for (const s of [-1, 1]) b.box(s * 1.8, WHEEL.y, -0.05, 0.5, 0.3, 3.2, { bevel: 0.03 });
  add('base', 'black', 'axle beam');
  for (const s of [-1, 1])
    for (const z of [-2.05, -1.3])
      hw(rivet, 'base', [s * 1.3, 1.455, z], { out: [0, 1, 0], r: 0.075, n: 8, gap: false });
  for (const s of [-1, 1]) hw(screw, 'base', [s * 1.46, 0.82, 1.915], { r: 0.095, n: 12, spin: s });

  // ---- the winch and its key
  const D = at(...DRUM, 0, 0, PI / 2),
    rr = REEL_R;
  b.turned(
    [
      [0.1, -0.5],
      [rr + 0.2, -0.48, 1],
      [rr + 0.2, -0.38, 1],
      [rr, -0.36],
      ...[-0.2, 0, 0.2].flatMap((y) => [
        [rr - 0.05, y - 0.03],
        [rr, y + 0.03],
      ]),
      [rr, 0.36],
      [rr + 0.2, 0.38, 1],
      [rr + 0.2, 0.48, 1],
      [0.1, 0.5],
    ],
    18,
    { at: D },
  );
  b.turned(
    [
      [0.12, -0.8],
      [0.12, 0.8],
    ],
    12,
    { at: D },
  );
  for (const s of [-1, 1])
    for (let k = 0; k < 5; k++)
      b.box(0.44, s * 0.43, 0, 0.08, 0.16, 0.08, {
        at: D.clone().multiply(at(0, 0, 0, 0, (k * 2 * PI) / 5, 0)),
        bevel: 0.015,
      });
  add('drum', 'brass', 'drum', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });
  const k = key('bomb', { parent: 'base', at: [0.76, DRUM[1], DRUM[2]], out: [1, 0, 0], size: 1.25, n: 14 });
  k.node.shade = 'key';
  nodes.push(k.node);
  parts.push(...k.parts);

  // ---- the rails: two square blue tubes with a runner inside, brass shoes at both ends
  for (const [s, n] of [
    [1, 'railL'],
    [-1, 'railR'],
  ]) {
    const x = s * RAIL;
    b.plate(
      [
        [-0.32, -0.38],
        [0.32, -0.38],
        [0.32, 0.38],
        [-0.32, 0.38],
      ].map(([a, c]) => [x + a, c - Z]),
      1.28,
      CROWN,
      { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.06, band: 0.07 },
    );
    add(n, 'blue', 'rail');
    b.box(x - s * 0.315, 4.05, Z, 0.05, 4.9, 0.2, { bevel: 0.012 });
    add(n, 'steel', 'runner');
    for (const [y, h] of [
      [1.4, 0.26],
      [CROWN - 0.24, 0.3],
    ])
      b.plate(
        [
          [-0.4, -0.46],
          [0.4, -0.46],
          [0.4, 0.46],
          [-0.4, 0.46],
        ].map(([a, c]) => [x + a, c - Z]),
        y - h / 2,
        y + h / 2,
        { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.035 },
      );
    add(n, 'red', 'band');
    // Two arms to the front carry the hinge of his gate.
    for (const y of [1.86, 3.28]) {
      b.plate(
        [
          [0.54, y - 0.14],
          [1.6, y - 0.14],
          [1.74, y - 0.07],
          [1.74, y + 0.07],
          [1.6, y + 0.14],
          [0.54, y + 0.24],
        ],
        s * 2.2 - 0.12,
        s * 2.2 + 0.12,
        { at: SIDE, bevel: 0.03 },
      );
      b.turned(
        [
          [0.07, -0.13],
          [0.13, -0.13, 1],
          [0.13, 0.13, 1],
          [0.07, 0.13],
        ],
        14,
        { at: at(s * GATE[0], y, GATE[2]) },
      );
      b.box(s * 2.06, y, 1.7, 0.12, 0.2, 0.12, { bevel: 0.02 });
    }
    add(n, 'blue', 'gate arm');
  }
  // ---- the crown: a beam across, a jib to the back, two wheels for the chain
  for (const s of [-1, 1]) {
    b.block(
      [
        [s * 0.2, 8.02],
        [s * 2.66, 8.02],
        [s * 0.2, 8.62],
        [s * 2.44, 8.62],
        [s * 2.66, 8.42],
      ].flatMap(([x, y]) => [
        [x, y - 8.2 + CROWN, Z - 0.52],
        [x, y - 8.2 + CROWN, Z + 0.52],
      ]),
      { bevel: 0.05 },
    );
    b.plate(
      [
        [0.55, 8.06],
        [0.66, 8.3],
        [0.45, 8.86],
        [0.2, 9.0],
        [-0.3, 9.0],
        [-0.55, 8.86],
        [-1.2, 8.86],
        [-1.5, 9.0],
        [-1.72, 8.94],
        [-1.9, 8.7],
        [-1.86, 8.4],
        [-1.64, 8.2],
        [-0.5, 8.06],
      ].map(([z, y]) => [z > 0.5 ? z : z < -1 ? z - 0.14 : z, y - 8.2 + CROWN]),
      s * 0.27 - 0.07,
      s * 0.27 + 0.07,
      { at: SIDE, bevel: 0.03 },
    );
  }
  add('crown', 'red', 'crown');
  for (const s of [-1, 1]) b.box(s * RAIL, CROWN + 0.13, Z, 0.5, 0.74, 1.16, { bevel: 0.04 });
  add('crown', 'red', 'crown cap');
  for (const [n, c] of [
    ['sheaveF', FRONT],
    ['sheaveB', BACK],
  ]) {
    const M = at(...c, 0, 0, PI / 2),
      r = SHEAVE;
    b.turned(
      [
        [0.06, -0.16],
        [r - 0.02, -0.15, 0.5],
        [r + 0.07, -0.13, 1],
        [r + 0.07, -0.09, 1],
        [r - 0.03, 0],
        [r + 0.07, 0.09, 1],
        [r + 0.07, 0.13, 1],
        [r - 0.02, 0.15, 0.5],
        [0.06, 0.16],
      ],
      16,
      { at: M },
    );
    b.turned(
      [
        [0, -0.4],
        [0.09, -0.39, 1],
        [0.1, -0.35, 1],
        [0.1, 0.35, 1],
        [0.09, 0.39, 1],
        [0, 0.4],
      ],
      8,
      { at: M },
    );
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++)
        b.box(0.16, s * 0.16, 0, 0.12, 0.05, 0.05, {
          at: M.clone().multiply(at(0, 0, 0, 0, (j * 2 * PI) / 3, 0)),
          bevel: 0.01,
        });
    add(n, 'brass', 'sheave', {
      axis: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    });
  }

  // ---- him: the hammer
  const y0 = REST,
    H = 1.6,
    c = 0.34,
    zb = Z - 1.0,
    zf = Z + 1.08;
  b.plate(
    [
      [-H + c, y0],
      [H - c, y0],
      [H, y0 + c],
      [H, y0 + TALL - c],
      [H - c, y0 + TALL],
      [-H + c, y0 + TALL],
      [-H, y0 + TALL - c],
      [-H, y0 + c],
    ],
    zb,
    zf,
    { bevel: 0.06, band: 0.12 },
  );
  b.plate(
    [
      [zb + 0.18, y0 + TALL - 0.04],
      [zf - 0.12, y0 + TALL - 0.04],
      [zf - 0.24, y0 + TALL + 0.12],
      [zb + 0.3, y0 + TALL + 0.12],
    ],
    -0.95,
    0.95,
    { at: SIDE, bevel: 0.035 },
  );
  add('head', 'red', 'head');
  for (const x of [-0.65, 0, 0.65]) b.box(x, y0 + 1.6, zb - 0.06, 0.34, 1.9, 0.16, { bevel: 0.04 });
  add('head', 'red', 'ribs');
  // Shoes: they hold the rail from the inside, the front and the back.
  for (const s of [-1, 1])
    for (const y of [y0 + 0.42, y0 + TALL - 0.42])
      b.plate(
        [
          [1.56, -0.62],
          [2.0, -0.62],
          [2.0, -0.41],
          [1.73, -0.41],
          [1.73, 0.41],
          [2.0, 0.41],
          [2.0, 0.62],
          [1.56, 0.62],
        ].map(([x, v]) => [s * x, v - Z]),
        y - 0.23,
        y + 0.23,
        { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.03 },
      );
  add('head', 'steel', 'shoes');
  const mount = (X, Y, z0, z1, kind, label, o) => {
    const q = 0.32;
    b.plate(
      [
        [-X + q, -Y],
        [X - q, -Y],
        [X, -Y + q],
        [X, Y - q],
        [X - q, Y],
        [-X + q, Y],
        [-X, Y - q],
        [-X, -Y + q],
      ].map(([x, y]) => [x, y + y0 + 1.58]),
      z0,
      z1,
      o,
    );
    add('head', kind, label);
  };
  mount(1.48, 1.45, zf - 0.04, zf + 0.08, 'black', 'gasket', { bevel: 0.03 });
  mount(1.4, 1.37, zf + 0.04, zf + 0.23, 'yellow', 'face plate', { bevel: 0.055, band: 0.09 });
  [
    [-1.12, 1.09],
    [1.12, 1.09],
    [-1.12, -1.09],
    [1.12, -1.09],
  ].forEach(([x, y], i) => hw(screw, 'head', [x, y + y0 + 1.58, zf + 0.23], { r: 0.11, n: 14, spin: 0.8 + i * 1.3 }));
  const f = local('head', [0, y0 + 1.63, zf + 0.23]),
    face = makeFace('bomb', { node: 'head', size: 2.68, x: f[0], y: f[1], z: f[2] });
  parts.push(...face.parts);
  // The shackle of the chain on his head (his second tool: it breaks off), the collar of the ram under his chin with its pin.
  const X = at(0, y0, Z);
  b.turned(
    [
      [0.3, TALL + 0.06],
      [0.3, TALL + 0.16, 1],
      [0.24, TALL + 0.2, 1],
      [0.12, TALL + 0.2],
    ],
    18,
    { at: X },
  );
  b.plate(
    [[-0.17, TALL + 0.1], [0.17, TALL + 0.1], ...circle(0.17, 12, 0, TALL + EYE).slice(0, 7)].map(([x, y]) => [
      x,
      y + y0,
    ]),
    Z - 0.06,
    Z + 0.06,
    { bevel: 0.02 },
    [circle(0.075, 10, 0, y0 + TALL + EYE)],
  );
  add('eye', 'brass', 'shackle', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  b.turned(
    [
      [0, TALL + 0.08],
      [0.2, TALL + 0.08],
      [0.21, TALL + 0.125, 1],
      [0.15, TALL + 0.135, 1],
      [0, TALL + 0.125],
    ],
    14,
    { at: X },
  );
  add('head', 'black', 'socket');
  b.turned(
    [
      [0.4, -0.2],
      [0.66, -0.2, 1],
      [0.7, -0.16, 1],
      [0.7, 0.03, 1],
    ],
    28,
    { at: X },
  );
  add('head', 'brass', 'collar', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  for (const s of [-1, 1]) hw(rivet, 'head', [s * H, y0 + 1.25, Z], { out: [s, 0, 0], r: 0.13, n: 10, gap: false });

  // ---- the ram: a shaft that slides in his chin, a spring, a heavy foot; the red pin in front holds it
  b.turned(
    [
      [0.34, -FOOT],
      [0.34, 1.0, 1],
      [0.3, 1.04, 1],
      [0, 1.04],
    ],
    20,
    { at: X },
  );
  b.turned(
    [
      [0, -RAM],
      [0.62, -RAM, 1],
      [0.7, -RAM + 0.08, 1],
      [0.74, -FOOT - 0.22, 1],
      [0.7, -FOOT - 0.14, 1],
      [0.5, -FOOT - 0.02, 1],
      [0.34, -FOOT],
    ],
    28,
    { at: X },
  );
  add('ram', 'steel', 'ram', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  const O = at(0, y0 - 0.085, Z + 0.62, PI / 2, 0, 0);
  b.turned(
    [
      [0.17, 0],
      [0.17, 0.1, 1],
      [0.13, 0.13, 1],
      [0.08, 0.13],
      [0.08, 0.2],
      [0, 0.2],
    ],
    16,
    { at: O },
  );
  b.plate(circle(0.2, 14, 0, y0 - 0.26), Z + 0.72, Z + 0.82, { bevel: 0.03 }, [circle(0.1, 10, 0, y0 - 0.26)]);
  add('ram', 'brass', 'pin');

  // ---- the gates: two shutters. Shut, they hide his face; open, they are his elbows
  for (const [s, n] of [
    [1, 'gateL'],
    [-1, 'gateR'],
  ]) {
    const x = (v) => s * (GATE[0] - v),
      slot = (y) => {
        const p = [
          [x(0.5), y - 0.12],
          [x(1.56), y - 0.12],
          [x(1.56), y + 0.12],
          [x(0.5), y + 0.12],
        ];
        return p;
      };
    b.plate(
      [
        [x(0.12), 1.46],
        [x(1.74), 1.46],
        [x(1.94), 1.66],
        [x(1.94), 3.5],
        [x(1.74), 3.7],
        [x(0.12), 3.7],
      ],
      GATE[2] - 0.08,
      GATE[2] + 0.08,
      { bevel: 0.035 },
    );
    for (const y of [2.0, 2.58, 3.16])
      for (const d of [-1, 1]) b.plate(slot(y), GATE[2] + d * 0.14 - 0.05, GATE[2] + d * 0.14 + 0.05, { bevel: 0.03 });
    for (const y of [2.14, 3.0])
      b.turned(
        [
          [0.07, -0.14],
          [0.12, -0.14, 1],
          [0.12, 0.14, 1],
          [0.07, 0.14],
        ],
        14,
        { at: at(s * GATE[0], y, GATE[2]) },
      );
    b.box(x(0.12), 2.57, GATE[2], 0.16, 1.05, 0.12, { bevel: 0.02 });
    add(n, 'blue', 'gate');
    // A red panel on both sides in a blue rim: red on red would be lost when he swings them before his block.
    for (const d of [-1, 1])
      b.plate(
        [
          [x(0.3), 1.62],
          [x(1.67), 1.62],
          [x(1.78), 1.73],
          [x(1.78), 3.43],
          [x(1.67), 3.54],
          [x(0.3), 3.54],
        ],
        GATE[2] + (d > 0 ? 0.07 : -0.13),
        GATE[2] + (d > 0 ? 0.13 : -0.07),
        { bevel: 0.02 },
      );
    add(n, 'red', 'shutter');
    b.turned(
      [
        [0.055, 1.66],
        [0.055, 3.48],
      ],
      10,
      { at: at(s * GATE[0], 0, GATE[2]) },
    );
    for (const [y, d] of [
      [3.42, 1],
      [1.72, -1],
    ])
      b.turned(
        d > 0
          ? [
              [0.1, y],
              [0.11, y + 0.05, 1],
              [0, y + 0.1],
            ]
          : [
              [0, y - 0.1],
              [0.11, y - 0.05, 1],
              [0.1, y],
            ],
        12,
        { at: at(s * GATE[0], 0, GATE[2]) },
      );
    add(n, 'steel', 'hinge pin');
  }

  // ---- what bends and what lies about
  const coil = new Coil({ r: 0.5, wire: 0.07, turns: 3, h: FOOT - 0.2, fine: 10 });
  own('ram', coil.mesh, 'spring', [0, REST - FOOT, Z]);
  const chain = own(
    'base',
    new T.InstancedMesh(link(), new T.MeshPhysicalMaterial({ color: '#b9b2a8', metalness: 1, roughness: 0.32 }), 42),
    'chain',
  );
  chain.castShadow = true;
  chain.frustumCulled = false;
  const crater = own('ground', rubble(), 'rubble');
  crater.visible = false;
  const stones = own(
    'ground',
    new T.InstancedMesh(
      new T.DodecahedronGeometry(1, 0),
      new T.MeshStandardMaterial({ color: '#8d8984', roughness: 0.9, flatShading: true }),
      20,
    ),
    'stones',
  );
  stones.castShadow = true;
  stones.frustumCulled = false;
  const shock = own(
    'ground',
    new T.Mesh(
      new T.TorusGeometry(1, 0.05, 4, 48).rotateX(PI / 2),
      new T.MeshBasicMaterial({ color: '#fff1cf', transparent: true, depthWrite: false }),
    ),
    'shock',
  );
  shock.visible = false;
  const fence = own('ground', posts(), 'posts');
  fence.visible = false;

  const m = (kind, n, a, q, w, power, x) =>
      mark(kind, nodes, n, local(n, a), q && local(n, q), w, power, x && local(n, x)),
    fz = zf + 0.23;
  const mine = [
    // He hits everything with his own head: a torn dent in the forehead, a chewed chin.
    m('crush', 'head', [0.86, y0 + 2.62, fz], null, 0.18, 0.9),
    m('dent', 'head', [-0.4, y0 + 2.7, fz], null, 0.28, 0.9),
    m('cut', 'head', [-0.84, y0 + 0.5, fz], [-0.44, y0 + 0.34, fz], 0.013, 0.8),
    m('knock', 'head', [-1.06, y0 + 0.21, fz], [-1.4, y0 + 0.55, fz], 0.18, 0.9, [-1.24, y0 + 0.36, fz]),
    m('scrape', 'head', [0.1, y0 + 0.3, fz], [0.72, y0 + 0.4, fz], 0.07, 0.8),
    m('knock', 'head', [-1.3, y0, zf], [1.3, y0, zf], 0.13, 0.9, [0.2, y0, zf]),
    m('dent', 'head', [1.6, y0 + 2.0, Z], null, 0.3, 0.9),
    m('drip', 'head', [-0.98, y0 + 1.6, zb], [-0.98, y0 + 1.2, zb], 0.03, 0.8),
    // Both rails are scraped where the shoes run.
    ...[-1, 1].flatMap((s) => [
      m('scrape', s > 0 ? 'railL' : 'railR', [s * 2.0, 2.6, Z + 0.38], [s * 2.0, 4.6, Z + 0.38], 0.05, 0.8),
      m('scuff', s > 0 ? 'railL' : 'railR', [s * 2.44, 4.4, Z], [s * 2.44, 5.4, Z], 0.12, 0.9),
    ]),
    m('dent', 'gateL', [0.7, 2.87, GATE[2] + 0.08], null, 0.2, 0.9),
  ];
  const wear = wearOf(
    nodes,
    parts.filter((p) => ['head', 'face plate', 'frame', 'gate', 'crown', 'crown cap', 'rail', 'band'].includes(p.name)),
    { room: 96 - mine.length, amount: 0.5 },
  );
  calm(parts, ['blue', 'red'], 0.95);
  calm(parts, ['yellow'], 0.93);
  for (const p of parts)
    if (['chain', 'rubble', 'stones', 'shock', 'posts'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // The eye broke off his head: over the wheel hang three links, the last one pulled open.
  stump({ nodes, parts }, { after: 'eye', parent: 'crown', at: [0, 0.4, 0.06] }, (b, take) => {
    chainLink(b, at(0, -0.3, 0.12, 0, PI / 2, 0), 0.2, 0.15, 0.075);
    chainLink(b, at(0, -0.86, 0.12, 0, 0.2, 0.05), 0.2, 0.15, 0.075);
    chainLink(b, at(0.03, -1.4, 0.12, 0, PI / 2 - 0.5, 0.1), 0.21, 0.17, 0.075, 1);
    take('steel', 'last links');
  });
  return {
    nodes,
    parts,
    face,
    treads,
    coil,
    chain,
    crater,
    stones,
    shock,
    fence,
    // The pin that holds the ram, and the eye of the chain: both stand open to the front and the sides whenever he is down.
    mounts: [
      { node: 'ram', at: [0, -0.26, 0.72], r: 0.42 },
      { node: 'eye', at: [0, EYE, 0], r: 0.5 },
    ],
    core: { node: 'head', at: local('head', [0, y0 + 1.58, fz]), r: 1.4 },
    marks: [...mine, ...wear],
    sockets: [
      { fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, TALL + 0.75, 0], r: 1.4, size: 0.34 } },
      { fx: 'steam', node: 'drum', live: 'smoke', o: { at: [0, 0.4, 0], r: 0.2 } },
      { fx: 'dash', node: 'head', live: 'dash', o: { r: 1.4, h: 1.3, at: [0, 1.58, 0] } },
    ],
  };
}
