import * as T from 'three';
import { blue, gold, red } from '../../core/palette.js';
import { wrapAngle, clamp01, ease } from '../../core/math.js';
import { registerMask } from '../faces.js';
import { ink } from '../kit/builder.js';
import { PI, sin, cos, max, abs, half, sides, beat, recoil, knock, now, span } from '../kit/curves.js';
import { tumble, wear } from '../kit/body.js';
import { feel } from '../kit/feel.js';

registerMask('bonk', {
  // A spring pulled a little too tight
  eyes: ['high', 'blade'],
  tense: ['glare', 'hook'],
  side: 1,
  gasp: 1,
  teeth: [-38, -29, -26, -8, -14, -16, 0, -6, 13, -16, 26, -9, 39, -30, 25, -24, 13, -34, 0, -23, -14, -33, -25, -22],
});

export function buildBonk(part, body, face) {
  const foot = part(body, ({ drum, poly }) => {
    drum(ink, 0, 0.053, 0, 0.79, 0.84, 0.066, 8);
    drum(blue, 0, 0.134, 0, 0.84, 0.816, 0.103, 8);
    drum(red, 0, 0.25, 0, 0.782, 0.696, 0.213, 8);
    drum(red, 0, 0.425, 0, 0.695, 0.495, 0.141, 8);
    drum(red, 0, 0.551, 0, 0.495, 0.495, 0.114, 8);
    // Boing wears this same badge on his head. Bonk only shows his when the
    // hammer sticks and his foot ends up in the air.
    drum(red, 0, 0.016, 0, 0.66, 0.69, 0.02, 8);
    poly(ink, [-0.42, -0.23, -0.42, 0.04, 0, 0.38, 0.42, 0.04, 0.42, -0.23, 0, 0.12], 0, 0, 0, 0.002, half);
  });
  const spring = part(
    body,
    ({ add }) => {
      const curve = [];
      for (let i = 0; i <= 50; i++) {
        const a = (i * PI) / 10;
        curve.push(new T.Vector3(0.354 * cos(a), i / 50, 0.354 * sin(a)));
      }
      add(new T.TubeGeometry(new T.CatmullRomCurve3(curve), 26, 0.112, 5, false), blue, 0, 0, 0);
    },
    0,
    0.548,
  );
  const head = part(body, ({ box, drum, poly }) => {
    box(gold, 0, 0, 0, 1.126, 1.126, 1.126);
    // Crimp the last coil under the chin. A black striking cap and the
    // forked tail keep the two ends distinct through the head swing.
    drum(ink, 0, -0.597, 0, 0.405, 0.509, 0.144, 8);
    drum(red, -0.779, 0, 0, 0.36, 0.384, 0.498, 8, 0, 0, half);
    drum(red, -1.207, 0, 0, 0.534, 0.617, 0.479, 8, 0, 0, half);
    drum(ink, -1.493, 0, 0, 0.624, 0.594, 0.149, 8, 0, 0, half);
    poly(red, [0.515, 0.379, 0.94, 0.373, 1.257, 0.242, 1.429, 0.047, 1.19, -0.153, 0.97, -0.073, 0.788, -0.072, 0.515, -0.265], -0.349, 0.698);
  });
  const claw = part(
    head,
    ({ poly }) => {
      for (const d of sides)
        poly(red, [-0.079, 0.195, 0.138, 0.113, 0.39, -0.184, 0.568, -0.66, 0.465, -0.66, 0.212, -0.35, -0.033, -0.226], 0.208 * d - 0.143, 0.286);
    },
    1.2,
    0.08,
  );
  const act = face(head, 1.126);
  const pin = new T.Vector3(),
    chin = new T.Vector3();
  head.rotation.order = 'YXZ';
  // Shear along the spring's axis to keep both ends attached during the swing.
  spring.name = 'spring';
  spring.matrixAutoUpdate = false;
  // Everything he does for fun is a pose of the hammer: how it hangs, how high,
  // where it points and how far it reaches.
  let dAng, dy, dYaw, dNod, reach, fun;

  function spin(k, p) {
    const low = k === 'wind' ? ease(p / 0.35) : k === 'strike' ? 1 : k === 'recover' ? 1 - ease(p / 0.16) : 0;
    const cock = k === 'wind' ? ease((p - 0.12) / 0.5) + 0.12 * beat(p, 0.72, 0.84, 0.88, 1) : 0,
      go = k === 'strike' ? ease(p / 0.9) : 0;
    // Coiled up like a discus thrower, then once round at shin height.
    dAng = 0.62 * low;
    dy = -0.92 * low;
    dYaw = -1.9 * cock - (k === 'strike' ? 1.9 * (1 - ease(p / 0.1)) : 0) + go * 4 * PI;
    dNod = 0.1 * low;
    fun = k === 'wind' ? (p < 0.55 ? 'smug' : 'angry') : k === 'strike' ? 'bellow' : '';
    if (k === 'recover') {
      // It is hard to stop a hammer. It is harder to stop the room.
      const dizzy = beat(p, 0.05, 0.16, 0.6, 0.92),
        a = p * 30;
      dYaw = 2.2 * (1 - ease(p / 0.6)) * sin(a * 0.5);
      dAng = 0.34 * dizzy * sin(a) - 0.25 * dizzy;
      dNod = 0.24 * dizzy * cos(a);
      dy = -0.3 * dizzy;
      fun = p < 0.88 ? 'dazed' : 'idle';
    }
  }

  function play(what, p) {
    if (what === 'poke') {
      // The claw end, one tine, right in the belly.
      const lean = span(p, 0.2, 0.36, 0.12),
        jab = beat(p, 0.38, 0.5, 0.55, 0.78);
      dYaw = -1.25;
      dAng = 0.12 * lean - 0.12 * jab;
      dy = -1.15 - 0.05 * lean;
      reach = -0.35 * lean + 0.55 * jab;
      fun = jab > 0.3 ? 'haha' : 'smug';
    } else if (what === 'shove') {
      const back = span(p, 0.12, 0.3, 0.14),
        go = ease((p - 0.27) / 0.13) * (1 - ease((p - 0.62) / 0.3)),
        land = beat(p, 0.34, 0.4, 0.44, 0.62);
      dYaw = -0.55 * back + 1.6 * go;
      dAng = 0.75 * max(back, go);
      dy = -1.05 * max(back, go);
      reach = 0.25 * land;
      fun = land > 0.2 || (p > 0.4 && p < 0.75) ? 'haha' : back > 0.4 ? 'grit' : 'smug';
    } else {
      // Flat of the hammer up, like a waiter with a tray.
      const dip = span(p, 0.09, 0.2, 0.1),
        toss = beat(p, 0.18, 0.25, 0.3, 0.5),
        grab = knock(p, 0.89, 0.14);
      dAng = -1.12 + 0.2 * dip - 0.22 * toss + 0.16 * grab;
      dy = -0.05 - 0.32 * dip + 0.3 * toss - 0.3 * grab;
      dNod = -0.16 * span(p, 0.35, 0.8, 0.1);
      fun = toss > 0.4 || (p > 0.35 && p < 0.75) ? 'haha' : 'grit';
    }
  }

  function laugh(t, f) {
    // He cannot point without a finger, so the claw has to do.
    const jab = 1 - f.back;
    dYaw = -0.95 * jab + 0.1;
    dAng = 0.16 * sin(t * 19) * jab - 0.32 * f.back + 0.1 * f.ha;
    dy = -0.28 * jab - 0.1 + 0.12 * f.ha;
    dNod = -0.26 * f.back;
    reach = 0.16 * jab * abs(sin(t * 9.5));
    fun = f.mood;
  }

  function fidget(t) {
    // Two practice swings, a kiss for the hammer, and one enormous yawn.
    const swing = now(t, 9.4, 2.6, 1),
      yawn = now(t, 9.4, 2.1, 5.6);
    if (swing >= 0) {
      const tap = beat(swing, 0.04, 0.16, 0.2, 0.32) + beat(swing, 0.3, 0.42, 0.46, 0.58),
        love = beat(swing, 0.62, 0.72, 0.9, 1);
      dAng = 0.55 * tap - 0.2 * love;
      dy = -0.3 * tap;
      dYaw = 0.3 * love;
      dNod = 0.1 * tap;
      fun = love > 0.3 ? 'wink' : tap > 0.3 ? 'grit' : 'smug';
    } else if (yawn >= 0) {
      const gape = beat(yawn, 0, 0.35, 0.6, 0.9);
      dNod = -0.4 * gape;
      dy = 0.16 * gape - 0.2 * beat(yawn, 0.72, 0.85, 0.88, 1);
      dAng = -0.18 * gape;
      fun = yawn > 0.12 && yawn < 0.74 ? 'yawn' : 'sleepy';
    }
  }

  return (t, k, p, m, w, c) => {
    const sweep = c.mode === 'sweep',
      f = feel(t, k, p, c, 9.5, 0.9);
    const strike = k === 'strike' && !sweep,
      recover = k === 'recover' && !sweep;
    dAng = dy = dYaw = dNod = reach = 0;
    fun = '';
    if (sweep && k === 'wind') w = 0;
    // The hammer stays nailed to the floor and his foot flies up instead, sole
    // to the sky. He kicks, drops the foot, strains, then breaks loose.
    const stuck = recover ? 1 - ease((p - 0.587) / 0.12) : 0;
    const up = recover ? ease((p - 0.015) / 0.115) * (1 - ease((p - 0.47) / 0.1)) : 0;
    const daze = recover ? beat(p, 0.02, 0.13, 0.44, 0.54) : 0;
    const pull = recover ? beat(p, 0.47, 0.55, 0.58, 0.67) : 0;
    const pop = recover ? beat(p, 0.587, 0.69, 0.71, 0.915) : 0;
    const ring = recover ? recoil(clamp01((p - 0.663) / 0.337), 1.5) : 0;
    // The spring stretches before the hammer's heavy end swings through at .61.
    const hit = strike ? ease((p - 0.232) / 0.37) : stuck;
    const flight = strike ? beat(p, 0, 0.246, 0.304, 0.599) : 0;
    const quiver = sin(p * 66) * pull;
    // A parried hammer goes slack. The cap drops and rocks on its coil
    // while the face turns to the crowd, then springs back up to idle.
    const slack = k === 'stun' ? 1 - ease((p - 0.62) / 0.38) : 0;
    const nod = slack * sin(p * PI * 4) * (1 - p);
    if (sweep) {
      spin(k, p);
    } else if (k === 'act') {
      play(c.extra.act, p);
    } else if (f.on) {
      laugh(t, f);
    } else if (f.mood) {
      dYaw = f.look;
      dy = -1.4 * f.squash;
      dAng = k === 'fume' ? 0.5 * beat(p % 0.3, 0.02, 0.1, 0.14, 0.24) : k === 'notice' ? -0.3 * beat(p, 0.02, 0.2, 0.5, 1) : 0;
      fun = f.mood;
    } else if (k === 'idle' && c.extra.calm) {
      fidget(t);
    }
    const free = 1 - max(w, hit, flight);
    const sway = (0.047 * sin(t * 3.4) + 0.086 * m * sin(t * 11)) * free;
    const ang =
      sway
      - 0.532 * w
      + hit * 1.17
      - 0.655 * flight
      + 0.3 * daze
      + 0.03 * up * sin(p * 47)
      - 0.243 * pull
      - 0.386 * pop
      + 0.376 * ring
      + 0.055 * quiver
      + 0.49 * slack
      + 0.21 * nod
      + dAng;
    const y =
      2.285
      + free * (0.061 * sin(t * 4.9) + 0.125 * m * sin(t * 12))
      - w * 0.747
      - hit * 0.566
      + 0.334 * flight
      - 0.13 * daze
      + 0.111 * pull
      + 0.413 * pop
      + 0.244 * ring
      - 0.64 * slack
      + 0.16 * nod
      + dy;
    head.position.set(-0.231 * hit + 0.119 * w, y, 0.04 + hit * 0.898 - 0.198 * flight - 0.284 * pop - 0.151 * pull + reach);
    claw.rotation.z = -0.298 * w + 0.332 * hit + 0.182 * quiver - 0.413 * ring - 0.352 * pop - 0.34 * slack;
    const yaw = -0.17 + 0.288 * w + 1.03 * hit + 0.223 * flight;
    const look = c.yaw + (recover ? 0.86 : yaw);
    const glance = recover || slack ? Math.atan2(sin(look), cos(look)) : 0;
    // He swivels on the buried hammer until his foot swings clear of the claws
    // and his face is three-quarters to the crowd.
    const swivel = up ? wrapAngle(c.yaw + yaw + PI / 4) : 0;
    head.rotation.set(
      -0.13 + 0.21 * hit - 0.176 * flight - 0.408 * pull - 0.254 * pop - 0.46 * slack + dNod,
      yaw + dYaw - swivel * up - glance * ((1 - up) * 0.3 * daze + 0.52 * pull + 0.86 * slack),
      ang,
    );
    // With the hammer planted, his foot is the end that comes loose.
    const kick = up * (0.13 * sin(p * 47) + 0.1 * sin(p * 29));
    const flip = PI * up + kick,
      arc = sin(PI * up),
      out = head.rotation.y;
    // An octagon looks the same however it is turned, so keep the badge upright.
    foot.rotation.set(flip, c.yaw - PI, 0);
    foot.position.set(
      up * (head.position.x + 0.95 * cos(out)),
      2.5 * up + 0.09 * up * sin(p * 47),
      up * (head.position.z - 0.95 * sin(out)) - 0.75 * arc,
    );
    const cap = pin.set(0, 0.548, 0).applyEuler(foot.rotation).add(foot.position);
    const dx = 0.52 * sin(ang);
    chin
      .set(
        head.position.x + dx * cos(head.rotation.y),
        y - 0.47 * cos(ang),
        head.position.z - dx * sin(head.rotation.y) - 0.52 * sin(head.rotation.x),
      )
      .sub(cap);
    const cf = cos(flip),
      sf = sin(flip);
    spring.matrix.set(1, chin.x, 0, cap.x, 0, chin.y, -sf, cap.y, 0, chin.z, cf, cap.z, 0, 0, 0, 1);
    spring.matrixWorldNeedsUpdate = true;
    if (k === 'die') {
      // The hammer goes where hammers go, and takes him with it.
      head.rotation.set(-0.2, 3 * p, -1.1 * ease(p / 0.3));
      tumble(body, p, c, 2.6, 0.75, 1.2);
    } else wear(body, f, 0.5);
    act(
      fun
        || (recover && p < 0.13
          ? 'shock'
          : daze > 0.16
            ? p % 0.12 < 0.06
              ? 'dazed'
              : 'stun'
            : pull > 0.2
              ? 'grit'
              : hit > 0.87 || pop > 0.12
                ? 'shock'
                : flight > 0.28
                  ? 'smug'
                  : w > 0.55
                    ? 'angry'
                    : 'idle'),
    );
  };
}
