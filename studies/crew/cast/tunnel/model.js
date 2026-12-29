// Tunnel: a giant round cutter wheel that turns round his big still face, on blue treads, with a short armored drum
// behind it.
// Joints: all > spin (the axis of the wheel: when the wheel is stuck he turns round it) > cart (frame, treads) > drum
// (nods on two pins)
//   > hub (slides out on the push ram; the face) > wheel > blade0..5 (petals, hinged round the hub), cut0..5 (roller
//     cutters on their axles).
// How to disarm him: the rollers and blades are held by two brass clamps on the rim (`mounts`). While the wheel is
// stuck they stand still at 4 and 8 o'clock.
import * as T from 'three';
import { Board, at, circle, cog } from '../../../bullies-v2/kit/solid.js';
import { screw, bolt, rivet, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { Tread, Tube, goo } from '../../kit/stuff.js';
import { marks } from './marks.js';
const { sin, cos, PI } = Math,
  both = [-1, 1],
  six = [0, 1, 2, 3, 4, 5];
// Height and place of the wheel, its radius with the bits, pins of the drum [y, z], how far the hub stands out at rest.
export const AXLE = 5.35,
  WZ = 2.3,
  RIM = 4.78,
  PINS = [2.0, -1.4],
  HINGE = 2.35;
const PETAL = 2.12;
export const LIFT = 0.45,
  OUT = 3.4,
  TRACK = 2.15,
  BELT = {
    wheels: [
      [0.32, 1.1, 0.92],
      [-3.0, 1.1, 0.92],
    ],
    width: 1.65,
    link: 0.42,
    thick: 0.13,
  };
export const spoke = (k) => (k * PI) / 3,
  petal = (k) => ((k + 0.5) * PI) / 3; // angles from upright, clockwise seen from the front
const lying = (x, y, z, back) => at(x, y, z, back ? -PI / 2 : PI / 2, 0, 0),
  roundZ = (x, y) => ({
    axis: [
      [x, y, 0],
      [0, 0, 1],
    ],
  }),
  roundY = {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  },
  roundX = (y, z) => ({
    axis: [
      [0, y, z],
      [1, 0, 0],
    ],
  });
const polar = (r, a) => [r * sin(a), r * cos(a)],
  arc = (r, a0, a1, n, x = 0, y = 0) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / n;
      return [x + r * sin(a), y + r * cos(a)];
    });

export function makeModel() {
  const nodes = [
      { name: 'all', at: [0, 0, 0] },
      { name: 'spin', parent: 'all', at: [0, AXLE, WZ] },
      { name: 'cart', parent: 'spin', at: [0, -AXLE, -WZ] },
      { name: 'drum', parent: 'cart', at: [0, ...PINS] },
      { name: 'hub', parent: 'drum', at: [0, AXLE - PINS[0], WZ - PINS[1]] },
      { name: 'wheel', parent: 'hub', at: [0, 0, 0] },
    ],
    parts = [],
    b = new Board(),
    take = (...a) => parts.push(b.take(...a));
  const treads = cart(b, nodes, parts, take);
  drum(b, nodes, parts, take);
  const face = hub(b, parts, take);
  wheel(b, parts, take);
  six.forEach((k) => {
    blade(b, nodes, take, k);
    cutter(b, nodes, take, k);
  });
  for (const p of parts)
    if (!p.mesh) {
      const e = p.geometry.attributes.edge;
      for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (p.name === 'roller' ? 1.7 : 0.86));
    }
  parts.push(...face.parts);
  const mill = millrace(b, nodes, parts);
  return {
    nodes,
    parts,
    face,
    treads,
    mill,
    marks: marks(nodes, parts),
    // One clamp holds the rollers, the other every second petal.
    mounts: [2, 4].map((k, i) => ({
      node: 'wheel',
      at: [...polar(4.26, spoke(k)), 0.6],
      r: 0.8,
      tool: i ? ['blade1', 'blade3', 'blade5'] : six.map((n) => 'cut' + n),
    })),
    core: { node: 'hub', at: [0, 0, 0.62], r: 1.6 },
    sockets: [
      {
        fx: 'swish',
        node: 'wheel',
        live: 'spin',
        o: { r: 4.7, r0: 3.3, teeth: 6, thick: 0.8, axis: [0, 0, 1], at: [0, 0, 0.3], ghost: 0 },
      },
      { fx: 'grind', node: 'hub', live: 'grind', o: { at: [0, -RIM, 0.2], dir: [-1, 0.35, 0.3], speed: 8 } },
      { fx: 'steam', node: 'drum', live: 'steam', o: { at: [0, 6.2, -0.6], dir: [0, 1, -0.2], r: 0.35 } },
      { fx: 'stars', node: 'hub', live: 'dizzy', o: { at: [0, 5.6, 0], r: 2.2, size: 0.55, n: 5 } },
    ],
  };
}

