import { clampSym, ease } from '../core/math.js';
import { classic } from '../core/palette.js';

// Crown Peak's songbook paints a constellation one beat at a time.
// The score drives the baton, the floor glyphs, contacts and Prism cue.
export const SCORE = { beats: [0.16, 0.45, 0.74], duration: 1, r: 1.08 };
const { sin, cos, hypot, atan2, abs, PI } = Math;

// Work back from the note under Pip. Bend the middle note to the other
// side at a rail, then turn inward if the whole phrase won't fit.
export function planStars(a, h, deck) {
  const margin = SCORE.r + h.r;
  const bx = deck.w / 2 - margin;
  const bz = deck.d / 2 - margin;
  const [first, middle, last] = a.stars;
  last.x = deck.x + clampSym(h.x - deck.x, bx);
  last.z = deck.z + clampSym(h.z - deck.z, bz);
  const inside = (q) => abs(q.x - deck.x) <= bx && abs(q.z - deck.z) <= bz;

  function place(yaw) {
    const u = sin(yaw);
    const v = cos(yaw);
    first.x = last.x - 5.88 * u;
    first.z = last.z - 5.88 * v;
    if (!inside(first)) return false;
    for (const side of [a.swing, -a.swing]) {
      middle.x = last.x - 2.94 * u + side * 1.8 * v;
      middle.z = last.z - 2.94 * v - side * 1.8 * u;
      if (inside(middle)) return true;
    }
    return false;
  }

  const fallbackYaw = atan2(last.x - deck.x, last.z - deck.z);
  if (!place(a.yaw) && !place(fallbackYaw)) {
    const u = sin(fallbackYaw);
    const v = cos(fallbackYaw);
    first.x = deck.x + clampSym(last.x - 5.88 * u - deck.x, bx);
    first.z = deck.z + clampSym(last.z - 5.88 * v - deck.z, bz);
    middle.x = deck.x + clampSym(last.x - 2.94 * u + a.swing * 1.8 * v - deck.x, bx);
    middle.z = deck.z + clampSym(last.z - 2.94 * v - a.swing * 1.8 * u - deck.z, bz);
  }
}

export function starIn(a, h) {
  const elapsed = a.phase === 'wind' ? (a.p - 1) * a.duration : a.p * a.duration;
  for (let i = 0; i < SCORE.beats.length; i++) {
    const q = a.stars[i];
    const due = SCORE.beats[i] - elapsed;
    if (due > 0 && hypot(h.x - q.x, h.z - q.z) <= SCORE.r + h.r) return due;
  }
  return Infinity;
}

// The pupils wear the Bell Wizard's flared robe. A hinged tome replaces
// his bell hands. The wand traces each tick of the three-note spell.
export function buildConductor(part, body, face) {
  const { red, blue, gold, ink } = classic;
  const star = [0, 0.52, 0.117, 0.119, 0.47, 0, 0.117, -0.119, 0, -0.52, -0.117, -0.119, -0.47, 0, -0.117, 0.119];
  const robe = part(body, ({ drum }) => {
    drum(blue, 0, -0.041, 0, 0.858, 0.35, 1.076, 7);
    drum(red, 0, -0.521, 0, 0.934, 0.818, 0.163, 7);
    drum(red, 0, 0.47, 0, 0.42, 0.71, 0.27, 7);
    drum(ink, 0, 0.57, 0, 0.72, 0.72, 0.08, 7);
  });
  const head = part(robe, ({ box, drum, poly }) => {
    box(gold, 0, 0, 0, 0.92, 0.92, 0.92);
    drum(blue, 0, 0.49, 0, 0.72, 0.69, 0.105, 8);
    drum(red, 0, 0.575, 0, 0.492, 0.52, 0.19, 8);
    poly(red, [-0.53, 0, -0.65, 0.427, -0.27, 0.192, 0, 0.61, 0.27, 0.192, 0.65, 0.427, 0.53, 0], -0.12, 0.24, 0, 0.593);
    poly(gold, [0, 0.164, 0.115, 0, 0, -0.164, -0.115, 0], 0.132, 0.054, 0, 0.845);
  }, 0, 1.025, 0.015);
  const act = face(head, 0.92, undefined, 'conductor');
  const books = [-1, 1].map((side) => part(robe, ({ box, poly }) => {
    box(red, side * 0.484, 0, 0, 0.976, 0.91, 0.127);
    // A golden page block between two red covers is visible from above.
    box(gold, side * 0.491, 0, -0.14, 0.844, 0.812, 0.177);
    box(red, side * 0.484, 0, -0.243, 0.976, 0.91, 0.06);
    box(blue, side * 0.082, 0, 0.061, 0.17, 0.93, 0.115);
    poly(gold, star.map((v) => v * 0.78), 0.063, 0.041, side * 0.537, 0);
  }));
  const wand = part(robe, ({ box }) => {
    box(ink, 0, 0.307, 0, 0.144, 1.42, 0.144);
    box(red, 0, 0, 0, 0.413, 0.422, 0.4);
    box(gold, 0, 0.754, 0, 0.262, 0.145, 0.247);
  });
  const tip = part(wand, ({ poly }) => {
    poly(blue, star.map((v) => v * 1.22), -0.09, 0.18);
    poly(gold, star, 0.091, 0.079);
  }, 0, 1.195, 0);
  return (t, k, p, m, w) => {
    const strike = k === 'strike';
    const recover = k === 'recover';
    const elapsed = p * SCORE.duration;
    let tap = 0;
    if (strike) {
      for (const beat of SCORE.beats) {
        const dt = elapsed - beat;
        tap += ease((dt + 0.135) / 0.135) * (1 - ease(dt / 0.145));
      }
    }
    const conducting = strike ? 1 : recover ? 1 - ease(p / 0.52) : w;
    const bow = recover ? sin(p * PI) * (1 - p) : 0;
    const hover = sin(3.46 * t) * (1 - conducting);
    robe.position.set(0, 0.894 + 0.084 * hover + 0.218 * conducting - 0.133 * tap - 0.32 * bow, 0);
    robe.rotation.set(0.12 * m + 0.38 * bow + 0.078 * tap, 0, 0.081 * sin(t * 1.73) - 0.079 * conducting);
    head.rotation.set(-0.47 - 0.143 * w + 0.078 * tap, 0.17 * sin(t * 1.73) * (1 - conducting), -0.14 + 0.24 * conducting);
    act(tap > 0.43 ? 'shock' : strike ? 'manic' : w > 0.61 ? 'grit' : bow > 0.24 ? 'dazed' : 'idle');
    for (let i = 0; i < 2; i++) {
      const book = books[i];
      const side = i ? 1 : -1;
      book.position.set(-0.217, 0.135 + 0.103 * conducting + 0.077 * tap, 1.047 + 0.12 * conducting);
      book.rotation.set(-0.49 - 0.192 * conducting + 0.118 * tap, side * (0.682 - 0.544 * conducting), 0);
    }
    wand.position.set(1.1 + 0.207 * conducting, 0.406 + 0.58 * conducting - 0.342 * tap, 0.295 + 0.273 * tap);
    wand.rotation.set(-0.38 + 0.166 * conducting + 0.88 * tap, 0, -0.56 + 0.43 * conducting + 0.12 * sin(3.46 * t) * (1 - conducting));
    tip.rotation.set(-1.05 * tap, 0, 0.33 * tap);
    tip.scale.setScalar(1.04 + 0.13 * conducting + 0.24 * tap);
  };
}
