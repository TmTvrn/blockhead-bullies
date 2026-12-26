// Magma: a V-twin that struts. His head IS the crankcase: one wide red casting with the face on it. Two fat cylinders grow out of his
// shoulders like raised fists. Each stands on a blue shoe that is hinged along the front edge of the shoulder, like a car hood, and rocks
// sideways on a thick pin in that shoe: so he can aim, flex, and fold both down before his face.
// Joints: all > body > crank (seen through the round window in his back), bank0/1 (hood hinge) > cyl0/1 (rocks) > piston, head > flap;
//   body > exhR/exhL, kick; all > legs. 0 is his right (-x), 1 his left.
// How to disarm him: one big brass clamp on the outside of each cylinder holds glass and cap (the `head`). Without it a bare piston is left.
import * as T from 'three';
import { Board, at, circle, cog } from '../../../bullies-v2/kit/solid.js';
import { screw, bolt, pin, rivet } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { glass, lava, clock, sponge } from '../../kit/stuff.js';
import { marks, rub } from './marks.js';
const { sin, cos, PI, sqrt, asin } = Math,
  both = [-1, 1],
  ZX = -PI / 2,
  V = (x, y, z) => new T.Vector3(x, y, z),
  UP = V(0, 1, 0);
// Height of the body's origin; hood hinge [y, z] and place of the shoe; pin of the cylinder above the hinge; throw, rod.
export const MID = 1.75,
  HINGE = [4.08, 1.28],
  SHOULDER = 1.1,
  PIN = 0.47,
  THROW = 0.2,
  ROD = 1.9,
  SEAT = 0.74;
export const REST = [-34, 34].map((a) => (a * PI) / 180); // lean of the cylinders at rest, towards +x
export const LINE = [0, 6.0, 4.7],
  POLE = [3.7, 2.1];
export const STOUT = 1.2,
  HIP = [0.92, 0.24, 0],
  THIGH = 0.95,
  SHIN = 0.95,
  ANKLE = 0.52,
  MOUTH = 1.74,
  KICK = { at: [-1.66, 0.35, 0.25], long: 1.15, peg: -0.5 };
const EXH = [2.08, 1.15, -0.45],
  PIPE = [
    [0, 0, 0],
    [0.34, 0.0, 0],
    [0.58, 0.2, -0.04],
    [0.64, 0.72, -0.1],
  ];
// Height of the piston in its cylinder for a throw that points `a` away from it.
export const slider = (a) => THROW * cos(a) + sqrt(ROD ** 2 - (THROW * sin(a)) ** 2) - ROD + SEAT;
const lying = (x, y, z) => at(x, y, z, PI / 2, 0, 0),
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
  };
const arc = (r, a0, a1, n, x = 0, y = 0) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [x + r * sin(a), y + r * cos(a)];
  });
const pipe = (s) => new T.CatmullRomCurve3(PIPE.map(([x, y, z]) => V(s * x, y, z)));

