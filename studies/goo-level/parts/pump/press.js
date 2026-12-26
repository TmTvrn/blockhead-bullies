// Pictures of the two hidden rooms: grate, bubble and loose sponges of the drain; door, shields, locks, press, spray, cage and hatch of the pump
// room; Cobra's puddles, Guzzler's burps and his suction. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
//   acidSign(ctx, partId, matrix, size)     THE sign for acid, the same on machine, channel and tank: a fat drop over a wave, on a round amber plate, looking to +z
//   inner(ctx, id)                          a room nobody sees from outside: { show(on) } hides everything of that part, however near he is

import { TAU, lathe, many, pose } from '../../view/shapes/rooms.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import { ROOM as PUMP } from './play.js';

const { PI, sin, cos, min, hypot, atan2, max } = Math;

export const shield = (ctx, t) => {
  const K = ctx.shape,
    o = t.shield,
    id = t.partId,
    b = new K.Board();
  ctx.still(
    id,
    [
      lathe(
        K,
        'violet',
        [
          [0.62, 0],
          [0.62, 0.1, 1],
          [0.5, 0.2, 0.8],
          [0.24, 0.26, 0.5],
          [0.2, 0.42],
          [0, 0.42],
        ],
        32,
      ),
      lathe(
        K,
        'black',
        [
          [0.8, 0],
          [0.78, 0.03, 1],
          [0.6, 0.035],
        ],
        40,
      ),
    ],
    K.at(o.x, o.y, o.z),
  );
  const tick8 = new K.Board();
  for (let i = 0; i < 8; i++)
    tick8.box(0, 0.045, 0.71, 0.05, 0.02, 0.12, { bevel: 0.005, at: K.at(o.x, o.y, o.z, 0, (i * PI) / 4, 0) });
  ctx.still(id, [tick8.take('amber')]);
  // a round shield: a stout amber rim with steel spokes, and between them frosted glass, so that nobody is ever lost behind it. In a violet fork. Its edge points at a notch in the foot.
  const parts = [],
    glass = [
      lathe(
        K,
        'clear',
        [
          [0, 0.03],
          [0.8, 0.03],
          [0.8, -0.03],
          [0, -0.03],
        ].reverse(),
        48,
        K.at(0, 1.25, 0, PI / 2, 0, 0),
      ),
    ];
  for (const s of [-1, 1]) {
    b.hose(
      [
        [0, 0.36, 0],
        [s * 0.5, 0.42, 0],
        [s * 1.02, 0.7, 0],
        [s * 1.06, 1.25, 0],
      ],
      0.075,
      12,
      {},
    );
    b.box(s * 1.05, 1.25, 0, 0.16, 0.3, 0.3, { bevel: 0.05 });
  }
  parts.push(b.take('violet'));
  b.box(0, 1.25, 0.1, 0.34, 0.34, 0.06, { bevel: 0.03 });
  b.box(0, 1.25, -0.1, 0.34, 0.34, 0.06, { bevel: 0.03 });
  for (const s of [-1, 1])
    parts.push(
      lathe(
        K,
        'steel',
        [
          [0, 0.1],
          [0.2, 0.09, 0.4],
          [0.36, 0.04, 1],
          [0.36, 0],
        ].reverse(),
        32,
        K.at(0, 1.25, 0, (s * PI) / 2, 0, 0),
      ),
    );
  const hub = b.take('amber'),
    rim = lathe(
      K,
      'amber',
      [
        [0.78, -0.09],
        [0.93, -0.1, 0.8],
        [0.99, -0.05, 1],
        [0.99, 0.05, 1],
        [0.93, 0.1, 0.8],
        [0.78, 0.09],
        [0.76, 0, 0.6],
        [0.78, -0.09],
      ],
      48,
      K.at(0, 1.25, 0, PI / 2, 0, 0),
    );
  parts.push({
    kind: 'amber',
    geometry: mergeGeometries(
      [hub, rim].map((p) => {
        const q = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone();
        for (const a of Object.keys(q.attributes))
          if (!['position', 'normal', 'edge'].includes(a)) q.deleteAttribute(a);
        if (!q.attributes.edge)
          q.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(q.attributes.position.count), 1));
        return q;
      }),
    ),
  });
  for (let i = 0; i < 6; i++)
    b.box(0, 0.48, 0, 0.09, 0.66, 0.1, { bevel: 0.03, at: K.at(0, 1.25, 0, 0, 0, (i / 6) * TAU) });
  parts.push(b.take('steel'), ...glass);
  const g = ctx.moving(id, parts);
  g.position.set(o.x, o.y, o.z);
  return {
    tick(_, time) {
      g.rotation.y = o.turn;
      g.rotation.z = o.wob * 0.1 * sin(time * 38);
    },
  };
};

