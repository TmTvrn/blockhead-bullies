// Pictures of the things of part 6: the tank, its jets, the bursting seam, the exam on the lid with the great valve. Owner: D. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
import * as T from 'three';
import { melted, lathe, tube, box, bolts, drips, many, spray, brass, face, rnd, smooth } from './p56-kit.js';
const { sin, cos, PI, max, min, abs, hypot, floor, exp, atan2, sqrt } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z);
const ringBolts = (K, r, y, n, size = 0.09, from = 0) =>
  bolts(
    K,
    Array.from({ length: n }, (_, i) => {
      const a = from + (i / n) * 2 * PI;
      return K.at(r * sin(a), y, r * cos(a));
    }),
    size,
  );
// A rope of slime 1 m long along +z, to be stretched: thick, knotty, round at its end.
const beamSkin = (K, r = 0.36) =>
  face(
    K.skin(
      'slime',
      'jet',
      (u, v) => {
        const a = u * 2 * PI,
          z = v * 5.4,
          w =
            r *
            (0.94 + 0.36 * v + 0.14 * sin(z * 2.3) + 0.19 * cos(3 * a + z * 1.4) + 0.14 * cos(5 * a - z * 2.1)) *
            (v > 0.94 ? sqrt(max(0, 1 - ((v - 0.94) / 0.06) ** 2)) : 1);
        return [w * cos(a), w * sin(a) - 0.02 * z * z, v];
      },
      18,
      20,
      true,
    ),
    6 * 19,
    [1, 0, 0],
  );
// ---- the big tank. y in the world, middle at 0, -130.
export const bigtank = (ctx, t) => {
  const { L, shape: K } = ctx,
    id = 'p6',
    X = t.at.x,
    Z = t.at.z,
    m = K.at(X, 0, Z),
    R = 10,
    b = new K.Board(),
    S = spray(ctx),
    bands = [46.6, 54.4, 60.2, 69.6, 75, 80];
  // The glass: a wall one can see the thickness of, in three rings.
  ctx.still(
    id,
    [
      lathe(
        K,
        'clear',
        [
          [R, 44],
          [R, 85.7],
        ],
        112,
      ),
      ...[56.2, 71.8].map((y) =>
        lathe(
          K,
          'clear',
          [
            [R, y - 0.12, 0.3],
            [R + 0.09, y - 0.08, 1],
            [R + 0.09, y + 0.08, 1],
            [R, y + 0.12, 0.3],
          ],
          112,
        ),
      ),
    ],
    m,
  );
  // Foot, bands and posts.
  b.turned(
    [
      [0, 20],
      [R + 0.8, 20],
      [R + 0.8, 41],
      [R + 1.4, 41.3, 1],
      [R + 1.5, 41.6, 1],
      [R + 1.5, 42.6, 1],
      [R + 1.35, 42.9, 1],
      [R + 0.5, 43.2],
      [R + 0.5, 44.4, 1],
      [R + 0.1, 44.6],
      [R - 0.5, 44.6],
      [0, 44.2],
    ],
    96,
    {},
  );
  const list = [];
  for (const y of bands) {
    b.turned(
      [
        [R - 0.02, y - 0.5],
        [R + 0.22, y - 0.46, 0.8],
        [R + 0.26, y - 0.34, 1],
        [R + 0.18, y - 0.26],
        [R + 0.18, y + 0.26],
        [R + 0.26, y + 0.34, 1],
        [R + 0.22, y + 0.46, 0.8],
        [R - 0.02, y + 0.5],
      ],
      96,
      {},
    );
    for (let i = 0; i < 32; i++) {
      const a = ((i + 0.5) / 32) * 2 * PI;
      list.push(K.at((R + 0.17) * sin(a), y, (R + 0.17) * cos(a), 0, a, 0).multiply(K.at(0, 0, 0, PI / 2, 0, 0)));
    }
  }
  ctx.still(id, [b.take('violet'), ...bolts(K, list, 0.13)], m);
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * 2 * PI;
    b.box(0, 64.4, R + 0.12, 0.34, 41, 0.26, { bevel: 0.08, at: K.at(0, 0, 0, 0, a, 0) });
  }
  ctx.still(id, [b.take('lilac')], m);
  // The slime inside is one long column that is pushed up out of the foot.
  const r = R + 0.03,
    H = 48,
    top = (x, z) => 0.16 * (K.noise(x * 0.5, 2, z * 0.5) - 0.5) + 0.22 * smooth((hypot(x, z) - r + 0.7) / 0.7),
    col = face(
      K.skin(
        'slime',
        'column',
        (u, v) => {
          const a = u * 2 * PI;
          if (v < 0.72) {
            const y = -H * (1 - v / 0.72);
            return [r * sin(a), y + (v > 0.71 ? 0 : 0), r * cos(a)];
          }
          const q = r * (1 - (v - 0.72) / 0.28),
            x = q * sin(a),
            z = q * cos(a);
          return [x, top(x, z), z];
        },
        96,
        50,
        true,
      ),
      10 * 97 + 24,
      [1, 0, 0],
    ),
    slime = ctx.moving(id, [col]);
  slime.position.set(X, t.top, Z);
  // Bubbles climb between slime and glass.
  ctx.mats.bubble ??= new T.ShaderMaterial({
    name: 'bubble',
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 n,e;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n,e;void main(){float f=1.-max(0.,dot(normalize(n),normalize(e))),r=smoothstep(.35,.95,f),s=smoothstep(.93,.97,dot(normalize(n),normalize(vec3(-.35,.62,.7)))),b=smoothstep(.80,.95,dot(normalize(n),normalize(vec3(.4,-.6,.6))));gl_FragColor=vec4(mix(vec3(.62,.95,.05),vec3(.97,1.,.62),max(r,s)),.12+.62*r+s+.35*b);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const N = 64,
    bub = many(ctx, id, [{ kind: 'bubble', geometry: new T.SphereGeometry(1, 10, 7) }], N),
    B = Array.from({ length: N }, (_, i) => ({
      a: rnd(i) * 2 * PI,
      u: rnd(i + 50),
      s: 0.14 + 0.6 * rnd(i + 99) ** 2,
      v: 0.9 + 1.3 * rnd(i + 7),
    }));
  // One lamp per band and side: lit when the slime has passed it.
  const lamps = many(
    ctx,
    id,
    [
      lathe(
        K,
        'amber',
        [
          [0, 0.05],
          [0.27, 0.05],
          [0.25, 0.2],
          [0.12, 0.28],
          [0, 0.29],
        ],
        16,
      ),
    ],
    30,
  );
  let lit = -1;
  bands.forEach((y, i) => {
    if (i < 1) return;
    for (let j = 0; j < 6; j++) {
      const a = ((j + 0.75) / 6) * 2 * PI,
        at = K.at(X + (R + 0.2) * sin(a), y + 0.02, Z + (R + 0.2) * cos(a), 0, a, 0).multiply(
          K.at(0, 0, 0, PI / 2, 0, 0),
        );
      ctx.still(
        id,
        [
          lathe(
            K,
            'violet',
            [
              [0.2, 0],
              [0.42, 0, 0.6],
              [0.42, 0.16, 1],
              [0.3, 0.24, 1],
              [0.26, 0.1],
            ],
            20,
          ),
        ],
        at,
      );
      lamps.put((i - 1) * 6 + j, at);
    }
  });
  for (const a of [0.3, 2.4, 4.5])
    ctx.light(id, '#c6ff2a', 30, [X + 13.5 * sin(a), 66, Z + 13.5 * cos(a)], 22).climb = 1;
  const glow = ctx.lamps.filter((l) => l.climb && l.id === id);
  ctx.on('valve', (e) => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI;
      S(X + 10.7 * sin(a), 86.6, Z + 10.7 * cos(a), 7, {
        vx: 3 * sin(a),
        vz: 3 * cos(a),
        vy: 6 + 2 * e.n,
        spread: 1.4,
        size: 0.2,
        life: 1.3,
      });
    }
  });
  return {
    tick(dt, time) {
      const k = L.tank,
        shake = k.shock * k.shock * 0.35 * sin(time * 31) * (ctx.calm ? 0.2 : 1);
      slime.position.y = k.y + shake;
      slime.rotation.y += dt * (0.02 + 1.6 * k.out * (1 - k.out));
      let n = 0;
      const low = 45,
        boil = 1 + 3 * k.shock;
      for (const o of B) {
        o.u += (dt * o.v * boil) / 14;
        if (o.u > 1) o.u -= 1;
        const y = k.y - 14 * (1 - o.u) - 0.25;
        if (y < low) continue;
        const w = o.a + 0.05 * sin(time * 1.7 + o.a * 9),
          g = min(1, o.u * 6, (1 - o.u) * 25) * o.s;
        bub.set(n++, X + (r + 0.02) * sin(w), y + shake, Z + (r + 0.02) * cos(w), g, g * 1.06, g * 0.45, w);
      }
      bub.show(n);
      bub.done();
      {
        let c = 0;
        for (let i = 1; i < bands.length; i++) if (k.y > bands[i] + 0.3) c = i * 6;
        if (c !== lit) lamps.show((lit = c));
      }
      glow.forEach((l) => {
        l.at.y = min(k.y - 1, max(48, L.me.y + 1));
        l.on = k.y > 50 ? 1 : 0;
      });
    },
  };
};