export function makeModel() {
  const nodes = [
      { name: 'all', at: [0, 0, 0] },
      { name: 'body', parent: 'all', at: [0, MID, 0] },
      { name: 'crank', parent: 'body', at: [0, 2.9 - MID, 0], shade: 'body' },
    ],
    parts = [],
    b = new Board(),
    take = (...a) => parts.push(b.take(...a));
  crankcase(b, parts, take);
  crank(b, take);
  REST.forEach((a, i) => cylinder(b, nodes, take, a, i));
  both.forEach((s) => exhaust(b, nodes, take, s));
  // The kick-starter on his right: a brass lever about a pin across his hip, and a peg for the boot.
  nodes.push({ name: 'kick', parent: 'body', at: KICK.at, shade: 'kick' });
  b.plate([...arc(0.2, 0, PI, 8), [-KICK.long, -0.09], [-KICK.long, 0.09]], -0.2, -0.05, {
    at: at(0, 0, 0, 0, PI / 2, 0),
    bevel: 0.025,
  });
  b.turned(
    [
      [0.2, -0.05],
      [0.24, 0.02, 1],
      [0.24, 0.2, 1],
      [0.12, 0.26, 1],
      [0, 0.26],
    ],
    16,
    { at: at(0, 0, 0, 0, 0, PI / 2) },
  );
  take('kick', 'brass', 'kick lever', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });
  {
    const o = { at: at(-0.12, 0, KICK.long - 0.08, 0, 0, -PI / 2) };
    b.turned(
      [
        [0, -0.62],
        [0.1, -0.62, 1],
        [0.13, -0.58, 1],
        [0.13, 0.06, 1],
        [0, 0.1],
      ],
      12,
      o,
    );
    for (const k of [-0.48, -0.26])
      b.turned(
        [
          [0.13, k - 0.04],
          [0.155, k - 0.03, 1],
          [0.155, k + 0.03, 1],
          [0.13, k + 0.04],
        ],
        12,
        o,
      );
  }
  take('kick', 'steel', 'peg');
  const above = parts.length;
  both.forEach((s, i) => leg(b, nodes, parts, take, s, i));
  for (const p of parts.slice(above)) p.geometry.scale(STOUT, 1, STOUT);

  const scars = marks(nodes, parts);
  rub(parts);
  const pane = glass(
      new T.LatheGeometry(
        [
          [0.62, 0.68],
          [0.7, 0.67],
          [0.7, 1.28],
          [0.62, 1.28],
          [0.62, 0.68],
        ].map((p) => new T.Vector2(...p)),
        28,
      ),
      { strength: 0.13 },
    ),
    panes = new T.InstancedMesh(pane.geometry, pane.material, 2);
  Object.assign(panes, { renderOrder: 6, frustumCulled: false });
  const col = many(
      new T.LatheGeometry(
        [
          [0, 0],
          [0.6, 0],
          [0.6, 0.5],
          [0.6, 0.93],
          [0.54, 0.985],
          [0.3, 1.02],
          [0, 1.03],
        ].map((p) => new T.Vector2(...p)),
        24,
      ),
      2,
    ),
    balls = many(new T.IcosahedronGeometry(1, 2), 20),
    fire = flames();
  parts.push(
    { node: 'all', mesh: panes, name: 'glass' },
    { node: 'all', mesh: col.mesh, name: 'lava' },
    { node: 'all', mesh: balls.mesh, name: 'lava balls' },
    { node: 'body', mesh: fire.mesh, name: 'flames' },
  );
  const face = makeFace('saw', { node: 'body', size: 2.2, y: 2.88 - MID, z: 1.62 });
  parts.push(...face.parts);
  const mouths = both.map((s) => {
    const l = pipe(s);
    return { node: s < 0 ? 'exhR' : 'exhL', at: l.getPoint(1).toArray(), dir: l.getTangent(1).toArray() };
  });
  for (const p of parts) if (['glass', 'lava', 'lava balls', 'flames'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // Not his: a washing line with three wet little ones, for "Helps" only.
  const bx = (x, y, z, a, b, c) => new T.BoxGeometry(a, b, c).translate(x, y, z),
    join = (l) => {
      const o = new T.BufferGeometry();
      for (const k of ['position', 'normal'])
        o.setAttribute(
          k,
          new T.BufferAttribute(Float32Array.from(l.flatMap((g) => [...g.toNonIndexed().attributes[k].array])), 3),
        );
      return o;
    };
  const line = new T.Mesh(
    join([
      ...[-1, 1].flatMap((s) => [
        bx(s * POLE[0], LINE[1] / 2 + 0.05, POLE[1], 0.3, LINE[1] + 0.1, 0.3),
        bx(s * POLE[0], 0.12, POLE[1], 0.9, 0.24, 0.9),
        bx(s * POLE[0], LINE[1], (POLE[1] + LINE[2]) / 2, 0.24, 0.24, LINE[2] - POLE[1] + 0.3),
      ]),
      bx(0, LINE[1], LINE[2], 2 * POLE[0], 0.09, 0.09),
    ]),
    new T.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.85 }),
  );
  line.name = 'washing line';
  line.castShadow = line.receiveShadow = true;
  line.visible = false;
  parts.push({ node: 'all', mesh: line, name: 'washing line' });
  const wash = [0, 1, 2].map((i) => {
    nodes.push({ name: 'wash' + i, parent: 'all', at: [(i - 1) * 1.65, LINE[1], LINE[2]], shade: 'wash' + i });
    const g = new T.BoxGeometry(0.95, 0.95, 0.6, 4, 4, 3),
      q = g.attributes.position;
    for (let j = 0; j < q.count; j++) {
      const v = new T.Vector3().fromBufferAttribute(q, j);
      v.multiplyScalar(0.72 + 0.16 / v.length());
      q.setXYZ(j, v.x, v.y - 0.56, v.z);
    }
    g.computeVertexNormals();
    const m = sponge(g, { color: ['#d9a51f', '#e08a24', '#d9a51f'][i] }),
      extra = new T.Mesh(
        join([
          bx(-0.17, -0.5, 0.33, 0.12, 0.16, 0.06),
          bx(0.17, -0.5, 0.33, 0.12, 0.16, 0.06),
          bx(-0.25, -0.02, 0, 0.1, 0.28, 0.16),
          bx(0.25, -0.02, 0, 0.1, 0.28, 0.16),
        ]),
        new T.MeshStandardMaterial({ color: '#1a1512', roughness: 0.4 }),
      );
    m.add(extra);
    m.name = 'little one';
    m.castShadow = true;
    parts.push({ node: 'wash' + i, mesh: m, name: 'little one' });
    return m;
  });
  return {
    nodes,
    parts,
    line,
    wash,
    face,
    panes,
    col,
    balls,
    fire,
    mouths,
    marks: scars,
    mounts: both.map((s, i) => ({ node: 'head' + i, at: [s * 0.92, 0.98, 0], r: 0.5 })),
    core: { node: 'body', at: [0, 2.88 - MID, 1.62], r: 1.15 },
    sockets: [
      ...mouths.map((m, i) => ({
        fx: 'steam',
        node: m.node,
        live: 'smoke',
        i,
        o: { at: m.at, dir: m.dir, r: 0.22, tone: 'soot' },
      })),
      ...REST.map((_, i) => ({
        fx: 'steam',
        node: 'cyl' + i,
        live: 'puff',
        i,
        o: { at: [0, MOUTH, 0], dir: [0, 1, 0], r: 0.24 },
      })),
      { fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 5.1, 0], r: 1.5, size: 0.4 } },
    ],
  };
}

