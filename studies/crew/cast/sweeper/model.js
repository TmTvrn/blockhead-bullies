// Sweeper: a fat eight-sided post with a big face, standing in a loose blue ring with a thick studded log on each side. Clockwork: the key sits on his lid and ticks.
// Rest: soles on y = 0, facing +z, logs straight out to both sides (acting folds them back).
//
// Joints, nearly all directly on `all`, so that anything can fall off, roll away or be thrown:
//   body (front casting; its origin is the middle of its underside) > plate (the face), back (rear casting), lid > key, core (hot light between the castings)
//   ring (slides on four steel rails and turns round him; origin in its middle)   latchL/R (the brass elbow pins: the mounts)
//   armL/R (origin on the elbow, log along +x / -x) > rollL/R (turns on its own length)
//   race (four black shoes that grip his rails, joined by a steel track: the ring turns on it)
//   bootL/R, legL/R (sleeve on the boot), thighL/R (rod that slides in it)     nut (the speck on his floor)     pal, bed (for "Helps")
import * as T from 'three';
import { Board as Plain, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, bolt, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { marks } from './marks.js';
import * as broke from '../../kit/broken.js';
const { sin, cos, PI, min, max } = Math,
  TAU = 2 * PI;
export const STAND = 1.25,
  HALF = 1.6,
  CUT = 0.5,
  TOP = 3.42,
  FACE = [0, 2.14, HALF + 0.14]; // the post
export const RING = 1.68,
  HIGH = 0.5,
  INNER = 2.2,
  OUTER = 2.58,
  ELBOW = 3.15,
  SHOE = 0.34; // height of the ring's middle at rest, half its height, radii, where the elbow pins stand
export const REST = 1.0,
  STUD = 0.8,
  ROWS = [1.35, 2.2, 3.05],
  LONG = 3.72; // how far the logs hang back; radius over the studs; where the rows of studs are, from the elbow; tip
export const HIP = [0.76, 0.2],
  ANKLE = 0.88,
  ROD = 1.55,
  SOLE = [
    [-0.6, -0.69],
    [0.6, -0.69],
    [0.6, 0.83],
    [-0.6, 0.83],
    [0.46, 1.08],
    [-0.46, 1.08],
  ];
export const NUT = [1.25, 0.22, 5.0],
  BED = { x: 5.35, half: 3.3, soil: 0.75 };
// How worn each part is: bare edges times this. The face and the big blocks stay calm.
const WORN = {
  post: 0.93,
  lid: 0.94,
  'face plate': 0.86,
  ring: 0.9,
  bracket: 0.88,
  arm: 0.86,
  drum: 0.88,
  boot: 0.92,
  hatch: 0.93,
  pal: 0.3,
};
class Board extends Plain {
  take(node, kind, name = kind, o) {
    const p = super.take(node, kind, name, o),
      e = p.geometry.attributes.edge,
      k = WORN[name] ?? 0.88;
    for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * k);
    return p;
  }
}

