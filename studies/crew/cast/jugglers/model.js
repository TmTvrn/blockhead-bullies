// The jugglers: one blockhead sawn down the middle. Two halves, each with one leg, one eye and half a mouth, tied
// together by one fat blue rubber cord; a steel ball hangs on the cord and rests in the round notch on top of them,
// over the crack.
// Mount: the snap hook between cord and ball. After his shot the cord winds round both halves and the hook sits under
// their chin.
// Joints: halfL, halfR > thigh > shin > foot, drum, key (all with L or R: L is his left, +x); ball; hook > gate; all.
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, key, many } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { rubberSkin, sponge, Tube } from '../../kit/stuff.js';
import { marks, rub } from './marks.js';
import { cable, strands, stump } from '../../kit/broken.js';
const { PI, cos, sin, abs } = Math,
  both = [-1, 1];
export const MID = 3.36,
  CX = 0.765;
const H = 1.5,
  D = 1.1;
export const HIP = -1.44,
  THIGH = 0.76,
  SHIN = 0.76,
  ANKLE = 0.54,
  BALL = 0.78,
  SEAT = [0, 1.88, 0.2]; // SEAT: middle of the ball from the middle of the pair
const DRUM = [0.6, 1.46, -0.78];
export const ANCHOR = [0.34, 1.66, -0.78],
  HOOK = 1.4; // HOOK: middle of the ball to the cord
const CORD = 0.26;
const mirror = (l) =>
  l.flatMap(([x, y, z]) => [
    [x, y, z],
    [-x, y, z],
  ]);
const across = (b, l, y, z, n = 18, x = 0) => b.turned(l, n, { at: at(x, y, z, 0, 0, -PI / 2) });
const half = (g, s) => {
  g.dispose();
  const n = new T.PlaneGeometry(0.5, 1);
  n.translate(s * 0.25, 0, 0);
  return n;
};

