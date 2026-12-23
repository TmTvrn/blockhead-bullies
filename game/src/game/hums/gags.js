// What the bullies get up to when Pip is not there yet. Every gag is a loop
// with a beginning, a twist and an end, written as a function of its own clock:
//   play(t, foe, hum, prop)   foe(i, {x, y, z, yaw, phase | act, p, move, mode})
//                             hum(i, {x, y, z, yaw, act, p, squash, spin, roll})
// in metres round the middle of the scene, z towards whoever is watching.
// The objects are reused, so read them at once. `cues` are the noises.
import { ease, hop, mix, wrapAngle } from '../../core/math.js';
import { ACTS, DIP, HOLD, offer } from './teasing.js';

const { sin, cos, min, max, PI } = Math;
const F = { x: 0, y: 0, z: 0, yaw: 0, phase: '', act: '', p: 0, move: 0, mode: '' };
const H = { x: 0, y: 0, z: 0, yaw: 0, act: '', p: 0, squash: 0, spin: 0, roll: 0 };
const P = { x: 0, y: 0, z: 0, yaw: 0, spin: 0 };
const V = { x: 0, y: 0, z: 0 };

// ---- Shorthand --------------------------------------------------------------

const FEEL = { laugh: 1.7, gasp: 0.55, panic: 1.15, fume: 0.95, ouch: 0.34, stun: 1.7, squash: 0.3, notice: 0.42 };
const over = (t, a, b) => max(0, min(1, (t - a) / (b - a)));
const bump = (t, at, wide) => max(0, 1 - Math.abs(t - at) / wide);

function does(foe, i, x, y, z, yaw, what, p = 0, move = 0, mode = '') {
  const act = what in ACTS;
  F.x = x;
  F.y = y;
  F.z = z;
  F.yaw = yaw;
  F.act = act ? what : '';
  F.phase = act ? 'act' : what;
  F.p = max(0, min(1, p));
  F.move = move;
  F.mode = mode;
  foe(i, F);
}

// A feeling that began at t0. The long ones may repeat.
const feels = (foe, i, x, z, yaw, what, since) => does(foe, i, x, 0, z, yaw, what, what === 'laugh' ? (since / 1.7) % 1 : since / FEEL[what]);

function is(hum, i, x, y, z, yaw, act, squash = 0, roll = 0, spin = 0, p = 0) {
  H.x = x;
  H.y = y;
  H.z = z;
  H.yaw = yaw;
  H.act = act;
  H.p = p;
  H.squash = squash;
  H.roll = roll;
  H.spin = spin;
  hum(i, H);
}

function lay(prop, name, x, y, z, yaw = 0, spin = 0) {
  P.x = x;
  P.y = y;
  P.z = z;
  P.yaw = yaw;
  P.spin = spin;
  prop?.(name, P);
}

// Where a bully's act happens, seen from the scene.
function spot(kind, act, x, z, yaw) {
  const [a, b, c] = HOLD[kind][act];
  V.x = x + c * sin(yaw) + a * cos(yaw);
  V.y = b;
  V.z = z + c * cos(yaw) - a * sin(yaw);
  return V;
}

// The toss, stretched to fit a throw at `out` that was caught at `got`.
const { time: TOSS, out: OUT, hit: HIT } = ACTS.toss;
const KEEP = (1 - HIT + OUT) * TOSS;
function juggle(t, got, out) {
  if (t < got + (1 - HIT) * TOSS) return max(0.5, HIT + (t - got) / TOSS);
  if (t < out) return max(0, OUT + (t - out) / TOSS);
  return min(0.5, OUT + (t - out) / TOSS);
}

// Off the edge, head over heels, and a little later back over it.
function tumble(foe, i, x, z, dx, dz, from, u) {
  const turn = wrapAngle(Math.atan2(dx, dz) - from) * ease(u / 0.2);
  does(foe, i, x + dx * 6 * u, 1.6 * hop(min(1, u * 1.4)) - 13 * max(0, u - 0.3) ** 2 * 2, z + dz * 6 * u, from + turn, 'thrown', u);
}
function climb(foe, i, x, z, dx, dz, yaw, u) {
  const k = ease(u);
  does(foe, i, x + dx * 1.7 * (1 - k), mix(-4.5, 0, min(1, u * 1.5)) + 1.3 * hop(max(0, (u - 0.4) / 0.6)), z + dz * 1.7 * (1 - k), yaw, 'ouch', 0.4);
}

// ---- With a Hum -------------------------------------------------------------