export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board(),
    flat = (y = 0) => at(0, y, 0, -PI / 2, 0, 0);
  const node = (name, parent, p) => nodes.push({ name, parent, at: p, shade: name }),
    take = (n, kind, name, o) => parts.push(b.take(n, kind, name, o));
  // Machined steel, ground in one direction: no lathe rings, no oil blotches, light only on the edges.
  const ground = (d) => {
    const g = parts.at(-1).geometry,
      n = g.attributes.position.count,
      a = new Float32Array(n * 3),
      e = g.attributes.edge;
    for (let i = 0; i < n; i++) {
      a.set(d, i * 3);
      e.setX(i, e.getX(i) * 0.5);
    }
    g.setAttribute('axisdir', new T.BufferAttribute(a, 3));
  };
  node('all', undefined, [0, 0, 0]);
  node('body', 'all', [0, STAND, 0]);

  // ---- the post: two castings, front and back, bolted together over a black core. [y, half, corner cut off] from below
  const half = (y, w, c, s, gap = 0.035) =>
    [
      [-w, gap],
      [w, gap],
      [w, w - c],
      [w - c, w],
      [-w + c, w],
      [-w, w - c],
    ].map(([x, z]) => [x, y, s * z]);
  const casting = (s) =>
    b.block(
      [
        ...half(0, HALF - 0.1, CUT, s),
        ...half(0.12, HALF, CUT, s),
        ...half(TOP - 0.13, HALF, CUT, s),
        ...half(TOP, HALF - 0.11, CUT, s),
      ],
      { bevel: 0.055, band: 0.09 },
    );
  casting(1);
  take('body', 'red', 'post');
  b.box(0, TOP / 2, 0, 3.02, TOP - 0.16, 0.5, { bevel: 0.03 });
  b.box(0, -0.03, 0, 2.7, 0.14, 2.2, { bevel: 0.04 });
  for (const s of [-1, 1])
    b.turned(
      [
        [0.2, 0],
        [0.35, -0.02, 1],
        [0.35, -0.11, 1],
        [0.2, -0.13],
      ],
      16,
      { at: at(s * HIP[0], -0.08, 0) },
    );
  take('body', 'black', 'core');
  node('back', 'body', [0, 0, 0]);
  casting(-1);
  take('back', 'red', 'post');
  // The way to his clockwork: a hatch in a black recess, two hinges, one latch.
  const door = (w, h, c) => [
      [-w + c, -h],
      [w - c, -h],
      [w, -h + c],
      [w, h - c],
      [w - c, h],
      [-w + c, h],
      [-w, h - c],
      [-w, -h + c],
    ],
    rear = (x, y, z = 0) => at(x, y, -HALF - z, 0, PI, 0);
  b.plate(door(1.04, 1.16, 0.2), -0.04, 0.015, { at: rear(0, 2.0), bevel: 0.01 });
  take('back', 'black', 'gasket');
  b.plate(door(0.95, 1.07, 0.17), 0, 0.1, { at: rear(0, 2.0), bevel: 0.045, band: 0.08 });
  take('back', 'red', 'hatch');
  for (const y of [1.35, 2.65])
    b.turned(
      [
        [0, -0.24],
        [0.1, -0.24, 1],
        [0.1, 0.24, 1],
        [0, 0.24],
      ],
      10,
      { at: at(1.0, y, -HALF - 0.1) },
    );
  b.box(-0.93, 2, -HALF - 0.13, 0.3, 0.42, 0.12, { bevel: 0.035 });
  take('back', 'steel', 'hinge', {
    axis: [
      [1.0, 0, -HALF - 0.1],
      [0, 1, 0],
    ],
  });
  // Four steel rails on the cut corners: the ring slides on them. A stop above and below.
  for (const [n, zs] of [
    ['body', 1],
    ['back', -1],
  ]) {
    for (const s of [-1, 1]) {
      const q = Math.atan2(s, zs),
        d = (2 * HALF - CUT) / Math.SQRT2;
      b.box(0, 1.6, d + 0.06, 0.3, 3.2, 0.2, { at: at(0, 0, 0, 0, q, 0), bevel: 0.035, band: 0.05 });
    }
    take(n, 'steel', 'rail');
    ground([0, 1, 0]);
    for (const s of [-1, 1])
      for (const y of [3.24]) {
        const q = Math.atan2(s, zs),
          d = (2 * HALF - CUT) / Math.SQRT2;
        b.box(0, y, d + 0.04, 0.46, 0.2, 0.2, { at: at(0, 0, 0, 0, q, 0), bevel: 0.04 });
      }
    take(n, 'black', 'rail foot');
  }

  // ---- the face
  node('plate', 'body', FACE);
  const S = 1.19,
    c = 0.24;
  const clip = (S, c) => [
    [-S + c, -S],
    [S - c, -S],
    [S, -S + c],
    [S, S - c],
    [S - c, S],
    [-S + c, S],
    [-S, S - c],
    [-S, -S + c],
  ];
  b.plate(clip(1.25, 0.25), -0.17, -0.1, { at: at(...FACE), bevel: 0.02 });
  take('body', 'black', 'gasket');
  b.plate(clip(S, c), -0.14, 0, { bevel: 0.05, band: 0.08 });
  take('plate', 'yellow', 'face plate');
  [
    [-0.95, 0.95],
    [0.95, 0.95],
    [-0.95, -0.95],
    [0.95, -0.95],
  ].forEach(([x, y], i) => parts.push(...screw('plate', { at: [x, y, 0], r: 0.09, spin: 0.4 + i * 1.3, n: 14 })));
  const face = makeFace('saw', { node: 'plate', size: 2.32, x: 0, y: 0.02, z: 0 });
  parts.push(...face.parts);

  // ---- lid, with the key of his clockwork in the middle
  const oct = (w, k) => [
    [-w + k, -w],
    [w - k, -w],
    [w, -w + k],
    [w, w - k],
    [w - k, w],
    [-w + k, w],
    [-w, w - k],
    [-w, -w + k],
  ];
  node('lid', 'body', [0, TOP, 0]);
  b.plate(oct(HALF - 0.22, CUT), -0.06, 0.09, { at: flat(), bevel: 0.02 });
  take('lid', 'black', 'neck');
  b.block(
    [
      [HALF - 0.02, 0.08],
      [HALF, 0.13],
      [HALF, 0.27],
      [HALF - 0.22, 0.42],
    ].flatMap(([w, y]) => oct(w, CUT).map(([x, z]) => [x, y, z])),
    { bevel: 0.05, band: 0.09 },
  );
  take('lid', 'red', 'lid');
  {
    const k = key('bomb', { parent: 'lid', at: [0, 0.42, 0], out: [0, 1, 0], size: 1.05, n: 18 });
    nodes.push(k.node);
    parts.push(...k.parts);
  }

  // ---- the ring: a cast channel with two lips, twelve flat sides, a round bore. A forked bracket on each side.
  node('ring', 'all', [0, RING, 0]);
  const twelve = (r) => circle(r / cos(PI / 12), 12, 0, 0, PI / 12),
    bore = [circle(INNER, 36)];
  b.plate(twelve(OUTER - 0.09), -HIGH + 0.1, HIGH - 0.1, { at: flat(), bevel: 0.02, band: 0.03 }, [circle(INNER, 36)]);
  for (const y of [-1, 1])
    b.plate(
      twelve(OUTER + 0.02),
      min(y * HIGH, y * (HIGH - 0.24)),
      max(y * HIGH, y * (HIGH - 0.24)),
      { at: flat(), bevel: 0.05, band: 0.07 },
      bore,
    );
  take('ring', 'blue', 'ring');
  for (const s of [-1, 1]) {
    b.box(s * (OUTER + 0.02), 0, 0, 0.3, 0.98, 1.5, { bevel: 0.06, band: 0.09 });
    for (const y of [-1, 1]) {
      const l = [
        [2.6, -0.62],
        [ELBOW - 0.05, -0.44],
        ...circle(0.44, 12, ELBOW, 0, -PI / 2).slice(1, 6),
        [ELBOW - 0.05, 0.44],
        [2.6, 0.62],
      ];
      b.plate(s > 0 ? l : l.map(([x, z]) => [-x, z]).reverse(), min(y * 0.27, y * 0.49), max(y * 0.27, y * 0.49), {
        at: flat(),
        bevel: 0.05,
        band: 0.08,
      });
    }
    take('ring', 'blue', 'bracket');
    b.turned(
      [
        [0.2, 0.495],
        [0, 0.495],
      ],
      16,
      { at: at(s * ELBOW, 0, 0) },
    );
    b.box(s * (OUTER + 0.17), 0, 0, 0.05, 0.5, 0.86, { bevel: 0.015 });
    take('ring', 'black', 'bore');
    for (const z of [-0.58, 0.58])
      parts.push(...bolt('ring', { at: [s * (OUTER + 0.17), 0, z], out: [s, 0, 0], r: 0.11, n: 6 }));
  }
  // ---- what carries it: a steel track on four black shoes that grip the rails
  node('race', 'all', [0, RING + SHOE, 0]);
  b.plate(circle(2.17, 32), -0.06, 0.06, { at: flat(), bevel: 0.015 }, [circle(2.06, 32)]);
  take('race', 'steel', 'race', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  for (let i = 0; i < 4; i++)
    b.box(0, 0, 2.04, 0.54, 0.36, 0.24, { at: at(0, 0, 0, 0, PI / 4 + (i * PI) / 2, 0), bevel: 0.045 });
  take('race', 'black', 'shoe');

  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    // ---- elbow pin: a thick brass bolt with a wing to grab it by
    const Q = 'latch' + n;
    node(Q, 'all', [s * ELBOW, RING, 0]);
    b.turned(
      [
        [0, -0.62],
        [0.13, -0.62, 1],
        [0.16, -0.56, 1],
        [0.16, 0.5],
      ],
      14,
    );
    take(Q, 'steel', 'pin', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    b.plate(circle(0.4, 8, 0, 0, PI / 8), 0.5, 0.7, { at: flat(), bevel: 0.045, band: 0.06 });
    b.box(0, 0.82, 0, 0.62, 0.28, 0.2, { bevel: 0.05 });
    take(Q, 'brass', 'latch');
    // ---- the short arm: an eye between the fork's two plates, a neck, a collar the log turns against
    const A = 'arm' + n,
      R = 'roll' + n;
    node(A, 'all', [s * ELBOW, RING, 0]);
    node(R, A, [0, 0, 0]);
    b.plate(circle(0.38, 12), -0.25, 0.25, { at: flat(), bevel: 0.04 }, [circle(0.17, 12)]);
    b.box(s * 0.48, 0, 0, 0.44, 0.44, 0.52, { bevel: 0.05, band: 0.07 });
    const X = (x) => ({ at: at(s * x, 0, 0, 0, 0, (-s * PI) / 2) });
    b.turned(
      [
        [0, -0.1],
        [0.44, -0.1, 1],
        [0.5, -0.05, 1],
        [0.5, 0.11, 1],
        [0.46, 0.15, 1],
        [0, 0.15],
      ],
      20,
      X(0.76),
    );
    take(A, 'blue', 'arm');
    b.turned(
      [
        [0.4, 0],
        [0.4, 0.07],
        [0, 0.07],
      ],
      18,
      X(0.9),
    );
    take(A, 'black', 'bearing');
    // ---- the log: ten flat sides, three rows of five blunt studs, a brass cap at the tip
    const ten = (r, x) => circle(r / cos(PI / 10), 10, 0, 0, PI / 10).map(([y, z]) => [s * x, y, z]);
    b.block([...ten(0.5, 0.97), ...ten(0.56, 1.03), ...ten(0.56, LONG - 0.31), ...ten(0.5, LONG - 0.25)], {
      bevel: 0.03,
      band: 0.05,
    });
    take(R, 'red', 'drum');
    ROWS.forEach((x, j) => {
      for (let i = 0; i < 5; i++)
        b.block(
          [
            [0.25, 0.5],
            [0.25, 0.6],
            [0.11, STUD],
          ].flatMap(([w, y]) =>
            [
              [-w, -w],
              [w, -w],
              [w, w],
              [-w, w],
            ].map(([p, q]) => [p, y, q * (y > 0.7 ? 1 : 0.64)]),
          ),
          {
            at: new T.Matrix4().makeRotationX(((i + (j % 2) / 2) * TAU) / 5).multiply(at(s * x, 0, 0)),
            bevel: 0.03,
            band: 0.05,
          },
        );
    });
    take(R, 'steel', 'stud');
    ground([1, 0, 0]);
    b.turned(
      [
        [0, -0.03],
        [0.46, -0.03, 1],
        [0.5, 0.02, 1],
        [0.5, 0.14, 1],
        [0.42, 0.22, 1],
        [0.2, 0.24],
        [0, 0.24],
      ],
      20,
      X(LONG - 0.24),
    );
    take(R, 'brass', 'end cap', {
      axis: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    });
    parts.push(...screw(R, { at: [s * LONG, 0, 0], out: [s, 0, 0], r: 0.14, n: 14 }));
  }

  // ---- boots: heavy shoe, stepped cuff, black collar; a sleeve on the boot and a rod in it that goes up into him
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const B = 'boot' + n,
      L = 'leg' + n,
      H = 'thigh' + n,
      line = (g, y, nose = 0) =>
        SOLE.slice(0, 3)
          .concat([SOLE[4], SOLE[5]], [SOLE[3]])
          .map(([x, z]) => [x * (1 - g), y, z > 0.5 ? z - nose - g * 0.4 : z + g * 0.4]);
    node(B, 'all', [s * HIP[0], 0, 0]);
    node(L, 'all', [s * HIP[0], ANKLE, 0]);
    node(H, 'all', [s * HIP[0], ANKLE, 0]);
    b.plate(
      line(0, 0).map(([x, , z]) => [x, -z]),
      0,
      0.12,
      { at: flat(), bevel: 0.02 },
    );
    take(B, 'black', 'sole');
    b.block([...line(-0.02, 0.11), ...line(-0.01, 0.33), ...line(0.13, 0.56, 0.36)], { bevel: 0.05, band: 0.08 });
    b.block(
      [
        [0.49, 0.5, 0],
        [0.49, 0.74, 0],
        [0.42, ANKLE + 0.01, 0.07],
      ].flatMap(([w, y, g]) => [
        [-w, y, -0.62 + g],
        [w, y, -0.62 + g],
        [w, y, 0.46 - g],
        [-w, y, 0.46 - g],
      ]),
      { bevel: 0.05, band: 0.08 },
    );
    take(B, 'blue', 'boot');
    b.turned(
      [
        [0.33, ANKLE],
        [0.33, ANKLE + 0.06, 1],
        [0.27, ANKLE + 0.1, 1],
        [0.13, ANKLE + 0.1],
      ],
      14,
    );
    take(B, 'black', 'cuff');
    const rod = (r, l) =>
      b.turned(
        [
          [r, 0],
          [r, l - 0.03, 1],
          [r - 0.03, l, 1],
          [0, l],
        ],
        12,
      );
    rod(0.2, ROD);
    take(L, 'steel', 'leg', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    rod(0.14, ROD);
    take(H, 'steel', 'thigh', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
  }

  // ---- the speck: one nut that does not belong there
  node('nut', 'all', NUT);
  b.plate(circle(0.42, 6), -0.22, 0.22, { at: flat(), bevel: 0.04 }, [circle(0.2, 14)]);
  take('nut', 'brass', 'nut');
  // ---- the little one with the seeds
  node('pal', 'all', [BED.x, 0, 0]);
  const four = (w, d) => [
    [-w, -d],
    [w, -d],
    [w, d],
    [-w, d],
  ];
  b.block(
    [
      [0.36, 0.14],
      [0.42, 0.24],
      [0.42, 0.86],
      [0.3, 0.98],
    ].flatMap(([w, y]) => four(w, w * 0.85).map(([x, z]) => [x, y, z])),
    { bevel: 0.05 },
  );
  take('pal', 'red', 'pal');
  b.box(0, 0.62, 0.37, 0.66, 0.5, 0.07, { bevel: 0.025 });
  take('pal', 'yellow', 'pal');
  for (const s of [-1, 1]) {
    b.box(s * 0.21, 0.08, 0.06, 0.28, 0.16, 0.46, { bevel: 0.035 });
    b.box(s * 0.36, 0.3, 0.42, 0.14, 0.14, 0.4, { bevel: 0.03 });
  }
  b.turned(
    [
      [0, 0.2],
      [0.18, 0.2, 1],
      [0.26, 0.42, 1],
      [0.2, 0.42, 1],
      [0.16, 0.34],
      [0, 0.34],
    ],
    10,
    { at: at(0, 0, 0.66) },
  );
  take('pal', 'blue', 'pal');
  for (const s of [-1, 1]) b.box(s * 0.15, 0.72, 0.408, 0.11, 0.16, 0.02, { bevel: 0.006 });
  b.plate(
    [
      [-0.18, 0.55],
      [-0.1, 0.46],
      [0.1, 0.46],
      [0.18, 0.55],
    ],
    0.4,
    0.418,
    { bevel: 0.004 },
  );
  take('pal', 'black', 'pal eyes');

  const own = (n, mesh, name) => {
    mesh.visible = false;
    mesh.frustumCulled = false;
    parts.push({ node: n, mesh, name });
    return mesh;
  };
  const glow = own(
    'body',
    new T.Mesh(new T.BoxGeometry(3.08, TOP - 0.1, 0.52), new T.MeshBasicMaterial({ color: '#ffae3a' })),
    'hot core',
  );
  glow.position.set(0, TOP / 2, 0);
  glow.castShadow = false;
  node('bed', 'all', [BED.x, 0, 0]);
  // A log is gone: the latch that held it stands bent on the ring, its spring hangs out.
  for (const s of [-1, 1])
    broke.stump(
      { nodes, parts },
      { after: s > 0 ? 'armL' : 'armR', parent: 'ring', at: [s * 2.9, 0.25, 0], turn: broke.facing([s, 0.35, 0]) },
      (b, take) => {
        broke.strap(
          b,
          [
            [-0.1, -0.12],
            [0.5, -0.12],
            [0.8, 0.22],
          ],
          0.46,
          0.11,
          { x: 0.12, tear: 0.12 },
        );
        take('steel', 'bent latch');
        broke.spring(b, { r: 0.13, high: 0.7, turns: 3, wire: 0.04, lean: 0.9 });
        take('brass', 'latch spring');
      },
    );
  return {
    nodes,
    parts,
    face,
    glow,
    bed: bed(own),
    marks: marks(nodes, parts),
    mounts: ['L', 'R'].map((n) => ({ node: 'latch' + n, at: [0, 0.5, 0], r: 0.5, tool: ['arm' + n, 'latch' + n] })),
    core: { node: 'plate', at: [0, 0, 0], r: 1.19 },
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 4.75, 0], r: 1.5, size: 0.34 } }],
  };
}

