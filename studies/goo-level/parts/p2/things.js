// Pictures of what moves in parts 1 and 2. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }); beats the gray one of the same name.
// dominoes, chime, updrip (part 1) · sluice, raft, gum, scale (part 2). Skins: toy (deck), sluice, shutter, raft, bar, dish. Shapes come from view/decor/p12-kit.js.

import { bolt, box, brass, column, deck, lantern, merge, pipe, ring, smooth } from '../../view/shapes/lacquer.js';
import * as T from 'three';
import { many } from '../../view/shapes/instanced.js';
import { put } from '../p1/things.js';

const { PI, cos, sin, min, abs, max } = Math;

const TAU = PI * 2;

const flat = (K) => K.at(0, 0, 0, -PI / 2, 0, 0);

export const skins = {
  toy: (K, s, ctx) => {
    brass(ctx);
    s.down ??= s.partId === 'p1' ? 24.5 : 30;
    return deck(K, s);
  },
  // The wall beside the shutter: a heavy plate with a frame, ribs and a round window
  sluice: (K, s) => {
    const v = new K.Board(),
      g = new K.Board(),
      l = new K.Board(),
      st = new K.Board(),
      h = s.depth,
      w = s.w;
    v.box(0, -h / 2, 0, w, h, s.d * 0.7, { bevel: 0.08 });
    for (const y of [-0.22, -h + 0.25]) v.box(0, y, 0, w + 0.12, 0.44, s.d + 0.1, { bevel: 0.09 });
    for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) v.box(x, -h / 2, 0, 0.32, h - 0.6, s.d, { bevel: 0.07 });
    for (const e of [-1, 1]) {
      const M = K.at(0, -h * 0.4, e * s.d * 0.35, e > 0 ? PI / 2 : -PI / 2, 0, 0);
      g.turned(
        [
          [0.42, 0],
          [0.58, 0.02, 1],
          [0.6, 0.1, 0.4],
          [0.5, 0.16, 1],
          [0.42, 0.12],
        ],
        32,
        { at: M },
      );
      l.turned(
        [
          [0.44, 0.03],
          [0.3, 0.1],
          [0, 0.13],
        ],
        24,
        { at: M },
      );
    }
    for (const e of [-1, 1])
      for (const y of [-0.22, -h + 0.25])
        for (const x of [-w * 0.36, w * 0.36])
          st.turned(
            [
              [0.1, 0],
              [0.1, 0.03, 1],
              [0.06, 0.06, 0.4],
              [0, 0.065],
            ],
            12,
            { at: K.at(x, y, e * (s.d / 2 + 0.045), (e * PI) / 2, 0, 0) },
          );
    return [v.take('violet'), g.take('brass'), l.take('amber'), st.take('steel')];
  },
  shutter: (K) => {
    const v = new K.Board(),
      g = new K.Board(),
      b = new K.Board(),
      c = new K.Board(),
      h = 4.4,
      F = K.at(0, 0, -0.16);
    v.plate(
      [
        [-1.85, -h],
        [1.85, -h],
        [1.85, 0],
        [-1.85, 0],
      ],
      0,
      0.32,
      { bevel: 0.05, at: F },
      [Array.from({ length: 32 }, (_, i) => [0.62 * cos((i * TAU) / 32), -1.6 + 0.62 * sin((i * TAU) / 32)])],
    );
    for (const y of [-0.3, -2.75, -3.45]) v.box(0, y, 0, 3.6, 0.26, 0.52, { bevel: 0.06 });
    g.box(0, -h + 0.13, 0, 3.74, 0.3, 0.56, { bevel: 0.07 });
    for (const e of [-1, 1])
      g.turned(
        [
          [0.6, 0],
          [0.8, 0.02, 1],
          [0.82, 0.12, 0.4],
          [0.7, 0.18, 1],
          [0.6, 0.14],
        ],
        32,
        { at: K.at(0, -1.6, e * 0.14, (e * PI) / 2, 0, 0) },
      );
    c.turned(
      [
        [0, -0.03],
        [0.62, -0.03],
        [0.62, 0.03],
        [0, 0.03],
      ],
      32,
      { at: K.at(0, -1.6, 0, PI / 2, 0, 0) },
    );
    // the arm that sits on the sponge in the glass
    g.hose(
      [
        [1.5, -h + 0.25, 0.2],
        [2.2, -h + 0.32, 1.1],
        [2.7, -h + 0.32, 1.55],
      ],
      0.13,
      12,
      {},
    );
    v.turned(
      [
        [0, -h],
        [0.7, -h, 1],
        [0.76, -h + 0.05, 1],
        [0.76, -h + 0.18, 1],
        [0.3, -h + 0.26],
        [0.2, -h + 0.5, 1],
        [0, -h + 0.52],
      ],
      32,
      { at: K.at(2.7, 0, 1.55) },
    );
    b.box(0, 0.12, 0, 0.5, 0.3, 0.3, { bevel: 0.05 });
    return [v.take('violet'), g.take('brass'), b.take('steel'), c.take('clear')];
  },
  raft: () => [], // drawn by its thing: it dips its nose
  // A round pipe across the canal, in a coat of foam where the raft comes by
  bar: (K, s) => {
    const r = 0.35,
      h = s.d / 2,
      out = pipe(
        K,
        [
          [0, -r, -h],
          [0, -r, h],
        ],
        r - 0.02,
        { every: s.pipe ? 2.6 : 2.75, ends: true },
      ),
      b = new K.Board(),
      M = K.at(0, -r, 0, PI / 2, 0, 0);
    void b;
    void M;
    for (const e of s.pipe ? [-1] : [-1, 1]) out.push(...column(K, 0, e * (h - 0.35), 0.42, -4.6, -r * 2 + 0.05));
    return merge(out);
  },
  dish: () => [], // both pans of a scale are drawn by the scale
};

