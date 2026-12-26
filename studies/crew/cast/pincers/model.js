// The pincers: a fat barrel on its side with a face on its flat, on two short strong legs, between two giant gauntlets held open like
// brackets. In the gauntlets are his own hands, and they are very small.
// Mounts: the steel bayonet pin on the outer side of each wrist ring; both stand still beside him while his fingers are locked.
// Joints: body > arm > fore > mitt, body > thigh > shin > foot, body > key; glove > fingers, thumb (all but body and key with L or R: L is his
// left, +x); wallL, wallR, screws. Arms and legs hang along their -y; a hand has its fingers along +y, its thumb at -z, its palm to the middle.
import * as T from 'three';
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, key, many } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { sponge } from '../../kit/stuff.js';
import { marks } from './marks.js';
const { PI, cos, sin, abs } = Math,
  both = [-1, 1];
export const MID = 3.36,
  HIPS = [0.95, -1.28, 0],
  THIGH = 0.84,
  SHIN = 0.84,
  ANKLE = 0.52,
  FEET = [1.05, 0.1],
  SHOULDER = [2.12, 0.12, 0],
  UPPER = 1.55,
  FORE = 1.45,
  KNUCKLE = 1.32,
  FACE = 1.66;
const X = at(0, 0, 0, 0, PI / 2, 0),
  mirror = (l) =>
    l.flatMap(([x, y, z]) => [
      [x, y, z],
      [-x, y, z],
    ]),
  across = (b, l, y, z, n = 18, x = 0) => b.turned(l, n, { at: at(x, y, z, 0, 0, -PI / 2) });
const plank = (l) => {
  const g = [],
    paint = (w, h, d, x, y, z, c) => {
      const b = new T.BoxGeometry(w, h, d).toNonIndexed();
      b.translate(x, y, z);
      g.push([b, c]);
    };
  for (const a of l) paint(...a);
  let n = 0;
  for (const [b] of g) n += b.attributes.position.count;
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    C = new Float32Array(n * 3);
  let i = 0;
  for (const [b, c] of g) {
    P.set(b.attributes.position.array, i * 3);
    N.set(b.attributes.normal.array, i * 3);
    for (let k = 0; k < b.attributes.position.count; k++) C.set(c, (i + k) * 3);
    i += b.attributes.position.count;
  }
  const o = new T.BufferGeometry();
  o.setAttribute('position', new T.BufferAttribute(P, 3));
  o.setAttribute('normal', new T.BufferAttribute(N, 3));
  o.setAttribute('color', new T.BufferAttribute(C, 3));
  return o;
};

