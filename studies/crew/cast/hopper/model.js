// The hopper: a cast helmet of a body, hung on one axle between two enormous piston legs. The body can turn all the way round on that axle.
// All joints hang straight on `all` (acting.js carries every part itself, so any part can come off). Soles on y = 0, facing +z, his left is +x.
//   body   origin on the axle, belly to lid       plate  yellow face on its mount       pad   the rubber he lands on
//   thighL/R  origin on the axle, +y runs up to the knee; ends in a wide red knuckle    shinL/R  cylinder, origin on the knee pin, -y runs down
//   axleL/R   the shaft his hip sits on, slides out of the body     rodL/R    origin on the ankle, +y runs up into the cylinder                          pinL/R   the brass knee pin: the mount that holds his weapon
//   footL/R   boot in its steel stamping shoe, origin on the sole     key   brass key on his back     mend, peg   the dented cylinder and the odd pin he wears in Helps
//             halo   empty, over his head, for the stars     pip, post, lamp, spark: the props of Helps
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, seat, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { marks, rub } from './marks.js';
const { PI, sin, cos } = Math;
export const HIGH = 2.5,
  HIP = 1.85,
  OUT = 0.88,
  THIGH = 2.9,
  SHIN = [3.3, 4.3, 5.8],
  ANKLE = 1.05,
  FOOT = 2.38,
  PAD = 0.24; // SHIN: shortest, at rest, longest (the rod slides)
export const SOLE = [0.76, -1.1, 1.0, 1.85]; // of a boot: half width, heel, where the nose begins, tip
export const POST = [-4.7, 9.65, -1.5],
  LAMP = [-1.35, 9.05, 0.15];
const EMPTY = 2,
  side = at(0, 0, 0, 0, -PI / 2, 0); // a plate drawn in (z, y), thick along -x
const oct = (r, y, n = 8, o = PI / 8) => circle(r, n, 0, 0, o).map(([x, z]) => [x, y, z]);
const CYL = [...oct(0.5, -0.34), ...oct(0.66, -0.76), ...oct(0.66, -2.42), ...oct(0.6, -2.54)];