export function makeModel() {
  const b = new Board(),
    parts = [],
    nodes = [],
    take = (...a) => parts.push(b.take(...a)),
    node = (name, parent, p, shade = name) => nodes.push({ name, parent, at: p, shade }),
    faces = {};
  node('all', undefined, [0, 0, 0]);
  for (const s of both) {
    const n = s > 0 ? 'L' : 'R',
      B = 'half' + n,
      x = (v) => s * v - s * CX,
      F = D + 0.17;
    node(B, undefined, [s * CX, MID, 0]);
    // ---- the half block: cut clean at the seam, a round notch for the ball
    const notch = Array.from({ length: 8 }, (_, i) => {
      const a = -0.43 - (i / 7) * (PI / 2 - 0.43 - 0.035);
      return [0.86 * cos(a), 1.86 + 0.86 * sin(a)];
    });
    b.plate(
      [[0.03, -H], [1.26, -H], [1.5, -H + 0.24], [1.5, H - 0.26], [1.24, H], ...notch].map(([u, v]) => [x(u), v]),
      -D,
      D,
      { bevel: 0.1 },
    );
    take(B, 'red', 'half block', {
      covered: (u, v, z) => z > D - 0.02 && abs(u + s * CX) < 1.0 && v > -1.15 && v < 0.72,
    });
    b.turned(
      [
        [0.56, 0],
        [0.56, 0.05, 1],
        [0.48, 0.09, 1],
        [0.44, 0.06],
      ],
      18,
      { at: at(0, -H - 0.02, 0, PI, 0, 0) },
    );
    take(B, 'black', 'hip cup');
    b.plate(
      [
        [0.035, -1.3],
        [0.98, -1.3],
        [1.14, -1.14],
        [1.14, 0.7],
        [0.98, 0.86],
        [0.035, 0.86],
      ].map(([u, v]) => [x(u), v]),
      D - 0.03,
      F,
      { bevel: 0.05 },
    );
    take(B, 'yellow', 'half plate');
    parts.push(
      ...many(
        [
          [0.93, -1.1],
          [0.93, 0.66],
        ],
        ([u, v], i) => screw(B, { at: [x(u), v, F], r: 0.095, spin: 0.6 + i * 1.4 + s, n: 14 }),
      ),
    );
    for (const [y, z] of [
      [1.0, 0.72],
      [-1.0, 0.72],
      [1.0, -0.72],
      [-1.0, -0.72],
    ])
      parts.push(...rivet(B, { at: [x(1.5), y, z], out: [s, 0, 0], r: 0.1, n: 8, gap: false }));
    b.turned(
      [
        [0.42, 0],
        [0.42, 0.022, 1],
        [0.3, 0.026, 1],
        [0.27, 0.004],
        [0, 0.004],
      ],
      22,
      { at: at(x(0.03), -0.25, 0, 0, 0, (s * PI) / 2) },
    );
    take(B, 'steel', 'buffer', {
      axis: [
        [x(0.03), -0.25, 0],
        [1, 0, 0],
      ],
    });
    const f = (faces[n] = makeFace('walker', { node: B, size: 2.24, x: -s * CX, y: -0.22, z: F }));
    f.mesh.geometry = half(f.mesh.geometry, s);
    parts.push({ node: B, mesh: f.mesh, name: 'face ' + n });
    const k = key('walker', { parent: B, at: [x(0.8), -0.1, -D], out: [0, 0, -1], size: 1.25, name: 'key' + n, n: 20 });
    nodes.push(k.node);
    parts.push(...k.parts);
    // ---- the drum that swallows the cord
    node('drum' + n, B, [x(DRUM[0]), DRUM[1], DRUM[2]], B);
    b.turned(
      [
        [0.08, -0.38],
        [0.44, -0.38, 1],
        [0.44, -0.29, 1],
        [0.3, -0.25],
        [0.3, 0.25],
        [0.44, 0.29, 1],
        [0.44, 0.38, 1],
        [0.08, 0.38],
      ],
      18,
      { at: at(0, 0, 0, PI / 2, 0, 0) },
    );
    take('drum' + n, 'brass', 'drum', {
      axis: [
        [0, 0, 0],
        [0, 0, 1],
      ],
    });
    // ---- one leg
    const [Tn, Sn, An] = ['thigh', 'shin', 'foot'].map((j) => j + n);
    node(Tn, B, [0, HIP, 0]);
    node(Sn, Tn, [0, -THIGH, 0]);
    node(An, Sn, [0, -SHIN, 0]);
    b.turned(
      [
        [0.0001, -0.38],
        [0.24, -0.32],
        [0.36, -0.18],
        [0.4, 0],
        [0.34, 0.2],
        [0.0001, 0.34],
      ],
      14,
    );
    take(Tn, 'steel', 'hip ball', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    b.block(
      mirror([
        [0.3, -0.2, 0.3],
        [0.3, -0.2, -0.3],
        [0.41, -0.34, 0.4],
        [0.41, -0.34, -0.4],
        [0.41, -0.64, 0.4],
        [0.41, -0.64, -0.4],
        [0.3, -0.8, 0.28],
        [0.3, -0.8, -0.28],
      ]),
      { bevel: 0.05 },
    );
    take(Tn, 'blue', 'thigh');
    across(
      b,
      [
        [0.0, -0.44],
        [0.29, -0.44, 1],
        [0.33, -0.4, 1],
        [0.33, 0.4, 1],
        [0.29, 0.44, 1],
        [0, 0.44],
      ],
      -THIGH,
      0,
      16,
    );
    take(Tn, 'red', 'knee');
    for (const e of both)
      b.turned(
        [
          [0.17, 0],
          [0.17, 0.05, 1],
          [0.11, 0.09, 1],
          [0, 0.09],
        ],
        12,
        { at: at(e * 0.44, -THIGH, 0, 0, 0, (-e * PI) / 2) },
      );
    take(Tn, 'brass', 'knee pin', {
      axis: [
        [0, -THIGH, 0],
        [1, 0, 0],
      ],
    });
    b.block(
      mirror([
        [0.3, -0.1, 0.26],
        [0.3, -0.1, -0.26],
        [0.41, -0.26, 0.4],
        [0.41, -0.26, -0.4],
        [0.41, -0.54, 0.4],
        [0.41, -0.54, -0.4],
        [0.28, -0.64, 0.28],
        [0.28, -0.64, -0.28],
      ]),
      { bevel: 0.05 },
    );
    take(Sn, 'blue', 'shin');
    b.turned(
      [
        [0.0001, -0.26],
        [0.2, -0.2],
        [0.27, 0],
        [0.22, 0.18],
        [0.0001, 0.24],
      ],
      12,
      { at: at(0, -SHIN, 0) },
    );
    take(Sn, 'steel', 'ankle ball', {
      axis: [
        [0, -SHIN, 0],
        [0, 1, 0],
      ],
    });
    const Y = -ANKLE;
    b.block(
      mirror([
        [0.59, Y + 0.12, 0.66],
        [0.4, Y + 0.12, 0.92],
        [0.59, Y + 0.12, -0.6],
        [0.42, Y + 0.12, -0.76],
        [0.59, Y + 0.33, 0.62],
        [0.4, Y + 0.31, 0.88],
        [0.59, Y + 0.35, -0.58],
        [0.42, Y + 0.35, -0.72],
        [0.36, Y + 0.58, 0.32],
        [0.36, Y + 0.58, -0.4],
      ]),
      { bevel: 0.055 },
    );
    b.turned(
      [
        [0.38, Y + 0.5],
        [0.36, Y + 0.62, 1],
        [0.31, Y + 0.64, 1],
        [0.25, Y + 0.6, 0.6],
      ],
      16,
    );
    take(An, 'blue', 'boot');
    b.plate(
      [
        [-0.59, -0.62],
        [-0.42, -0.78],
        [0.42, -0.78],
        [0.59, -0.62],
        [0.59, 0.68],
        [0.4, 0.94],
        [-0.4, 0.94],
        [-0.59, 0.68],
      ].map(([u, z]) => [u * 0.98, -z * 0.98]),
      0,
      0.13,
      { bevel: 0.03, at: at(0, Y, 0, -PI / 2, 0, 0) },
    );
    take(An, 'black', 'sole');
  }
  // ---- the ball. Its eye points along its own y, and there hangs the hook, the other way up.
  node('ball', undefined, [0, MID + SEAT[1], SEAT[2]]);
  {
    const l = Array.from({ length: 15 }, (_, i) => {
      const a = -PI / 2 + (i / 14) * PI;
      return [Math.max(0.0001, BALL * cos(a)), BALL * sin(a)];
    });
    l.splice(7, 1, [BALL * 0.985, -0.07], [BALL + 0.035, -0.05, 1], [BALL + 0.035, 0.05, 1], [BALL * 0.985, 0.07]);
    b.turned(l, 28);
  }
  take('ball', 'steel', 'ball', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  b.turned(
    [
      [0.27, BALL - 0.09],
      [0.27, BALL + 0.03, 1],
      [0.2, BALL + 0.07, 1],
      [0, BALL + 0.07],
    ],
    14,
  );
  b.plate(circle(0.25, 16, 0, BALL + 0.2), -0.075, 0.075, { bevel: 0.03 }, [circle(0.125, 12, 0, BALL + 0.2)]);
  take('ball', 'brass', 'eye');
  node('hook', undefined, [0, MID + 1.7, -1.1]);
  {
    const R = CORD + 0.07;
    across(
      b,
      [
        [CORD - 0.05, -0.2],
        [R, -0.2, 1],
        [R, 0.2, 1],
        [CORD - 0.05, 0.2],
      ],
      0,
      0,
      16,
    );
    b.hose(
      [
        [0, -R + 0.05, 0],
        [0, -0.42, 0.02],
        [0, -0.52, 0.17],
        [0, -0.7, 0.19],
        [0, -0.84, 0.0],
        [0, -0.7, -0.18],
      ],
      0.085,
      8,
      { steps: 14 },
    );
  }
  take('hook', 'steel', 'hook');
  node('gate', 'hook', [0, -0.42, -0.05], 'hook');
  b.block(
    [
      [0.055, 0.03, 0.05],
      [0.055, 0.03, -0.06],
      [0.055, -0.3, -0.08],
      [0.055, -0.3, -0.18],
    ].flatMap(([x, y, z]) => [
      [x, y, z],
      [-x, y, z],
    ]),
    { bevel: 0.02 },
  );
  take('gate', 'red', 'gate');
  const cord = new Tube(72, CORD, rubberSkin(), 8);
  cord.mesh.name = 'cord';
  parts.push({ node: 'all', mesh: cord.mesh, name: 'cord' });
  // ---- later: a little one who jumps the cord
  node('chum', undefined, [0, 0, 0]);
  const chum = sponge(new T.BoxGeometry(0.8, 0.84, 0.6, 3, 3, 3), { color: '#f2c531' }),
    eyes = new T.InstancedMesh(
      new T.SphereGeometry(0.1, 10, 8),
      new T.MeshStandardMaterial({ color: '#0b0a0c', roughness: 0.15 }),
      2,
    );
  both.forEach((s, k) => eyes.setMatrixAt(k, new T.Matrix4().setPosition(s * 0.17, 0.1, 0.29)));
  chum.add(eyes);
  chum.name = 'chum';
  {
    const q = chum.geometry.attributes.position,
      p = new T.Vector3();
    for (let k = 0; k < q.count; k++) {
      p.fromBufferAttribute(q, k);
      p.multiplyScalar(0.72 + 0.14 / p.length());
      q.setXYZ(k, p.x, p.y, p.z);
    }
    chum.geometry.computeVertexNormals();
  }
  parts.push({ node: 'chum', mesh: chum, name: 'chum' });
  const L = faces.L,
    R = faces.R,
    two = [L, R],
    face = {
      L,
      R,
      express: (...a) => two.forEach((f) => f.express(...a)),
      look: (...a) => two.forEach((f) => f.look(...a)),
      blink: (...a) => two.forEach((f) => f.blink(...a)),
      tick: (d) => two.forEach((f) => f.tick(d)),
      settle: () => two.forEach((f) => f.settle()),
    };
  for (const k of ['flash', 'glow', 'brow', 'reduce', 'fury'])
    Object.defineProperty(face, k, {
      get: () => L[k],
      set(v) {
        for (const f of two) f[k] = v;
      },
    });
  const scars = marks(nodes, parts);
  rub(parts);
  // goes out instead of flying when he bursts, see kit/burst.js
  for (const p of parts) if (['cord'].includes(p.name)) p.mesh.userData.stays = true;
  // The rubber cord snapped: its end lies over the edge between the two of them and points at whoever did it.
  stump({ nodes, parts }, { after: 'hook', parent: 'halfL', at: DRUM }, (b, take) => {
    const l = [
      [0, 0.2, -0.3],
      [-0.05, 0.36, 0.1],
      [-0.2, 0.42, 0.75],
      [-0.38, 0.36, 1.3],
      [-0.5, 0.05, 1.72],
    ];
    cable(b, l, 0.17);
    take('blue', 'cord end');
    strands(b, l, 0.17, { n: 6, long: 0.42 });
    take('yellow', 'frayed cord');
  });
  return {
    nodes,
    parts,
    face,
    cord,
    marks: scars,
    mounts: [{ node: 'hook', at: [0, -0.35, 0], r: 0.45 }],
    core: { node: 'halfL', at: [-CX, -0.2, D + 0.17], r: 1.2 },
    sockets: [{ fx: 'stars', node: 'all', live: 'dizzy', o: { at: [0, MID + 1.9, 0], r: 2.2, size: 0.42 } }],
  };
}
