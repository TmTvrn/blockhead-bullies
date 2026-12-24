import * as T from 'three';
import { blue, gold, ivory, red } from '../../core/palette.js';
import { ease, clamp01 } from '../../core/math.js';
import { LEAD, STAMPS, WIND as ROUND } from '../../game/foes/walker.js';
import { registerMask } from '../faces.js';
import { ink, shape, linkage } from '../kit/builder.js';
import { PI, sin, cos, max, min, abs, half, beat, recoil, knock, now, span } from '../kit/curves.js';
import { air, back, gloat, jab, stamp } from '../kit/acts.js';
import { feel } from '../kit/feel.js';

registerMask('walker', {
  // A second row of deep cuts opens into a big laugh
  eyes: ['dart', 'wedge'],
  tense: ['low', 'blade'],
  gasp: 2,
  teeth: [
    -43, -5, -25, -18, -17, -10, -9, -18, 0, -9, 9, -18, 17, -10, 25, -18, 43, -5, 25, -38, 17, -29, 8, -38, 0, -30, -9, -38, -17, -29, -25, -38,
  ],
});

// His stamping is drawn on the four-stamp clock alone, so a lead before it
// counts down from below nought.
const BEAT = ROUND - LEAD;
const MARCH = STAMPS.map((p) => (p * ROUND - LEAD) / BEAT);
const FIRST = -LEAD / BEAT;

// Seconds, for the picture alone: from the first stamp to the last, all four
// rockets, and from one to the next.
const WIND = 1.48,
  VOLLEY = 1.72,
  SHOT = 0.27;

// Up and down with every foot.
function thump(p) {
  let sum = 0;
  for (const v of MARCH) sum += beat(p, v - 0.022, v + 0.019, v + 0.026, v + 0.099);
  return sum;
}

