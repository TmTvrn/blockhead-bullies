// The skater: a red wedge of a blockhead, chest over his toes on two long steel runners, both arms stretched out behind him.
// At the end of each arm a steel coil with a brass collar, one brass turn and a steel ball; one short bolt lives between them. Runners on y = 0, he faces +z, his left is +x. 1 unit = .43 m.
//
// Joints: all > footL/R (shoe and runner); all > body (origin: middle of the wedge) > head (nods and turns), thighL/R > shinL/R (find the shoes), armL/R > coilL/R (his mounts), key.
//   `ground` never moves: the bolt and two street lamps for later.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, pin, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
import { rub } from './marks.js';
import { facing, spring, stump, torn } from '../../kit/broken.js';
const { PI, sin, cos, floor } = Math,
  SIDE = [0, -PI / 2, 0];
export const BODY = [0, 3.15, 0],
  NECK = [0, 3.15, 0.12],
  HIP = [1.3, 2.46, -0.1],
  ANKLE = 0.92,
  THIGH = 1.25,
  SHIN = 1.2,
  SHOULDER = [0.94, 3.5, -1.28],
  ARM = 1.0,
  BALL = 1.62;

// The bolt: a crooked five-sided stick from a to b, shaken anew a few times a second.
function makeBolt() {
  const N = 8,
    S = 5,
    pos = new Float32Array((N + 1) * S * 3),
    ix = [];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < S; j++) {
      const a = i * S + j,
        b = i * S + ((j + 1) % S);
      ix.push(a, b, a + S, b, b + S, a + S);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setIndex(ix);
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(2.2, 1.85, 0.85) })),
    d = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3(),
    p = new T.Vector3(),
    up = new T.Vector3(0.1, 1, 0.2);
  mesh.frustumCulled = false;
  mesh.lay = (a, b, r, seed) => {
    d.subVectors(b, a);
    const l = d.length() || 1e-3;
    d.divideScalar(l);
    u.crossVectors(d, up).normalize();
    v.crossVectors(d, u);
    for (let i = 0; i <= N; i++) {
      const k = i / N,
        w = Math.min(1, 6 * k * (1 - k)) * Math.min(0.34, 0.16 * l),
        q = (x) => {
          const y = sin(seed * 12.9898 + i * 78.233 + x) * 43758.5453;
          return (y - floor(y)) * 2 - 1;
        };
      p.copy(a)
        .addScaledVector(d, k * l)
        .addScaledVector(u, w * q(1))
        .addScaledVector(v, w * (q(2) * 0.6 + (i % 2 ? 0.7 : -0.7)));
      const R = r * (i === 0 || i === N ? 0.3 : 1);
      for (let j = 0; j < S; j++) {
        const t = (j / S) * 2 * PI,
          o = (i * S + j) * 3;
        pos[o] = p.x + (u.x * cos(t) + v.x * sin(t)) * R;
        pos[o + 1] = p.y + (u.y * cos(t) + v.y * sin(t)) * R;
        pos[o + 2] = p.z + (u.z * cos(t) + v.z * sin(t)) * R;
      }
    }
    g.attributes.position.needsUpdate = true;
  };
  mesh.lay(new T.Vector3(-1, 4, -3), new T.Vector3(1, 4, -3), 0.05, 1);
  return mesh;
}