function crankcase(b, parts, take) {
  const y = (v) => v - MID,
    mirrored = (l) => [...l, ...l.toReversed().map(([x, v]) => [-x, v])].map(([x, v]) => [x, y(v)]);
  // One deep casting: narrow at the hips, as wide as a wrestler at the shoulders, a rib across its waist, and slabs for shoulders.
  b.plate(
    mirrored([
      [1.2, 1.7],
      [1.56, 2.1],
      [2.08, 2.72],
      [2.08, 3.72],
      [1.8, 4.0],
    ]),
    -1.22,
    1.25,
    { bevel: 0.08 },
  );
  for (const s of both)
    b.plate(
      [
        [2.02, 2.8],
        [2.2, 2.9],
        [2.2, 3.55],
        [2.02, 3.65],
      ].map(([x, v]) => [s * x, y(v)]),
      -0.95,
      0.95,
      { bevel: 0.05 },
    );
  b.plate(
    mirrored([
      [1.26, 1.84],
      [1.44, 2.06],
      [1.44, 3.72],
      [1.26, 3.9],
    ]),
    1.2,
    1.46,
    { bevel: 0.05 },
  );
  b.plate(circle(1.1, 16, 0, y(2.9)), -1.44, -1.2, { bevel: 0.05, band: 0.04 }, [circle(0.78, 20, 0, y(2.9))]);
  take('body', 'red', 'crankcase');
  b.turned(
    [
      [0.8, 1.235],
      [0, 1.235],
    ].reverse(),
    20,
    { at: at(0, y(2.9), 0, ZX, 0, 0) },
  );
  for (const s of both) b.box(s * SHOULDER, y(4.015), -0.05, 1.05, 0.03, 1.5, { bevel: 0.005 });
  take('body', 'dark', 'hollows');
  for (const s of both) {
    b.turned(
      [
        [0.42, 0.02],
        [0.42, 0.07, 1],
        [0.3, 0.08, 1],
        [0.24, 0.03],
      ],
      18,
      { at: at(s * SHOULDER, y(4.015), -0.05) },
    );
    b.turned(
      [
        [0, 0],
        [0.13, 0],
        [0.13, 0.1, 1],
        [0, 0.11],
      ],
      10,
      { at: at(s * SHOULDER, y(4.015), -0.05) },
    );
  }
  take('body', 'brass', 'rod bushes');
  // Hip block with the sockets of the legs, the lower knuckles of the hood hinge, the boss of the kick-starter.
  b.box(0, 0.02, 0, 2.5, 0.34, 1.7, { bevel: 0.05 });
  for (const s of both) {
    b.turned(
      [
        [0.3, -0.3],
        [0.46, -0.24, 1],
        [0.48, 0.1, 1],
        [0.4, 0.2],
      ],
      20,
      { at: at(s * HIP[0], HIP[1], 0) },
    );
    for (const k of [-0.38, 0.38]) {
      b.turned(
        [
          [0, -0.15],
          [0.13, -0.15, 1],
          [0.15, -0.13, 1],
          [0.15, 0.13, 1],
          [0.13, 0.15, 1],
          [0, 0.15],
        ],
        10,
        { at: at(s * SHOULDER + k, HINGE[0] - MID, HINGE[1], 0, 0, PI / 2) },
      );
      b.box(s * SHOULDER + k, HINGE[0] - MID - 0.12, HINGE[1] - 0.06, 0.3, 0.2, 0.2, { bevel: 0.02 });
    }
  }
  b.turned(
    [
      [0.36, 0],
      [0.36, 0.08, 1],
      [0.3, 0.1, 1],
      [0, 0.1],
    ],
    20,
    { at: at(KICK.at[0] + 0.22, KICK.at[1], KICK.at[2], 0, 0, PI / 2) },
  );
  take('body', 'black', 'hip block');
  b.plate(
    mirrored([
      [1.13, 1.98],
      [1.22, 2.07],
      [1.22, 3.68],
      [1.13, 3.77],
    ]),
    1.44,
    1.62,
    { bevel: 0.045, band: 0.06 },
  );
  take('body', 'yellow', 'face plate');
  [
    [-1.04, 2.16],
    [1.04, 2.16],
    [-1.04, 3.59],
    [1.04, 3.59],
  ].forEach(([x, v], i) => parts.push(...screw('body', { at: [x, y(v), 1.62], r: 0.095, spin: i * 1.3 + 0.4, n: 10 })));
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + 0.39;
    parts.push(
      ...rivet('body', {
        at: [0.94 * sin(a), y(2.9) + 0.94 * cos(a), -1.44],
        out: [0, 0, -1],
        r: 0.085,
        n: 8,
        gap: false,
      }),
    );
  }
  for (const s of both)
    parts.push(...bolt('body', { at: [s * 2.2, y(3.22), 0.62], out: [s, 0, 0], r: 0.16, gap: false }));
}

