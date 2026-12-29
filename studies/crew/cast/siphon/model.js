// The siphon: a red box head on a glass S, one foot a brass strainer, the other a blue boot, one arm a spout. 1 unit = .43 m, he faces +z, his left is +x.
// Joints: all > foot (strainer; origin on the floor, y up into the hose), boot (origin = ankle), shin (rubber bellows, y from the ankle to the heel collar),
//   heel, waist (collars on the hose, y along it), head (origin where the hose ends) > cheekL/R (slide out along x), lid (brass valve cap on top),
//   arm (origin = the shoulder ball; the weapon) > nozzle (wrist; the slime leaves along +z).
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, bolt, pin, seat } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
import { glass, liquid, goo, rubber, Tube } from '../../kit/stuff.js';
import { loft } from '../cobra/shapes.js';
import { M, THICK, TOP } from './hose.js';
import { facing, spring, stump, torn } from '../../kit/broken.js';
const { sin, cos, PI, max } = Math;
export const HEAD = [3.1, 2.4],
  ANKLE = 0.56,
  SHOULDER = [1.62, 1.78, -0.1],
  WRIST = [1.02, -0.02, 0.86],
  CHEEK = [1.5, 0.74, 0.3],
  NOSE = 0.86; // NOSE: from the wrist to the mouth of the spout
export const DROPS = 26,
  BUBBLES = 5;

