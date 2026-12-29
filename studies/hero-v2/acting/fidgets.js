// What he does with nothing to hit: he plays with his coil, boxes, yawns ... Only on the turntable.
//   const f = makeFidgets(words, { mem, kick, quiet, calm })     f.tick(dt, still)   f.begin(name)   f.stop(seconds)   f.on   f.names
import { M } from './list.js';
import { beat } from './numbers.js';
const { PI, sin, cos, abs, max } = Math;

export function makeFidgets({ P, to, boot, hand, point, mood, both }, { mem, kick, quiet, calm }) {
  // Each one plays from 0 to its length; k brings it in and out.
  const FIDGETS = {
    // Both palms on his head, push, push... and let go.
    boing: [
      3.4,
      (t) => {
        const k = beat(t, 0, 0.3, 1.42, 1.6),
          p1 = beat(t, 0.42, 0.62, 0.7, 0.86),
          p2 = beat(t, 0.95, 1.3, 1.44, 1.48),
          press = 0.55 * p1 + p2;
        both(hand, k, 0.66, 3.8 - 0.42 * press, 0.12, 0.08);
        both(point, k, 1.25, 1.15);
        P.sq -= 0.22 * press;
        P.py -= 0.12 * press;
        P.fat += 0.05 * press;
        P.hx += 0.06 * press;
        P.gy += 0.7 * k;
        P.lean -= 0.04 * press;
        if (now(t, 1.46)) kick(calm ? 1 : 9, 0, 1.2);
        const fly_ = beat(t, 1.46, 1.6, 2.1, 2.7);
        both(hand, fly_, 1.5, 2.15 + 0.12 * sin(t * 13) * fly_, 0.25, 0, 0, 0.5);
        mood('strain', p2);
        mood('happy', beat(t, 1.5, 1.62, 2.7, 3.1));
      },
    ],
    // Left, right, and one from below for good measure.
    box: [
      3.5,
      (t) => {
        const k = beat(t, 0, 0.22, 3.05, 3.4),
          hop = sin(t * 13),
          jab = beat(t, 0.55, 0.62, 0.66, 0.86) + beat(t, 0.98, 1.05, 1.09, 1.28),
          cross = beat(t, 1.36, 1.46, 1.52, 1.82),
          dip = beat(t, 1.95, 2.1, 2.16, 2.3),
          upper = beat(t, 2.2, 2.32, 2.44, 2.85);
        mood('fierce', k);
        boot(1, k, 0.5, 0, 0.36, 0, 0.1);
        boot(0, k, 0.56, 0, -0.3, 0.12, 0.35);
        P.py += (0.035 * hop * quiet - 0.05 - 0.14 * dip + 0.05 * upper) * k;
        P.sq += (-0.05 - 0.12 * dip + 0.25 * upper + 0.08 * cross) * k;
        P.lean += (0.1 + 0.1 * jab + 0.2 * cross + 0.14 * dip - 0.16 * upper) * k;
        P.hx += (0.05 - 0.24 * upper) * k;
        P.twist += (-0.25 - 0.22 * jab + 0.95 * cross - 0.3 * dip + 0.5 * upper) * k;
        P.hy += (0.22 + 0.2 * jab - 0.8 * cross + 0.25 * dip - 0.42 * upper) * k;
        P.hdz += (0.06 * jab + 0.14 * cross) * k;
        hand(1, k, 0.98, 1.62 + 0.04 * hop, 1.0, 1, 0.9, 0.5);
        hand(0, k, 0.98, 1.5 - 0.04 * hop, 0.6, 1, 0.9, 0.5);
        hand(1, jab * k, 0.5, 1.75, 2.2, 1, 0.2);
        hand(0, cross * k, 0.3, 1.8, 2.5, 1, 0.1);
        hand(0, dip * k, 1.0, 0.85, 0.1, 1, 0.8);
        hand(0, upper * k, 0.9, 3.15, 0.95, 1, 0);
        point(0, upper * k, PI * 0.95, 0.1);
        P[M[0].roll] += PI * 0.9 * upper * k;
        P[M[0].big] += 0.16 * (cross + upper) * k;
        P.flare += 0.6 * (cross + upper) * k;
        if (now(t, 1.46)) kick(0, 1.6, 0);
        if (now(t, 2.32)) kick(3.5, 0, 0);
      },
    ],
    // Fist in palm, neck to one side, to the other.
    knuckles: [
      2.6,
      (t) => {
        const k = beat(t, 0, 0.28, 2.0, 2.4),
          a = beat(t, 0.45, 0.53, 0.62, 0.8),
          b = beat(t, 1.15, 1.23, 1.32, 1.5),
          s = a + b;
        hand(0, k, 0.34 - 0.07 * s, 1.34, 1.22, 1, 0.3);
        point(0, k, 1.4, 1.15);
        hand(1, k, 0.37 - 0.07 * s, 1.34, 1.24, 0.3, 1.2);
        point(1, k, 1.45, 1.05);
        P.hz += k * (0.3 * beat(t, 0.4, 0.55, 0.85, 1.05) - 0.3 * beat(t, 1.1, 1.25, 1.55, 1.8));
        P.sq -= 0.07 * s;
        P.lean += 0.04 * k;
        P.hx += 0.05 * k;
        P.lid += 0.25 * k;
        P.px += 0.03 * (a - b);
        mood('fierce', k);
        if (now(t, 0.5) || now(t, 1.2)) kick(1.6, 0, 0);
      },
    ],
    // Rubs a cuff until it shines, holds it to the light, likes what he sees.
    polish: [
      4.2,
      (t) => {
        const k = beat(t, 0, 0.35, 3.5, 4.0),
          rub = beat(t, 0.4, 0.55, 1.75, 1.95),
          show = beat(t, 1.9, 2.2, 3.3, 3.7),
          r = sin(t * 19) * rub * quiet;
        // His left arm lies across him, cuff up; the right hand works on it.
        hand(1, k, 0.4, 1.12, 1.2, 0.75, 0.3);
        point(1, k, 0.85, 0.75);
        hand(0, k * rub, 0.16 + 0.14 * r, 1.55 + 0.05 * r, 1.36, 0.55, 0.1);
        point(0, k * rub, 1.0, 0.8);
        P.hx += 0.22 * k * (1 - show);
        P.hy += 0.12 * k;
        P.gy -= 0.8 * k * (1 - show);
        P.gx += 0.3 * k;
        P.roll += 0.03 * r;
        P.hdz += 0.05 * k;
        hand(1, show, 1.5, 2.25, 0.75, 1, 0.9 + 0.35 * sin(t * 3.2) * quiet);
        point(1, show, PI * 0.86, 0.1);
        hand(0, show, 0.92, 1.35, 0.3, 0.9, 0.4);
        P.hy += 0.3 * show;
        P.hz -= 0.14 * show;
        P.hx -= 0.06 * show;
        P.gx += 0.4 * show;
        P.gy += 0.2 * show;
        P.lean -= 0.08 * show;
        P.sq += 0.05 * show;
        mood('grin', show);
        P.flare += 0.4 * show;
      },
    ],
    // One fist, twice round at the wrist, and he watches it.
    roll: [
      2.3,
      (t) => {
        const k = beat(t, 0, 0.25, 1.8, 2.15),
          a = t * 8.2;
        hand(0, k, 0.95, 2.0, 0.95, 1, 0.4 + 0.5 * cos(a), 0.4 + 0.45 * sin(a));
        P.hy -= 0.32 * k;
        P.hx += 0.06 * k;
        P.gx -= 0.5 * k;
        P.twist -= 0.1 * k;
        P.hz += 0.06 * sin(a) * k;
        P.lid += 0.15 * k;
        mood('fierce', 0.8 * k);
      },
    ],
    // Taps a boot, looks at the clock nobody has.
    tap: [
      3.0,
      (t) => {
        const k = beat(t, 0, 0.25, 2.5, 2.85),
          a = max(0, sin(t * 15)) * beat(t, 0.3, 0.4, 2.1, 2.3);
        to('fp1', -0.4 * a, k);
        to('fz1', 0.34, k);
        to('ft1', 0.4, k);
        P.roll += 0.07 * k;
        P.px -= 0.07 * k;
        P.hz -= 0.1 * k;
        P.sq += 0.025 * a * k;
        P.hx -= 0.05 * k;
        hand(0, k, 0.86, 1.3, 0.1, 1, 0.8, 0.3);
        hand(1, k, 0.86, 1.3, 0.1, 1, 0.8, 0.3);
        P.gx += 0.7 * (beat(t, 0.5, 0.6, 1.2, 1.3) - beat(t, 1.35, 1.45, 2.1, 2.2)) * k;
        P.gy += 0.3 * k;
        P.lid += 0.2 * k;
      },
    ],
    // Up on his toes, looks left, looks right: nobody? Good.
    look: [
      2.8,
      (t) => {
        const l = beat(t, 0.1, 0.32, 0.95, 1.15),
          r = beat(t, 1.1, 1.36, 2.1, 2.45);
        P.hy += 0.75 * l - 0.7 * r;
        P.twist += 0.22 * l - 0.2 * r;
        P.gx += 0.6 * l - 0.6 * r;
        P.hz -= 0.09 * (l - r);
        P.sq += 0.14 * (l + r);
        P.hx -= 0.05 * (l + r);
        P.px += 0.05 * (l - r);
      },
    ],
  };
  const names = Object.keys(FIDGETS);
  let playing = null,
    t = 0,
    was = 0,
    next = 0, // when he gets bored again
    count = 0;
  // The moment `at` has just gone by.
  function now(t, at) {
    return was < at && t >= at;
  }
  const me = {
    names,
    get on() {
      return !!playing;
    },
    begin(name) {
      if (!FIDGETS[name]) return;
      playing = name;
      t = was = 0;
    },
    // None now, and none by itself for so many seconds
    stop(pause = 0) {
      playing = null;
      if (pause) next = mem.clock + pause;
    },
    // `still`: he holds a picture's pose and begins nothing
    tick(dt, still) {
      if (!playing) {
        if (mem.clock > next && !still) me.begin(names[[6, 0, 1, 3, 5, 2, 4][count++ % 7]]);
        return;
      }
      was = t;
      t += dt;
      const [length, play] = FIDGETS[playing];
      if (t < length) play(t);
      else me.stop(2.2 + 1.6 * abs(sin(count * 7.3)));
    },
  };
  return me;
}