// What turns in his back: a toothed flywheel with a brass nut, just behind the ring.
function crank(b, take) {
  b.plate(cog(10, 0.58, 0.72, 0.62, 0.36), -1.38, -1.26, { bevel: 0.03 }, [
    circle(0.12, 10, 0.34, 0),
    circle(0.12, 10, -0.17, 0.29),
    circle(0.12, 10, -0.17, -0.29),
  ]);
  take('crank', 'steel', 'flywheel', roundZ(0, 0));
  b.turned(
    [
      [0, -1.56],
      [0.16, -1.55, 1],
      [0.24, -1.48, 1],
      [0.24, -1.3],
    ],
    8,
    { at: lying(0, 0, 0) },
  );
  take('crank', 'brass', 'nut', roundZ(0, 0));
}

function cylinder(b, nodes, take, a, i) {
  const N = (n) => n + i,
    side = a < 0 ? -1 : 1;
  nodes.push(
    { name: N('bank'), parent: 'body', at: [side * SHOULDER, HINGE[0] - MID, HINGE[1]], shade: 'body' },
    { name: N('cyl'), parent: N('bank'), at: [0, PIN, -HINGE[1]], turn: [0, 0, -a], shade: N('cyl') },
    { name: N('piston'), parent: N('cyl'), at: [0, slider(1), 0], shade: N('p') },
    { name: N('head'), parent: N('cyl'), at: [0, 0, 0], shade: N('cyl') },
    { name: N('flap'), parent: N('head'), at: [side * 0.52, MOUTH - 0.05, 0], shade: N('cyl') },
  );
  // Shoe: a thick slab with two round cheeks, and an arm to the hinge.
  const z = -HINGE[1];
  b.box(0, 0.08, z, 1.24, 0.2, 1.6, { bevel: 0.05 });
  b.box(0, 0.05, z + 0.96, 0.46, 0.16, 0.5, { bevel: 0.03 });
  b.turned(
    [
      [0, -0.2],
      [0.15, -0.2, 1],
      [0.15, 0.2, 1],
      [0, 0.2],
    ],
    10,
    { at: at(0, 0, 0, 0, 0, PI / 2) },
  );
  for (const e of both)
    b.plate(
      [...arc(0.38, -PI / 2, PI / 2, 8, 0, PIN), [0.52, 0.14], [-0.52, 0.14]],
      z + (e > 0 ? 0.5 : -0.74),
      z + (e > 0 ? 0.74 : -0.5),
      { bevel: 0.045 },
    );
  take(N('bank'), 'blue', 'shoe');
  for (const e of both)
    b.turned(
      [
        [0.2, 0.72],
        [0.2, 0.8, 1],
        [0.12, 0.84, 1],
        [0, 0.84],
      ],
      12,
      { at: at(0, PIN, z, (e * PI) / 2, 0, 0) },
    );
  take(N('bank'), 'steel', 'pin caps', {
    axis: [
      [0, PIN, z],
      [0, 0, 1],
    ],
  });
  // Neck on its pin, and the thick red collar: a cup for piston and glass.
  b.turned(
    [
      [0, -0.47],
      [0.33, -0.47, 1],
      [0.33, 0.47, 1],
      [0, 0.47],
    ],
    16,
    { at: lying(0, 0, 0) },
  );
  b.turned(
    [
      [0.4, 0.05],
      [0.44, 0.42],
    ],
    16,
  );
  take(N('cyl'), 'black', 'neck');
  b.plate(circle(0.86, 8, 0, 0, PI / 8), 0.38, 0.6, { at: at(0, 0, 0, ZX, 0, 0), bevel: 0.055 }, []);
  b.turned(
    [
      [0.8, 0.56],
      [0.8, 0.7, 1],
      [0.74, 0.74, 1],
      [0.64, 0.74, 1],
      [0.64, 0.58],
    ],
    24,
  );
  take(N('cyl'), 'red', 'collar');
  // What comes off: the glass, the cap that is as thick as a boxing glove, the clamp.
  b.plate(circle(0.9, 8, 0, 0, PI / 8), 1.2, 1.58, { at: at(0, 0, 0, ZX, 0, 0), bevel: 0.09 }, [circle(0.6, 20)]);
  b.turned(
    [
      [0.74, 1.56],
      [0.74, 1.62, 1],
      [0.66, 1.68, 1],
      [0.54, 1.68, 1],
      [0.52, 1.5],
    ],
    20,
  );
  take(N('head'), 'red', 'cap');
  b.turned(
    [
      [0.62, 1.55],
      [0, 1.55],
    ],
    20,
  );
  take(N('head'), 'dark', 'throat');
  // The mount: a brass bracket from collar to cap, with a wing bolt as big as a hand.
  {
    const o = { at: at(side * 0.76, 0, 0, 0, (side * PI) / 2, 0) };
    b.plate(
      [
        [-0.2, 0.46],
        [0.2, 0.46],
        [0.26, 0.6],
        [0.26, 1.36],
        [0.2, 1.5],
        [-0.2, 1.5],
        [-0.26, 1.36],
        [-0.26, 0.6],
      ],
      0.04,
      0.17,
      { ...o, bevel: 0.03 },
    );
    const w = o.at.clone().multiply(at(0, 0.98, 0.17, PI / 2, 0, 0));
    b.turned(
      [
        [0.19, 0],
        [0.19, 0.05, 1],
        [0.14, 0.07],
        [0.14, 0.18, 1],
        [0, 0.2],
      ],
      14,
      { at: w },
    );
    b.plate(
      [
        [-0.12, 0.05],
        [0.12, 0.05],
        [0.4, 0.18],
        [0.4, 0.34],
        [0.28, 0.38],
        [0.08, 0.22],
        [-0.08, 0.22],
        [-0.28, 0.38],
        [-0.4, 0.34],
        [-0.4, 0.18],
      ],
      -0.06,
      0.06,
      { at: w.clone().multiply(at(0, 0, 0, 0, PI / 2, 0)), bevel: 0.03 },
    );
  }
  take(N('head'), 'brass', 'clamp', {
    axis: [
      [side * 0.9, 0.98, 0],
      [1, 0, 0],
    ],
  });
  // Piston: a fat brass drum with one groove, and a stub of rod.
  b.turned(
    [
      [0.15, -0.5],
      [0.15, -0.1],
    ],
    10,
  );
  b.turned(
    [
      [0, -0.14],
      [0.54, -0.14],
      [0.61, -0.1, 1],
      [0.61, 0.0, 1],
      [0.55, 0.02],
      [0.55, 0.05],
      [0.61, 0.07, 1],
      [0.61, 0.13, 1],
      [0.54, 0.18, 1],
      [0.2, 0.18],
      [0.16, 0.14],
      [0, 0.14],
    ],
    24,
  );
  take(N('piston'), 'brass', 'piston', roundY);
  b.turned(
    [
      [0, -0.02],
      [0.6, -0.01],
      [0.6, 0.05, 1],
      [0.52, 0.1, 1],
      [0.15, 0.12],
      [0.12, 0.18, 1],
      [0, 0.19],
    ],
    18,
    { at: at(-side * 0.52, 0.0, 0) },
  );
  b.turned(
    [
      [0, -0.24],
      [0.11, -0.24, 1],
      [0.11, 0.24, 1],
      [0, 0.24],
    ],
    8,
    { at: lying(side * 0.1, 0.03, 0) },
  );
  take(N('flap'), 'brass', 'lid', {
    axis: [
      [-side * 0.52, 0, 0],
      [0, 1, 0],
    ],
  });
}

