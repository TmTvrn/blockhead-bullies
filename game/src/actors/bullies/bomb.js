import { blue, gold, red } from '../../core/palette.js';
import { ease, clamp01, hop } from '../../core/math.js';
import { registerMask } from '../faces.js';
import { ink, joint } from '../kit/builder.js';
import { PI, sin, cos, max, abs, half, sides, beat, pulse, knock, now, span } from '../kit/curves.js';
import { air, gloat } from '../kit/acts.js';
import { aloft, tumble, wear } from '../kit/body.js';
import { feel } from '../kit/feel.js';

const SMIRK = [-33, -10, -19, -19, -7, -15, 3, -21, 14, -14, 22, -17, 36, -3, 25, -28, 12, -25, 2, -35, -10, -26, -21, -30];
registerMask('bomb', {
  eyes: ['drop', 'high'],
  tense: ['low', 'peak'],
  side: 1,
  gasp: 2,
  teeth: [-28, -24, -17, -9, -6, -14, 7, -7, 23, -17, 28, -32, 14, -24, 3, -31, -7, -23, -17, -31],
  // His own teeth droop at rest. That is no way to look pleased.
  grin: SMIRK,
  smirk: SMIRK,
});

export function buildBomb(part, body, face) {
  const rig = joint(body),
    orb = joint(rig);
  // Two red caps part to reveal a jagged gold grin around the equator.
  const upper = part(orb, ({ shell, poly, box }) => {
    shell([
      [0, 0.895, 0.794, red],
      [0.37, 0.82, 0.773, red],
      [0.84, 0.437, 0.416, red],
    ]);
    // A collar round the wick, and a lid seam that shows from above.
    box(ink, 0, 0.83, 0, 0.52, 0.1, 0.5);
    box(ink, 0, 0.41, 0, 1.61, 0.07, 1.52);
    poly(ink, [-0.075, 0.806, 0.085, 0.806, 0.036, 1.132, -0.306, 1.391, -0.366, 1.263, -0.117, 1.041], -0.093, 0.186);
  });
  const lower = part(orb, ({ shell, box, poly }) => {
    shell([
      [-0.84, 0.451, 0.407, red],
      [-0.37, 0.82, 0.773, red],
      [0, 0.895, 0.794, red],
    ]);
    box(ink, 0, 0.191, 0, 1.57, 0.416, 1.453);
    const zigzag = [
      -0.73, 0.025, -0.382, 0.247, -0.173, 0.179, 0.16, 0.364, 0.337, 0.253, 0.735, 0.367, 0.396, 0.098, 0.15, 0.193, -0.109, 0.02, -0.369, 0.112,
      -0.73, 0.004,
    ];
    for (const side of sides) poly(gold, zigzag, 0, 0, 0.79 * side, 0, 0, side * half);
    poly(gold, zigzag, 0.731);
  });
  const block = part(
    orb,
    ({ poly }) => poly(gold, [-0.557, 0.557, 0.557, 0.557, 0.557, -0.497, 0.387, -0.646, -0.387, -0.646, -0.557, -0.497], -0.159, 0.243),
    0,
    0.036,
    0.824,
  );
  const act = face(block, 1.117, 0.096);
  const star = part(
    upper,
    ({ poly }) => {
      const pts = [];
      for (let i = 0; i < 12; i++) {
        const r = i % 2 ? 0.154 : 0.382;
        pts.push(r * sin((i * PI) / 6), r * cos((i * PI) / 6));
      }
      poly(gold, pts, -0.094, 0.188);
    },
    -0.355,
    1.347,
  );
  const boots = sides.map((d) => {
    const boot = part(rig, ({ shell }) =>
      shell([
        [-0.207, 0.232, 0.42, ink, 0.073],
        [-0.13, 0.232, 0.42, blue, 0.073],
        [-0.034, 0.224, 0.411, blue, 0.073],
        [0.092, 0.212, 0.316, blue, -0.021],
        [0.11, 0.197, 0.203, blue, -0.135],
        [0.308, 0.186, 0.192, blue, -0.135],
      ]),
    );
    boot.name = d < 0 ? 'leftBoot' : 'rightBoot';
    return boot;
  });
  // He always shows his face, so ahead is a direction, not an axis.
  let yaw = 0,
    fx = 0,
    fz = 1;

  // One boot, from the point of view of where he is going.
  function put(i, along, up, pitch, out = 0.5) {
    const d = sides[i];
    boots[i].position.set(d * out * (0.45 + 0.55 * abs(fz)) + fx * along, 0.218 + up, fz * along + d * out * fx * -0.4);
    boots[i].rotation.set(pitch, yaw * 0.8, 0, 'YXZ');
  }

  function dangle(t, tick, roll, flick) {
    // Upstairs and helpless. The kicks get faster as the wick gets shorter.
    const pace = t * 13 + tick * 5;
    orb.position.y += 0.24;
    orb.rotation.set(-0.26 + 0.1 * sin(t * 6), roll + 0.12 * sin(t * 9), 0.14 * sin(t * 7.4) + flick);
    act(tick > 1.6 ? 'shock' : tick > 0.8 ? 'grit' : 'angry');
    for (let i = 0; i < 2; i++) {
      const d = sides[i],
        kick = sin(pace + i * PI);
      boots[i].position.set(d * 0.5, 0.4 + 0.12 * Math.abs(kick), 0.1 + 0.36 * kick);
      boots[i].rotation.set(-0.95 * kick, 0.1 * d + roll, -0.12 * d);
    }
  }

  function laugh(t, f) {
    // The lid flaps. One boot drums on the floor, the other one says who.
    upper.position.y = 0.06 + 0.2 * f.ha;
    lower.position.y = -0.03;
    orb.position.y += 0.1 * f.ha - 0.12;
    orb.rotation.x -= 0.24 * f.back - 0.06;
    put(0, -0.1, 0.2 * abs(sin(t * 12)), 0.3 * sin(t * 12));
    put(1, 0.78 + 0.1 * sin(t * 9), 0.42 + 0.06 * f.ha, -1.05, 0.36);
    act(f.mood);
  }

  function pop(t, p, roll, calm) {
    // Knees up. This is the brave part.
    const spin = calm ? 0 : 2 * PI * ease(p);
    orb.scale.setScalar(1.12 + 0.22 * p);
    orb.position.y = 1.35;
    orb.rotation.set(-0.3 + spin, roll, 0);
    star.scale.setScalar(1.5 + 0.4 * sin(t * 50));
    for (let i = 0; i < 2; i++) put(i, 0.25, 0.45 + 0.2 * hop(p), -0.9);
    act('bellow');
  }

  function play(what, p) {
    if (what === 'bounce') {
      const up = air(p),
        land = knock(p, 0.5, 0.17);
      orb.position.y = 1.3 + 0.6 * up - 0.24 * land;
      orb.scale.set(1 + 0.14 * land, 1 - 0.17 * land, 1 + 0.14 * land);
      upper.position.y = 0.18 * land + 0.05 * up;
      orb.rotation.x -= 0.12 * up;
      for (let i = 0; i < 2; i++) put(i, 0.28 * up, 0.6 * up, -0.9 * up + 0.1);
      act(gloat(p, land));
    } else if (what === 'shove') {
      // It is a bomb kicking you, and it thinks that is hilarious.
      const back = span(p, 0.12, 0.3, 0.12),
        kick = beat(p, 0.29, 0.4, 0.44, 0.72);
      put(1, -0.55 * back + 0.98 * kick, 0.3 * back + 0.36 * kick, 0.8 * back - 1.1 * kick, 0.3);
      orb.rotation.x += 0.2 * back - 0.34 * kick;
      orb.position.y -= 0.1 * back;
      orb.position.x = -fx * 0.2 * kick;
      orb.position.z = -fz * 0.2 * kick;
      upper.position.y = 0.16 * span(p, 0.42, 0.8);
      act(p < 0.32 ? 'grit' : p < 0.84 ? 'haha' : 'smug');
    } else {
      const a = p * 2 * PI;
      for (let i = 0; i < 2; i++) {
        const s = sin(a + i * PI);
        put(i, 0.36 * cos(a + i * PI), 0.34 * max(0, s), -0.7 * max(0, s));
      }
      orb.position.y = 1.38 + 0.09 * abs(cos(a));
      orb.rotation.z = 0.1 * sin(a);
      orb.rotation.x -= 0.16;
      act('smug');
    }
  }

  function fidget(t) {
    // A yawn as wide as a lid can go, then a little tap dance.
    const yawn = now(t, 8.8, 2.2, 1.4),
      tap = now(t, 8.8, 1.8, 5.2);
    if (yawn >= 0) {
      const gape = beat(yawn, 0, 0.35, 0.62, 0.88);
      upper.position.y = 0.34 * gape;
      lower.position.y = -0.06 * gape;
      orb.rotation.x -= 0.24 * gape;
      orb.position.y += 0.1 * gape;
      act(yawn > 0.1 && yawn < 0.76 ? 'yawn' : 'sleepy');
    } else if (tap >= 0) {
      const on = span(tap, 0.05, 0.95, 0.08),
        s = sin(tap * 44);
      put(0, 0.2 * max(0, s) * on, 0.24 * max(0, s) * on, -0.6 * max(0, s) * on);
      put(1, 0.2 * max(0, -s) * on, 0.24 * max(0, -s) * on, -0.6 * max(0, -s) * on);
      orb.rotation.z += 0.12 * s * on;
      act('wink');
    }
  }

  return (t, k, p, m, _w, c) => {
    const held = k === 'held',
      wind = k === 'wind';
    yaw = c.yaw;
    fx = sin(yaw);
    fz = cos(yaw);
    const tick = held ? 3 * clamp01(c.extra.fuse ?? 0) : wind ? p * 3 : 0,
      blink = wind || held ? pulse(tick % 1, 0.137, 0.235) : 0;
    const swell = wind ? 0.118 * blink + 0.052 * tick + 0.176 * ease((p - 0.882) / 0.118) : held ? 0.13 * blink + 0.07 * tick : 0;
    const run = wind ? ease((tick - 2) / 0.983) : 0;
    const panic = wind && tick >= 2;
    // Escape screen-left or screen-right even while the body faces Pip.
    rig.rotation.set(0, -c.yaw, 0);
    const roll = 0.36 * sin(c.yaw),
      flick = wind || held ? (0.065 * tick * sin(29 * tick) * tick) / 3 : 0;
    orb.position.x = orb.position.z = 0;
    orb.position.y = 1.352 + 0.054 * sin(4.2 * t) + 0.116 * m * abs(sin(t * 11)) + 0.33 * blink + (0.362 * tick) / 3;
    orb.rotation.set(-0.31 + 0.072 * blink, roll, 0.096 * m * sin(11 * t) + flick + 0.095 * sin(3.52 * t));
    orb.scale.set(1 + swell, 1 + swell + 0.086 * blink, 1 + swell);
    const gap = wind || held ? 0.049 * tick + 0.062 * blink : 0;
    upper.position.y = gap;
    lower.position.y = -gap;
    star.scale.setScalar(1 + 0.365 * blink + (0.27 * tick) / 3);
    star.rotation.z = t * 1.74 + tick * 0.76 + 0.725 * blink;
    act(tick > 2 ? 'shock' : tick > 1 ? 'grit' : tick > 0.15 ? 'angry' : 'idle');
    for (let i = 0; i < 2; i++) {
      const boot = boots[i],
        d = sides[i],
        pace = panic ? 1 : m;
      const step = d * pace * sin((panic ? 38 : 14) * t);
      const turn = wind ? ease((tick - 1.78) / 0.35) : 0;
      boot.position.set(
        4.76 * run + d * (0.581 - 0.213 * run) + 0.328 * step * turn,
        0.218 + 0.041 * pace + 0.246 * abs(step) + 0.173 * max(0, step),
        0.129 + 0.293 * d * run + 0.256 * step * (1 - run),
      );
      boot.rotation.set(-0.598 * step, turn * half + roll * (1 - run) + 0.145 * d, -0.192 * d * pace, 'XYZ');
    }
    if (held) dangle(t, tick, roll, flick);
    const f = feel(t, k, p, c, 12);
    if (k === 'die') {
      tumble(body, p, c, 2, 0.9);
      return;
    }
    if (k === 'thrown') {
      aloft(body, k, t, p, c, 1.3);
      for (let i = 0; i < 2; i++) put(i, 0.35 * sin(t * 31 + i * PI), 0.1, -0.9 * sin(t * 31 + i * PI), 0.7);
      star.scale.setScalar(1.6);
      act('shock');
      return;
    }
    wear(body, f, 0.3);
    if (f.on) {
      laugh(t, f);
    } else if (f.mood && !held) {
      upper.position.y = max(0, -f.squash) * 1.1;
      orb.rotation.y += f.look;
      act(f.mood);
      if (k === 'panic')
        for (let i = 0; i < 2; i++) put(i, 0.2 * sin(t * 30 + i * PI), 0.16 * abs(sin(t * 30 + i * PI)), -0.4 * sin(t * 30 + i * PI));
    } else if (k === 'strike') {
      pop(t, p, roll, c.reduce);
    } else if (k === 'act') {
      play(c.extra.act, p);
    } else if (k === 'idle' && c.extra.calm) {
      fidget(t);
    }
  };
}