export function makeModel() {
  const W = { all: [0, 0, 0], ground: [0, 0, 0], body: BODY, head: NECK },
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
  const own = (name, mesh, label, shadow = true) => {
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = shadow;
    parts.push({ node: name, mesh, name: label });
    return mesh;
  };
  const local = (name, p) => p.map((v, i) => v - W[name][i]),
    hw = (make, name, p, o) => parts.push(...make(name, { ...o, at: local(name, p) })),
    up = [
      [0, 0, 0],
      [0, 1, 0],
    ];
  node('ground');
  node('all');
  node('body', 'all');
  node('head', 'body', 'body');
  const oct = (z, w, h, c, y) =>
    [-1, 1].flatMap((s) =>
      [-1, 1].flatMap((t) => [
        [s * w, y + t * (h - c), z],
        [s * (w - c), y + t * h, z],
      ]),
    );

  // ---- head: the big square front of the wedge, with the face
  b.block(
    [
      ...oct(0.24, 1.22, 1.06, 0.34, 3.15),
      ...oct(0.42, 1.4, 1.2, 0.36, 3.15),
      ...oct(1.2, 1.4, 1.2, 0.36, 3.15),
      ...oct(1.34, 1.3, 1.1, 0.34, 3.15),
    ],
    { bevel: 0.07, band: 0.12 },
  );
  add('head', 'red', 'head');
  const plate = (w, h, z0, z1, kind, label, o) => {
    const c = 0.24;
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
      ].map(([x, y]) => [x, y + 3.15]),
      z0,
      z1,
      o,
    );
    add('head', kind, label);
  };
  plate(1.25, 1.07, 1.24, 1.42, 'black', 'gasket', { bevel: 0.03 });
  plate(1.17, 0.99, 1.38, 1.56, 'yellow', 'face plate', { bevel: 0.055, band: 0.09 });
  [
    [-0.95, 0.77],
    [0.95, 0.77],
    [-0.95, -0.77],
    [0.95, -0.77],
  ].forEach(([x, y], i) => hw(screw, 'head', [x, y + 3.15, 1.56], { r: 0.095, n: 14, spin: 0.4 + i * 1.3 }));
  const f = local('head', [0, 3.17, 1.56]),
    face = makeFace('saw', { node: 'head', size: 2.12, x: f[0], y: f[1], z: f[2] });
  parts.push(...face.parts);
  // ---- body: the rest of the wedge, narrower and higher toward the tail
  b.turned(
    [
      [0.92, 0],
      [0.92, 0.34],
    ],
    24,
    { at: at(0, 3.15, -0.04, PI / 2, 0, 0) },
  );
  add('body', 'black', 'neck');
  b.block(
    [...oct(0.12, 1.22, 1.04, 0.34, 3.17), ...oct(-0.2, 1.24, 1.05, 0.34, 3.2), ...oct(-1.95, 0.86, 0.72, 0.24, 3.47)],
    { bevel: 0.07, band: 0.12 },
  );
  add('body', 'red', 'body');
  b.plate(circle(0.42, 8, 0, 3.52), 0, 0.12, { at: at(0, 0, -1.91, 0, PI, 0), bevel: 0.03 });
  add('body', 'red', 'key plate');
  const k = key('bomb', { parent: 'body', at: local('body', [0, 3.52, -2.01]), out: [0, 0, -1], size: 1.0, n: 14 });
  k.node.shade = 'key';
  nodes.push(k.node);
  parts.push(...k.parts);

  // ---- arms: a ball in the back corner, a thick blue tube, a brass collar, the coil. They hang along -y.
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const S = [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]],
      C = [S[0], S[1] - ARM, S[2]],
      A = at(...S),
      M = at(...C);
    W['arm' + n] = S;
    W['coil' + n] = C;
    node('arm' + n, 'body');
    node('coil' + n, 'arm' + n);
    b.turned(
      [
        [0, -0.48],
        [0.28, -0.4],
        [0.45, -0.2],
        [0.49, 0],
        [0.45, 0.2],
        [0.28, 0.4],
        [0, 0.48],
      ],
      18,
      { at: A },
    );
    b.turned(
      [
        [0, -ARM + 0.06],
        [0.36, -ARM + 0.06, 1],
        [0.4, -ARM + 0.12, 1],
        [0.36, -0.2],
        [0, -0.2],
      ],
      18,
      { at: A },
    );
    add('arm' + n, 'blue', 'arm', { axis: up });
    b.turned(
      [
        [0.2, -0.24],
        [0.5, -0.24, 1],
        [0.54, -0.18, 1],
        [0.54, 0.04, 1],
        [0.5, 0.1, 1],
        [0.3, 0.1],
      ],
      8,
      { at: M },
    );
    add('coil' + n, 'brass', 'collar', { axis: up });
    b.turned(
      [
        [0, -1.4],
        [0.28, -1.4],
        [0.33, -1.34, 1],
        [0.33, -0.2],
        [0, -0.2],
      ],
      16,
      { at: M },
    );
    add('coil' + n, 'blue', 'core', { axis: up });
    for (let i = 0; i < 4; i++) {
      const y = -0.4 - i * 0.25,
        r = 0.115,
        q = Array.from({ length: 9 }, (_, j) => {
          const a = (j / 8) * 2 * PI + PI;
          return [0.4 + r * cos(a), y + r * sin(a)];
        });
      b.turned(q, 20, { at: M });
      if (i === 2) add('coil' + n, 'steel', 'turns', { axis: up });
    }
    add('coil' + n, 'brass', 'last turn', { axis: up });
    b.turned(
      [
        [0, -BALL - 0.37],
        [0.2, -BALL - 0.31],
        [0.33, -BALL - 0.16],
        [0.37, -BALL],
        [0.33, -BALL + 0.16],
        [0.2, -BALL + 0.31],
        [0, -BALL + 0.37],
      ],
      18,
      { at: M },
    );
    add('coil' + n, 'steel', 'ball', { axis: up });
  }

  // ---- legs: thigh and shin with a pin through the knee, a broad shoe, a long runner with its nose turned up
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const H = [s * HIP[0], HIP[1], HIP[2]],
      K = [H[0], H[1] - THIGH, H[2]],
      X = H[0];
    W['thigh' + n] = H;
    W['shin' + n] = K;
    W['foot' + n] = [X, 0, 0];
    node('thigh' + n, 'body');
    node('shin' + n, 'thigh' + n);
    node('foot' + n, 'all');
    const box8 = (o, y0, w0, d0, y1, w1, d1) =>
      b.block(
        [-1, 1].flatMap((x) =>
          [-1, 1].flatMap((z) => [
            [o[0] + x * w0, o[1] + y0, o[2] + z * d0],
            [o[0] + x * w1, o[1] + y1, o[2] + z * d1],
          ]),
        ),
        { bevel: 0.05 },
      );
    b.turned(
      [
        [0.2, -0.36],
        [0.4, -0.36, 1],
        [0.46, -0.3, 1],
        [0.46, 0.3, 1],
        [0.4, 0.36, 1],
        [0.2, 0.36],
      ],
      16,
      { at: at(...H, 0, 0, PI / 2) },
    );
    box8(H, 0.1, 0.31, 0.34, -THIGH + 0.24, 0.3, 0.3);
    add('thigh' + n, 'blue', 'thigh');
    parts.push(...pin('thigh' + n, { from: [-0.37, 0, 0], to: [0.37, 0, 0], r: 0.1, caps: 0.22, n: 12 }));
    b.turned(
      [
        [0.2, -0.36],
        [0.38, -0.36, 1],
        [0.43, -0.3, 1],
        [0.43, 0.3, 1],
        [0.38, 0.36, 1],
        [0.2, 0.36],
      ],
      8,
      { at: at(...K, 0, 0, PI / 2) },
    );
    box8(K, -0.2, 0.28, 0.28, -SHIN + 0.1, 0.32, 0.32);
    add('shin' + n, 'blue', 'shin');
    b.block(
      [
        [-0.25, -0.22],
        [0.25, -0.22],
        [0.29, -0.42],
        [0.29, -0.78],
        [0.17, -0.98],
        [-0.17, -0.98],
        [-0.29, -0.78],
        [-0.29, -0.42],
      ].flatMap(([x, y]) => [
        [K[0] + x, K[1] + y, K[2] + 0.2],
        [K[0] + x * 0.9, K[1] + y, K[2] + 0.43],
      ]),
      { bevel: 0.05 },
    );
    add('shin' + n, 'red', 'guard');
    parts.push(...pin('shin' + n, { from: [-0.37, 0, 0], to: [0.37, 0, 0], r: 0.1, caps: 0.18, kind: 'brass', n: 12 }));
    b.turned(
      [
        [0, -0.36],
        [0.24, -0.29],
        [0.37, -0.12],
        [0.37, 0.12],
        [0.24, 0.29],
        [0, 0.36],
      ],
      14,
      { at: at(X, ANKLE, 0) },
    );
    add('foot' + n, 'black', 'ankle');
    b.block(
      [
        [-0.5, 0.42, -0.72],
        [0.5, 0.42, -0.72],
        [-0.5, 0.42, 0.95],
        [0.5, 0.42, 0.95],
        [-0.46, 0.64, 0.93],
        [0.46, 0.64, 0.93],
        [-0.42, 0.9, 0.3],
        [0.42, 0.9, 0.3],
        [-0.42, 0.9, -0.62],
        [0.42, 0.9, -0.62],
      ].map(([x, y, z]) => [X + x, y, z]),
      { bevel: 0.055 },
    );
    add('foot' + n, 'blue', 'shoe');
    b.plate(
      [
        [-1.42, 0.02],
        [-1.36, 0],
        [1.1, 0],
        [1.42, 0.08],
        [1.68, 0.28],
        [1.78, 0.56],
        [1.7, 0.74],
        [1.5, 0.74],
        [1.36, 0.54],
        [1.1, 0.46],
        [-1.36, 0.46],
        [-1.5, 0.34],
        [-1.5, 0.14],
      ],
      -0.18,
      0.18,
      { at: at(X, 0, 0, ...SIDE), bevel: 0.035 },
    );
    add('foot' + n, 'steel', 'runner');
    for (const z of [-1.05, 1.12])
      hw(screw, 'foot' + n, [X + s * 0.18, 0.25, z], { out: [s, 0, 0], r: 0.1, n: 14, spin: z });
  }

  // ---- the bolt, and for later two street lamps: a blue post, a red hood, a bulb that has been dark for a long time
  const bolt = own('ground', makeBolt(), 'bolt', false);
  const tint = (g, c) => {
    g = g.toNonIndexed();
    const a = new Float32Array(g.attributes.position.count * 3),
      q = new T.Color(c);
    for (let i = 0; i < a.length; i += 3) q.toArray(a, i);
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    return g;
  };
  const post = mergeGeometries([
      tint(new T.CylinderGeometry(0.34, 0.42, 0.24, 12).translate(0, 0.12, 0), '#1a3f9a'),
      tint(new T.CylinderGeometry(0.11, 0.14, 1.9, 10).translate(0, 1.15, 0), '#1a3f9a'),
      tint(new T.CylinderGeometry(0.12, 0.4, 0.24, 12).translate(0, 2.72, 0), '#a8171a'),
    ]),
    wear = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.6 }),
    lamps = [],
    bulbs = [];
  for (const n of ['A', 'B']) {
    W['lamp' + n] = [0, 0, 0];
    node('lamp' + n, 'ground');
    const p = own('lamp' + n, new T.Mesh(post, wear), 'lamp post'),
      g = own(
        'lamp' + n,
        new T.Mesh(
          new T.SphereGeometry(0.29, 14, 9).translate(0, 2.36, 0),
          new T.MeshStandardMaterial({ color: '#4a4538', roughness: 0.3, emissive: '#ffc845', emissiveIntensity: 0 }),
        ),
        'bulb',
        false,
      );
    p.visible = g.visible = false;
    lamps.push(p);
    bulbs.push(g);
  }

  const m = (kind, n, a, q, w, power, x) =>
      mark(kind, nodes, n, local(n, a), q && local(n, q), w, power, x && local(n, x)),
    mine = [
      m('cut', 'head', [0.8, 2.6, 1.56], [1.05, 2.9, 1.56], 0.013, 0.8),
      m('knock', 'head', [1.0, 4.35, 1.3], [1.4, 3.95, 1.3], 0.16, 0.9, [1.2, 4.15, 1.3]),
      m('scrape', 'head', [1.4, 2.8, 0.4], [1.4, 2.7, 1.1], 0.06, 0.8),
      m('dent', 'head', [-1.4, 3.3, 0.75], null, 0.34, 0.9),
      mark('knock', nodes, 'head', [-1.05, -1.17, 1.15], [1.05, -1.17, 1.15], 0.26, 0.95, [0.1, -1.18, 1.18]),
      mark('knock', nodes, 'body', [-1.0, -0.9, -1.8], [1.0, -0.9, -1.8], 0.26, 0.9, [1.2, -0.6, -1.0]),
      m('scuff', 'footL', [X(1) - 0.3, 0.6, 0.94], [X(1) + 0.3, 0.6, 0.94], 0.08, 0.9),
      m('scuff', 'footR', [-X(1) - 0.3, 0.6, 0.94], [-X(1) + 0.2, 0.6, 0.94], 0.08, 0.9),
    ];
  function X(s) {
    return s * HIP[0];
  }
  const worn = wearOf(
    nodes,
    parts.filter((p) => ['body', 'head', 'face plate', 'thigh', 'shin', 'shoe', 'arm', 'screw'].includes(p.name)),
    { room: 96 - mine.length, amount: 0.55 },
  );
  rub(parts);
  for (const p of parts) if (['bolt'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // Below the elbow only a torn collar and the inner spring, which has gone soft.
  for (const [n, s] of [
    ['L', 1],
    ['R', -1],
  ])
    stump(
      { nodes, parts },
      { after: 'coil' + n, parent: 'arm' + n, at: [0, -0.86, 0], turn: facing([0.08 * s, -1, 0.05], [0, 0, 1]) },
      (b, take) => {
        torn(b, 0.44, { high: 0.42, n: 9, wide: 0.7, thick: 0.06, seed: s + 9 });
        take('brass', 'torn collar');
        spring(b, { r: 0.2, high: 0.72, turns: 4, wire: 0.05, lean: 0.8 });
        take('steel', 'spring');
      },
    );
  return {
    nodes,
    parts,
    face,
    bolt,
    lamps,
    bulbs,
    mounts: ['L', 'R'].map((n) => ({ node: 'coil' + n, at: [0, -0.07, 0], r: 0.5 })),
    core: { node: 'head', at: local('head', [0, 3.15, 1.56]), r: 1.2 },
    marks: [...mine, ...worn],
    sockets: [
      { fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 1.7, 0.5], r: 1.3, size: 0.32 } },
      { fx: 'steam', node: 'head', live: 'smoke', o: { at: [0, 1.2, 0.3], r: 0.2 } },
    ],
  };
}
