import * as T from 'three';
import { blue, gold, ivory, red } from '../../core/palette.js';
import { ease, mix } from '../../core/math.js';
import { DIP, offer } from '../../game/hums/teasing.js';
import { registerMask } from '../faces.js';
import { back, jab, stamp } from '../kit/acts.js';
import { aloft, tumble, wear } from '../kit/body.js';
import { ink, joint } from '../kit/builder.js';
import { PI, abs, beat, clock, cos, half, knock, max, now, recoil, sides, sin, span } from '../kit/curves.js';
import { feel } from '../kit/feel.js';

registerMask('achoo', {
  // Puffy lids up top, and what little mouth shows under the barrel
  eyes: ['drop', 'low'],
  tense: ['pinch', 'pinch'],
  side: 1,
  gasp: 2,
  muzzled: true,
  teeth: [-41, -56, -29, -46, -14, -51, 0, -47, 14, -52, 28, -46, 41, -55, 29, -59, 12, -56, -2, -59, -16, -56, -30, -60],
});

export function buildAchoo(part, body, face) {
  const rig = joint(body);
  const belly = part(
    rig,
    ({ shell, box }) => {
      shell([
        [-0.3, 0.4, 0.34, blue],
        [-0.06, 0.52, 0.42, blue],
        [0.2, 0.46, 0.38, blue],
      ]);
      box(ink, 0, -0.1, 0, 1.08, 0.09, 0.88);
    },
    0,
    0.44,
  );
  // The neck hinge sits low and far back, so a lean really swings the muzzle up.
  const neck = joint(rig, 0, 0.6, -0.12);
  const head = part(neck, ({ box }) => box(gold, 0, 0, 0, 1.24, 1.24, 1.2), 0, 0.57, 0.12);
  const act = face(head, 1.24, 0.607);
  head.getObjectByName('face').position.y = 0.13;
  const brows = sides.map((d) => part(head, ({ box }) => box(ink, 0, 0, 0, 0.42, 0.13, 0.15), 0.3 * d, 0.6, 0.59));
  // An ice pack for the fever. It sits loose, so it lags every jolt.
  const pack = part(
    head,
    ({ box, shell }) => {
      shell([
        [0, 0.34, 0.31, blue],
        [0.1, 0.37, 0.34, blue],
        [0.22, 0.22, 0.2, blue],
      ]);
      box(ink, 0, 0.27, 0, 0.2, 0.12, 0.2);
    },
    0.12,
    0.62,
    -0.1,
  );
  const tears = sides.map((d) =>
    part(head, ({ poly }) => poly(ivory, [-0.075, 0, 0, 0.17, 0.075, 0, 0.045, -0.09, -0.045, -0.09], 0, 0.05), 0.45 * d, 0.1, 0.6),
  );
  // Two pieces: a bag that fills and a mouth that spits. The swelling runs
  // from one to the other, which is the whole sneeze.
  const bag = part(
    head,
    ({ drum }) => {
      drum(ink, 0, 0, 0.03, 0.4, 0.4, 0.08, 8, half, 0, PI / 8);
      drum(red, 0, 0, 0.2, 0.33, 0.38, 0.3, 8, half, 0, PI / 8);
    },
    0,
    -0.17,
    0.6,
  );
  const mouth = part(
    head,
    ({ drum, add }) => {
      drum(red, 0, 0, -0.17, 0.36, 0.4, 0.2, 8, half, 0, PI / 8);
      drum(ink, 0, 0, -0.06, 0.45, 0.45, 0.06, 8, half, 0, PI / 8);
      const lip = [
        [0.4, -0.24],
        [0.5, -0.18],
        [0.5, 0],
        [0.34, 0],
        [0.34, -0.1],
      ].map(([x, y]) => new T.Vector2(x, y));
      add(new T.LatheGeometry(lip, 8, PI / 8), red, 0, 0, 0.2, half);
      add(new T.CircleGeometry(0.37, 8, PI / 8), ink, 0, 0, 0.12);
    },
    0,
    -0.17,
    1.05,
  );
  mouth.name = 'muzzle';
  const arms = sides.map((d) =>
    part(
      rig,
      ({ box }) => {
        box(blue, 0, -0.13, 0, 0.19, 0.3, 0.2);
        box(red, 0, -0.36, 0.02, 0.3, 0.26, 0.32);
        box(red, -0.17 * d, -0.33, 0.08, 0.1, 0.16, 0.18);
      },
      0.56 * d,
      0.62,
      0,
    ),
  );
  const feet = sides.map(() =>
    part(body, ({ shell }) =>
      shell([
        [0, 0.25, 0.33, ink, 0.1],
        [0.07, 0.25, 0.33, red, 0.1],
        [0.19, 0.22, 0.27, red, 0.07],
        [0.25, 0.17, 0.17, red, -0.03],
      ]),
    ),
  );

  // Where a hand goes: x out from the shoulder, up, and ahead of him. The arm
  // stretches to get there. Nobody has ever complained.
  const reach = (i, x, y, z, w = 1) => {
    const a = arms[i],
      dx = x * sides[i] - a.position.x,
      dy = y - a.position.y,
      dz = z - a.position.z;
    const l = Math.hypot(dx, dy, dz);
    a.rotation.set(mix(a.rotation.x, -Math.atan2(dz, Math.hypot(dx, dy)), w), 0, mix(a.rotation.z, Math.atan2(dx, -dy), w), 'ZXY');
    a.scale.y = mix(a.scale.y, max(0.7, l / 0.46), w);
  };

  // The sneeze, the walk and everything else he does for a living.
  function work(t, k, p, m, c, age) {
    const wind = k === 'wind',
      strike = k === 'strike',
      recover = k === 'recover',
      stun = k === 'stun',
      idle = k === 'idle' ? 1 : 0;
    // ah, ah, AAAH. Every breath falls most of the way back, so there are
    // three separate silhouettes. The whip fits in the last tenth: the muzzle
    // is level again exactly when the shot leaves.
    const one = wind ? beat(p, 0.01, 0.1, 0.17, 0.27) : 0,
      two = wind ? beat(p, 0.3, 0.41, 0.48, 0.575) : 0;
    const three = wind ? ease((p - 0.61) / 0.15) : 0,
      whip = wind ? ease((p - 0.905) / 0.095) : 0,
      big = three * (1 - whip);
    const full = (wind ? 0.12 * ease(p / 0.1) + 0.14 * ease((p - 0.3) / 0.1) : 0) * (1 - whip);
    const swell = 0.34 * one + 0.62 * two + big + full;
    const shake = wind && c.mode === 'fan' ? big * sin(p * 60) : 0;
    const tremble = c.reduce ? 0 : (0.25 * two + big) * sin(p * 150) + 7 * shake;
    // The shot throws his head past level and the rest of him the other way.
    const snap = strike ? beat(p, 0, 0.13, 0.3, 0.95) : 0;
    const kick = strike ? ease(p / 0.42) : recover ? 1 - ease((p - 0.42) / 0.5) : 0;
    const blast = strike ? beat(p, -0.01, 0.05, 0.12, 0.5) : 0;
    const skid = strike ? beat(p, 0, 0.16, 0.6, 1.1) : 0;
    const woozy = strike ? ease((p - 0.45) / 0.5) : recover ? 1 - ease((p - 0.3) / 0.22) : stun ? 1 - ease((p - 0.7) / 0.3) : 0;
    const orbit = t * 11;
    const sniff = recover ? beat(p, 0.5, 0.57, 0.62, 0.7) + 0.8 * beat(p, 0.72, 0.78, 0.82, 0.92) : 0;
    const itch = idle ? beat(t % 3.7, 2.2, 2.32, 2.7, 3) * ease(age / 0.5) : 0; // a false alarm now and then
    const gait = t * 12,
      walk = max(m, recover ? beat(p, 0.4, 0.5, 0.85, 0.96) : 0),
      busy = abs(sin(gait));
    const breath = (1 - swell) * idle * sin(t * 2.6);

    rig.position.set(
      0.05 * walk * sin(gait) + 0.02 * tremble,
      0.02 * breath + 0.05 * one + 0.1 * two + 0.17 * big - 0.09 * snap - 0.05 * skid + 0.05 * walk * busy - 0.06 * woozy + 0.04 * sniff,
      -0.08 * one - 0.15 * two - 0.34 * big - 0.62 * kick,
    );
    rig.rotation.set(-0.1 * one - 0.17 * two - 0.36 * big - 0.24 * skid, 0, 0.06 * walk * sin(gait) + 0.05 * woozy * sin(orbit));
    const fat = 1 + 0.05 * one + 0.09 * two + 0.18 * big;
    belly.scale.set(fat, 1 + 0.05 * two + 0.12 * big - 0.14 * snap, fat);

    neck.rotation.set(
      -0.2 * one
        - 0.36 * two
        - 0.74 * big
        - 0.1 * full
        + 0.32 * snap
        - 0.3 * sniff
        - 0.14 * itch
        + 0.14 * woozy * cos(orbit)
        + 0.05 * breath
        + 0.12 * woozy,
      0.03 * tremble + 0.16 * woozy * sin(orbit) + 0.05 * sin(t * 1.3) * (1 - swell) * idle,
      0.035 * tremble + 0.2 * woozy * sin(orbit + 0.7) + 0.05 * walk * sin(gait),
    );
    neck.position.y = 0.6 + 0.05 * two + 0.1 * big - 0.06 * snap;
    head.scale.set(1 - 0.05 * big + 0.07 * snap, 1 + 0.05 * two + 0.1 * big - 0.1 * snap, 1 - 0.04 * big);

    const toss = strike ? beat(p, 0.0, 0.22, 0.26, 0.62) : 0;
    pack.position.set(0.12, 0.62 + 0.6 * toss + 0.03 * busy * walk, -0.1 - 0.06 * two - 0.12 * big);
    pack.rotation.set(-0.1 * two - 0.2 * big - 1.1 * toss, 0.3, 0.1 * woozy * sin(orbit + 1.6) + 0.35 * toss);
    pack.scale.y = 1 + 0.1 * breath - 0.2 * big + 0.3 * toss;

    const inflate = 0.15 * one + 0.3 * two + 0.62 * big + 0.14 * full + 0.05 * tremble + 0.1 * itch + 0.12 * sniff;
    bag.scale.set(1 + inflate - 0.16 * blast, 1 + inflate - 0.16 * blast, 1 + 0.22 * inflate + 0.3 * blast);
    // Pinched shut while it builds, blown wide by the blast, then flapping.
    const flare = 0.3 * blast - 0.09 * two - 0.2 * big - 0.1 * sniff + (strike ? 0.13 * recoil(max(0, (p - 0.12) / 0.88), 3) : 0);
    mouth.scale.set(1 + flare, 1 + flare, 1 - 0.12 * blast);
    mouth.position.z = 1.05 + 0.1 * inflate + 0.17 * blast - 0.15 * sniff;

    for (let i = 0; i < 2; i++) {
      const d = sides[i];
      brows[i].position.y = 0.6 + 0.02 * one + 0.05 * two + 0.06 * big - 0.12 * snap - 0.07 * whip + 0.03 * breath;
      brows[i].rotation.z = -d * (0.26 + 0.16 * two + 0.3 * big - 0.55 * (whip + snap));
      const drop = (t * 0.45 + i * 0.5) % 1; // one eye, then the other
      tears[i].position.set((0.45 + 0.22 * blast) * d, 0.14 - 0.34 * ease(drop) - 0.1 * blast, 0.6);
      const wet = ease(drop / 0.1) * (1 - ease((drop - 0.75) / 0.25)) * (1 + 0.5 * swell);
      tears[i].scale.setScalar(max(0.01, wet * (1 - 0.6 * blast)));
      // Arms count along: a shrug, a jazz hand, both straight up.
      const wipe = i ? sniff : 0;
      arms[i].rotation.set(
        0.3 * walk * d * sin(gait) - 1.9 * wipe + 0.8 * snap + 0.9 * skid - 0.15 * woozy,
        -0.5 * wipe,
        d * (0.28 + 0.5 * one + 1.05 * two + 2.35 * big + 0.1 * tremble + 0.75 * skid + 0.3 * woozy - 0.7 * wipe),
      );
      arms[i].scale.y = 1 + 0.25 * two + 0.75 * big;
      arms[i].position.set(d * (0.56 * fat + 0.1 * big - 0.1 * wipe), 0.62 + 0.05 * two + 0.14 * big + 0.1 * wipe, 0.12 * wipe);
      // Toes leave the floor on the big breath and heels plough on the recoil.
      const toes = 0.12 * one + 0.24 * two + 0.5 * big + 0.42 * skid,
        lift = 0.17 * walk * max(0, d * sin(gait));
      feet[i].rotation.set(-toes, d * (0.2 + 0.16 * skid), 0);
      feet[i].position.set(
        d * (0.31 + 0.1 * skid + 0.03 * big),
        lift + sin(toes) * 0.23,
        0.02 - 0.62 * kick + 0.14 * skid - 0.14 * walk * d * cos(gait),
      );
    }
    return stun
      ? 'dazed'
      : wind
        ? big > 0.55 || two > 0.6 || whip > 0.3
          ? 'grit'
          : one > 0.4 || (p > 0.27 && p < 0.42) || p > 0.57
            ? 'shock'
            : 'angry'
        : strike
          ? p < 0.42
            ? 'stun'
            : 'dazed'
          : recover
            ? sniff > 0.35
              ? 'blink'
              : p < 0.5
                ? 'dazed'
                : 'idle'
            : itch > 0.4
              ? 'grit'
              : 'idle';
  }

  function burst(p, c) {
    // All that air has to go somewhere.
    const leak = p < 0.2 ? 1 : 1 - ease((p - 0.2) / 0.8);
    head.scale.multiplyScalar(0.72 + 0.5 * leak);
    bag.scale.setScalar(0.6 + 1.1 * leak);
    mouth.scale.setScalar(1 + 0.35 * sin(p * 60) * leak);
    reach(0, 1, 1.2, 0.2);
    reach(1, 1, 1.2, 0.2);
    tumble(body, p, c, 1.9, 0.9, 0.8);
  }

  // Overhead or in the air: everything he has is waving.
  function struggle(t, k, f) {
    const wild = k === 'thrown' ? 27 : 15;
    for (let i = 0; i < 2; i++) {
      const d = sides[i],
        s = sin(t * wild + i * PI);
      if (k === 'held') reach(i, 0.95 + 0.12 * s, 0.8 + 0.3 * s, 0.35);
      else reach(i, 1.2, 1.1 + 0.12 * s, 0.1);
      feet[i].rotation.x = 0.9 * s;
      feet[i].position.z += 0.25 * s;
      feet[i].position.y = 0.08 + 0.1 * s * d;
    }
    bag.scale.multiplyScalar(k === 'held' ? 1.12 + 0.1 * sin(t * 9) : 0.8);
    neck.rotation.y += f.look * 0.6;
  }

  function laugh(t, p, f) {
    // He laughs until it goes up his nose.
    const tickle = span(p, 0.62, 0.76, 0.08),
      choo = beat(p, 0.77, 0.81, 0.84, 0.97),
      fun = 1 - max(tickle, choo);
    neck.rotation.x += (-0.24 * f.back + 0.12) * fun - 0.5 * tickle + 0.55 * choo;
    neck.rotation.z += 0.1 * sin(t * 3.7) * fun;
    head.scale.y *= 1 + 0.05 * f.ha * fun - 0.1 * choo;
    bag.scale.multiplyScalar(1 + 0.06 * f.ha + 0.38 * tickle - 0.12 * choo);
    mouth.scale.multiplyScalar(1 + 0.3 * choo - 0.12 * tickle);
    pack.position.y += 0.09 * f.ha + 0.4 * choo;
    rig.position.z -= 0.24 * choo;
    body.position.y += 0.06 * choo;
    reach(1, 1.05, 1.12 + 0.05 * f.ha, 1.05, fun);
    reach(0, 0.86, 0.5 + 0.08 * f.ha, 0.5, fun); // points, and holds his belly
    return choo > 0.25 ? 'stun' : tickle > 0.4 ? 'shock' : f.mood;
  }

  function emote(t, k, p, f) {
    neck.rotation.y += f.look * 0.8;
    head.scale.y *= 1 - f.squash * 0.6;
    const up = max(0, -f.squash) * 4;
    for (let i = 0; i < 2; i++) {
      if (k === 'panic') reach(i, 0.6 + 0.16 * sin(t * 31 + i), 1.35 + 0.18 * cos(t * 27 + i * 2), 0.3);
      else if (k === 'fume') reach(i, 0.62, 0.25 + 0.12 * sin(t * 30), -0.05);
      else arms[i].rotation.z += sides[i] * 1.7 * up;
      if (k === 'fume') feet[i].position.y += i ? 0.3 * stamp(p) : 0;
    }
  }

  const acts = {
    toss(p) {
      const dip = span(p, 0.06, 0.17, 0.1),
        up = beat(p, 0.15, 0.25, 0.3, 0.5),
        wait = span(p, 0.4, 0.8, 0.12),
        grab = knock(p, 0.9, 0.12);
      const y = 1.72 - 0.62 * dip + 0.3 * up + 0.1 * wait - 0.5 * grab;
      reach(0, 0.4, y, 0.28);
      reach(1, 0.4, y, 0.28);
      neck.rotation.x -= 0.3 * wait + 0.2 * up - 0.12 * dip;
      rig.position.y += 0.13 * up - 0.13 * dip - 0.12 * grab;
      for (const foot of feet) foot.rotation.x += 0.4 * up;
      return up > 0.3 || (wait > 0.4 && p < 0.7) ? 'haha' : dip > 0.4 || grab > 0.4 ? 'grit' : 'smug';
    },
    pass(p) {
      const lean = span(p, 0.05, 0.12, 0.07),
        out = beat(p, 0.12, 0.2, 0.26, 0.42),
        grab = knock(p, 0.75, 0.13),
        ready = span(p, 0.45, 0.72, 0.1);
      const z = 0.55 - 0.3 * lean + 0.62 * out + 0.3 * ready - 0.2 * grab;
      reach(0, 0.36, 0.9, z);
      reach(1, 0.36, 0.9, z);
      rig.rotation.x += 0.16 * out - 0.1 * lean - 0.14 * grab;
      rig.position.z += 0.1 * out - 0.12 * grab;
      return out > 0.2 || p < 0.5 ? 'haha' : grab > 0.3 ? 'grit' : 'smug';
    },
    tease(p) {
      // Up on his toes. Down it comes, nearly, and up it goes.
      const low = offer(p);
      reach(1, mix(0.1, 0.32, low), 2.2 - DIP.achoo * low, mix(0.12, 0.95, low));
      reach(0, 0.5, 0.5, 0.05);
      rig.position.y += 0.12 * (1 - low);
      neck.rotation.x += 0.24 * low - 0.1;
      neck.rotation.z -= 0.1 * sin(p * 2 * PI);
      for (const foot of feet) {
        foot.rotation.x = 0.42 * (1 - low);
        foot.position.y += 0.09 * (1 - low);
      }
      return low > 0.5 ? 'wink' : 'haha';
    },
    poke(p) {
      const lean = back(p),
        out = jab(p);
      reach(1, 0.78, 0.85, 0.55 - 0.26 * lean + 0.62 * out);
      reach(0, 0.62, 0.34, -0.05);
      rig.rotation.y = -0.2 * out + 0.12 * lean;
      rig.position.z += 0.12 * out;
      neck.rotation.x += 0.1;
      return out > 0.3 ? 'haha' : 'smug';
    },
  };

  // Everybody has done it. Not everybody has this much nose.
  function pick(t, dig) {
    const deep = span(dig, 0.1, 0.5, 0.1),
      found = span(dig, 0.55, 0.82, 0.06),
      flick = beat(dig, 0.84, 0.88, 0.9, 0.97);
    const y = 0.98 + 0.06 * sin(t * 17) * deep,
      x = 0.08 + 0.06 * cos(t * 17) * deep;
    reach(
      1,
      mix(x, 0.5, max(found, flick)),
      mix(y, 1.15, found) - 0.2 * flick,
      mix(1.42 - 0.22 * deep, 0.95, max(found, flick)) + 0.3 * flick,
      span(dig, 0.04, 0.96, 0.06),
    );
    neck.rotation.x -= 0.16 * deep;
    neck.rotation.y += 0.34 * found;
    neck.rotation.z += 0.12 * sin(t * 8.5) * deep;
    bag.scale.multiplyScalar(1 + 0.13 * deep * (0.6 + 0.4 * sin(t * 17)));
    return flick > 0.3 ? 'haha' : found > 0.4 ? 'smug' : deep > 0.4 ? 'grit' : 'idle';
  }

  const since = clock();
  return (t, k, p, m, _w, c) => {
    for (const a of arms) a.rotation.order = 'XYZ';
    let mood = work(t, k, p, m, c, since(t, k));
    const f = feel(t, k, p, c, 10);
    if (k === 'die') burst(p, c);
    else if (aloft(body, k, t, p, c, 0.95, 0.6)) {
      struggle(t, k, f);
      mood = f.mood;
    } else {
      wear(body, f, 0.3);
      const dig = k === 'idle' && c.extra.calm ? now(t, 9.5, 3.6, 3.9) : -1;
      if (f.on) mood = laugh(t, p, f);
      else if (f.mood) {
        emote(t, k, p, f);
        mood = f.mood;
      } else if (k === 'act') mood = acts[c.extra.act]?.(p) ?? acts.poke(p);
      else if (dig >= 0) mood = pick(t, dig);
    }
    act(mood);
  };
}