export const GAGS = {
  // Over his head, for ever, until he remembers that he can hover.
  keepaway: {
    time: 8.4,
    foes: ['boing', 'boing'],
    hums: 1,
    cues: [[0.3, 'toss', 0], [1.15, 'catch', 1], [1.63, 'toss', 1], [2.48, 'catch', 0], [2.96, 'toss', 0], [3.81, 'catch', 1], [4.29, 'toss', 1], [5.3, 'gasp', 0], [7.25, 'squeak', 0]],
    play(t, foe, hum) {
      const X = 1.9;
      const top = HOLD.boing.toss[1];
      const a = 0.95;
      const looks = t > 5.2;
      if (t < 5.2) {
        does(foe, 0, -X, 0, 0, a, 'toss', t < 1.4 ? juggle(t, -0.18, 0.3) : juggle(t, 2.48, 2.96));
        does(foe, 1, X, 0, 0, -a, 'toss', t < 2.7 ? juggle(t, 1.15, 1.63) : juggle(t, 3.81, 4.29));
      } else if (t < 7.25) {
        // Look at him. Look at each other. Look at him.
        const each = ease(over(t, 5.75, 6)) - ease(over(t, 6.3, 6.6));
        for (let i = 0; i < 2; i++) {
          const d = i ? 1 : -1;
          if (t < 5.75) feels(foe, i, d * X, 0, -d * a, 'gasp', t - 5.2);
          else does(foe, i, d * X, 0, 0, -d * mix(a, PI / 2, each), each > 0.3 ? 'idle' : 'toss', 0.5);
        }
      } else {
        if (t < 7.55) feels(foe, 0, -X, 0, a, 'squash', t - 7.25);
        else does(foe, 0, -X, 0, 0, a, 'toss', max(0, (t - 8.4 + KEEP - 0.3) / TOSS));
        if (t < 8.1) feels(foe, 1, X, 0, -a, 'laugh', t - 7.25);
        else does(foe, 1, X, 0, 0, -a, 'toss', 0.5);
      }
      const fly = (from, u, high) => is(hum, 0, from * X * (1 - 2 * u), top + high * hop(u), 0, 0, 'ball', 0, from * u * 2 * PI);
      if (t < 0.3) is(hum, 0, -X, top, 0, 0, 'scared');
      else if (t < 1.15) fly(-1, (t - 0.3) / 0.85, 1.5);
      else if (t < 1.63) is(hum, 0, X, top - 0.2 * bump(t, 1.2, 0.15), 0, 0, 'caught');
      else if (t < 2.48) fly(1, (t - 1.63) / 0.85, 1.5);
      else if (t < 2.96) is(hum, 0, -X, top - 0.2 * bump(t, 2.53, 0.15), 0, 0, 'caught');
      else if (t < 3.81) fly(-1, (t - 2.96) / 0.85, 1.5);
      else if (t < 4.29) is(hum, 0, X, top - 0.2 * bump(t, 3.86, 0.15), 0, 0, 'caught');
      else if (t < 4.72) fly(1, (t - 4.29) / 0.86, 1.5);
      else if (t < 6.7) {
        const up = ease((t - 4.72) / 0.6);
        const down = t > 6.2;
        is(hum, 0, 0, top + 1.5 + 0.35 * up + 0.1 * sin(t * 9) * up, 0, 0, down ? 'startled' : looks ? 'joy' : 'curious', down ? -0.1 : 0, 0.12 * sin(t * 5) * up);
      } else if (t < 7.25) {
        const u = (t - 6.7) / 0.55;
        is(hum, 0, -X * u, mix(top + 1.85, top - 0.25, u * u), 0, 0, 'startled', -0.15);
      } else is(hum, 0, -X, top - 0.3 * bump(t, 7.33, 0.2) + 0.3 * hop(over(t, 7.45, 7.9)), 0, 0, t < 8.1 ? 'joy' : 'scared', 0.2 * bump(t, 7.33, 0.15));
    },
  },

  // Tap, tap, tap. Then the peg is next to him, watching too.
  peg: {
    time: 10.5,
    foes: ['bonk'],
    hums: 1,
    cues: [[0.5, 'tap', 0], [1.5, 'tap', 0], [2.5, 'tap', 0], [3.2, 'gasp', 0], [4.1, 'pop', 0], [6, 'gasp', 0], [6.4, 'pop', 0], [7.2, 'fume', 0], [8.85, 'slam', 0], [9.4, 'giggle', 0]],
    play(t, foe, hum) {
      const front = 0.35;
      const round = ease(over(t, 5.6, 5.95)) - ease(over(t, 6.75, 7.1));
      const yaw = front + PI * round;
      if (t < 3) does(foe, 0, 0, 0, 0, yaw, 'poke', t % 1);
      else if (t < 3.2) does(foe, 0, 0, 0, 0, yaw, 'poke', 0);
      else if (t < 3.75) feels(foe, 0, 0, 0, yaw, 'gasp', t - 3.2);
      else if (t > 6 && t < 6.55) feels(foe, 0, 0, 0, yaw, 'gasp', t - 6);
      else if (t < 7.2) does(foe, 0, 0, 0, 0, yaw, 'idle');
      else if (t < 8.05) feels(foe, 0, 0, 0, yaw, 'fume', (t - 7.2) * 1.1);
      else if (t < 8.7) does(foe, 0, 0, 0, 0, yaw, 'wind', (t - 8.05) / 0.65);
      else if (t < 8.94) does(foe, 0, 0, 0, 0, yaw, 'strike', (t - 8.7) / 0.24);
      else does(foe, 0, 0, 0, 0, yaw, 'recover', (t - 8.94) / 1.56);
      const h = spot('bonk', 'poke', 0, 0, front);
      if (t < 3.6) {
        const taps = t < 0.5 ? 0 : t < 1.5 ? 1 : t < 2.5 ? 2 : 3;
        const since = t < 0.5 ? 9 : (t - 0.5) % 1;
        const sunk = taps && since < 0.12 && t < 2.7 ? taps - 1 + since / 0.12 : taps;
        const gone = 1.1 * ease(over(t, 3.2, 3.55));
        is(hum, 0, h.x, -0.28 * sunk - gone, h.z, front + PI, taps ? 'squashed' : 'scared', 0.3 * max(0, 1 - since / 0.3));
      } else if (t < 6.1) {
        // Beside you.
        const up = ease(over(t, 4, 4.25)) * (1 - ease(over(t, 5.75, 5.95)));
        is(hum, 0, -1.55, mix(-1.95, 0, up), 0.15, front, t < 5.6 ? 'peek' : 'startled', -0.15 * bump(t, 4.25, 0.2), 0.22 * sin(t * 4) * up);
      } else {
        const duck = ease(over(t, 8.55, 8.7)) * (1 - ease(over(t, 9.2, 9.45)));
        const up = ease(over(t, 6.35, 6.6)) * (1 - duck);
        is(hum, 0, h.x, mix(-1.95, 0, up) + 0.18 * hop(over(t, 9.6, 9.9)) + 0.18 * hop(over(t, 9.9, 10.2)), h.z, front + PI * ease(over(t, 7, 7.35)), t < 7.1 ? 'smug' : t < 8.5 ? 'cheer' : t < 10.2 ? 'cheer' : 'scared', -0.15 * bump(t, 6.6, 0.2));
      }
    },
  },

  // The last swing goes all the way round.
  pinata: {
    time: 8.4,
    foes: ['bonk', 'bonk'],
    hums: 1,
    cues: [[0.56, 'thump', 0], [1.26, 'thump', 1], [1.96, 'thump', 0], [2.66, 'thump', 1], [3.36, 'whoosh', 0], [4.26, 'ouch', 0], [4.5, 'laugh', 1], [5.6, 'ouch', 1], [8.26, 'thump', 1]],
    play(t, foe, hum, prop) {
      const X = 2.55;
      const HOOK = 3.95;
      const R = 3.2;
      const rest = 0.27;
      const a = 1.2;
      if (t < 4.26) does(foe, 0, -X, 0, 0, a, 'shove', t < 3.92 ? (t % 1.4) / 1.4 : 0.8 + (t - 3.92) / 1.4);
      else if (t < 5.96) feels(foe, 0, -X, 0, a, 'stun', t - 4.26);
      else if (t < 6.9) feels(foe, 0, -X, 0, a, 'fume', t - 5.96);
      else does(foe, 0, -X, 0, 0, a, 'shove', 0);
      if (t < 3.4) does(foe, 1, X, 0, 0, -a, 'shove', ((t + 0.7) % 1.4) / 1.4);
      else if (t < 3.72) does(foe, 1, X, 0, 0, -a, 'squash', 0.5);
      else if (t < 4.05) feels(foe, 1, X, 0, -a, 'gasp', t - 3.72);
      else if (t < 5.6) feels(foe, 1, X, 0, -a, 'laugh', t - 4.05);
      else if (t < 5.94) feels(foe, 1, X, 0, -a, 'ouch', t - 5.6);
      else if (t < 6.9) feels(foe, 1, X, 0, -a, 'fume', t - 5.94);
      else does(foe, 1, X, 0, 0, -a, 'shove', max(0, (t - 7.7) / 1.4));
      let th;
      if (t < 3.36) th = -rest * cos(PI * (t - 0.56) / 0.7);
      else if (t < 4.26) th = mix(-rest, 2 * PI - 0.95, over(t, 3.36, 4.26) ** 0.9);
      else th = -mix(0.95, rest, over(t, 4.26, 8.26)) * cos(3 * PI * (t - 4.26) / 4);
      is(hum, 0, R * sin(th), HOOK - R * cos(th), 0, 0, t < 3.36 ? 'scared' : t < 4.3 ? 'ball' : t < 7 ? 'cheer' : 'scared', 0, th);
      lay(prop, 'rope', 0, HOOK, 0);
    },
  },

  // Tea break. The nose was a mistake.
  tea: {
    time: 8.6,
    foes: ['achoo', 'boing'],
    hums: 1,
    cues: [[0.3, 'toss', 0], [1.02, 'catch', 0], [1.5, 'toss', 0], [2.22, 'catch', 0], [2.7, 'toss', 0], [3.42, 'catch', 0], [3.7, 'ah', 0], [4.3, 'ah', 0], [4.8, 'achoo', 0], [4.95, 'gasp', 1], [6.6, 'squeak', 0], [7.4, 'toss', 1], [8.42, 'catch', 0]],
    play(t, foe, hum, prop) {
      const ax = -1.5;
      const bx = 1.7;
      const ay = 0.4;
      const by = -0.55;
      if (t < 3.6) does(foe, 0, ax, 0, 0, ay, 'toss', (t % TOSS) / TOSS);
      else if (t < 4.8) does(foe, 0, ax, 0, 0, ay, 'wind', (t - 3.6) / 1.2);
      else if (t < 5.4) does(foe, 0, ax, 0, 0, ay, 'strike', (t - 4.8) / 0.6);
      else if (t < 7.4) does(foe, 0, ax, 0, 0, ay, 'recover', (t - 5.4) / 2);
      else does(foe, 0, ax, 0, 0, ay, 'toss', (t - 7.4) / TOSS);
      if (t < 4.85) feels(foe, 1, bx, 0, by, 'laugh', t);
      else if (t < 5.4) feels(foe, 1, bx, 0, by, 'gasp', t - 4.85);
      else if (t < 6.6) does(foe, 1, bx, 0, 0, by, 'toss', 0.5);
      else if (t < 6.9) feels(foe, 1, bx, 0, by, 'squash', t - 6.6);
      else if (t < 7.9) does(foe, 1, bx, 0, 0, by, 'toss', juggle(t, 6.7, 7.4));
      else feels(foe, 1, bx, 0, by, 'laugh', t - 8.6 + 1.7);
      const h = spot('achoo', 'toss', ax, 0, ay);
      const p = (t % TOSS) / TOSS;
      if (t < 3.6) {
        const air = over(p, OUT, HIT);
        is(hum, 0, h.x, h.y + 1.5 * hop(air) - 0.35 * bump(p, 0.93, 0.07) - 0.3 * bump(p, 0.12, 0.1), h.z, ay, p > OUT && p < HIT ? 'ball' : 'caught', 0, 0, 2 * PI * air);
      } else if (t < 4.8) {
        // He sits down on the warm red thing and dangles.
        const u = ease(over(t, 3.6, 3.9));
        const nx = ax + 1.1 * sin(ay);
        const nz = 1.1 * cos(ay);
        is(hum, 0, mix(h.x, nx, u), mix(h.y, 1.42 + 0.35 * ease(over(t, 4.2, 4.6)), u), mix(h.z, nz, u), ay, 'peek', 0, 0.2 * sin(t * 6));
      } else if (t < 6.6) {
        const u = (t - 4.8) / 1.8;
        is(hum, 0, mix(ax + 0.45, bx, u), mix(1.77, HOLD.boing.toss[1] - 0.2, u) + 5.4 * hop(u), mix(1.0, 0, u), mix(ay, by, u), u < 0.35 ? 'startled' : 'cheer', 0, -6 * PI * u);
      } else if (t < 7.4) is(hum, 0, bx, HOLD.boing.toss[1] - 0.45 * bump(t, 6.68, 0.18), 0, by, 'smug', 0.2 * bump(t, 6.68, 0.15));
      else if (t < 8.42) {
        const u = (t - 7.4) / 1.02;
        is(hum, 0, mix(bx, h.x, u), mix(HOLD.boing.toss[1], h.y, u) + 1.4 * hop(u), mix(0, h.z, u), mix(by, ay, u), 'ball', 0, 2 * PI * u);
      } else is(hum, 0, h.x, h.y - 0.35 * bump(t, 8.52, 0.09), h.z, ay, 'caught');
      lay(prop, 'cup', 0.1, 0, 0.9);
    },
  },

  // Two dig their heels in. On the way back it is them who do the pulling.
  gang: {
    time: 12.4,
    foes: ['saw'],
    hums: 2,
    cues: [[0.5, 'clink', 0], [1.5, 'clink', 0], [2.5, 'clink', 0], [3.5, 'clink', 0], [4.7, 'yank', 0], [5, 'giggle', 0], [6.6, 'fume', 0], [7.6, 'panic', 0], [11.4, 'ouch', 0]],
    play(t, foe, hum, prop) {
      const FAR = 5.2;
      // Across the picture, or nobody sees who is on the chain.
      const go = PI / 2 - 0.6;
      const sx = sin(go);
      const sz = cos(go);
      let k = FAR * over(t, 0, 4);
      if (t > 4.7) k = FAR - 0.7 * ease(over(t, 4.7, 5));
      if (t > 7.6) k = mix(FAR - 0.7, 0, over(t, 7.6, 11.2));
      const x = (k - FAR / 2) * sx;
      const z = (k - FAR / 2) * sz;
      const fall = hop(over(t, 4.7, 5.05));
      if (t < 4.7) does(foe, 0, x, 0, z, go, 'march', t < 4 ? t % 1 : ((t - 4) * 2.2) % 1);
      else if (t < 6.4) does(foe, 0, x, 0.5 * fall, z, go, 'stun', (t - 4.7) / 1.7);
      else if (t < 7.6) feels(foe, 0, x, z, go + PI * ease(over(t, 6.4, 6.65)) * (1 - ease(over(t, 7.45, 7.6))), 'fume', (t - 6.5) * 0.9);
      else if (t < 11.2) does(foe, 0, x, 0.05 * Math.abs(sin(t * 9)), z, go, 'panic', ((t - 7.6) / 1.2) % 1);
      else if (t < 11.54) feels(foe, 0, x, z, go, 'ouch', t - 11.2);
      else does(foe, 0, x, 0, z, go, 'march', 0);
      const home = t > 7.6 && t < 11.2;
      const about = ease(over(t, 7.35, 7.6)) * (1 - ease(over(t, 11.3, 11.6)));
      for (let i = 0; i < 2; i++) {
        // The chain is tight exactly when they lean on it.
        const dig = over(t, 4, 4.2) * (1 - over(t, 4.7, 4.8));
        const pace = home || t < 4 ? 0.1 * Math.abs(sin((t + i * 0.25) * 2 * PI)) : 0;
        const glee = t > 4.8 && t < 6.35 ? 0.3 * Math.abs(sin((t + i * 0.17) * 9)) : 0;
        const mood = t < 4 ? 'march' : t < 4.75 ? 'strain' : t < 6.35 ? 'cheer' : t < 7.35 ? 'hum' : home ? 'joy' : 'scared';
        // They stay where they dug in, and he comes to them.
        const far = 0.7 * ease(over(t, 4.7, 5)) * (1 - over(t, 7.6, 11.2)) - 2.3 - i * 1.15;
        is(hum, i, x + far * sx, pace + glee, z + far * sz, go + PI * about, mood, 0.12 * dig, 0, 0);
      }
      const h = spot('saw', 'march', x, z, go);
      lay(prop, 'chain', h.x, h.y, h.z);
    },
  },

  // A very good trampoline takes a very deep breath.
  trampoline: {
    time: 10,
    foes: ['boing', 'boing'],
    hums: 1,
    large: true,
    cues: [[0.5, 'boing', 0], [1, 'boing', 1], [1.5, 'boing', 0], [2, 'boing', 1], [2.5, 'boing', 0], [3, 'boing', 1], [3.5, 'boing', 0], [4.1, 'inhale', 0], [5.2, 'whoosh', 0], [7, 'thump', 0], [7.15, 'thump', 1], [7.4, 'giggle', 0]],
    play(t, foe, hum) {
      const TALL = 1.9;
      const land = t < 4.2 ? bump((t * 2) % 1, 0, 0.34) + bump((t * 2) % 1, 1, 0.34) : t > 9.83 ? bump(t, 10, 0.17) : 0;
      const breath = ease(over(t, 4, 5.05)) * (1 - over(t, 5.15, 5.25));
      const puff = 0.3 * bump(t, 5.27, 0.2);
      const splat = 0.2 * bump(t, 9.5, 0.17);
      const squash = 0.2 * land - 0.3 * breath + puff + splat;
      const top = TALL * (1 - squash) - 0.05;
      const [t0, t1] = [5.2, 7];
      for (let i = 0; i < 2; i++) {
        const d = i ? 1 : -1;
        const late = i * 0.15;
        const u = over(t, t0, t1 + late);
        const yaw = -0.35 * d;
        if (t < 4) does(foe, i, d * 0.4, top, 0, yaw, 'bounce', (t + i * 0.5) % 1);
        else if (t < 5.2) does(foe, i, d * 0.4, top, 0, yaw, t < 4.5 ? 'idle' : 'gasp', (t - 4.5) / 0.7);
        else if (u < 1) does(foe, i, d * mix(0.4, 2.3, u), mix(top, 0, u) + 5.2 * hop(u), 0, yaw, 'thrown', u);
        else if (t < 8.75) does(foe, i, d * 2.3, 0, 0, yaw, 'stun', (t - t1 - late) / (1.75 - late));
        else if (t < 9.2) feels(foe, i, d * 2.3, 0, mix(yaw, -1.3 * d, ease(over(t, 8.75, 8.95))), 'fume', (t - 8.75) * 2);
        else {
          const v = over(t, 9.2 + i * 0.4, 9.5 + i * 0.5);
          does(foe, i, d * mix(2.3, 0.4, v), mix(0, top, v) + 1.1 * hop(v), 0, mix(-1.3 * d, yaw, ease(over(t, 9.2, 9.4))), 'bounce', (t + i * 0.5) % 1);
        }
      }
      // Left. Right. Lovely evening.
      const looks = t > 7 && t < 9 ? 0.7 * sin((t - 7) * PI) : 0;
      is(hum, 0, 0, 0, 0, looks, t < 4 ? 'squashed' : t < 5.2 ? 'strain' : t < 6.9 ? 'hum' : t < 9 ? 'smug' : 'startled', squash, looks * 0.12);
    },
  },

  // He holds it up. He holds it up a bit too long.
  hat: {
    time: 9.8,
    foes: ['blockade'],
    hums: 1,
    cues: [[1, 'squeak', 0], [1.3, 'laugh', 0], [3, 'squeak', 0], [3.3, 'laugh', 0], [6.6, 'snatch', 0], [6.75, 'gasp', 0], [7.5, 'fume', 0], [9.1, 'tap', 0]],
    play(t, foe, hum, prop) {
      const yaw = 0.3;
      let p = 0;
      if (t < 4) p = (t % 2) / 2;
      else if (t < 6.7) p = mix(0.12, 0.475, ease(over(t, 5.4, 5.9))) * ease(over(t, 4, 4.24));
      if (t < 6.7) does(foe, 0, 0, 0, 0, yaw, 'tease', p);
      else if (t < 7.5) feels(foe, 0, 0, 0, yaw, 'gasp', (t - 6.7) * 0.8);
      else if (t < 8.6) feels(foe, 0, 0, 0, yaw, 'fume', t - 7.5);
      else if (t < 9.6) does(foe, 0, 0, 0, 0, yaw, 'poke', t - 8.6);
      else does(foe, 0, 0, 0, 0, yaw, 'tease', 0);
      const poke = spot('blockade', 'poke', 0, 0, yaw);
      const hx = poke.x + 0.45 * sin(yaw);
      const hz = poke.z + 0.45 * cos(yaw);
      const h = spot('blockade', 'tease', 0, 0, yaw);
      const low = h.y - DIP.blockade * offer(p);
      const hopping = t < 4 ? hop(over(t % 2, 0.95, 1.4)) : t < 6.8 ? hop(over(t, 6.45, 6.8)) : t < 8.6 ? 0.5 * Math.abs(sin((t - 6.8) * 7)) : 0;
      const away = ease(over(t, 4.1, 4.4)) * (1 - ease(over(t, 6.3, 6.6)));
      const y = 0.75 * hopping;
      const mood = t < 4 ? 'reach' : t < 6.4 ? 'sad' : t < 8.9 ? 'cheer' : t < 9.3 ? 'startled' : 'sad';
      is(hum, 0, hx, y, hz, yaw + PI + PI * away, mood, 0.15 * bump(t, 9.15, 0.15));
      if (t < 6.62) lay(prop, 'hat', h.x, low, h.z, yaw);
      else if (t < 9.1) lay(prop, 'hat', hx, y + 1, hz, yaw + PI);
      else {
        const u = over(t, 9.1, 9.7);
        lay(prop, 'hat', mix(hx, h.x, u), mix(1, h.y, u) + 1.1 * hop(u), mix(hz, h.z, u), yaw, 2 * PI * u);
      }
    },
  },

  // A rolling Hum gathers no Boing.
  ball: {
    time: 9,
    foes: ['boing'],
    hums: 1,
    cues: [[0.5, 'boing', 0], [1.5, 'boing', 0], [2.5, 'boing', 0], [3.5, 'boing', 0], [4.2, 'ouch', 0], [4.8, 'squeak', 0], [5.3, 'giggle', 0], [7.6, 'fume', 0], [8.8, 'boing', 0]],
    play(t, foe, hum) {
      const x = 1.6 * sin(t * PI / 2);
      if (t < 4) {
        does(foe, 0, x, 0.92 - 0.1 * bump(t % 1, 0.5, 0.15), 0, 0.25, 'bounce', t % 1);
        is(hum, 0, x, 0, 0, 0, 'ball', 0.15 * bump(t % 1, 0.5, 0.15), -x / 0.45);
        return;
      }
      const slip = over(t, 4, 4.35);
      const run = 1.3 + 1.1 * sin(over(t, 4.9, 7.5) * 4 * PI);
      const top = HOLD.boing.toss[1];
      if (t < 4.35) does(foe, 0, 1.3 * slip, mix(0.92, 0, slip) + 0.5 * hop(slip), 0, 0.25, 'ouch', slip * 0.5);
      else if (t < 4.8) feels(foe, 0, 1.3, 0, 0.25, 'gasp', t - 4.35);
      else if (t < 7.5) does(foe, 0, run, 0, 0, 0.25 + 1.1 * cos(over(t, 4.9, 7.5) * 4 * PI) * ease(over(t, 4.8, 5.1)) * (1 - ease(over(t, 7.2, 7.5))), 'panic', ((t - 4.8) / 1.35) % 1);
      else if (t < 8.4) feels(foe, 0, 1.3, 0, 0.25, 'fume', t - 7.5);
      else {
        const u = over(t, 8.4, 8.9);
        does(foe, 0, mix(1.3, 0, u), 0.92 * u + 0.9 * hop(u), 0, 0.25, 'bounce', u < 1 ? 0.2 * u : 0);
      }
      if (t < 4.8) {
        const u = over(t, 4.35, 4.8);
        is(hum, 0, 1.3 * u, top * u + 1.2 * hop(u), 0, 0, 'curious');
      } else if (t < 7.5) is(hum, 0, run, top + 0.12 * Math.abs(sin(t * 8)), 0, 0, 'cheer', 0, 0.15 * sin(t * 8));
      else {
        const u = over(t, 7.8, 8.2);
        is(hum, 0, mix(1.3, 0, u), mix(top, 0, u) + 0.8 * hop(u), 0, 0, t < 8.2 ? 'startled' : 'scared', 0.15 * bump(t, 8.93, 0.1));
      }
    },
  },

  // The cushion sits on him.
  cushion: {
    time: 10,
    foes: ['bomb'],
    hums: 1,
    large: true,
    cues: [[0.2, 'thump', 0], [2.8, 'inhale', 0], [4.2, 'whoosh', 0], [5.1, 'ouch', 0], [6.3, 'thump', 0], [6.8, 'panic', 0], [9.7, 'thump', 0]],
    play(t, foe, hum) {
      const breath = ease(over(t, 2.8, 4.05)) * (1 - over(t, 4.15, 4.25));
      const squash = 0.16 * (1 - over(t, 2.7, 3)) * (t < 4) - 0.32 * breath + 0.25 * bump(t, 4.27, 0.2) + (t > 9.5 ? 0.16 * ease(over(t, 9.65, 9.8)) : 0);
      const seat = 1.9 * (1 - squash) - 0.06;
      const out = 2.2;
      if (t < 4.2) does(foe, 0, 0, seat, 0, 0, t > 3 ? 'gasp' : 'idle', (t - 3) / 1.2);
      else if (t < 5.1) {
        const u = (t - 4.2) / 0.9;
        does(foe, 0, 0, mix(seat, 0, u) + 1.8 * hop(u), out * u, 0, 'thrown', u * 0.91);
      } else if (t < 6.3) does(foe, 0, 0, 0, out, 0, 'stun', (t - 5.1) / 1.7);
      else if (t < 8.6) does(foe, 0, 0, 0, out, 0, 'panic', ((t - 6.3) / 1.15) % 1);
      else if (t < 9.1) feels(foe, 0, 0, out, PI * ease(over(t, 8.6, 8.8)), 'fume', (t - 8.6) * 1.8);
      else {
        const u = over(t, 9.1, 9.7);
        does(foe, 0, 0, seat * u + 1.3 * hop(u), out * (1 - u), PI * (1 - ease(u)), 'bounce', 0);
      }
      const on = over(t, 5.7, 6.3);
      const off = over(t, 8.4, 9);
      const z = out * (on - off);
      const BACK = 2;
      if (t < 5.7) is(hum, 0, 0, 0, 0, 0, t < 2.8 ? 'squashed' : t < 4.2 ? 'strain' : 'smug', squash);
      else if (off <= 0) is(hum, 0, 0, BACK * on + 1.3 * hop(on), z, 0, 'smug', on >= 1 ? 0.12 + 0.05 * sin(t * 7) : -0.1, on >= 1 ? 0.06 * sin(t * 7) : 0);
      else is(hum, 0, 0, BACK * (1 - off) + 0.7 * hop(off), z, 0, t < 9 ? 'cheer' : 'startled', squash);
    },
  },
};