// Four permanently hollow cheek ports flank an exposed cube. Each is
// animated independently so the last launch is readable even in profile.
export function buildWalker(part, body, face) {
  const link = 0.95;
  const hips = part(body, ({ drum, box }) => {
    drum(blue, 0, 0, 0, 0.624, 0.69, 0.342, 8, 0, PI / 8);
    drum(ink, 0, 0.237, 0, 0.389, 0.389, 0.162, 6);
    box(blue, 0, 0.78, -0.27, 1.89, 0.523, 0.215);
  });
  hips.name = 'walkerHips';
  // The elite cut: chamfered corners, an ink gasket and a riveted hatch,
  // which is most of what the gameplay camera sees of him.
  const head = part(
    hips,
    ({ box, poly }) => {
      const cut = (r, c) => [-r + c, -r, r - c, -r, r, -r + c, r, r - c, r - c, r, -r + c, r, -r, r - c, -r, -r + c];
      poly(gold, cut(0.6, 0.13), -0.595, 1.19);
      poly(ink, cut(0.63, 0.14), -0.4, 0.12);
      box(ink, 0, 0.6, 0.06, 0.76, 0.07, 0.62);
      box(red, 0, 0.64, 0.06, 0.62, 0.12, 0.48);
      box(ink, 0, 0.71, 0.06, 0.34, 0.05, 0.1);
    },
    0,
    0.78,
    0,
  );
  const act = face(head, 1.197, 0.604);
  const legs = [];
  for (let i = 0; i < 4; i++) {
    const d = i % 2 ? 1 : -1,
      f = i < 2 ? -1 : 1;
    const thigh = part(body, ({ box, drum }) => {
      box(blue, 0, 0, 0, 0.349, 1, 0.334);
      const r = 0.256;
      drum(ink, 0, -0.5, 0, r * 0.8, r * 0.8, 0.42, 6, 0, 0, half);
      // Red caps bolt every knee, so four bends count at a glance.
      drum(red, 0, 0.5, 0, r * 1.12, r * 1.12, 0.34, 6, 0, 0, half);
      drum(ink, 0, 0.5, 0, r * 0.6, r * 0.6, 0.48, 6, 0, 0, half);
    });
    // A splayed boot, tapered shin and heavy knee make each of the
    // four weight transfers legible before the corresponding shot.
    const shin = part(body, ({ shell }) =>
      shell([
        [-0.46, 0.145, 0.14, blue],
        [0.214, 0.191, 0.183, blue],
        [0.48, 0.161, 0.15, blue],
      ]),
    );
    const foot = part(body, ({ shell, box }) => {
      shell([
        [0, 0.253, 0.448, ink, 0.088],
        [0.094, 0.261, 0.447, ink, 0.088],
        [0.165, 0.257, 0.414, blue, 0.079, gold],
        [0.28, 0.206, 0.202, blue, -0.014],
      ]);
      box(ink, 0, 0.283, 0, 0.438, 0.146, 0.391);
    });
    foot.name = 'walkerBoot' + i;
    const barrel =
      (loaded) =>
      ({ drum, add }) => {
        drum(blue, 0, 0, -0.954, 0.335, 0.335, 0.583, 6, half, 0, PI / 6);
        drum(red, 0, 0, -1.311, 0.26, 0.26, 0.188, 6, half, 0, PI / 6);
        const lip = [
          [0.296, -0.702],
          [0.296, 0],
          [0.184, 0],
          [0.184, -0.121],
        ].map(([x, y]) => new T.Vector2(x, y));
        add(new T.LatheGeometry(lip, 6, PI / 6), red, 0, 0, 0, half);
        add(new T.CircleGeometry(0.185, 6), ink, 0, 0, -0.121);
        // A live round shows as a hot disc right behind the lip.
        if (loaded) {
          add(new T.CircleGeometry(0.183, 6), gold, 0, 0, -0.05, 0, 0, PI / 6);
          add(new T.CircleGeometry(0.1, 6), ivory, 0, 0, -0.043, 0, 0, PI / 6);
        }
      };
    const port = part(hips, barrel(true));
    // Reuse the two spent shells. No per-frame geometry or extra draws.
    const loaded = port.geometry,
      empty = shape('walker/spent/' + f, barrel(false));
    port.name = 'walkerPort' + i;
    legs.push({ i, d, f, thigh, shin, foot, port, loaded, empty });
  }
  const hip = new T.Vector3(),
    ankle = new T.Vector3(),
    knee = new T.Vector3();
  const between = linkage();
  // What the feet and the barrels do for fun: which foot is up, how far, how
  // hard he puffs, and whether all four leave the floor.
  let fun, kickFoot, ahead, high, puff, all, trot;

  function laugh(t, f) {
    // Four barrels guffaw in turn while a front foot does the pointing.
    hips.position.y += 0.12 * f.ha - 0.1;
    hips.rotation.x += -0.13 * f.back + 0.1 * (1 - f.back);
    head.rotation.x -= 0.28 * f.back;
    head.rotation.z += 0.1 * sin(t * 3.7);
    puff = 1;
    kickFoot = 3;
    high = 0.86 + 0.12 * f.ha;
    ahead = 0.62;
  }

  function collapse(p) {
    // One knee, the other three, and then the rest of him.
    const sink = ease(p / 0.16) * 0.24 + ease((p - 0.2) / 0.16) * 0.3 + ease((p - 0.42) / 0.2) * 0.4,
      rock = recoil(clamp01((p - 0.55) / 0.45), 2);
    hips.position.y -= sink - 0.07 * rock;
    hips.rotation.z = 0.26 * ease(p / 0.16) * (1 - ease((p - 0.2) / 0.2)) + 0.09 * rock;
    hips.rotation.x = 0.2 * ease((p - 0.4) / 0.2);
    head.rotation.set(0.16 * sin(p * 13), 1.1 * sin(p * 11) * (1 - p), 0.3 * ease((p - 0.5) / 0.3));
  }

  function play(what, p) {
    if (what === 'march') {
      trot = 1;
      hips.position.y += 0.07 * Math.abs(cos(p * 2 * PI));
      hips.rotation.x -= 0.1;
      hips.rotation.z += 0.07 * sin(p * 2 * PI);
      head.rotation.x -= 0.16;
      fun = 'smug';
    } else if (what === 'bounce') {
      const up = air(p),
        land = knock(p, 0.5, 0.16);
      all = 0.75 * up;
      hips.position.y += 0.75 * up - 0.42 * land;
      hips.rotation.x -= 0.08 * up;
      fun = gloat(p, land);
    } else {
      const lean = back(p),
        out = jab(p);
      kickFoot = 3;
      high = 0.42 + 0.1 * lean;
      ahead = -0.2 * lean + 0.75 * out;
      hips.rotation.y -= 0.1 * out;
      hips.position.z += 0.1 * out - 0.06 * lean;
      head.rotation.x += 0.14;
      fun = out > 0.3 ? 'haha' : 'smug';
    }
  }

  function fidget(t) {
    // Drums a foot, then clears all four throats.
    const drum = now(t, 8.4, 2.2, 1),
      cough = now(t, 8.4, 1.6, 5);
    if (drum >= 0) {
      kickFoot = 2;
      high = 0.16 * Math.abs(sin(drum * 30)) * span(drum, 0.05, 0.95);
      head.rotation.y += 0.35 * span(drum, 0.1, 0.9);
      fun = 'smug';
    } else if (cough >= 0) {
      puff = 1.4 * span(cough, 0.15, 0.8);
      hips.position.y -= 0.1 * span(cough, 0.1, 0.8);
      fun = cough > 0.12 && cough < 0.8 ? 'stun' : 'idle';
    }
  }

  return (t, k, at, m, _w, c) => {
    const p = k === 'wind' ? (at * ROUND - LEAD) / BEAT : at;
    const wind = k === 'wind',
      strike = k === 'strike',
      recover = k === 'recover' || k === 'stun';
    const sec = p * VOLLEY;
    const shot = min(3, Math.floor(sec / SHOT));
    const shotSide = shot % 2 ? 1 : -1;
    const kick = strike ? beat((sec - shot * SHOT) / SHOT, 0, 0.21, 0.328, 0.91) : 0;
    const step = wind ? thump(p) : 0;
    const brace = wind ? ease(p / 0.77) : strike ? 1 : recover ? 1 - ease((p - 0.25) / 0.545) : 0;
    const fold = strike ? ease((p - 0.675) / 0.325) : recover ? 1 - ease((p - 0.23) / 0.397) : 0;
    const wobble = recover ? recoil(p, 1.64) : 0;
    const gait = t * 11.6;
    const strut = m * sin(gait) * (1 - brace);
    const sway = sin(t * 3.48) * (1 - brace);
    const cock = wind ? beat(p, 0.637, 0.764, 0.862, 1) : 0;
    hips.position.set(
      0.054 * strut - 0.074 * shotSide * kick + 0.154 * wobble,
      1.54 + 0.108 * (1 - brace) + 0.037 * sway + 0.044 * abs(strut) - 0.152 * step + 0.103 * kick - 0.338 * fold - 0.121 * cock,
      -0.195 * kick - 0.101 * cock + 0.134 * fold,
    );
    hips.rotation.set(
      -0.063 * (1 - brace) - 0.192 * kick + 0.111 * fold + 0.16 * wobble,
      0.076 * strut,
      0.115 * strut + 0.134 * shotSide * kick - 0.174 * fold + 0.137 * wobble,
    );
    // A knee goes. He drops on to that corner, the other three lock, he stares
    // at the traitor, then heaves himself level again.
    const bad = k === 'buckle' ? legs[c.extra.leg ?? 0] : null;
    const give = bad ? ease(p / 0.16) * (1 - ease((p - 0.72) / 0.28)) : 0;
    const jolt = bad ? recoil(clamp01(p / 0.7), 2.2) * ease(p / 0.06) : 0;
    if (bad) {
      hips.position.x += bad.d * (0.34 * give + 0.08 * jolt);
      hips.position.z += bad.f * (0.26 * give + 0.05 * jolt);
      hips.position.y -= 0.52 * give + 0.12 * jolt;
      hips.rotation.x += bad.f * (0.3 * give + 0.09 * jolt);
      hips.rotation.z -= bad.d * (0.36 * give + 0.1 * jolt);
    }
    head.rotation.set(-0.187 - 0.156 * kick - 0.059 * fold, -0.307 * sin(c.yaw), 0.082 * sway + 0.194 * shotSide * kick + 0.222 * wobble);
    head.position.y = 0.78 + 0.079 * kick + 0.072 * step;
    if (bad) {
      head.rotation.x += 0.2 * give;
      head.rotation.y += bad.d * (bad.f > 0 ? 0.4 : 0.75) * give;
      head.rotation.z += bad.d * 0.16 * give + 0.1 * jolt;
    }
    const f = feel(t, k, p, c, 7.5);
    fun = f.mood;
    kickFoot = -1;
    puff = ahead = high = all = trot = 0;
    if (f.on) {
      laugh(t, f);
    } else if (k === 'die') {
      collapse(p);
    } else if (k === 'act') {
      play(c.extra.act, p);
    } else if (f.mood) {
      hips.position.y += f.hop * 0.8 - 1.1 * f.squash;
      hips.rotation.x += f.lean * 0.6;
      hips.rotation.z += f.roll * 0.6;
      head.rotation.y += f.look;
      if (k === 'fume') {
        kickFoot = 2;
        high = 0.4 * stamp(p);
      }
    } else if (k === 'idle' && c.extra.calm) {
      fidget(t);
    }
    act(
      fun
        || (bad && give > 0.1
          ? p < 0.42
            ? 'shock'
            : 'grit'
          : fold > 0.3
            ? 'shock'
            : recover && p < 0.68
              ? 'dazed'
              : strike
                ? kick > 0.33
                  ? 'chuckle'
                  : 'manic'
                : wind
                  ? p > 0.69
                    ? 'angry'
                    : p > 0.4 || p < 0
                      ? 'grit'
                      : 'wink'
                  : 'idle'),
    );
    for (const { i, d, f: front, thigh, shin, foot, port, loaded, empty } of legs) {
      const land = MARCH[i];
      // The first foot goes up as soon as he starts and hangs there: that is
      // the warning for whoever stands beside or behind him.
      const rise0 = i ? max(0, land - 0.154) : FIRST;
      const up = wind ? beat(p, rise0, i ? land - 0.046 : land - 0.2, land - 0.028, land) : 0;
      const planted = wind ? ease((p - land + 0.105) / 0.105) : brace;
      const fire = i === shot ? kick : 0;
      port.position.set(d * (0.9 + 0.119 * up), i < 2 ? 1.07 : 0.49, 0.82 - 0.332 * fire - 0.163 * (1 - brace) + 0.069 * cock);
      port.rotation.set(-0.148 * up - 0.102 * (1 - brace), d * (0.216 * up + 0.099 * (1 - brace)), 0);
      const sag = k === 'die' ? ease((p - 0.1 * i) / 0.3) : 0,
        toot = puff * max(0, sin(t * 15 - i * 1.5));
      port.position.z += 0.16 * toot;
      port.scale.setScalar(1 + 0.14 * toot);
      port.rotation.x += 0.55 * sag;
      const walk = m * d * front * (1 - brace),
        swing = sin(gait) * walk;
      const rise = max(0, walk * cos(gait)) * 0.258 + (i ? 0.483 : 0.75) * up + 0.421 * fire;
      foot.position.set(
        d * (1.077 - 0.107 * front + 0.238 * planted + 0.094 * up + 0.162 * fire),
        rise,
        front * (0.89 + 0.154 * planted + 0.247 * fire) + 0.287 * swing,
      );
      if (trot) {
        const s = p * 2 * PI + (d * front > 0 ? 0 : PI);
        foot.position.y += 0.3 * max(0, sin(s));
        foot.position.z += 0.32 * cos(s);
      }
      foot.position.y += all + (i === kickFoot ? high : 0);
      if (i === kickFoot) foot.position.z += ahead;
      if (k === 'die') foot.position.x += d * 0.42 * sag;
      // A tube goes dark as its rocket leaves and reloads in stamping order.
      const lead = strike ? i * SHOT - sec : wind ? i * SHOT + (1 - p) * WIND : 1;
      port.geometry = (strike && lead <= 0) || (k === 'recover' && p < 0.36 + i * 0.117) ? empty : loaded;
      if (bad) {
        // The bad foot skates out from under him. The rest stay nailed down.
        const own = bad.i === i ? give : 0;
        foot.position.x += d * 0.3 * own;
        foot.position.z += front * 0.24 * own;
      }
      foot.rotation.set(-0.26 * rise, -0.053 * d + d * (front > 0 ? 0.59 : 2.54), 0.257 * d * rise, 'YXZ');
      // Solve a two-link knee in its radial plane. Planting another
      // foot or lifting a cheek never drags the other toes along.
      hip
        .set(0.459 * d, 0, 0.329 * front)
        .applyQuaternion(hips.quaternion)
        .add(hips.position);
      ankle.set(0, 0.165, 0).applyQuaternion(foot.quaternion).add(foot.position);
      const x = ankle.x - hip.x,
        y = ankle.y - hip.y,
        z = ankle.z - hip.z;
      const r = Math.hypot(x, z),
        dist = Math.hypot(r, y);
      const out = Math.sqrt(max(0, link ** 2 - dist ** 2 / 4)) / dist;
      knee.lerpVectors(hip, ankle, 0.5);
      knee.x -= ((y * x) / r) * out;
      knee.z -= ((y * z) / r) * out;
      knee.y += r * out;
      between(thigh, hip, knee);
      between(shin, knee, ankle);
    }
  };
}