export const jet = (ctx, t) => {
  const { shape: K } = ctx,
    id = t.partId,
    q = PI / 2,
    b = new K.Board();
  b.turned(
    [
      [0.34, -0.3],
      [0.86, -0.3, 0.6],
      [0.9, -0.2, 1],
      [0.9, -0.02, 1],
      [0.7, 0.06, 0.8],
      [0.62, 0.1],
      [0.62, 0.34, 0.8],
      [0.72, 0.4, 1],
      [0.72, 0.56, 1],
      [0.6, 0.62, 0.8],
      [0.42, 0.62, 0.8],
      [0.4, 0.1],
    ],
    36,
    { at: K.at(0, 0, 0, q, 0, 0) },
  );
  const at = K.at(t.at.x, t.at.y, t.at.z, 0, t.yaw, 0);
  ctx.still(
    id,
    [
      b.take('violet'),
      lathe(
        K,
        'dark',
        [
          [0, 0.1],
          [0.41, 0.1],
          [0.41, 0.14],
          [0, 0.14],
        ],
        28,
        K.at(0, 0, 0, q, 0, 0),
      ),
      lathe(
        K,
        'steel',
        [
          [0.42, 0.6],
          [0.44, 0.66, 1],
          [0.54, 0.66, 1],
          [0.58, 0.6],
        ],
        36,
        K.at(0, 0, 0, q, 0, 0),
      ),
      ...bolts(
        K,
        Array.from({ length: 6 }, (_, i) => K.at(0.79 * sin((i * PI) / 3), 0.79 * cos((i * PI) / 3), -0.01, q, 0, 0)),
        0.07,
      ),
    ],
    at,
  );
  const beam = ctx.moving(id, [beamSkin(K)]),
    ball = ctx.moving(id, [
      face(
        K.skin(
          'slime',
          'swell',
          (u, v) => {
            const a = u * 2 * PI,
              p = (v - 0.5) * PI;
            return [cos(p) * cos(a), cos(p) * sin(a), sin(p)];
          },
          16,
          10,
          true,
        ),
        5 * 17,
        [1, 0, 0],
      ),
    ]),
    S = spray(ctx),
    LONG = 5.4 * t.long;
  let snout = null,
    k = 0,
    n = 0;
  beam.position.set(t.at.x, t.at.y, t.at.z);
  // The one that sweeps has a brass snout on a ball, so one sees which way it will go.
  if (t.swing) {
    b.turned(
      [
        [0.3, -0.1],
        [0.5, 0.1, 0.6],
        [0.44, 0.45],
        [0.36, 0.8, 0.7],
        [0.46, 0.86, 1],
        [0.46, 1.02, 1],
        [0.34, 1.06, 1],
        [0.3, 0.8],
      ],
      30,
      { at: K.at(0, 0, 0, q, 0, 0) },
    );
    for (const x of [-0.5, 0.5]) b.box(x, 0, 0.42, 0.12, 0.16, 0.5, { bevel: 0.04 });
    brass(ctx);
    snout = ctx.moving(id, [b.take('brass')]);
    snout.position.copy(beam.position);
  }
  return {
    tick(dt, time) {
      k += ((t.on ? 1 : 0) - k) * min(1, dt * (t.on ? 16 : 9));
      const yaw = t.yaw + t.turn,
        sx = sin(yaw),
        sz = cos(yaw);
      beam.visible = k > 0.03;
      const w = 1 + 0.07 * sin(time * 41);
      beam.rotation.set(0, yaw, 0);
      if (snout) snout.rotation.y = yaw;
      beam.scale.set(w * (0.5 + 0.5 * k), w * (0.5 + 0.5 * k), LONG * k * (t.weak ? 0.5 : 1));
      const s = t.on ? 0.42 : t.warn * (0.44 + 0.05 * sin(time * 38));
      ball.visible = !snout && (t.warn > 0 || k > 0.1);
      ball.position.set(t.at.x + sx * 0.5, t.at.y, t.at.z + sz * 0.5);
      ball.rotation.y = yaw;
      ball.scale.set(s, s, s * (1 + 0.5 * t.warn));
      if (t.on && (n -= dt) < 0) {
        n = 0.06;
        const f = LONG * 0.8 * k * (t.weak ? 0.5 : 1);
        S(t.at.x + sx * f, t.at.y - 0.3 * min(1, t.long * 2), t.at.z + sz * f, t.long < 1 ? 2 : 3, {
          vx: sx * (t.long < 1 ? -2 : 6),
          vz: sz * (t.long < 1 ? -2 : 6),
          vy: 1,
          spread: 1.5,
          size: 0.17,
          life: 0.8,
        });
      }
    },
  };
};
// The jet from below that a cork dances on.
export const spout = (ctx, t) => {
  const { shape: K } = ctx,
    id = t.partId,
    { x, z } = t.at,
    f = t.foot,
    b = new K.Board(),
    S = spray(ctx),
    a = atan2(x, z + 130);
  b.turned(
    [
      [0.5, -0.9],
      [0.8, -0.9],
      [0.8, -0.5],
      [1.05, -0.42, 1],
      [1.05, -0.1, 1],
      [0.9, 0, 0.8],
      [0.62, 0.02, 0.8],
      [0.58, -0.6],
    ],
    36,
    {},
  );
  b.hose(
    [
      [0, -0.8, 0],
      [0, -1.7, 0],
      [-sin(a) * 0.6, -2.5, -cos(a) * 0.6],
      [-sin(a) * 1.6, -2.8, -cos(a) * 1.6],
      [-sin(a) * 3.2, -2.8, -cos(a) * 3.2],
    ],
    0.62,
    24,
    { steps: 24 },
  );
  ctx.still(id, [b.take('violet'), ...ringBolts(K, 0.93, -0.02, 8, 0.07)], K.at(x, f, z));
  const col = ctx.moving(id, [
      face(
        K.skin(
          'slime',
          'spout',
          (u, v) => {
            const g = u * 2 * PI,
              w = 0.5 + 0.05 * cos(4 * g + v * 9) + 0.04 * cos(7 * g - v * 14);
            return [w * sin(g), v, w * cos(g)];
          },
          30,
          20,
          true,
        ),
        10 * 31 + 7,
        [1, 0, 0],
      ),
    ]),
    cap = ctx.moving(id, [
      face(
        K.skin(
          'slime',
          'cap',
          (u, v) => {
            const g = u * 2 * PI,
              l = 1 + 0.16 * cos(5 * g) + 0.1 * cos(8 * g + 1),
              r = v < 0.55 ? 0.42 + (v / 0.55) ** 2 * 0.95 * l : 0.42 + 0.95 * l + 0.12 * sin((v - 0.55) * 7),
              y = v < 0.55 ? 0.8 * (v / 0.55) : 0.8 - (v - 0.55) * 1.6;
            return [r * sin(g), y - 0.8, r * cos(g)];
          },
          44,
          16,
          true,
        ),
        3 * 45 + 11,
        [1, 0, 0],
      ),
    ]);
  col.position.set(x, f - 0.3, z);
  let n = 0;
  return {
    tick(dt, time) {
      const top = t.solid.top - 0.95,
        go = !ctx.L.flags.drained;
      col.visible = cap.visible = go;
      col.scale.set(1, max(0.1, top - f + 0.3 - 0.5), 1);
      col.rotation.y = time * 1.4;
      cap.position.set(x, top, z);
      cap.rotation.y = -time * 0.8;
      if (go && (n -= dt) < 0) {
        n = 0.07;
        const q = Math.random() * 2 * PI;
        S(x + sin(q), top - 0.1, z + cos(q), 2, {
          vx: 2.4 * sin(q),
          vz: 2.4 * cos(q),
          vy: 0.5,
          spread: 0.6,
          size: 0.12,
          life: 0.7,
        });
      }
    },
  };
};