// For Helps only: the race of the mill, a wooden gutter on two trestles at his left, and the water that falls out of it
// on his petals.
export const LIP = [2.72, 10.62, 4.75]; // where the water leaves the gutter
function millrace(b, nodes, parts) {
  nodes.push({ name: 'mill', parent: 'all', at: [0, 0, 0] });
  const [X, Y, Z] = LIP,
    wood = new T.MeshStandardMaterial({ color: '#8a5a30', roughness: 0.85 }),
    slope = 0.05,
    up = (x) => Y + (x - X) * slope;
  const plank = (x0, x1, z0, z1, y0, y1) =>
    b.block(
      [x0, x1].flatMap((x) => [z0, z1].flatMap((z) => [y0, y1].map((y) => [x, up(x) + y, z]))),
      { bevel: 0.03 },
    );
  plank(X, 9.6, Z - 0.5, Z + 0.5, -0.3, -0.14);
  for (const s of both) plank(X - 0.1, 9.6, Z + s * 0.56 - 0.07, Z + s * 0.56 + 0.07, -0.34, 0.26);
  for (const x of [6.3, 9.0]) {
    for (const s of both)
      b.block(
        [
          [x - 0.13, 0, Z + s * 1.05 - 0.13],
          [x + 0.13, 0, Z + s * 1.05 - 0.13],
          [x - 0.13, 0, Z + s * 1.05 + 0.13],
          [x + 0.13, 0, Z + s * 1.05 + 0.13],
          [x - 0.13, up(x) - 0.2, Z + s * 0.45 - 0.13],
          [x + 0.13, up(x) - 0.2, Z + s * 0.45 - 0.13],
          [x - 0.13, up(x) - 0.2, Z + s * 0.45 + 0.13],
          [x + 0.13, up(x) - 0.2, Z + s * 0.45 + 0.13],
        ],
        { bevel: 0.03 },
      );
    for (const y of [3.2, 7.2]) b.box(x, y, Z, 0.18, 0.24, 2.1 - y * 0.085, { bevel: 0.03 });
  }
  const race = new T.Mesh(b.take('mill', 'black').geometry, wood),
    blue = goo({ color: '#58b8ea', glow: 0.1 }),
    water = new Tube(34, 0.3, blue, 10),
    pool = new T.Mesh(new T.SphereGeometry(1, 28, 8, 0, 2 * PI, 0, PI / 2), blue),
    drops = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), blue, 30);
  for (const [mesh, name] of [
    [race, 'race'],
    [water.mesh, 'water'],
    [pool, 'pool'],
    [drops, 'splashes'],
  ]) {
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.userData.stays = true;
    parts.push({ node: 'mill', mesh, name });
  }
  return { race, water, pool, drops };
}