function exhaust(b, nodes, take, s) {
  const n = s < 0 ? 'exhR' : 'exhL',
    line = pipe(s),
    end = line.getPoint(1),
    d = line.getTangent(1),
    seat = (u, p = line.getPoint(u)) =>
      new T.Matrix4().compose(p, new T.Quaternion().setFromUnitVectors(UP, line.getTangent(u)), V(1, 1, 1));
  nodes.push({ name: n, parent: 'body', at: [s * EXH[0], EXH[1], EXH[2]], shade: n });
  b.hose(
    PIPE.map(([x, y, z]) => [s * x, y, z]),
    0.33,
    14,
    { steps: 8 },
  );
  b.plate(circle(0.5, 8, 0, 0, PI / 8), -0.02, 0.16, { at: at(0, 0, 0, 0, (s * PI) / 2, 0), bevel: 0.04 });
  take(n, 'blue', 'exhaust', { axis: [end.toArray(), d.toArray()] });
  b.turned(
    [
      [0.33, -0.22],
      [0.42, -0.2, 1],
      [0.44, -0.14, 1],
      [0.44, 0.08, 1],
      [0.4, 0.12, 1],
      [0.31, 0.12, 1],
      [0.29, -0.08],
    ],
    18,
    { at: seat(1) },
  );
  take(n, 'steel', 'lip', { axis: [end.toArray(), d.toArray()] });
  b.turned(
    [
      [0.32, -0.05],
      [0, -0.05],
    ],
    16,
    { at: seat(1) },
  );
  take(n, 'dark', 'pipe mouth');
}