export function makeModel() {
  const nodes = [{ name: 'all', at: [0, 0, 0] }],
    parts = [],
    b = new Board();
  const node = (name, p) => nodes.push({ name, parent: 'all', at: p }),
    add = (n, kind, name, o) => parts.push(b.take(n, kind, name, o)),
    own = (n, mesh, name) => {
      mesh.name = name;
      parts.push({ node: n, mesh, name });
      return mesh;
    };
  for (let i = 0; i < EMPTY; i++) node('spare' + i, [0, 0, 0]);
  node('body', [0, HIGH, 0]);
  node('plate', [0, HIGH, 1.22]);
  node('pad', [0, HIGH + 1.44, 0]);
  node('halo', [0, HIGH + 2.2, 0]);
  const X = [1, 0, 0],
    O = [0, 0, 0],
    round = (n) => ({ axis: [O, n] });

  // ---- body: lid and tub, dark seam between them
  const wide = 1.5,
    sq = (w, y, f, k) => [
      [w, y, f],
      [-w, y, f],
      [w, y, k],
      [-w, y, k],
    ];
  b.block([...sq(wide, -0.2, 1.22, -1.22), ...sq(wide, 0.72, 1.22, -1.22), ...sq(1.16, 1.44, 0.74, -0.74)], {
    bevel: 0.055,
    band: 0.08,
  });
  add('body', 'red', 'lid');
  b.block([...sq(wide, -0.29, 1.22, -1.22), ...sq(wide, -0.76, 1.22, -1.22), ...sq(1.16, -1.36, 0.74, -0.74)], {
    bevel: 0.055,
    band: 0.08,
  });
  add('body', 'red', 'tub');
  b.box(0, -0.245, 0, 2.9, 0.3, 2.34, { bevel: 0.01 });
  b.box(0, -1.37, 0, 1.7, 0.1, 1.06, { bevel: 0.025 });
  add('body', 'black', 'seam');
  // The axle: a black bearing plate on each flank, a steel shaft, a brass collar.
  for (const s of [-1, 1]) {
    const M = seat([s * 1.5, 0, 0], [s, 0, 0], PI / 8);
    b.block([...oct(0.86, -0.05), ...oct(0.86, 0.03)], { at: M, bevel: 0.02 });
    add('body', 'black', 'bearing');
    b.turned(
      [
        [0.5, 0.02],
        [0.5, 0.05, 1],
        [0.46, 0.066, 1],
        [0.3, 0.066],
        [0.3, 0.44],
      ],
      18,
      { at: M },
    );
    add('body', 'steel', 'shaft', round(X));
    for (let i = 0; i < 4; i++) {
      const q = PI / 4 + (i * PI) / 2;
      parts.push(
        ...rivet('body', { at: [s * 1.53, sin(q) * 0.67, cos(q) * 0.67], out: [s, 0, 0], r: 0.075, n: 8, gap: false }),
      );
    }
  }
  // Behind the face, seen when the plate flies off: a dark box and the coil it sat on.
  b.box(0, 0, 1.215, 1.7, 1.7, 0.03, { bevel: 0.005 });
  add('body', 'dark', 'face box');
  b.hose(
    Array.from({ length: 25 }, (_, i) => [cos(i * 0.785) * 0.55, sin(i * 0.785) * 0.55, 1.2 + i * 0.0085]),
    0.05,
    5,
    { steps: 40 },
  );
  add('body', 'steel', 'face coil');
  // Behind: one bolted hatch, and in it the key that all brothers have. On top: the ring that holds the crash pad.
  b.plate(circle(0.62, 8, 0, 0.24, PI / 8), 1.2, 1.33, { at: at(0, 0, 0, 0, PI, 0), bevel: 0.045, band: 0.07 });
  add('body', 'red', 'hatch');
  b.plate(circle(0.7, 8, 0, 0.24, PI / 8), 1.16, 1.25, { at: at(0, 0, 0, 0, PI, 0), bevel: 0.02 });
  add('body', 'black', 'hatch seat');
  {
    const k = key('saw', { parent: 'body', at: [0, 0.24, -1.33], out: [0, 0, -1], size: 1.5, n: 16 });
    nodes.push(k.node);
    parts.push(...k.parts);
  }
  for (let i = 0; i < 4; i++) {
    const q = PI / 4 + (i * PI) / 2;
    parts.push(
      ...rivet('body', {
        at: [sin(q) * 0.45, 0.24 + cos(q) * 0.45, -1.33],
        out: [0, 0, -1],
        r: 0.075,
        n: 8,
        gap: false,
      }),
    );
  }
  for (const [x, z] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ])
    parts.push(...rivet('body', { at: [x * 0.98, 1.44, z * 0.57], out: [0, 1, 0], r: 0.075, n: 8, gap: false }));
  b.block([...oct(0.82, 1.4), ...oct(0.82, 1.49)], { bevel: 0.02 });
  add('body', 'brass', 'pad ring');
  {
    // Smooth blue rubber, thin as a cap; grey where headstands have polished it.
    const l = [
      [0, 0.02],
      [0.68, 0.02],
      [0.76, 0.06, 1],
      [0.76, 0.14, 1],
      [0.66, PAD, 1],
      [0.36, PAD],
      [0, PAD],
    ];
    b.turned(l, 8, { at: at(0, 0, 0, 0, PI / 8, 0) });
    const g = b.take('pad', 'blue').geometry.toNonIndexed();
    g.computeVertexNormals();
    const skin = new T.MeshStandardMaterial({ color: '#1746b4', roughness: 0.6 });
    skin.onBeforeCompile = (h) => {
      h.vertexShader = h.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRub;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRub=position;');
      h.fragmentShader = h.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRub;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>\nfloat wa=length((vRub.xz-vec2(.22,.24))*vec2(1.,1.5)),wb=length((vRub.xz-vec2(-.34,-.12))*vec2(1.5,1.));float worn=max(smoothstep(.34,.12,wa),.7*smoothstep(.24,.08,wb))*step(${(PAD - 0.02).toFixed(3)},vRub.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.22,.36),worn*.6);`,
        );
    };
    const mesh = new T.Mesh(g, skin);
    mesh.castShadow = mesh.receiveShadow = true;
    own('pad', mesh, 'pad');
  }

  // ---- the face on its mount
  const f = 1.08,
    c = 0.25,
    Z = 0.27;
  b.box(0, 0, 0.04, 1.98, 1.98, 0.2, { bevel: 0.03 });
  add('plate', 'black', 'mount');
  b.plate(
    [
      [-f + c, -f],
      [f - c, -f],
      [f, -f + c],
      [f, f - c],
      [f - c, f],
      [-f + c, f],
      [-f, f - c],
      [-f, -f + c],
    ],
    0.09,
    Z,
    { bevel: 0.055, band: 0.08 },
  );
  add('plate', 'yellow', 'face plate');
  [
    [-0.85, 0.85],
    [0.85, 0.85],
    [-0.85, -0.85],
    [0.85, -0.85],
  ].forEach(([x, y], i) => parts.push(...screw('plate', { at: [x, y, Z], r: 0.1, spin: 0.4 + i * 1.3, n: 14 })));
  const face = makeFace('saw', { node: 'plate', size: 2.02, x: 0, y: 0.02, z: Z });
  parts.push(...face.parts);

  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const [t, k, r, p, F] = ['thigh', 'shin', 'rod', 'pin', 'foot'].map((x) => x + n);
    node(t, [s * HIP, HIGH, 0]);
    node(k, [s * (HIP + OUT), HIGH + 2, -1.6]);
    node(r, [s * FOOT, ANKLE, 0]);
    node(p, [s * (HIP + OUT), HIGH + 2, -1.6]);
    node(F, [s * FOOT, 0, 0]);
    // The axle can be pushed out of the body and ends in a ball: so the knees can also turn inwards, before the face.
    node('axle' + n, [s * HIP, HIGH, 0]);
    {
      const M = seat(O, [s, 0, 0]);
      b.turned(
        [
          [0.26, -1.25],
          [0.26, -0.25],
          [0.35, -0.15],
          [0.39, 0],
          [0.35, 0.15],
          [0.2, 0.3],
        ],
        14,
        { at: M },
      );
      add('axle' + n, 'steel', 'axle', round(X));
    }
    // Thigh: a flat cast lever, wide at the axle, with a raised rib; its end is a red knuckle as broad as a fist.
    const lever = (g) => [
      [-0.34 + g, -0.52 + g * 0.6],
      [0.34 - g, -0.52 + g * 0.6],
      [0.56 - g, -0.22 + g * 0.4],
      [0.56 - g, 0.3],
      [0.4 - g, 2.45 - g],
      [-0.4 + g, 2.45 - g],
      [-0.56 + g, 0.3],
      [-0.56 + g, -0.22 + g * 0.4],
    ];
    b.plate(lever(0), -0.18, 0.18, { at: side, bevel: 0.045, band: 0.07 });
    b.plate(
      [
        [-0.2, 0.74],
        [0.2, 0.74],
        [0.17, 2.2],
        [-0.17, 2.2],
      ],
      -0.235,
      0.235,
      { at: side, bevel: 0.035 },
    );
    add(t, 'blue', 'thigh');
    // From inside to outside: the knuckle reaches over the body, which turns below it.
    b.block(
      [
        [-0.72, 0.5],
        [0.235, 0.6],
      ].flatMap(([x, q]) =>
        [
          [-q * 0.55, -q * 1.12],
          [q * 0.55, -q * 1.12],
          [q, -q * 0.6],
          [q, q * 0.6],
          [q * 0.55, q * 1.05],
          [-q * 0.55, q * 1.05],
          [-q, q * 0.6],
          [-q, -q * 0.6],
        ].map(([z, y]) => [s * x, THIGH + y, z]),
      ),
      { bevel: 0.055, band: 0.08 },
    );
    add(t, 'red', 'knuckle');
    b.turned(
      [
        [0.4, 0.17],
        [0.4, 0.25, 1],
        [0.34, 0.3, 1],
        [0.24, 0.31],
        [0.22, 0.36, 1],
        [0, 0.37],
      ],
      14,
      { at: seat(O, [s, 0, 0]) },
    );
    add(t, 'brass', 'hub', round(X));
    {
      const M = seat([s * 0.2, THIGH, 0], [s, 0, 0]);
      b.turned(
        [
          [0.42, 0],
          [0.42, 0.11, 1],
          [0.38, 0.12, 1],
          [0.2, 0.12],
          [0.2, 0.05],
          [0, 0.05],
        ],
        14,
        { at: M },
      );
      add(t, 'steel', 'race', round(X));
    }

    // Shin: eye and cylinder in one casting, two hoops, a brass gland where the rod comes out.
    b.block(
      [
        ...circle(0.56, 8, 0, 0, PI / 8).flatMap(([z, y]) => [
          [s * -0.52, y, z],
          [s * 0.36, y, z],
        ]),
      ],
      { bevel: 0.055, band: 0.08 },
    );
    b.block(CYL, { bevel: 0.05, band: 0.08 });
    add(k, 'blue', 'cylinder');
    for (const y of [-0.98, -2.24]) b.block([...oct(0.715, y - 0.1), ...oct(0.715, y + 0.1)], { bevel: 0.03 });
    add(k, 'red', 'hoops');
    b.turned(
      [
        [0.37, -2.95],
        [0.46, -2.95, 1],
        [0.5, -2.91, 1],
        [0.5, -2.75, 1],
        [0.6, -2.71, 1],
        [0.6, -2.56, 1],
        [0.56, -2.52],
      ],
      18,
    );
    add(k, 'brass', 'gland', round([0, 1, 0]));
    {
      const M = seat([s * 0.36, 0, 0], [s, 0, 0]);
      b.turned(
        [
          [0.4, -0.02],
          [0.4, 0.03, 1],
          [0.36, 0.05, 1],
          [0.2, 0.05],
        ],
        16,
        { at: M },
      );
      add(k, 'steel', 'pin seat', round(X));
    }
    // The knee pin: big brass head with a slot and a T-grip you can knock out.
    {
      const M = seat([s * 0.4, 0, 0], [s, 0, 0], PI / 8);
      b.block([...oct(0.33, 0), ...oct(0.33, 0.13), ...oct(0.24, 0.2)], { at: M, bevel: 0.03 });
      b.box(0, 0.27, 0, 0.5, 0.2, 0.17, { at: seat([s * 0.4, 0, 0], [s, 0, 0], 0.5), bevel: 0.035 });
      b.turned(
        [
          [0, -1.2],
          [0.15, -1.2, 1],
          [0.17, -1.16, 1],
          [0.17, 0],
        ],
        12,
        { at: M },
      );
      add(p, 'brass', 'knee pin', round(X));
    }

    // Rod: steel, with its fork and ball at the ankle.
    b.turned(
      [
        [0.35, 0.15],
        [0.35, 2.98, 1],
        [0.31, 3.02, 1],
        [0, 3.02],
      ],
      16,
    );
    b.block([...oct(0.52, 0.3), ...oct(0.52, 0.52)], { bevel: 0.035 });
    b.turned(
      [
        [0, -0.4],
        [0.24, -0.35],
        [0.38, -0.2],
        [0.42, 0],
        [0.38, 0.18],
        [0.28, 0.32],
      ],
      16,
    );
    add(r, 'steel', 'rod', round([0, 1, 0]));

    // Boot: a blue foot sunk into a slab of steel. The slab is the stamp he lands with.
    const [w, back, mid, tip] = SOLE,
      foot = (g, y, nose = 0.76) => [
        [-w + g, y, back + g],
        [w - g, y, back + g],
        [w - g, y, mid - g * 0.4],
        [(w - g) * nose, y, tip - g],
        [-(w - g) * nose, y, tip - g],
        [-w + g, y, mid - g * 0.4],
      ];
    b.plate(
      foot(0.05, 0).map(([x, , z]) => [x, -z]),
      0.03,
      0.12,
      { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.02 },
    );
    for (let i = 0; i < 5; i++) b.box(0, 0.025, -0.8 + i * 0.52, 1.14, 0.05, 0.3, { bevel: 0.012 });
    add(F, 'black', 'sole');
    b.block([...foot(0, 0.11), ...foot(0, 0.6), ...foot(0.1, 0.74)], { bevel: 0.05, band: 0.06 });
    add(F, 'steel', 'stamping shoe');
    b.plate(
      foot(0.15, 0).map(([x, , z]) => [x, -z]),
      0.7,
      0.755,
      { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.01 },
    );
    add(F, 'black', 'shoe gap');
    b.block(
      [
        ...foot(0.19, 0.7),
        ...foot(0.2, 0.86),
        ...[
          [-0.5, -0.72],
          [0.5, -0.72],
          [0.5, 0.62],
          [-0.5, 0.62],
        ].map(([x, z]) => [x, 1.06, z]),
      ],
      { bevel: 0.05, band: 0.08 },
    );
    b.block(
      [
        [0.55, 1.0],
        [0.55, 1.3],
      ].flatMap(([q, y]) => [
        [-q, y, -q],
        [q, y, -q],
        [q, y, q],
        [-q, y, q],
      ]),
      { bevel: 0.05, band: 0.07 },
    );
    add(F, 'blue', 'boot');
    b.block([...oct(0.52, 1.28), ...oct(0.52, 1.36)], { bevel: 0.02 });
    add(F, 'black', 'cuff');
    for (const d of [-1, 1])
      parts.push(...screw(F, { at: [d * 0.76, 0.37, -0.45], out: [d, 0, 0], r: 0.13, spin: d + s, n: 12, gap: false }));
  }

  // ---- Helps: a tall lamp, and the little one who has to light it
  node('post', [POST[0], 0, POST[2]]);
  node('pip', [0, HIGH + 1.9, 0]);
  node('lamp', LAMP);
  node('spark', LAMP);
  b.block([...oct(0.62, 0), ...oct(0.62, 0.16), ...oct(0.36, 0.5)], { bevel: 0.04 });
  b.block([...oct(0.19, 0.4), ...oct(0.14, POST[1])], { bevel: 0.03 });
  {
    const d = [LAMP[0] - POST[0], 0, LAMP[2] - POST[2]],
      q = Math.atan2(d[0], d[2]),
      l = Math.hypot(d[0], d[2]);
    b.box(0, 0, l / 2, 0.22, 0.26, l + 0.3, { at: at(0, POST[1], 0, 0, q, 0), bevel: 0.04 });
    b.box(0, 0, 0, 0.2, 0.24, 1.5, {
      at: at(0, POST[1] - 0.55, 0, 0, q, 0).multiply(at(0, 0, 0.45, -0.85, 0, 0)),
      bevel: 0.04,
    });
  }
  add('post', 'blue', 'post');
  b.block([...oct(0.3, 0.46), ...oct(0.44, 0.14), ...oct(0.44, 0.06)], { bevel: 0.03 });
  b.turned(
    [
      [0.05, 0.4],
      [0.05, 0.62],
    ],
    8,
  );
  b.block([...oct(0.3, -0.52), ...oct(0.3, -0.44)], { bevel: 0.02 });
  for (let i = 0; i < 4; i++) {
    const q = PI / 4 + (i * PI) / 2;
    b.box(sin(q) * 0.31, -0.2, cos(q) * 0.31, 0.06, 0.56, 0.06, { bevel: 0.01 });
  }
  add('lamp', 'brass', 'lamp');
  // Pip: a brother of a hand's height. Red block, yellow plate, blue boots, one arm that holds the stick with the wick.
  b.box(0, 0.47, 0, 0.62, 0.56, 0.5, { bevel: 0.05 });
  add('pip', 'red', 'pip');
  b.plate(
    [
      [-0.18, 0.2],
      [0.18, 0.2],
      [0.24, 0.26],
      [0.24, 0.64],
      [0.18, 0.7],
      [-0.18, 0.7],
      [-0.24, 0.64],
      [-0.24, 0.26],
    ],
    0.24,
    0.3,
    { bevel: 0.02 },
  );
  add('pip', 'yellow', 'pip face');
  for (const l of [
    [
      [-0.18, 0.62],
      [-0.18, 0.48],
      [-0.05, 0.48],
    ],
    [
      [0.18, 0.62],
      [0.05, 0.48],
      [0.18, 0.48],
    ],
    [
      [-0.15, 0.4],
      [-0.08, 0.29],
      [-0.02, 0.33],
      [0.02, 0.33],
      [0.08, 0.29],
      [0.15, 0.4],
      [0.05, 0.38],
      [-0.05, 0.38],
    ],
  ])
    b.plate(l, 0.298, 0.306, { bevel: 0.001 });
  add('pip', 'ink', 'pip cuts');
  for (const s of [-1, 1]) {
    b.box(s * 0.17, 0.12, 0.07, 0.27, 0.17, 0.44, { bevel: 0.035 });
    b.box(s * 0.17, 0.22, 0, 0.18, 0.1, 0.2, { bevel: 0.02 });
  }
  b.box(0, 0, 0, 0.15, 0.4, 0.17, { at: at(-0.42, 0.62, 0.08, 0, 0, 0.75), bevel: 0.035 });
  b.box(-0.55, 0.86, 0.08, 0.22, 0.2, 0.22, { bevel: 0.04 });
  b.box(0, 0, 0, 0.14, 0.36, 0.16, { at: at(0.4, 0.45, 0.05, 0, 0, 0.35), bevel: 0.035 });
  add('pip', 'blue', 'pip limbs');
  for (const s of [-1, 1]) b.box(s * 0.17, 0.02, 0.07, 0.29, 0.04, 0.46, { bevel: 0.01 });
  add('pip', 'black', 'pip soles');
  b.turned(
    [
      [0.035, 0.62],
      [0.035, 1.42],
    ],
    7,
    { at: at(-0.55, 0, 0.08) },
  );
  b.turned(
    [
      [0.03, 1.34],
      [0.075, 1.36, 1],
      [0.075, 1.44, 1],
      [0, 1.45],
    ],
    8,
    { at: at(-0.55, 0, 0.08) },
  );
  add('pip', 'steel', 'pip stick');
  for (const p of parts) if (p.node === 'pip') p.geometry.scale(1.5, 1.5, 1.5);
  // What his years of jumping have cost him, worn only in Helps: a right cylinder that is caved in, and a bolt where the brass pin was.
  node('mend', [0, 0, 0]);
  node('peg', [0, 0, 0]);
  {
    const s = -1;
    b.block(
      [
        ...circle(0.56, 8, 0, 0, PI / 8).flatMap(([z, y]) => [
          [s * -0.52, y, z],
          [s * 0.36, y, z],
        ]),
      ],
      { bevel: 0.055, band: 0.08 },
    );
    // The barrel in two halves that lean towards each other: a kink with a hollow at its front.
    const kink = (list) =>
      list.map(([x, y, z]) => {
        const k = 1 - Math.min(1, Math.abs(y + 1.62) / 0.55),
          f = Math.max(0, (z * 0.8 + s * x * 0.6) / 0.66);
        return [x - s * 0.3 * k * f, y, z - 0.34 * k * f];
      });
    b.block([...oct(0.5, -0.34), ...oct(0.66, -0.76), ...kink(oct(0.66, -1.2)), ...kink(oct(0.66, -1.62))], {
      bevel: 0.05,
      band: 0.08,
    });
    b.block([...kink(oct(0.66, -1.62)), ...kink(oct(0.66, -2.04)), ...oct(0.66, -2.42), ...oct(0.6, -2.54)], {
      bevel: 0.05,
      band: 0.08,
    });
    add('mend', 'blue', 'dented cylinder');
    for (const [y, q] of [
      [-0.98, 0.1],
      [-2.24, -0.13],
    ])
      b.block([...oct(0.715, -0.1), ...oct(0.715, 0.1)], { at: at(0, y, 0, q, 0, q * 0.8), bevel: 0.03 });
    add('mend', 'red', 'bent hoops');
    b.turned(
      [
        [0.37, -2.95],
        [0.46, -2.95, 1],
        [0.5, -2.91, 1],
        [0.5, -2.75, 1],
        [0.6, -2.71, 1],
        [0.6, -2.56, 1],
        [0.56, -2.52],
      ],
      18,
    );
    add('mend', 'brass', 'gland', round([0, 1, 0]));
    const M = seat([s * 0.36, 0, 0], [s, 0, 0]);
    b.turned(
      [
        [0.2, -1.1],
        [0.2, 0.62, 1],
        [0.16, 0.66, 1],
        [0, 0.66],
      ],
      10,
      { at: M },
    );
    b.block([...circle(0.4, 6).map(([x, z]) => [x, 0.12, z]), ...circle(0.4, 6).map(([x, z]) => [x, 0.38, z])], {
      at: M,
      bevel: 0.035,
    });
    b.block([...oct(0.47, 0.04), ...oct(0.47, 0.11)], { at: M, bevel: 0.02 });
    add('peg', 'steel', 'odd bolt', round(X));
  }

  // ---- light of his own: the seam when the pressure is up, the lamp, the wick, and the shadow that comes before him
  const glow = (g, more) => {
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0, ...more }));
      m.castShadow = m.receiveShadow = false;
      return m;
    },
    lights = {};
  {
    const P = [],
      R = [
        [1.502, 1.224],
        [1.502, -1.224],
        [-1.502, -1.224],
        [-1.502, 1.224],
      ];
    for (let i = 0; i < 4; i++) {
      const [a, c] = [R[i], R[(i + 1) % 4]];
      const v = [
        [a[0] * 0.985, -0.275, a[1] * 0.985],
        [c[0] * 0.985, -0.275, c[1] * 0.985],
        [c[0] * 0.985, -0.215, c[1] * 0.985],
        [a[0] * 0.985, -0.215, a[1] * 0.985],
      ];
      for (const j of [0, 1, 2, 0, 2, 3]) P.push(...v[j]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    lights.seam = own('body', glow(g, { side: T.DoubleSide }), 'seam light');
  }
  lights.lamp = own(
    'lamp',
    glow(new T.OctahedronGeometry(0.26, 1).scale(0.9, 0.95, 0.9).translate(0, -0.18, 0)),
    'lamp light',
  );
  lights.wick = own('pip', glow(new T.OctahedronGeometry(0.165, 0).translate(-0.825, 2.28, 0.12)), 'wick');
  const soft = (rgb) =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { k: { value: 0 } },
      vertexShader:
        'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float k;varying vec2 u;void main(){float r=length(u);float a=smoothstep(1.,.62,r)*(.8+.2*smoothstep(.5,.75,r));gl_FragColor=vec4(${rgb},a*k);}`,
    });
  node('spot', [0, 0.02, 0]);
  lights.spot = own(
    'spot',
    new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), soft('.02,.02,.03')),
    'coming shadow',
  );
  lights.spot.renderOrder = 2;
  for (const p of parts)
    if (['seam light', 'lamp light', 'coming shadow'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  const scars = marks(nodes, parts);
  rub(parts); // in this order: wearOf looks for whole edges
  return {
    nodes,
    parts,
    face,
    lights,
    marks: scars,
    core: { node: 'plate', at: [0, 0, Z], r: 1.05 },
    mounts: [
      ['L', 0.6],
      ['R', -0.6],
    ].map(([n, x]) => ({
      node: 'shin' + n,
      at: [x, 0, 0],
      r: 0.6,
      tool: ['shin', 'rod', 'foot', 'pin'].map((p) => p + n),
    })) /* the whole leg goes, boot and all */,
    sockets: [
      { fx: 'lamp', node: 'lamp', live: 'lamp', o: { at: [0, -0.18, 0], dir: [0.4, -0.2, 1], r: 0.42, lens: false } },
      { fx: 'stars', node: 'halo', live: 'dizzy', o: { at: O, r: 1.35, size: 0.34 } },
      { fx: 'steam', node: 'shinL', live: 'jetL', o: { at: [0, -2.85, -0.45], dir: [0.4, 0.1, -1], r: 0.16 } },
      { fx: 'steam', node: 'shinR', live: 'jetR', o: { at: [0, -2.85, -0.45], dir: [-0.4, 0.1, -1], r: 0.16 } },
    ],
  };
}
