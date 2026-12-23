// Pig Iron: a tin pig, blown up until it floats. Patches where it has burst
// before, a propeller for a tail and a bathtub for a gondola.
import { blue, gold, red } from '../../core/palette.js';
import { ease, mix } from '../../core/math.js';
import { ink, joint } from '../kit/builder.js';
import { PI, sin, cos, max, abs, half, sides, beat } from '../kit/curves.js';
import { drawnFace, navy, pair, wine } from '../kit/limbs.js';
import { seatDrivers } from './drivers.js';

const eye = [[10, 8, 40, 20, 36, 34, 14, 26]],
  shut = [[8, 14, 38, 20, 40, 14, 10, 8]],
  wide = [[8, 4, 36, 4, 40, 36, 10, 36]];
const moods = {
  idle: [...pair(eye[0]), ...pair([16, 12, 24, 14, 24, 20, 16, 20], gold, 0.01)],
  glad: pair([8, 8, 24, 26, 42, 8, 36, 8, 24, 18, 14, 8]),
  shock: [...pair(wide[0]), ...pair([19, 14, 27, 14, 27, 24, 19, 24], gold, 0.01)],
  shut: pair(shut[0]),
  // Squeezed shut, > <, while all of him goes out the back.
  empty: pair([42, 36, 8, 24, 8, 18, 42, 6, 42, 14, 22, 21, 42, 28]),
};