function leg(b, nodes, parts, take, s, i) {
  const N = (n) => n + i,
    turned = (z = {}) => ({ at: at(0, 0, 0, 0, PI / 2, 0), ...z });
  nodes.push(
    { name: N('thigh'), parent: 'all', at: [s * HIP[0], MID + HIP[1], 0], shade: N('t') },
    { name: N('shin'), parent: 'all', at: [s * HIP[0], ANKLE + SHIN, 0.4], shade: N('s') },
    { name: N('foot'), parent: 'all', at: [s * 1.05, ANKLE, 0], turn: [0, s * 0.2, 0], shade: N('f') },
  );
  const oct = (y, w, d, c) =>
    both.flatMap((e) =>
      both.flatMap((f) => [
        [e * (w - c), y, f * d],
        [e * w, y, f * (d - c)],
      ]),
    );
  b.turned(
    [
      [0.33, -0.15],
      [0.36, 0],
      [0.33, 0.15],
      [0.2, 0.3],
      [0, 0.36],
    ],
    12,
  );
  take(N('thigh'), 'black', 'hip ball');
  b.block([...oct(-0.2, 0.34, 0.34, 0.12), ...oct(-0.62, 0.43, 0.42, 0.14)], { bevel: 0.04 });
  b.plate(circle(0.3, 10, 0, -THIGH), -0.2, 0.2, turned({ bevel: 0.04 }));
  b.box(0, -0.7, 0, 0.38, 0.4, 0.5, { bevel: 0.03 });
  take(N('thigh'), 'blue', 'thigh');
  // Knee: two cheeks on the shin hug the thigh; a red cap in front.
  for (const e of both)
    b.plate(
      [...arc(0.33, -PI / 2, PI / 2, 6), [0.33, -0.42], [-0.33, -0.42]],
      e > 0 ? 0.22 : -0.4,
      e > 0 ? 0.4 : -0.22,
      turned({ bevel: 0.03 }),
    );
  b.block([...oct(-0.34, 0.41, 0.36, 0.12), ...oct(-0.78, 0.49, 0.44, 0.14)], { bevel: 0.045 });
  take(N('shin'), 'blue', 'shin');
  b.block(
    [
      [0.26, 0.3, 1],
      [-0.36, 0.34, 1.1],
      [0.2, 0.46, 0.8],
      [-0.28, 0.5, 0.8],
    ].flatMap(([y, z, x]) => both.map((e) => [e * x * 0.36, y, z])),
    { bevel: 0.04 },
  );
  take(N('shin'), 'red', 'knee cap');
  parts.push(...pin(N('shin'), { from: [-0.4, 0, 0], to: [0.4, 0, 0], caps: 0.17, r: 0.1, bare: true, n: 10 }));

  const Y = (y) => y - ANKLE,
    plan = (w, back, mid, tip, y, nose = 0.7) => [
      [-w, Y(y), back],
      [w, Y(y), back],
      [w, Y(y), mid],
      [w * nose, Y(y), tip],
      [-w * nose, Y(y), tip],
      [-w, Y(y), mid],
    ];
  b.plate(
    plan(0.6, -0.7, 0.72, 1.08, 0).map(([x, , z]) => [x, -z]),
    0.03 - ANKLE,
    0.15 - ANKLE,
    { at: at(0, 0, 0, ZX, 0, 0), bevel: 0.025 },
  );
  for (let k = 0; k < 3; k++) b.box(0, Y(0.025), -0.46 + k * 0.55, 0.95, 0.05, 0.36, { bevel: 0.012 });
  take(N('foot'), 'black', 'sole');
  b.block(
    [
      ...plan(0.58, -0.68, 0.7, 1.05, 0.14),
      ...plan(0.56, -0.66, 0.66, 1.0, 0.36),
      ...plan(0.44, -0.52, 0.2, 0.34, 0.66, 0.85),
    ],
    { bevel: 0.05 },
  );
  take(N('foot'), 'blue', 'boot');
  b.block(
    [
      [0.42, 0.13, 1.09],
      [0.42, 0.4, 1.06],
      [0.38, 0.52, 0.72],
      [0.52, 0.13, 0.86],
      [0.42, 0.3, 0.6],
    ].flatMap(([x, y, z]) => both.map((e) => [e * x, Y(y), z])),
    { bevel: 0.035 },
  );
  take(N('foot'), 'blue', 'toe cap');
  b.turned(
    [
      [0.4, Y(0.6)],
      [0.4, Y(0.7), 1],
      [0.37, Y(0.72), 1],
      [0.35, Y(0.72)],
      [0.33, 0.24],
      [0.24, 0.34],
      [0, 0.4],
    ],
    12,
  );
  take(N('foot'), 'black', 'boot cuff');
}