function cart(b, nodes, parts, take) {
  const treads = both.map((s) => {
    const t = new Tread({ ...BELT, x: s * TRACK });
    parts.push({ node: 'cart', mesh: t.mesh, name: 'tread' });
    return t;
  });
  // Between the belts a low black frame; two blue cheeks carry the pins of the drum.
  b.block(
    [
      [-1.35, 0.6, 0.95],
      [1.35, 0.6, 0.95],
      [-1.35, 1.35, 0.8],
      [1.35, 1.35, 0.8],
      [-1.35, 0.6, -3.3],
      [1.35, 0.6, -3.3],
      [-1.35, 1.4, -3.2],
      [1.35, 1.4, -3.2],
    ],
    { bevel: 0.07 },
  );
  for (const s of both) b.box(s * TRACK, 1.1, -1.34, 1.36, 1.62, 2.7, { bevel: 0.05 });
  take('cart', 'black', 'frame');
  for (const s of both) {
    b.plate(
      [
        [-1.4, 1.2],
        [-0.6, 1.2],
        [-0.42, 2.15],
        ...arc(0.48, PI / 2 - 0.3, -PI / 2 + 0.3, 8, 0, PINS[0]).map(([x, y]) => [x, y + 0.0]),
        [0.42, 2.15],
        [0.6, 1.2],
        [1.4, 1.2],
        [1.4, 0.9],
        [-1.4, 0.9],
      ]
        .slice(0)
        .filter((_, i) => i !== 2 && i !== 12)
        .map(([x, y]) => [x - PINS[1], y]),
      s > 0 ? 1.0 : -1.32,
      s > 0 ? 1.32 : -1.0,
      { at: at(0, 0, 0, 0, -PI / 2, 0).multiply(at(0, 0, 0)), bevel: 0.05 },
    );
    // Side armor over the belt's inside, with the wheels showing at both ends.
    b.block(
      [
        [-0.5, 0.5],
        [-2.2, 0.5],
        [-2.45, 1.1],
        [-2.2, 1.7],
        [-0.5, 1.7],
        [-0.25, 1.1],
      ].flatMap(([z, y]) => [
        [s * (TRACK + 0.66), y, z],
        [s * (TRACK + 0.92), y + (y > 1.2 ? -0.1 : y < 1 ? 0.1 : 0), z * 0.92 - 0.1],
      ]),
      { bevel: 0.035 },
    );
  }
  take('cart', 'blue', 'side frames');
  for (const s of both) b.box(s * (TRACK + 0.18), 2.32, -1.55, 1.45, 0.12, 3.2, { bevel: 0.04 });
  for (const s of both) for (const z of [-0.35, -2.75]) b.box(s * 1.2, 1.75, z, 0.2, 1.1, 0.4, { bevel: 0.03 });
  for (const s of both) for (const z of [-0.35, -2.75]) b.box(s * 1.42, 2.3, z, 0.5, 0.14, 0.4, { bevel: 0.03 });
  take('cart', 'red', 'fenders');
  // Wheels inside the belts: a toothed one in front, a plain one behind. They turn as far as the belt runs.
  both.forEach((s, i) =>
    BELT.wheels.forEach(([z, y, r], j) => {
      const n = `roll${i}${j}`;
      nodes.push({ name: n, parent: 'cart', at: [s * TRACK, y, z], shade: n });
      b.plate(
        cog(10, r * 0.82, r * 0.98, 0.62, 0.4),
        -0.78,
        0.78,
        { at: at(0, 0, 0, 0, PI / 2, 0), bevel: 0.03, bareSides: true },
        j ? [] : [],
      );
      for (const e of both) {
        b.turned(
          [
            [0.42, 0.76],
            [0.42, 0.86, 1],
            [0.36, 0.9, 1],
            [0.16, 0.91],
            [0.14, 1.0, 1],
            [0, 1.01],
          ],
          18,
          { at: at(0, 0, 0, 0, 0, (-e * PI) / 2) },
        );
        if (e === s)
          for (let k = 0; k < 5; k++) {
            const a = (k * 2 * PI) / 5;
            b.turned(
              [
                [0.07, 0.7],
                [0.07, 0.84, 1],
                [0, 0.85],
              ],
              6,
              { at: at(0, 0.56 * cos(a), 0.56 * sin(a), 0, 0, (-e * PI) / 2) },
            );
          }
      }
      take(n, j ? 'steel' : 'brass', 'sprocket', roundX(0, 0));
    }),
  );
  for (const s of both)
    for (const z of [-0.8, -1.9])
      parts.push(...bolt('cart', { at: [s * (TRACK + 0.92), 1.1, z], out: [s, 0, 0], r: 0.17, gap: false }));
  return treads;
}

