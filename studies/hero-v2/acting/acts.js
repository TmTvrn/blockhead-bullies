// What he does, each an exact function of time: standing, running, flying, punching, hanging, being hurt. They only say poses; when which one plays, acting.js knows.
import { NAMES, B, M } from './list.js';
import { clamp, mix, ease, beat, SCALE, SIDE } from './numbers.js';
const { PI, sin, cos, abs, min, max, hypot, exp, atan2 } = Math;

// words: makeWords() of list.js       mem: what acting.js remembers       rh, foot: his hands and boots at rest       quiet: 1, or less for who wants it calm
export function makeActs({ P, to, boot, hand, point, mood, both }, { mem, rh, foot, quiet, calm }) {
  function atEase(ready) {
    const t = mem.clock,
      q = quiet,
      breath = sin(t * 2.5),
      late = sin(t * 2.5 - 0.9);
    for (const n of NAMES) P[n] = 0;
    P.pivot = 1.1;
    P.mg0 = P.mg1 = 1;
    // Standing he floats: the bowl rides on the portals of his boots.
    P.py = (0.012 * breath + 0.022 * sin(t * 1.7) * (1 - mem.pace)) * q;
    P.sq = 0.022 * late * q;
    P.fierce = 0.3;
    if (ready) {
      // Scene D: planted, fists low and loose, head pushed out at whatever is in front of him.
      P.lean = 0.05;
      P.hdz = 0.05;
      P.hx = -0.03;
      P.twist = 0.1;
      P.hy = -0.08;
      hand(0, 1, 1.14, 1.1 + 0.03 * sin(t * 2.5 - 1.3) * q, 0.5, 0.88, 0.15);
      hand(1, 1, 1.2, 1.2 + 0.03 * sin(t * 2.5 - 2) * q, -0.12, 0.88, 0.15);
      boot(0, 1, foot[0] + 0.02, 0, 0.26, 0, 0.14);
      boot(1, 1, foot[0] + 0.04, 0, -0.16, 0, 0.3);
      P.fierce = 0.7;
    } else {
      for (const i of [0, 1])
        hand(
          i,
          1,
          rh[0] + 0.012 * late * q,
          rh[1] + 0.035 * sin(t * 2.5 - 1.3 - 0.7 * i) * q,
          rh[2],
          0,
          0,
          0.05 * late * q,
        );
      both(boot, 1, foot[0], 0, foot[2], 0, 0.1);
    }
  }

  function standing(w) {
    // Never at rest: the weight goes from one leg to the other, chin follows.
    const s = sin(mem.clock * 0.95) * quiet * w;
    P.roll += 0.035 * s;
    P.px += 0.05 * s;
    P.hz -= 0.045 * s;
    P.hdx += 0.04 * s;
  }

  function running(w) {
    const k = mem.step,
      sn = sin(k),
      cs = cos(k),
      p = (((k % PI) + PI) % PI) / PI;
    // Contact at p = 0. The knees give right after it, then he floats to the next.
    const down = beat(p + (p > 0.7 ? -1 : 0), -0.12, 0.13, 0.2, 0.48),
      up = beat(p, 0.42, 0.68, 0.76, 1.04);
    // The head is heavy: it comes down after the bowl does and is still sinking when the bowl goes up again, which shuts the coil.
    P.py += (0.13 + 0.06 * up - 0.07 * down) * w;
    P.sq +=
      (0.07 * beat(p + (p < 0.4 ? 1 : 0), 0.8, 1.02, 1.08, 1.3) - 0.05 - 0.17 * beat(p, 0.1, 0.36, 0.44, 0.78)) * w;
    P.lean += 0.26 * w;
    P.hdz += 0.02 * w;
    P.hx -= (0.16 - 0.05 * down) * w;
    // The bowl turns with the leading boot, the chest of hands against it, and the head stays on the road.
    P.twist += 0.24 * cs * w;
    P.roll += 0.07 * sn * w;
    P.px -= 0.05 * sn * w;
    P.hy -= 0.16 * cs * w;
    P.hz -= 0.05 * sn * w;
    for (const i of [0, 1]) {
      // Fists pump against the boots: up and in at the front, low and wide behind.
      const g = -cos(k + (i ? PI : 0) - 0.3),
        front = max(0, g),
        rear = max(0, -g);
      hand(
        i,
        w,
        1.2 - 0.2 * front + 0.05 * rear,
        1.3 + 0.36 * front * front + 0.05 * rear,
        0.08 + 1.0 * g,
        1,
        0.55 * front,
        0.35 * front - 0.25 * rear,
      );
    }
    P.stream += 0.95 * w;
    P.flare += 0.6 * w;
    mood('fierce', w);
  }

  function skidding(w) {
    // Heels in, bowl back, the head still wants to go on, hands out for balance.
    boot(0, w, 0.62, 0, 0.72, -0.42, 0.22);
    boot(1, w, 0.6, 0, 0.3, -0.24, 0.35);
    to('lean', -0.2, w);
    to('py', -0.16, w);
    to('pz', -0.2, w);
    to('hx', 0.16, w);
    to('hdz', 0.36, w);
    to('sq', 0.1, w);
    to('twist', 0.25, w);
    to('hy', -0.18, w);
    hand(0, w, 1.35, 2.05, 0.55, 0.1, 0, 0.5);
    hand(1, w, 1.55, 1.9, 0.2, 0.1, 0, 0.5);
    mood('strain', 0.7 * w);
    to('stream', 0.1, w);
  }

  function landing() {
    const k = mem.impact,
      t = mem.tLand,
      down = beat(t, -0.012, 0.04, 0.085, 0.26),
      up = beat(t, 0.18, 0.28, 0.31, 0.5),
      still = 1 - 0.6 * mem.pace;
    // Knees, then coil, then head, then hands: each a little after the one below.
    P.py += k * (-0.3 * down + 0.06 * up);
    P.sq += k * (-0.12 * down + 0.05 * up);
    P.fat += k * (0.09 * down - 0.05 * up);
    P.lean += 0.2 * k * down * still;
    P.hx += k * (0.26 * beat(t, 0.02, 0.09, 0.12, 0.3) - 0.14 * up);
    for (const i of [0, 1]) {
      P[B[i].x] += 0.16 * k * down * still;
      P[M[i].x] += 0.22 * k * down;
      P[M[i].y] += k * (-0.55 * beat(t, 0.02, 0.11, 0.14, 0.32) + 0.14 * up);
      P[M[i].z] += 0.1 * k * down;
      to(M[i].shut, 0.2, k * down * still);
      P[M[i].flex] += 0.7 * k * down;
    }
    if (k > 0.84) {
      // From high up one fist goes to the floor as well.
      const w = ((k - 0.84) / 0.16) * beat(t, -0.01, 0.05, 0.2, 0.42) * still;
      hand(0, w, 0.95, 0.44, 0.75, 1, 0);
      P.py -= 0.14 * w;
      P.lean += 0.14 * w;
      P.roll += 0.06 * w;
      P.hx -= 0.25 * w;
      hand(1, w, 1.5, 1.75, -0.6, 0.3, 0, -0.3);
      mood('strain', clamp(k * down));
    }
  }

  function ground() {
    const r = mem.pace;
    if (r < 1) standing((1 - r) * ease((mem.tLand - 0.35) / 0.4));
    if (r > 0) running(r);
    // A change of speed throws his weight about; a turn is leaned into, head first.
    P.lean += clamp(mem.surge * 0.02, -0.16, 0.2) * (1 - mem.skid);
    const turn = clamp(mem.rate, -9, 9) * r;
    P.roll -= 0.034 * turn;
    P.hy += 0.055 * turn;
    P.hz -= 0.018 * turn;
    P.px += 0.016 * turn;
    P.twist += 0.02 * turn;
    if (mem.skid > 0) skidding(ease(mem.skid * 1.5));
  }

  function air(me) {
    const v = me.vy ?? 0,
      t = mem.tAir,
      rise = clamp(v / 8),
      fall = clamp((-v - 1.5) / 8),
      apex = (1 - rise) * (1 - fall),
      ahead = clamp(mem.along / 17, -1, 1),
      pop = beat(t, -0.02, 0.05, 0.08, 0.32) * clamp(v / 4);
    // Off the floor he is one long line; at the top everything floats up and tucks; then he looks for the ground.
    P.sq += 0.3 * pop + 0.12 * rise - 0.07 * apex + 0.16 * fall;
    P.fat -= 0.05 * pop;
    P.lean += 0.2 * rise * (0.4 + ahead) + 0.1 * apex * ahead - 0.12 * fall;
    P.hx += -0.26 * rise + 0.06 * apex + 0.26 * fall;
    P.py += 0.05 * apex;
    P.twist += 0.16 * apex * ahead;
    boot(0, 1, 0.42, 0.02 * rise + 0.34 * apex, -0.42 * rise + 0.42 * apex, 1.05 * rise - 0.4 * apex, 0.08);
    boot(1, 1, 0.42, 0.3 * rise + 0.42 * apex, 0.2 * rise - 0.26 * apex, 0.25 * rise + 0.55 * apex, 0.08);
    // Hands whip up at takeoff, float out at the top, stay behind on the way down.
    hand(
      0,
      1,
      1.12 + 0.2 * apex,
      1.35 + 0.75 * pop + 0.3 * rise + 0.62 * apex,
      0.3 * rise + 0.3 * apex,
      0.95 * rise + 0.25 * apex,
      0.2,
    );
    hand(
      1,
      1,
      1.12 + 0.24 * apex,
      1.3 + 0.65 * pop + 0.2 * rise + 0.7 * apex,
      -0.2 * rise - 0.05 * apex,
      0.95 * rise + 0.25 * apex,
      0.2,
    );
    if (fall > 0) {
      const c = mem.clock,
        k = sin(c * 21) * 0.17 * quiet,
        f = sin(c * 17) * 0.1 * quiet;
      boot(0, fall, 0.45, -0.05 + k, 0.22 - k, -0.12 + 1.2 * k, 0.15);
      boot(1, fall, 0.45, -0.05 - k, 0.0 + k, 0.2 - 1.2 * k, 0.15);
      hand(0, fall, 1.34, 2.7 + f, 0, 0, 0, 0.3 + f);
      hand(1, fall, 1.34, 2.78 - f, 0, 0, 0, 0.3 - f);
      P.gy -= 0.5 * fall;
      mood('shock', 0.55 * fall * clamp((-v - 7) / 9));
    }
    P.stream += 0.55 * abs(ahead) + 0.25 * rise;
    P.flare += 0.4;
    // Let go of a hook, or kicked off somebody: chest first, everything else is thrown open behind it.
    const f = mem.sub === 'fling' ? beat(mem.tFling, -0.02, 0.09, 0.22, 0.6) : 0;
    if (f > 0) {
      P.lean -= 0.34 * f;
      P.hx -= 0.2 * f;
      P.sq += 0.24 * f;
      P.pz += 0.1 * f;
      boot(0, f, 0.55, 0.1, -0.7, 1.15, 0.2);
      boot(1, f, 0.55, 0.3, -0.5, 1.0, 0.2);
      hand(0, f, 1.55, 2.5, -0.5, 0.05, 0, 0.6);
      hand(1, f, 1.55, 2.7, -0.4, 0.05, 0, 0.6);
      mood('happy', f);
    }
    if (mem.tUp < 0.7) handUp(mem.tUp);
  }

  // Thrown by his own hands: sit on the palms, unwind like a top, leave them behind.
  function handUp(t) {
    const sit = beat(t, -0.02, 0.045, 0.075, 0.15),
      go = beat(t, 0.08, 0.16, 0.24, 0.55),
      tuck = max(sit, go * 0.8);
    P.sq += -0.2 * sit + 0.42 * go;
    P.py -= 0.2 * sit;
    P.fat += 0.07 * sit - 0.05 * go;
    boot(0, tuck, 0.36, 0.1 * sit, 0.12 * sit, 0.2 * go, 0.05);
    boot(1, tuck, 0.36, 0.1 * sit, 0.12 * sit, 0.9 * go, 0.05);
    P.hx += 0.22 * sit - 0.42 * go;
    mood('strain', sit);
    to('fierce', 1, go);
    P.stream += 0.4 * go;
    P.flare += 0.5 * go;
    if (!calm && t > 0.09) P.ry += 2 * PI * (1 - ease((t - 0.09) / 0.46));
    for (const i of [0, 1]) {
      hand(i, sit, 0.55, 0.25, 0.1, 0, 0, 1.4);
      hand(i, 0.9 * go, 1.05, 0.55, -0.15, 0.1, 0, 1.2);
    }
  }

  // The fist is out there; he is the counterweight. In, pulled after it, flung back.
  function punching(me) {
    const p = me.punch;
    if (!p && mem.tPunch > 0.6) return;
    const t = mem.tPunch,
      s = mem.punch,
      twin = !s,
      power = mem.power ?? 0,
      big = (1 + 0.45 * power) * (1 - 0.45 * mem.pace),
      still = me.air ? 0 : 1 - mem.pace,
      load = beat(t, -0.03, 0.02, 0.03, 0.09),
      hit = beat(t, 0.0, 0.09, 0.14, 0.38),
      back = beat(t, 0.24, 0.36, 0.4, 0.68);
    P.sq += 0.3 * hit * big - 0.08 * load - 0.1 * back;
    P.hdz += 0.36 * hit * big - 0.16 * back;
    P.pz += 0.36 * hit * big - 0.12 * load - 0.14 * back;
    P.py -= 0.08 * hit * still;
    P.stream += 0.6 * hit;
    P.flare += (0.5 + 0.5 * power) * hit;
    mood('fierce', max(load, hit));
    mood('shout', hit * clamp(0.25 + power));
    if (twin) {
      P.lean += 0.46 * hit * big - 0.14 * load - 0.3 * back;
      P.hx -= 0.3 * hit;
      if (still) {
        boot(0, hit * still, 0.62, 0, 0.8, 0, 0.2);
        boot(1, hit * still, 0.62, 0, -0.5, 0.5, 0.3);
      }
      return;
    }
    const i = s < 0 ? 0 : 1;
    P.twist -= s * (1.0 * hit - 0.5 * load - 0.35 * back);
    P.hy += s * (0.72 * hit - 0.4 * load - 0.24 * back);
    P.lean += 0.4 * hit * big - 0.12 * load - 0.22 * back;
    P.roll += s * 0.14 * hit;
    P.hx -= 0.2 * hit;
    if (still) {
      boot(i, hit * still, 0.44, 0, 0.85, 0, 0.05);
      boot(1 - i, hit * still, 0.58, 0, -0.55, 0.55, 0.35);
    }
    // The hand that stays goes back and up: it is next.
    hand(1 - i, 0.95 * hit, 1.2, 1.75, -0.62, 1, 0.5, 0.2);
    if (!mem.away[i] && t < 0.12) hand(i, load, 1.05, 1.55, -0.7, 1, 0.5);
  }

  // Loading: everything goes back, low and tight, and starts to shiver.
  function charging(me, w) {
    const i = (me.punch?.side ?? 1) < 0 ? 0 : 1,
      s = SIDE[i],
      c = mem.charge,
      shake = sin(mem.clock * 61) * 0.018 * c * c * quiet;
    P.twist += s * 0.5 * w;
    P.hy -= s * 0.46 * w;
    P.lean -= 0.1 * w;
    P.py -= 0.1 * w;
    P.pz -= 0.08 * w;
    P.sq += (-0.13 * c + shake) * w;
    P.hx += 0.08 * w;
    P.px += shake * w;
    if (!me.air) {
      boot(i, w * (1 - mem.pace), 0.62, 0, -0.42, 0, 0.45);
      boot(1 - i, w * (1 - mem.pace), 0.5, 0, 0.42, 0, 0.1);
    }
    hand(i, w, 1.22 + shake, 1.62 + shake, -0.85, 1, 0.5, 0.1);
    hand(1 - i, w, 0.95, 1.75, 0.95, 0.75, 0.5, 0.5);
    P[M[i].big] += (0.3 + 0.6 * c) * w;
    P.flare += c * w;
    mood('fierce', w);
    to('strain', 0.6 * c, w);
  }

  // Both fists still charged from a clap: chest out, bouncing on his toes.
  function mighty(w) {
    const j = sin(mem.clock * 9) * quiet,
      still = 1 - mem.pace;
    for (const i of [0, 1]) {
      const h = i ? j : -j;
      hand(i, w * still * 0.95, 1.1, 1.75 + 0.1 * h, 0.72, 1, 0.8, 0.55);
    }
    P.py += 0.07 * abs(j) * still * w;
    P.sq += 0.05 * j * still * w;
    P.lean -= 0.1 * still * w;
    P.flare += 0.7 * w;
    mood('grin', 0.8 * w * still);
  }

  function clapping(t) {
    const near = ease(t / 0.055),
      hit = beat(t, 0.02, 0.06, 0.12, 0.34),
      ring = beat(t, 0.05, 0.08, 0.1, 0.3) * sin(t * 70) * quiet,
      w = 1 - ease((t - 0.22) / 0.2),
      gap = mix(1.35, 0.27, near) + 0.95 * ease((t - 0.17) / 0.16);
    P.sq += -0.14 * hit + 0.09 * ring;
    P.py -= 0.14 * hit;
    P.lean += 0.22 * hit - 0.26 * beat(t, 0.1, 0.18, 0.22, 0.45);
    P.hx += 0.16 * hit;
    P.fat += 0.05 * ring;
    if (!mem.air) {
      boot(0, hit, 0.64, 0, 0.34, 0, 0.3);
      boot(1, hit, 0.6, 0, -0.24, 0, 0.35);
    }
    both(hand, w, gap, 1.75, 1.45, 0.12, PI / 2, 0.1);
    both(point, w, 1.75, 0.12);
    P.flare += 0.9 * hit;
    mood('grin', beat(t, 0.1, 0.18, 0.3, 0.5));
    mood('strain', beat(t, 0, 0.04, 0.09, 0.14));
  }

  // Got it. Chest out, chin up, and a hop he can not quite hide.
  function caught(t) {
    const w = beat(t, 0.1, 0.2, 0.5, 0.72);
    P.sq += 0.24 * w - 0.12 * beat(t, 0, 0.03, 0.06, 0.14);
    P.lean -= 0.24 * w;
    P.hx -= 0.18 * w;
    P.py += 0.1 * w;
    mood('grin', w);
    P.flare += 0.4 * w;
  }
  // Into somebody's springy head: down on his heels, coil shut, ready to go.
  function pressing(t) {
    const k = ease(t / 0.06);
    P.py -= 0.24 * k;
    P.sq -= 0.22 * k;
    P.lean += 0.14 * k;
    P.hx += 0.1 * k;
    P.fat += 0.07 * k;
    both(boot, 1, 0.55, 0, 0.05, 0, 0.35);
    both(hand, k, 1.35, 1.0, -0.35, 0.3, 0, 0.8);
    mood('strain', 0.7 * k);
  }

  function carrying() {
    const c = mem.clock,
      w = sin(c * 6.1) * 0.05 * quiet + sin(mem.step) * 0.06 * mem.pace,
      still = (1 - mem.pace) * !mem.air,
      t = mem.tHeld,
      heave = beat(t, -0.02, 0.05, 0.1, 0.28),
      proud = beat(t, 0.16, 0.3, 0.55, 0.85);
    P.sq += -0.1 - 0.12 * heave + 0.2 * proud;
    P.py -= 0.05 + 0.14 * heave;
    P.lean -= 0.16 * (1 - 0.4 * mem.pace);
    P.roll += w;
    P.hz -= 0.8 * w;
    P.hx -= 0.08 + 0.12 * proud;
    both(boot, still, 0.68, 0, 0.08, 0, 0.3);
    // Palms up under the load, fingers out to the sides of it.
    for (const i of [0, 1]) {
      hand(i, 1, 0.78, 3.95 - 0.2 * heave - 0.15 * w * SIDE[i], 0.05, 0.12);
      point(i, 1, PI, 0.35);
      P[M[i].flex] = 1.35;
    }
    mood('grin', 0.5 + 0.5 * proud);
  }

  function throwing(t) {
    const go = beat(t, -0.03, 0.05, 0.12, 0.4),
      w = 1 - ease((t - 0.14) / 0.24);
    P.lean += 0.5 * go;
    P.hdz += 0.25 * go;
    P.sq += 0.22 * beat(t, 0, 0.07, 0.1, 0.3) - 0.1 * beat(t, 0.25, 0.34, 0.36, 0.55);
    P.hx -= 0.25 * go;
    P.pz += 0.12 * go;
    if (!mem.air) {
      boot(0, go * (1 - mem.pace), 0.55, 0, 0.55, 0, 0.1);
      boot(1, go * (1 - mem.pace), 0.6, 0, -0.45, 0.4, 0.3);
    }
    both(
      hand,
      w,
      0.72,
      mix(3.6, 1.7, ease(t / 0.12)),
      mix(0.2, 1.75, ease(t / 0.1)),
      0.05,
      0,
      mix(1, -0.4, ease(t / 0.12)),
    );
    mood('fierce', go);
  }

  // Hung from his fists: the bowl swings like a clapper, boots last.
  function dangle(kick, wind) {
    const c = mem.clock,
      t = mem.tAct,
      k = sin(c * 24) * kick * quiet;
    P.pivot = 4.0;
    P.mp = 1;
    P.rx =
      clamp(mem.surge * -0.02 + wind, -0.8, 0.8) + (0.05 * sin(c * 2.3) + 0.3 * exp(-3.2 * t) * sin(8 * t)) * quiet;
    P.rz = clamp(mem.sway * 0.02, -0.5, 0.5) + 0.05 * sin(c * 1.7) * quiet;
    P.sq += 0.26 + 0.2 * exp(-6 * t) * cos(15 * t) * quiet;
    P.py -= 0.1 + 0.12 * exp(-6 * t) * cos(13 * t);
    boot(0, 1, 0.36, -0.25 + 0.2 * max(0, k), 0.02 + 0.36 * k - 0.4 * P.rx, 0.65 + 0.6 * k, 0.05);
    boot(1, 1, 0.36, -0.2 + 0.2 * max(0, -k), 0.04 - 0.36 * k - 0.4 * P.rx, 0.6 - 0.6 * k, 0.05);
    P.hx -= 0.38;
    both(hand, 1, 0.62, 4.0, 0.35, 1);
    both(point, 1, PI * 0.92, 0);
    mood('strain', 0.35 + 0.3 * kick);
  }
  function ledge() {
    dangle(max(1 - ease((mem.tAct - 0.35) / 0.4), beat(mem.tAct % 4, 2.6, 2.7, 3.1, 3.3)), 0);
    both(hand, 1, 0.62, 3.75, 0.72, 0.55);
    both(point, 1, PI * 0.56, 0);
    P.hdz += 0.02;
    P.hx -= 0.1;
  }

  // The whole of him hangs in line with his arms and kicks the swing on.
  function swinging() {
    const t = mem.tAct,
      a = mem.angle ?? 0,
      go = clamp((mem.swingRate ?? 0) * 0.32, -1, 1),
      front = max(0, go),
      rear = max(0, -go);
    P.pivot = 3.9;
    P.mp = 1;
    // Head first, then bowl, then boots: a whip with its handle at the hook.
    P.rx = -(a + 0.16 * go) * ease(t / 0.12);
    P.lean = 0.3 * go;
    P.hdz = -0.16 * go;
    P.sq = 0.4 + 0.2 * abs(go) + 0.26 * exp(-7 * t) * cos(15 * t) * quiet;
    P.py = -0.1 - 0.08 * abs(go);
    P.hx = 0.3 * go - 0.1 - 0.6 * P.rx;
    P.gy = 0.4;
    boot(
      0,
      1,
      0.36,
      -0.2 + 0.5 * front + 0.1 * rear,
      0.05 + 0.85 * front - 0.62 * rear,
      0.35 - 1.35 * front + 1.05 * rear,
      0.05,
    );
    boot(
      1,
      1,
      0.36,
      -0.28 + 0.28 * front + 0.22 * rear,
      -0.05 + 0.6 * front - 0.85 * rear,
      0.45 - 1.05 * front + 1.2 * rear,
      0.05,
    );
    both(hand, 1, 0.42, 4.3, 0.1, 1);
    both(point, 1, PI, 0.05);
    mood('grin', 0.75 * abs(go));
    to('fierce', 1, 0.5);
    P.stream = 0.9 * abs(go);
    P.flare = 0.6;
  }

  function hoisting(k) {
    const pull = beat(k, -0.05, 0.25, 0.45, 0.8),
      tuck = beat(k, 0.35, 0.62, 0.75, 1.1);
    P.sq += 0.34 * pull - 0.16 * tuck;
    P.lean += 0.15 * pull + 0.75 * tuck;
    P.hx -= 0.42 * pull + 0.3 * tuck;
    P.hdz += 0.15 * tuck;
    P.py += 0.2 * tuck;
    boot(0, 1, 0.42, 0.75 * tuck, 0.7 * tuck - 0.3 * pull, 1.0 * pull - 0.5 * tuck, 0.1);
    boot(1, 1, 0.42, 0.35 * tuck, 0.1 * tuck - 0.2 * pull, 1.2 * pull + 0.3 * tuck, 0.1);
    both(hand, 1, 1.0, mix(2.7, 0.62, ease(k / 0.7)), mix(1.0, 0.35, ease((k - 0.5) / 0.5)), 0.15);
    both(point, 1, 0.9, 0.1);
    P.mf0 = P.mf1 = 0.7;
    mood('strain', pull);
  }

  // Heels in, toes up, the coil drawn out of him.
  function pulling(x, heave) {
    const shake = quiet * x * x * sin(mem.clock * 61) * 0.03;
    P.pivot = 0;
    P.rx = -(0.14 + 0.62 * x) - 0.1 * heave;
    P.px = shake;
    P.rz = shake * 0.6;
    P.sq = 0.55 * x + shake;
    P.hdz = 0.3 * x;
    P.lean = 0.1;
    P.hx = 0.12 + 0.4 * x - 0.1 * heave;
    P.hz = shake * 2;
    P.py = -0.2 * x;
    boot(0, 1, 0.6, 0, 0.4 + 0.25 * x, -0.2 - 0.35 * x, 0.2);
    boot(1, 1, 0.54, 0, 0.0 + 0.2 * x, -0.1 - 0.3 * x, 0.25);
    both(hand, 1, 0.8, 1.7, 1.3, 1);
    mood('strain', ease((x - 0.35) / 0.3));
    P.flare = x;
    P.stream = 0.1;
  }

  // After his own fists, an arrow and never a chair.
  function arrow(me) {
    const v = hypot(mem.along, mem.across),
      dive = atan2(max(v, 0.01), (me.vy ?? 0) / SCALE),
      t = mem.tAct,
      k = sin(mem.clock * 26) * quiet;
    P.pivot = 1.9;
    P.mp = 1;
    P.rx = min(dive, 1.6) * ease(t / 0.13 + 0.12);
    P.sq = 0.36 + 0.3 * beat(t, -0.01, 0.05, 0.1, 0.3) * quiet;
    P.hx = -min(dive, 1.6) * 0.62;
    P.hdz = -0.12;
    boot(0, 1, 0.3, -0.25, -0.05 + 0.18 * k, 1.05 + 0.3 * k, 0.03);
    boot(1, 1, 0.3, -0.32, -0.05 - 0.18 * k, 1.1 - 0.3 * k, 0.03);
    hand(0, 1, 0.66, 5.0, 0.15, 1);
    hand(1, 1, 0.8, 4.4, 0.15, 1);
    both(point, 1, PI, 0.05);
    P.stream = 1;
    P.flare = 0.8;
    mood('fierce');
  }

  // A star for two frames so the hit reads, then heels over head.
  function hurting(t) {
    const star = 1 - ease((t - 0.1) / 0.16),
      k = calm ? 0 : 1;
    P.pivot = 1.7;
    P.mp = 1;
    P.rx = -0.3 * star - 2 * PI * k * ease((t - 0.08) / 0.42) - (1 - k) * 0.4 * beat(t, 0.05, 0.15, 0.25, 0.45);
    P.sq = 0.4 * star - 0.14 * beat(t, 0.15, 0.25, 0.35, 0.5);
    P.hx = -0.35 * star;
    P.hz = 0.24 * sin(t * 30) * star * quiet;
    P.hdz = 0.2 * star;
    both(boot, 1, 0.45 + 0.45 * star, 0.2 + 0.1 * star, 0.15 + 0.3 * star, -0.7 * star, 0.6 * star, -0.4 * star);
    both(hand, 1, 1.1 + 0.55 * star, 1.7 + 1.0 * star, 0.35, 0, 0, 0.3);
    mood('shock', star);
    to('hurt', 1, 1 - star);
    P.stream = 0.2;
    P.flare = 0.2;
  }
  return {
    atEase,
    landing,
    ground,
    air,
    punching,
    charging,
    mighty,
    clapping,
    caught,
    pressing,
    carrying,
    throwing,
    ledge,
    swinging,
    hoisting,
    pulling,
    arrow,
    hurting,
  };
}
