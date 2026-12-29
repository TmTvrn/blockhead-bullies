// Props of Helps, hidden otherwise: the fallen tree that lies across the way, a flower, the little ones, and what holds the tree on his horns:
// two saddles on their backs, a strap of blue rubber with a bolt that does not fit on the left one, a patch on the right one.
import * as T from 'three';
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { little } from '../../kit/little.js';
const { PI, atan2, floor, sin } = Math;

// Where the tree lies, seen from him: the middle of its trunk. Root and crown hold it that high; just there the backs of his horns come under it.
export const TREE = { y: 1.95, z: 6.0, r: 0.6 };
// He stands back a little and turned, so that there is room for the tree and the way.
export const PLACE = { away: -2.1, aside: -0.27 };
export const FLOWER = [-0.55, 6.15];

const BARK = ['#6f4526', '#80522d', '#643c20'],
  CUT = '#d9a765',
  LEAF = ['#3f8f2c', '#2f7a26', '#54a033'],
  HEART = '#1d4f1c',
  STEEL = '#d2cdc6',
  WORN = new T.Color('#d8cdbb');
const rnd = (n) => {
  const v = sin(n * 127.1 + 11.3) * 43758.5453;
  return v - floor(v);
};

// Bodies of one colour each, gathered into one mesh. `worn`: a few of its edges are rubbed pale.
function painter(b, material) {
  const bits = [];
  return {
    // A plain body of three.js, flat facets.
    add(color, g, at) {
      if (at) g.applyMatrix4(at);
      g = g.index ? g.toNonIndexed() : g;
      g.computeVertexNormals();
      const n = g.attributes.position.count,
        hue = new T.Color(color);
      g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
      for (let i = 0; i < n; i++) g.attributes.color.setXYZ(i, hue.r, hue.g, hue.b);
      g.setIndex(Array.from({ length: n }, (_, i) => i));
      bits.push(g);
    },
    bit(color, worn = 0.28) {
      const g = b.take('prop', 'red').geometry,
        P = g.attributes.position,
        E = g.attributes.edge,
        hue = new T.Color(),
        c = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) {
        hue.set(color);
        if (E.getX(i) > 0.9 && rnd(P.getX(i) * 3 + P.getY(i) * 7 + P.getZ(i) * 5) > 1 - worn) hue.lerp(WORN, 0.55);
        hue.toArray(c, i * 3);
      }
      g.setAttribute('color', new T.BufferAttribute(c, 3));
      bits.push(g);
    },
    mesh(name, shift = [0, 0, 0]) {
      const g = new T.BufferGeometry(),
        index = [];
      let k = 0;
      for (const x of bits) {
        for (const i of x.index.array) index.push(i + k);
        k += x.attributes.position.count;
      }
      for (const a of ['position', 'normal', 'color'])
        g.setAttribute(a, new T.BufferAttribute(Float32Array.from(bits.flatMap((x) => [...x.attributes[a].array])), 3));
      g.setIndex(index);
      g.translate(...shift);
      bits.length = 0;
      const m = new T.Mesh(g, material);
      m.name = name;
      m.castShadow = m.receiveShadow = true;
      return m;
    },
  };
}

const slab = (w, h, d) => new T.BoxGeometry(w, h, d);
// A bunch of leaves: a dark heart, and round it big single leaves, folded along the rib, that stand off a little.
function bunch(add, [x, y, z], r, seed) {
  const o = at(x, y, z);
  add(HEART, new T.IcosahedronGeometry(r * 0.8, 0), o);
  const n = 17,
    halves = [[], []];
  for (let i = 0; i < n; i++) {
    const up = 1 - (2 * i + 1) / n,
      a = i * 2.4 + seed,
      m = o
        .clone()
        .multiply(at(0, 0, 0, 0, a, 0))
        .multiply(at(0, 0, 0, Math.acos(up) - 0.35 * rnd(i + seed), 0, 0))
        .multiply(at(0, r * (0.72 + 0.12 * rnd(i * 3 + seed)), 0, 0, 0.5 * sin(i * 5), 0)),
      l = r * 0.72,
      p = [
        [0, 0, -0.5 * l],
        [0, 0.02, 0.75 * l],
        [-0.42 * l, 0.16, 0],
        [0.42 * l, 0.16, 0],
      ].map((q) => new T.Vector3(...q).applyMatrix4(m));
    halves[0].push(p[0], p[1], p[2]);
    halves[1].push(p[0], p[3], p[1]);
  }
  halves.forEach((h, i) => add(LEAF[(i + seed) % 3], new T.BufferGeometry().setFromPoints(h)));
}