const circle = (r, n = 32) => Array.from({ length: n }, (_, i) => [r * cos((i * TAU) / n), r * sin((i * TAU) / n)]);

// ---- part 2
export const sluice = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape,
    { x, y, z } = t.at,
    v = new K.Board(),
    g = new K.Board(),
    c = new K.Board(),
    pot = t.pot,
    M = K.at(pot.x, y, pot.z),
    H = 5.9;
  // guide posts, a yoke and a wheel on top; the glass with its sponge
  for (const e of [-1, 1]) {
    v.box(x + e * 2.05, y + 3.9, z, 0.42, 7.8, 0.72, { bevel: 0.07 });
    g.box(x + e * 2.05, y + 3.9, z + 0.37, 0.1, 7.4, 0.05, { bevel: 0.015 });
    g.box(x + e * 2.05, y + 3.9, z - 0.37, 0.1, 7.4, 0.05, { bevel: 0.015 });
  }
  v.box(x, y + 7.95, z, 5, 0.6, 0.95, { bevel: 0.1 });
  g.box(x, y + 7.58, z, 4.6, 0.1, 0.8, { bevel: 0.03 });
  v.turned(
    [
      [0.3, 8.2],
      [0.55, 8.24, 1],
      [0.6, 8.5],
      [0.4, 8.7, 1],
      [0, 8.75],
    ],
    28,
    { at: K.at(x, y, z) },
  );
  c.turned(
    [
      [0.92, 0.12],
      [1, 0.12],
      [1, H, 1],
      [0.92, H, 1],
      [0.92, 0.12],
    ],
    40,
    { at: M },
  );
  v.turned(
    [
      [0, 0],
      [1.28, 0],
      [1.3, 0.06, 1],
      [1.3, 0.2, 1],
      [1.02, 0.3],
      [0, 0.3],
    ],
    40,
    { at: M },
  );
  g.turned(
    [
      [1, 0.28],
      [1.1, 0.3, 1],
      [1.1, 0.42, 1],
      [1, 0.44],
    ],
    40,
    { at: M },
  );
  for (const h of [H - 0.16, H * 0.5])
    g.turned(
      [
        [0.98, h],
        [1.07, h + 0.02, 1],
        [1.07, h + 0.12, 1],
        [0.98, h + 0.14],
      ],
      40,
      { at: M },
    );
  ctx.still(t.partId, [v.take('violet'), g.take('brass'), c.take('clear')]);
  ctx.light(t.partId, '#ffb35a', 14, [x, y + 5, z + 2.5], 11);
  ctx.on('sluice', (e) => {
    for (const q of [-1.6, 0, 1.6]) ctx.fx?.emit?.('puff', { x: e.x + q, y: y + 0.6, z: z + 0.5, kind: 'steam', n: 5 });
  });
  return {};
};