export const lock = (ctx, t) => {
  const K = ctx.shape,
    l = t.lock,
    id = t.partId,
    m = K.at(l.x, l.y, l.z, 0, l.yaw, 0); // looks to +z, towards the room
  const foot = lathe(
      K,
      'violet',
      [
        [1.0, 0],
        [1.0, 0.16, 1],
        [0.84, 0.3, 1],
        [0.74, 0.3, 0.6],
        [0.7, 0.12],
      ],
      48,
      K.at(0, 0, -0.4, PI / 2, 0, 0),
    ),
    cup = lathe(
      K,
      'dark',
      [
        [0.72, 0],
        [0.3, 0.05],
        [0, 0.06],
      ],
      32,
      K.at(0, 0, -0.32, PI / 2, 0, 0),
    );
  ctx.still(id, [foot, cup], m);
  const nuts = [];
  for (let i = 0; i < 6; i++)
    K.screw(nuts, sin((i * TAU) / 6 + 0.5) * 0.92, cos((i * TAU) / 6 + 0.5) * 0.92, -0.16, 0.09, PI / 2, 0, 0);
  ctx.still(id, nuts, m);
  {
    const n = new K.Board();
    for (let i = 0; i <= l.i; i++) n.box((i - l.i / 2) * 0.42, 1.42, -0.3, 0.24, 0.5, 0.14, { bevel: 0.05 });
    ctx.still(id, [n.take('amber')], m);
  } // one, two, three
  const b = new K.Board(),
    star = Array.from({ length: 16 }, (_, i) => {
      const a = -(i / 16) * TAU,
        r = i % 2 ? 0.34 : 0.52;
      return [sin(a) * r, cos(a) * r];
    });
  b.plate(star, -0.1, 0.12, { bevel: 0.04 });
  const wheel = ctx.moving(id, [b.take('amber')]),
    hot = ctx.moving(id, [
      lathe(
        K,
        'lamp',
        [
          [0.24, 0.1],
          [0.24, 0.17],
          [0.12, 0.22],
          [0, 0.23],
        ],
        28,
        K.at(0, 0, 0, PI / 2, 0, 0),
      ),
    ]),
    ok = ctx.moving(id, [
      lathe(
        K,
        'slime',
        [
          [0.24, 0.1],
          [0.24, 0.17],
          [0.12, 0.22],
          [0, 0.23],
        ],
        28,
        K.at(0, 0, 0, PI / 2, 0, 0),
      ),
    ]);
  for (const g of [wheel, hot, ok]) {
    g.position.set(l.x, l.y, l.z);
    g.rotation.y = l.yaw;
  }
  let open = 0;
  const next = () => t.boss.awake && !t.boss.over && t.boss.stage === l.i;
  return {
    tick(dt, time) {
      open += ((l.done ? 1 : 0) - open) * min(1, dt * 7);
      wheel.rotation.z = open * 2.4 + l.heat * time * 9 + l.knock * 0.2 * sin(time * 50);
      wheel.position.y = l.y - open * 0.1;
      const s = next() ? 1 + 0.18 * sin(time * 7) + l.heat * 0.7 : 0.7;
      hot.visible = !l.done;
      hot.scale.setScalar(s);
      ok.visible = l.done;
    },
  };
};

