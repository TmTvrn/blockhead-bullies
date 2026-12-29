// The great valve on the lid: a wheel on a dome that only the squirts of three sponges can turn. It creaks, jerks on, blows its whistles.
import * as T from 'three';
import { ringBolts } from '../../view/shapes/lids.js';
import { brass, face, lathe, many, spray } from '../../view/shapes/melted.js';

const { PI, cos, sin, max, min, abs } = Math;

function dome(ctx, t, at) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const id = t.partId;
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
}

// Scoops stand on its rim: here the squirts push.
function wheelOf(ctx, t) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const id = t.partId;
  const rim = 1.5;
  const out = [
    face(
      K.skin(
        'brass',
        'rim',
        (u, v) => {
          const a = u * 2 * PI;
          const p = v * 2 * PI;
          const w = 0.15 + 0.012 * cos(a * 16);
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
  return g;
}

// Four pipes over the lid to four whistles: they blow at every third.
function whistles(ctx, t, at) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const id = t.partId;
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
    W.push(new T.Vector3(0, 1.8, 9.05).applyMatrix4(m));
    ctx.still(id, [b.take('brass')]);
    for (const z of [3.2, 6.6]) b.box(0, 0.08, z, 0.6, 0.16, 0.26, { bevel: 0.05, at: m });
    ctx.still(id, [b.take('violet')]);
  }
  return W;
}

// Three lamps on the dome, one for every third that is done.
function lampsOfThirds(ctx, t) {
  const id = t.partId;
  const { shape: K } = ctx;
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
    const a = PI + (i - 1) * 0.42;
    const m = K.at(t.at.x + 1.62 * sin(a), 87.24, t.at.z + 1.62 * cos(a), 0.12 * cos(a), 0, 0);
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
  return lamps;
}

export const greatvalve = (ctx, t) => {
  brass(ctx);
  const { shape: K, L } = ctx;
  const id = t.partId;
  const at = K.at(t.at.x, 87, t.at.z);
  const S = spray(ctx);
  dome(ctx, t, at);
  const g = wheelOf(ctx, t);
  const W = whistles(ctx, t, at);
  const lamps = lampsOfThirds(ctx, t);
  let jerk = 0;
  let blow = 0;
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
