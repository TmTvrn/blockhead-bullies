import * as T from 'three';
import { blue, gold, red } from '../../core/palette.js';
import { registerMask } from '../faces.js';
import { clamp01, ease, mix, hop } from '../../core/math.js';
import { ink } from '../kit/builder.js';
import { PI, sin, cos, max, min, abs, half, sides, beat, recoil, now, span } from '../kit/curves.js';
import { tumble, wear } from '../kit/body.js';
import { feel } from '../kit/feel.js';

// He admires himself down the length of his nose.
registerMask('timber', {
  eyes: ['arch', 'low'],
  tense: ['blade', 'glare'],
  side: -1,
  gasp: 0,
  teeth: [-27, -22, -13, -15, -2, -19, 12, -13, 31, -3, 35, -9, 27, -25, 14, -29, 2, -25, -11, -31],
});

const S = 1.15,
  H = S / 2,
  X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0);
// How badly each block was stacked: sideways, fore and aft, twist.
const SLOP = [
  { x: 0, z: 0, twist: 0.05 },
  { x: 0.085, z: -0.05, twist: -0.13 },
  { x: -0.13, z: 0.06, twist: 0.1 },
  { x: 0.1, z: 0.02, twist: -0.09 },
];
// Fewer blocks have to try harder to look dangerous.
const NERVE = [1, 2.6, 1.7, 1.25, 1];
const SWAYS = [
  { from: 0, size: -0.026 },
  { from: 0.19, size: 0.05 },
  { from: 0.39, size: -0.082 },
];
// How far a hole of one block has closed for the j-th block above it.
const closed = (fallen, j) => S * (1 - clamp01(fallen / 0.42 - j * 0.17) ** 2);