// The hook over the last gap hangs from an arm of its own: over it runs the chute. thing.mast = [x, y, z] of its foot.
export const crane = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape,
    [mx, my, mz] = t.mast,
    { x, y, z } = t.at,
    UP = y + 0.95 - my,
    l = Math.hypot(x - mx, z - mz),
    a = Math.atan2(x - mx, z - mz),
    v = new K.Board(),
    g = new K.Board();
  v.turned(
    [
      [0.8, 0],
      [0.84, 0.06, 1],
      [0.84, 0.26, 1],
      [0.5, 0.42],
      [0.34, 1],
      [0.3, UP - 0.7],
      [0.5, UP - 0.4, 1],
      [0.5, UP + 0.2, 1],
      [0.3, UP + 0.4],
      [0, UP + 0.45],
    ],
    28,
    {},
  );
  for (const e of [-1, 1]) {
    g.hose(
      [
        [e * 0.2, UP - 0.05, -1.4],
        [e * 0.2, UP - 0.05, l + 0.35],
      ],
      0.075,
      10,
      {},
    );
    g.hose(
      [
        [e * 0.2, UP - 1.5, 0.3],
        [e * 0.2, UP - 0.1, 2.6],
      ],
      0.06,
      8,
      {},
    );
  }
  for (let i = 0; i < l; i += 0.9) v.box(0, UP - 0.05, i, 0.46, 0.09, 0.09, { bevel: 0.02 });
  v.box(0, UP - 0.15, -1.3, 0.8, 0.8, 0.8, { bevel: 0.1 });
  v.turned(
    [
      [0, -0.13],
      [0.3, -0.12, 1],
      [0.24, 0],
      [0.3, 0.12, 1],
      [0, 0.13],
    ],
    24,
    { at: K.at(0, UP - 0.05, l, 0, 0, PI / 2) },
  );
  ctx.still(t.partId, [v.take('violet'), g.take('brass')], K.at(mx, my, mz, 0, a, 0));
  g.hose(
    smooth(
      [
        [0, 0.95, 0],
        [0, 0.34, 0],
      ],
      0.3,
    ),
    0.035,
    8,
    {},
  );
  g.turned(
    [
      [0, 0.2],
      [0.16, 0.22, 1],
      [0.18, 0.36],
      [0.08, 0.44, 1],
      [0, 0.45],
    ],
    20,
    {},
  );
  const s = new K.Board();
  s.hose(
    smooth(
      [
        [0, 0.24, 0],
        [0, 0.08, 0],
        [0.26, -0.06, 0],
        [0.24, -0.34, 0],
        [-0.02, -0.44, 0],
        [-0.26, -0.26, 0],
        [-0.24, -0.08, 0],
      ],
      0.08,
    ),
    0.085,
    12,
    {},
  );
  const o = ctx.moving(t.partId, [g.take('brass'), s.take('steel')]),
    p = new T.Vector3();
  o.rotation.y = a;
  return {
    tick() {
      o.rotation.set(t.lean.z * 0.6, a, -t.lean.x * 0.6, 'YXZ');
      p.set(0, 0.95, 0).applyEuler(o.rotation);
      o.position.set(x - p.x, y + 0.95 - p.y, z - p.z);
    },
  };
};