function drum(b, nodes, parts, take) {
  const y = AXLE - PINS[0],
    z = -PINS[1],
    o = lying(0, y, z); // `o` turns a lathe so that its height is z in the room
  // Shell of three bands with proud ribs, a thick lip in front, a dished end behind.
  b.turned(
    [
      [1.5, -3.55],
      [2.2, -3.5, 1],
      [2.3, -3.42],
      [2.72, -3.3, 1],
      [2.98, -3.0, 1],
      [3.0, -2.62, 1],
      [3.2, -2.56, 1],
      [3.2, -2.16, 1],
      [3.0, -2.1, 1],
      [3.0, -1.32, 1],
      [3.2, -1.26, 1],
      [3.2, -0.86, 1],
      [3.0, -0.8, 1],
      [3.0, 0.1, 1],
      [3.24, 0.18, 1],
      [3.24, 0.95, 1],
      [3.14, 1.06, 1],
      [2.76, 1.06, 1],
      [2.72, 0.95],
      [2.72, 0.55],
    ],
    48,
    { at: o },
  );
  take('drum', 'red', 'shell');
  // Armor slabs between the ribs.
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * (PI / 4);
    for (const [z0, z1] of [
      [-2.02, -1.4],
      [-0.72, 0.02],
    ])
      b.box(0, 3.02, z + (z0 + z1) / 2, 1.55, 0.2, z1 - z0, { at: at(0, y, 0, 0, 0, -a), bevel: 0.045 });
  }
  take('drum', 'blue', 'armor');
  b.turned(
    [
      [2.74, 0.5],
      [1.55, 0.5],
    ],
    40,
    { at: o },
  );
  b.turned(
    [
      [1.6, 0.4],
      [1.6, 0.82, 1],
      [1.5, 0.9, 1],
      [1.36, 0.9, 1],
      [1.33, 0.8],
    ],
    36,
    { at: o },
  );
  for (const s of both)
    b.turned(
      [
        [0.36, 0.45],
        [0.36, 0.7, 1],
        [0.24, 0.72, 1],
      ],
      16,
      { at: lying(s * 2.1, y, z) },
    );
  for (const s of both)
    b.turned(
      [
        [0, -0.5],
        [0.5, -0.5, 1],
        [0.5, 0.5, 1],
        [0, 0.5],
      ],
      20,
      { at: at(s * 0.52, 0, 0, 0, 0, PI / 2) },
    );
  b.box(0, 0.42, 0, 1.9, 0.6, 0.8, { bevel: 0.05 });
  take('drum', 'black', 'glands and pins');
  b.turned(
    [
      [2.3, -3.46],
      [2.3, -3.58, 1],
      [2.12, -3.62, 1],
      [2.05, -3.52],
    ].reverse(),
    40,
    { at: o },
  );
  b.turned(
    [
      [1.5, -3.5],
      [1.5, -3.62, 1],
      [1.4, -3.68, 1],
      [0, -3.7],
    ].reverse(),
    32,
    { at: o },
  );
  take('drum', 'steel', 'end ring', roundZ(0, y));
  for (const s of both)
    b.turned(
      [
        [0.3, -1.42],
        [0.3, -1.36, 1],
        [0.24, -1.34, 1],
        [0, -1.34],
      ],
      14,
      { at: at(0, 0, 0, 0, 0, (-s * PI) / 2) },
    );
  take('drum', 'brass', 'pin caps', roundX(0, 0));
  for (let k = 0; k < 12; k++) {
    const a = (k + 0.5) * (PI / 6),
      [px, py] = polar(3.24, a);
    parts.push(
      ...rivet('drum', {
        at: [px, y + py, z + 0.56],
        out: [sin(a), cos(a), 0],
        r: 0.12,
        n: 10,
        gap: false,
        kind: 'brass',
      }),
    );
  }
  for (let k = 0; k < 6; k++) {
    const [px, py] = polar(1.78, k * (PI / 3) + 0.5);
    parts.push(...bolt('drum', { at: [px, y + py, z - 3.52], out: [0, 0, -1], r: 0.15, spin: k, gap: false }));
  }
  // A steam cap on top.
  b.turned(
    [
      [0.34, 3.0],
      [0.34, 3.34, 1],
      [0.46, 3.38, 1],
      [0.46, 3.5, 1],
      [0.3, 3.56, 1],
      [0.3, 3.42],
    ],
    18,
    { at: at(0, y, z - 0.6 - 0.4) },
  );
  take('drum', 'brass', 'cap', {
    axis: [
      [0, 0, z - 1],
      [0, 1, 0],
    ],
  });
  const k = key('walker', { parent: 'drum', at: [0, y, z - 3.7], out: [0, 0, -1], size: 3.0 });
  nodes.push(k.node);
  parts.push(...k.parts);
}

