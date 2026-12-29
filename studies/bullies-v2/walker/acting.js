// What he does. The beats are the game's (game/src/actors/bullies/walker.js and game/foes/walker.js), the weight is new: he leans over the legs
// that carry him, every stamp and shot rings through him, boots stay where they stand and only move through the air.
// pose() draws a set of plain handles (hips, head, racks, barrels, boots), eases them out of a move that was cut short, and lets legs.js
// put the legs between. Springs, the clicking of events and everything else that needs time lives in tick().
import * as T from 'three';
import { KO, clamp01, ease } from '../../../game/src/core/math.js';
import { LEAD, STAMPS, WIND } from '../../../game/src/game/foes/walker.js';
import { blender } from '../../../game/src/actors/kit/blend.js';
import { air, back, gloat, jab, stamp } from '../../../game/src/actors/kit/acts.js';
import { beat, now, pulse, recoil, span } from '../../../game/src/actors/kit/curves.js';
import { feel } from '../../../game/src/actors/kit/feel.js';
import { clickKey } from '../kit/hardware.js';
import { SCALE } from '../rig.js';
import { ANKLE, HIPS, LEGS, MOUTH, NECK, POD, STAND, toes } from './frame.js';
import { clear, solve } from './legs.js';
const { sin, cos, abs, max, min, floor, exp, hypot, PI } = Math,
  TAU = 2 * PI;
const K = 1.35 / SCALE; // the original's units in ours
const SHOTS = [0.02, 0.157, 0.314, 0.471]; // foes/walker.js
const STAMP = [1.5 / SCALE, 1.4 / SCALE]; // where the discs lie
const PACE = 2.1 / SCALE,
  CYCLE = 0.57,
  DUTY = 0.56; // game speed at round one; seconds for a full step of all four; share of it on the floor
const BLINK = 2.28,
  NONE = Object.freeze({});
const jolt = (x, wide) => (x <= 0 ? 0 : exp(-x / wide) * sin(min(x / wide, 9) * 2.4)); // struck, and rings out
const rush = (x, up, hold, out) => (x < 0 ? 0 : ease(x / up) * (1 - ease((x - hold) / out)));