// ---- Among themselves -------------------------------------------------------

// The two who call him, in front of him and behind: where they stand, and how
// far into a turn the girder finds them, there and back.
const AT = 1.2;
const CALLERS = [{ a: -0.3, there: 0.515, back: 0.32 }, { a: 2.2, there: 0.376, back: 0.392 }];

export const SKITS = {
  // "Oi!" He turns round. He always turns round.
  girder: {
    time: 13,
    foes: ['boing', 'boing', 'boing'],
    cues: [[0.1, 'laugh', 1], [1, 'notice', 0], [1.76, 'knock', 2], [1.9, 'knock', 1], [2.6, 'gasp', 0], [5.2, 'laugh', 1], [6, 'notice', 0], [6.36, 'hop', 2], [6.5, 'hop', 1], [7.6, 'laugh', 2], [8.37, 'knock', 1], [8.43, 'knock', 2], [9.4, 'gasp', 0]],
    play(t, foe, hum, prop) {
      const R = 2.35;
      // Once round, once back to where he was, and once more by surprise.
      const g = PI * (ease(over(t, 1.4, 2.4)) + ease(over(t, 6.3, 7.3)) - 2 * ease(over(t, 8.1, 9)));
      const yaw = AT + g;
      const bob = 0.05 * Math.abs(sin(t * 9));
      if ((t > 1 && t < 1.4) || (t > 5.9 && t < 6.3)) feels(foe, 0, 0, 0, yaw, 'notice', t < 2 ? t - 1 : t - 5.9);
      else if ((t > 2.6 && t < 3.15) || (t > 9.4 && t < 9.95)) feels(foe, 0, 0, 0, yaw, 'gasp', t < 4 ? t - 2.6 : t - 9.4);
      else does(foe, 0, 0, 0, 0, yaw, 'idle', 0, 1);
      const jump = 0.2 * (hop(over(t, 2.6, 3.15)) + hop(over(t, 9.4, 9.95)));
      lay(prop, 'girder', 0, 1.55 + bob + jump, 0, yaw - PI / 2);
      for (let i = 0; i < 2; i++) {
        const c = CALLERS[i];
        const dx = sin(c.a);
        const dz = cos(c.a);
        const x = R * dx;
        const z = R * dz;
        const me = Math.atan2(-x, -z);
        const hit = 1.38 + c.there;
        const duck = 6.3 + c.there;
        const again = 8.08 + 0.9 * c.back;
        const n = i + 1;
        if (t < hit) feels(foe, n, x, z, me, 'laugh', t + i * 0.4);
        else if (t < hit + 1.3) tumble(foe, n, x, z, dx, dz, me, (t - hit) / 1.3);
        else if (t < 3.9 + i * 0.35) does(foe, n, x + dx * 1.7, -14, z + dz * 1.7, me, 'idle');
        else if (t < 4.7 + i * 0.35) climb(foe, n, x, z, dx, dz, me, (t - 3.9 - i * 0.35) / 0.8);
        else if (t < 5.95) feels(foe, n, x, z, me, 'laugh', t - 4.7);
        else if (t < 7.45) {
          // They have seen this one. Up, and it goes by underneath.
          const u = over(t, duck - 0.32, duck + 0.32);
          does(foe, n, x, 1.9 * hop(u), z, me, u > 0 && u < 1 ? 'ouch' : 'idle', 0.4);
        } else if (t < again) feels(foe, n, x, z, me, 'laugh', t - 7.45);
        else if (t < again + 1.3) tumble(foe, n, x, z, dx, dz, me, (t - again) / 1.3);
        else if (t < 11 + i * 0.35) does(foe, n, x + dx * 1.7, -14, z + dz * 1.7, me, 'idle');
        else if (t < 11.8 + i * 0.35) climb(foe, n, x, z, dx, dz, me, (t - 11 - i * 0.35) / 0.8);
        else feels(foe, n, x, z, me, 'fume', t - 11.85 - i * 0.2);
      }
    },
  },

  // Rock, paper, scissors. They have one hand between them, and it is a hammer.
  rock: {
    time: 11.8,
    foes: ['bonk', 'bonk'],
    cues: [[0.4, 'tap', 0], [1.2, 'tap', 1], [2, 'clink', 0], [2.5, 'gasp', 0], [3.6, 'tap', 0], [4.4, 'tap', 1], [5.2, 'clink', 0], [5.7, 'gasp', 1], [6.4, 'fume', 0], [8.15, 'slam', 0], [8.3, 'ouch', 1], [9.95, 'laugh', 0], [10, 'laugh', 1]],
    play(t, foe) {
      const X = 1.75;
      for (let i = 0; i < 2; i++) {
        const d = i ? 1 : -1;
        const yaw = -d * 1.15;
        const x = d * X;
        const u = t < 3.2 ? t : t - 3.2;
        if (t < 5.6 && u < 2.4) does(foe, i, x, 0, 0, yaw, 'poke', (u % 0.8) / 0.8);
        else if (t < 5.6 || t < 6.35) feels(foe, i, x, 0, yaw, 'gasp', (t < 3.2 ? t - 2.4 : t - 5.6) * 0.7);
        else if (t < 7.3) feels(foe, i, x, 0, yaw, 'fume', t - 6.35);
        else if (t < 8) does(foe, i, x, 0, 0, yaw, 'wind', (t - 7.3) / 0.7);
        else if (t < 8.24) does(foe, i, x, 0, 0, yaw, 'strike', (t - 8) / 0.24);
        else if (t < 9.94) feels(foe, i, x, 0, yaw, 'stun', t - 8.24);
        else if (t < 11.6) feels(foe, i, x, 0, yaw, 'laugh', t - 9.94);
        else does(foe, i, x, 0, 0, yaw, 'poke', 0);
      }
    },
  },

  // Will he, will he not. He will not. He will.
  sneeze: {
    time: 11.6,
    foes: ['achoo', 'boing', 'boing', 'boing'],
    cues: [[0.3, 'ah', 0], [0.8, 'panic', 2], [1.1, 'ah', 0], [2.6, 'laugh', 1], [2.8, 'laugh', 3], [4.3, 'ah', 0], [4.8, 'achoo', 0], [4.9, 'knock', 1], [5, 'knock', 2], [5.1, 'knock', 3], [7, 'gasp', 0], [9.6, 'fume', 2], [10, 'laugh', 0]],
    play(t, foe) {
      const ax = 2.3;
      const yaw = -PI / 2 + 0.8;
      if (t < 1.7) does(foe, 0, ax, 0, 0, yaw, 'wind', 0.57 * t / 1.7);
      else if (t < 4.2) does(foe, 0, ax, 0, 0, yaw, 'idle');
      else if (t < 4.8) does(foe, 0, ax, 0, 0, yaw, 'wind', 0.6 + 0.4 * (t - 4.2) / 0.6);
      else if (t < 5.4) does(foe, 0, ax, 0, 0, yaw, 'strike', (t - 4.8) / 0.6);
      else if (t < 7) does(foe, 0, ax, 0, 0, yaw, 'recover', (t - 5.4) / 1.6);
      else if (t < 7.6) feels(foe, 0, ax, 0, yaw, 'gasp', t - 7);
      else if (t < 9.9) does(foe, 0, ax, 0, 0, yaw, 'idle');
      else feels(foe, 0, ax, 0, yaw, 'laugh', t - 9.9);
      for (let i = 1; i < 4; i++) {
        const x = 1.35 - i * 1.15;
        const z = i === 2 ? 0.5 : -0.15;
        const me = 1.05;
        const gone = 4.8 + i * 0.09;
        const back = 7.2 + i * 0.4;
        if (t < 0.4) does(foe, i, x, 0, z, me, 'idle');
        else if (t < 0.95) feels(foe, i, x, z, me, 'gasp', t - 0.4);
        else if (t < 2.1) feels(foe, i, x, z, me, 'panic', t - 0.95);
        else if (t < 2.4 + i * 0.1) does(foe, i, x, 0, z, me, 'idle');
        else if (t < 4.6) feels(foe, i, x, z, i === 2 ? me : mix(me, 0.4, ease(over(t, 2.4 + i * 0.1, 2.65 + i * 0.1)) - ease(over(t, 4.35, 4.6))), 'laugh', t - 2.4 + i * 0.5);
        else if (t < gone) does(foe, i, x, 0, z, me, 'gasp', 0.3);
        else if (t < gone + 1.4) tumble(foe, i, x, z, -1, 0.15 * (i - 2), me, (t - gone) / 1.4);
        else if (t < back) does(foe, i, x, -14, z + 2.4, me, 'idle');
        else if (t < back + 0.8) climb(foe, i, x, z, 0, 1.2, me, (t - back) / 0.8);
        else if (t < 9.4) does(foe, i, x, 0, z, me, 'idle');
        else if (t < 10.35) feels(foe, i, x, z, me, 'fume', t - 9.4);
        else does(foe, i, x, 0, z, me, 'idle');
      }
    },
  },
};

