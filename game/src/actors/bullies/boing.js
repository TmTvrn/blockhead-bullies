import * as T from 'three';
import { blue, gold, red } from '../../core/palette.js';
import { clamp01, ease } from '../../core/math.js';
import { ink } from '../kit/builder.js';
import { PI, sin, cos, max, abs, half, beat, recoil, knock, now, span } from '../kit/curves.js';
import { aloft, tumble, wear } from '../kit/body.js';
import { air } from '../kit/acts.js';
import { feel } from '../kit/feel.js';
import { DIP, offer } from '../../game/hums/teasing.js';
import { registerMask } from '../faces.js';

// Heavy lids and one buck tooth. The youngest of the Bonk family.
registerMask('boing', {
  eyes: ['low', 'low'],
  tense: ['drop', 'low'],
  side: 1,
  gasp: 1,
  teeth: [-25, -12, -6, -15, -5, -25, 7, -25, 8, -15, 26, -11, 17, -34, 4, -37, -14, -35],
});

const REST = 0.4,
  SOLE = 0.16,
  SIZE = 0.74;

export function buildBoing(part, body, face) {
  const foot = part(body, ({ drum }) => {
    drum(ink, 0, 0.035, 0, 0.4, 0.42, 0.07, 8);
    drum(red, 0, 0.115, 0, 0.42, 0.29, 0.09, 8);
  });
  const spring = part(body, ({ add }) => {
    const curve = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i * PI) / 6;
      curve.push(new T.Vector3(0.2 * cos(a), i / 24, 0.2 * sin(a)));
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(curve), 22, 0.1, 5, false), blue, 0, 0, 0);
  });
  // The cushion is a landing pad. It keeps its colours clear of the face so
  // the same red octagon reads from any side and from straight above.
  const head = part(body, ({ box, drum }) => {
    box(gold, 0, 0, 0, SIZE, SIZE, SIZE);
    drum(ink, 0, -0.39, 0, 0.25, 0.3, 0.05, 8);
    drum(ink, 0, 0.385, 0, 0.385, 0.385, 0.035, 8);
    drum(red, 0, 0.445, 0, 0.375, 0.31, 0.095, 8);
  });
  const badge = part(
    head,
    ({ poly }) => poly(ink, [-0.235, 0.13, -0.235, -0.02, 0, -0.215, 0.235, -0.02, 0.235, 0.13, 0, -0.065], 0, 0, 0, 0, -half),
    0,
    0.4965,
  );
  const act = face(head, SIZE);
  // Snores drift up over his head and always turn to the camera.
  const snores = [0, 1].map(() =>
    part(body, ({ poly }) =>
      poly(
        ink,
        [-0.12, 0.13, 0.12, 0.13, 0.12, 0.06, -0.03, -0.06, 0.12, -0.06, 0.12, -0.13, -0.12, -0.13, -0.12, -0.06, 0.03, 0.06, -0.12, 0.06],
        -0.025,
        0.05,
      ),
    ),
  );
  spring.name = 'spring';
  spring.matrixAutoUpdate = false;
  // How long the spring is, how far he is off the floor, how squashed, and
  // which way the head and the foot point. Every move adds to these.
  let coil, lift, fat, nod, tilt, turn, kick, mood;

  function doze(t) {
    const breath = 0.5 - 0.5 * cos(t * 1.9);
    coil -= 0.14 - 0.065 * breath;
    fat = 0.055 - 0.075 * breath;
    nod = 0.21 - 0.1 * breath;
    tilt = 0.13 + 0.035 * sin(t * 0.95);
    mood = 'blink';
  }

  function crouch(p, high) {
    // Eyes open first, then he sits down on his own spring.
    const q = ease((p - 0.1) / 0.6);
    coil += 0.05 * beat(p, 0, 0.1, 0.12, 0.3) - 0.29 * q + 0.012 * sin(p * 70) * q;
    fat = 0.13 * q;
    nod = -0.2 * q;
    if (high) {
      coil -= 0.06 * q;
      fat += 0.12 * q;
      nod -= 0.5 * q;
    }
    mood = p < 0.2 ? 'shock' : 'grit';
  }

  function cork(p) {
    // Up like a cork, a look down, then foot first.
    const go = beat(p, 0, 0.06, 0.16, 0.3),
      fall = ease((p - 0.7) / 0.1),
      peek = span(p, 0.3, 0.7);
    coil += 0.75 * go - 0.12 * peek + 0.45 * fall;
    fat = -0.2 * go + 0.1 * peek - 0.1 * fall;
    nod = 0.55 * peek + 0.1 * fall;
    turn = 0.7 * sin(p * 24) * peek * (1 - fall);
    kick = 0.5 * go - 0.5 * peek;
    tilt = 0.12 * sin(p * 30) * peek;
    mood = p < 0.3 ? 'haha' : p < 0.7 ? 'smug' : 'bellow';
  }

  function leap(p, w) {
    const long = beat(p, 0, 0.17, 0.26, 0.52),
      tuck = beat(p, 0.24, 0.5, 0.6, 0.86),
      reach = ease((p - 0.68) / 0.32);
    coil += -0.29 * w + 0.42 * long - 0.17 * tuck + 0.17 * reach;
    lift = 0.23 * tuck;
    fat = 0.13 * w - 0.13 * long - 0.05 * reach;
    nod = -0.2 * w + 0.24 * long - 0.1 * tuck - 0.09 * reach;
    kick = 0.62 * long - 0.7 * tuck - 0.12 * reach;
    mood = p < 0.6 ? 'chuckle' : 'shock';
  }

  function touchDown(p, high) {
    const hit = beat(p, 0, 0.24, 0.3, 0.62),
      fall = 1 - ease(p / 0.2),
      ring = recoil(clamp01((p - 0.55) / 0.45), 1);
    coil += 0.17 * fall - 0.32 * hit + 0.1 * ring;
    fat = -0.05 * fall + 0.24 * hit - 0.1 * ring;
    nod = -0.09 * fall + 0.17 * hit;
    tilt = 0.1 * ring;
    kick = -0.12 * fall;
    if (high) {
      // Rattled to the last tooth by his own landing.
      const dizzy = beat(p, 0.2, 0.3, 0.7, 0.95);
      coil -= 0.12 * dizzy;
      tilt += 0.38 * dizzy * sin(p * 22);
      nod += 0.3 * dizzy * cos(p * 22);
    }
    mood = p < 0.55 ? 'grit' : 'idle';
    if (high) mood = p < 0.2 ? 'grit' : p < 0.85 ? 'dazed' : 'idle';
  }

  function flatten(p) {
    const flat = beat(p, 0, 0.26, 0.4, 0.56),
      over = beat(p, 0.42, 0.62, 0.66, 1);
    coil += -0.385 * flat + 0.36 * over;
    fat = 0.6 * flat - 0.2 * over;
    mood = 'shock';
  }

  function play(what, p) {
    if (what === 'toss') {
      // A header, a proud look up, and a catch on the cushion.
      const dip = span(p, 0.08, 0.2, 0.1),
        pop = beat(p, 0.17, 0.25, 0.3, 0.48),
        grab = knock(p, 0.89, 0.13);
      coil += -0.2 * dip + 0.32 * pop - 0.2 * grab;
      fat = 0.12 * dip - 0.12 * pop + 0.14 * grab;
      nod = -0.55 * span(p, 0.32, 0.8, 0.14);
      tilt = 0.1 * sin(p * PI * 4) * span(p, 0.35, 0.8, 0.1);
      mood = pop > 0.4 ? 'haha' : grab > 0.3 ? 'grit' : 'smug';
    } else if (what === 'bounce') {
      const up = air(p),
        land = knock(p, 0.5, 0.17);
      lift = 0.62 * up;
      coil += 0.12 * up - 0.27 * land;
      fat = 0.24 * land - 0.06 * up;
      kick = 0.35 * sin(p * PI * 2);
      nod = 0.12 - 0.25 * up;
      tilt = 0.1 * sin(p * PI * 2);
      mood = land > 0.2 || up < 0.5 ? 'haha' : 'chuckle';
    } else {
      // As tall as a spring can stand, swaying, and still pretending to hand it over.
      const dare = offer(p);
      coil += 0.36 - DIP.boing * dare;
      tilt = 0.24 * sin(p * PI * 2);
      nod = 0.28 * dare + 0.1;
      mood = dare > 0.4 ? 'smug' : 'haha';
    }
  }

  function nap(u) {
    // He nods off on his own spring, and it wakes him every time.
    const sag = ease(u / 0.75) * (1 - ease((u - 0.84) / 0.03)),
      jolt = beat(u, 0.84, 0.87, 0.89, 0.98);
    coil -= 0.17 * sag - 0.22 * jolt;
    fat += 0.05 * sag;
    nod += 0.3 * sag;
    tilt += 0.2 * sag;
    mood = u < 0.3 ? 'sleepy' : u < 0.84 ? 'blink' : u < 0.95 ? 'shock' : 'idle';
  }

  return (t, k, p, m, w, c) => {
    const sleep = k === 'sleep',
      strike = k === 'strike',
      recover = k === 'recover',
      squash = k === 'squash',
      wind = k === 'wind';
    const sky = strike && c.mode === 'sky',
      f = feel(t, k, p, c, 13);
    coil = REST;
    lift = fat = nod = tilt = turn = kick = 0;
    mood = 'idle';
    if (sleep) {
      doze(t);
    } else if (wind) {
      crouch(p, c.mode === 'sky');
    } else if (sky) {
      cork(p);
    } else if (strike) {
      leap(p, w);
    } else if (recover) {
      touchDown(p, c.mode === 'sky');
    } else if (squash) {
      flatten(p);
    } else if (k === 'stun' || k === 'die') {
      const loose = 1 - ease((p - 0.6) / 0.4);
      coil -= 0.05 * loose;
      tilt = 0.34 * loose * sin(p * PI * 4);
      nod = 0.16 * loose;
      mood = 'dazed';
    }
    // Idle jiggle. A landing or a bounce fades back into it.
    if (k === 'act') {
      play(c.extra.act, p);
    } else if (f.on) {
      coil += 0.13 * f.ha - 0.07;
      nod = -0.32 * f.back + 0.2 * (1 - f.back);
      tilt = 0.16 * sin(t * 3.7);
      mood = f.mood;
    } else if (f.mood) {
      coil -= 0.9 * f.squash;
      turn = f.look;
      mood = f.mood;
      if (k === 'held') {
        coil += 0.12 + 0.16 * sin(t * 17);
        kick = 0.7 * sin(t * 17);
      } else if (k === 'thrown') {
        coil += 0.3;
        kick = 0.6 * sin(t * 31);
      }
    }
    const asleep = k === 'idle' && c.extra.calm ? now(t, 8.5, 0.62 * 8.5) : -1;
    if (asleep >= 0) nap(asleep);
    const rest =
      k === 'act' || f.mood || asleep >= 0
        ? 0
        : recover
          ? ease((p - 0.55) / 0.45)
          : squash
            ? ease((p - 0.7) / 0.3)
            : sleep || wind || strike || k === 'stun' || k === 'die'
              ? 0
              : 1;
    if (rest) {
      const calm = c.extra.awake === false ? 1 : 0,
        step = abs(sin(t * 9)) * m;
      coil += rest * (0.028 * sin(t * 4.4) - 0.05 * calm + 0.1 * step);
      fat -= rest * (0.03 * sin(t * 4.4) + 0.04 * step);
      tilt += rest * (0.045 * sin(t * 2.2) + 0.1 * m * sin(t * 9));
      nod += rest * (0.05 + 0.08 * calm);
      turn = rest * 0.12 * sin(t * 1.3) * (1 - m);
    }
    if (k === 'die') {
      coil = REST + 0.75 * beat(p, 0.02, 0.3, 0.5, 1);
      tilt = 0.3 * sin(p * 9);
      nod = 0;
    }
    const tall = 1 - fat,
      wide = 1 + 0.58 * fat;
    const lean = SIZE * 0.5 * sin(abs(nod) + abs(tilt)) * 0.55;
    const y = lift + SOLE + coil + SIZE * 0.5 * tall + lean * (sleep ? 0.6 : 1);
    head.position.set(-0.16 * sin(tilt), y, 0.14 * sin(nod));
    head.rotation.set(nod, turn, tilt);
    head.scale.set(wide, tall, wide);
    // The arrow always points down the screen, whichever way he faces.
    badge.rotation.set(0, -c.yaw - turn, 0);
    const back = -0.17 * sin(kick);
    foot.position.set(0, lift + 0.42 * abs(sin(kick)), back);
    foot.rotation.x = kick;
    // Shear the coil between the foot and the chin so neither end comes loose.
    const root = foot.position.y + SOLE * cos(kick) - 0.02,
      z = back + SOLE * sin(kick);
    spring.matrix.set(1, head.position.x, 0, 0, 0, max(0.012, y - SIZE * 0.5 * tall - root), 0, root, 0, head.position.z - z, 1, z, 0, 0, 0, 1);
    spring.matrixWorldNeedsUpdate = true;
    for (let i = 0; i < 2; i++) {
      const puff = snores[i];
      puff.visible = sleep;
      const u = (t * 0.42 + i * 0.5) % 1,
        s = 0.55 + 0.9 * u;
      const a = -c.yaw,
        sx = 0.32 + 0.3 * u + 0.06 * sin(u * 9);
      puff.position.set(cos(a) * sx, 1.35 + 0.75 * u, -sin(a) * sx);
      puff.rotation.set(-0.5, a, 0.16 * sin(u * 7), 'YXZ');
      puff.scale.setScalar(s * ease(u / 0.15) * (1 - ease((u - 0.75) / 0.25)) + 0.001);
    }
    if (k === 'die') {
      // The head leaves first. The foot hears about it later.
      tumble(body, p, c, 1.3, 1.1);
    } else if (!aloft(body, k, t, p, c, 0.85)) wear(body, f, 0.3);
    act(mood);
  };
}
