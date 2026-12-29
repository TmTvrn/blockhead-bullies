// Pictures of the things of part 6: the tank, its jets, the bursting seam, the exam on the lid with the great valve. Owner: D. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).

import { bolts, brass, face, lathe, many, rnd, smooth, spray } from '../../view/shapes/melted.js';
import * as T from 'three';

const { PI, sin, cos, sqrt, max, hypot, min, atan2, floor, abs } = Math;

export const ringBolts = (K, r, y, n, size = 0.09, from = 0) =>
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