const raftParts = (K, s) => {
  const v = new K.Board(),
    f = new K.Board(),
    g = new K.Board(),
    b = new K.Board(),
    F = flat(K),
    w = s.w,
    d = s.d;
  v.plate(box(w, d, 0.7), -0.34, 0.01, { bevel: 0.07, band: 0.04, at: F }, [box(w - 0.6, d - 0.6, 0.45)]);
  g.plate(box(w - 0.56, d - 0.56, 0.45), -0.2, 0.004, { bevel: 0.015, at: F }, [box(w - 0.7, d - 0.7, 0.4)]);
  for (let i = 0; i < 6; i++) {
    const x = -(w - 0.78) / 2 + ((i + 0.5) * (w - 0.78)) / 6;
    f.box(x, -0.1, 0, (w - 0.78) / 6 - 0.045, 0.19, d - 0.8, { bevel: 0.025 });
  }
  for (const z of [-1.35, 1.35]) {
    const M = K.at(0, -0.72, z, 0, 0, PI / 2);
    b.turned(
      [
        [0, -2.5],
        [0.38, -2.48, 1],
        [0.5, -2.3],
        [0.5, 2.3],
        [0.38, 2.48, 1],
        [0, 2.5],
      ],
      28,
      { at: M },
    );
    for (const y of [-1.7, 0, 1.7])
      g.turned(
        [
          [0.5, y - 0.09],
          [0.545, y - 0.07, 1],
          [0.545, y + 0.07, 1],
          [0.5, y + 0.09],
        ],
        28,
        { at: M },
      );
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) bolt(K, g, x * (w / 2 - 0.3), 0.01, z * (d / 2 - 0.3), 0.11);
  const l = lantern(K, 2.1, 0.5).map((p) => {
    p.geometry.applyMatrix4(K.at(w / 2 - 0.35, 0, -d / 2 + 0.75, 0, 0.6, 0));
    return p;
  });
  return merge([v.take('violet'), f.take('floor'), g.take('brass'), b.take('foam'), ...l]);
};

export const raft = (ctx, t) => {
  brass(ctx);
  ctx.on('jet', (e) => {
    ctx.effects?.splash?.({ x: e.x - 1.2, y: e.y - 0.9, z: e.z }, 0.9);
  });
  const K = ctx.shape,
    id = t.partId,
    l = ctx.light(id, '#ffb35a', 12, [0, 0, 0], 9),
    s = t.solid,
    o = ctx.moving(id, raftParts(K, s));
  let nose = 0,
    nv = 0,
    roll = 0,
    old = 0;
  // the coats of the bars: they give when somebody hangs himself up on them
  const coat = K.skin(
      'foam',
      'coat',
      (u, v) => {
        const a = u * TAU,
          z = (v - 0.5) * 4.6,
          e = min(1, (2.3 - abs(z)) / 0.18),
          r = 0.4 * Math.sqrt(max(0, 1 - (1 - e) ** 2)) + 0.03 * (K.noise(cos(a) * 2 + 4, sin(a) * 2, z * 2) - 0.5);
        return [cos(a) * r, sin(a) * r, z];
      },
      22,
      26,
      true,
    ),
    coats = many(ctx, id, [coat], t.bars.length, { shadow: false }),
    M = new T.Matrix4();
  return {
    tick(dt, time) {
      const push = (t.v - old) / max(dt, 0.004);
      old = t.v;
      if (dt) {
        nv += ((max(-1, min(1, push / 60)) * 0.13 - nose) * 90 - nv * 7) * dt;
        nose += nv * dt;
      }
      roll = 0.018 * sin(time * 1.7);
      o.position.set(s.x, s.top, s.z);
      o.rotation.set(roll, 0, nose + 0.012 * sin(time * 1.3));
      l.at.set(s.x + 2, s.top + 1.5, s.z - 1.6);
      t.bars.forEach((b, i) => {
        coats.put(
          i,
          M.makeScale(1 + abs(b.bend) * 0.5, 1 - abs(b.bend) * 0.4, 1).setPosition(b.x + b.bend, 35.49, b.z),
        );
      });
      coats.done();
    },
  };
};

