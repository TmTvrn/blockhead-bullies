// What happens at the goal when he has made it: foam cubes, one slow, enormous bubble, and the last gag.
import * as T from 'three';
import { lathe, many, rnd, smooth, spray } from '../../view/shapes/melted.js';

const { PI, sin, cos, exp, min, max, abs, hypot } = Math;

const id = 'p1';

// Foam cubes that shoot out of the door. d: when, a: which way, v: how far, u: how high, s: size, r: how fast they turn.
const SHOT = Array.from({ length: 70 }, (_, i) => ({
  d: 0.15 + 2.6 * rnd(i),
  a: (rnd(i + 9) - 0.5) * 1.5,
  v: 5 + 8 * rnd(i + 21),
  u: 5 + 7 * rnd(i + 33),
  s: 0.18 + 0.26 * rnd(i + 45),
  r: 3 + 9 * rnd(i + 57),
}));

// Whoever has spared Slinger sees him lob handfuls of them too. k: which handful.
const HANDFULS = Array.from({ length: 30 }, (_, i) => ({
  k: i % 3,
  a: (rnd(i + 80) - 0.5) * 1.1,
  v: 1.6 + 2.6 * rnd(i + 110),
  u: 9 + 3 * rnd(i + 140),
  s: 0.12 + 0.12 * rnd(i + 170),
  r: 4 + 8 * rnd(i + 200),
}));

export function makeParty(ctx, t) {
  const foam = foamCubes(ctx);
  const tickBubble = bigBubble(ctx, t);
  const tickPancake = pancake(ctx, t);
  let plate = null;

  // Where a cube of the first burst is, q seconds after it has left the door: [x, y, z, roll], or null when it has fallen past the deck.
  const flight = (f, q) => {
    const far = f.v * (1 - exp(-q * 1.1)) * 1.1;
    const x = t.at.x + sin(t.yaw + f.a) * far;
    const z = t.at.z + cos(t.yaw + f.a) * far;
    const y = 1.85 + f.u * q - 9 * q * q;
    if (y >= f.s * 0.4) return [x, y, z, f.r * q];
    const { floor } = ctx.L.s.hero;
    if (floor?.partId === 'slide') plate = floor;
    if (!plate || plate.probe(x, z) < 0) return [x, f.s * 0.45, z, f.r * 1.4];
    return y < -8 ? null : [x, y, z, f.r * q];
  };
  return {
    tick() {
      tickPancake();
      tickBubble();
      let n = 0;
      if (t.won)
        for (const f of SHOT) {
          const place = t.won < f.d ? null : flight(f, t.won - f.d);
          if (!place) continue;
          const [x, y, z, roll] = place;
          foam.set(n++, x, t.at.y + y, z, f.s, f.s, f.s, roll, roll * 0.6);
        }
      if (t.won && t.guest?.here)
        for (const f of HANDFULS) {
          const place = lob(t, f);
          if (place) foam.set(n++, ...place);
        }
      foam.show(n);
      if (t.won) foam.done();
    },
  };
}

function lob(t, f) {
  const w = t.won;
  const q = (w + 2.2 - f.k * 1.4) % 4.2;
  if (w < 1 + f.k * 1.4 || w > 26 || q < 0) return null;
  const y = 2.6 + f.u * q - 7 * q * q;
  if (y < 0.05) return null;
  const a = t.yaw + 0.5 + f.a;
  const x = t.guest.x + sin(a) * f.v * q;
  const z = t.guest.z + cos(a) * f.v * q;
  return [x, t.at.y + y, z, f.s, f.s, f.s, f.r * q, f.r * q * 0.6];
}

function foamCubes(ctx) {
  const K = ctx.shape;
  return many(
    ctx,
    id,
    [
      K.soft(
        'foam',
        'cube',
        (x, y, z) => K.brick(x, y, z, 0, 0, 0, 1, 1, 1, 0.24) + 0.06 * K.noise(x * 5, y * 5, z * 5),
        [
          [-0.6, -0.6, -0.6],
          [0.6, 0.6, 0.6],
        ],
        0.2,
      ),
    ],
    SHOT.length + HANDFULS.length,
  );
}