// The trunk lies along x, its middle at the origin. Root plate at his right, crown at his left: they carry it.
function tree(b, { add, bit, mesh }) {
  const { y: H, r: R } = TREE,
    along = (x) => at(x, 0, 0, 0, 0, -PI / 2);
  b.turned(
    [
      [R * 1.25, -4.1],
      [R, -2.9],
      [R * 0.98, 1],
      [R * 0.78, 4.0],
    ],
    9,
    { at: along(0) },
  );
  bit(BARK[1], 0);
  for (const [x, a, l] of [
    [-2.2, 0.35, 1.5],
    [-0.1, 0.95, 1.9],
    [1.9, 0.45, 1.3],
    [0.7, 1.5, 1.2],
    [-1.6, 1.4, 1.1],
  ])
    add(BARK[2], slab(l, 0.09, 0.08), at(0, 0, 0, -a, 0, 0).multiply(at(x, 0, R * 0.97, 0, 0, -0.03)));
  // A sawn-off branch: its pale end looks up.
  const branch = at(-0.35, R * 0.8, 0.1, 0.3, 0, 0.35);
  add(BARK[0], new T.CylinderGeometry(0.17, 0.22, 0.8, 7, 1, true).translate(0, 0.3, 0), branch);
  add(CUT, new T.CircleGeometry(0.17, 7).rotateX(-PI / 2).translate(0, 0.7, 0), branch);
  // The root plate; its roots stand out all round, the lowest one down to the floor.
  b.turned(
    [
      [0.4, -0.3],
      [1.0, -0.12],
      [0.62, 0.4],
    ],
    9,
    { at: along(-4.2) },
  );
  bit(BARK[2], 0);
  for (let i = 0; i < 9; i++) {
    const l = i === 0 ? H : 1.35 + 0.35 * rnd(i),
      root = new T.CylinderGeometry(0.07, 0.24, l - 0.5, 4, 1, true).translate(0, 0.5 + (l - 0.5) / 2, 0);
    add(BARK[i % 2], root, at(-4.25 - 0.1 * rnd(i + 4), 0, 0, PI + (i * 2 * PI) / 9, 0, 0));
  }
  // The crown; its lowest bunch lies on the floor.
  [
    [4.45, -H + 1.0, 0.15, 0.92],
    [4.2, 0.35, -0.25, 1.0],
    [4.95, -0.3, 0.6, 0.72],
  ].forEach(([x, y, z, r], i) => bunch(add, [x, y, z], r, i));
  return mesh('fallen tree');
}

function flower(b, { add, mesh }) {
  add(LEAF[2], new T.CylinderGeometry(0.05, 0.07, 0.62, 5, 1, true).translate(0, 0.37, 0));
  for (const s of [1, -1]) add(LEAF[1], slab(0.36, 0.05, 0.18), at(0.17 * s, 0.28, 0, 0, 0.6, 0.35 * s));
  for (let i = 0; i < 6; i++)
    add('#f4ead2', slab(0.34, 0.08, 0.26), at(0, 0.66, 0, 0.35, (i * PI) / 3, 0).multiply(at(0.27, 0, 0)));
  add('#e58a1c', new T.CylinderGeometry(0.13, 0.17, 0.18, 7).translate(0, 0.72, 0), at(0, 0, 0, 0.1, 0, 0));
  return mesh('flower');
}

// Saddles on the backs of the horns, drawn as he stands at rest. horn: { on, dir, grip, pin, seat }, see model.js.
function mends(b, { add, bit, mesh }, { on, dir, grip, pin, seat, axle }) {
  const { r } = TREE;
  for (const s of [1, -1]) {
    const [x] = on(1, seat.t, 0),
      T0 = at(pin[0] * s, pin[1], 0, 0, 0, -s * grip).multiply(at(-pin[0] * s, -pin[1], 0)),
      on3 = (X, Y, z, a = 0) => T0.clone().multiply(at(X * s, Y, z, 0, 0, a)),
      middle = at(x * s, seat.y, seat.z);
    // A floor on the horn and a wall on either side of the trunk.
    b.box(0, 0, r + 0.12, 0.84, 1.7, 0.22, { at: middle, bevel: 0.05 });
    bit('#1a3a86');
    for (const e of [1, -1])
      add('#1a3a86', slab(0.8, 0.2, 0.62), middle.clone().multiply(at(0, e * (r + 0.13), r - 0.1)));
    if (s > 0) {
      for (const a of [0.42, 0.62]) {
        const [X, Y] = on(0, a, 0),
          e = dir(0);
        add('#2450b4', slab(1.24, 0.22, 1.12), on3(X, Y, pin[2], atan2(-e[0] * s, e[1])));
      }
      const [X, Y] = on(0, 0.52, 0.1),
        bolt = new T.CylinderGeometry(0.31, 0.36, 0.28, 6).translate(0, 0.14, 0);
      add(STEEL, bolt, on3(X, Y, pin[2] + 0.5).multiply(at(0, 0, 0, PI / 2, 0, 0)));
    } else {
      const [X, Y] = on(1, 0.35, 0);
      b.box(0, 0, 0, 0.86, 0.66, 0.12, { at: on3(X, Y, pin[2] + 0.5, 0.3), bevel: 0.04 });
      bit('#c79a3e');
      for (const i of [-0.3, 0.3])
        add(STEEL, slab(0.14, 0.14, 0.08), on3(X, Y, pin[2] + 0.57, 0.3).multiply(at(i, 0, 0, 0, 0, 0.6)));
    }
  }
  return mesh(
    'mends',
    axle.map((v) => -v),
  );
}

export function props(horn) {
  const b = new Board(),
    paint = painter(
      b,
      new T.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.58,
        clearcoat: 0.3,
        clearcoatRoughness: 0.4,
        side: T.DoubleSide,
      }),
    ),
    out = {
      mends: mends(b, paint, horn),
      tree: tree(b, paint),
      flower: flower(b, paint),
      kids: little(3),
    };
  out.flower.position.set(FLOWER[0], 0, FLOWER[1]);
  // When he bursts they go out with him and do not fly.
  for (const n in out) {
    out[n].visible = false;
    out[n].userData.stays = true;
  }
  return out;
}