export function makeModel() {
  const nodes = [{ name: 'all', at: [0, 0, 0] }],
    parts = [],
    b = new Board(),
    node = (name, parent, p, shade) => nodes.push({ name, parent, at: p, ...(shade ? { shade } : {}) }),
    add = (n, kind, label, o) => parts.push(b.take(n, kind, label, o));
  {
    const t = b.turned.bind(b);
    b.turned = (l, n, o = {}) =>
      t(
        l.map(([r, y, e]) => (e ? [r, y, e * worn] : [r, y])),
        n,
        o,
      );
  }
  let worn = 1; // how bare the edges of turned parts are
  const Y = {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    },
    stud = (n, p, out, r, kind = 'brass') => {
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
  worn = 0.4;
  // ---- the strainer foot: a heavy brass bell with real holes in its skirt, a blue rubber lip, a blue collar that holds the hose
  node('foot', 'all', [-3, 0, -9]);
  b.turned(
    [
      [0.86, 0],
      [1.0, 0, 0.6],
      [1.06, 0.05, 1],
      [1.06, 0.13, 1],
      [1.0, 0.17],
    ],
    30,
  );
  add('foot', 'blue', 'lip', Y);
  {
    const w = [
      [1.0, 0.15],
      [1.02, 0.2, 1],
      [1.02, 0.3, 1],
      [0.97, 0.34, 1],
      [0.6, 0.66, 1],
      [0.52, 0.7],
    ];
    b.turned(w, 30);
    add('foot', 'brass', 'bell', Y);
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 12; i++) {
        const a = ((i + row / 2) / 12) * 2 * PI,
          k = row ? 0.7 : 0.27,
          r = 0.97 - 0.37 * k,
          y = 0.34 + 0.32 * k,
          o = [sin(a) * 0.65, 0.76, cos(a) * 0.65];
        b.turned(
          [
            [0.085 - row * 0.015, 0],
            [0, 0.001],
          ],
          8,
          { at: seat([sin(a) * (r + 0.004), y + 0.005, cos(a) * (r + 0.004)], o) },
        );
      }
    add('foot', 'black', 'holes');
  }
  b.turned(
    [
      [0.4, 0.62],
      [0.66, 0.62, 1],
      [0.7, 0.66, 1],
      [0.7, 0.84, 1],
      [0.66, 0.88, 1],
      [0.5, 0.89],
    ],
    24,
  );
  add('foot', 'red', 'collar', Y);
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2;
    stud('foot', [sin(a) * 0.695, 0.75, cos(a) * 0.695], [sin(a), 0, cos(a)], 0.075);
  }
  b.turned(
    [
      [0, 0.1],
      [0.9, 0.1],
      [0.9, 0.02],
    ],
    20,
  );
  b.turned(
    [
      [0.62, 0.76],
      [0, 0.761],
    ],
    14,
  );
  add('foot', 'black', 'inside');
  for (const a of [0, PI / 2]) b.box(0, 0.06, 0, 1.78, 0.07, 0.16, { at: at(0, 0, 0, 0, a, 0), bevel: 0.015 });
  add('foot', 'brass', 'grate');

  // ---- the boot, the rubber shin, the collars
  node('boot', 'all', [3, ANKLE, -9]);
  node('shin', 'all', [3, 1, -9]);
  const last = (w, z0, z1) => [
    [-w * 0.8, z0],
    [w * 0.8, z0],
    [w, z0 + 0.2],
    [w * 1.08, z1 - 0.42],
    [w * 0.62, z1],
    [-w * 0.62, z1],
    [-w * 1.08, z1 - 0.42],
    [-w, z0 + 0.2],
  ];
  b.block(
    [
      [0, 1],
      [0.13, 1],
    ].flatMap(([y, k]) => last(0.5 * k, -0.52, 0.98).map(([x, z]) => [x, y - ANKLE, z])),
    { bevel: 0.025 },
  );
  add('boot', 'black', 'sole');
  b.block(
    [
      ...last(0.47, -0.48, 0.93).map(([x, z]) => [x, 0.12 - ANKLE, z]),
      ...last(0.45, -0.46, 0.9).map(([x, z]) => [x, 0.34 - ANKLE, z]),
      ...last(0.36, -0.42, 0.34).map(([x, z]) => [x, 0.62 - ANKLE, z]),
    ],
    { bevel: 0.05 },
  );
  add('boot', 'blue', 'boot');
  b.turned(
    [
      [0.3, -0.02],
      [0.41, 0, 1],
      [0.43, 0.04, 1],
      [0.43, 0.14, 1],
      [0.39, 0.18, 1],
      [0.24, 0.18],
    ],
    20,
  );
  add('boot', 'red', 'cuff', Y);
  const bellows = rubber(
    new T.LatheGeometry(
      Array.from({ length: 17 }, (_, i) => new T.Vector2(0.27 + (i % 4 === 2 ? 0.07 : i % 2 ? 0.035 : 0), i / 16)),
      16,
    ),
  );
  parts.push({ node: 'shin', mesh: bellows, name: 'shin' });
  for (const n of ['heel', 'waist']) {
    node(n, 'all', [n === 'heel' ? 6 : 9, 2, -9]);
    const h = n === 'heel' ? 0.24 : 0.19;
    b.turned(
      [
        [THICK + 0.01, -h - 0.09],
        [0.6, -h - 0.09, 1],
        [0.63, -h - 0.05, 1],
        [0.63, -h],
        [0.63, h],
        [0.63, h + 0.05, 1],
        [0.6, h + 0.09, 1],
        [THICK + 0.01, h + 0.09],
      ],
      22,
    );
    add(n, 'blue', 'ring', Y);
    b.turned(
      [
        [0.61, -h],
        [0.69, -h, 1],
        [0.71, -h + 0.03, 1],
        [0.71, h - 0.03, 1],
        [0.69, h, 1],
        [0.61, h],
      ],
      22,
    );
    add(n, 'red', 'band', Y);
    for (let i = 0; i < 6; i++) {
      const a = PI / 6 + (i * PI) / 3;
      stud(n, [sin(a) * 0.705, 0, cos(a) * 0.705], [sin(a), 0, cos(a)], 0.07);
    }
  }

  // ---- the head: broad, thick, and a little fat
  const [W, H] = HEAD,
    y0 = 0.16,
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
    [
      [-1.12, 0.3],
      [-0.92, 0.08],
      [0.72, 0.08],
    ].flatMap(([z, k]) => oct(hw - k, hh - k, 0.34).map(([x, y]) => [x, y, z])),
    { bevel: 0.06, band: 0.1 },
  );
  add('head', 'red', 'box');
  b.plate(oct(hw, hh, 0.36), 0.6, 1.12, { bevel: 0.065, band: 0.02 }, [oct(hw - 0.29, hh - 0.22, 0.2)]);
  add('head', 'red', 'frame');
  b.plate(oct(hw - 0.305, hh - 0.235, 0.2), 0.84, 1.05, { bevel: 0.04, band: 0.08 });
  add('head', 'yellow', 'plate');
  for (const [i, [x, y]] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].entries())
    parts.push(
      ...screw('head', { at: [x * (hw - 0.2), my + y * (hh - 0.17), 1.12], r: 0.105, spin: i * 1.1 + 0.2, n: 14 }),
    );
  const face = makeFace('bomb', { node: 'head', size: 2.2, z: 1.05, y: my + 0.02, inside: 0.4 });
  parts.push(...face.parts);
  // Back: a round blue hatch, bolted shut on what is boiling inside.
  b.turned(
    [
      [0.86, 0],
      [0.86, 0.1, 1],
      [0.8, 0.15, 1],
      [0.62, 0.17, 1],
      [0.56, 0.12, 1],
      [0, 0.12],
    ],
    26,
    { at: seat([0, my, -1.1], [0, 0, -1]) },
  );
  add('head', 'blue', 'hatch', {
    axis: [
      [0, my, 0],
      [0, my, 1],
    ],
  });
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3 + PI / 6;
    stud('head', [cos(a) * 0.71, my + sin(a) * 0.71, -1.255], [0, 0, -1], 0.09, 'steel');
  }
  // Neck: a blue nut on the end of the hose.
  b.turned(
    [
      [THICK, -0.26],
      [0.66, -0.26, 1],
      [0.7, -0.22, 1],
      [0.7, 0.02, 1],
      [0.66, 0.06, 1],
      [0.84, 0.08, 1],
      [0.88, 0.12, 1],
      [0.88, 0.26],
    ],
    24,
  );
  add('head', 'blue', 'neck', Y);
  b.turned(
    [
      [0.66, -0.17],
      [0.76, -0.17, 1],
      [0.76, -0.02, 1],
      [0.66, -0.02],
    ],
    24,
  );
  add('head', 'brass', 'neck band', Y);
  // The valve on top: a blue seat, a brass cap that every hiccup knocks up.
  b.turned(
    [
      [0.66, y1 - 0.12],
      [0.66, y1 + 0.05, 1],
      [0.6, y1 + 0.1, 1],
      [0.44, y1 + 0.12, 1],
      [0.44, y1 + 0.2, 1],
      [0.3, y1 + 0.2],
      [0.28, y1 + 0.02],
    ],
    24,
  );
  b.turned(
    [
      [0.3, y1 + 0.06],
      [0, y1 + 0.061],
    ],
    12,
  );
  add('head', 'blue', 'valve', Y);
  node('lid', 'head', [0, y1 + 0.18, 0]);
  b.turned(
    [
      [0, -0.12],
      [0.22, -0.12],
      [0.22, 0.02],
      [0.5, 0.02, 1],
      [0.53, 0.05, 1],
      [0.53, 0.13, 1],
      [0.48, 0.18, 1],
      [0.2, 0.25, 1],
      [0.2, 0.33, 1],
      [0.15, 0.38, 1],
      [0, 0.39],
    ],
    22,
  );
  add('lid', 'brass', 'lid', Y);

  for (const [s, k] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    // Cheek: a red dome on a rubber-blue bellows. A full mouth pushes it out.
    const [cx, cy, cz] = CHEEK,
      n = 'cheek' + k,
      y = s > 0 ? cy : cy + 0.16,
      out = at(s * (cx - 0.02), y, cz, 0, 0, (-s * PI) / 2);
    b.turned(
      [
        [0.72, -0.1],
        [0.72, 0.03, 1],
        [0.67, 0.08, 1],
        [0.54, 0.08],
      ],
      22,
      { at: out },
    );
    add('head', 'red', 'cheek seat');
    node(n, 'head', [s * cx, y, cz], 'head');
    const m = at(0, 0, 0, 0, 0, (-s * PI) / 2);
    b.turned(
      [
        [0.5, -0.6],
        [0.55, -0.42, 0.6],
        [0.5, -0.36],
        [0.55, -0.24, 0.6],
        [0.5, -0.18],
        [0.55, -0.06, 0.6],
        [0.5, 0.0],
      ],
      20,
      { at: m },
    );
    add(n, 'blue', 'cheek bellows');
    b.turned(
      [
        [0.5, -0.02],
        [0.59, 0, 1],
        [0.61, 0.04, 1],
        [0.6, 0.12],
        [0.5, 0.26],
        [0.3, 0.36],
        [0, 0.4],
      ],
      22,
      { at: m },
    );
    add(n, 'red', 'cheek');
    stud(n, [s * 0.395, 0, 0], [s, 0, 0], 0.12);
  }
  // ---- the spout arm. The blue ball stays with him; the brass nut on the red elbow is where it comes off.
  const [sx, sy, sz] = SHOULDER;
  b.turned(
    [
      [0.5, -0.12],
      [0.5, 0, 1],
      [0.45, 0.06, 1],
      [0.3, 0.1],
    ],
    20,
    { at: at(1.5, sy, sz, 0, 0, -PI / 2) },
  );
  {
    const l = [];
    for (let i = 0; i <= 9; i++) {
      const a = -PI / 2 + (i / 9) * PI;
      l.push([max(0, cos(a) * 0.4), sin(a) * 0.4]);
    }
    b.turned(l, 20, { at: at(sx + 0.12, sy, sz, 0, 0, -PI / 2) });
  }
  add('head', 'blue', 'shoulder');
  node('arm', 'head', [sx + 0.12, sy, sz], 'head');
  const X = at(0, 0, 0, 0, 0, -PI / 2);
  b.turned(
    [
      [0.3, 0.2],
      [0.42, 0.22, 1],
      [0.46, 0.26, 1],
      [0.46, 0.46, 1],
      [0.42, 0.5, 1],
      [0.25, 0.51],
    ],
    6,
    { at: X },
  );
  add('arm', 'brass', 'nut');
  loft(b, [[0.4, 0, 0], [0.72, 0.09, 0.02], [1.0, 0.1, 0.32], WRIST], () => 0.3, 16, 10);
  add('arm', 'red', 'elbow');
  b.turned(
    [
      [0.3, -0.06],
      [0.37, -0.05, 1],
      [0.39, -0.02, 1],
      [0.39, 0.08, 1],
      [0.36, 0.11, 1],
      [0.2, 0.12],
    ],
    18,
    { at: at(...WRIST, PI / 2, 0, 0) },
  );
  add('arm', 'red', 'cuff');
  node('nozzle', 'arm', WRIST, 'head');
  const Z = at(0, 0, 0, PI / 2, 0, 0);
  {
    const l = [];
    for (let i = 0; i <= 8; i++) {
      const a = -PI / 2 + (i / 8) * PI * 0.8;
      l.push([max(0, cos(a) * 0.32), sin(a) * 0.32]);
    }
    b.turned(l, 18, { at: at(0, 0, 0.12, PI / 2, 0, 0) });
  }
  add('nozzle', 'blue', 'wrist');
  b.turned(
    [
      [0.26, 0.28],
      [0.36, 0.28, 1],
      [0.38, 0.31, 1],
      [0.38, 0.4, 1],
      [0.35, 0.44, 1],
      [0.36, 0.6],
      [0.43, NOSE - 0.13, 1],
      [0.5, NOSE - 0.1, 1],
      [0.52, NOSE - 0.06, 1],
      [0.52, NOSE - 0.01, 1],
      [0.49, NOSE + 0.02, 1],
      [0.39, NOSE + 0.02, 1],
      [0.35, NOSE - 0.12],
    ],
    22,
    { at: Z },
  );
  add('nozzle', 'brass', 'spout', {
    axis: [
      [0, 0, 0],
      [0, 0, 1],
    ],
  });
  b.turned(
    [
      [0.36, NOSE - 0.12],
      [0, NOSE - 0.119],
    ],
    14,
    { at: Z },
  );
  add('nozzle', 'black', 'bore');

  // As worn as saw, bomb and walker, not more.
  for (const p of parts)
    if (['box', 'frame', 'boot'].includes(p.name)) {
      const e = p.geometry.attributes.edge;
      for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * 0.94);
    }
  // ---- soft things, moved by acting.js
  const hose = new Tube(M, THICK, null, 16),
    slime = new Tube(M, THICK * 0.84, null, 12),
    wrap = (t, make) => {
      const m = make(t.g);
      t.mesh = m;
      return m;
    },
    green = '#6fe00c';
  hose.g.setAttribute('uv', new T.BufferAttribute(new Float32Array((hose.P.length / 3) * 2), 2));
  wrap(slime, (g) => liquid(g, { color: green, deep: '#2a8f08', glow: 0.2, level: 0.8 }));
  wrap(hose, (g) => glass(g, { tint: '#cfeaff', strength: 0.42 }));
  const wet = goo({ color: green, glow: 0.2 }),
    jet = new Tube(26, 0.27, wet, 8),
    drops = new T.InstancedMesh(
      new T.SphereGeometry(1, 12, 9),
      new T.MeshPhysicalMaterial({
        color: '#5fc40c',
        roughness: 0.1,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        emissive: '#2c6a04',
        emissiveIntensity: 0.5,
      }),
      DROPS,
    ),
    bubbles = new T.InstancedMesh(
      new T.SphereGeometry(1, 20, 12),
      glass(new T.BufferGeometry(), { tint: '#a8f06a', strength: 0.3 }).material,
      BUBBLES,
    );
  bubbles.material.emissive.set('#6fdc1e');
  bubbles.material.emissiveIntensity = 0.7;
  const pools = [0, 1].map(() => {
    const m = new T.Mesh(blob(), wet);
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  });
  for (const m of [drops, bubbles]) {
    m.castShadow = m === drops;
    m.frustumCulled = false;
  }
  bubbles.renderOrder = 7;
  for (const [m, n] of [
    [slime.mesh, 'slime'],
    [hose.mesh, 'glass'],
    [jet.mesh, 'jet'],
    [drops, 'drops'],
    [bubbles, 'bubbles'],
    [pools[0], 'puddle'],
    [pools[1], 'pool'],
  ]) {
    m.name = n;
    parts.push({ node: 'all', mesh: m, name: n });
  }
  // ---- his history
  const m = (kind, n, ...a) => mark(kind, nodes, n, ...a),
    f = 1.12,
    mine = [
      m('knock', 'head', [-1.52, 2.3, f], [-1.3, 2.52, f], 0.2, 1),
      m('knock', 'head', [1.5, 0.35, f], [1.3, 0.2, f], 0.17, 0.9),
      m('scrape', 'head', [0.3, 2.47, f], [0.9, 2.49, f], 0.07, 0.8),
      m('scrape', 'head', [-1.45, 1.2, f], [-1.43, 1.7, f], 0.06, 0.7),
      m('dent', 'head', [-0.7, 2.52, -0.2], null, 0.24, 0.8),
      m('cut', 'head', [-1.0, 0.55, 1.05], [-0.72, 0.42, 1.05], 0.012, 0.7),
      m('bleed', 'head', [1.32, 2.35, f], [1.32, 2.0, f], 0.05, 0.7),
      m('scuff', 'head', [0.3, 2.15, 1.05], [0.9, 2.05, 1.05], 0.08, 0.5),
      m('knock', 'boot', [0.2, 0.3 - ANKLE, 0.86], [-0.2, 0.3 - ANKLE, 0.86], 0.14, 1),
      m('scuff', 'boot', [0.45, 0.25 - ANKLE, 0.1], [0.45, 0.3 - ANKLE, 0.5], 0.08, 0.8),
      m('scrape', 'arm', [0.9, 0.39, 0.1], [1.1, 0.33, 0.45], 0.07, 0.9),
      m('dent', 'foot', [0.7, 0.55, 0.45], null, 0.16, 0.8),
    ];
  const marks = [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => ['box', 'frame', 'plate', 'boot', 'elbow', 'cheek'].includes(p.name)),
      { room: 90 - mine.length, amount: 0.6, bleeds: false },
    ),
  ];
  void bolt;
  void pin;
  void circle;
  for (const p of parts)
    if (['slime', 'glass', 'jet', 'drops', 'bubbles', 'puddle', 'pool'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // The spout arm was wrenched off its ball: a torn collar, and the spring that used to hold it, out for a look.
  stump(
    { nodes, parts },
    { after: 'arm', parent: 'head', at: [SHOULDER[0] + 0.12, SHOULDER[1], SHOULDER[2]], turn: facing([1, 0, 0]) },
    (b, take) => {
      b.turned(
        [
          [0.36, 0.14],
          [0.44, 0.16, 1],
          [0.44, 0.3, 1],
          [0.36, 0.32],
        ],
        20,
      );
      torn(b, 0.42, { y: 0.26, high: 0.36, n: 10, wide: 0.8, thick: 0.06, seed: 4 });
      take('brass', 'torn collar');
      spring(b, { y: 0.3, r: 0.18, high: 1.0, turns: 5, wire: 0.045, lean: 0.9 });
      take('steel', 'spring');
    },
  );
  return {
    nodes,
    parts,
    marks,
    face,
    hose,
    slime,
    jet,
    drops,
    bubbles,
    pools,
    core: { node: 'head', at: [0, my, 1.05], r: 1.15 },
    mounts: [{ node: 'arm', at: [0.5, -0.1, 0.1], r: 0.6 }],
    sockets: [{ fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 3.4, 0], r: 1.5, size: 0.34 } }],
  };
}
// A flat drop with an uneven edge, radius about 1, height 1.
function blob() {
  const P = [0, 1, 0],
    I = [],
    n = 34,
    prof = [
      [0.6, 0.94],
      [0.88, 0.66],
      [0.98, 0.32],
      [1, 0],
    ];
  for (const [r, y] of prof)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        e = 1 + r * (0.1 * sin(2 * a + 0.6) + 0.08 * sin(5 * a + 1) + 0.04 * sin(7 * a));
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
