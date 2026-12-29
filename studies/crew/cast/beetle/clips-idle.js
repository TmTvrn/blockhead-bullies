// What he does while nobody fights, and how he walks.
import { PI, abs, beat, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { BODY, LEGS, STANCE } from './model.js';
import { TOUCH, WALK } from './numbers.js';
import { PAIR, cases, fall, foot, horns, step } from './pose.js';
const { exp } = Math;

const PACE = 1.45; // steps a second
const STAND = 0.6; // how long a foot stands, of a step
// He waddles like a wrestler: two feet at a time, crosswise, his whole weight over the pair that stands.
export function walk(him, m) {
  const { P } = him;
  if (m < 0.01) return;
  const { t } = P,
    v = him.speed ?? m * WALK,
    a = min(1.0, (v * STAND) / PACE / 2),
    up = min(1, m * 1.4);
  for (let i = 0; i < 4; i++) {
    const u = (((t * PACE + (i === 0 || i === 3 ? 0 : 0.5)) % 1) + 1) % 1;
    if (u < STAND) foot(P, i, 0, 0, a * (1 - (2 * u) / STAND));
    else {
      const s = (u - STAND) / (1 - STAND);
      foot(P, i, 0.18 * sin(PI * s) * up, 0.7 * up * sin(PI * s), -a * cos(PI * s), 0.35 * up * sin(2 * PI * s));
    }
  }
  const q = (t * PACE - STAND / 2) * 2 * PI;
  P.rz += 0.125 * up * cos(q - 0.3);
  P.x += -0.16 * up * cos(q);
  P.ry += 0.07 * up * sin(q);
  P.y += 0.09 * up * abs(cos(q)) - 0.04;
  P.rx += 0.03 * up * cos(2 * q);
  P.hrz -= 0.06 * up * cos(q - 0.6);
  P.qL += 0.05 * up * sin(q - 1);
  P.qR -= 0.05 * up * sin(q - 1);
  P.k += 0.05 * cos(2 * q - 1) * up;
}

export function notice({ P }, p) {
  const { F } = P,
    u = beat(p, 0, 0.25, 0.6, 1);
  P.y += 0.35 * u;
  P.rx -= 0.12 * u;
  P.k -= 0.12 * u;
  horns(P, 0.02 + 0.3 * u);
  P.hood -= 0.22 * u;
  F.mood = p > 0.15 ? 'smug' : 'idle';
}

// Castanets.
export function laugh({ P }, t) {
  const { F, calm } = P,
    w = t * 17,
    ha = abs(sin(w / 2 + 0.4)),
    on = beat(t, 0, 0.12, 1.5, 1.7),
    clack = cos(w) > 0 ? 1 - ease(cos(w) * 1.3) : 1;
  horns(P, mix(0.02, mix(TOUCH, 0.3, clack), on));
  P.y += on * (0.3 * ha - 0.18) * calm;
  P.rx -= on * (0.17 + 0.07 * sin(w)) * calm;
  P.rz += on * 0.1 * sin(t * 5.3) * calm;
  P.k = 0.1 + 0.1 * on * sin(w);
  cases(P, on * (0.05 + 0.24 * (1 - ha)));
  P.hood += on * 0.16 * (1 - ha);
  P.hx = on * (0.12 - 0.3 * (1 - ha));
  P.hrx -= 0.08 * on;
  F.mood = t > 0.06 && t < 1.62 ? 'haha' : 'smug';
  F.up = 0.5;
  const b = max(0, sin(w / 2)) * on;
  foot(P, 0, 0.2 * b * b, 0.75 * b, 0.45 * b * b, -0.4 * b * b);
  const b2 = max(0, -sin(w / 2)) * on;
  foot(P, 1, 0.2 * b2 * b2, 0.75 * b2, 0.45 * b2 * b2, -0.4 * b2 * b2);
}

// All feet turned round him by `ang`, each as far as its own k says; between 0 and 1 it is in the air.
const plant = (P, i, ang, k, lift = 0.45) => {
  const x = STANCE[0] * LEGS[i][1],
    z = STANCE[1][i < 2 ? 0 : 1] - BODY[2],
    a = ang * k,
    c = cos(a),
    s = sin(a),
    n = (k * 2) % 1;
  P['x' + i] = x * c + z * s - x;
  P['z' + i] = -x * s + z * c - z;
  P['y' + i] = lift * max(0, hop(n)) ** 0.5;
  P['w' + i] = a;
};
const SHOW = -1.05; // how far he turns his side to you
// 0.3: he turns his side to you: the fans! They can lift him. Exactly one foot. 4.7: he wipes his feet, squats and shows his horns.
export function fidget({ P }, t) {
  if (t > 0.3 && t < 4.55) blows(P, t);
  else if (t > 4.7 && t < 8.3) challenges(P, t);
}
function blows(P, t) {
  const { t: now, F, calm } = P,
    o = beat(t, 0.95, 1.18, 3.4, 3.56),
    rise = tween(t, 1.15, 1.5) * (1 - tween(t, 3.2, 3.45)),
    back = beat(t, 1.16, 1.3, 1.5, 1.62),
    cough = beat(t, 1.44, 1.48, 1.56, 1.72),
    squat = beat(t, 1.66, 1.88, 1.94, 2.16),
    sp = tween(t, 1.25, 2.1) * (1 - tween(t, 3.05, 3.5)) * (1 - 0.8 * cough),
    str = tween(t, 1.96, 2.42) * (1 - fall(t, 3.2, 3.34)),
    one = beat(t, 2.35, 2.6, 3.12, 3.3),
    l = max(0, t - 3.34),
    r = t > 3.34 ? exp(-l * 6) * tween(l, 0, 0.06) : 0;
  const turned = (d) =>
    (tween(t, 0.35 + d, 0.53 + d) + tween(t, 0.65 + d, 0.83 + d)) / 2 -
    (tween(t, 3.6 + d, 3.78 + d) + tween(t, 3.9 + d, 4.08 + d)) / 2;
  for (let i = 0; i < 4; i++) plant(P, i, SHOW, turned(PAIR[i] * 0.15));
  const tn = (turned(0) + turned(0.15)) / 2;
  P.ry += SHOW * tn;
  P.hry += 0.5 * tn;
  cases(P, 1.5 * o + 0.04 * sin(now * 47) * sp * calm);
  P.rise = rise;
  P.fan = 52 * sp;
  P.y += 0.85 * str - 0.6 * r * cos(l * 18);
  P.shake = 0.7 * str;
  P.rx += 0.06 * o - 0.1 * str;
  P.k += 0.35 * str;
  horns(P, 0.02 + 0.22 * str + 0.2 * r);
  P.hood += 0.4 * r;
  P.hry += 0.3 * back;
  P.hrz += 0.2 * back;
  P.hx += 0.2 * back;
  P.rz += 0.07 * back;
  if (t > 1.46) coughs(P, t);
  P.y -= 0.6 * squat;
  P.rx += 0.07 * squat;
  P.k += 0.3 * squat;
  P.hx -= 0.3 * squat;
  P.y0 += 1.5 * one;
  P.p0 = (-0.45 + 0.25 * sin(now * 20)) * one;
  P.rz += 0.17 * one;
  P.hrz -= 0.14 * one;
  P.hrx -= 0.1 * str;
  F.mood =
    t < 1.46 ? 'smug' : t < 1.68 ? 'shock' : t < 2.45 ? 'grit' : t < 3.22 ? 'manic' : t < 3.7 ? 'shock' : 'dazed';
  F.look = one > 0.3 ? 0.9 : 0.7 * tn + 0.3 * back;
  F.up = one > 0.3 ? -0.8 : 0.4 * str + 0.8 * back;
  F.brow = t > 3.3 ? 1 : 0;
  if (t > 4.0) {
    const s = beat(t, 4.0, 4.15, 4.35, 4.55);
    P.hrz -= 0.14 * s;
    F.look = 0.7 * s;
    P.y -= 0.25 * s;
  }
}
// The fans cough: soot, and it shakes him.
function coughs(P, t) {
  const c = exp(-(t - 1.46) * 9) * tween(t, 1.46, 1.49),
    w = cos((t - 1.46) * 34);
  P.y += 0.22 * c * w;
  P.cL -= 0.55 * c;
  P.cR -= 0.4 * c * w;
  P.rx += 0.1 * c * w;
  P.hood += 0.35 * c * abs(w);
}
// Like a bull: the left boot is lifted, digs its toe in and throws the dirt back, twice; the right one does it once, long and hard.
function challenges(P, t) {
  scrapeFoot(
    P,
    t,
    0,
    1,
    4.75,
    [
      [4.75, 5.0, 0.7, -0.7, 0.85],
      [5.25, 5.5, 0.8, -0.6, 1.0],
    ],
    5.86,
  );
  scrapeFoot(P, t, 1, -1, 5.82, [[5.82, 6.24, 1.1, -1.25, 1.5]], 6.86);
  postures(P, t);
}
function scrapeFoot(P, t, i, sd, a, list, end) {
  const { F } = P,
    o = beat(t, a, a + 0.16, end - 0.2, end);
  if (o <= 0) return;
  let z = 0,
    y = 0,
    dig = 0,
    kick = 0;
  for (const [u0, u1, z0, z1, hi] of list) {
    const k = clamp01((t - u0) / (u1 - u0)),
      b = clamp01((t - u1 - 0.1) / (0.06 + 0.05 * (z0 - z1)));
    if (t < u0) break;
    z = mix(mix(z, z0, ease(k)), z1, ease(b));
    y = 0.05 + hi * hop(k) ** 0.8;
    dig = tween(k, 0.6, 1) * (1 - tween(t, u1 + 0.1, u1 + 0.24));
    {
      const q = (t - u1 - 0.1) / (0.06 + 0.05 * (z0 - z1));
      kick = max(kick, tween(q, 0, 0.8) * (1 - tween(q, 0.85, 1.75)) * (z0 - z1));
    }
  } // the boot comes down again without a snap
  const back = tween(t, end - 0.2, end);
  foot(
    P,
    i,
    0.1 * o,
    back > 0 ? 0.05 * (1 - back) + 0.4 * hop(back) : y,
    z * (1 - back),
    (0.42 * dig - 0.25 * kick) * (1 - back),
  );
  P.rz += sd * 0.15 * o;
  P.x -= sd * 0.4 * o;
  P.hrz -= sd * 0.16 * o;
  P.rx += 0.06 * o + 0.09 * dig;
  P.z += 0.34 * dig * o - 0.12 * kick;
  P.y -= 0.16 * dig * o;
  P.k += (0.3 + 0.3 * dig) * o;
  F.mood = kick > 0.1 ? 'bellow' : 'angry';
  F.look = sd * 0.7;
  F.up = -0.8;
}
// Feet wide, deep squat, chest up, horns thrown open; pumped twice, then the wink.
function postures(P, t) {
  const { F } = P,
    q = beat(t, 6.85, 7.05, 7.95, 8.25),
    pump = t > 7.1 && t < 7.7 ? abs(sin(((t - 7.1) / 0.6) * 2 * PI)) : 0;
  P.y -= 0.75 * q - 0.22 * pump;
  P.rx -= 0.3 * q;
  P.ry -= 0.3 * q;
  P.hry += 0.2 * q;
  P.hood -= 0.1 * q;
  horns(P, P.qL + (0.62 - 0.42 * pump) * q);
  P.k += (0.05 + 0.2 * pump) * q;
  cases(P, 0.14 * q * pump);
  for (let i = 0; i < 4; i++)
    if (t > 6.85)
      step(
        P,
        i,
        tween(t, 6.85 + (i % 2) * 0.12, 7.02 + (i % 2) * 0.12) - tween(t, 7.96 + (i % 2) * 0.12, 8.12 + (i % 2) * 0.12),
        0.45,
        i < 2 ? 0.3 : -0.2,
      );
  if (q > 0.3) {
    F.mood = t < 7.72 ? 'bellow' : 'wink';
    F.look = F.up = 0;
  }
  P.hrz += 0.14 * beat(t, 7.72, 7.8, 7.95, 8.1);
}
// He sleeps under his hood.
export function sleep({ P }) {
  const br = sin(2.1 * P.t);
  P.y = -0.95 + 0.05 * br;
  P.hood = 0.75;
  P.k = 1.0;
  P.hrx = 0.12;
  P.F.mood = 'sleepy';
  cases(P, 0.05 + 0.04 * br);
}