// Many pieces of lava in one draw, each with its own heat.
function many(g, n) {
  const m = lava(new T.BufferGeometry()).material,
    mesh = new T.InstancedMesh(g, m, n),
    hot = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2),
    old = m.onBeforeCompile;
  for (let i = 0; i < n; i++) hot.setXY(i, 1, i * 3.7);
  g.setAttribute('hot', hot);
  m.onBeforeCompile = (s) => {
    old(s);
    s.vertexShader = s.vertexShader
      .replace('varying vec3 vP;', 'varying vec3 vP;attribute vec2 hot;varying float vHot;')
      .replace(
        'vP=position;',
        'vHot=hot.x;vP=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz))*.62+hot.y;',
      );
    s.fragmentShader = s.fragmentShader
      .replace('uniform float uPow;', 'varying float vHot;')
      .replace('smoothstep(.30,.02,e)', 'smoothstep(.17,.03,e)')
      .replace('vec3(.05,.028,.022)*(.6+r)', 'vec3(.055,.02,.013)*(.5+r)')
      .replaceAll('uPow', 'vHot')
      .replace('vec3(2.6,.50,.03)', 'vec3(.95,.13,.002)')
      .replace('vec3(2.2,1.5,.35)', 'vec3(.9,.42,.02)')
      .replace('vec3(.35,.04,0.)', 'vec3(.22,.02,0.)');
  };
  m.customProgramCacheKey = () => 'magma-lava';
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  const none = new T.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < n; i++) mesh.setMatrixAt(i, none);
  return {
    mesh,
    heat(i, k) {
      hot.setX(i, k);
      hot.needsUpdate = true;
    },
  };
}
// Two tongues of flame in one draw: tapering sleeves that lick and tear, white heart to red tip. `at` = where they burn, `power` 0..1.4.
function flames() {
  const P = [],
    I = [],
    n = 9,
    m = 10;
  for (const s of [0, 1])
    for (const layer of [0, 1]) {
      const o = P.length / 4;
      for (let j = 0; j <= n; j++) for (let k = 0; k <= m; k++) P.push(k / m, j / n, s, layer);
      for (let j = 0; j < n; j++)
        for (let k = 0; k < m; k++) {
          const a = o + j * (m + 1) + k;
          I.push(a, a + 1, a + m + 2, a, a + m + 2, a + m + 1);
        }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('q', new T.Float32BufferAttribute(P, 4));
  g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((P.length / 4) * 3), 3));
  g.setIndex(I);
  const u = { uT: clock, uA: { value: [new T.Matrix4(), new T.Matrix4()] }, uK: { value: new T.Vector2() } };
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `attribute vec4 q;uniform mat4 uA[2];uniform vec2 uK;uniform float uT;varying vec3 vQ;
    void main(){float k=q.z<.5?uK.x:uK.y,h=q.y,a=q.x*6.2832,t=uT*(9.+3.*q.z);float r=.36*(1.-.42*q.w)*sin(min(h*1.5+.5,1.57))*(1.-h*h*h)*(1.+.22*sin(a*3.+h*7.-t*1.7)*h+.14*sin(a*2.-h*11.+t*2.3)*h)*(.55+.45*min(k,1.4));
    float L=(.3+1.3*k)*(1.-.32*q.w)*(1.+.12*sin(t*3.1+a));vec3 p=vec3(cos(a)*r+.16*h*h*sin(t*1.3+h*4.)*k,h*L,sin(a)*r+.13*h*h*cos(t*1.1+h*5.)*k)*step(.02,k);
    vec4 w=(q.z<.5?uA[0]:uA[1])*vec4(p,1.);vQ=vec3(q.x,h,q.w);gl_Position=projectionMatrix*modelViewMatrix*w;}`,
    fragmentShader: `varying vec3 vQ;uniform float uT;void main(){float h=vQ.y,a=vQ.x*6.2832,n=.5+.5*sin(a*3.+h*9.-uT*15.),cut=smoothstep(.0,.08,1.-h-.32*n*h);vec3 c=mix(vec3(1.,.55,.06),vec3(1.,.17,.01),smoothstep(.12,.62,h+.15*n));c=mix(c,vec3(.6,.03,.005),smoothstep(.6,1.,h));if(vQ.z>.5)c=mix(vec3(1.,.9,.5),vec3(1.,.5,.05),h);gl_FragColor=vec4(c*1.2,cut*(vQ.z>.5?.95:.8));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  return { mesh, at: u.uA.value, power: u.uK.value };
}