// One step of a gag's clock: everybody in place, and every noise once.
export function step(gag, t, dt, foe, hum, cue, prop) {
  const now = t % gag.time;
  gag.play(now, foe, hum, prop);
  if (!cue) return;
  for (const c of gag.cues) {
    const since = now - c[0];
    if (since >= 0 && since < dt) cue(c[1], c[2]);
  }
}

const LOUD = new Set(['laugh', 'gasp', 'fume', 'panic', 'ouch', 'notice']);

// A skit out of Pip's reach: only a clock and its noises. The view does the
// rest, so nobody in it can wake up, be hit or be counted.
export function skit(stage, data) {
  const gag = SKITS[data.name];
  if (!gag) throw new Error(`Unknown skit ${data.name}`);
  const nobody = () => {};
  const cue = (kind, i) => {
    const e = { x: data.x, y: data.y + 1, z: data.z, yaw: data.yaw || 0 };
    if (LOUD.has(kind)) stage.emit({ type: kind, kind: gag.foes[i], ...e });
    else stage.emit({ type: 'gag', kind, who: gag.foes[i], ...e });
  };
  return {
    x: data.x,
    y: data.y,
    z: data.z,
    gag,
    age: data.start ?? 0,
    range: 60,
    tick(s, dt) {
      this.age += dt;
      step(gag, this.age, dt, nobody, nobody, cue);
    },
  };
}