// The press: behind glass three little ones stand in the way of a plate that never quite comes. A machine: no face on it.
export const press = (ctx, t) => {
  const K = ctx.shape,
    id = t.partId,
    { x, y, z } = t.at,
    m = K.at(x, y, z),
    b = new K.Board();
  const plate = [];
  b.box(0, 0, 0, 5.2, 0.5, 2.6, { bevel: 0.09 });
  plate.push(b.take('steel'));
  b.box(0, -0.3, 0, 4.8, 0.16, 2.3, { bevel: 0.06 });
  plate.push(b.take('black'));
  for (const s of [-1, 1])
    b.turned(
      [
        [0.34, 0.2],
        [0.34, 6],
      ],
      24,
      { at: K.at(s * 1.6, 0, 0) },
    );
  plate.push(b.take('steel'));
  b.box(0, 0.5, 1.1, 5.2, 0.4, 0.2, { bevel: 0.05 });
  plate.push(b.take('amber'));
  const top = ctx.moving(id, plate);
  const gate = ctx.moving(
    id,
    (() => {
      b.box(0, 1.45, 0, 5.6, 2.9, 0.08, { bevel: 0.03 });
      const g = b.take('clear');
      for (const s of [-1, 1]) b.box(0, 1.45 + s * 1.45, 0, 5.8, 0.18, 0.2, { bevel: 0.05 });
      return [g, b.take('steel')];
    })(),
  );
  const flow = ctx.slime.stream(id, {
      from: [x + 4.4, y + 8, z + 2.2],
      to: [x + 4.4, y + 2.2, z + 2.2],
      r: 0.2,
      on: true,
      ring: false,
    }),
    flow2 = ctx.slime.stream(id, {
      from: [x - 4.4, y + 8, z + 2.2],
      to: [x - 4.4, y + 2.2, z + 2.2],
      r: 0.2,
      on: true,
      ring: false,
    });
  void m;
  let rise = 0;
  return {
    tick(dt, time) {
      const off = ctx.L.flags.press === 'off';
      flow.on = flow2.on = !off;
      rise += ((off ? 1 : 0) - rise) * min(1, dt * 2);
      top.position.set(
        x,
        y + 4.0 - 0.75 * t.push * (1 - rise) + 1.4 * rise + (t.push > 0.97 && !off ? 0.03 * sin(time * 60) : 0),
        z + 0.2,
      );
      gate.position.set(x, y + 0.15 + 3.4 * rise, z + 1.7);
      gate.visible = rise < 0.97;
    },
  };
};

// His spray: where it will go (chevrons that run along the floor), and the stuff itself with drops at every bend.
export const spray = (ctx, t) => {
  const f = t.boss,
    R = f.extra.ray,
    K = ctx.shape,
    id = t.partId,
    y = PUMP.y,
    b = new K.Board();
  b.plate(
    [
      [-0.42, -0.2],
      [0, 0.12],
      [0.42, -0.2],
      [0.42, 0.02],
      [0, 0.36],
      [-0.42, 0.02],
    ],
    0,
    0.03,
    { bevel: 0.008, at: K.at(0, 0, 0, PI / 2, 0, 0) },
  );
  const arrows = many(ctx, id, [b.take('lamp')], 90);
  const tube = many(
      ctx,
      id,
      [
        K.skin(
          'slime',
          'jet',
          (u, v) => {
            const a = u * TAU,
              r = 0.3 + 0.05 * sin(v * TAU * 3) + 0.03 * sin(a * 3 + v * 20);
            return [sin(a) * r, cos(a) * r, v];
          },
          20,
          24,
          true,
        ),
      ],
      10,
    ),
    knot = many(ctx, id, [{ kind: 'slime', geometry: new T.SphereGeometry(0.42, 18, 12) }], 40),
    beads = Array.from({ length: 26 }, (_, i) => i * 1.618);
  const light = ctx.light(id, '#c8ff3a', 0, [f.x, y + 1.5, f.z + 4], 12);
  const lip = new T.Vector3();
  return {
    tick(_, time) {
      const x = f.extra,
        aim = x.aim,
        beam = x.beam,
        way = x.way ?? 0;
      let n = 0,
        s = 0,
        k = 0;
      light.power = beam * 60;
      light.at.set(f.x, y + 1.5, f.z + 4);
      // The way is always there, small and calm, as soon as he is awake. When he takes aim it fills up from his mouth on, big and quick.
      if (way > 0.02 && beam < 0.05) {
        let far = 0;
        const reach = aim * 60,
          step = 0.95,
          run = aim > 0.01 ? time * 5 : time * 1.2;
        for (let i = 0; i < R.n - 1 && n < 90; i++) {
          const a = R.p[i],
            c = R.p[i + 1],
            l = hypot(c.x - a.x, c.z - a.z),
            yaw = atan2(c.x - a.x, c.z - a.z),
            shift = (((run - far) % step) + step) % step;
          for (let d = shift; d < l && n < 90; d += step) {
            const hot = aim > 0.01 && far + d < reach;
            arrows.put(
              n++,
              pose(
                a.x + ((c.x - a.x) * d) / l,
                y + 0.03,
                a.z + ((c.z - a.z) * d) / l,
                0,
                yaw,
                0,
                hot ? 1.25 * (0.8 + 0.2 * sin(time * 20)) : 0.62 * way,
              ),
            );
          }
          far += l;
        }
      }
      if (beam > 0.02) {
        for (let i = 0; i < R.n - 1; i++) {
          const a = R.p[i],
            c = R.p[i + 1],
            l = hypot(c.x - a.x, c.z - a.z),
            yaw = atan2(c.x - a.x, c.z - a.z),
            w = beam * (0.95 + 0.12 * sin(time * 50 + i));
          if (l < 0.05) continue;
          const me = i ? null : ctx.crew?.bodyFor?.(f);
          if (me?.bubble) {
            me.bubble.getWorldPosition(lip);
            const lx = c.x - lip.x,
              ly = y + 1.15 - lip.y,
              lz = c.z - lip.z;
            tube.put(
              s++,
              pose(lip.x, lip.y, lip.z, atan2(-ly, lz), atan2(lx, hypot(ly, lz)), 0, w, w, hypot(lx, ly, lz)),
            );
          } else tube.put(s++, pose(a.x, y + 1.15, a.z, 0, yaw, time * 7, w, w, l));
          knot.put(k++, pose(c.x, y + 1.15, c.z, time * 5, i, 0, beam * (0.9 + 0.25 * sin(time * 37 + i * 2))));
          if (i === R.n - 2 || i > 0) {
            const q = i === R.n - 2 ? c : a;
            for (let j = 0; j < 9 && k < 40; j++) {
              const u = (time * 2.6 + beads[j + i]) % 1,
                an = beads[j * 2] * 5.1;
              knot.put(
                k++,
                pose(
                  q.x + sin(an) * u * 1.5,
                  y + 1.15 + u * (1.8 - (j % 3) * 0.5) - 3.2 * u * u,
                  q.z + cos(an) * u * 1.5,
                  0,
                  0,
                  0,
                  0.34 * (1 - u) * beam,
                ),
              );
            }
          }
        }
      }
      arrows.show(n);
      tube.show(s);
      knot.show(k);
    },
  };
};