function bigBubble(ctx, t) {
  const K = ctx.shape;
  const big = ctx.moving(id, [
    lathe(
      K,
      'clear',
      Array.from({ length: 21 }, (_, i) => {
        const a = -PI / 2 + (i / 20) * PI;
        return [max(0, cos(a)), sin(a)];
      }),
      40,
    ),
  ]);
  big.visible = false;
  let popped = false;
  ctx.on('won', () => {
    popped = false;
  });
  return () => {
    const v = t.won - 1.4;
    big.visible = t.won > 0 && v > 0 && v < 5.5;
    if (big.visible) {
      const s = 0.15 + 0.75 * smooth(v / 1.6);
      const j = 0.09 * sin(v * 7) * exp(-v * 0.5);
      big.position.set(
        t.at.x + sin(t.yaw) * (0.4 + 0.6 * v) - 1.6,
        t.at.y + 2.25 + 0.3 * v * v * 0.6,
        t.at.z + cos(t.yaw) * (0.4 + 0.6 * v) + 0.4 * sin(v),
      );
      big.scale.set(s * (1 + j), s * (1 - j), s * (1 + j));
    } else if (v > 5.5 && !popped) {
      popped = true;
      spray(ctx)(big.position.x, big.position.y, big.position.z, 40, { vy: 1, spread: 5, size: 0.16, life: 1 });
    }
  };
}

// The last gag, for whoever has beaten both bosses in hiding: something pressed as flat as a pancake flops onto the arch, drinks what is left, and grows.
function pancake(ctx, t) {
  const K = ctx.shape;
  const hat = ctx.moving(id, [
    K.soft(
      'foam',
      'hat',
      (x, y, z) => {
        const c = 1.4;
        const d = max(hypot(x, z) - c, abs(y - 0.6) - 0.6);
        return d * 0.8 + 0.09 * (K.noise(x * 2.4, y * 2.4, z * 2.4) - 0.5) + 0.02;
      },
      [
        [-1.7, -0.2, -1.7],
        [1.7, 1.4, 1.7],
      ],
      0.09,
    ),
  ]);
  hat.visible = false;
  let swelled = false;
  ctx.on('won', () => {
    swelled = false;
  });
  const middle = new T.Vector3();
  const door = K.at(t.at.x, t.at.y, t.at.z, 0, t.yaw, 0);
  return () => {
    const k = t.topper;
    hat.visible = t.won > 0 && k > 0;
    if (!hat.visible) return;
    const fall = min(1, k / 0.55);
    const u = smooth((k - 1.5) / 1.1);
    const wob =
      exp(-max(0, k - 0.55) * 3) * sin(k * 22) * 0.25 +
      (k > 1.5 ? 0.12 * exp(-(k - 1.5) * 1.6) * sin((k - 1.5) * 14) : 0);
    const flat = 0.1 + 1.25 * u;
    hat.position.copy(middle.set(0.3, 5.75 + 5 * (1 - fall * fall), -0.9).applyMatrix4(door));
    hat.rotation.set(0.08, t.yaw, 0.12 * (1 - u) + 0.05 * wob);
    hat.scale.set((1.25 + 0.45 * u) * (1 - wob * 0.3), flat * (1 + wob), (0.75 + 0.75 * u) * (1 - wob * 0.3));
    if (u > 0.9 && !swelled) {
      swelled = true;
      ctx.sound?.play?.('boing', t.at.x, t.at.y + 5, t.at.z, 1, 0.6);
      spray(ctx)(t.at.x, t.at.y + 6.5, t.at.z, 26, { vy: 6, spread: 6, size: 0.15, life: 1.2 });
    }
  };
}