function hub(b, parts, take) {
  // Push ram: one thick chrome piston and two guide rods, long enough to stay in their glands.
  b.turned(
    [
      [1.3, -4.2],
      [1.3, -0.5],
    ],
    32,
    { at: lying(0, 0, 0) },
  );
  for (const s of both)
    b.turned(
      [
        [0.22, -3.4],
        [0.22, -0.4],
      ],
      12,
      { at: lying(s * 2.1, 0, 0) },
    );
  take('hub', 'chrome', 'push ram', roundZ(0, 0));
  b.turned(
    [
      [0, -0.72],
      [2.35, -0.72, 1],
      [2.42, -0.66, 1],
      [2.42, -0.46, 1],
      [2.0, -0.44],
      [2.0, 0.2],
    ],
    36,
    { at: lying(0, 0, 0) },
  );
  take('hub', 'black', 'bearing plate');
  const cut = (w, c) => [
    [-w + c, -w],
    [w - c, -w],
    [w, -w + c],
    [w, w - c],
    [w - c, w],
    [-w + c, w],
    [-w, w - c],
    [-w, -w + c],
  ];
  b.plate(cut(1.8, 0.6), -0.2, 0.42, { bevel: 0.07 });
  take('hub', 'red', 'face block');
  b.plate(cut(1.69, 0.48), 0.38, 0.62, { bevel: 0.05, band: 0.07 });
  take('hub', 'yellow', 'face plate');
  [
    [-1.36, 1.38],
    [1.36, 1.38],
    [-1.36, -1.38],
    [1.36, -1.38],
  ].forEach(([x, y], i) => parts.push(...screw('hub', { at: [x, y, 0.62], r: 0.115, spin: i * 1.4 + 0.3, n: 14 })));
  return makeFace('walker', { node: 'hub', size: 3.16, z: 0.62 });
}

function wheel(b, parts, take) {
  // Inner ring round the hub, six spokes, the rim.
  b.plate(circle(2.5, 36), -0.4, 0.3, { bevel: 0.06, bareSides: true }, [circle(2.15, 30)]);
  b.plate(circle(4.62, 48), -0.45, 0.36, { bevel: 0.07 }, [circle(4.2, 48)]);
  for (const k of six) {
    const o = { at: at(0, 0, 0, 0, 0, -spoke(k)) };
    b.block(
      [
        [0.46, 2.4],
        [0.38, 4.3],
      ].flatMap(([w, r]) =>
        both.flatMap((e) => [
          [e * w, r, -0.34],
          [e * w, r, 0.02],
          [e * (w - 0.12), r, 0.14],
        ]),
      ),
      { ...o, bevel: 0.05 },
    );
    for (const r of [2.62, 4.14]) b.box(0, r, 0.3, 0.62, 0.24, 0.72, { ...o, bevel: 0.045 });
    for (const e of both) {
      const q = petal(k);
      b.box(e * 0.42, HINGE, LIFT - 0.12, 0.2, 0.34, 0.36, { at: at(0, 0, 0, 0, 0, -q), bevel: 0.03 });
    }
  }
  for (const k of six) {
    const q = petal(k);
    b.box(0, 4.42, 0.02, 0.66, 0.56, 0.86, { at: at(0, 0, 0, 0, 0, -q), bevel: 0.05 });
  }
  take('wheel', 'blue', 'wheel');
  // On two of the spokes the big clamps with their handles: the only brass on the rim.
  for (const k of [2, 4]) {
    const o = (z) => ({ at: at(0, 0, 0, 0, 0, -spoke(k)), ...z });
    b.box(0, 4.32, 0.06, 0.95, 0.72, 1.0, o({ bevel: 0.06 }));
    b.turned(
      [
        [0.32, 0.5],
        [0.32, 0.66, 1],
        [0.22, 0.7, 1],
        [0.2, 0.86, 1],
        [0, 0.88],
      ],
      16,
      {
        at: o()
          .at.clone()
          .multiply(lying(0, 4.26, 0)),
      },
    );
    b.plate(
      [
        [-0.7, 0.2],
        [-0.76, 0.0],
        [-0.7, -0.2],
        [-0.3, -0.15],
        [0.3, -0.15],
        [0.7, -0.2],
        [0.76, 0],
        [0.7, 0.2],
        [0.3, 0.15],
        [-0.3, 0.15],
      ].map(([x, y]) => [x, y + 4.26]),
      0.74,
      0.88,
      o({ bevel: 0.03 }),
    );
  }
  take('wheel', 'brass', 'clamps', roundZ(0, 0));
  // Steel bits round the outside.
  for (let i = 0; i < 18; i++)
    if (i % 3) {
      const a = (i * PI) / 9;
      b.block(
        [
          [-0.24, 4.58, -0.26],
          [-0.24, 4.58, 0.26],
          [0.2, 4.58, -0.26],
          [0.2, 4.58, 0.26],
          [0.2, RIM, -0.2],
          [0.2, RIM, 0.2],
          [0.04, RIM, -0.2],
          [0.04, RIM, 0.2],
        ],
        { at: at(0, 0, 0, 0, 0, -a), bevel: 0.025 },
      );
    }
  for (const k of six)
    b.turned(
      [
        [0.13, 2.55],
        [0.13, 4.2],
      ],
      8,
      { at: at(0, 0, 0.5, 0, 0, -spoke(k)) },
    );
  take('wheel', 'steel', 'bits', roundZ(0, 0));
}

