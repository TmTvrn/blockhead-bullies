// What lies on the chute: puddles, beams, and crates that burst.
import { bolts, box, brass, face, lathe, many, rnd } from '../../view/shapes/melted.js';

const { sin, cos, PI, hypot, abs } = Math;

const id = 'slide';

export function layObstacle(ctx, p) {
  p.g = ctx.moving(id, p.kind === 'puddle' ? puddle(ctx, p) : beam(ctx));
  p.g.position.set(p.x, p.y, p.z);
  p.g.rotation.y = p.yaw;
  p.g.visible = false;
}

function puddle({ shape: K }, p) {
  const parts = [];
  const s = p.s;
  parts.push(
    face(
      K.skin(
        'slime',
        'puddle',
        (u, v) => {
          const a = u * 2 * PI;
          const f = 1 + 0.1 * sin(3 * a + s) + 0.07 * sin(5 * a - s) + 0.05 * sin(9 * a);
          const q = 1 - v;
          const h = 0.17 * (1 - q ** 5) + 0.05 * (1 - v) * sin(6 * a + s) * q;
          return [p.w * f * q * sin(a), 0.01 + h, (p.l / 2) * f * q * cos(a)];
        },
        44,
        9,
        true,
      ),
      5 * 45,
      [0, 1, 0],
    ),
  );
  for (let i = 0; i < 5; i++) {
    const x = (rnd(s + i) - 0.5) * p.w * 1.1;
    const z = (rnd(s + i + 9) - 0.5) * p.l * 0.7;
    const r = 0.12 + 0.2 * rnd(s + i + 3);
    parts.push(
      lathe(
        K,
        'clear',
        Array.from({ length: 8 }, (_, j) => [r * cos(((j / 7) * PI) / 2), r * sin(((j / 7) * PI) / 2)]),
        16,
        K.at(x, 0.12, z),
      ),
    );
  }
  return parts;
}

function beam({ shape: K }) {
  const parts = [];
  const b = new K.Board();
  b.turned(
    [
      [0, -3.05],
      [0.24, -3.05, 1],
      [0.24, 3.05, 1],
      [0, 3.05],
    ],
    24,
    { at: K.at(0, 0.52, 0, 0, 0, PI / 2) },
  );
  parts.push(b.take('cream'));
  for (let i = -3; i <= 3; i++)
    b.turned(
      [
        [0.2, -0.17],
        [0.262, -0.16, 1],
        [0.262, 0.16, 1],
        [0.2, 0.17],
      ],
      24,
      { at: K.at(i * 0.82, 0.52, 0, 0, 0, PI / 2) },
    );
  parts.push(b.take('amber'));
  for (const x of [-3, 3]) b.box(x, 0.6, 0, 0.5, 1.1, 0.7, { bevel: 0.12 });
  parts.push(b.take('violet'));
  return parts;
}

// Four walls of slats, a lid, four posts with a bolt.
function crateParts(ctx) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const slats = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      slats.push([0, 0.17 + i * 0.35, s * 0.62, 1.24, 0.3, 0.09]);
      slats.push([s * 0.62, 0.17 + i * 0.35, 0, 0.09, 0.3, 1.15]);
    }
  }
  for (const [x, y, z, a, h, d] of slats) b.box(x, y, z, a, h, d, { bevel: 0.025 });
  for (let i = 0; i < 4; i++) b.box((i - 1.5) * 0.32, 1.4, 0, 0.29, 0.08, 1.3, { bevel: 0.025 });
  const cream = b.take('cream');
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * 0.6, 0.7, z * 0.6, 0.2, 1.46, 0.2, { bevel: 0.05 });
  return [
    cream,
    b.take('violet'),
    ...bolts(
      K,
      [-1, 1].flatMap((x) => [-1, 1].map((z) => K.at(x * 0.6, 1.43, z * 0.6))),
      0.08,
    ),
  ];
}

// show(time, isShown): the whole ones, the golden one, and the boards of those that have just burst.
export function layCrates(ctx, crates) {
  const parts = crateParts(ctx);
  const whole = many(ctx, id, parts, crates.length);
  brass(ctx);
  const K = ctx.shape;
  const band = box(K, 'brass', 0, 0.72, 0, 1.36, 0.16, 1.36, { bevel: 0.04 });
  const golden = many(ctx, id, [{ ...parts[0], kind: 'amber' }, band], 1);
  const plank = new K.Board();
  plank.box(0, 0, 0, 1.1, 0.28, 0.09, { bevel: 0.03 });
  const shards = many(ctx, id, [plank.take('cream')], crates.length * 7);
  return {
    hide() {
      whole.show(0);
      shards.show(0);
      golden.show(0);
    },
    show(time, isHere) {
      const h = ctx.L.me;
      let n = 0;
      let m = 0;
      golden.show(0);
      for (const c of crates) {
        if (hypot(c.x - h.x, c.z - h.z) > 60 || !isHere) continue;
        if (c.gone < 9) {
          if (c.gone < 1.3) for (let i = 0; i < 7; i++) shards.set(m++, ...shardAt(c, i));
        } else if (c.gold) {
          golden.set(0, c.x, c.y + 0.06 * abs(sin(time * 5)), c.z, 1.02, 1.02, 1.02, c.yaw);
          golden.show(1);
          golden.done();
        } else whole.set(n++, c.x, c.y, c.z, 0.9, 0.9, 0.9, c.yaw);
      }
      whole.show(n);
      shards.show(m);
      whole.done();
      shards.done();
    },
  };
}

// The i-th board of a burst crate flies ahead, tumbling, and gets smaller: x, y, z, three sizes, three turns.
function shardAt(c, i) {
  const t = c.gone;
  const r = (a) => rnd(c.s * 3 + c.o + i * 5 + a) - 0.5;
  const ahead = 7;
  const size = 1 - 0.5 * t;
  return [
    c.x + sin(c.yaw) * ahead * t + r(1) * 9 * t,
    c.y + 0.7 + (5 + 4 * r(2)) * t - 13 * t * t,
    c.z + cos(c.yaw) * ahead * t + r(3) * 9 * t,
    size,
    size,
    size,
    r(4) * 14 * t,
    r(5) * 16 * t,
    r(6) * 16 * t,
  ];
}
