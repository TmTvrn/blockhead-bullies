// The drain. Two groups: 'drain' is the deck up there with its warm hole, 'pit' everything below: a corrugated shaft whose near half one looks
// through (its skin has only an inside), a round sieve for a floor, a moat, old sponge toys and what is left of them, and one lamp that swings.
// The pit is drawn only while he is in it or falls into it.
import * as T from 'three';
import { inner, many } from '../../view/shapes/rooms.js';
import { trim } from '../../view/shapes/fittings.js';
import { PIT, HOLE } from './play.js';
const { sin, cos, PI, min, max, abs, hypot, floor, exp } = Math,
  TAU = PI * 2,
  M = new T.Matrix4(),
  Q = new T.Quaternion(),
  P = new T.Vector3(),
  S = new T.Vector3(),
  E = new T.Euler();
const ring = (r, n = 48, x = 0, y = 0) =>
  Array.from({ length: n }, (_, i) => [x + cos((i / n) * TAU) * r, y + sin((i / n) * TAU) * r]);
export default function (ctx) {
  const { L, shape: K } = ctx,
    { x: X, y: Y, z: Z } = HOLE,
    C = PIT,
    G = L.foes.find((f) => f.id === 'guzzler'),
    flat = -PI / 2,
    up = 'drain',
    id = 'pit',
    bolts = [];
  const shell = (kind, name, r, y0, y1, nu, nv, out = false) =>
    K.skin(
      kind,
      name,
      (u, v) => {
        const a = (out ? 1 : -1) * u * TAU,
          q = typeof r === 'function' ? r(v, a) : r;
        return [sin(a) * q, y0 + (y1 - y0) * v, cos(a) * q];
      },
      nu,
      nv,
      true,
    );
  // ---- up there
  {
    const b = new K.Board(),
      m = K.at(X, Y, Z, flat, 0, 0),
      hole = [ring(HOLE.r + 0.12)],
      W = 5.5,
      S_ = 3.6,
      N_ = 3.7,
      cut = 0.45,
      deck = (o) => [
        [-W + o + cut, -S_ + o],
        [W - o - cut, -S_ + o],
        [W - o, -S_ + o + cut],
        [W - o, N_ - o - cut],
        [W - o - cut, N_ - o],
        [-W + o + cut, N_ - o],
        [-W + o, N_ - o - cut],
        [-W + o, -S_ + o + cut],
      ];
    b.plate(deck(0), -0.34, 0, { bevel: 0.07 }, hole);
    ctx.still(up, [b.take('floor')], m);
    b.plate(deck(0.1), -3.2, -0.32, { bevel: 0.12 }, hole);
    ctx.still(up, [b.take('violet')], m);
    // a machine like the press room beside it: lilac lip, ribs, bolts, portholes. The seams run round the grate instead of over it
    trim(
      ctx,
      { partId: up, poly: deck(0).map(([a, c]) => [a, -c]), x: X, z: Z, top: Y, depth: 3.2 },
      { plate: 30, sides: 'new' },
    );
    for (const s of [-1, 1]) {
      b.box(s * 3.35, 0, 0, 0.045, 0.014, 6.8, { bevel: 0.004 });
      b.box(s * 4.35, 0, 0, 1.9, 0.014, 0.045, { bevel: 0.004 });
      for (const q of [-1, 1])
        b.box(s * 2.75, 0, q * 2.75, 0.045, 0.014, 1.5, {
          bevel: 0.004,
          at: K.at(s * 0.1, 0, q * 0.1, 0, (s * q * PI) / 4, 0)
            .multiply(K.at(-s * 2.75, 0, -q * 2.75))
            .premultiply(K.at(s * 2.65, 0, q * 2.65)),
        });
    }
    b.turned(
      [
        [2.86, -0.01],
        [2.86, 0.007],
        [2.905, 0.007],
        [2.905, -0.01],
      ].reverse(),
      56,
      {},
    );
    ctx.still(up, [b.take('dark')], K.at(X, Y, Z));
    // warm light behind the bars: a lit band round the throat
    b.turned(
      [
        [HOLE.r + 0.12, -1.9],
        [HOLE.r - 0.02, -1.8, 1],
        [HOLE.r - 0.02, -1.0, 1],
        [HOLE.r + 0.12, -0.9],
      ].reverse(),
      48,
      {},
    );
    ctx.still(up, [b.take('lamp')], K.at(X, Y, Z));
    b.turned(
      [
        [HOLE.r + 0.06, 0.0],
        [HOLE.r + 0.5, 0.0, 0.2],
        [HOLE.r + 0.5, 0.05, 1],
        [HOLE.r + 0.42, 0.09, 1],
        [HOLE.r + 0.12, 0.09, 1],
        [HOLE.r + 0.06, 0.05, 1],
      ],
      56,
      {},
    );
    const list = [b.take('amber')];
    for (let i = 0; i < 12; i++)
      K.screw(list, sin((i / 12) * TAU) * (HOLE.r + 0.28), 0.08, cos((i / 12) * TAU) * (HOLE.r + 0.28), 0.07);
    ctx.still(up, list, K.at(X, Y, Z));
    ctx.still(up, [shell('lilac', 'throat', HOLE.r + 0.1, -9, -0.1, 40, 6)], K.at(X, Y, Z));
    ctx.still('drainpipe', [shell('violet', 'pipe', HOLE.r + 0.7, -9, -1.2, 40, 2, true)], K.at(X, Y, Z));
    for (let i = 1; i < 4; i++) {
      b.turned(
        [
          [HOLE.r + 0.7, -0.2],
          [HOLE.r + 1, -0.12, 1],
          [HOLE.r + 1, 0.12, 1],
          [HOLE.r + 0.7, 0.2],
        ],
        40,
        { at: K.at(0, -1.2 - i * 2.6, 0) },
      );
    }
    ctx.still('drainpipe', [b.take('black')], K.at(X, Y, Z));
    // the pipe that feeds the tap
    b.hose(
      [
        [X + 3.9, Y - 0.2, Z - 3],
        [X + 3.9, Y + 6.2, Z - 3],
        [X + 3.2, Y + 7.1, Z - 2.5],
        [X + 0.6, Y + 7.1, Z - 0.4],
        [X, Y + 6.6, Z],
        [X, Y + 5.6, Z],
      ],
      0.27,
      18,
      {},
    );
    ctx.still(up, [b.take('violet')]);
    for (const [x, y, z] of [
      [X + 3.9, Y + 0.1, Z - 3],
      [X + 3.9, Y + 3, Z - 3],
    ])
      b.turned(
        [
          [0.27, 0],
          [0.42, 0.02, 1],
          [0.42, 0.2, 1],
          [0.27, 0.22],
        ],
        24,
        { at: K.at(x, y, z) },
      );
    ctx.still(up, [b.take('black')]);
    ctx.set(up, 'foam-chunks', { at: [X - 4, Y, Z - 2.6], yaw: 0.6, size: 0.8 });
    ctx.set(up, 'slime-barrel', { at: [X - 4.5, Y, Z + 2.8], yaw: 1, size: 0.72 });
    ctx.slime.edge(up, [X - 5.4, Y - 3.1, Z + 3.5], [X + 5.4, Y - 3.1, Z + 3.5], { every: 0.6, long: 0.7 });
  }
  const glow = ctx.light(up, '#ffa43c', 34, [X, Y - 2.2, Z], 9);
  // Warm light that stands in the hole, seen from everywhere: the invitation.
  const beam = (r0, r1, h, color, k) => {
    const m = new T.Mesh(
      new T.CylinderGeometry(r1, r0, h, 40, 1, true),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: { c: { value: new T.Color(color) }, k: { value: k }, t: { value: 0 } },
        vertexShader:
          'varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
        fragmentShader:
          'varying vec2 u;varying vec3 n,v;uniform vec3 c;uniform float k,t;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*k*pow(f,1.6)*smoothstep(1.,.0,u.y)*smoothstep(0.,.06,u.y)*(.82+.18*sin(u.x*37.7+t*.6)*sin(u.x*62.8-t*.4)),1.);}',
      }),
    );
    m.renderOrder = 5;
    return m;
  };
  const warm = beam(HOLE.r, HOLE.r * 1.5, 5.5, '#ffb04a', 0.42);
  warm.position.set(X, Y + 2.7, Z);
  ctx.group(up).add(warm);

  // ---- the shaft
  const at = K.at(C.x, 0, C.z),
    top = C.top,
    R = C.r + 0.25,
    ribs = (v) => {
      const y = 6 + (top - 6) * v,
        u = (((y / 3.4) % 1) + 1) % 1;
      return R - 0.62 * exp(-(((u - 0.5) / 0.13) ** 2));
    };
  ctx.moving(id, [shell('violet', 'shaft', ribs, 6, top, 72, 100)]).applyMatrix4(at); // `moving`: view/chunks.js would make it coarse
  // melted plastic and slime that found its way down the wall, only where the camera looks at it
  {
    const b = new K.Board(),
      seam = [];
    for (let i = 0; i < 9; i++) {
      const a = PI + (i - 4) * 0.42;
      b.box(sin(a) * (R - 0.1), (6 + top) / 2, cos(a) * (R - 0.1), 0.34, top - 6, 0.16, {
        bevel: 0.05,
        at: K.at(0, 0, 0),
      });
      void seam;
    }
  }
  {
    const b = new K.Board(),
      o = [ring(HOLE.r + 0.3, 40, X - C.x, -(Z - C.z))];
    void b;
    void o;
    ctx.still(
      id,
      [
        K.skin(
          'black',
          'ceiling',
          (u, v) => {
            const a = u * TAU,
              dx = X - C.x,
              dz = Z - C.z,
              r0 = HOLE.r + 0.3,
              x = dx + sin(a) * r0,
              z = dz + cos(a) * r0,
              q = Math.atan2(x, z),
              k = v;
            void q;
            return [x + (sin(a) * (R + 0.3) - x) * k, top, z + (cos(a) * (R + 0.3) - z) * k];
          },
          64,
          6,
          true,
        ),
      ],
      K.at(C.x, 0, C.z),
    );
  }
  // floor: a sieve as big as a square
  {
    const b = new K.Board(),
      holes = [],
      m = K.at(C.x, C.y, C.z, flat, 0, 0);
    for (const [r, n, l, off] of [
      [2.6, 8, 0.55, 0],
      [5.0, 14, 0.62, 0.2],
      [7.4, 20, 0.7, 0],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + off,
          h = (l / r) * 0.8,
          w = 0.17,
          e = [];
        for (let j = 0; j <= 5; j++) {
          const q = a - h + (j / 5) * 2 * h;
          e.push([cos(q) * (r + w), sin(q) * (r + w)]);
        }
        for (let j = 5; j >= 0; j--) {
          const q = a - h + (j / 5) * 2 * h;
          e.push([cos(q) * (r - w), sin(q) * (r - w)]);
        }
        holes.push(e);
      }
    b.plate(ring(C.floor - 0.35, 96), -0.3, 0, { bevel: 0.05 }, holes);
    ctx.still(id, [b.take('floor')], m);
    b.plate(ring(C.floor - 0.4, 64), -0.5, -0.42, { bevel: 0.01 });
    ctx.still(id, [b.take('dark')], m);
    ctx.still(
      id,
      [
        ((q) => (b.turned(q, 96, {}), b.take('violet')))([
          [C.floor - 0.5, -4.6],
          [C.floor + 0.02, -4.6],
          [C.floor + 0.02, -0.12, 0.6],
          [C.floor - 0.08, 0.02, 1],
          [C.floor - 0.34, 0.02, 1],
          [C.floor - 0.4, -0.05],
        ]),
      ],
      K.at(C.x, C.y, C.z),
    );
    for (let i = 0; i < 24; i++)
      K.screw(
        bolts,
        C.x + sin((i / 24) * TAU) * (C.floor - 0.8),
        C.y,
        C.z + cos((i / 24) * TAU) * (C.floor - 0.8),
        0.13,
      );
    b.plate(ring(R + 0.2, 72), -0.3, 0, { bevel: 0.05 });
    ctx.still(id, [b.take('violet')], K.at(C.x, C.y - 2.62, C.z, flat, 0, 0));
  }
  // big mouths of pipes in the wall; two of them still drip, the biggest is his bedroom
  const mouth = (a, y, r, out = 0.9) => {
    const m = K.at(C.x + sin(a) * (R - 0.35), y, C.z + cos(a) * (R - 0.35), PI / 2, 0, 0),
      q = K.at(C.x + sin(a) * (R - 0.35), y, C.z + cos(a) * (R - 0.35), 0, a + PI, 0).multiply(
        K.at(0, 0, 0, PI / 2, 0, 0),
      ),
      b = new K.Board();
    void m;
    b.turned(
      [
        [r, -0.8],
        [r + 0.42, -0.8],
        [r + 0.42, out - 0.2, 1],
        [r + 0.3, out, 1],
        [r + 0.1, out, 1],
        [r, out - 0.12, 0.6],
        [r - 0.08, -0.8],
      ],
      44,
      {},
    );
    ctx.still(id, [b.take('violet')], q);
    b.turned(
      [
        [r + 0.05, 0],
        [0.4, -0.1],
        [0, -0.1],
      ].reverse(),
      40,
      { at: K.at(0, -0.4, 0) },
    );
    b.turned(
      [
        [0, 0.0],
        [r + 0.02, 0.0],
        [r + 0.02, 0.05],
        [0, 0.05],
      ],
      40,
      { at: K.at(0, out - 0.4, 0) },
    );
    ctx.still(id, [b.take('dark')], q);
    for (let i = 0; i < 8; i++) {
      const s = [];
      K.screw(s, sin((i / 8) * TAU) * (r + 0.26), out - 0.02, cos((i / 8) * TAU) * (r + 0.26), 0.1);
      ctx.still(id, s, q);
    }
    return [C.x + sin(a) * (R - out - 0.45), y - r + 0.05, C.z + cos(a) * (R - out - 0.45)];
  };
  mouth(PI, C.y + 3.4, 3.3, 0.7);
  const pours = [
    [PI - 1.05, C.y + 9.4, 0.95],
    [PI + 1.0, C.y + 7.6, 0.8],
  ].map(([a, y, r]) => {
    const p = mouth(a, y, r, 1.2);
    return ctx.slime.stream(id, { from: p, to: [p[0], C.y - 0.5, p[2]], r: 0.24, on: true });
  });
  mouth(PI - 0.55, C.y + 14, 0.7);
  mouth(PI + 0.6, C.y + 13.2, 1.1);
  // taps of the pit hang on pipes from the wall
  for (const [x, z] of [
    [41.6, -100.2],
    [54.6, -101],
  ]) {
    const a = Math.atan2(x - C.x, z - C.z),
      b = new K.Board(),
      w = R - 0.4;
    b.hose(
      [
        [x, C.y + 4.8, z],
        [x, C.y + 5.4, z],
        [x + sin(a) * 0.5, C.y + 5.8, z + cos(a) * 0.5],
        [C.x + sin(a) * w, C.y + 5.8, C.z + cos(a) * w],
      ],
      0.22,
      16,
      {},
    );
    ctx.still(id, [b.take('steel')]);
  }
  // ---- lost toys: what sponges look like when nobody has come for them for years
  const soft = (f, lo, hi, m, cell = 0.09) =>
      ctx
        .moving(id, [
          K.soft(
            'foam',
            'toy',
            (x, y, z) =>
              f(x, y, z) + 0.07 * (K.noise(x * 2.7, y * 2.7, z * 2.7) - 0.5) + 0.04 * K.noise(x * 6, y * 6, z * 6),
            [lo, hi],
            cell,
          ),
        ])
        .applyMatrix4(m),
    ball = K.ball,
    rod = (x, y, z, a, b, r, q = r) => K.rod(x, y, z, a, b, r, q),
    bar = K.brick,
    melt = K.melt;
  {
    // the ribs of a giant one stand in the moat, his spine lies on the rim
    const b = new K.Board(),
      rib = (a, h, lean) => {
        const r0 = C.floor + 1.1,
          x0 = C.x + sin(a) * r0,
          z0 = C.z + cos(a) * r0,
          tx = cos(a),
          tz = -sin(a),
          pts = [];
        for (let i = 0; i <= 8; i++) {
          const u = i / 8,
            k = sin(u * PI * 0.62),
            q = -h * 0.42 * u * u;
          pts.push([
            x0 + sin(a) * (0.9 * k - 0.3 + q * 0.55) + tx * lean * u,
            C.y - 2 + h * sin(u * PI * 0.55),
            z0 + cos(a) * (0.9 * k - 0.3 + q * 0.55) + tz * lean * u,
          ]);
        }
        return pts;
      };
    const knob = (p, r) =>
      b.turned(
        Array.from({ length: 9 }, (_, i) => [r * sin((i / 8) * PI), -r * cos((i / 8) * PI)]),
        14,
        { at: K.at(...p) },
      );
    [
      [-2.45, 5.2],
      [-2.2, 6.2],
      [-1.95, 6.8],
      [-1.7, 6.4],
      [-1.45, 5.2],
    ].forEach(([a, h], i) => {
      const q = rib(a, h, 0.5 - i * 0.2);
      b.hose(q, 0.3, 14, {});
      knob(q.at(-1), 0.42);
      const e = q.at(-1);
      knob([e[0] + 0.3, e[1] - 0.2, e[2] + 0.25], 0.36);
      knob(q[4], 0.33);
    });
    ctx.still(id, [b.take('cream')]);
    // a star, a bear's head and a boat, half squeezed flat. The duck is in things/deep.js: she still squeaks
    soft(
      (x, y, z) => {
        const a = Math.atan2(x, z),
          r = hypot(x, z),
          s = 1.05 + 0.42 * cos(a * 5);
        return max(r - s, abs(y - 0.42) - 0.36) * 0.75;
      },
      [-1.6, -0.05, -1.6],
      [1.6, 0.95, 1.6],
      K.at(56.3, C.y - 0.05, -98.1, 0, 0.3, 0.05),
    );
    soft(
      (x, y, z) => {
        let d = hypot(x, (y - 1) * 1.06, z * 1.1) - 1.05;
        for (const s of [-1, 1]) d = melt(d, hypot(x - s * 0.85, y - 1.85, (z + 0.1) * 1.6) - 0.42, 0.18);
        d = melt(d, hypot(x * 0.9, y - 0.75, z - 0.95) - 0.42, 0.2);
        for (const s of [-1, 1]) d = max(d, -(hypot(x - s * 0.36, y - 1.25, z - 0.98) - 0.14));
        return max(d, -y) * 0.85;
      },
      [-1.4, -0.05, -1.3],
      [1.4, 2.5, 1.5],
      K.at(55.6, C.y - 0.1, -105.4, -0.1, -0.7, -0.25),
    );
    soft(
      (x, y, z) =>
        max(bar(x, y, z, 0, 0.5, 0, 1.3, 0.9, 2.6, 0.35), -bar(x, y, z, 0, 0.95, 0, 0.75, 0.7, 1.9, 0.2)) * 0.9,
      [-0.8, -0.05, -1.4],
      [0.8, 1.05, 1.4],
      K.at(57.3, C.y - 0.75, -93.1 - 6.4, 0.1, 0.5, 0.35),
    );
    for (const [x, z, a, s] of [
      [39.8, -96.8, 1.9, 0.7],
      [52.8, -89.3, 2.6, 0.8],
    ])
      ctx.set(id, 'foam-chunks', { at: [x, C.y, z], yaw: a, size: s });
  }
  ctx.still(id, bolts);
  ctx.set(id, 'goo-strings', { at: [C.x - 6.2, C.y + 11, C.z - 10.4], size: 1.3 });
  // ---- light: day from far above through the hole, green from the moat, and his lamp
  const day = beam(HOLE.r * 1.9, HOLE.r, top - C.y, '#cbb8ff', 0.16);
  day.material.uniforms.c.value.set('#c9b2ff');
  day.rotation.x = 0;
  day.position.set(X, (top + C.y) / 2, Z);
  ctx.group(id).add(day);
  ctx.light(id, '#c7b4ff', 40, [X, C.y + 8, Z], 15);
  const lamp = ctx.light(id, '#ffe2b0', 50, [C.x, C.y + 3, C.z - 5], 16),
    acid = ctx.light(id, '#9dff2e', 22, [C.x + 7, C.y + 1, C.z - 7], 12),
    tide = L.pools.find((p) => p.partId === id),
    low = tide.y;
  // ---- what he sucks in and what he burps
  const bits = many(ctx, id, [{ kind: 'cream', geometry: new T.SphereGeometry(1, 8, 6) }], 40),
    blobs = many(ctx, id, [{ kind: 'slime', geometry: new T.SphereGeometry(1, 20, 14) }], 9),
    pitIn = inner(ctx, id),
    pipe = inner(ctx, 'drainpipe'),
    top_ = inner(ctx, up),
    three = inner(ctx, 'p3'),
    rest = inner(ctx, 'still'),
    lamps = ctx.lamps.filter((l) => l.id === id),
    home = lamps.map((l) => l.power),
    rnd = (n) => {
      const v = sin(n * 91.7) * 4375.5;
      return v - floor(v);
    };
  let wide = false,
    lit = 0.34;
  const bulb = new T.Vector3();
  return {
    tick(dt, time) {
      // A dark pit with one lamp in it. He sleeps: a third of the light. He wakes: half a second and it is all there. He has eaten his lamp: nothing but green and eyes.
      const M_ = ctx.light?.moods?.pit,
        now = ctx.light?.now,
        dark = G.phase === 'dark' && !G.dead,
        asleep = !G.awake && !G.over,
        goal = dark ? 0 : asleep ? 0.34 : 1;
      lit += (goal - lit) * (dt ? min(1, dt * (goal > lit ? 6 : 9)) : 1);
      if (M_) {
        M_.keyK = 0.1 + 0.55 * lit;
        M_.rimK = 0.5 + 1.1 * lit;
        M_.env = 0.05 + 0.2 * lit;
        M_.dens = 0.009;
        if (ctx.close?.pit && now) for (const n of ['keyK', 'rimK', 'env', 'dens']) now[n] = M_[n];
      }
      const h = L.s.hero,
        inside = h.y < 42.4 && hypot(h.x - C.x, h.z - C.z) < 16;
      pitIn.show(inside);
      (ctx.close ??= {}).pit = inside;
      if (inside) ctx.close.pit = h.y < 35;
      pipe.show(!ctx.close.pit);
      rest.show(!ctx.close.pit && !ctx.close.pump);
      ctx.reach = ctx.close.pit || ctx.close.pump ? 0.5 : (ctx.far_ ??= ctx.reach); // closed rooms: nothing of the other parts can be seen
      if (!wide) {
        wide = true;
        for (const n of [up, id, 'bubble']) ctx.groups[n].userData.box.expandByScalar(999);
      } // from now on this runs always, whoever is hidden
      top_.show(!ctx.close.pit && hypot(h.x - X, h.z - Z) < 64);
      three.show(!ctx.close.pit);
      lamps.forEach((l, i) => (l.power = inside ? home[i] : 0));
      const open = L.flags.drainOpen;
      warm.material.uniforms.t.value = day.material.uniforms.t.value = time;
      warm.visible = !inside;
      warm.material.uniforms.k.value = open ? 0.42 : 0.26 + 0.05 * sin(time * 2.1);
      glow.power = inside ? 0 : open ? 40 : 26 + 5 * sin(time * 2.1);
      if (!inside) return;
      const l = G.extra.lamp,
        gone = G.dead;
      {
        const me = ctx.crew?.bodyFor?.(G);
        if (me?.joints.lamp) me.joints.lamp.getWorldPosition(bulb);
        else bulb.set(l.x, l.y, l.z);
        if (dark && me?.bulb) me.bulb.material.color.multiplyScalar(0.06 + l.on);
      }
      lamp.at.set(bulb.x + sin(G.yaw) * 4.4, bulb.y + 0.9, bulb.z + cos(G.yaw) * 4.4);
      /* in front of it, or his plate is white */ lamps[0] && lamps[0] !== lamp && (lamps[0].power *= 0.3 + 0.7 * lit);
      lamp.power = (gone ? 12 : (asleep ? 13 : 15) * l.on) * (1 + 0.04 * sin(time * 13));
      acid.power = (dark ? 12 : 22) * max(0, 1 - (low - tide.y) / 3);
      for (const s of pours) s.on = !G.beaten;
      let n = 0;
      const k = G.extra.suck;
      if (k > 0.05) {
        const m = G.mouth;
        for (let i = 0; i < 40; i++) {
          const u = (time * (0.9 + 0.5 * rnd(i)) + rnd(i + 50)) % 1,
            v = u * u,
            a = G.yaw + (rnd(i + 9) - 0.5) * 1.1 * (1 - v),
            d = (1 - v) * 11 + 0.3,
            y = C.y + 0.3 + rnd(i + 20) * 2.2 * (1 - v) + 1.1 * v,
            s = 0.045 * k * min(1, u * 6);
          bits.put(
            n++,
            M.compose(
              P.set(m.x + sin(a) * d, y, m.z + cos(a) * d),
              Q.setFromEuler(E.set(0, a, 0)),
              S.set(s, s, s * (4 + 12 * v)),
            ),
          );
        }
      }
      bits.show(n);
      n = 0;
      for (const b of G.extra.blobs) {
        if (b.t >= b.time) continue;
        const u = b.t / b.time,
          w = 1 + 0.15 * sin(time * 30);
        blobs.put(
          n++,
          M.compose(
            P.set(
              b.from.x + (b.to.x - b.from.x) * u,
              b.from.y + (b.to.y - b.from.y) * u + 10 * u * (1 - u),
              b.from.z + (b.to.z - b.from.z) * u,
            ),
            Q.identity(),
            S.set(0.55 * w, 0.55 / w, 0.55 * w),
          ),
        );
      }
      blobs.show(n);
      void dt;
    },
  };
}