export function makeActing(me) {
  const J = me.joints,
    face = me.face,
    ctl = new T.Group(),
    H = {};
  for (const n of ['hips', 'head', 'rackR', 'rackL', ...LEGS.flatMap(({ i }) => ['barrel' + i, 'boot' + i])]) {
    H[n] = new T.Group();
    H[n].name = n;
    ctl.add(H[n]);
  }
  const hips = H.hips,
    head = H.head,
    boots = LEGS.map(({ i }) => H['boot' + i]),
    barrels = LEGS.map(({ i }) => H['barrel' + i]);
  const blend = blender(ctl, KO.regular),
    c = { extra: NONE, mode: '', yaw: 0, reduce: false };
  me.live = { power: [1, 1, 1, 1], beam: [0, 0, 0, 0], smoke: [0, 0, 0, 0], dizzy: 0 };
  const { power, beam, smoke } = me.live;
  // Things on springs: what the body does after a blow, how the head and the pods lag behind, how the lamps come up.
  const S = { rx: 0, rz: 0, y: 0, hx: 0, hz: 0, pod: 0 },
    W = { rx: 0, rz: 0, y: 0, hx: 0, hz: 0, pod: 0 };
  const walk = { x: 0, z: 0, spin: 0, amp: 0, live: false },
    was = {
      pos: new T.Vector3(),
      yaw: 0,
      t: null,
      at: new T.Vector3(),
      v: new T.Vector3(),
      rot: new T.Vector2(),
      flash: 0,
      phase: '',
      p: 0,
      cough: 0,
      cyc: 0,
    };
  let last = { time: 0, phase: 'idle', p: 0, move: 0, flash: 0 },
    heat = 0,
    slack = 0;

  function pose({
    time: t = 0,
    phase: k = 'idle',
    p = 0,
    move = 0,
    flash = 0,
    mode = '',
    yaw = 0,
    enraged = false,
    locked = false,
    reduce = false,
    extra = NONE,
  } = {}) {
    Object.assign(c, { extra: extra ?? NONE, mode, yaw, reduce });
    blend.begin(t, k, p);
    const calm = reduce ? 0.4 : 1,
      wind = k === 'wind',
      strike = k === 'strike',
      recover = k === 'recover' || k === 'stun',
      idle = k === 'idle',
      q = p * WIND; // q: seconds of the wind at tempo 1
    const f = feel(t, k, p, c, 7.5);
    let mood = '',
      kick = -1,
      high = 0,
      ahead = 0,
      aside = 0,
      tap = 0,
      puff = 0,
      all = 0,
      trot = 0,
      down = 0,
      spread = 0,
      glow = 0,
      neck = 0;
    // ---- the shape of the round
    const brace = wind ? ease(q / 1.6) : strike ? 1 : recover ? 1 - ease((p - 0.3) / 0.45) : 0,
      loose = 1 - brace;
    const fold = recover ? ease(p / 0.1) * (1 - ease((p - 0.26) / 0.4)) : 0,
      wobble = recover ? recoil(p, 1.64) : 0,
      heave = recover ? sin(p * 42) * fold * (1 - p) : 0;
    const lit = LEGS.map(() => 1),
      slide = LEGS.map(() => 0),
      lift = LEGS.map(() => 0),
      fire = LEGS.map(() => 0),
      charge = LEGS.map(() => 0),
      placed = LEGS.map(() => 0);
    let cock = 0,
      sink = 0,
      lx = 0,
      lz = 0,
      rx = 0,
      rz = 0;
    if (wind) {
      cock = beat(q, 2.28, 2.52, 2.66, WIND);
      LEGS.forEach(({ i, d, f: g }) => {
        const land = STAMPS[i] * WIND,
          from = i ? land - 0.36 : 0.02,
          top = i ? land - 0.13 : 0.42,
          up = rushUp(q, from, top, land),
          hit = q - land;
        lift[i] = (i ? 1.55 : 2.25) * up;
        placed[i] = ease((q - from - 0.06) / (land - from - 0.14));
        // Over to the three legs that carry him, then down on that corner with everything he has.
        lx -= d * 0.42 * up;
        lz -= g * 0.3 * up;
        rz += d * 0.085 * up;
        rx -= g * 0.075 * up;
        const slam = beat(hit, -0.05, 0.035, 0.05, 0.26),
          ring = jolt(hit, 0.085);
        sink += (0.42 + 0.12 * (i === 3)) * slam;
        rz -= d * (0.07 * slam + 0.03 * ring);
        rx += g * (0.06 * slam + 0.025 * ring);
        // Every stamp rams a round home in its barrel.
        lit[i] = 0.55 + 0.45 * ease((hit + 0.02) / 0.05) + 0.9 * exp(-max(hit, 0) / 0.12) * (hit > -0.02);
        slide[i] = -0.34 * up + 0.16 * ring * (hit > 0);
        charge[i] = 0.6 * ease((q - 2.35) / 0.4) * (i === 0);
      });
      glow = 0.55 * ease(q / WIND);
    }
    let roll = 0;
    const shot = strike ? SHOTS.findLastIndex((s) => p >= s) : -1;
    if (strike) {
      LEGS.forEach(({ i, d }) => {
        const x = p - SHOTS[i],
          pre = ease((x + 0.045) / 0.04) * (x < 0),
          boom = rush(x, 0.01, 0.022, 0.085),
          ring = jolt(x - 0.012, 0.018);
        fire[i] = boom;
        slide[i] = 0.3 * pre - 1.02 * boom + 0.1 * ring * (x > 0.08);
        lit[i] = x < 0 ? 1 + 0.7 * pre : 2.6 * exp(-x / 0.006);
        charge[i] =
          0.6 * pre + (i === shot + 1 ? 0.4 * ease((x + 0.157) / 0.08) : 0) + 0.4 * exp(-max(x, 0) / 0.01) * (x >= 0);
        roll += d * boom;
        lift[i] = 1.15 * rush(x - 0.004, 0.014, 0.03, 0.05);
        placed[i] = 1;
        rz += d * 0.1 * boom - d * 0.04 * pre;
        rx -= 0.19 * boom - 0.05 * pre - 0.03 * ring;
        lz -= 0.62 * boom - 0.14 * pre;
        lx -= d * 0.24 * boom;
        sink -= 0.24 * boom - 0.22 * pre;
      });
      sink += 0.25 * ease((p - 0.56) / 0.06);
      glow = 0.6;
    }
    if (recover)
      LEGS.forEach(({ i }) => {
        // One boot after the other steps back in; the barrels load in stamping order.
        const u = (p - 0.34 - 0.115 * i) / 0.15,
          r = p - 0.36 - 0.117 * i;
        placed[i] = 1 - ease((u - 0.12) / 0.76);
        lift[i] = 0.55 * 4 * clamp01(u) * (1 - clamp01(u));
        if (k === 'recover') {
          const flick = r > 0 && r < 0.05 ? 0.5 + 0.5 * sin(r * 900) : 1;
          lit[i] = r < 0 ? 0 : (1 + 1.1 * exp(-r / 0.03)) * flick;
          slide[i] =
            r < 0 ? -0.42 * ease((r + 0.12) / 0.09) : -0.42 * (1 - ease(r / 0.03)) + 0.12 * jolt(r - 0.02, 0.02);
        } else lit[i] = 0.35 + 0.65 * ease((p - 0.5) / 0.3) * (0.7 + 0.3 * sin(t * 31 + i * 2));
      });
    // ---- walking
    const m = (walk.live ? walk.amp : move) * loose,
      vx = walk.live ? walk.x : 0,
      vz = walk.live ? walk.z : PACE * move,
      spin = walk.live ? walk.spin : 0,
      cyc = t / CYCLE,
      g = cyc * TAU,
      strut = m * sin(g);
    const breath = sin(t * 3.48) * loose,
      slow = sin(t * 0.83) * loose * (1 - m);
    // Down after every pair lands, up while it pushes.
    const bob = m * cos(2 * g - 0.9);
    hips.position.set(
      0.15 * strut + 0.13 * slow + lx + 0.48 * wobble,
      HIPS - 0.34 * brace + 0.06 * breath - 0.13 * bob - 0.05 * m - sink - 0.42 * cock - 1.1 * fold - 0.1 * heave,
      lz - 0.32 * cock + 0.42 * fold,
    );
    hips.rotation.set(
      -0.03 * loose + rx + 0.1 * fold + 0.14 * wobble + 0.03 * m + 0.022 * m * sin(2 * g),
      0.07 * strut,
      0.075 * strut - 0.02 * slow + rz - 0.12 * fold + 0.12 * wobble,
    );
    head.rotation.set(
      -0.06 -
        0.12 * max(0, ...fire) -
        0.05 * fold +
        0.05 * heave -
        0.7 * rx * wind +
        0.035 * m * cos(2 * g - 1.6) -
        0.1 * cock,
      -0.307 * sin(yaw),
      0.045 * breath - 0.05 * strut + 0.07 * roll - 0.6 * rz * wind + 0.16 * wobble * (k === 'stun' ? 0.5 : 1),
    );
    // Awake or not, somebody who stands about looks about.
    if (idle && c.extra.calm) {
      const u = (t * 0.21) % 1,
        a = floor(t * 0.21);
      head.rotation.y += 0.34 * sin(a * 2.4 + 1) * ease(u / 0.07) * (1 - ease((u - 0.8) / 0.07));
    }

    // ---- a knee goes
    const bad = k === 'buckle' ? LEGS[c.extra.leg ?? 0] : null,
      give = bad ? ease(p / 0.1) * (1 - ease((p - 0.72) / 0.2)) : 0,
      shake = bad ? recoil(clamp01(p / 0.7), 2.2) * ease(p / 0.06) : 0,
      strain = bad ? beat(p, 0.45, 0.68, 0.72, 0.9) : 0;
    let skate = 0;
    if (bad) {
      const { d, f: g } = bad;
      neck = 0.12 * give;
      skate = ease(p / 0.09) * (1 - ease((p - 0.78) / 0.12));
      lift[bad.i] = 0.42 * beat(p, 0.765, 0.83, 0.84, 0.91);
      hips.position.x += d * (0.66 * give + 0.16 * shake);
      hips.position.z += g * (0.52 * give + 0.1 * shake);
      hips.position.y -= 1.12 * give + 0.22 * shake - 0.05 * sin(t * 44) * strain * calm;
      hips.rotation.x += g * (0.19 * give + 0.06 * shake);
      hips.rotation.z -= d * (0.21 * give + 0.05 * shake);
      head.rotation.x += 0.16 * give;
      head.rotation.y += d * (g > 0 ? 0.4 : 0.75) * give;
      head.rotation.z += d * 0.08 * give + 0.07 * shake;
      for (let i = 0; i < 4; i++) lit[i] = 1 - 0.55 * give * (0.5 + 0.5 * sin(t * (23 + 7 * i) + i)) * (p < 0.6);
      glow = 0.5 * strain;
    }

    // ---- feelings, tricks, the end
    mood = f.mood;
    if (f.on) {
      // Four barrels guffaw in turn while a front boot does the pointing.
      hips.position.y += 0.34 * f.ha - 0.3;
      hips.position.x -= 0.45;
      hips.position.z -= 0.35 * f.back;
      hips.rotation.x += -0.12 * f.back + 0.07 * (1 - f.back);
      hips.rotation.z += 0.05 + 0.03 * sin(t * 15);
      head.rotation.x -= 0.18 * f.back;
      head.rotation.z += 0.07 * sin(t * 3.7);
      puff = 1;
      kick = 3;
      high = 1.75 + 0.35 * f.ha;
      ahead = 2.3;
      aside = 0.55;
      tap = 0.45 + 0.12 * sin(t * 15);
    } else if (k === 'die') {
      neck = 0.24 * ease(p / 0.14);
      // One knee, the other three, and then the rest of him.
      const rock = recoil(clamp01((p - 0.6) / 0.4), 2);
      down = ease(p / 0.14) * 0.72 + ease((p - 0.2) / 0.13) * 1.05 + ease((p - 0.42) / 0.16) ** 2 * 1.15;
      spread = 0.35 * ease((p - 0.08) / 0.2) + 0.65 * ease((p - 0.3) / 0.26);
      hips.position.y -= down - 0.2 * rock;
      hips.rotation.z = 0.2 * ease(p / 0.14) * (1 - ease((p - 0.2) / 0.16)) + 0.06 * rock;
      hips.rotation.x = 0.05 * ease((p - 0.4) / 0.2) - 0.04 * rock;
      head.rotation.set(
        0.12 * sin(p * 13) * (1 - p) + 0.05,
        0.7 * sin(p * 11) * max(0, 1 - p) ** 1.5,
        0.05 * ease((p - 0.5) / 0.2),
      );
      LEGS.forEach(({ i }) => {
        const out = p - 0.12 - 0.14 * i;
        lit[i] = out < 0 ? 1 : out < 0.12 ? 1.2 * (sin(out * 260) > 0) : 0;
        slide[i] = 0.42 * ease(out / 0.12) * (i < 2 ? 1 : 0.2);
      });
    } else if (k === 'act') {
      const act = c.extra.act;
      if (act === 'march') {
        trot = 1;
        hips.position.y += 0.2 * abs(cos(p * TAU)) - 0.1;
        hips.rotation.x -= 0.07;
        hips.rotation.z += 0.06 * sin(p * TAU);
        head.rotation.x -= 0.12;
        mood = 'smug';
      } else if (act === 'bounce') {
        const up = air(p),
          dip = 1 - ease(abs(((p + 1) % 1) - 0.5) / 0.16);
        all = 2.3 * up;
        hips.position.y += 2.3 * up - 1.15 * dip;
        hips.rotation.x -= 0.07 * up;
        mood = gloat(p, dip);
      } else {
        const lean = back(p),
          out = jab(p);
        kick = 3;
        high = 1.3 + 0.3 * lean;
        ahead = -0.55 * lean + 2.1 * out;
        tap = 0.3 * lean - 0.15 * out;
        hips.rotation.y -= 0.1 * out;
        hips.position.x -= 0.4;
        hips.position.z += 0.35 * out - 0.25 * lean;
        head.rotation.x += 0.1;
        mood = out > 0.3 ? 'haha' : 'smug';
      }
    } else if (f.mood) {
      hips.position.y += (f.hop * 0.8 - 1.1 * f.squash) * K * 0.85;
      hips.rotation.x += f.lean * 0.5;
      hips.rotation.z += f.roll * 0.6;
      head.rotation.y += f.look;
      head.rotation.x += f.lean * 0.3;
      if (k === 'fume') {
        kick = 2;
        high = 1.25 * stamp(p);
        glow = 0.6;
        puff = 0.5 * stamp(p);
      }
      if (k === 'notice') {
        lit.fill(1 + 0.8 * beat(p, 0, 0.12, 0.3, 0.8));
        slide.fill(0.35 * beat(p, 0, 0.12, 0.4, 0.8));
      }
      if (k === 'gasp' || k === 'panic') lit.forEach((_, i) => (lit[i] = 0.6 + 0.4 * sin(t * 19 + i * 1.7)));
    } else if (idle && c.extra.calm) {
      // Drums a toe, then clears all four throats.
      const drum = now(t, 8.4, 2.2, 1),
        cough = now(t, 8.4, 1.6, 5);
      if (drum >= 0) {
        const on = span(drum, 0.08, 0.92);
        kick = 2;
        tap = 0.42 * abs(sin(drum * 30)) * on;
        hips.position.x += 0.16 * on;
        head.rotation.y -= 0.2 * on;
        head.rotation.x += 0.06 * on;
        mood = 'smug';
      } else if (cough >= 0) {
        const on = span(cough, 0.15, 0.8),
          hack = max(0, sin(cough * 1.6 * 15)) ** 2;
        puff = 1.4 * on;
        hips.position.y -= 0.3 * on + 0.1 * hack * on;
        hips.rotation.x += 0.05 * hack * on;
        head.rotation.x += 0.05 * hack * on;
        mood = cough > 0.12 && cough < 0.8 ? 'stun' : 'idle';
      }
    }

    // ---- what a blow does to everybody (the game's makeRig), in his way: he is steel, so his knees take what others squash
    const pop = k === 'stun' ? pulse(p, 0.117, 0.31) : 0,
      light = clamp01(flash),
      press =
        0.105 * pop + 0.164 * (idle || recover ? light : wind && !locked ? 0.46 * light * (1 - ease(p / 0.65)) : 0);
    hips.position.y -= press * 3.0;
    hips.rotation.x -= 0.14 * pop + 0.05 * light;
    hips.rotation.z += 0.08 * pop * sin(22 * t) * calm;
    let look =
      mood ||
      (bad && give > 0.1
        ? p < 0.42
          ? 'shock'
          : 'grit'
        : fold > 0.3
          ? 'shock'
          : recover && p < 0.68
            ? 'dazed'
            : strike
              ? roll && max(...fire) > 0.33
                ? 'chuckle'
                : 'manic'
              : wind
                ? p > 0.78
                  ? 'angry'
                  : p > 0.55 || p < 0.25
                    ? 'grit'
                    : 'wink'
                : 'idle');
    if (k === 'die') look = p < KO.split ? 'shock' : 'ko';
    else if (k === 'stun') look = p < 0.32 ? 'stun' : 'dazed';
    else if (idle && flash > 0.42) look = 'stun';
    else if (idle && look === 'idle' && t % 2.96 >= BLINK && t % 2.96 < BLINK + 0.091) look = 'blink';

    // ---- boots
    for (const { i, d, f: g } of LEGS) {
      const b = boots[i],
        at = placed[i],
        own = bad?.i === i ? skate : 0;
      let x = d * (STAND.x + (STAMP[0] - STAND.x) * at + 0.62 * own + 2.25 * spread),
        z = g * (STAND.z + (STAMP[1] - STAND.z) * at + 0.5 * own + 2.0 * spread),
        y = lift[i] + all,
        tip = (-0.13 * lift[i]) / 1.5,
        turn = 0;
      if (m > 0.001) {
        // On the floor he goes back exactly as fast as the body goes forward; that includes turning on the spot.
        const u = (((cyc + (d * g > 0 ? 0 : 0.5)) % 1) + 1) % 1,
          on = u < DUTY,
          w = on ? 0.5 - u / DUTY : step((u - DUTY) / (1 - DUTY)),
          T0 = DUTY * CYCLE,
          a = walk.live ? loose : 1,
          sx = (vx + spin * z) * T0,
          sz = (vz - spin * x) * T0;
        turn = spin * T0 * w * a;
        const cs = cos(turn),
          sn = sin(turn);
        [x, z] = [x * cs + z * sn + vx * T0 * w * a, z * cs - x * sn + vz * T0 * w * a];
        if (!on) {
          const s = (u - DUTY) / (1 - DUTY),
            far = min(1, hypot(sx, sz) / 1.0);
          y += 0.85 * sin(PI * s ** 0.85) * m * (0.35 + 0.65 * far);
          tip +=
            (0.26 * sin(PI * min(1, s * 1.6)) * (g > 0 ? 1 : -1) - 0.24 * sin(PI * s) * (g > 0 ? 1 : -1) * s) * m * far;
        }
      }
      if (trot) {
        const s1 = max(0, sin(p * TAU + (d * g > 0 ? 0 : PI))) * (1 - m);
        y += 1.05 * s1;
        z += 0.35 * s1 * s1;
        tip -= 0.14 * s1;
      }
      if (i === kick) {
        y += high;
        z += ahead;
        x += d * aside;
        tip -= tap;
      }
      if (k === 'notice') tip += 0.25 * beat(p, 0.05, 0.25, 0.5, 0.95) * g;
      b.position.set(x, y, z);
      b.rotation.set(tip, toes(d, g) + turn, 0, 'YXZ');
      if (spread) b.quaternion.premultiply(q1.setFromAxisAngle(ax.set(-z, 0, x).normalize(), 0.55 * spread)); // legs flat on the floor: up go the toes
    }
    // ---- pods
    for (const { i, d } of LEGS) {
      const toot = puff * max(0, sin(t * 15 - i * 1.5));
      barrels[i].position.set(d * POD[0], (i < 2 ? 1 : -1) * POD[1], max(-1.05, min(0.5, slide[i] + 0.42 * toot)));
      power[i] = max(0, lit[i] * (1 + 0.6 * toot) * (idle ? 0.97 + 0.03 * sin(t * 2.1 + i * 1.6) : 1));
      beam[i] = min(1, charge[i]) * (reduce ? 0.5 : 1);
      smoke[i] = max(
        0.55 * toot,
        k === 'recover' ? 0.8 * beat(p - 0.02 * i, 0, 0.04, 0.15, 0.4) : 0,
        strike && p > SHOTS[i] ? 0.5 * exp(-(p - SHOTS[i]) / 0.05) : 0,
        k === 'die' ? 0.6 * ease((p - 0.3) / 0.2) : 0,
      );
    }
    const nose = wind ? -0.06 * cock : strike ? -0.05 : 0;
    H.rackR.rotation.set(
      nose - 0.045 * (fire[0] + fire[2]) - 0.03 * (lift[0] + lift[2]) * wind + (k === 'die' ? -0.07 * spread : 0),
      0,
      0,
    );
    H.rackL.rotation.set(
      nose - 0.045 * (fire[1] + fire[3]) - 0.03 * (lift[1] + lift[3]) * wind + (k === 'die' ? -0.07 * spread : 0),
      0,
      0,
    );
    blend.end(t);

    // ---- out of the handles into the joints
    e.setFromQuaternion(hips.quaternion);
    q0.copy(hips.quaternion);
    const hy = hips.position.y,
      hx = hips.position.x;
    hips.quaternion.multiply(q1.setFromEuler(e.set(S.rx * calm, 0, S.rz * calm)));
    hips.position.y += S.y * calm;
    slack = solve(J, hips, boots, k === 'die' && p > 0.3);
    hips.quaternion.copy(q0);
    hips.position.y = hy;
    hips.position.x = hx;
    J.head.quaternion.copy(head.quaternion).multiply(q1.setFromEuler(e.set(S.hx * calm, 0, S.hz * calm)));
    // The neck slides up as far as a tilted head needs to clear the hips.
    e.setFromQuaternion(J.head.quaternion, 'YXZ');
    J.head.position.set(
      0,
      NECK + 1.55 * max(0, abs(sin(e.x)) - 0.05) + 1.9 * max(0, abs(sin(e.z)) - 0.02) + 0.02 * breath + neck,
      0,
    );
    J.head.position.y += clear(J);
    J.rackR.rotation.x = H.rackR.rotation.x + S.pod * calm;
    J.rackL.rotation.x = H.rackL.rotation.x + S.pod * calm;
    for (const { i } of LEGS) J['barrel' + i].position.copy(barrels[i].position);
    if (J.key)
      J.key.rotation.z =
        clickKey(t, { every: wind || k === 'fume' ? 0.22 : strike ? 0.35 : 0.7 }) * (k === 'die' ? 1 - p : 1);
    me.live.dizzy =
      k === 'stun'
        ? ease(p / 0.15) * (1 - ease((p - 0.8) / 0.2))
        : recover && p < 0.7
          ? 0.8 * fold
          : k === 'die'
            ? ease((p - 0.25) / 0.2)
            : 0;
    for (let i = 0; i < 4; i++) me.lamps.power.setX(i, power[i]);
    me.lamps.place(J);
    if (face?.express) {
      face.express(look);
      face.glow = max(glow, enraged ? 0.35 : 0);
      face.flash = light * 0.6;
      face.brow = wind ? -0.5 * ease(q / WIND) : bad ? 0.6 * give : 0;
      face.reduce = reduce;
      face.look?.(
        idle ? max(-1, min(1, -sin(yaw) * 0.8)) : bad ? bad.d * 0.8 * give : 0,
        bad ? -0.8 * give : fold ? -0.4 * fold : 0,
      );
    }
    if (me.paint) me.paint.shared.uFlash.value = light * 0.5;
    last = {
      time: t,
      phase: k,
      p,
      move,
      flash,
      reduce,
      from: c.extra.from || 0,
      leg: c.extra.leg ?? 0,
      q,
      cyc,
      m,
      puff,
      calm,
    };
  }

  // ---- time
  const spring = (n, dt, w, z, push = 0) => {
    W[n] += (push - w * w * S[n] - 2 * z * w * W[n]) * dt;
    S[n] += W[n] * dt;
  };
  const emit = (name, node, o) => me.fx?.emit?.(name, { on: J[node], ...o }),
    sole = (i, name, o) => emit(name, 'foot' + i, { at: [0, -ANKLE, 0], ...o });
  function tick(dt = 0) {
    face?.tick?.(dt);
    if (!(dt > 0)) return;
    dt = min(dt, 0.1);
    // How he really goes: from where he stands now and stood before.
    const root = me.root,
      yaw = root.rotation.y,
      dx = root.position.x - was.pos.x,
      dz = root.position.z - was.pos.z,
      turn = Math.atan2(sin(yaw - was.yaw), cos(yaw - was.yaw)),
      first = was.t === null,
      soft = 1 - exp(-dt * 16);
    let vx = 0,
      vz = 0,
      spin = 0;
    if (!first && hypot(dx, dz) < 0.6 && abs(turn) < 0.6) {
      const s = min(1, (0.25 / hypot(dx, dz, 1e-6)) * dt * 20) / (dt * SCALE);
      vx = (dx * cos(yaw) - dz * sin(yaw)) * s;
      vz = (dx * sin(yaw) + dz * cos(yaw)) * s;
      spin = max(-3.5, min(3.5, turn / dt));
    }
    if (last.move > 0 && hypot(vx, vz) < 0.3) vz = PACE * last.move; // on a stand nobody moves him
    const goes = last.move > 0 || abs(spin) > 0.35 || (last.phase === 'act' && hypot(vx, vz) > 0.8),
      along = last.move > 0 || last.phase === 'act';
    walk.x += ((along ? vx : 0) - walk.x) * soft;
    walk.z += ((along ? vz : 0) - walk.z) * soft;
    walk.spin += (spin - walk.spin) * soft;
    walk.amp += ((goes ? 1 : 0) - walk.amp) * soft;
    if (walk.amp < 0.002 && !goes) walk.amp = 0;
    walk.live = true;
    was.pos.copy(root.position);
    was.yaw = yaw;
    // A blow kicks the springs; so does every jerk of his own hips.
    if (last.flash > was.flash + 0.3) {
      W.rx += 1.5 * cos(last.from);
      W.rz -= 1.5 * sin(last.from);
      W.y -= 3.2;
      W.hx += 3.2 * cos(last.from);
      W.hz -= 3.2 * sin(last.from);
      W.pod += 1.6;
    }
    const V = new T.Vector3().subVectors(hips.position, was.at).divideScalar(dt),
      A = first ? new T.Vector3() : V.clone().sub(was.v).divideScalar(dt).clampLength(0, 160);
    was.at.copy(hips.position);
    was.v.copy(first ? V.set(0, 0, 0) : V);
    was.t = 0;
    for (let n = Math.ceil(dt * 240), h = dt / n; n--;) {
      spring('rx', h, 17, 0.22);
      spring('rz', h, 17, 0.22);
      spring('y', h, 20, 0.28);
      spring('hx', h, 25, 0.24, -A.z * 0.1 - A.y * 0.05);
      spring('hz', h, 25, 0.24, A.x * 0.1);
      spring('pod', h, 38, 0.13, A.y * 0.1);
    }
    for (const [n, l] of [
      ['rx', 0.1],
      ['rz', 0.1],
      ['y', 0.35],
      ['hx', 0.1],
      ['hz', 0.08],
      ['pod', 0.035],
    ])
      if (abs(S[n]) > l) {
        S[n] = Math.sign(S[n]) * l;
        W[n] *= 0.5;
      }
    for (const n in S) if (!Number.isFinite(S[n] + W[n])) S[n] = W[n] = 0;
    for (const n of ['x', 'z', 'spin', 'amp']) if (!Number.isFinite(walk[n])) walk[n] = 0;
    events();
    was.flash = last.flash;
    was.phase = last.phase;
    was.p = last.p;
    was.cyc = last.cyc;
  }
  function events() {
    const { phase: k, p } = last,
      same = was.phase === k && p >= was.p,
      from = same ? was.p : -1,
      over = (x) => p >= x && from < x;
    if (!me.fx) return;
    if (k === 'wind')
      STAMPS.forEach(
        (s, i) => over(s) && s - from < 0.3 && sole(i, 'slam', { r: i === 3 ? 2 : 1.3, cracks: true, star: true }),
      );
    else if (k === 'strike')
      SHOTS.forEach((s, i) => {
        if (!over(s)) return;
        emit('puff', 'barrel' + i, {
          at: [0, 0, MOUTH + 0.3],
          dir: [0, 0.2, 1],
          kind: 'steam',
          n: 6,
          r: 0.34,
          speed: 2.6,
        });
        emit('sparks', 'barrel' + i, { at: [0, 0, MOUTH], dir: [0, 0.1, 1], n: 10, speed: 6 });
        emit('puff', i % 2 ? 'rackL' : 'rackR', {
          at: [LEGS[i].d * POD[0], (i < 2 ? 1 : -1) * POD[1], -1.7],
          dir: [0, 0, -1],
          kind: 'steam',
          n: 3,
          r: 0.2,
          speed: 2,
        });
      });
    else if (k === 'recover')
      [0, 1, 2, 3].forEach(
        (i) => over(0.36 + 0.117 * i) && emit('sparks', 'barrel' + i, { at: [0, 0, 0.6], n: 4, speed: 2 }),
      );
    else if (k === 'buckle') {
      if (over(0.03)) sole(last.leg, 'sparks', { dir: [0, 0.4, -1], n: 16 });
      if (over(0.12)) sole(last.leg, 'puff', { kind: 'dust', n: 6 });
      if (over(0.9)) sole(last.leg, 'puff', { kind: 'dust', n: 4 });
    } else if (k === 'fume')
      [0.12, 0.42, 0.72].forEach((s) => over(s + 0.12) && sole(2, 'puff', { kind: 'dust', n: 4 }));
    else if (k === 'die') {
      if (over(0.62)) emit('puff', 'hips', { at: [0, -1.5, 0], kind: 'dust', n: 14, r: 0.5, speed: 2.4 });
      if (over(0.25)) emit('sparks', 'head', { at: [0, 0, 1], n: 14 });
    }
    if (last.m > 0.5)
      LEGS.forEach(({ i, d, f }) => {
        const o = d * f > 0 ? 0 : 0.5;
        if (floor(last.cyc + o) > floor(was.cyc + o)) sole(i, 'puff', { kind: 'dust', n: 2, r: 0.2, speed: 0.8 });
      });
  }
  // Where barrel i lets go of its rocket, in the world.
  const mouth = (me.mouth = (i, target = new T.Vector3()) => {
    J['barrel' + i].updateWorldMatrix(true, false);
    return target.set(0, 0, MOUTH).applyMatrix4(J['barrel' + i].matrixWorld);
  });
  pose();
  return {
    pose,
    tick,
    mouth,
    handles: H,
    springs: S,
    get slack() {
      return slack;
    },
  };
}
const e = new T.Euler(),
  q0 = new T.Quaternion(),
  ax = new T.Vector3(),
  q1 = new T.Quaternion();
// Up slowly, hang, and down like a hammer.
const rushUp = (q, from, top, land) => ease((q - from) / (top - from)) * (1 - clamp01((q - land + 0.1) / 0.1) ** 2);
// Through the air from the back end of a step to the front end: off the floor without a jerk, and already going back when it lands.
const step = (s) => {
  const v = -(1 - DUTY) / DUTY;
  return -0.5 + v * s + (3 - 3 * v) * s * s + (2 * v - 2) * s ** 3;
};