export function buildTimber(part, body, face) {
  const blocks = [
    // Notched corners.
    part(body, ({ box, poly }) => {
      const a = H,
        b = H - 0.17;
      poly(red, [-b, -a, b, -a, b, -b, a, -b, a, b, b, b, b, a, -b, a, -b, b, -a, b, -a, -b, -b, -b], 0, S, 0, -H, -half);
      for (const x of sides) for (const z of sides) box(ink, x * (b + 0.02), 0, z * (b + 0.02), 0.17, S - 0.12, 0.17);
    }),
    // A line carved around the middle.
    part(body, ({ box }) => {
      box(blue, 0, 0.32, 0, S, 0.51, S);
      box(ink, 0, 0, 0, S - 0.09, 0.2, S - 0.09);
      box(blue, 0, -0.32, 0, S, 0.51, S);
    }),
    // Square studs. The back stays flush because it becomes a bridge.
    part(body, ({ box }) => {
      box(red, 0, 0, 0, S, S, S);
      box(ink, 0, 0, 0, S + 0.02, 0.62, 0.62);
      box(ink, 0, 0, 0, 0.62, 0.62, S + 0.02);
      box(red, 0, 0, 0, S + 0.17, 0.44, 0.44);
      box(red, 0, 0, 0, 0.44, 0.44, S + 0.05);
    }),
    // The quiff points the way he will fall.
    part(body, ({ box, poly }) => {
      box(gold, 0, 0, 0, S, S, S);
      poly(
        ink,
        [-0.4, 0.57, 0.5, 0.57, 0.57, 0.76, 0.55, 1.06, 0.4, 1.27, 0.12, 1.3, 0.27, 1.12, 0.24, 0.95, 0.02, 1, -0.28, 0.84],
        0,
        0.62,
        0.31,
        0,
        0,
        -half,
      );
    }),
  ];
  const act = face(blocks[3], S * 0.97, H + 0.007);
  const base = new T.Vector3(),
    step = new T.Vector3(),
    lie = new T.Vector3(),
    turn = new T.Quaternion(),
    tip = new T.Quaternion(),
    spin = new T.Quaternion(),
    e = new T.Euler();
  // One block on its neighbour: how it tips, where it slides, how far it
  // jumps and turns. `n` counts from the bottom, the boss is the one with the face.
  let ax, az, slide, side, rise, spinY;

  function emote(t, k, p, n, count, boss, f, from) {
    if (f.on) {
      // The laugh starts in his boots and climbs. The quiff does the pointing.
      const h = t * 10 - n * 1.15;
      rise = 0.11 * max(0, sin(h));
      az += 0.075 * sin(h * 0.5 + 0.6);
      spinY = 0.13 * sin(h * 0.5);
      ax += boss ? 0.34 * (1 - f.back) - 0.3 * f.back : 0.035 * (1 - f.back) - 0.03 * f.back;
    } else if (k === 'panic') {
      slide = 0.05 * sin(t * 40 + n * 2.4);
      if (boss) spinY = f.look * 0.8;
    } else if (k === 'fume') {
      rise = n === 0 ? 0 : 0.12 * beat(p % 0.3, 0.04 + n * 0.02, 0.1 + n * 0.02, 0.12 + n * 0.02, 0.24);
      az += 0.03 * sin(t * 30 + n);
    } else if (k === 'gasp' || k === 'notice') {
      rise = (0.1 + (0.16 * n) / count) * max(0, -f.squash * 4) * (n ? 1 : 0);
      if (boss) spinY = f.look;
    } else if (k === 'ouch') {
      const q = beat(p, -0.02 + n * 0.04, 0.1 + n * 0.04, 0.25, 1);
      az -= 0.1 * q * sin(from);
      ax += 0.1 * q * cos(from);
    }
  }

  function poke(p, n, boss) {
    // He has no finger. He has a bottom block.
    if (!n) slide = 0.85 * beat(p, 0.36, 0.5, 0.55, 0.76) - 0.16 * span(p, 0.2, 0.34, 0.1);
    ax += (boss ? 0.42 : 0.06) * span(p, 0.3, 0.75, 0.16) * (n ? 1 : 0);
  }

  function glance(u) {
    // Nothing to the left, nothing to the right, nothing behind him either.
    spinY = 1.3 * beat(u, 0.02, 0.1, 0.2, 0.26) - 1.3 * beat(u, 0.24, 0.33, 0.43, 0.5) + 2 * PI * ease((u - 0.55) / 0.33);
    rise = 0.09 * beat(u, 0.55, 0.6, 0.82, 0.9);
  }

  function takeAim(t, u, n, boss) {
    // Weight back, and the bottom block rattles like a loose tooth.
    if (!n) {
      slide = -0.52 * ease((u - 0.1) / 0.45) + 0.06 * sin(t * 70) * ease((u - 0.5) / 0.2);
      side = 0.3 * sin(u * PI * 6) * beat(u, 0.05, 0.25, 0.7, 0.95);
    } else ax += boss ? 0.3 * ease(u / 0.3) - 0.5 * ease((u - 0.8) / 0.2) : -0.03;
    if (!n) ax -= 0.09 * ease((u - 0.1) / 0.45);
  }

  return (t, k, p, m, w, c) => {
    const boot = c.mode === 'kick',
      f = feel(t, k, p, c, 8, 0.6),
      what = k === 'act' ? c.extra.act : '';
    const wind = k === 'wind' && !boot,
      strike = k === 'strike' && !boot,
      down = k === 'down',
      recover = k === 'recover',
      stun = k === 'stun';
    const count = max(1, min(4, c.extra.blocks ?? 4)),
      gone = 4 - count,
      nerve = NERVE[count];
    const drop = c.extra.drop || 0,
      fallen = 1 - drop;
    const back = wind ? ease((p - 0.61) / 0.2) + 0.09 * beat(p, 0.75, 0.84, 0.86, 1) : strike ? 1 - ease(p / 0.4) : 0;
    const loose = down ? 0 : strike ? 1 - ease(p / 0.35) : 1;
    const fall = strike ? half * p ** 2.5 : 0;
    const alarm = drop ? beat(fallen, 0.2, 0.42, 0.78, 1) : 0;
    const jolt = drop ? recoil(clamp01((fallen - 0.5) / 0.5), 2.5) : 0;
    const calm = wind ? 1 - ease(p / 0.2) : strike ? 0 : 1;
    // The blend at a phase change must not add a squash to a rigid tower.
    if (!stun && k !== 'die') {
      body.scale.setScalar(1);
      body.rotation.set(0, 0, 0);
      body.position.y = 0;
    }
    const look = k === 'idle' && c.extra.calm ? now(t, 8.2, 2.4, 2) : -1,
      preen = k === 'idle' && c.extra.calm ? now(t, 8.2, 1.9, 5.6) : -1;
    const aim = k === 'wind' && boot ? p : -1;
    base.set(0, 0, 0);
    turn.identity();
    let height = 0,
      slideLast = 0,
      sideLast = 0;
    for (let i = 0; i < 4; i++) {
      const b = blocks[i];
      b.visible = i >= gone;
      if (!b.visible) continue;
      const n = i - gone,
        boss = i === 3;
      const s = stun ? 1 - ease((p - 0.6) / 0.4) : 0;
      ax = slide = side = rise = spinY = 0;
      az = calm * (0.011 * sin(t * 1.7 - n * 0.55) + m * 0.06 * sin(t * 7 - n * 1.1) * (n ? -0.5 : 1));
      // Later blocks answer late, so the sway travels up the tower like a whip.
      if (wind) {
        const q = p - n * 0.018;
        for (const { from, size } of SWAYS) az += size * nerve * beat(q, from, from + 0.1, from + 0.13, from + 0.235);
      }
      ax -= back * nerve * (n ? 0.1 : 0.06);
      if (stun) az += 0.1 * s * sin(p * PI * 6 - n * 1.3);
      if (f.mood) emote(t, k, p, n, count, boss, f, c.extra.from || 0);
      if (what === 'poke') {
        poke(p, n, boss);
      } else if (what) {
        az += 0.085 * sin(p * PI * 2 - n * 0.4);
        rise = n ? 0.07 * (0.5 - 0.5 * cos(p * PI * 4 - n * 0.6)) : 0;
        if (boss) ax += 0.2 * sin(p * PI * 2);
      }
      if (look >= 0 && boss) glance(look);
      if (preen >= 0) {
        const q = beat(preen, n * 0.09, 0.12 + n * 0.09, 0.15 + n * 0.09, 0.34 + n * 0.09);
        rise = n ? 0.13 * q : 0;
        spinY = (n % 2 ? 1 : -1) * 0.25 * q;
      }
      if (aim >= 0) takeAim(t, aim, n, boss);
      if (boss) ax += 0.36 * alarm + 0.05 * calm * (1 + sin(t * 0.9)) * (1 - m);
      // After a punch the stack drops in order, bottom block first.
      const gap = drop ? closed(fallen, n) - (n ? closed(fallen, n - 1) : 0) : 0;
      const slop = SLOP[i],
        kick = loose * (1 + 1.6 * jolt * (n % 2 ? -1 : 1));
      // Tilt over an edge, like a real block. Nothing sinks into its neighbour.
      step.set(
        (n ? slop.x * kick : 0) + (n === 1 ? -sideLast : 0) + side,
        gap + rise + H * (sin(abs(ax)) + sin(abs(az))),
        (n ? slop.z * kick : 0) + (n === 1 ? -slideLast : 0) + slide,
      );
      slideLast = slide;
      sideLast = side;
      base.add(step.applyQuaternion(turn));
      turn.multiply(tip.setFromEuler(e.set(ax, 0, az)));
      b.position.copy(step.set(0, H, 0).applyQuaternion(turn)).add(base);
      base.add(step.set(0, S, 0).applyQuaternion(turn));
      b.quaternion.copy(turn).multiply(tip.setFromAxisAngle(Y, slop.twist * loose + spinY));
      let squash = 0,
        seated = 1;
      if (fall) {
        // Rigid topple over the front bottom edge.
        const y = b.position.y,
          z = b.position.z - H,
          cf = cos(fall),
          sf = sin(fall);
        b.position.y = y * cf - z * sf;
        b.position.z = y * sf + z * cf + H;
        b.quaternion.premultiply(tip.setFromAxisAngle(X, fall));
      } else if (down || recover) {
        // The head clatters round to face the sky, so nobody misses the look.
        const q = recover ? clamp01((p - 0.05 - n * 0.17) / 0.33) : 0,
          u = ease(q);
        const roll = boss ? PI * (down ? ease((p - 0.015) / 0.12) : 1) : 0;
        const air = down ? (boss ? 0.3 * hop(clamp01(p / 0.15)) : 0.075 * hop(clamp01((p - 0.004 - n * 0.008) / 0.055))) : 0;
        const shiver = down ? 0.018 * sin(t * 52 + n * 2) * ease((p - 0.86) / 0.1) : 0.018 * sin(t * 52 + n * 2) * (1 - clamp01(p / 0.05 + n * 0.4));
        lie.set(shiver, H + air, H + S * (n + 0.5));
        b.position.set(
          mix(lie.x, b.position.x, u),
          mix(lie.y, b.position.y, ease(q * 1.25)) + (0.42 + 0.12 * n) * hop(q) + H * (cos(half * (1 - u)) + sin(half * (1 - u)) - 1),
          mix(lie.z, b.position.z, u),
        );
        e.set(half * (1 - u), 0, 0);
        tip.setFromEuler(e).multiply(spin.setFromAxisAngle(Y, roll * (1 - u)));
        b.quaternion.slerp(tip, 1 - u);
        seated = u;
        squash = recover ? 0.13 * beat(p, 0.35 + n * 0.17, 0.4 + n * 0.17, 0.41 + n * 0.17, 0.5 + n * 0.17) : 0;
      }
      // Squeezed from the top, so the bottom face stays on its neighbour.
      b.scale.set(1 + 0.5 * squash, 1 - squash, 1 + 0.5 * squash);
      b.position.y -= squash * H + height * seated;
      height += squash * S;
    }
    if (k === 'die') {
      // The stack goes every way at once and the head drops straight down.
      for (let i = 0; i < 3; i++) blocks[i].position.x += (i % 2 ? 1 : -1) * 0.9 * p * (i + 1) * 0.5;
      tumble(body, p, c, S * count, 0.2);
    } else if (k === 'idle' || f.mood || what) wear(body, f, k === 'ouch' ? 0 : 0.2);
    act(
      f.mood
        ? f.mood
        : what
          ? what === 'poke'
            ? p > 0.4 && p < 0.8
              ? 'haha'
              : 'smug'
            : p < 0.5
              ? 'smug'
              : 'haha'
          : aim >= 0
            ? p < 0.5
              ? 'smug'
              : 'angry'
            : boot && k === 'strike'
              ? 'bellow'
              : look >= 0
                ? look < 0.5
                  ? 'angry'
                  : 'shock'
                : preen >= 0
                  ? 'smug'
                  : alarm > 0.1
                    ? 'shock'
                    : wind
                      ? p < 0.6
                        ? 'smug'
                        : p < 0.8
                          ? 'shock'
                          : 'grit'
                      : strike
                        ? 'bellow'
                        : down
                          ? p < 0.5
                            ? 'dazed'
                            : 'angry'
                          : recover
                            ? p < 0.7
                              ? 'grit'
                              : 'idle'
                            : stun
                              ? 'dazed'
                              : 'idle',
    );
  };
}