// The garden bed stands still. `set(holes, green, fall)`: holes [x, z, how open 0..1], sprouts [x, z, how tall], seeds in the air [x, y, z]; x and z in the room, x from the middle of the bed.
function bed(own) {
  const M = new T.Matrix4(),
    P = new T.Vector3(),
    Q = new T.Quaternion(),
    Z = new T.Vector3(),
    W = 3.0,
    N = 7,
    L = (2 * BED.half) / N,
    HOLES = 8,
    GREEN = 3;
  const many = (g, color, n, name, o) => {
    const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color, roughness: 0.95, ...o }), n);
    m.receiveShadow = true;
    m.castShadow = false;
    return own('bed', m, name);
  };
  const tile = new T.BoxGeometry(W, BED.soil, L, 8, 1, 4),
    A = tile.attributes.position;
  for (let i = 0; i < A.count; i++)
    if (A.getY(i) > 0) {
      const x = A.getX(i),
        z = A.getZ(i),
        e = Math.abs(x) > W / 2 - 0.01;
      A.setY(i, BED.soil / 2 - 0.035 + (e ? 0 : 0.035 * sin(x * 9 + 2 * sin((z / L) * TAU)) * cos((z / L) * TAU)));
    }
  tile.computeVertexNormals();
  const soil = many(tile, '#6e4526', N, 'soil'),
    holes = many(new T.CircleGeometry(0.3, 12).rotateX(-PI / 2), '#170c07', HOLES, 'holes'),
    leaf = new T.ConeGeometry(0.2, 0.55, 5).translate(0, 0.27, 0),
    green = many(leaf, '#58b52c', GREEN, 'green', { roughness: 0.55 });
  const board = many(new T.BoxGeometry(1, 1, 1), '#a87440', 4, 'boards', { roughness: 0.6 }),
    seeds = many(new T.IcosahedronGeometry(0.1, 0), '#f6dca0', 3, 'seeds', { roughness: 0.5 });
  board.castShadow = true;
  [
    [-W / 2 - 0.06, 0, 0.14, 2 * BED.half + 0.2],
    [W / 2 + 0.06, 0, 0.14, 2 * BED.half + 0.2],
    [0, -BED.half - 0.03, W, 0.14],
    [0, BED.half + 0.03, W, 0.14],
  ].forEach(([x, z, w, d], i) =>
    board.setMatrixAt(i, M.compose(P.set(x, BED.soil / 2 - 0.05, z), Q.identity(), Z.set(w, BED.soil - 0.1, d))),
  );
  for (let i = 0; i < N; i++) soil.setMatrixAt(i, M.makeTranslation(0, BED.soil / 2, (i - (N - 1) / 2) * L));
  soil.instanceMatrix.needsUpdate = board.instanceMatrix.needsUpdate = true;
  return {
    meshes: [soil, holes, green, board, seeds],
    set(open, tall, fall) {
      for (let i = 0; i < HOLES; i++) {
        const [x, z, k] = open[i] ?? [0, 0, 0];
        holes.setMatrixAt(i, M.compose(P.set(x, BED.soil + 0.012, z), Q.identity(), Z.setScalar(max(0.0001, k))));
      }
      for (let i = 0; i < GREEN; i++) {
        const [x, z, k] = tall[i];
        green.setMatrixAt(
          i,
          M.compose(P.set(x, BED.soil - 0.03, z), Q.setFromAxisAngle(Z.set(0, 1, 0), i), Z.set(1, k, 1)),
        );
      }
      for (let i = 0; i < 3; i++)
        seeds.setMatrixAt(
          i,
          M.compose(fall[i] ? P.fromArray(fall[i]) : P.set(0, 0.3, 0), Q.identity(), Z.setScalar(fall[i] ? 1 : 0.0001)),
        );
      for (const m of [holes, green, seeds]) m.instanceMatrix.needsUpdate = true;
    },
  };
}