// A fat roll of sponge round the far side of an island, strapped down with brass. thing.r, from, to (angles, 0 = +z)
export const bumper = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape,
    { x, y, z } = t.at,
    arc = t.to - t.from,
    g = new T.TorusGeometry(t.r, 0.34, 12, 72, arc),
    b = new K.Board(),
    n = max(1, Math.round(arc * 2.1));
  g.rotateX(PI / 2);
  g.deleteAttribute('uv');
  g.rotateY(t.to - PI / 2);
  {
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) * 0.92 + 0.27);
  }
  g.computeVertexNormals();
  g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1));
  const dir = (a) => K.at(x + t.r * sin(a), y + 0.27, z + t.r * cos(a), 0, a + PI / 2, 0);
  for (let i = 0; i <= n; i++) {
    const m = dir(t.from + (arc * i) / n).multiply(K.at(0, 0, 0, PI / 2, 0, 0)),
      e = i % n ? 0.09 : 0.2;
    b.turned(
      [
        [0.3, -e],
        [0.37, -e * 0.8, 1],
        [0.37, e * 0.8, 1],
        [0.3, e],
      ],
      20,
      { at: m },
    );
    if (!(i % n))
      b.turned(
        [
          [0, -0.22],
          [0.36, -0.2, 1],
          [0.36, 0.2, 1],
          [0, 0.22],
        ],
        20,
        { at: m },
      );
  }
  ctx.still(t.partId, [{ kind: 'foam', name: 'foam', geometry: g }], K.at(x, y, z));
  ctx.still(t.partId, [b.take('brass')]);
  return {};
};

// A glass full of beads on a stand: hit it.
export const gum = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape,
    v = new K.Board(),
    g = new K.Board(),
    c = new K.Board();
  v.turned(
    [
      [0.5, 0],
      [0.55, 0.05, 1],
      [0.5, 0.2],
      [0.3, 0.4],
      [0.3, 0.55],
      [0.52, 0.72, 1],
      [0.52, 0.8, 1],
      [0, 0.8],
    ],
    28,
    {},
  );
  v.turned(
    [
      [0.5, 0.66],
      [0.58, 0.68, 1],
      [0.58, 0.78, 1],
      [0.5, 0.8],
    ],
    28,
    {},
  );
  c.turned(
    [
      [0.4, 0.8],
      [0.62, 1.05],
      [0.66, 1.3],
      [0.55, 1.58],
      [0.34, 1.7],
    ],
    36,
    {},
  );
  v.turned(
    [
      [0.36, 1.66],
      [0.4, 1.68, 1],
      [0.38, 1.78],
      [0.16, 1.88, 1],
      [0.12, 1.96],
      [0, 2],
    ],
    28,
    {},
  );
  void g;
  v.box(0, 0.5, 0.36, 0.24, 0.16, 0.14, { bevel: 0.03 });
  const o = ctx.moving(t.partId, [v.take('violet'), c.take('clear')]);
  put(o, t.at.x, t.at.y, t.at.z);
  const m = new T.InstancedMesh(
      new T.SphereGeometry(0.115, 14, 10),
      new T.MeshPhysicalMaterial({
        color: '#8fe7ff',
        roughness: 0.12,
        clearcoat: 1,
        emissive: '#1b6f8c',
        emissiveIntensity: 0.5,
      }),
      40,
    ),
    M = new T.Matrix4();
  o.add(m);
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4,
      r = 0.46 * Math.sqrt(((i * 7) % 13) / 13),
      y = 0.94 + Math.floor(i / 10) * 0.16;
    m.setMatrixAt(i, M.makeTranslation(r * sin(a), y, r * cos(a)));
  }
  return {
    tick(_, time) {
      m.count = 8 * t.left;
      o.rotation.z = 0.16 * t.shake * sin(time * 40);
      o.rotation.x = 0.1 * t.shake * cos(time * 33);
    },
  };
};