export function buildAirship(part, body, face) {
  const ship = joint(body, 0, 1.5, 0),
    bag = joint(ship);
  part(bag, ({ drum, box, poly }) => {
    // Rump, belly, chest: octagons on their side, widest in the middle.
    drum(red, 0, 0, -1.95, 0.75, 1.45, 0.7, 8, half, 0, PI / 8);
    drum(red, 0, 0, -1.0, 1.45, 1.8, 1.2, 8, half, 0, PI / 8);
    drum(red, 0, 0, 0.25, 1.8, 1.7, 1.3, 8, half, 0, PI / 8);
    drum(wine, 0, 0, -0.38, 1.83, 1.83, 0.16, 8, half, 0, PI / 8);
    // Seams, and a patch that is not doing its job.
    for (const d of sides) {
      box(ink, d * 1.2, 1.22, -0.2, 0.1, 0.1, 2.4, 0, 0, d * -0.78);
      box(blue, d * 1.7, 0.15, 0.3, 0.1, 0.8, 0.8, 0.2, 0, 0);
      for (const e of sides) box(ink, d * 1.74, 0.15 + e * 0.3, 0.3 + e * 0.25, 0.1, 0.12, 0.12);
    }
    poly(gold, [-0.5, -0.3, 0.5, -0.34, 0.44, 0.36, -0.46, 0.3], 1.62, 0.1, 0, 0, -half, 0, 0);
  });
  const head = part(
    bag,
    ({ drum, box, poly }) => {
      drum(red, 0, 0, 0.3, 1.45, 1.05, 0.9, 8, half, 0, PI / 8);
      drum(gold, 0, -0.18, 0.92, 0.58, 0.5, 0.4, 8, half, 0, PI / 8);
      for (const d of sides) {
        poly(ink, [-0.1, -0.17, 0.1, -0.17, 0.1, 0.17, -0.1, 0.17], 1.13, 0.02, d * 0.2, -0.18);
        // Ears, one of them bent.
        poly(red, [-0.34, 0, 0.34, 0, 0.06, 0.72], 0.2, 0.16, d * 0.85, 1.05, d > 0 ? 0.5 : -0.1, 0, -d * 0.4);
        box(gold, d * 0.5, -0.68, 0.8, 0.16, 0.36, 0.16, -0.4, 0, d * 0.2);
      }
    },
    0,
    0,
    0.85,
  );
  const act = drawnFace(head, 1.7, 0.76, 'airship', moods).wear;
  head.getObjectByName('face').position.y = 0.18;
  const legs = sides.flatMap((d) =>
    [-1.1, 0.7].map((z) =>
      part(
        bag,
        ({ box }) => {
          box(red, 0, -0.2, 0, 0.46, 0.5, 0.46);
          box(ink, 0, -0.5, 0, 0.5, 0.18, 0.5);
        },
        d * 0.95,
        -1.5,
        z,
      ),
    ),
  );
  // The curl is a crank, and the crank is Nut's idea.
  const prop = part(
    bag,
    ({ box }) => {
      box(ink, 0, 0, 0.2, 0.2, 0.2, 0.6);
      for (let i = 0; i < 3; i++) box(gold, 0.62 * sin((i * 2 * PI) / 3), 0.62 * cos((i * 2 * PI) / 3), 0, 0.3, 1.1, 0.1, 0, 0.35, (-i * 2 * PI) / 3);
      box(ink, 0, 0, -0.05, 0.34, 0.34, 0.2);
    },
    0,
    0,
    -2.55,
  );
  const tub = joint(ship, 0, -2.65, 0);
  part(tub, ({ shell, box }) => {
    shell([
      [-0.45, 0.8, 0.62, navy],
      [-0.3, 1.0, 0.75, blue],
      [0.35, 1.2, 0.88, blue],
    ]);
    box(gold, 0, 0.36, 0, 2.5, 0.13, 1.84);
    for (const d of sides) for (const e of sides) box(ink, d * 1.05, 0.85, e * 0.62, 0.07, 1.1, 0.07);
  });
  const flap = part(
    tub,
    ({ box }) => {
      box(gold, 0, -0.35, 0, 0.8, 0.7, 0.08);
      box(ink, 0, -0.35, 0.05, 0.5, 0.1, 0.03);
    },
    0,
    -0.3,
    0.6,
  );
  const lines = sides.map((d) => part(tub, ({ box }) => box(ink, 0, -0.4, 0, 0.06, 0.9, 0.06), d * 1.1, -0.25, 0));
  const SEAT = [0.05, -0.55],
    drivers = seatDrivers(part, face, tub, { apart: 0.55, at: SEAT, size: [0.52, 0.66] });
  const patches = [
    [0.95, 0.95, 0.9],
    [-1.2, 0.5, -0.7],
  ].map(([x, y, z]) =>
    part(
      bag,
      ({ box }) => {
        box(gold, 0, 0, 0, 0.5, 0.13, 0.18, 0, 0.6);
        box(gold, 0, 0, 0, 0.5, 0.13, 0.18, 0, -0.6);
      },
      x,
      y * 1.25,
      z,
    ),
  );
  return (t, k, p, m, w, c) => {
    const { extra, reduce } = c,
      still = reduce ? 0.3 : 1,
      hits = extra.hits || 0;
    ship.rotation.set(0, 0, 0);
    ship.position.set(0, 1.5, 0);
    bag.scale.setScalar(1);
    head.rotation.set(0, 0, 0);
    // Every hole makes it a little thinner and a little lower at one end.
    let air = 1 - 0.05 * hits + 0.02 * sin(t * 2.2),
      spin = t * 14,
      mood = t % 4 < 0.12 ? 'shut' : 'idle',
      ride = 'idle',
      rp = p,
      sway = 0.05;
    if (k === 'roar') {
      mood = 'glad';
      ride = 'laugh';
      rp = (p * 2) % 1;
      ship.rotation.x = 0.18 * (1 - ease(p));
    } else if (k === 'wind') {
      const u = ease(p / 0.5);
      ship.rotation.x = 0.12 * u;
      air += 0.05 * u;
      mood = 'glad';
      ride = 'laugh';
      rp = (p * 2) % 1;
    } else if (k === 'hang') {
      mood = p < 0.35 ? 'glad' : 'idle';
      ride = p < 0.35 ? 'laugh' : 'bicker';
      rp = (p * 2) % 1;
    } else if (k === 'hurt') {
      const hit = beat(p, 0, 0.03, 0.08, 0.4);
      air -= 0.16 * hit;
      ship.rotation.z = 0.5 * sin(p * PI * 4) * (1 - p) * still;
      mood = 'shock';
      ride = p < 0.45 ? 'bonk' : 'panic';
      rp = p / 0.45;
      spin = t * 34;
      sway = 0.25;
    } else if (k === 'haywire') {
      // All of it leaves through one hole.
      air = mix(0.9, 0.42, p) + 0.05 * sin(t * 40) * still;
      ship.rotation.z = sin(t * 9) * 0.7 * still;
      ship.rotation.x = 0.4 * sin(t * 7) * still;
      mood = 'empty';
      ride = 'panic';
      spin = t * 50;
      sway = 0.4;
    }
    bag.scale.set(air * (k === 'haywire' ? 0.9 : 1), air, mix(1.12, 1, air));
    prop.rotation.z = spin;
    head.rotation.x = 0.05 * sin(t * 1.9);
    legs.forEach((l, i) => (l.rotation.x = (k === 'hurt' || k === 'haywire' ? 0.7 * sin(t * 22 + i * 1.6) : 0.18 * sin(t * 3 + i)) * still));
    tub.rotation.z = sway * sin(t * 2.6);
    tub.rotation.x = sway * 0.6 * sin(t * 2.1);
    flap.rotation.x = -1.5 * (extra.hatch || 0);
    lines.forEach((l, i) => (l.visible = (extra.load || 0) > i));
    patches.forEach((g, i) => (g.visible = hits > i));
    // Somebody has to pedal, and he has something to say about it.
    drivers.play(t, ride === 'laugh' ? 'bicker' : ride, ride, rp, c);
    drivers.seats.forEach(
      (seat, i) => (seat.position.y = SEAT[i] + (ride === 'panic' ? 0.12 * abs(sin(t * 12 + i)) * still : 0.04 * max(0, sin(t * 6 + i * PI)))),
    );
    act(mood);
    head.position.z = 0.85 + 0.03 * cos(t * 2.2);
  };
}
