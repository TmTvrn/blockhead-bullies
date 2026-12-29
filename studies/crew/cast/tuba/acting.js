// How Tuba moves. He is a soloist: heels together, eyes half shut, and he lets everybody wait for his note.
// Everything he does is air: `c0`/`c1` say how full his right and left cheek are (0 slack, 1 full, more hurts), `nb` how far the bell is tipped on its
// hinge (0 level, below 0 up and back). The bell is on its neck or free (`F.bell`: a place, and how it lies); so is the cork. Nothing goes into the floor.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { STAND, PLATE, HIP, ANKLE, ROD, FEET, CHEEK, COUPLE, AXIS, THROAT, LONG, SEAT } from './model.js';
import { stand, soleOf, track, spring, run, hulls, lowest, burst } from './feet.js';
import { weld } from '../../kit/weld.js';
const { floor, round, hypot, exp } = Math,
  U = 1 / SCALE,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  REST = -0.22,
  SIT = -1.24;
export const CARD = {
  name: 'Tuba',
  line: 'A soloist who warms up for ever, for one gigantic note.',
  weapon: 'Fills both cheeks and lets go one note that blows everything over, himself first',
  tool: 'The note throws him on his seat. While he sits there, hit the brass nut behind his head: the bell comes off',
  helps: 'Blows softly on days without wind and keeps the kites of the little ones up',
  size: [1.9, 3.3, 14],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'One big note!': [
    ['notice', 0.7],
    ['wind', 3],
    ['strike', 1.2],
    ['recover', 3.6],
  ],
  Hiccups: [
    ['notice', 0.5],
    ['wind', 0.9, { mode: 'hic' }],
    ['strike', 1.9, { mode: 'hic' }],
    ['recover', 1.8, { mode: 'hic' }],
  ],
  Walk: [['idle', 3, { move: 1 }]],
  Fidget: [['idle', 9, { calm: true }]],
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.75]],
  Panic: [['panic', 1.8]],
  Fume: [['fume', 0.95]],
  Punched: [['ouch', 0.5, { hit: 1 }]],
  Dizzy: [['stun', 1.9, { hit: 1 }]],
  Disarmed: [...act('disarmed', 5.4), ...act('surrender', 4)],
  Surrender: act('surrender', 4),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  'Knocked out': [['die', 3.2]],
};
const CYCLE = 1.0,
  STANDS = 0.54,
  WALK = 0.85 * U,
  BURST = 1.42 / 3.2,
  TOOTS = [0.36, 0.54, 0.66, 0.98, 1.08, 2.4, 2.52],
  HOMEWARD = (p) => {
    const s = p * 3.6;
    return s < 2.6 ? s / 4 : 0.65 + (0.35 * (s - 2.6)) / 1.0;
  },
  BACK = -0.9,
  ASIDE = -0.85,
  LIES = 1.85;