// The big balance. Two brass pans on chains that run over wheels at the ends of a beam; the needle says which side is heavier.
const dishParts = (K) => {
  const v = new K.Board(),
    f = new K.Board(),
    g = new K.Board(),
    F = flat(K),
    o = (i) => box(4 + 2 * i, 4 + 2 * i, 1.2 + i, 7);
  g.plate(o(0.1), -0.26, 0.02, { bevel: 0.07, band: 0.05, at: F }, [o(-0.28)]);
  v.plate(o(-0.27), -0.3, -0.05, { bevel: 0.02, at: F });
  f.plate(o(-0.36), -0.12, -0.004, { bevel: 0.03, at: F }, [circle(0.55)]);
  g.plate(circle(0.53), -0.12, 0, { bevel: 0.03, at: F });
  v.turned(
    [
      [0, -1.05],
      [0.35, -1.02, 1],
      [0.6, -0.86],
      [1.3, -0.66],
      [1.85, -0.26],
    ],
    40,
    {},
  );
  g.turned(
    [
      [0, -1.3],
      [0.16, -1.24],
      [0.22, -1.1],
      [0.12, -0.98],
    ],
    18,
    {},
  );
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      g.hose(
        [
          [x * 1.62, 0, z * 1.62],
          [x * 0.2, 4.3, z * 0.2],
        ],
        0.045,
        8,
        {},
      );
      g.turned(
        [
          [0.16, 0],
          [0.16, 0.08, 1],
          [0.08, 0.2],
          [0, 0.22],
        ],
        14,
        { at: K.at(x * 1.62, 0.01, z * 1.62) },
      );
    }
  v.turned(
    [
      [0, 4.12],
      [0.34, 4.14, 1],
      [0.38, 4.3],
      [0.2, 4.5, 1],
      [0, 4.52],
    ],
    24,
    {},
  );
  return merge([
    v.take('violet'),
    f.take('floor'),
    g.take('brass'),
    ring(K, 0, 0, 0, 0.22, 0.055, 'brass', K.at(0, 4.72, 0, PI / 2, 0, 0)),
  ]);
};