// A petal: a red blade on a hinge at the hub, steel along its cutting edge, a rib down its back.
function blade(b, nodes, take, k) {
  const a = petal(k),
    n = 'blade' + k,
    line = [
      [-0.3, -0.12],
      [0.3, -0.12],
      [0.62, 0.45],
      [1.05, 1.17],
      [0.86, 1.7],
      [0.3, PETAL],
      [-0.3, PETAL],
      [-0.98, 1.55],
      [-0.98, 1.0],
      [-0.62, 0.45],
    ];
  nodes.push({ name: n, parent: 'wheel', at: [...polar(HINGE, a), LIFT], turn: [0, 0, -a], shade: n });
  b.plate(line, -0.1, 0.1, { bevel: 0.05 });
  b.block(
    [
      [-0.16, 0.1, 0.08],
      [0.16, 0.1, 0.08],
      [-0.1, 0.14, 0.26],
      [0.1, 0.14, 0.26],
      [-0.1, 1.4, 0.08],
      [0.1, 1.4, 0.08],
      [-0.06, 1.15, 0.2],
      [0.06, 1.15, 0.2],
    ],
    { bevel: 0.03 },
  );
  b.turned(
    [
      [0, -0.31],
      [0.17, -0.31, 1],
      [0.17, 0.31, 1],
      [0, 0.31],
    ],
    12,
    { at: at(0, 0, 0, 0, 0, PI / 2) },
  );
  take(n, 'red', 'blade');
  // The edge: a ground strip that stands out all round the outer half.
  const out = [
    [0.5, 0.5],
    [1.19, 1.14],
    [0.98, 1.8],
    [0.36, PETAL + 0.12],
    [-0.36, PETAL + 0.12],
    [-1.12, 1.63],
    [-1.12, 0.94],
    [-0.5, 0.5],
  ];
  b.plate(out, -0.065, 0.065, { bevel: 0.03 });
  for (const e of both)
    b.turned(
      [
        [0.1, -0.12],
        [0.1, 0.12, 1],
        [0, 0.13],
      ],
      8,
      { at: at(e * 0.56, 0, 0, 0, 0, (-e * PI) / 2) },
    );
  take(n, 'steel', 'edge');
}
// A roller cutter: a small dark steel barrel with two rings of studs. The face is the loudest thing on the wheel.
function cutter(b, nodes, take, k) {
  const a = spoke(k),
    n = 'cut' + k;
  nodes.push({ name: n, parent: 'wheel', at: [...polar(OUT - 0.02, a), 0.5], turn: [0, 0, -a], shade: n });
  b.turned(
    [
      [0, -0.48],
      [0.24, -0.46],
      [0.32, -0.43, 1],
      [0.36, -0.38, 1],
      [0.36, 0.38, 1],
      [0.32, 0.43, 1],
      [0.24, 0.46],
      [0, 0.48],
    ],
    18,
  );
  for (const [y, o] of [
    [-0.2, 0],
    [0.2, 0.5],
  ])
    for (let i = 0; i < 6; i++) {
      const q = ((i + o) * 2 * PI) / 6;
      b.turned(
        [
          [0.11, -0.02],
          [0.09, 0.07, 1],
          [0, 0.1],
        ],
        6,
        { at: at(0, y, 0, 0, q, 0).multiply(at(0, 0, 0.36, PI / 2, 0, 0)) },
      );
    }
  take(n, 'black', 'roller');
  for (const e of both)
    b.turned(
      [
        [0, 0.5],
        [0.2, 0.44],
        [0.2, 0.64, 1],
        [0.15, 0.68, 1],
        [0, 0.68],
      ],
      12,
      { at: at(0, 0, 0, e > 0 ? 0 : PI, 0, 0) },
    );
  take(n, 'steel', 'axle', roundY);
}
