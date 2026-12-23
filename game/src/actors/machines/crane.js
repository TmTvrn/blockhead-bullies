// The Crane. A crane, and also a crane: stilts, a lattice neck, a clamshell
// for a beak, and a counterweight where the tail feathers go.
import { blue, gold, pink, red } from '../../core/palette.js';
import { NECK, TUB, bend } from '../../game/machines/craneShape.js';
import { clamp01, ease, mix } from '../../core/math.js';
import { ink, joint } from '../kit/builder.js';
import { PI, sin, cos, max, abs, half, sides, beat } from '../kit/curves.js';
import { limb, navy, wine } from '../kit/limbs.js';
import { seatDrivers } from './drivers.js';

// Four rails and a zigzag, from 0 down to -l.
const lattice =
  (color, l, w, to = w) =>
  ({ box }) => {
    const n = Math.round(l / 0.95),
      step = l / n,
      at = (y) => mix(w, to, -y / l) / 2;
    for (const x of sides)
      for (const z of sides)
        box(color, (x * (w + to)) / 4, -l / 2, (z * (w + to)) / 4, 0.13, l, 0.13, (z * (w - to)) / 2 / l, 0, (-x * (w - to)) / 2 / l);
    for (let i = 0; i < n; i++) {
      const y = -(i + 0.5) * step,
        r = at(y),
        tilt = Math.atan2(step, 2 * r) * (i % 2 ? 1 : -1),
        long = Math.hypot(step, 2 * r);
      for (const s of sides) {
        box(color, 0, y, s * r, long, 0.09, 0.08, 0, 0, tilt);
        box(color, s * r, y, 0, 0.08, 0.09, long, tilt, 0, 0);
      }
    }
    box(ink, 0, 0, 0, w * 1.15, 0.16, w * 1.15);
    box(ink, 0, -l, 0, to * 1.15, 0.16, to * 1.15);
  };
const claw = ({ box }) => {
  box(ink, 0, 0.16, 0, 0.5, 0.32, 0.5);
  for (const a of [-0.55, 0, 0.55]) box(gold, 0.62 * sin(a), 0.1, 0.62 * cos(a), 0.3, 0.2, 0.95, 0, a, 0);
  box(gold, 0, 0.1, -0.5, 0.3, 0.2, 0.6);
};