export const scale = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape,
    { x, y, z } = t.at,
    TOP = t.top ?? 19,
    ARM = 3.4,
    W = 0.62,
    id = t.partId,
    v = new K.Board(),
    g = new K.Board(),
    l = new K.Board(),
    A = K.at(x, y, z);
  v.turned(
    [
      [0, 0],
      [1.55, 0],
      [1.6, 0.08, 1],
      [1.6, 0.3, 1],
      [1.15, 0.5],
      [0.72, 0.9],
      [0.5, 1.6],
      [0.44, 3],
      [0.5, 3.05, 1],
      [0.44, 3.4],
      [0.4, TOP - 1.6],
      [0.62, TOP - 1.2, 1],
      [0.62, TOP - 0.9, 1],
      [0.4, TOP - 0.5],
    ],
    40,
    { at: A },
  );
  for (const [h, r] of [
    [0.34, 1.52],
    [1.62, 0.52],
    [3.2, 0.54],
    [8, 0.44],
    [TOP - 6, 0.44],
  ])
    g.turned(
      [
        [r - 0.04, h - 0.07],
        [r + 0.08, h - 0.05, 1],
        [r + 0.08, h + 0.05, 1],
        [r - 0.04, h + 0.07],
      ],
      36,
      { at: A },
    );
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * TAU) / 6;
    l.turned(
      [
        [0.11, 0],
        [0.08, 0.09],
        [0, 0.11],
      ],
      12,
      { at: K.at(x + 1.34 * sin(a), y + 0.4, z + 1.34 * cos(a), 0.55 * cos(a), 0, -0.55 * sin(a)) },
    );
  }
  ctx.still(id, [v.take('violet'), g.take('brass'), l.take('amber')]);
  // beam: a lattice of two curved bars, a round dial in the middle
  const bv = new K.Board(),
    bg = new K.Board(),
    bc = new K.Board();
  for (const e of [-1, 1]) {
    bv.hose(
      smooth(
        [
          [0, 0.55, e * 0.24],
          [e ? 1.7 : 0, 0.36, e * 0.24],
          [ARM, 0.02, e * 0.24],
        ],
        0.4,
      ),
      0.13,
      12,
      {},
    );
    bv.hose(
      smooth(
        [
          [0, 0.55, e * 0.24],
          [-1.7, 0.36, e * 0.24],
          [-ARM, 0.02, e * 0.24],
        ],
        0.4,
      ),
      0.13,
      12,
      {},
    );
    bg.hose(
      [
        [-ARM, -0.02, e * 0.24],
        [ARM, -0.02, e * 0.24],
      ],
      0.07,
      10,
      {},
    );
    for (const u of [-2.4, -1.3, 1.3, 2.4])
      bg.hose(
        [
          [u, 0, e * 0.24],
          [u, 0.42 - 0.08 * abs(u) + 0.03, e * 0.24],
        ],
        0.045,
        8,
        {},
      );
    for (const u of [-ARM, ARM])
      bg.turned(
        [
          [0, 0.14],
          [0.22, 0.12, 1],
          [0.24, 0.2],
          [0.1, 0.26, 1],
          [0, 0.27],
        ],
        20,
        { at: K.at(u, 0, e * 0.14, (e * PI) / 2, 0, 0) },
      );
  }
  const D = K.at(0, 0.1, 0.34, PI / 2, 0, 0);
  bv.turned(
    [
      [0, -0.6],
      [0.98, -0.6, 1],
      [1.02, -0.5],
      [1.02, 0],
      [0.92, 0.1, 1],
      [0.84, 0.06],
    ],
    44,
    { at: D },
  );
  bg.turned(
    [
      [0.82, 0.04],
      [0.92, 0.09, 1],
      [0.94, 0.13, 1],
      [0.84, 0.13, 1],
    ],
    44,
    { at: D },
  );
  bc.turned(
    [
      [0.84, 0.02],
      [0.84, 0.05],
      [0, 0.05],
    ],
    44,
    { at: D },
  );
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.36;
    bg.box(0.68 * sin(a), 0.1 + 0.68 * cos(a), 0.4, i % 3 ? 0.035 : 0.06, i % 3 ? 0.12 : 0.18, 0.02, {
      bevel: 0.006,
      at: null,
    });
  }
  const beam = ctx.moving(id, [bv.take('violet'), bg.take('brass'), bc.take('cream')]);
  put(beam, x, y + TOP, z);
  const nb = new K.Board();
  nb.block(
    [
      [-0.07, -0.2, 0],
      [0.07, -0.2, 0],
      [0.02, 0.62, 0],
      [-0.02, 0.62, 0],
      [-0.07, -0.2, 0.04],
      [0.07, -0.2, 0.04],
      [0.02, 0.62, 0.04],
      [-0.02, 0.62, 0.04],
    ],
    { bevel: 0.01 },
  );
  nb.turned(
    [
      [0.13, 0],
      [0.13, 0.08, 1],
      [0, 0.12],
    ],
    18,
    { at: K.at(0, 0, 0, PI / 2, 0, 0) },
  );
  const needle = ctx.moving(id, [nb.take('black')]);
  beam.add(needle);
  put(needle, 0, 0.1, 0.42);
  const a_ = new K.Board(),
    UP = K.at(0, 0, 0, PI / 2, 0, 0);
  a_.turned(
    [
      [W - 0.16, -0.08],
      [W, -0.12, 1],
      [W + 0.06, -0.09, 1],
      [W - 0.06, 0],
      [W + 0.06, 0.09, 1],
      [W, 0.12, 1],
      [W - 0.16, 0.08],
      [W - 0.16, -0.08],
    ],
    36,
    { at: UP },
  );
  a_.turned(
    [
      [0, -0.13],
      [0.17, -0.12, 1],
      [0.17, 0.12, 1],
      [0, 0.13],
    ],
    18,
    { at: UP },
  );
  for (let i = 0; i < 5; i++)
    a_.box(0, W * 0.45, 0, 0.12, W * 0.75, 0.1, { bevel: 0.02, at: K.at(0, 0, 0, 0, 0, (i * TAU) / 5) });
  const wheels = many(ctx, id, [a_.take('brass')], 2, { shadow: false }),
    pans = many(ctx, id, dishParts(K), 2, { ball: [x, y + TOP / 2, z, TOP] }),
    R_ = new T.Matrix4(),
    PM = new T.Matrix4();
  // chains
  ctx.on('scale', (e) => ctx.fx?.emit?.('puff', { x: e.x, y: e.y - 0.6, z: e.z, kind: 'steam', n: 5 }));
  const N = 2 * 52,
    link = new T.TorusGeometry(0.115, 0.036, 5, 11);
  link.scale(0.72, 1.18, 1);
  link.setAttribute(
    'edge',
    new T.Float32BufferAttribute(new Float32Array(link.attributes.position.count).fill(0.35), 1),
  );
  const chain = new T.InstancedMesh(link, ctx.mats.brass, N),
    M = new T.Matrix4(),
    Q = [new T.Quaternion(), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), PI / 2)],
    P = new T.Vector3(),
    one = new T.Vector3(1, 1, 1);
  chain.castShadow = false;
  chain.frustumCulled = false;
  ctx.group(id).add(chain);
  let old = -1;
  if (!t.top)
    ctx.still(
      id,
      pipe(
        K,
        [
          [x + 0.3, y + 15.2, z - 0.4],
          [x, y + 17.2, z - 1.3],
          [x - 3.4, y + 17.2, z - 1],
        ],
        0.2,
        { every: 9 },
      ),
    );
  return {
    tick() {
      const u = t.u,
        tilt = (0.5 - u) * 0.13 * -1 + t.sway * 0.05;
      beam.rotation.z = -tilt;
      needle.rotation.z = (u - 0.5) * -2 * -0.95 + t.sway * 0.2;
      beam.updateMatrix();
      for (const e of [-1, 1])
        wheels.put(
          e < 0 ? 0 : 1,
          PM.copy(beam.matrix).multiply(R_.makeRotationZ((u * (t.HI - t.LO)) / W).setPosition(e * ARM, 0, 0)),
        );
      wheels.done();
      [t.left, t.right].forEach((q, i) => pans.put(i, PM.makeTranslation(q.x, q.top, q.z)));
      pans.done();
      const sum = u + tilt * 9;
      if (sum === old) return;
      old = sum;
      let n = 0;
      for (const [e, pan] of [
        [-1, t.left],
        [1, t.right],
      ]) {
        const lo = pan.top + 4.9,
          hi = y + TOP - W * 0.2 - e * ARM * sin(tilt),
          L = max(0, hi - lo),
          c = min(52, Math.floor(L / 0.215));
        for (let i = 0; i < c; i++) {
          P.set(pan.x, lo + i * 0.215, pan.z);
          chain.setMatrixAt(n++, M.compose(P, Q[i % 2], one));
        }
      }
      chain.count = n;
      chain.instanceMatrix.needsUpdate = true;
    },
  };
};