const SOLE = soleOf(FEET),
  BOX = [-1.56, 1.56]
    .flatMap((x) => [-1.3, 1.3].flatMap((y) => [-1.0, 1.18].map((z) => V(x, y, z))))
    .concat(
      [-1, 1].flatMap((s) =>
        [0, 1, 2, 3, 4, 5].map((k) =>
          V(s * HIP[0] + 0.38 * cos((k * PI) / 3), HIP[1] - 0.22, 0.38 * sin((k * PI) / 3)),
        ),
      ),
      [V(0, -0.35, -2.05), V(0.3, -0.7, -1.7), V(-0.3, -0.7, -1.7), V(0.5, -0.95, -1.6), V(-0.5, -0.95, -1.6)],
    );

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 });
  me.tip = J.bell;
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    fx: null,
    fz: null,
    nb: REST,
    by: 0,
    c0: 0.12,
    c1: 0.12,
    key: 0,
    shake: 0,
    pop: 0,
    off: 0,
    kites: 0,
    k0: 0,
    k1: 0,
    boom: -1,
    plate: 0,
    crack: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    p0: 0,
    w0: 0.2,
    h0: 0,
    x1: 0,
    y1: 0,
    z1: 0,
    p1: 0,
    w1: 0.2,
    h1: 0,
  });
  let P = fresh(),
    F = { waves: [] },
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    winks = 0,
    last = { k: '', p: 0 },
    wound = 0;
  const G = {
    rx: spring(12, 0.18, 0.3, 0.3),
    rz: spring(12, 0.18, 0.3, 0.3),
    y: spring(18, 0.24, 0.25, 0.25),
    nb: spring(8, 0.13, 0.4, 0.55),
    by: spring(9, 0.13, 0.3, 0.4),
    c0: spring(24, 0.13, 0.25, 0.3),
    c1: spring(22, 0.13, 0.25, 0.3),
    key: spring(40, 0.16, 0.8, 0.8),
    plate: spring(70, 0.1, 0, 0.06),
  };
  const go = (p, list) => track(P, p, list),
    put = (i, o) => {
      for (const n in o) P[n + i] = o[n];
    },
    both = (o) => (put(0, o), put(1, o)),
    cheeks = (c, k = 1) => {
      P.c0 = mix(P.c0, c, k);
      P.c1 = mix(P.c1, c, k);
    },
    hopTo = (p, a, b, y = 0.25) => {
      if (p > a && p < b) both({ y: y * sin((PI * (p - a)) / (b - a)) });
    };
  // A ring of sound. age 0..1; len how far it flies; r how wide it gets. at 'neck' it comes out of the open pipe.
  const ring = (age, len, r, at = 'bell') => {
    if (age > 0 && age < 1) F.waves.push({ age, len, r, at });
  };
  function steps(way, k = 1, a = 0.55) {
    for (let i = 0; i < 2; i++) {
      const u = (((way / ((2 * a) / STANDS) + i / 2) % 1) + 1) % 1;
      if (u < STANDS) {
        P['z' + i] = k * a * (1 - (2 * u) / STANDS);
        P['y' + i] = P['p' + i] = 0;
      } else {
        const s = (u - STANDS) / (1 - STANDS);
        P['z' + i] = -k * a * cos(PI * s);
        P['y' + i] = 0.34 * k * sin(PI * s);
        P['p' + i] = 0.4 * k * sin(TAU * s);
      }
    }
  }

  // Left, right, oom, pah. Knees high, a cheek for every boot; the bell nods one beat late.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      k = min(1, m * 1.4),
      a = min(0.8, (v * CYCLE * STANDS) / 2),
      u = (((t / CYCLE) % 1) + 1) % 1;
    for (let i = 0; i < 2; i++) {
      const w = (u + i / 2) % 1;
      if (w < STANDS) {
        put(i, { z: a * (1 - (2 * w) / STANDS) * k });
      } else {
        const s = (w - STANDS) / (1 - STANDS);
        put(i, { z: -a * cos(PI * s) * k, y: 0.6 * k * sin(PI * s) ** 0.8, p: -0.35 * k * sin(PI * s) });
      }
      P['c' + i] = 0.12 + 0.6 * k * max(0, sin(TAU * (w + 0.05))) ** 2;
    }
    const q = (u - STANDS / 2) * TAU;
    P.x = -0.14 * k * cos(q);
    P.rz = 0.09 * k * cos(q - 0.2);
    P.y = 0.12 * k * abs(cos(q));
    P.rx = -0.09 * k;
    P.nb = REST - 0.13 * k * cos(2 * q - 1.6);
    P.by = 0.1 * k * cos(q - 1.4);
  }

  function aim({
    time: t = 0,
    phase: k = 'idle',
    p = 0,
    move: m = 0,
    flash = 0,
    mode = '',
    yaw = 0,
    reduce = false,
    extra,
  }) {
    P = fresh();
    extra = extra ?? {};
    const calm = reduce ? 0.35 : 1;
    F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0, flinch: 0, k: 1, waves: [], bell: null, cork: null };
    P.t = t;
    P.calm = calm;
    P.dizzy = 0;
    // At rest he keeps his cheeks warm.
    const b = sin(t * 2.1);
    P.y = 0.03 * b * calm;
    P.rx = -0.05;
    P.nb = REST + 0.035 * sin(t * 2.1 - 0.8) * calm;
    P.c0 = 0.14 + 0.09 * max(0, b);
    P.c1 = 0.14 + 0.09 * max(0, sin(t * 2.1 + 0.3));
    if (k === 'idle') walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 9.5);
    if (f.mood && !['held', 'thrown'].includes(k)) emote(t, k, p, f, calm);
    const hic = mode === 'hic';
    if (k === 'wind') (hic ? gulp : warm)(t, p, calm);
    else if (k === 'strike') (hic ? hiccup : note)(t, p, calm);
    else if (k === 'recover') (hic ? rise : seat)(t, p, calm);
    else if (k === 'stun') dizzy(t, p, calm);
    else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? nod)(t, p, calm);
    else if (k === 'die') swell(t, p, calm);
    else if (k === 'sleep') {
      const s = 0.5 + 0.5 * sin(t * 1.7);
      P.y = SIT;
      both({ z: 1.4, p: -0.95, x: 0.1 });
      P.nb = 0.05;
      cheeks(0.1 + 0.6 * s);
      ring((t * 0.27) % 1, 1.2, 0.5);
      F.mood = 'sleepy';
    } else if (k === 'held') {
      P.y = 1.1;
      P.rz = 0.2 * sin(t * 5);
      both({ h: 1 });
      for (const i of [0, 1]) P['p' + i] = 0.8 * sin(t * 15 + i * PI);
      cheeks(0.5 + 0.5 * sin(t * 7));
      F.mood = f.mood;
    } else if (k === 'thrown') {
      P.y = 1.2;
      P.rx = t * 7;
      both({ h: 1 });
      cheeks(1);
      F.mood = 'shock';
    } else if (k === 'idle' && extra.calm) fidget(t, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle') P.rx -= 0.16 * clamp01(flash);
  }

  // ---- one big note. Breath; not good enough; a small wrong toot that he did not play; and then all the air there is.
  function warm(t, p, calm) {
    const one = ease(p / 0.12),
      pfft = clamp01((p - 0.27) / 0.05),
      sip = (a) => ease((p - a) / 0.07);
    const c =
      p < 0.27
        ? 0.12 + 0.6 * one
        : p < 0.42
          ? mix(0.72, 0.05, 1 - (1 - pfft) ** 2)
          : 0.05 + 0.32 * sip(0.44) + 0.32 * sip(0.55) + 0.36 * sip(0.66) + 0.2 * ease((p - 0.8) / 0.2);
    cheeks(c);
    const pull = beat(p, 0.43, 0.46, 0.48, 0.52) + beat(p, 0.54, 0.57, 0.59, 0.63) + beat(p, 0.65, 0.68, 0.7, 0.75),
      hold = ease((p - 0.76) / 0.08),
      aimed = ease((p - 0.9) / 0.08);
    ring(clamp01((p - 0.27) / 0.12), 1.6, 0.6);
    P.fx = P.fz = 0;
    go(p, [
      [0.12, { rx: -0.2, nb: -0.45, y: 0.12 }],
      [0.26, { rx: -0.2, nb: -0.45, y: 0.12 }],
      [0.3, { rx: 0.06, nb: -0.1, y: -0.12 }],
      [0.38, { rx: 0.0, nb: REST, y: 0 }],
      [0.75, { rx: -0.16, nb: -0.5, y: 0.1 }],
      [0.88, { rx: -0.27, nb: -0.62, y: 0.3, z: -0.1 }],
      [0.97, { rx: 0.1, nb: 0.0, y: 0.26, z: 0.15 }],
    ]);
    P.rx -= 0.13 * pull;
    P.y += 0.1 * pull;
    P.nb -= 0.12 * pull;
    const tip = ease((p - 0.78) / 0.08);
    both({ p: 0.42 * tip });
    P.shake = 0.25 * ease((p - 0.6) / 0.2) + 0.9 * hold;
    P.key = -6 * p;
    const w = ease((p - 0.4) / 0.04);
    put(0, { x: 0.2 * w, w: 0.2 + 0.2 * w });
    put(1, { x: 0.2 * w, w: 0.2 + 0.2 * w });
    hopTo(p, 0.4, 0.44, 0.2);
    F.mood =
      p < 0.12
        ? 'sniff'
        : p < 0.26
          ? 'smug'
          : p < 0.36
            ? 'shock'
            : p < 0.43
              ? 'smug'
              : p < 0.76
                ? pull > 0.5
                  ? 'shock'
                  : 'grit'
                : p < 0.9
                  ? 'stun'
                  : 'angry';
    F.look = p > 0.28 && p < 0.4 ? sin((p - 0.28) * 70) : 0;
    F.glow = 0.6 * hold;
    F.brow = p > 0.43 ? -0.4 : 0;
    void aimed;
    if (pull > 0.5) F.k = 0.5;
  }
  const corkAt = (u, o = V()) => o.set(0.7 * sin(u * 3), 5.7 + 9 * (1 - (1 - u) ** 2), 1.5 + 2 * u); // up, and out of sight
  function note(t, p, calm) {
    Object.assign(P, { rx: 0.1, nb: 0, y: 0.26, z: 0.15 });
    const bl = clamp01(p / 0.3);
    const s = p * 1.2;
    cheeks(
      s < 0.05
        ? mix(1.25, 0.68, s / 0.05)
        : 0.68 * (1 - ease((s - 0.05) / 0.36)) - 0.02 + 0.09 * sin(s * 105) * beat(s, 0.05, 0.08, 0.3, 0.42),
    ); // one kick, and the rest flutters out put(0, { x: 0.2, w: 0.4 }); put(1, { x: 0.2, w: 0.4 });
    go(p, [
      [0.035, { rx: -0.08, nb: 0.1 }, 'out'],
      [0.375, { z: BACK, rx: -0.27, y: -0.08 }, 'out'],
      [0.42, { rx: -0.33, nb: -0.1 }, 'lin'],
      [0.58, { rx: -0.78, y: SIT, nb: -2.05, z: BACK - 0.3 }, 'in'],
      [0.72, { rx: -0.8 }, 'out'],
      [0.9, { rx: -0.16 }],
      [1, { rx: -0.2, nb: -1.75 }],
    ]);
    P.fz = P.z + 0.1;
    const heel = beat(p, 0.02, 0.08, 0.4, 0.5),
      sit = ease((p - 0.44) / 0.12);
    both({ p: -0.36 * heel - 0.95 * sit, z: 0.45 * heel + 1.4 * sit, h: 0.6 * beat(p, 0.46, 0.54, 0.6, 0.72) });
    P.shake = 1.2 * (1 - ease((p - 0.3) / 0.15));
    P.by = 0.04 * sin(t * 90) * (1 - bl);
    P.nb += 0.09 * sin(s * 88) * exp(-6 * s) * (1 - ease((s - 0.35) / 0.1)) * calm; // the bell rings
    for (const [a, r] of [
      [0.0, 4.4],
      [0.1, 5.2],
      [0.2, 4.6],
    ])
      ring((p - a) / 0.44, 7.4, r);
    P.by += 0;
    {
      const honk = beat(p, 0.0, 0.03, 0.24, 0.4);
      P.z += 0.55 * honk;
      P.y += 0.12 * honk * abs(sin(s * 40));
    }
    /* the note throws him forward before it throws him back */ const u = clamp01(p / 0.55);
    F.cork =
      u < 1 ? { at: corkAt(u), roll: 14 * u, k: ease(u / 0.12) } : { at: V(0, 30, 0), roll: 0, k: 1, gone: true };
    F.mood = p < 0.34 ? 'bellow' : p < 0.56 ? 'shock' : p < 0.85 ? 'stun' : 'dazed';
    F.glow = 1 - p * 2;
    if (p < 0.42) F.brow = -0.5;
  }
  // He sits there, the bell hangs down his back, and that nut is right in front of whoever stands behind him. Plop: the cork comes home.
  function seat(t, p, calm) {
    p = HOMEWARD(p);
    const glance = beat(p, 0.7, 0.74, 0.82, 0.87),
      nodded = beat(p, 0.86, 0.9, 0.91, 0.96);
    Object.assign(P, { y: SIT, rx: -0.2, nb: -1.75, z: BACK - 0.3 });
    const plop = 0.36,
      up = ease((p - 0.5) / 0.08),
      hicc = beat(p, plop + 0.03, plop + 0.05, plop + 0.06, plop + 0.12),
      back = clamp01((p - 0.7) / 0.24);
    go(p, [
      [0.3, { rx: -0.14 }],
      [plop, { rx: -0.14, nb: -1.62 }],
      [plop + 0.015, { nb: -1.95 }, 'out'],
      [0.45, { nb: -1.7 }],
      [0.5, { rx: 0.15 }],
      [0.58, { y: 0, rx: 0.05 }],
      [0.6, { nb: -1.6 }],
      [0.68, { nb: 0.12, rx: 0.14 }, 'in'],
      [0.73, { nb: -0.3, rx: -0.05 }],
      [0.8, { nb: REST }],
    ]);
    if (p >= 0.7) P.z = (BACK - 0.3) * (1 - back);
    P.fz = P.z + 0.1 * (1 - ease((p - 0.7) / 0.1));
    both({ z: 1.4 * (1 - up), p: -0.95 * (1 - up), y: 0.3 * sin(PI * up), x: 0.2 * (1 - up) });
    if (p > 0.7) steps(P.z, beat(p, 0.7, 0.72, 0.92, 0.97), 0.5);
    cheeks(0.02 + 0.9 * hicc);
    P.y += 0.2 * hicc;
    if (p > 0.6) cheeks(0.14);
    ring((p - plop - 0.05) / 0.09, 1.4, 0.7);
    if (p < plop) {
      const u = clamp01((p - 0.27) / (plop - 0.27));
      F.cork = { fall: 9 * (1 - u * u), roll: 8 * u, gone: u <= 0, k: 1 };
    }
    P.dizzy = 1 - ease((p - 0.24) / 0.06);
    P.rz = 0.08 * sin(t * 5) * P.dizzy;
    F.mood =
      p < 0.28
        ? 'dazed'
        : p < plop
          ? 'blink'
          : p < plop + 0.09
            ? 'shock'
            : p < 0.6
              ? 'sniff'
              : p < 0.76
                ? 'grit'
                : 'smug';
    F.look = sin(t * 5) * P.dizzy;
    F.up = p > 0.28 && p < plop ? 1 : 0;
    if (p > 0.29 && p < plop) F.mood = 'idle';
    if (p > 0.6) {
      F.up = max(F.up, glance);
      P.rx += -0.1 * glance + 0.17 * nodded;
      if (p > 0.72 && p < 0.86) F.mood = 'blink';
      if (glance > 0.3) F.mood = 'sniff';
    } // is it still on? It is.
  }

  // ---- hiccups: he swallows air, and every hiccup is a note that kicks him off his boots. The third goes off with the bell over his back.
  function gulp(t, p, calm) {
    cheeks(0.12 + 0.95 * ease((p - 0.1) / 0.5));
    go(p, [
      [0.3, { rx: -0.2, nb: -0.5, y: 0.1 }],
      [0.6, { rx: -0.2 }],
      [0.8, { rx: 0.14, y: -0.3, nb: -0.05 }],
      [1, { y: -0.4 }],
    ]);
    P.shake = 0.5 * p;
    F.mood = p < 0.5 ? 'sniff' : p < 0.75 ? 'shock' : 'stun';
    F.brow = 0.6;
    P.fx = P.fz = 0;
  }
  const HICS = [0.03, 0.29, 0.56];
  function hiccup(t, p, calm) {
    Object.assign(P, { rx: 0.14, y: -0.4, nb: -0.05 });
    P.fx = null;
    let i = 0;
    while (i < 2 && p >= HICS[i + 1]) i++;
    const u = clamp01((p - HICS[i]) / 0.2),
      hop = 4 * u * (1 - u),
      z = [
        [0, -0.75],
        [-0.75, -1.4],
        [-1.4, 0.5],
      ][i],
      x = [
        [0, 0.5],
        [0.5, -0.4],
        [-0.4, 0],
      ][i],
      on = p >= HICS[0] ? 1 : 0;
    P.z = on * mix(z[0], z[1], u);
    P.x = on * mix(x[0], x[1], u);
    P.y =
      mix(-0.4, -0.1, on) +
      on * (i === 2 ? 1.0 : 0.85) * hop -
      0.35 * beat(u, 0.86, 0.95, 0.97, 1.01) * (1 - (i === 2 ? 1 : 0));
    both({ h: 0, y: on * 0.8 * hop, p: on * (i === 2 ? 0.6 : -0.35) * hop, x: 0.12 });
    P.ry = on * [0.0, -0.3, 0.25][i] * hop;
    P.rx = i === 2 ? 0.14 + 0.5 * u : 0.14 - 0.4 * hop * on;
    const load = i < 2 ? ease((p - HICS[i] - 0.13) / 0.11) : 0;
    cheeks(
      on ? (i < 2 ? 0.95 * (1 - ease(u / 0.3)) + 1.0 * load * (u > 0.3 ? 1 : 0) : 1.0 * (1 - ease(u / 0.3))) : 1.07,
    );
    P.nb = i === 0 ? -0.05 - 0.5 * hop * on : i === 1 ? -0.05 - 0.5 * hop - 1.95 * ease((p - 0.46) / 0.09) : -2.0;
    if (i === 1 && p > 0.45) P.rx -= 0.25 * ease((p - 0.46) / 0.08);
    HICS.forEach((a) => ring((p - a) / 0.2, 2.6, 1.5));
    // Over the back it is a rocket. He lands on his face, bell and all.
    if (i === 2) {
      const d = clamp01((p - 0.74) / 0.07);
      P.rx = mix(0.14 + 0.5 * u, 1.42, d * d);
      P.y = max(P.y, -9);
      P.y = mix(P.y, -1.4, d);
      P.z = mix(-1.4, 0.4, u) + 0.5 * d;
      P.nb = p < 0.8 ? -2.0 : mix(-2.0, -0.45, ease((p - 0.8) / 0.08));
      both({ h: ease(u / 0.2), y: 0, p: 0.5 * sin(t * 24) * (1 - d) });
      P.shake = beat(p, 0.8, 0.82, 0.83, 0.9);
    }
    F.mood = !on ? 'stun' : i === 2 ? (p < 0.8 ? 'shock' : 'stun') : u < 0.5 ? 'shock' : 'stun';
    F.brow = 0.7;
  }
  function rise(t, p, calm) {
    Object.assign(P, { rx: 1.42, y: -1.4, z: 0.9, nb: -0.45 });
    const u = ease((p - 0.38) / 0.16),
      b = clamp01((p - 0.6) / 0.34);
    go(p, [
      [0.36, { rx: 1.42 }],
      [0.44, { rx: 1.2, y: -0.9 }],
      [0.56, { rx: -0.12, y: 0.05, nb: -0.75 }],
      [0.7, { rx: 0, y: 0, nb: REST }],
    ]);
    P.z = 0.9 * (1 - b);
    both({ h: 1 - u, y: 0.7 * sin(PI * u) });
    for (const i of [0, 1]) P['p' + i] = 0.35 * sin(t * 9 + i * PI) * (1 - u);
    if (p > 0.58) steps(P.z, beat(p, 0.58, 0.61, 0.92, 0.97), 0.4);
    cheeks(0.05 + 0.1 * p);
    const last1 = beat(p, 0.7, 0.72, 0.725, 0.78);
    cheeks(0.7, last1);
    P.y += 0.2 * last1;
    both({ y: max(P.y0, 0.15 * last1) });
    ring((p - 0.72) / 0.16, 1.2, 0.5);
    F.mood = p < 0.35 ? 'stun' : p < 0.6 ? 'grit' : p < 0.7 ? 'smug' : p < 0.8 ? 'shock' : 'smug';
    F.look = p > 0.78 && p < 0.92 ? sin(p * 60) : 0;
  }

  function emote(t, k, p, f, calm) {
    F.mood = f.mood;
    P.rx += f.lean * 0.6;
    P.rz += f.roll;
    P.ry += f.look;
    F.look = f.look;
    if (k === 'laugh') {
      // Oom-pah-pah, one cheek after the other.
      const s = sin(t * 9.5);
      P.c0 = 0.15 + 0.75 * max(0, s);
      P.c1 = 0.15 + 0.75 * max(0, -s);
      P.rz = 0.13 * s;
      P.y = 0.14 * abs(s) - 0.05;
      P.nb = REST - 0.25 * abs(cos(t * 9.5)) - 0.2 * f.back;
      P.by = -0.12 * s;
      put(0, { y: 0.3 * max(0, s) });
      put(1, { y: 0.3 * max(0, -s) });
      P.pop = 0.35 * abs(s);
      const u = ((t * 9.5) / PI) % 1;
      ring(u, 1.1, 0.5);
      F.up = 0.4 * f.back;
    } else if (k === 'notice') {
      // Somebody made a noise, and it was not him.
      go(p, [
        [0.1, { y: 0.2, nb: -0.6 }, 'out'],
        [0.2, { y: 0, nb: -0.05 }],
        [0.34, { by: 0.4, rz: 0.12, ry: 0.2 }],
        [0.6, { by: 0.4, rz: 0.12 }],
        [0.75, { by: 0, rz: 0, ry: 0, nb: REST - 0.1, rx: -0.14 }],
      ]);
      hopTo(p, 0, 0.2, 0.18);
      cheeks(0.35, ease((p - 0.6) / 0.2));
      F.mood = p < 0.24 ? 'shock' : p < 0.6 ? 'angry' : 'sniff';
      F.look = p > 0.24 && p < 0.6 ? 0.6 : 0;
      F.brow = -0.4;
    } else if (k === 'gasp') {
      const up = beat(p, 0.02, 0.2, 0.5, 0.95);
      cheeks(0.12 + 1.0 * up);
      P.y = 0.45 * up;
      both({ p: 0.5 * up, y: 0.12 * up });
      P.nb = REST - 0.45 * up;
      P.rx = -0.14 * up;
      P.pop = -0.25 * up;
      F.up = 0.3 * up;
    } else if (k === 'panic') {
      // The air gets out, and it does not ask him where to go.
      const u = clamp01((p - 0.12) / 0.7),
        on = beat(p, 0.1, 0.16, 0.78, 0.86),
        a = TAU * 2 * u;
      cheeks(p < 0.12 ? 0.12 + 1.1 * ease(p / 0.1) : 1.2 * (1 - u) ** 1.2 + 0.05);
      P.x = 1.5 * sin(a) * on;
      P.z = 1.2 * (cos(a) - 1) * on * 0.8;
      P.y = (1.3 + 0.5 * sin(a * 1.5)) * on;
      P.ry = a * 1.0;
      if (p > 0.82) P.ry = TAU * 2;
      P.rz = -0.35 * on * cos(a * 2);
      P.rx = 0.4 * on;
      both({ h: on });
      for (const i of [0, 1]) P['p' + i] = on * 0.8 * sin(t * 27 + i * PI);
      P.nb = mix(REST, -1.2 + 0.3 * sin(t * 40), on);
      P.shake = on;
      ring((p * 9) % 1, 1.6, 0.6);
      if (on < 0.05) F.waves.length = 0;
      P.y -= 0.4 * beat(p, 0.84, 0.88, 0.9, 0.98);
      F.mood = p < 0.82 ? 'shock' : 'dazed';
      F.look = sin(a);
    } else if (k === 'fume') {
      const up = f.hop * 4;
      P.y = up * 0.4 - 1.3 * max(0, f.squash);
      both({ y: up * 0.4, p: 0.15 * up });
      cheeks(0.35 + 0.55 * up);
      P.nb = REST - 0.3 * up;
      for (const a of [0.31, 0.61, 0.89]) ring((p - a) / 0.2, 1.3, 0.6);
      F.glow = 0.3;
      F.brow = -0.8;
    } else if (k === 'ouch') {
      const hit = beat(p, -0.02, 0.06, 0.15, 1);
      P.z += 0.35 * f.lean;
      P.fx = P.fz = 0;
      P.c0 = 0.14 + 1.0 * beat(p, 0, 0.12, 0.2, 0.5);
      P.c1 = 0.14 + 1.0 * beat(p, 0.2, 0.36, 0.42, 0.8);
      ring((p - 0.05) / 0.5, 1.4, 0.7);
      P.nb = REST - 0.5 * hit;
      F.flinch = -hit;
    } // the blow runs through him from cheek to cheek
  }
  function dizzy(t, p, calm) {
    const on = ease(p / 0.1) * (1 - ease((p - 0.86) / 0.12)),
      a = t * 4.6;
    P.nb = REST - 0.55 * on + 0.4 * sin(a) * on;
    P.by = 0.5 * cos(a) * on;
    P.x = 0.22 * sin(a + 0.6) * on * calm;
    P.fx = P.fz = 0;
    P.rz = -0.13 * sin(a + 0.6) * on;
    P.rx = 0.12 * cos(a + 0.6) * on;
    P.y = -0.12 * on;
    P.c0 = 0.1 + 0.5 * max(0, sin(a)) * on;
    P.c1 = 0.1 + 0.5 * max(0, -sin(a)) * on;
    put(0, { x: 0.25 * on, w: 0.2 - 0.4 * on });
    put(1, { x: 0.25 * on, w: 0.2 - 0.4 * on });
    P.dizzy = on;
    F.mood = p < 0.2 ? 'stun' : 'dazed';
    F.look = sin(a) * on;
    F.up = cos(a) * on;
  }
  function nod(t, p) {
    P.rx = 0.12 * abs(sin(p * PI * 4));
    F.mood = 'smug';
  }

  // Idle: a little concert with a deep bow, too deep for what he carries. Later a sneeze that is all promise.
  function fidget(t, calm) {
    const show = now(t, 9, 3.7, 0.5),
      sneeze = now(t, 9, 3.3, 5);
    if (show >= 0) {
      const play = beat(show, 0, 0.06, 0.42, 0.48),
        q = show * 3.7 * PI * 1.6,
        s = sin(q);
      P.rz = 0.12 * s * play;
      P.x = 0.12 * s * play;
      P.fx = P.fz = 0;
      P.c0 = 0.14 + 0.45 * max(0, s) * play;
      P.c1 = 0.14 + 0.45 * max(0, -s) * play;
      P.by = -0.22 * sin(q - 0.6) * play;
      P.nb = REST - 0.12 * cos(2 * q) * play;
      if (play > 0.5) ring((q / PI) % 1, 1.0, 0.45);
      put(1, { p: -0.35 * max(0, sin(q * 2)) * play });
      go(show, [
        [0.46, { rx: null }],
        [0.52, { rx: -0.16 }],
        [0.6, { rx: 0.62, nb: 0.0 }],
        [0.66, { rx: 0.66 }],
        [0.72, { rx: 1.0, z: 0.45, nb: 0.1, y: 0.15 }, 'in'],
        [0.78, { rx: 0.92 }],
        [0.86, { rx: -0.3, z: -0.1, nb: -0.7, y: 0.05 }],
        [0.93, { rx: 0.05, z: 0, nb: -0.1 }],
        [1, { rx: null, nb: null, y: null }],
      ]);
      const over = beat(show, 0.67, 0.72, 0.78, 0.83);
      for (const i of [0, 1]) {
        P['y' + i] = over * (0.35 + 0.3 * sin(t * 24 + i * PI));
        P['p' + i] += over * 0.7;
        P['z' + i] -= over * 0.5;
      }
      const heel = beat(show, 0.83, 0.86, 0.87, 0.92);
      both({ p: P.p0 - 0.35 * heel });
      F.mood = show < 0.46 ? 'smug' : show < 0.66 ? 'chuckle' : show < 0.8 ? 'shock' : show < 0.9 ? 'stun' : 'sniff';
      if (show > 0.6 && show < 0.67) F.mood = 'smug';
    } else if (sneeze >= 0) {
      const a = [0.08, 0.24, 0.4],
        pull = a.reduce((s, x) => s + beat(sneeze, x, x + 0.07, x + 0.09, x + 0.15), 0),
        hold = beat(sneeze, 0.52, 0.56, 0.68, 0.7),
        pip = clamp01((sneeze - 0.7) / 0.04);
      cheeks(0.12 + 0.35 * pull * (0.6 + sneeze) + 1.0 * hold);
      P.rx = -0.05 - 0.13 * pull - 0.2 * hold;
      P.nb = REST - 0.2 * pull - 0.35 * hold + 0.25 * beat(sneeze, 0.7, 0.72, 0.74, 0.82);
      P.y = 0.08 * pull + 0.2 * hold;
      both({ p: 0.35 * hold });
      P.shake = 0.8 * hold;
      const c = clamp01((sneeze - 0.7) / 0.17);
      P.pop = 1.5 * 4 * c * (1 - c);
      ring(clamp01((sneeze - 0.7) / 0.1), 0.8, 0.4);
      void pip;
      F.mood =
        sneeze < 0.52 ? (pull > 0.4 ? 'shock' : 'sniff') : sneeze < 0.7 ? 'stun' : sneeze < 0.88 ? 'shock' : 'smug';
      F.k = sneeze < 0.52 ? 0.6 : 1;
      F.look = sneeze > 0.75 && sneeze < 0.92 ? sin(sneeze * 45) : 0;
      F.up = sneeze < 0.52 ? 0.5 * pull : 0;
    }
  }

  // ---- the nut is off. The bell goes for a walk round him on its brass lip. He will show them without it. *pip*
  const FRONT = V(0, 0, 3.3);
  function disarmed(t, p, calm) {
    P.off = 1;
    const fly = clamp01(p / 0.11),
      w = clamp01((p - 0.11) / 0.35),
      k = 1 - (1 - w) ** 1.7,
      a = mix(PI + 0.35, ASIDE, k),
      r = mix(3.7, FRONT.z, k),
      air = 4 * fly * (1 - fly);
    const at1 = V(sin(a) * r, 0, cos(a) * r),
      at0 = V(0, STAND + COUPLE[1] + AXIS, COUPLE[2] + 1.2);
    F.bell = {
      at: at0.lerp(at1, fly),
      lift: fly < 1 ? mix(at0.y - 1.9, 0, fly * fly) + 1.2 * air : 0,
      yaw: mix(0, a + PI, ease(fly * 1.5)),
      pitch: -0.5 * fly + 0.9 * sin(fly * PI),
      roll: LIES + ((1 - k) * (PI + 0.35 - ASIDE) * 3.5) / 1.8,
      wob: 0.16 * (1 - ease((p - 0.46) / 0.1)) * (fly >= 1 ? 1 : 0) * sin(p * 160),
    };
    const seen = beat(p, 0.13, 0.18, 0.5, 0.56),
      breath = ease((p - 0.6) / 0.16),
      out = clamp01((p - 0.8) / 0.05);
    P.fx = P.fz = 0;
    P.ry = seen * max(-0.9, min(0.9, (a > PI ? a - TAU : a) * 0.4));
    P.rx = -0.05 + 0.2 * beat(p, 0.0, 0.02, 0.03, 0.09);
    go(p, [
      [0.55, { y: 0 }],
      [0.6, { rx: 0 }],
      [0.76, { rx: -0.26, y: 0.3 }],
      [0.8, { rx: -0.3 }],
      [0.83, { rx: 0.22, y: -0.1 }, 'out'],
      [0.92, { rx: 0.2, y: -0.45 }],
      [1, { rx: 0.12, y: -0.45 }],
    ]);
    cheeks(0.1 + 1.2 * breath - 1.25 * (1 - (1 - out) ** 2));
    const tip = breath * (1 - out);
    both({ p: 0.4 * tip });
    P.shake = 0.9 * tip * ease((p - 0.72) / 0.05);
    ring((p - 0.8) / 0.09, 0.7, 0.28, 'neck');
    F.mood =
      p < 0.06
        ? 'stun'
        : p < 0.5
          ? 'shock'
          : p < 0.6
            ? 'smug'
            : p < 0.7
              ? 'angry'
              : p < 0.8
                ? 'stun'
                : p < 0.86
                  ? 'bellow'
                  : 'shock';
    if (p > 0.81 && p < 0.86) F.mood = 'shock';
    F.k = p > 0.86 ? 0.9 : 1;
    F.look = seen * max(-1, min(1, a > PI ? a - TAU : a));
    F.brow = p > 0.82 ? 1 : p > 0.55 ? -0.6 : 0.5;
    F.up = p > 0.82 ? -0.4 : 0;
  }
  // There is one place where nobody can see him: he puts his face into his own bell. His breath comes out at the other end.
  function surrender(t, p, calm) {
    P.off = 1;
    const hide = ease(p / 0.06),
      peek = beat(p, 0.36, 0.44, 0.55, 0.575),
      out = ease((p - 0.66) / 0.12),
      away = ease((p - 0.76) / 0.16),
      low = ease((p - 0.86) / 0.12),
      inn = hide * (1 - out),
      a = ASIDE - 0.5 * away,
      look = ASIDE * inn,
      r = mix(FRONT.z, 3.5, away);
    F.bell = {
      at: V(sin(a) * r, 0, cos(a) * r),
      lift: 0,
      yaw: a + PI,
      pitch: -0.5,
      roll: LIES + ((a - ASIDE) * 3.4) / 1.8,
      wob: 0.05 * inn * (1 - peek) * sin(t * 30),
    };
    const step = 0.35 * inn,
      go2 = 0.62 * inn - 0.25 * peek;
    P.fx = sin(ASIDE) * step;
    P.fz = cos(ASIDE) * step;
    P.x = sin(ASIDE) * go2;
    P.z = cos(ASIDE) * go2;
    P.ry = look;
    put(0, { w: mix(0.2, -look, inn), z: sin(look) * HIP[0], x: (cos(look) - 1) * HIP[0] });
    put(1, { w: mix(0.2, look, inn), z: -sin(look) * HIP[0], x: (cos(look) - 1) * HIP[0] });
    P.rx = 0.26 * inn - 0.2 * peek + 0.13 * low;
    P.y = -0.45 * inn + 0.95 * peek - 0.4 * low - 0.15 * out * (1 - low);
    P.ry += 0.3 * peek;
    P.shake = 0.25 * inn * (1 - peek);
    hopTo(p, 0, 0.06, 0.2);
    hopTo(p, 0.66, 0.78, 0.25);
    both({ p: 0.4 * peek });
    const s = p * 4,
      puffs = TOOTS.reduce((m, x) => m + beat(s, x - 0.05, x, x + 0.02, x + 0.13), 0),
      held = beat(s, 1.14, 1.24, 1.42, 1.5) + beat(s, 2.6, 2.64, 2.68, 2.74);
    cheeks(0.16 + 0.5 * puffs + 0.42 * held + 0.5 * peek);
    P.y -= 0.1 * puffs - 0.05 * held;
    P.rx += 0.035 * puffs;
    P.rz += 0.024 * sin(t * 63) * puffs * calm;
    F.bell.wob = 0.09 * sin((t - 0.04) * 63) * puffs * calm;
    F.bell.pitch -= 0.03 * puffs;
    F.mood = p < 0.36 || (p > 0.57 && p < 0.65) ? 'stun' : 'shock';
    F.k = p < 0.36 ? 1 : 0.9;
    F.brow = 1;
    F.up = 0.4 * peek;
    F.look = 0.5 * peek * sin(p * 55) - 0.5 * out * (1 - low);
  }
  // Later, on a day without wind. A soft breath for one kite, a soft breath for the other, and two for the lower one.
  function helps(t, p, calm) {
    P.kites = 1;
    const g = (a) => beat(p, a, a + 0.06, a + 0.08, a + 0.17),
      l = g(0.05),
      r = g(0.3),
      r2 = g(0.55);
    P.c0 = 0.15 + 0.7 * beat(p, 0.18, 0.28, 0.3, 0.38) + 0.85 * beat(p, 0.42, 0.53, 0.55, 0.63);
    P.c1 = 0.15 + 0.7 * (beat(p, 0.9, 1.0, 1.02, 1.1) + beat(p, -0.1, 0.0, 0.05, 0.13));
    P.nb = -1.32 + 0.1 * (l + r + r2);
    P.rx = -0.06 + 0.07 * (l + r + r2);
    P.by = -0.12 * l + 0.12 * (r + r2);
    P.k0 = 0.5 * sin(TAU * (p - 0.2));
    P.k1 = -0.35 + 0.5 * sin(TAU * (p - 0.62));
    for (const a of [0.05, 0.31, 0.56]) ring((p - a) / 0.24, 1.6, 1.0);
    P.rz = 0.04 * sin(TAU * p);
    F.mood = p > 0.68 && p < 0.92 ? 'haha' : 'chuckle';
    F.up = 1;
    F.look = 0.4 * sin(TAU * (p + 0.1));
    F.brow = 0.6;
    both({ y: 0 });
  }
  // ---- knocked out: the cork jams. The air has nowhere to go but him. He fills, he floats, he looks down, and pop.
  function swell(t, p, calm) {
    P.boom = p > BURST ? (p - BURST) * 3.2 : -1;
    p = (p / BURST) * 0.68;
    const u = clamp01(p / 0.68),
      c = ease((p - 0.08) / 0.5),
      up = ease((p - 0.26) / 0.4);
    go(p, [
      [0.05, { rx: -0.25 }, 'out'],
      [0.15, { rx: 0 }],
    ]);
    cheeks(0.15 + 1.35 * c);
    P.y = 2.3 * up;
    P.x = 0.35 * sin(p * 17) * up;
    P.rz = 0.2 * sin(p * 17 - 1) * up;
    P.rx += 0.1 * sin(p * 13) * up;
    const h = ease((p - 0.28) / 0.1);
    both({ h });
    for (const i of [0, 1]) P['p' + i] = h * 0.6 * sin(t * 13 + i * PI);
    P.nb = REST - 0.5 * c + 0.12 * sin(t * 30) * c;
    P.shake = c;
    P.pop = 0.3 * c * abs(sin(t * 40));
    P.crack = (p > 0.3) + (p > 0.43) + (p > 0.55);
    P.plate = 0.03 * P.crack;
    P.key = -12 * c;
    F.mood = p < 0.08 ? 'stun' : p < 0.3 ? 'chatter' : p < 0.5 ? 'shock' : 'stun';
    F.up = p > 0.3 && p < 0.5 ? -1 : 0;
    F.glow = 0.5 * u;
    if (P.boom >= 0) F.mood = 'ko';
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    v = V(),
    w = V(),
    M = new T.Matrix4(),
    M2 = new T.Matrix4(),
    ONE = V(1, 1, 1),
    hull = hulls(J),
    keyAt = J.key.position.clone(),
    keyTurn = J.key.rotation.clone(),
    MID = V(0, AXIS, 1.7),
    Z = V(0, 0, 1),
    corkRest = V(0, AXIS, SEAT + 0.15);
  function bellOn() {
    // on its hinge; it stops at the floor, and if it cannot, he goes up
    const body = J.body,
      bell = J.bell;
    let nb = max(-2.1, min(0.3, P.nb + G.nb.x));
    bell.position.set(...COUPLE);
    for (let n = 0; n < 40; n++) {
      bell.quaternion.setFromEuler(e.set(nb, P.by + G.by.x, 0, 'XYZ'));
      q.copy(body.quaternion).multiply(bell.quaternion);
      const y = v.copy(bell.position).applyMatrix4(body.matrix).y;
      if (y > 4.2) return;
      const low = y + lowest(hull('bell'), q, v);
      if (low > -0.004) return;
      if (nb < -0.05 && P.rx < 0.8) nb += 0.05;
      else {
        body.position.y -= low;
        body.updateMatrix();
      }
    }
  }
  function apply() {
    const t = P.t,
      wob = P.shake * P.calm,
      body = J.body,
      boom = P.boom >= 0;
    body.rotation.set(
      P.rx + G.rx.x + 0.012 * wob * sin(t * 97),
      P.ry + 0.01 * wob * sin(t * 71),
      P.rz + G.rz.x + 0.012 * wob * sin(t * 83),
      'YXZ',
    );
    let deep = 9;
    for (const c of BOX) deep = min(deep, v.copy(c).applyQuaternion(body.quaternion).y);
    J.key.position.copy(keyAt);
    J.key.rotation.set(keyTurn.x, keyTurn.y, P.key + wound + G.key.x);
    J.plate.position.set(PLATE[0], PLATE[1], PLATE[2] + max(0, G.plate.x) + P.plate);
    J.plate.rotation.set(-0.5 * G.plate.x + P.plate, 0, 0.8 * P.plate);
    for (const part of ['key', 'plate']) {
      const j = J[part];
      q.copy(body.quaternion).multiply(j.quaternion);
      deep = min(deep, v.copy(j.position).applyQuaternion(body.quaternion).y + lowest(hull(part), q, w));
    }
    const full = [0, 1].map((i) => max(0, P['c' + i] + G['c' + i].x)),
      R = full.map((c) => 0.6 + 0.62 * min(1.6, c)),
      side = full.map((c, i) => (i ? 1 : -1) * (CHEEK[0] + 0.02 + 0.42 * min(1.6, c)));
    for (const i of [0, 1])
      deep = min(deep, v.set(side[i], CHEEK[1], CHEEK[2]).applyQuaternion(body.quaternion).y - R[i]);
    body.position.set(P.x, max(STAND + P.y + G.y.x, 0.01 - deep), P.z);
    body.updateMatrix();

    ['R', 'L'].forEach((n, i) => {
      const c = J['cheek' + n];
      c.position.set(side[i], CHEEK[1], CHEEK[2]);
      c.scale.set(R[i] * (0.8 + 0.2 * min(1, full[i])), R[i], R[i]);
      c.visible = !boom;
    });
    const bell = J.bell,
      cork = J.cork,
      f = F.bell;
    if (f) {
      q.setFromEuler(e.set(f.pitch + (f.wob ?? 0), f.yaw, 0, 'YXZ')).multiply(q2.setFromAxisAngle(Z, f.roll));
      w.copy(MID).applyQuaternion(q);
      w.set(f.at.x - w.x, 0, f.at.z - w.z);
      w.y = -lowest(hull('bell'), q, v) + max(0, f.lift);
      M.copy(body.matrix)
        .invert()
        .multiply(M2.compose(w, q, ONE))
        .decompose(bell.position, bell.quaternion, v);
    } else bellOn();
    stand({ J, P, hip: HIP, ankle: ANKLE, rod: ROD, sole: SOLE });
    bell.updateMatrix();
    M.multiplyMatrices(body.matrix, bell.matrix); // the bell in his space on the floor
    cork.position.copy(corkRest);
    cork.position.z += P.pop;
    cork.quaternion.identity();
    cork.visible = !F.cork?.gone;
    if (F.cork && !F.cork.gone) {
      const c = F.cork;
      q.setFromEuler(e.set(c.roll, c.roll * 0.6, 0));
      w.copy(corkRest).applyMatrix4(M);
      if (c.fall !== undefined) w.y += c.fall;
      else w.lerp(c.at, c.k);
      w.y = max(w.y, 0.45);
      M2.copy(M).invert();
      cork.position.copy(w).applyMatrix4(M2);
      cork.quaternion.copy(q);
    }
    me.waves.forEach((mesh, i) => {
      const o = F.waves[i],
        j = J['wave' + i];
      mesh.visible = !!o && !boom;
      if (!o) {
        if (!Number.isFinite(j.position.x + j.quaternion.x + j.scale.x)) {
          j.position.set(0, 0, 0);
          j.quaternion.identity();
          j.scale.set(1, 1, 1);
        }
        return;
      }
      if (o.at === 'neck') {
        v.set(0, COUPLE[1] + 0.15, COUPLE[2]).applyMatrix4(body.matrix);
        w.set(0, 1, 0).applyQuaternion(body.quaternion);
      } else {
        v.set(0, AXIS, THROAT + LONG + 0.1).applyMatrix4(M);
        w.set(0, 0, 1).transformDirection(M);
      }
      const d = 1 - (1 - o.age) ** 1.6;
      j.position.copy(v).addScaledVector(w, o.len * d);
      j.quaternion.setFromUnitVectors(Z, w);
      const s = 0.25 + o.r * d;
      j.scale.set(s, s, s);
      const low = j.position.y - s * hypot(w.x, w.z) ** 0 * Math.sqrt(max(0, 1 - w.y * w.y));
      if (low < 0.05) j.position.y += 0.05 - low;
      mesh.material.opacity = 0.9 * (1 - o.age) ** 1.2;
    });
    me.kites.forEach((mesh, i) => {
      mesh.visible = P.kites > 0;
      J['kite' + i].position.set(i ? -1.5 : 1.3, (i ? 9.3 : 10) + P['k' + i], -2.2 + 0.2 * i);
      J['kite' + i].rotation.set(
        0.35 + 0.15 * sin(t * 2 + i),
        0.3 * sin(t * 1.3 + 2 * i),
        (i ? 0.2 : -0.2) + 0.16 * sin(t * 2.6 + i),
      );
    });
    if (boom) heap(P.boom);
    live.dizzy = P.dizzy ?? 0;
    const face = me.face;
    face.express(F.mood, F.k);
    face.look(max(-1, min(1, F.look)), F.up);
    face.brow = F.brow;
    face.glow = max(0, F.glow);
    face.flinch = F.flinch;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  const PIECES = {
    body: [-0.8, 3, -0.8, 3],
    plate: [1.4, 6, 5, 6],
    key: [-4, 7, -4, 8],
    bootL: [3.6, 5, 3.4, 6],
    bootR: [-3.6, 6, 3.8, 6],
    legL: [2, 8, -2, 7],
    legR: [-2.5, 8, -2, 7],
  };

  // The bell comes down on its lip, rolls half a circle round its own neck and lies. The cork is still up there; it comes last: tock, on top of the heap.
  const DOWN = 0.9,
    ROLL = 0.62,
    TOCK = 1.53,
    NECK = V(2.5, 0, 0.6),
    bq = new T.Quaternion(),
    bp = V(),
    cq = new T.Quaternion(),
    cp = V(),
    aim2 = new T.Quaternion();
  function heap(a) {
    J.bell.updateMatrix();
    M.multiplyMatrices(J.body.matrix, J.bell.matrix).decompose(bp, bq, v);
    J.cork.updateMatrix();
    M2.multiplyMatrices(M, J.cork.matrix).decompose(cp, cq, v);
    burst(J, PIECES, a, hull);
    J.body.updateMatrix();
    M2.copy(J.body.matrix).invert();
    const k = clamp01((a - DOWN) / ROLL),
      yaw = PI * (1 - (1 - k) ** 2) + 0.12 * sin(PI * clamp01((a - DOWN - ROLL) / 0.16)),
      sway = 0.12 * sin(k * 17) * (1 - k);
    q.setFromEuler(e.set(-0.5 + sway, yaw, 0, 'YXZ')).multiply(aim2.setFromAxisAngle(Z, 0.6 - 1.3 * yaw));
    w.copy(MID).applyQuaternion(q);
    const x = NECK.x + 1.5 * sin(yaw),
      z = NECK.z + 1.5 * cos(yaw),
      rest = -lowest(hull('bell'), q, v);
    if (a < DOWN) {
      const u = a / DOWN,
        h0 = bp.y + lowest(hull('bell'), bq, v),
        sp = 13 * DOWN - h0 / DOWN;
      aim2.copy(q);
      q.copy(bq).slerp(aim2, ease(u));
      const h = max(0, h0 + sp * a - 13 * a * a);
      w.set(mix(bp.x, x - w.x, u), h - lowest(hull('bell'), q, v), mix(bp.z, z - w.z, u));
    } else w.set(x - w.x, rest + 0.25 * max(0, sin((PI * (a - DOWN)) / 0.17)) * (a - DOWN < 0.17 ? 1 : 0), z - w.z);
    M2.multiply(M.compose(w, q, ONE)).decompose(J.bell.position, J.bell.quaternion, v);
    J.bell.updateMatrix();
    // How high the heap is where the cork will land.
    let top = 0;
    for (const p of hull('body')) top = max(top, v.copy(p).applyMatrix4(J.body.matrix).y);
    const b = J.body.position,
      u = min(1, a / TOCK),
      y =
        u < 1
          ? mix(cp.y, top + 0.24, u) + 9 * a * (TOCK - a) * 1.0
          : top + 0.24 + 0.3 * max(0, sin((PI * (a - TOCK)) / 0.14)) * (a - TOCK < 0.14 ? 1 : 0);
    w.set(mix(cp.x, b.x, u), y, mix(cp.z, b.z, u));
    q.setFromEuler(e.set(-PI / 2 + 4 * TAU * (1 - u), 2 * (1 - u), 0));
    M.multiplyMatrices(J.body.matrix, J.bell.matrix)
      .invert()
      .multiply(M2.compose(w, q, ONE))
      .decompose(J.cork.position, J.cork.quaternion, v);
  }

  const KEEP = ['t', 'calm', 'off', 'boom', 'kites', 'crack', 'dizzy'];
  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      key = k + (s.mode ?? '') + (s.extra?.act ?? ''),
      old = P;
    aim(s);
    if (key !== wasK || t < wasT) {
      from =
        k !== 'strike' && k !== 'die' && t >= wasT && t - wasT < 0.12 && old.boom < 0 && old.off === P.off ? old : null;
      start = t;
    }
    wasK = key;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0) {
      for (const n of ['rx', 'ry', 'key']) from[n] -= TAU * round((from[n] - P[n]) / TAU);
      P.fx ??= P.x;
      P.fz ??= P.z;
      const f = { ...from, fx: from.fx ?? from.x, fz: from.fz ?? from.z };
      for (const n in P) if (typeof P[n] === 'number' && !KEEP.includes(n)) P[n] = mix(P[n], f[n] ?? P[n], left);
    }
    apply();
  }

  // ---- what happens once, on its moment
  const puff = (n, r, o) => me.fx?.emit('puff', { on: me.root, x: P.x, y: 0.05, z: P.z, n, r, speed: 2, ...o }),
    jolt = (n) => {
      G.plate.v += 1.1 * n;
      G.key.v += 3 * n;
      G.nb.v -= 0.9 * n;
    },
    clink = (on, r, o) => me.fx?.emit('clink', { on, x: 0, y: 0, z: 0, dir: [0, 0, 1], r, ...o }),
    sparks = (on, n = 10, o) => me.fx?.emit('sparks', { on, x: 0, y: 0, z: 0, n, speed: 3.5, ...o });
  const breath = (n, r, o) =>
    me.fx?.emit('puff', { on: J.bell, x: 0, y: AXIS, z: 2.9, dir: [0, 0, 1], n, r, speed: 2.5, ...o });
  const EVENTS = [
    ['wind', 0.275, () => (breath(3, 0.16), jolt(0.6))],
    ...[0.46, 0.57, 0.68].map((a) => ['wind', a, () => jolt(0.4)]),
    [
      'strike',
      0.005,
      () => {
        jolt(3);
        breath(9, 0.3, { speed: 7 });
        clink(J.bell, 1.1, { y: AXIS, z: 3 });
        puff(8, 0.28, { z: 5, y: 0.1 });
      },
    ],
    ...[0.1, 0.2, 0.3].map((a) => [
      'strike',
      a,
      () => (puff(8, 0.42, { z: 3 + 14 * a, y: 0.3, speed: 3 }), breath(7, 0.36, { speed: 9 })),
    ]),
    [
      'strike',
      0.58,
      () => {
        jolt(4);
        puff(9, 0.3);
        me.fx?.emit('slam', { on: me.root, x: 0, y: 0.03, z: P.z, r: 1.1 });
      },
    ],
    [
      'recover',
      0.36,
      () => {
        jolt(1.5);
        clink(J.bell, 0.45, { y: AXIS, z: 1 });
      },
    ],
    ['recover', 0.68, () => jolt(1.5)],
    ...HICS.map((a, i) => [
      'strikehic',
      a,
      () => {
        jolt(1.5);
        breath(6, 0.24, { speed: 5 });
        puff(5, 0.22);
        clink(J.bell, 0.6, { y: AXIS, z: 2.9 });
        void i;
      },
    ]),
    ...[0.23, 0.49].map((a) => ['strikehic', a, () => puff(5, 0.2)]),
    [
      'strikehic',
      0.81,
      () => {
        jolt(4);
        me.fx?.emit('slam', { on: me.root, x: 0, y: 0.03, z: P.z + 0.6, r: 1.2 });
        puff(8, 0.28, { z: 2 });
      },
    ],
    ['recoverhic', 0.72, () => breath(2, 0.14)],
    ['fume', 0.31, () => (breath(3, 0.2), puff(3, 0.16))],
    ['fume', 0.61, () => (breath(3, 0.2), puff(3, 0.16))],
    ['fume', 0.89, () => (breath(3, 0.2), puff(3, 0.16))],
    ...Array.from({ length: 8 }, (_, i) => ['panic', 0.14 + i * 0.08, () => breath(3, 0.2)]),
    ['panic', 0.87, () => (puff(6, 0.24), jolt(2))],
    [
      'actdisarmed',
      0.004,
      () => {
        jolt(3);
        sparks(J.body, 20, { y: COUPLE[1], z: COUPLE[2] });
        clink(J.body, 0.8, { y: COUPLE[1], z: COUPLE[2] + 0.5 });
      },
    ],
    [
      'actdisarmed',
      0.11,
      () => {
        me.fx?.emit('slam', { on: me.root, x: -1.2, y: 0.03, z: -3.4, r: 0.9 });
      },
    ],
    [
      'actdisarmed',
      0.8,
      () =>
        me.fx?.emit('puff', {
          on: J.body,
          x: 0,
          y: COUPLE[1] + 0.3,
          z: COUPLE[2],
          dir: [0, 1, 0],
          n: 2,
          r: 0.12,
          speed: 1.5,
        }),
    ],
    ...TOOTS.map((x) => [
      'actsurrender',
      x / 4,
      () => me.fx?.emit('puff', { on: J.bell, x: 0, y: -0.2, z: 0, dir: [0, -1, 0], n: 1, r: 0.15, speed: 1.4 }),
    ]),
    ...[0.3, 0.43, 0.55].map((a, i) => [
      'die',
      (a * BURST) / 0.68,
      () => {
        jolt(3);
        sparks(J.body, 8, { y: 0.5, z: 1 });
        me.fx?.emit('chips', {
          on: J.plate,
          x: 0.9 - 0.8 * i,
          y: 0.7 - 0.6 * i,
          z: 0.1,
          n: 5 + i,
          colors: ['red', 'yellow'],
        });
      },
    ]),
    [
      'die',
      BURST,
      () => {
        const o = { on: me.root, x: 0, y: 5, z: 0 };
        clink(me.root, 1.8, { y: 5, z: 1.5 });
        me.fx?.emit('chips', { ...o, n: 34, speed: 6.5, size: 0.09, colors: ['red', 'red', 'blue', 'blue', 'yellow'] });
        me.fx?.emit('sparks', { ...o, n: 22, speed: 6, spread: 1 });
        puff(10, 0.34, { y: 5, speed: 4 });
      },
    ],
    [
      'die',
      BURST + DOWN / 3.2,
      () => {
        puff(7, 0.28, { x: 2.6, z: 2.6 });
        clink(me.root, 0.6, { x: 2.6, y: 0.3, z: 3 });
      },
    ],
    ['die', BURST + TOCK / 3.2, () => clink(J.cork, 0.35)],
  ];
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    turned = new T.Quaternion(),
    root = V(),
    rootWas = V();
  let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm;
      J.bell.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.bell.matrixWorld).divideScalar(size);
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 60 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 300);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
      } else vel.set(0, 0, 0);
      was.copy(top);
      seen = min(2, seen + 1);
      J.body.getWorldQuaternion(turned).invert();
      acc.applyQuaternion(turned).multiplyScalar(k);
      root.copy(me.root.position).divideScalar(size);
      const g = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = g > 0.4 && g < 14 ? mix(speed ?? g, g, 0.35) : null;
      rootWas.copy(root);
      if (S.phase === 'strike' || S.phase === 'die')
        for (const n of ['rx', 'rz', 'y']) if (G[n].was !== null) G[n].was = mix(P[n], G[n].was, 0.25);
      if (abs(P.rx) > 1.3) G.rx.was = P.rx;
      const az = max(-60, min(60, -acc.z)),
        ax = max(-60, min(60, acc.x));
      run(G.rx, dt, P.rx, az * 0.05);
      run(G.rz, dt, P.rz, ax * 0.05);
      run(G.nb, dt, F.bell ? REST : P.nb, F.bell ? 0 : (az * 0.6 - acc.y * 0.4) * 0.12);
      run(G.by, dt, P.by, F.bell ? 0 : ax * 0.05);
      run(G.c0, dt, P.c0);
      run(G.c1, dt, P.c1);
      run(G.y, dt, P.y);
      run(G.key, dt, P.key);
      run(G.plate, dt, 0);
      wound += dt * (S.phase === 'idle' ? 0.5 : 0) * k;
      const key = S.phase + (S.mode ?? '') + (S.extra?.act ?? ''),
        p = S.p ?? 0,
        before = last.k === key && p >= last.p ? last.p : -1;
      for (const [n, a, f] of EVENTS) if (n === key && before < a && p >= a && p - a < 0.2) f();
      last = { k: key, p };
      const b = floor(((S.time ?? 0) + 0.4) / 2.9);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink();
      }
      apply();
    }
    me.face.tick(dt);
  }
  void exp;
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 4 * z * power;
      G.rz.v -= 4 * x * power;
      jolt(2 * power);
    },
  };
}