export const greatvalve = (ctx, t) => {
  brass(ctx);
  const { shape: K, L } = ctx,
    id = t.partId,
    b = new K.Board(),
    at = K.at(t.at.x, 87, t.at.z),
    S = spray(ctx);
  b.turned(
    [
      [0, 0],
      [1.9, 0, 0.5],
      [1.95, 0.08, 1],
      [1.95, 0.2, 1],
      [1.8, 0.28, 0.8],
      [1.45, 0.32],
      [1.3, 0.5],
      [0.95, 0.75, 0.6],
      [0.62, 0.84],
      [0.56, 0.95, 1],
      [0.56, 1.06, 1],
      [0.3, 1.1],
      [0, 1.1],
    ],
    56,
    {},
  );
  ctx.still(
    id,
    [
      b.take('violet'),
      ...ringBolts(K, 1.66, 0.26, 12, 0.11),
      lathe(
        K,
        'brass',
        [
          [0.95, 0.72],
          [1.02, 0.7, 1],
          [1.02, 0.82, 1],
          [0.9, 0.86, 1],
          [0.8, 0.84],
        ],
        48,
      ),
    ],
    at,
  );
  const rim = 1.5,
    out = [
      face(
        K.skin(
          'brass',
          'rim',
          (u, v) => {
            const a = u * 2 * PI,
              p = v * 2 * PI,
              w = 0.15 + 0.012 * cos(a * 16);
            return [(rim + w * cos(p)) * sin(a), 0.17 * sin(p), (rim + w * cos(p)) * cos(a)];
          },
          96,
          16,
          true,
        ),
        0,
        [0, 0, 1],
      ),
    ];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * PI;
    b.hose(
      [
        [0, -0.02, 0.3],
        [0.1, 0.05, 0.8],
        [0, 0, rim - 0.06],
      ],
      0.095,
      14,
      { at: K.at(0, 0, 0, 0, a, 0) },
    );
    b.turned(
      [
        [0, -0.2],
        [0.2, -0.17, 0.6],
        [0.24, 0, 0.4],
        [0.2, 0.17, 0.6],
        [0, 0.2],
      ],
      18,
      { at: K.at(rim * sin(a), 0, rim * cos(a)) },
    );
  }
  b.turned(
    [
      [0, -0.16],
      [0.4, -0.16, 0.7],
      [0.44, 0, 1],
      [0.36, 0.16, 1],
      [0.2, 0.24, 0.7],
      [0, 0.25],
    ],
    36,
    {},
  );
  out.push(
    b.take('violet'),
    lathe(
      K,
      'steel',
      [
        [0, -0.7],
        [0.18, -0.7],
        [0.18, 0.3, 1],
        [0.12, 0.36, 1],
        [0, 0.36],
      ],
      20,
    ),
    lathe(
      K,
      'amber',
      [
        [0, 0.24],
        [0.13, 0.24],
        [0.1, 0.42],
        [0, 0.46],
      ],
      18,
    ),
  );
  // Scoops on the rim: here the squirts push.
  for (let i = 0; i < 6; i++) {
    const m = K.at(0, 0, 0, 0, (i / 6) * 2 * PI + 0.3, 0);
    b.turned(
      [
        [0, 0.34, 0.5],
        [0.2, 0.3],
        [0.36, 0.1, 0.8],
        [0.4, 0, 1],
        [0.35, 0, 1],
        [0.3, 0.1],
        [0.16, 0.25],
        [0, 0.28],
      ],
      20,
      { at: m.clone().multiply(K.at(0, 0, rim + 0.34, 0, 0, PI / 2)) },
    );
  }
  out.push(b.take('brass'));
  const g = ctx.moving(id, out);
  g.position.set(t.at.x, 88.35, t.at.z);
  // Four pipes over the lid to four whistles: they blow at every third.
  const W = [];
  for (const deg of [87, 158, -112, -18]) {
    const m = at.clone().multiply(K.at(0, 0, 0, 0, (deg * PI) / 180, 0));
    b.hose(
      [
        [0, 0.12, 1.7],
        [0, 0.12, 3],
        [0, 0.12, 8.3],
        [0, 0.3, 8.9],
        [0, 0.9, 9.05],
        [0, 1.4, 9.05],
      ],
      0.15,
      12,
      { at: m, steps: 22 },
    );
    b.turned(
      [
        [0.1, 1.35],
        [0.3, 1.35, 0.8],
        [0.34, 1.5, 1],
        [0.34, 1.7, 1],
        [0.2, 1.8, 0.7],
        [0.12, 1.76],
      ],
      20,
      { at: m.clone().multiply(K.at(0, 0, 9.05)) },
    );
    W.push(V(0, 1.8, 9.05).applyMatrix4(m));
    ctx.still(id, [b.take('brass')]);
    for (const z of [3.2, 6.6]) b.box(0, 0.08, z, 0.6, 0.16, 0.26, { bevel: 0.05, at: m });
    ctx.still(id, [b.take('violet')]);
  }
  // Three lamps on the dome, one for every third that is done.
  const lamps = many(
    ctx,
    id,
    [
      lathe(
        K,
        'amber',
        [
          [0, 0],
          [0.24, 0],
          [0.24, 0.1],
          [0.16, 0.24],
          [0, 0.29],
        ],
        18,
      ),
    ],
    3,
  );
  for (let i = 0; i < 3; i++) {
    const a = PI + (i - 1) * 0.42,
      m = K.at(t.at.x + 1.62 * sin(a), 87.24, t.at.z + 1.62 * cos(a), 0.12 * cos(a), 0, 0);
    lamps.put(i, m);
    ctx.still(
      id,
      [
        lathe(
          K,
          'violet',
          [
            [0.2, 0],
            [0.36, 0, 0.6],
            [0.36, 0.12, 1],
            [0.27, 0.16, 1],
            [0.24, 0.05],
          ],
          20,
        ),
      ],
      m,
    );
  }
  let jerk = 0,
    blow = 0;
  ctx.on('valve', (e) => {
    jerk = 1;
    blow = e.n > 3 ? 2 : 1.1;
  });
  const l = ctx.light(id, '#ffd27a', 14, [t.at.x, 90.4, t.at.z], 12);
  return {
    tick(dt, time) {
      jerk = max(0, jerk - dt * 1.6);
      lamps.show(min(3, t.thirds));
      const f = t.free;
      g.rotation.y = -t.turn * 2 * PI + 0.16 * jerk * sin(jerk * 24) + 0.07 * t.wob * sin(t.wob * 30);
      g.position.y =
        88.35 + 0.1 * jerk * abs(sin(time * 30)) + 0.42 * f + 0.05 * f * sin(time * 5) + (L.flags.drained ? 0.42 : 0);
      l.on = 0.75 + 0.25 * sin(time * (f > 0.5 ? 7 : 2.6)) + 1.4 * f;
      if ((blow -= dt) > 0) for (const p of W) S(p.x, p.y, p.z, 1, { vy: 9, spread: 0.8, size: 0.16, life: 1.1 });
    },
  };
};
// ---- the exam. A turntable under every sponge, with a spout that shows where it squirts; its arrow burns while it is worth a punch. Each has its own field of the lid, framed in brass; the frame lights up when its third of the wheel is done.
export const stand = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    out = [],
    { x, y, z } = t.at;
  ctx.still(
    id,
    [
      lathe(
        K,
        'violet',
        [
          [1.3, 0],
          [1.72, 0, 0.5],
          [1.74, 0.08, 1],
          [1.66, 0.13, 1],
          [1.4, 0.13, 0.8],
          [1.34, 0.02],
        ],
        48,
      ),
    ],
    K.at(x, y, z),
  );
  b.turned(
    [
      [0, 0.02],
      [1.36, 0.02],
      [1.36, 0.06, 1],
      [0, 0.07],
    ],
    44,
    {},
  );
  for (const s of [-1, 1])
    b.hose(
      [
        [s * 0.5, 0.04, 1.42],
        [s * 0.5, 0.5, 1.5],
        [s * 0.42, 0.72, 1.6],
      ],
      0.075,
      10,
      { steps: 10 },
    );
  out.push(b.take('violet'));
  // the spout: an open trough that narrows, inside and outside
  for (const [r0, y0, d] of [
    [0.52, 0.62, 1],
    [0.58, 0.56, -1],
  ])
    out.push(
      face(
        K.skin(
          'brass',
          'spout',
          (u, v) => {
            const r = r0 - 0.2 * v,
              th = (u - 0.5) * 3.5;
            return [r * sin(th), y0 + r * (1 - cos(th)) + 0.1 * v, 1.22 + 1.15 * v];
          },
          18,
          6,
        ),
        3 * 19 + 9,
        [0, d, 0],
      ),
    );
  const S0 = t.sponge.deg,
    [f0, f1] = S0 < 0 ? [-104, -26] : S0 < 1 ? [-10, 79] : [95, 150],
    frame = (kind, w, h) => {
      const D = PI / 180,
        r0 = 2.95,
        r1 = 8.72,
        line = [];
      for (let i = 0; i <= 14; i++) line.push([r1, f0 + ((f1 - f0) * i) / 14]);
      for (let i = 0; i <= 8; i++) line.push([r0, f1 - 6 - ((f1 - f0 - 12) * i) / 8]);
      line.push(line[0]);
      const c = new K.Board();
      for (let i = 1; i < line.length; i++) {
        const [p, a] = line[i - 1],
          [q_, e] = line[i],
          x0 = p * sin(a * D),
          z0 = p * cos(a * D),
          x1 = q_ * sin(e * D),
          z1 = q_ * cos(e * D);
        c.box(0, 0, 0, w, h, hypot(x1 - x0, z1 - z0) + w * 0.9, {
          bevel: 0.008,
          at: K.at((x0 + x1) / 2, h / 2, (z0 + z1) / 2, 0, atan2(x1 - x0, z1 - z0), 0),
        });
      }
      return c.take(kind);
    };
  ctx.still(id, [frame('brass', 0.15, 0.022)], K.at(0, y, -130));
  const done = ctx.moving(id, [frame('amber', 0.1, 0.034)]);
  done.position.set(0, y, -130);
  const g = ctx.moving(id, out),
    arrows = (kind, h) => {
      const c = new K.Board();
      for (let i = 0; i < 3; i++)
        for (const s of [-1, 1])
          c.box(0, 0, 0, 0.56, 0.03, 0.17, { bevel: 0.01, at: K.at(s * 0.19, h, 2.1 + i * 0.5, 0, s * 0.75, 0) });
      return ctx.moving(id, [c.take(kind)]);
    },
    off = arrows('dark', 0.018),
    on = arrows('amber', 0.024);
  for (const o of [g, off, on]) o.position.set(x, y, z);
  return {
    tick(dt, time) {
      g.rotation.y = off.rotation.y = on.rotation.y = t.yaw;
      off.visible = !ctx.L.flags.drained;
      done.visible = t.sponge.task.done;
      on.visible = off.visible && t.lit > 0.5 && (time * 2.4) % 1 < 0.72;
    },
  };
};
// The tap over the second sponge: a bent pipe that stands right behind it, fed through a glass pipe along the floor from the yellow wheel. Hammer the dry sponge and it rattles and lets one drop go.
export const lidtap = (ctx, t) => {
  const { shape: K, L } = ctx,
    id = t.partId,
    b = new K.Board(),
    S = spray(ctx),
    { x, y, z } = t.at,
    [fx, fy, fz] = t.foot,
    X = 0,
    Z = -130,
    a0 = atan2(x - X, z - Z),
    a1 = atan2(fx - X, fz - Z),
    R = 8.35,
    px = X + R * sin(a0),
    pz = Z + R * cos(a0),
    l = hypot(x - px, z - pz),
    ux = (x - px) / l,
    uz = (z - pz) / l;
  b.turned(
    [
      [0, 0],
      [0.5, 0, 0.6],
      [0.5, 0.14, 1],
      [0.34, 0.26, 0.7],
      [0.24, 0.4],
    ],
    28,
    { at: K.at(px, fy, pz) },
  );
  ctx.still(id, [b.take('violet')]);
  b.hose(
    [
      [px, fy, pz],
      [px, fy + 2.6, pz],
      [px, y + 0.5, pz],
      [px + ux * 0.5, y + 1.05, pz + uz * 0.5],
      [x - ux * 0.5, y + 1.1, z - uz * 0.5],
      [x, y + 0.7, z],
      [x, y, z],
    ],
    0.24,
    18,
    { steps: 36 },
  );
  b.turned(
    [
      [0.24, -0.12],
      [0.4, -0.1, 1],
      [0.4, 0.1, 1],
      [0.24, 0.12],
    ],
    26,
    { at: K.at(px, fy + 2.4, pz) },
  );
  b.turned(
    [
      [0.18, 0],
      [0.4, -0.02, 1],
      [0.42, 0.16, 1],
      [0.3, 0.3],
      [0.2, 0.34],
    ],
    28,
    { at: K.at(x, y - 0.06, z) },
  );
  const pipe = ctx.moving(id, [
    b.take('violet'),
    lathe(
      K,
      'steel',
      [
        [0.41, 0.02],
        [0.44, 0.04, 1],
        [0.44, 0.1, 1],
        [0.41, 0.12],
      ],
      28,
      K.at(x, y - 0.04, z),
    ),
  ]);
  const run = Array.from({ length: 9 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / 8;
    return [X + R * sin(a), fy + 0.16, Z + R * cos(a)];
  });
  ctx.still(id, [tube(K, 'clear', run, 0.17, 12)]);
  for (const i of [2, 4, 6])
    b.turned(
      [
        [0.16, -0.08],
        [0.23, -0.06, 1],
        [0.23, 0.06, 1],
        [0.16, 0.08],
      ],
      20,
      { at: K.at(...run[i], 0, a0 + ((a1 - a0) * i) / 8 + PI / 2, 0).multiply(K.at(0, 0, 0, PI / 2, 0, 0)) },
    );
  ctx.still(id, [b.take('brass')]);
  const juice = ctx.moving(id, [tube(K, 'slime', run, 0.12, 8)]),
    s = ctx.slime.stream(id, { from: [x, y, z], to: [x, t.onto.solid.top, z], r: 0.17, on: false }),
    drop = ctx.moving(id, [
      lathe(
        K,
        'slime',
        Array.from({ length: 9 }, (_, i) => {
          const a = -PI / 2 + (i / 8) * PI;
          return [max(0, 0.15 * cos(a)), 0.15 * sin(a) + (i > 5 ? 0.05 * (i - 5) : 0)];
        }),
        12,
      ),
    ]);
  let k = 0;
  return {
    tick(dt, time) {
      const top = t.onto.solid.top;
      s.on = t.on;
      s.at(x, top + 0.05, z);
      juice.visible = t.on;
      const r = t.rattle,
        f = r > 0 ? 1 - r : 1;
      pipe.position.set(0.05 * r * sin(time * 47), 0, 0.05 * r * sin(time * 39));
      drop.visible = r > 0 && !L.flags.drained;
      const fall = max(0, f - 0.12) * 0.72,
        yy = y - 0.1 - 18 * fall * fall;
      drop.position.set(x, max(top, yy), z);
      if (yy <= top && !k && r > 0) {
        k = 1;
        S(x, top + 0.1, z, 5, { vy: 2, spread: 1.4, size: 0.08, life: 0.5 });
      }
      if (r <= 0 || yy > top) k = 0;
      if (yy <= top) drop.visible = false;
    },
  };
};
// The wheel that opens it: a yellow hand wheel on a stout post, turned at whoever comes from the middle. While it is wanted its rim glows and it wags a little. A glass pipe over the floor leads to the tap.
export const handwheel = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    { x, y, z } = t.at,
    at = K.at(x, y, z, 0, t.yaw, 0),
    q = PI / 2;
  b.turned(
    [
      [0, 0],
      [0.66, 0, 0.6],
      [0.66, 0.12, 1],
      [0.4, 0.26, 0.6],
      [0.3, 0.5],
      [0.3, 0.86],
      [0.42, 0.95, 0.8],
      [0.44, 1.35, 0.8],
      [0.3, 1.5, 0.6],
      [0, 1.54],
    ],
    32,
    {},
  );
  b.turned(
    [
      [0, 0.3],
      [0.3, 0.3],
      [0.34, 0.42, 1],
      [0.34, 0.52, 1],
      [0.16, 0.56],
      [0, 0.56],
    ],
    26,
    { at: K.at(0, 1.14, 0, q, 0, 0) },
  );
  ctx.still(
    id,
    [
      b.take('violet'),
      ...bolts(
        K,
        Array.from({ length: 6 }, (_, i) => K.at(0.52 * sin((i * PI) / 3), 0.13, 0.52 * cos((i * PI) / 3))),
        0.07,
      ),
    ],
    at,
  );
  const ring = (kind, R, r, h) =>
      face(
        K.skin(
          kind,
          'rim',
          (u, v) => {
            const a = u * 2 * PI,
              p = v * 2 * PI,
              w = r * (1 + 0.08 * cos(a * 14));
            return [(R + w * cos(p)) * sin(a), (R + w * cos(p)) * cos(a), h * sin(p)];
          },
          56,
          10,
          true,
        ),
        0,
        [0, 1, 0],
      ),
    out = [ring('brass', 0.62, 0.12, 0.13)];
  for (let i = 0; i < 4; i++)
    b.hose(
      [
        [0, 0.1, 0],
        [0, 0.34, 0.03],
        [0, 0.6, 0],
      ],
      0.07,
      10,
      { at: K.at(0, 0, 0, 0, 0, (i * PI) / 2), steps: 6 },
    );
  b.turned(
    [
      [0, -0.12],
      [0.2, -0.1, 0.8],
      [0.2, 0.1, 0.9],
      [0.1, 0.18, 0.7],
      [0, 0.19],
    ],
    20,
    { at: K.at(0, 0, 0, q, 0, 0) },
  );
  out.push(b.take('brass'));
  const g = ctx.moving(id, out),
    lit = ctx.moving(id, [ring('amber', 0.62, 0.135, 0.145)]);
  for (const o of [g, lit]) {
    at.decompose(o.position, o.quaternion, o.scale);
    o.translateY(1.14);
    o.translateZ(0.68);
    o.userData.rest = o.quaternion.clone();
  }
  const Q = new T.Quaternion(),
    ax = V(0, 0, 1),
    l = ctx.light(id, '#ffc021', 14, [x + sin(t.yaw) * 1.1, y + 1.5, z + cos(t.yaw) * 1.1], 7);
  return {
    tick(dt, time) {
      const wag = 0.16 * t.call * max(0, sin(time * 2.6)) * sin(time * 21),
        a = t.a + wag;
      for (const o of [g, lit]) o.quaternion.copy(o.userData.rest).multiply(Q.setFromAxisAngle(ax, -a));
      const p = 0.5 + 0.5 * sin(time * 5.2);
      lit.visible = t.call > 0.1 && p > 0.35;
      const s = 1 + 0.09 * t.call * p;
      g.scale.setScalar(s);
      lit.scale.setScalar(s);
      l.on = 0.2 + t.call * (0.4 + p);
    },
  };
};
// The diver's hatch: a round brass door on the glass of the tank, and he himself in a ball of glass that bobs on the slime behind the pane.
export const diverhatch = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    S = spray(ctx),
    q = PI / 2,
    b = new K.Board(),
    at = K.at(t.at.x, t.at.y, t.at.z, 0, t.yaw, 0),
    out = [];
  b.turned(
    [
      [0.86, -0.42],
      [1.2, -0.42, 0.6],
      [1.22, -0.1, 1],
      [1.1, 0.04, 1],
      [0.9, 0.06, 0.8],
      [0.86, -0.3],
    ],
    40,
    { at: K.at(0, 0, 0, q, 0, 0) },
  );
  for (const y of [-0.4, 0.4]) b.box(-1.16, y, 0.06, 0.3, 0.24, 0.26, { bevel: 0.05 });
  ctx.still(
    id,
    [
      b.take('violet'),
      lathe(
        K,
        'dark',
        [
          [0, -0.25],
          [0.88, -0.25],
          [0.88, -0.2],
          [0, -0.2],
        ],
        28,
        K.at(0, 0, 0, q, 0, 0),
      ),
      ...bolts(
        K,
        Array.from({ length: 8 }, (_, i) => {
          const a = ((i + 0.5) / 8) * 2 * PI;
          return K.at(1.06 * sin(a), 1.06 * cos(a), 0.05, q, 0, 0);
        }),
        0.08,
      ),
    ],
    at,
  );
  b.turned(
    [
      [0, 0],
      [0.86, 0, 0.6],
      [0.92, 0.08, 1],
      [0.88, 0.17, 1],
      [0.6, 0.27, 0.5],
      [0, 0.32],
    ],
    40,
    { at: K.at(1.1, 0, 0, q, 0, 0) },
  );
  for (const y of [-0.4, 0.4]) b.box(0.22, y, 0.12, 0.6, 0.18, 0.14, { bevel: 0.04 });
  b.turned(
    [
      [0, 0.2],
      [0.14, 0.2],
      [0.14, 0.52, 1],
      [0, 0.55],
    ],
    18,
    { at: K.at(1.1, 0, 0, q, 0, 0) },
  );
  for (let i = 0; i < 3; i++)
    b.box(1.1, 0, 0.47, 0.98, 0.13, 0.12, {
      bevel: 0.05,
      at: K.at(1.1, 0, 0, 0, 0, (i * PI) / 3).multiply(K.at(-1.1, 0, 0)),
    });
  out.push(
    b.take('brass'),
    lathe(
      K,
      'amber',
      [
        [0.5, 0.17],
        [0.53, 0.3, 1],
        [0.6, 0.3, 1],
        [0.64, 0.17],
      ],
      36,
      K.at(1.1, 0, 0, q, 0, 0),
    ),
  );
  const hinge = ctx.moving(id, out);
  at.clone()
    .multiply(K.at(-1.1, 0, 0.02))
    .decompose(hinge.position, hinge.quaternion, hinge.scale);
  hinge.userData.y = t.yaw;
  b.turned(
    [
      [0.4, -0.9],
      [0.62, -0.84, 1],
      [0.62, -0.7, 1],
      [0.5, -0.62],
      [0.3, -0.72],
      [0, -0.74],
    ],
    26,
    {},
  );
  b.turned(
    [
      [0, 0.8],
      [0.26, 0.78, 1],
      [0.26, 0.92, 1],
      [0.1, 0.96],
      [0, 0.96],
    ],
    20,
    {},
  );
  b.hose(
    [
      [0.12, 0.92, 0],
      [0.1, 1.14, 0],
      [-0.1, 1.14, 0],
      [-0.12, 0.92, 0],
    ],
    0.045,
    8,
    { steps: 12 },
  );
  const bell = ctx.moving(id, [
      b.take('brass'),
      lathe(
        K,
        'clear',
        Array.from({ length: 17 }, (_, i) => {
          const a = -1.05 + (i / 16) * 2.35;
          return [0.86 * cos(a), 0.86 * sin(a) + 0.02];
        }),
        32,
      ),
    ]),
    l = ctx.light(id, '#ffc15a', 9, [t.at.x, t.at.y + 1.4, t.at.z], 7);
  let n = 0;
  return {
    tick(dt, time) {
      const o = t.open,
        wob = t.t > 0 ? 0.12 * exp(-t.t * 2.4) * sin(t.t * 17) : 0;
      hinge.rotation.set(0, hinge.userData.y - 1.95 * o - wob, 0);
      bell.visible = t.t < 0;
      bell.position.set(t.bell.x, t.bell.y, t.bell.z);
      bell.rotation.set(0.07 * sin(time * 1.4), t.bell.a, 0.09 * sin(time * 1.1));
      l.on = t.t < 0 ? 0.7 + 0.3 * sin(time * 2.4) : 1;
      const pull = o > 0.06 && t.t < 0,
        gush = t.t >= 0 && t.t < 1.1;
      if ((pull || gush) && (n -= dt) < 0) {
        n = pull ? 0.12 : 0.03;
        const sx = sin(t.yaw),
          sz = cos(t.yaw);
        S(
          t.at.x + sx * 0.3 + (pull ? 0.8 * sz : 0),
          t.at.y - 0.2,
          t.at.z + sz * 0.3 - (pull ? 0.8 * sx : 0),
          pull ? 2 : 5,
          {
            vx: sx * (pull ? 2 : 8),
            vz: sz * (pull ? 2 : 8),
            vy: 2,
            spread: pull ? 1 : 2.2,
            size: pull ? 0.1 : 0.22,
            life: 1,
          },
        );
      }
    },
  };
};
// The window cleaner's basket on its brass rail along the tank. It hangs low on two ropes until the last round is on.
export const gondola = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    D = PI / 180,
    X = 0,
    Z = -130,
    line = [],
    y0 = t.at.y - 0.95;
  for (let i = 0; i <= 14; i++) {
    const a = (-300 - (t.from - 6 + ((t.to - t.from + 12) * i) / 14)) * D;
    line.push([X + 10.9 * sin(a), y0, Z + 10.9 * cos(a)]);
    if (i % 3 === 1) b.box(0, y0, 10.5, 0.24, 0.24, 0.95, { bevel: 0.06, at: K.at(X, 0, Z, 0, a, 0) });
  }
  ctx.still(id, [tube(K, 'brass', line, 0.13, 10), b.take('violet')]);
  const arc = (r, span, y) =>
    Array.from({ length: 17 }, (_, i) => {
      const a = PI + (i / 16 - 0.5) * span;
      return [r * sin(a), y, r * cos(a)];
    });
  // The carriage: two wheels on the rail, a fork round the basket, and from its two ends a rope each.
  b.box(0, 0.02, -1.62, 1.7, 0.2, 0.42, { bevel: 0.06 });
  for (const x of [-0.62, 0.62])
    b.turned(
      [
        [0, -0.1],
        [0.2, -0.1, 0.8],
        [0.28, -0.1, 1],
        [0.17, 0, 0.3],
        [0.28, 0.1, 1],
        [0, 0.1],
      ],
      22,
      { at: K.at(x, 0.16, -1.8) },
    );
  const fork = arc(2.55, 3.5, 0.02),
    ends = [fork[0], fork[16]];
  for (const [x, , z] of ends)
    b.turned(
      [
        [0, -0.16],
        [0.17, -0.12, 1],
        [0.17, 0.12, 1],
        [0, 0.18],
      ],
      16,
      { at: K.at(x, 0.02, z) },
    );
  const car = ctx.moving(id, [b.take('violet'), tube(K, 'brass', fork, 0.1, 9)]),
    ropes = ends.map(() =>
      ctx.moving(id, [
        lathe(
          K,
          'steel',
          [
            [0.035, 0],
            [0.035, 1],
          ],
          6,
        ),
      ]),
    );
  const bow = arc(2.14, 2.7, 1.02);
  const g = ctx.moving(id, [
    tube(
      K,
      'brass',
      [
        [bow[0][0], 0, bow[0][2]],
        [bow[0][0], 0.8, bow[0][2]],
        ...bow,
        [bow[16][0], 0.8, bow[16][2]],
        [bow[16][0], 0, bow[16][2]],
      ],
      0.075,
      9,
    ),
    lathe(
      K,
      'amber',
      [
        [0, -1.12],
        [0.2, -1.08],
        [0.3, -0.9],
        [0.26, -0.6],
        [0, -0.6],
      ],
      18,
    ),
  ]);
  return {
    tick(dt, time) {
      const { x, z, top } = t.solid;
      g.position.set(x, top + (t.go ? 0.015 * sin(time * 38) : 0), z);
      g.rotation.y = car.rotation.y = t.a;
      car.position.set(x, y0, z);
      ropes.forEach((o, i) => {
        const [ex, , ez] = ends[i],
          c = cos(t.a),
          s = sin(t.a),
          y = top - 0.3;
        o.position.set(x + ex * c + ez * s, min(y, y0), z + ez * c - ex * s);
        o.scale.y = max(0.05, abs(y - y0));
      });
    },
  };
};
// Count Cobra's shower: warm water and soap bubbles out of his sponges.
export const shower = (ctx, t) => {
  const N = 46,
    id = t.partId;
  ctx.mats.soap ??= new T.ShaderMaterial({
    name: 'soap',
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec3 n,e;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 n,e;void main(){float d=max(0.,dot(normalize(n),normalize(e))),r=pow(1.-d,1.8),s=smoothstep(.9,.96,dot(normalize(n),normalize(vec3(-.35,.62,.7))));gl_FragColor=vec4(mix(vec3(.62,.88,1.),vec3(1.,.8,.95),r)*(.75+.5*r)+s,.22+.6*r+s);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const m = many(ctx, id, [{ kind: 'soap', geometry: new T.SphereGeometry(1, 9, 7) }], N),
    P = Array.from({ length: N }, (_, i) => ({
      u: rnd(i),
      a: rnd(i + 60) * 6.28,
      r: 0.75 * Math.sqrt(rnd(i + 120)),
      s: rnd(i + 180),
      up: i % 5 === 0,
    }));
  let k = 0;
  return {
    tick(dt, time) {
      k += ((t.on ? 1 : 0) - k) * min(1, dt * 5);
      if (k < 0.02) return m.show(0);
      let n = 0;
      for (const o of P) {
        o.u += dt * (o.up ? 0.45 : 2.3);
        if (o.u > 1) {
          if (!t.on) {
            o.u = 1;
            continue;
          }
          o.u -= 1;
        }
        const x = t.at.x + o.r * sin(o.a),
          z = t.at.z + o.r * cos(o.a);
        if (o.up) {
          const s = (0.1 + 0.17 * o.s) * min(1, o.u * 6) * k;
          m.set(n++, x + 0.5 * sin(time * 1.3 + o.a), t.at.y + 0.5 + 3 * o.u, z, s);
        } else {
          const s = (0.035 + 0.03 * o.s) * k;
          m.set(n++, x, t.at.y + 3 * (1 - o.u * o.u), z, s, s * 3.2, s);
        }
      }
      m.show(n);
      m.done();
    },
  };
};
// The arms of the sprinkler: brass elbows that push up out of the dome, and a rope of slime as long as the machine says.
export const sprinkler = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    S = spray(ctx),
    b = new K.Board();
  let n = 0;
  const list = t.arms.map(() => {
    b.hose(
      [
        [0, -0.6, 1.0],
        [0, 0.18, 1.02],
        [0, 0.42, 1.3],
        [0, 0.42, 1.95],
      ],
      0.17,
      14,
      { steps: 18 },
    );
    b.turned(
      [
        [0.16, 0],
        [0.3, 0, 0.8],
        [0.32, 0.12, 1],
        [0.32, 0.3, 1],
        [0.2, 0.34, 0.8],
      ],
      22,
      { at: K.at(0, 0.42, 1.75, PI / 2, 0, 0) },
    );
    const head = ctx.moving(id, [b.take('brass')]),
      beam = ctx.moving(id, [beamSkin(K, 0.3)]);
    return { head, beam, up: 0 };
  });
  return {
    tick(dt, time) {
      t.arms.forEach((o, i) => {
        const v = list[i],
          go = o.k > 0 || o.warn > 0;
        v.up += ((go ? 1 : 0) - v.up) * min(1, dt * 5);
        v.head.visible = v.up > 0.02;
        v.head.position.set(t.at.x, t.at.y + 0.1 - 0.9 * (1 - v.up) + (o.warn ? 0.05 * sin(time * 50) : 0), t.at.z);
        v.head.rotation.y = o.a;
        const long = max(0, o.reach - 1.9) * o.k;
        v.beam.visible = o.k > 0.05 && long > 0.1;
        v.beam.position.set(t.at.x + sin(o.a) * 1.95, t.at.y + 0.62, t.at.z + cos(o.a) * 1.95);
        v.beam.rotation.y = o.a;
        const w = 1 + 0.06 * sin(time * 39 + i);
        v.beam.scale.set(w, w, max(0.01, long));
        if ((n += dt) < 0.05) return;
        if (o.warn > 0.2) {
          n = 0;
          S(t.at.x + sin(o.a) * 2.1, t.at.y + 0.5, t.at.z + cos(o.a) * 2.1, 1, {
            vx: sin(o.a) * 2,
            vz: cos(o.a) * 2,
            spread: 0.6,
            size: 0.12,
            life: 0.5,
          });
        } else if (v.beam.visible) {
          n = 0;
          S(t.at.x + sin(o.a) * o.reach, t.at.y + 0.3, t.at.z + cos(o.a) * o.reach, 2, {
            vx: sin(o.a) * 3,
            vz: cos(o.a) * 3,
            vy: 1.6,
            spread: 1.2,
            size: 0.14,
            life: 0.6,
          });
        }
      });
    },
  };
};
// ---- the bursting seam: a riveted band up the glass with a row of brass lids. They rattle, one after the other flies off, and out it comes.
export const seams = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    { x: X, z: Z } = t.at,
    q = t.seams,
    n = q.length,
    S = spray(ctx),
    step = (9.3 * PI) / 180,
    line = (u) => {
      const g = u * n - 0.5,
        f = max(0, min(n - 1.001, g)),
        i = floor(f);
      return [q[0].yaw - g * step, q[i].y + (q[i + 1].y - q[i].y) * (f - i)];
    };
  ctx.still(
    id,
    [
      [0.42, 0.13, 'violet'],
      [0.16, 0.19, 'steel'],
    ].map(([h, out, kind]) =>
      face(
        K.skin(
          kind,
          'band',
          (u, v) => {
            const [a, y] = line(u),
              o = (v - 0.5) * 2,
              r = 10.02 + out * (1 - o ** 8);
            return [X + r * sin(a), y + o * h, Z + r * cos(a)];
          },
          90,
          8,
        ),
        4 * 91 + 45,
        [sin(line(0.5)[0]), 0, cos(line(0.5)[0])],
      ),
    ),
  );
  const collar = new K.Board(),
    holes = [];
  for (const s of q) {
    const at = K.at(s.x, s.y, s.z, 0, s.yaw, 0).multiply(K.at(0, 0, 0, PI / 2, 0, 0));
    collar.turned(
      [
        [0.42, -0.05],
        [0.78, -0.02, 0.6],
        [0.8, 0.14, 1],
        [0.7, 0.26, 1],
        [0.52, 0.26, 0.8],
        [0.46, 0.12],
      ],
      26,
      { at },
    );
    holes.push(
      lathe(
        K,
        'dark',
        [
          [0.47, 0.14],
          [0, 0.14],
        ],
        20,
        at,
      ),
    );
  }
  ctx.still(id, [collar.take('violet'), ...holes]);
  const lids = many(
      ctx,
      id,
      [
        lathe(
          K,
          'brass',
          [
            [0, 0],
            [0.66, 0, 0.6],
            [0.68, 0.1, 1],
            [0.6, 0.2, 1],
            [0.3, 0.24],
            [0.22, 0.4, 1],
            [0, 0.42],
          ],
          24,
        ),
      ],
      n,
    ),
    beams = many(ctx, id, [beamSkin(K)], n);
  let drip = 0;
  return {
    tick(dt, time) {
      let m = 0;
      for (let i = 0; i < n; i++) {
        const s = q[i],
          c = sin(s.yaw),
          d = cos(s.yaw),
          f = s.t,
          r = 0.24 + (f ? 0.3 + 11 * f : 0.05 * s.warn * abs(sin(time * 34 + i)));
        if (f < 2)
          lids.set(
            i,
            s.x + c * r,
            s.y + (f ? 5 * f - 11 * f * f : 0),
            s.z + d * r,
            1,
            1,
            1,
            s.yaw + 0.12 * s.warn * sin(time * 41 + i),
            PI / 2 + f * 9,
            0,
          );
        else lids.set(i, 0, -50, 0, 0.001);
        if (s.k > 0.04)
          beams.set(
            m++,
            s.x + c * 0.2,
            s.y,
            s.z + d * 0.2,
            s.k * (1 + 0.08 * sin(time * 40 + i)),
            s.k,
            5.2 * s.k,
            s.yaw,
          );
        if (s.warn > 0.3 && Math.random() < dt * 9 * s.warn)
          S(s.x + c * 0.4, s.y - 0.5, s.z + d * 0.4, 1, { vx: c * 2, vz: d * 2, spread: 0.8, size: 0.1, life: 0.6 });
      }
      if ((drip -= dt) < 0 && m) {
        drip = 0.05;
        const s = q[floor(Math.random() * n)];
        if (s.k > 0.3)
          S(s.x + sin(s.yaw) * 4.6 * s.k, s.y - 0.4, s.z + cos(s.yaw) * 4.6 * s.k, 4, {
            vx: sin(s.yaw) * 5,
            vz: cos(s.yaw) * 5,
            vy: 1,
            spread: 1.6,
            size: 0.2,
            life: 0.9,
          });
      }
      lids.show(n);
      lids.done();
      beams.show(m);
      beams.done();
    },
  };
};
// The railing round the lid, open where one comes up: two brass rails on violet posts. Drops into the lid when the valve is off.
export const lidrail = (ctx, t) => {
  brass(ctx);
  const { shape: K, L } = ctx,
    id = t.partId,
    b = new K.Board(),
    p = (d, y) => [t.r * sin((d * PI) / 180), y, t.r * cos((d * PI) / 180)],
    line = (y) => Array.from({ length: 55 }, (_, i) => p(t.from + ((t.to - t.from) * i) / 54, y)),
    out = [tube(K, 'brass', line(1.38), 0.09, 9), tube(K, 'brass', line(0.72), 0.05, 7)];
  for (let i = 0; i < 28; i++) {
    const [x, , z] = p(t.from + ((t.to - t.from) * i) / 27, 0);
    b.turned(
      [
        [0, 0],
        [0.2, 0, 0.6],
        [0.2, 0.08, 1],
        [0.08, 0.16],
        [0.08, 1.3],
        [0.15, 1.36, 1],
        [0.15, 1.48, 1],
        [0, 1.54],
      ],
      14,
      { at: K.at(x, 0, z) },
    );
  }
  out.push(b.take('violet'));
  const g = ctx.moving(id, out);
  return {
    tick() {
      const u = L.flags.drained ? smooth((L.time - L.flags.drainedAt) * 1.6) : 0;
      g.visible = u < 1;
      g.position.set(t.at.x, t.at.y - 1.9 * u, t.at.z);
    },
  };
};
// The bubble that brings him back up.
export const liftbubble = (ctx, t) => {
  const u = { t: { value: 0 } },
    mat = new T.ShaderMaterial({
      name: 'liftbubble',
      transparent: true,
      depthWrite: false,
      uniforms: u,
      vertexShader:
        'varying vec3 n,v,p;uniform float t;void main(){p=position;vec3 q=position*(1.+.03*sin(position.y*4.+t*3.)+.025*sin(position.x*5.-t*2.3));vec4 m=modelViewMatrix*vec4(q,1.);v=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
      fragmentShader: `varying vec3 n,v,p;uniform float t;void main(){vec3 N=normalize(n),V=normalize(v);float s=1.-max(dot(N,V),0.),f=pow(s,2.4);vec3 c=mix(vec3(.72,1.,.25),.5+.5*cos(6.283*(vec3(.0,.33,.67)+s*1.3+.25*sin(p.y*2.+t*.7))),.45)*f*1.25;float g=smoothstep(.93,.985,dot(N,normalize(vec3(-.45,.65,.6))))+.45*smoothstep(.965,.99,dot(N,normalize(vec3(.5,-.55,.65))));gl_FragColor=vec4(c+g,f*.75+g+.06);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
    m = new T.Mesh(new T.SphereGeometry(1.25, 28, 18), mat);
  m.renderOrder = 4;
  m.frustumCulled = false;
  ctx.group(t.partId).add(m);
  ctx.on('pop', (e) => spray(ctx)(e.x, e.y, e.z, 6, { vy: 1, spread: 3, size: 0.08, life: 0.5 }));
  return {
    tick(dt, time) {
      u.t.value = time;
      const k = t.size;
      m.visible = k > 0.03;
      m.position.set(t.x, t.y, t.z);
      m.scale.set(k, k * (t.inside ? 1.06 : 1), k);
    },
  };
};