// ---------------------------------------------------------------- foes' own stuff
// Cobra: the spit in the air and the two puddles.
export const spit = (ctx, t) => {
  const f = t.boss ?? t.foe ?? t.at,
    K = ctx.shape,
    id = t.partId,
    pud = many(
      ctx,
      id,
      [
        K.soft(
          'slime',
          'puddle',
          (x, y, z) => {
            const a = atan2(x, z),
              r = 0.92 + 0.1 * sin(a * 3 + 1) + 0.06 * sin(a * 5);
            return hypot(max(0, hypot(x, z) - r + 0.1), y * 1.0) - 0.09;
          },
          [
            [-1.2, -0.12, -1.2],
            [1.2, 0.14, 1.2],
          ],
          0.07,
        ),
      ],
      2,
    ),
    drops = many(ctx, id, [{ kind: 'slime', geometry: new T.SphereGeometry(1, 14, 10) }], 16);
  return {
    tick(_, time) {
      let n = 0,
        k = 0;
      for (const p of f.extra.puddles ?? []) {
        if (!(p.t < 2.8)) continue;
        const u = min(1, p.t / 0.18),
          v = p.t < 2.2 ? 1 : max(0, 1 - (p.t - 2.2) / 0.6),
          r = p.r * u * v;
        if (r > 0.03) pud.put(n++, pose(p.x, p.y + 0.02, p.z, 0, p.x, 0, r, 0.6 + 0.4 * v, r));
      }
      if (f.phase === 'strike' && f.age < 0.34) {
        const a = f.extra.aim,
          hx = f.x + sin(f.yaw) * 1.0,
          hz = f.z + cos(f.yaw) * 1.0;
        for (const s of [-1, 1])
          for (let i = 0; i < 7; i++) {
            const u = f.age / 0.3 - i * 0.07;
            if (u < 0 || u > 1) continue;
            const ox = cos(f.yaw) * s * 0.35 * (1 - u),
              oz = -sin(f.yaw) * s * 0.35 * (1 - u);
            drops.put(
              k++,
              pose(
                hx + (a.x - hx) * u + ox,
                f.y + 2.3 * (1 - u) + 2.4 * u * (1 - u),
                hz + (a.z - hz) * u + oz,
                0,
                f.yaw,
                0,
                0.17 - i * 0.015,
                0.17 - i * 0.015,
                0.3,
              ),
            );
          }
      }
      void time;
      pud.show(n);
      drops.show(k);
    },
  };
};