export function makeModel() {
  const b = new Board(),
    parts = [],
    nodes = [],
    take = (...a) => parts.push(b.take(...a)),
    node = (name, parent, p, shade = name) => nodes.push({ name, parent, at: p, shade });
  node('all', undefined, [0, 0, 0]);
  node('body', undefined, [0, MID, 0]);
  // ---- the barrel, and the face on its front flat
  const E = 1.46,
    C = 0.94,
    ring = (k) =>
      [
        [E, C],
        [C, E],
        [-C, E],
        [-E, C],
        [-E, -C],
        [-C, -E],
        [C, -E],
        [E, -C],
      ].map(([z, y]) => [-z * k, y * k]);
  b.plate(ring(1), -1.7, 1.7, { bevel: 0.13, at: X });
  take('body', 'red', 'barrel', { covered: (x, y, z) => z > E - 0.02 && abs(x) < 0.9 && abs(y) < 0.8 });
  b.plate(
    [
      [-1.09, -0.96],
      [-0.95, -1.09],
      [0.95, -1.09],
      [1.09, -0.96],
      [1.09, 0.96],
      [0.95, 1.09],
      [-0.95, 1.09],
      [-1.09, 0.96],
    ],
    E - 0.16,
    FACE,
    { bevel: 0.055 },
  );
  take('body', 'yellow', 'face plate');
  parts.push(
    ...many(
      [
        [-0.9, -0.88],
        [0.9, -0.88],
        [-0.9, 0.9],
        [0.9, 0.9],
      ],
      (p, i) => screw('body', { at: [...p, FACE], r: 0.095, spin: 0.5 + i * 1.3, n: 14 }),
    ),
  );
  const face = makeFace('walker', { node: 'body', size: 2.14, z: FACE });
  parts.push(...face.parts);
  // End caps and shoulder rings in blue; the hip cups under it.
  for (const s of both)
    b.turned(
      [
        [1.18, 1.62],
        [1.18, 1.78, 1],
        [1.06, 1.9, 1],
        [0.72, 1.94, 1],
        [0.66, 1.9],
        [0, 1.9],
      ],
      24,
      { at: at(0, 0, 0, 0, 0, (-s * PI) / 2) },
    );
  take('body', 'blue', 'end caps');
  for (const s of both) {
    b.turned(
      [
        [0.5, 0],
        [0.5, 0.05, 1],
        [0.42, 0.09, 1],
        [0.38, 0.06],
      ],
      18,
      { at: at(s * HIPS[0], -E - 0.02, 0, PI, 0, 0) },
    );
    b.turned(
      [
        [0.62, 0],
        [0.62, 0.04, 1],
        [0.5, 0.06, 1],
        [0, 0.06],
      ],
      20,
      { at: at(s * 1.89, SHOULDER[1], 0, 0, 0, (-s * PI) / 2) },
    );
  }
  take('body', 'black', 'cups');
  for (const s of both)
    for (const [y, z] of [
      [1.12, 1.24],
      [-1.12, 1.24],
      [1.12, -1.24],
      [-1.12, -1.24],
    ])
      parts.push(
        ...rivet('body', {
          at: [s * 1.45, y + 0.03, z + 0.03 * Math.sign(z)],
          out: [0, Math.sign(y), Math.sign(z)],
          r: 0.1,
          n: 8,
          gap: false,
        }),
      );
  const k = key('walker', { parent: 'body', at: [0, 0.1, -E], out: [0, 0, -1], size: 1.8 });
  nodes.push(k.node);
  parts.push(...k.parts);
  for (const s of both) {
    const n = s > 0 ? 'L' : 'R',
      [An, Fn, Mn, Gn, Kn, Dn] = ['arm', 'fore', 'mitt', 'glove', 'fingers', 'thumb'].map((x) => x + n);
    // ---- the arm: a ball, two thick blocks, a brass pin through the elbow
    node(An, 'body', [s * SHOULDER[0], SHOULDER[1], 0]);
    node(Fn, An, [0, -UPPER, 0]);
    node(Mn, Fn, [0, -FORE, 0]);
    b.turned(
      [
        [0.0001, -0.44],
        [0.28, -0.36],
        [0.43, -0.16],
        [0.46, 0.04],
        [0.38, 0.28],
        [0.0001, 0.46],
      ],
      16,
    );
    take(An, 'steel', 'shoulder ball', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    b.block(
      mirror([
        [0.3, -0.24, 0.3],
        [0.3, -0.24, -0.3],
        [0.385, -0.42, 0.385],
        [0.385, -0.42, -0.385],
        [0.385, -1.24, 0.385],
        [0.385, -1.24, -0.385],
        [0.28, -1.36, 0.28],
        [0.28, -1.36, -0.28],
      ]),
      { bevel: 0.05 },
    );
    across(
      b,
      [
        [0, -0.42],
        [0.33, -0.42, 1],
        [0.38, -0.37, 1],
        [0.38, 0.37, 1],
        [0.33, 0.42, 1],
        [0, 0.42],
      ],
      -UPPER,
      0,
      16,
    );
    take(An, 'blue', 'upper arm');
    for (const e of both)
      b.turned(
        [
          [0.19, 0],
          [0.19, 0.05, 1],
          [0.12, 0.1, 1],
          [0, 0.1],
        ],
        12,
        { at: at(e * 0.42, -UPPER, 0, 0, 0, (-e * PI) / 2) },
      );
    take(An, 'brass', 'elbow pin', {
      axis: [
        [0, -UPPER, 0],
        [1, 0, 0],
      ],
    });
    b.block(
      mirror([
        [0.32, -0.2, 0.3],
        [0.32, -0.2, -0.3],
        [0.43, -0.4, 0.43],
        [0.43, -0.4, -0.43],
        [0.43, -1.02, 0.43],
        [0.43, -1.02, -0.43],
        [0.36, -1.15, 0.36],
        [0.36, -1.15, -0.36],
      ]),
      { bevel: 0.05 },
    );
    take(Fn, 'blue', 'forearm');
    b.turned(
      [
        [0.0001, -0.34],
        [0.22, -0.28],
        [0.33, -0.1],
        [0.34, 0.06],
        [0.28, 0.24],
        [0.28, 0.4],
      ],
      14,
      { at: at(0, -FORE, 0) },
    );
    take(Fn, 'steel', 'wrist ball', {
      axis: [
        [0, -FORE, 0],
        [0, 1, 0],
      ],
    });
    // ---- his own hand: a mitten
    b.turned(
      [
        [0.24, 0.1],
        [0.3, 0.14, 1],
        [0.3, 0.26, 1],
        [0.24, 0.3],
      ],
      14,
    );
    b.block(
      [
        [0.1, 0.24, 0.24],
        [0.1, 0.24, -0.24],
        [0.15, 0.4, 0.34],
        [0.15, 0.4, -0.34],
        [0.15, 0.78, 0.32],
        [0.15, 0.78, -0.32],
        [0.1, 0.92, 0.2],
        [0.1, 0.92, -0.2],
      ].flatMap(([x, y, z]) => [
        [x, y, z],
        [-x, y, z],
      ]),
      { bevel: 0.05 },
    );
    b.block(
      [
        [0.1, 0.34, -0.26],
        [0.1, 0.56, -0.3],
        [0.1, 0.52, -0.62],
        [0.1, 0.72, -0.62],
        [0.1, 0.72, -0.5],
      ].flatMap(([x, y, z]) => [
        [x, y, z],
        [-x, y, z],
      ]),
      { bevel: 0.04 },
    );
    take(Mn, 'blue', 'mitten');
    // ---- the gauntlet: a cast block with a steel palm, four fingers on one hinge, one thumb
    node(Gn, undefined, [s * 3.7, 2.4, 0.9]);
    const O = (x, y, z) => [s * x, y, z];
    b.turned(
      [
        [0.4, -0.12],
        [0.58, -0.12, 1],
        [0.62, -0.06, 1],
        [0.62, 0.16, 1],
        [0.58, 0.22, 1],
        [0.4, 0.22],
      ],
      22,
    );
    take(Gn, 'brass', 'wrist ring', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [0.13, 0],
        [0.13, 0.2, 1],
        [0.09, 0.24, 1],
        [0.09, 0.4, 1],
        [0.2, 0.42, 1],
        [0.2, 0.52, 1],
        [0.14, 0.58, 1],
        [0, 0.58],
      ],
      12,
      { at: at(s * 0.58, 0.05, 0, 0, 0, (-s * PI) / 2) },
    );
    take(Gn, 'steel', 'bayonet pin', {
      axis: [
        [0, 0.05, 0],
        [1, 0, 0],
      ],
    });
    b.block(
      [
        O(0.48, 0.16, 0.5),
        O(0.48, 0.16, -0.5),
        O(-0.4, 0.16, 0.5),
        O(-0.4, 0.16, -0.5),
        O(0.66, 0.5, 1.0),
        O(0.66, 0.5, -1.0),
        O(-0.5, 0.5, 1.08),
        O(-0.5, 0.5, -1.08),
        O(0.66, 1.18, 1.0),
        O(0.66, 1.18, -1.0),
        O(-0.5, 1.3, 1.08),
        O(-0.5, 1.3, -1.08),
        O(0.5, KNUCKLE, 0.94),
        O(0.5, KNUCKLE, -0.94),
        O(-0.4, KNUCKLE, 1.0),
        O(-0.4, KNUCKLE, -1.0),
      ],
      { bevel: 0.07 },
    );
    take(Gn, 'red', 'gauntlet');
    b.box(s * -0.51, 0.86, 0, 0.12, 0.74, 1.7, { bevel: 0.045 });
    take(Gn, 'steel', 'palm plate');
    for (const z of [-0.7, 0.7])
      parts.push(...rivet(Gn, { at: O(0.66, 0.86, z), out: [s, 0, 0], r: 0.1, n: 8, gap: false }));
    // Knuckles: steel rod, red fingers bent a little to the palm.
    node(Kn, Gn, [0, KNUCKLE + 0.1, 0], Gn);
    b.turned(
      [
        [0.0, -1.08],
        [0.12, -1.08, 1],
        [0.16, -1.04, 1],
        [0.16, 1.04, 1],
        [0.12, 1.08, 1],
        [0, 1.08],
      ],
      12,
      { at: at(0, 0, 0, PI / 2, 0, 0) },
    );
    take(Kn, 'steel', 'knuckle rod', {
      axis: [
        [0, 0, 0],
        [0, 0, 1],
      ],
    });
    for (let i = 0; i < 4; i++) {
      const z = -0.81 + i * 0.54,
        l = [1.0, 1.14, 1.14, 0.98][i],
        w = 0.215;
      b.block(
        [
          [0.3, -0.12],
          [-0.28, -0.12],
          [0.34, 0.08],
          [0.32, 0.6],
          [-0.26, 0.6],
          [0.14, l],
          [-0.02, l + 0.05],
          [-0.42, l],
          [-0.44, l - 0.14],
        ].flatMap(([x, y]) => [
          [s * x, y, z + w],
          [s * x, y, z - w],
        ]),
        { bevel: 0.05 },
      );
    }
    take(Kn, 'red', 'fingers');
    node(Dn, Gn, [s * -0.18, 0.5, -1.02], Gn);
    b.block(
      [
        [0.26, -0.22, 0.12],
        [-0.26, -0.22, 0.12],
        [0.26, 0.26, 0.12],
        [-0.26, 0.26, 0.12],
        [0.25, 0.02, -0.42],
        [-0.27, 0.02, -0.42],
        [0.25, 0.5, -0.36],
        [-0.27, 0.5, -0.36],
        [0.1, 0.78, -0.42],
        [-0.32, 0.78, -0.42],
        [0.1, 0.72, -0.2],
        [-0.32, 0.72, -0.2],
      ].map(([x, y, z]) => [s * x, y, z]),
      { bevel: 0.055 },
    );
    take(Dn, 'red', 'thumb');
    // ---- the leg
    const [Tn, Sn, Pn] = ['thigh', 'shin', 'foot'].map((x) => x + n);
    node(Tn, 'body', [s * HIPS[0], HIPS[1], HIPS[2]]);
    node(Sn, Tn, [0, -THIGH, 0]);
    node(Pn, Sn, [0, -SHIN, 0]);
    b.turned(
      [
        [0.0001, -0.36],
        [0.24, -0.3],
        [0.35, -0.16],
        [0.38, 0],
        [0.32, 0.18],
        [0.0001, 0.3],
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
        [0.32, -0.16, 0.32],
        [0.32, -0.16, -0.32],
        [0.43, -0.3, 0.42],
        [0.43, -0.3, -0.42],
        [0.43, -0.7, 0.42],
        [0.43, -0.7, -0.42],
        [0.32, -0.88, 0.3],
        [0.32, -0.88, -0.3],
      ]),
      { bevel: 0.05 },
    );
    across(
      b,
      [
        [0, -0.46],
        [0.3, -0.46, 1],
        [0.34, -0.42, 1],
        [0.34, 0.42, 1],
        [0.3, 0.46, 1],
        [0, 0.46],
      ],
      -THIGH,
      0,
      16,
    );
    take(Tn, 'blue', 'thigh');
    for (const e of both)
      b.turned(
        [
          [0.18, 0],
          [0.18, 0.05, 1],
          [0.12, 0.09, 1],
          [0, 0.09],
        ],
        12,
        { at: at(e * 0.46, -THIGH, 0, 0, 0, (-e * PI) / 2) },
      );
    take(Tn, 'brass', 'knee pin', {
      axis: [
        [0, -THIGH, 0],
        [1, 0, 0],
      ],
    });
    b.block(
      mirror([
        [0.32, -0.08, 0.28],
        [0.32, -0.08, -0.28],
        [0.43, -0.22, 0.42],
        [0.43, -0.22, -0.42],
        [0.43, -0.62, 0.42],
        [0.43, -0.62, -0.42],
        [0.3, -0.73, 0.3],
        [0.3, -0.73, -0.3],
      ]),
      { bevel: 0.05 },
    );
    take(Sn, 'blue', 'shin');
    b.turned(
      [
        [0.0001, -0.26],
        [0.2, -0.2],
        [0.28, 0],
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
        [0.65, Y + 0.12, 0.74],
        [0.45, Y + 0.12, 1.02],
        [0.65, Y + 0.12, -0.66],
        [0.46, Y + 0.12, -0.84],
        [0.65, Y + 0.34, 0.7],
        [0.45, Y + 0.32, 0.98],
        [0.65, Y + 0.36, -0.64],
        [0.46, Y + 0.36, -0.8],
        [0.4, Y + 0.6, 0.36],
        [0.4, Y + 0.6, -0.44],
      ]),
      { bevel: 0.055 },
    );
    b.turned(
      [
        [0.4, Y + 0.5],
        [0.38, Y + 0.62, 1],
        [0.33, Y + 0.64, 1],
        [0.26, Y + 0.6, 0.6],
      ],
      16,
    );
    take(Pn, 'blue', 'boot');
    b.plate(
      [
        [-0.65, -0.68],
        [-0.46, -0.86],
        [0.46, -0.86],
        [0.65, -0.68],
        [0.65, 0.76],
        [0.45, 1.04],
        [-0.45, 1.04],
        [-0.65, 0.76],
      ].map(([x, z]) => [x * 0.98, -z * 0.98]),
      0,
      0.13,
      { bevel: 0.03, at: at(0, Y, 0, -PI / 2, 0, 0) },
    );
    take(Pn, 'black', 'sole');
  }
  // ---- what he holds together once he is a friend: two halves of a hut wall, a steel strap, and the screws the little ones put in
  const wood = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    A = [0.62, 0.4, 0.2],
    B = [0.52, 0.32, 0.15],
    G = [0.05, 0.14, 0.42],
    own = (n, g, name, m = wood) => {
      const x = new T.Mesh(g, m);
      x.name = name;
      x.castShadow = x.receiveShadow = true;
      x.frustumCulled = false;
      x.visible = false;
      parts.push({ node: n, mesh: x, name });
      return x;
    };
  const helps = both.map((s) => {
    const n = s > 0 ? 'wallL' : 'wallR';
    node(n, undefined, [0, 0, 0]);
    return own(
      n,
      plank(
        [0, 1, 2]
          .map((i) => [
            0.42,
            [1.7, 1.86, 1.74][s > 0 ? i : 2 - i],
            0.16,
            s * (0.23 + i * 0.45),
            [0.85, 0.93, 0.87][s > 0 ? i : 2 - i],
            0,
            i % 2 ? A : B,
          ])
          .concat([
            [1.36, 0.24, 0.12, s * 0.68, 1.3, -0.12, G],
            [1.36, 0.24, 0.12, s * 0.68, 0.45, -0.12, G],
          ]),
      ),
      n,
    );
  });
  node('strap', undefined, [0, 0, 0]);
  helps.push(
    own(
      'strap',
      plank([
        [0.9, 0.2, 0.07, 0, 1.3, 0.12, [0.03, 0.09, 0.36]],
        [0.9, 0.2, 0.07, 0, 0.45, 0.12, [0.03, 0.09, 0.36]],
      ]),
      'straps',
    ),
  );
  const bolts = [];
  for (let i = 0; i < 4; i++) {
    const n = 'bolt' + i;
    node(n, undefined, [0, 0, 0]);
    const g = new T.CylinderGeometry(0.12, 0.12, 0.1, 6);
    g.rotateX(PI / 2);
    bolts.push(own(n, g, n, new T.MeshStandardMaterial({ color: '#c79a4c', metalness: 1, roughness: 0.3 })));
  }
  // The little one who turns the screws.
  node('chum', undefined, [0, 0, 0]);
  {
    const m = sponge(new T.BoxGeometry(0.8, 0.84, 0.6, 3, 3, 3), { color: '#f2c531' }),
      e = new T.InstancedMesh(
        new T.SphereGeometry(0.1, 10, 8),
        new T.MeshStandardMaterial({ color: '#0b0a0c', roughness: 0.15 }),
        2,
      ),
      q = m.geometry.attributes.position,
      p = new T.Vector3();
    both.forEach((s, k) => e.setMatrixAt(k, new T.Matrix4().setPosition(s * 0.17, 0.1, 0.29)));
    m.add(e);
    for (let k = 0; k < q.count; k++) {
      p.fromBufferAttribute(q, k);
      p.multiplyScalar(0.72 + 0.14 / p.length());
      q.setXYZ(k, p.x, p.y, p.z);
    }
    m.geometry.computeVertexNormals();
    m.name = 'chum';
    m.visible = false;
    parts.push({ node: 'chum', mesh: m, name: 'chum' });
    helps.push(m);
  }
  const scars = marks(nodes, parts),
    WEAR = { red: 0.98, blue: 0.82, yellow: 0.9 };
  for (const p of parts)
    if (WEAR[p.kind]) {
      const e = p.geometry.attributes.edge;
      for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * WEAR[p.kind]);
    }
  return {
    nodes,
    parts,
    face,
    helps,
    bolts,
    marks: scars,
    mounts: both.map((s) => ({ node: s > 0 ? 'gloveL' : 'gloveR', at: [s * 0.95, 0.05, 0], r: 0.45 })),
    core: { node: 'body', at: [0, 0, FACE], r: 1.25 },
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 1.9, 0], r: 2.1, size: 0.42 } }],
  };
}
void cos;
void sin;