export function buildCrane(part, body, face) {
  const frame = joint(body);
  const legs = sides.map((d) =>
    limb(part, body, [d * 0.85, 3.75, -0.35], 2.35, 2.35, {
      upper: ({ box }, l) => {
        box(blue, 0, -l / 2, 0, 0.36, l, 0.36);
        box(ink, 0, 0, 0, 0.6, 0.5, 0.6);
      },
      lower: ({ box }, l) => {
        box(blue, 0, -l / 2, 0, 0.24, l, 0.24);
        box(ink, 0, 0, 0, 0.44, 0.44, 0.44);
      },
      hand: claw,
    }),
  );
  part(frame, ({ box, poly }) => {
    // An egg of steel, with the breast out in front.
    box(gold, 0, 4.15, -0.35, 2.3, 1.3, 2.5);
    poly(gold, [-1.15, 3.5, 1.15, 3.5, 0.7, 4.9, -0.7, 4.9], 0.9, 0.5);
    box(ink, 0, 3.46, -0.35, 2.36, 0.14, 2.56);
    for (const d of sides) {
      for (let i = 0; i < 3; i++) box(ink, d * 1.16, 4.15, -1.2 + i * 0.85, 0.04, 1.3, 0.32, 0.5, 0, 0);
      box(navy, d * 1.2, 4.3, -0.1, 0.14, 0.7, 1.5, 0.12, 0, 0);
      box(blue, d * 1.27, 4.24, -0.3, 0.14, 0.5, 1.3, 0.2, 0, 0);
    }
  });
  // Three slabs of counterweight, fanned.
  const tail = part(
    frame,
    ({ box }) => {
      box(ink, 0, 0, -0.3, 0.5, 0.5, 0.9);
      for (let i = -1; i < 2; i++) {
        box(ink, i * 0.62, 0.35, -1.1, 0.56, 1.5, 0.5, -0.5, 0, -i * 0.3);
        box(gold, i * 0.62, 0.42, -1.16, 0.6, 0.34, 0.52, -0.5, 0, -i * 0.3);
        box(gold, i * 0.82, 0.95, -1.42, 0.6, 0.34, 0.52, -0.5, 0, -i * 0.3);
      }
    },
    0,
    4.2,
    -1.6,
  );
  // For whoever hangs underneath.
  const rope = part(
    body,
    ({ box }) => {
      box(ink, 0, -0.75, 0, 0.07, 1.5, 0.07);
      box(gold, 0, 0, 0, 0.24, 0.2, 0.24);
    },
    0,
    4.3,
    -2.9,
  );
  const tub = joint(frame, 0, TUB.y - 0.85, TUB.f);
  part(tub, ({ shell, box }) => {
    shell([
      [0, 1.0, 0.72, wine],
      [0.1, 1.1, 0.8, red],
      [1.0, 1.42, 0.98, red],
    ]);
    box(ink, 0, 1.0, 0, 2.9, 0.14, 2.02);
    for (const d of sides) box(gold, d * 0.9, 0.55, 0.93, 0.3, 0.3, 0.08, 0, 0, PI / 4);
  });
  const SEAT = [0.3, -0.5],
    drivers = seatDrivers(part, face, tub, { apart: 0.62, at: SEAT, size: [0.7, 0.82] });
  const upper = part(frame, lattice(blue, NECK.upper, 0.72, 0.6));
  const lower = part(frame, lattice(red, NECK.lower - 2, 0.6, 0.42));
  // The way up. Everything Pip can use wears pink.
  const hook = part(frame, ({ box, poly }) => {
    box(ink, 0, -0.12, 0, 0.09, 0.45, 0.09);
    box(pink, 0, -0.36, 0, 0.42, 0.26, 0.3);
    poly(
      gold,
      [
        -0.09, -0.45, 0.09, -0.45, 0.09, -0.68, 0.3, -0.78, 0.3, -1.0, 0.12, -1.16, -0.16, -1.14, -0.32, -0.98, -0.32, -0.82, -0.17, -0.82, -0.13,
        -0.96, 0.06, -0.98, 0.13, -0.88, -0.09, -0.74,
      ],
      0,
      0.16,
      0,
      0,
      0,
      half,
    );
  });
  const head = joint(lower, 0, -(NECK.lower - 2), 0);
  part(head, ({ box, drum }) => {
    box(red, 0, -0.3, 0, 0.95, 0.8, 1.05);
    // Site cones, worn as a crest.
    for (let i = 0; i < 3; i++) {
      drum(gold, 0, 0.12 - i * 0.12, 0.62 + i * 0.12, 0.2, 0.05, 0.62 - i * 0.08, 6, 1.9 + i * 0.3);
      drum(ink, 0, 0.12 - i * 0.12, 0.66 + i * 0.12, 0.16, 0.12, 0.14, 6, 1.9 + i * 0.3);
    }
    for (const d of sides) {
      box(ink, d * 0.5, -0.3, 0.12, 0.1, 0.62, 0.62);
      box(gold, d * 0.56, -0.3, 0.12, 0.1, 0.46, 0.46);
    }
  });
  const pupils = part(head, ({ box }) => {
    for (const d of sides) box(ink, d * 0.62, -0.3, 0.12, 0.06, 0.2, 0.2);
  });
  const jaws = sides.map((d) =>
    part(
      head,
      ({ poly, box }) => {
        const cut = (p) => p.map((v, i) => (i % 2 ? v : v * d));
        poly(gold, cut([0, 0.1, 0.52, 0.05, 0.46, -0.7, 0.06, -1.36, 0, -1.3]), -0.4, 0.8);
        poly(ink, cut([0, 0.14, 0.56, 0.09, 0.55, -0.1, 0, -0.05]), -0.44, 0.88);
        box(ink, d * 0.03, -0.72, 0, 0.06, 1.1, 0.7);
      },
      0,
      -0.68,
      0,
    ),
  );

  const e = {};
  // Points the neck at a place in its own plane.
  function reach(f, y, open = 0) {
    bend(f, y, e);
    upper.position.set(0, NECK.y, NECK.f);
    upper.rotation.x = Math.atan2(-(e.f - NECK.f), -(e.y - NECK.y));
    lower.position.set(0, e.y, e.f);
    lower.rotation.x = Math.atan2(-(e.ef - e.f), -(e.ey - e.y));
    hook.position.set(0, e.y - 0.1, e.f);
    jaws.forEach((j, i) => (j.rotation.z = sides[i] * open));
  }
  const stand = (spread = 0) => legs.forEach((l, i) => l.send(sides[i] * (1.05 + spread), 0.02, -0.1, 0, 0.2, -1));
  return (t, k, p, m, w, c) => {
    const { extra, reduce } = c,
      still = reduce ? 0.3 : 1,
      far = extra.reach ?? 6.5;
    let act = 'idle',
      ap = p,
      wild = 0,
      duck = 0;
    frame.position.set(0, 0, 0);
    frame.rotation.set(0, 0, 0);
    tail.rotation.set(0.05 * sin(t * 2), 0, 0);
    pupils.position.set(0, 0, 0);
    tub.rotation.set(0, 0, 0);
    hook.rotation.x = 0.12 * sin(t * 2.3);
    for (const seat of drivers.seats) seat.visible = !extra.empty;
    rope.visible = !!extra.load;
    stand();
    if (k === 'wind') {
      // Up, up, and a look down the beak first.
      const u = ease(p / 0.62),
        q = clamp01((p - 0.64) / 0.36);
      reach(mix(7.6, 7.1, u), mix(5.3, 9.6, u) + 0.06 * still * sin(t * 44) * q, 0.5 * u);
      frame.rotation.x = -0.07 * u;
      act = 'heave';
    } else if (k === 'strike') {
      const u = p * p;
      reach(mix(7.1, far, u), mix(9.6, 0.1, u), 0.35 * (1 - u));
      frame.rotation.x = mix(-0.07, 0.1, u);
      act = 'heave';
    } else if (k === 'lift') {
      const u = ease(p);
      reach(mix(far, 7.3, u), mix(0.1, 8.4, u), 0.3 * u);
      act = 'heave';
    } else if (k === 'stuck') {
      // It pulls. The floor pulls back.
      const tug = max(0, sin(t * 9)) ** 3 * still,
        jolt = beat(p, 0, 0.02, 0.03, 0.12);
      reach(far, 0.1);
      tail.rotation.x = 0.3 * tug;
      pupils.position.y = 0.1 * sin(t * 18) * still;
      stand(0.12 * tug);
      tub.rotation.z = 0.05 * sin(t * 18) * tug + 0.1 * jolt;
      act = 'panic';
    } else if (k === 'free') {
      const u = ease(p / 0.5);
      reach(mix(far, 7.6, u), mix(0.1, 6, u) - 1.1 * beat(p, 0.4, 0.6, 0.7, 1), 0.6 * beat(p, 0.2, 0.3, 0.5, 0.8));
      frame.rotation.x = -0.12 * beat(p, 0.1, 0.3, 0.5, 1);
    } else if (k === 'stomp') {
      const u = ease(p / 0.55),
        q = clamp01((p - 0.86) / 0.14);
      reach(7.5 - 0.3 * u, 5.4 + 1.6 * u);
      frame.rotation.z = 0.16 * u * (1 - q);
      frame.position.y = 0.25 * u * (1 - q) - 0.25 * q;
      legs[1].send(1.05, 2 * u * (1 - q * q), 0.3 * u, 0, 0.2, -1);
      act = 'laugh';
      ap = (p * 2) % 1;
    } else if (k === 'roar') {
      const u = beat(p, 0.08, 0.3, 0.72, 1);
      reach(7.6 - 0.6 * u, 5.3 + 4.4 * u, 0.55 * u * abs(sin(t * 13)));
      tail.rotation.x = 0.5 * u;
      act = 'laugh';
      ap = (p * 2) % 1;
    } else if (k === 'reel') {
      // The boom comes back. It always comes back.
      const u = ease(p / 0.13) * (1 - ease((p - 0.72) / 0.28)),
        hit = beat(p, 0.12, 0.15, 0.17, 0.4);
      reach(mix(far, -2.7, u), mix(0.1, 9.3, u) - 0.9 * hit + 0.35 * still * sin(t * 7) * u, 0.4 * u);
      frame.rotation.x = -0.16 * hit;
      frame.rotation.z = 0.07 * sin(t * 6) * (1 - p) * still;
      tub.rotation.x = -0.2 * hit;
      stand(0.3 * hit);
      act = p < 0.55 ? 'bonk' : 'bicker';
      ap = p < 0.55 ? p / 0.55 : (p - 0.55) / 0.45;
      wild = 1 - p;
    } else if (k === 'haywire') {
      // It has bitten something. It is its own tail. It lifts.
      const u = ease(p / 0.26),
        lift = ease((p - 0.36) / 0.2),
        kick = t * 15;
      reach(mix(7, -4.2, u), mix(8, 6.5, u) + 3 * sin(PI * u) + 0.2 * lift, 0.5 * (1 - clamp01((p - 0.24) / 0.05)));
      tail.rotation.x = 0.55 * lift;
      frame.position.y = 1.5 * lift;
      frame.rotation.z = 0.16 * still * sin(t * 5) * lift;
      frame.rotation.x = 0.12 * sin(t * 3.1) * lift;
      legs.forEach((l, i) =>
        l.send(sides[i], mix(0, 1.6 + 0.45 * sin(kick + i * PI) * still, lift), -0.1 + 0.8 * cos(kick + i * PI) * still * lift, 0, 0.2, -1),
      );
      tub.rotation.z = 0.1 * sin(t * 21) * still;
      act = 'panic';
      duck = u;
    } else if (k === 'sway') {
      const s = sin(p * PI * 5.2) * (0.05 + 0.2 * p) * mix(0.5, 1, still);
      reach(7.4 + 1.4 * p + s * 3, 6.4 - 0.8 * p, 0.12);
      frame.rotation.z = s;
      frame.rotation.x = 0.16 * p * p;
      tail.rotation.x = -0.4 * p;
      pupils.position.y = -0.12;
    } else if (k === 'topple' || k === 'wreck') {
      const u = k === 'wreck' ? 1 : p * p,
        hit = k === 'wreck' ? 0 : beat(p, 0.96, 0.99, 1, 1.2);
      // Flat on its face, neck out, and that makes a bridge.
      frame.position.y = -3.25 * u;
      frame.rotation.x = 0.04 * u;
      frame.rotation.z = 0.2 * (1 - u);
      reach(mix(8.8, 12.6, u), mix(5.6, 3.75, u), 0.12 + 0.4 * hit);
      legs.forEach((l, i) =>
        l.send(sides[i] * mix(1.05, 2.7, u), mix(0.02, 0.12, u), mix(-0.1, -1.9, u), sides[i] * u, 0.6, -1 + u, 0, sides[i] * 0.9 * u, 0),
      );
      hook.rotation.x = -0.02 * u;
      pupils.position.y = -0.12;
      tail.rotation.x = -0.3 * u;
    } else {
      // It walks like a hen. The head stays where it was and then catches up.
      const step = (t * 1.5) % 1,
        peck = m * (step < 0.72 ? (-0.35 * step) / 0.72 : -0.35 * (1 - ease((step - 0.72) / 0.28)));
      reach(7.6 + peck + 0.1 * sin(t * 1.3), 5.3 + 0.16 * sin(t * 1.9), 0.06);
      frame.position.y = 0.07 * m * abs(sin(t * 1.5 * PI));
      frame.rotation.z = 0.045 * m * sin(t * 1.5 * PI);
      if (m)
        legs.forEach((l, i) => {
          const a = t * 1.5 * PI + i * PI;
          l.send(sides[i] * 1.05, 0.02 + 0.7 * max(0, sin(a)), -0.1 + 0.6 * cos(a), 0, 0.2, -1);
        });
      act = t % 9 < 2.6 ? 'bicker' : 'idle';
      ap = (t % 9) / 2.6;
    }
    if (extra.empty) return;
    // Nut does the lifting.
    drivers.play(t, act, act === 'heave' ? 'laugh' : act, ap, c);
    drivers.seats.forEach((seat, i) => {
      seat.rotation.z = 0.12 * wild * sin(t * 8 + i) * still;
      seat.position.y = SEAT[i] + (act === 'panic' ? 0.12 * abs(sin(t * 11 + i * 1.7)) * still : 0) - 0.75 * duck;
    });
  };
}
