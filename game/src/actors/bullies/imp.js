import * as T from 'three';
import { blue, gold, red } from '../../core/palette.js';
import { clampSym, wrapAngle, ease } from '../../core/math.js';
import { registerMask } from '../faces.js';
import { ink, joint } from '../kit/builder.js';
import { PI, sin, cos, max, half, sides, pulse, beat, recoil, knock, now, span } from '../kit/curves.js';
import { air, back, gloat } from '../kit/acts.js';
import { aloft, tumble } from '../kit/body.js';
import { feel } from '../kit/feel.js';
import { DIP, offer } from '../../game/hums/teasing.js';

registerMask('imp', {
  eyes: ['peak', 'drop'],
  tense: ['dart', 'drop'],
  side: 1,
  gasp: 3,
  teeth: [-40, -6, -20, -14, -10, -7, 6, -15, 17, -9, 34, -15, 43, -10, 31, -30, 13, -27, 3, -39, -15, -32, -20, -24],
});

export function buildImp(part, body, face) {
  // A school beanie pulled down over a cube, with somebody's boots hanging
  // out of it. From above: red and blue wedges, a gold propeller, two boots.
  const rig = joint(body);
  const head = part(rig, ({ box, add }) => {
    box(gold, 0, -0.21, 0, 1.16, 0.92, 1.1);
    box(blue, 0, 0.24, 0.05, 1.38, 0.1, 1.36);
    // Eight dome wedges in turn, each two bands tall.
    const ring = (r, y, i) => {
      const a = ((i + 0.5) * PI) / 4;
      return [r * sin(a), y, r * cos(a)];
    };
    for (const [tint, odd] of [
      [red, 0],
      [blue, 1],
    ]) {
      const xyz = [];
      for (let i = odd; i < 8; i += 2) {
        const a = ring(0.8, 0.26, i),
          b = ring(0.8, 0.26, i + 1),
          c = ring(0.56, 0.68, i),
          d = ring(0.56, 0.68, i + 1);
        xyz.push(...a, ...b, ...d, ...a, ...d, ...c, ...c, ...d, 0, 0.88, 0);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
      add(g, tint, 0, 0, 0);
    }
    box(ink, 0, 0.93, 0, 0.13, 0.3, 0.13);
  });
  const mood = face(head, 1.08, 0.56);
  head.getObjectByName('face').position.y = -0.25;
  const imp = part(
    head,
    ({ box, poly, drum }) => {
      for (const s of sides) {
        // Paddles widen to the tip so a slow spin still reads as a propeller.
        poly(gold, [0.1 * s, 0.09, 1.3 * s, 0.25, 1.3 * s, -0.25, 0.1 * s, -0.09], -0.05, 0.1, 0, 0, half);
        box(ink, 1.56 * s, 0, 0, 0.55, 0.1, 0.5);
      }
      drum(red, 0, 0.06, 0, 0.24, 0.17, 0.24, 6);
    },
    0,
    1.067,
    0,
  );
  imp.name = 'propeller';
  const hips = joint(rig);
  // Long legs run up inside the block. A passenger just pulls out more leg.
  const boots = sides.map((d) =>
    part(
      hips,
      ({ box, shell }) => {
        box(red, 0, -0.05, 0, 0.17, 0.96, 0.17);
        shell([
          [-0.96, 0.25, 0.4, ink, 0.12],
          [-0.88, 0.25, 0.4, gold, 0.12],
          [-0.68, 0.23, 0.35, gold, 0.09],
          [-0.64, 0.2, 0.21, gold, -0.03],
          [-0.42, 0.24, 0.24, gold, -0.03],
        ]);
        // Pull tab on the heel. An invitation.
        box(ink, 0, -0.42, -0.3, 0.2, 0.3, 0.1);
      },
      0.32 * d,
      -0.58,
      0,
    ),
  );

  const boot = (i, pitch, out = 0.1, twist = 0.1) => boots[i].rotation.set(pitch, twist * sides[i], out * sides[i]);

  function carry(t, yaw) {
    // Rated for one. The boots stretch, the blades beg, and he checks with
    // you, then with the cargo, then with you.
    const look = (t * 0.55) % 1,
      fret = ease((look - 0.4) / 0.06) * (1 - ease((look - 0.8) / 0.06));
    const heave = sin(t * 5.2),
      you = clampSym(wrapAngle(-yaw), 1.3);
    rig.position.y = 1.78 + 0.07 * heave;
    head.rotation.set(-0.36 + 0.5 * fret, you * (1 - fret), 0.09 * sin(t * 3.1) + 0.025 * sin(t * 41));
    head.scale.set(0.95, 1.08 + 0.04 * heave, 0.95);
    imp.rotation.set(0.05 * sin(t * 37), t * 31, 0.05 * cos(t * 33));
    hips.rotation.y = 0;
    hips.position.y = -0.35 - 0.05 * heave;
    for (let i = 0; i < 2; i++) boots[i].rotation.set(0.1 * sin(t * 3.1 + i), 0, 0.05 * sin(t * 3.1) - 0.03 * sides[i]);
    mood(fret > 0.5 ? 'grit' : 'shock');
  }

  function struggle(t, front) {
    // Full throttle, and still not going anywhere.
    rig.position.y = 1.5 + 0.09 * sin(t * 8.3);
    rig.position.x = 0.09 * sin(t * 6.1);
    head.rotation.set(-0.22 + 0.1 * sin(t * 9), front + 0.3 * sin(t * 5), 0.17 * sin(t * 7.7));
    imp.rotation.set(-0.12, t * 30, 0.12 * sin(t * 21));
    boot(0, 1.1 * sin(t * 16), 0.2);
    boot(1, -1.1 * sin(t * 16), 0.2);
  }

  function dive(t, k, p, front) {
    if (k === 'wind') {
      // Right overhead, feet together, waving goodbye with them.
      const set = ease((p - 0.55) / 0.2);
      rig.position.y = 1.78 + 0.25 * set + 0.05 * sin(t * 14);
      head.rotation.set(0.06, front, 0.12 * sin(t * 6) * (1 - set));
      imp.rotation.set(0, t * 24, 0);
      boot(0, 0.5 * sin(t * 13) * (1 - set) - 1.1 * set, 0.06);
      boot(1, -(0.5 * sin(t * 13)) * (1 - set) - 1.1 * set, 0.06);
      mood(p < 0.55 ? 'haha' : 'smug');
    } else if (k === 'strike') {
      rig.position.y = 1.78 + 0.1 * (1 - p);
      head.rotation.set(0.1, front, 0);
      head.scale.set(0.93, 1.12, 0.93);
      imp.rotation.set(0, 0.5, 0);
      boot(0, 0, 0);
      boot(1, 0, 0);
      mood('bellow');
    } else {
      // Sat down harder than he meant to. The blades try, and try again.
      const up = ease((p - 0.8) / 0.2),
        sit = 1 - up,
        try1 = beat(p, 0.38, 0.45, 0.5, 0.58) + beat(p, 0.62, 0.68, 0.72, 0.8);
      const ring = recoil(ease(p / 0.3), 2);
      rig.position.y = 1.78 - 0.98 * sit + 0.1 * ring + 0.1 * try1;
      head.rotation.set(-0.1 + 0.12 * sit * sin(t * 5), front, 0.2 * sit * cos(t * 5));
      head.scale.set(1 + 0.14 * ring, 1 - 0.2 * ring, 1 + 0.14 * ring);
      imp.rotation.set(0.26 * sit, p < 0.8 ? 6 * ease((p - 0.38) / 0.1) + 7 * ease((p - 0.62) / 0.1) : t * 22, 0.24 * sit);
      boot(0, -1.42 * sit, 0.4 * sit);
      boot(1, -1.42 * sit, 0.4 * sit);
      mood(p < 0.36 ? 'dazed' : p < 0.8 ? (try1 > 0.2 ? 'grit' : 'stun') : 'idle');
    }
  }

  function emote(t, k, p, f) {
    rig.position.y += f.hop * 1.6 - 0.5 * f.squash;
    head.rotation.x += 1.5 * f.lean;
    head.rotation.z += f.roll * 1.5;
    head.rotation.y += f.look;
    head.scale.set(1 + 0.6 * f.squash, 1 - f.squash, 1 + 0.6 * f.squash);
    if (f.on) {
      boot(0, -0.25 - 0.6 * sin(t * 12), 0.14);
      boot(1, -1.35 - 0.18 * f.ha, 0.02, 0);
      imp.rotation.y = t * (6 + 12 * f.ha);
    } else if (k === 'panic') {
      boot(0, 0.9 * sin(t * 30));
      boot(1, -0.9 * sin(t * 30));
      imp.rotation.y = t * 34;
    } else if (k === 'fume') {
      const s = beat(p % 0.3, 0.05, 0.12, 0.16, 0.26);
      boot(0, -1.2 * s);
      boot(1, 0);
      rig.position.y += 0.15 * s;
    } else if (k === 'ouch') {
      boot(0, 0.8 * sin(p * 30), 0.4);
      boot(1, -0.8 * sin(p * 30), 0.4);
    } else {
      boot(0, -0.5, 0.7 * max(0, -f.squash) * 4);
      boot(1, 0.4, 0.7 * max(0, -f.squash) * 4);
    }
    mood(f.mood);
  }

  function play(what, t, p) {
    if (what === 'tease') {
      // Hands you your friend, then remembers he can fly.
      const low = offer(p);
      rig.position.y = 1.78 + DIP.imp * (1 - low);
      head.rotation.x = -0.1;
      head.rotation.z = 0.14 * sin(p * 2 * PI);
      imp.rotation.y = t * (low > 0.5 ? 7 : 18);
      boot(0, -0.08, -0.1);
      boot(1, -0.08, -0.1);
      mood(low > 0.5 ? 'wink' : 'haha');
    } else if (what === 'pass') {
      const wide = span(p, 0.06, 0.13, 0.08),
        throwIt = beat(p, 0.13, 0.2, 0.25, 0.42),
        grab = knock(p, 0.74, 0.12);
      boot(1, 0.85 * wide - 1.5 * throwIt - 0.7 * grab, 0.02, 0);
      boot(0, 0.3 * throwIt - 0.6 * grab, 0.05);
      head.rotation.x += 0.2 * wide - 0.28 * throwIt;
      rig.position.y += 0.12 * throwIt - 0.16 * grab;
      mood(throwIt > 0.2 || p < 0.5 ? 'haha' : grab > 0.2 ? 'grit' : 'smug');
    } else if (what === 'bounce') {
      const up = air(p),
        land = knock(p, 0.5, 0.15);
      rig.position.y = 1.6 + 0.7 * up - 0.28 * land;
      boot(0, -0.7 * up, 0.12 + 0.25 * land);
      boot(1, -0.7 * up, 0.12 + 0.25 * land);
      head.scale.set(1 + 0.13 * land, 1 - 0.2 * land, 1 + 0.13 * land);
      imp.rotation.y = t * (5 + 12 * up);
      mood(gloat(p, land));
    } else {
      const jab = beat(p, 0.36, 0.5, 0.55, 0.8);
      boot(1, 0.4 * back(p) - 1.15 * jab, 0.02, 0);
      boot(0, 0.2);
      head.rotation.x = -0.08;
      rig.position.z = 0.16 * jab;
      mood(jab > 0.3 ? 'haha' : 'smug');
    }
  }

  function fidget(t, calm) {
    // Look, no blades. He forgets every time that they were doing the work.
    const off = span(calm, 0.12, 0.5, 0.08),
      fall = ease((calm - 0.28) / 0.24) * (1 - ease((calm - 0.52) / 0.12)),
      puff = span(calm, 0.7, 0.95);
    rig.position.y -= 0.62 * fall;
    imp.rotation.y = calm < 0.5 ? t * 7 * (1 - off) : t * 32;
    if (fall > 0.2) {
      boot(0, 0.9 * sin(t * 32));
      boot(1, -0.9 * sin(t * 32));
    }
    head.rotation.x -= 0.2 * off * (1 - fall) + 0.12 * puff;
    mood(calm < 0.3 ? 'smug' : calm < 0.7 ? 'shock' : 'wink');
  }

  return (t, k, p, m, _w, c) => {
    const plunge = c.mode === 'drop';
    const wind = k === 'wind' && !plunge,
      pass = k === 'strike' && !plunge,
      down = (k === 'recover' && !plunge) || k === 'stun';
    const ready = wind ? ease(p / 0.6) : 0;
    const lift = wind ? beat(p, 0.18, 0.52, 0.81, 1) : 0;
    const kick = pass ? 1 : wind ? ease((p - 0.74) / 0.26) : down ? 1 - ease(p / 0.18) : 0;
    const flop = down ? pulse(p, 0.18, 0.61) : 0;
    const front = -c.yaw + 0.68 * sin(c.yaw);
    const bob = sin(5.43 * t) * (1 - max(ready, kick, flop));
    rig.position.y = 1.78 + 0.093 * bob - 0.106 * kick - 0.33 * flop;
    head.rotation.set(
      -0.15 - 0.191 * lift + 0.12 * m + 0.217 * flop,
      front + 0.257 * flop,
      0.066 * bob + (0.235 * lift - 0.233 * kick + 0.256 * flop) + 0.37 * (down ? recoil(p) : 0),
      'YXZ',
    );
    imp.rotation.set(-0.122, t * 7, 0.071 * bob + 0.352 * flop * sin(18 * t));
    hips.rotation.y = -0.48 * sin(c.yaw) * (1 - kick);
    for (let i = 0; i < 2; i++) {
      const d = sides[i];
      const scissor = d * (0.34 * sin(9 * t) + 0.16) * (1 - max(ready, kick, flop));
      boots[i].rotation.set(
        scissor + 0.33 * m - 1.33 * lift - 0.59 * kick - 1.42 * flop,
        0.1 * d + 0.44 * d * flop,
        d * (0.067 + 0.31 * lift + 0.17 * kick + 0.41 * flop),
      );
    }
    if (k === 'carry') {
      carry(t, c.yaw);
      return;
    }
    head.scale.set(1, 1, 1);
    hips.position.y = 0;
    rig.position.x = rig.position.z = 0;
    imp.position.y = 1.067;
    const f = feel(t, k, p, c, 12),
      calm = k === 'idle' && c.extra.calm ? now(t, 8, 2.6, 2) : -1;
    body.position.x = body.position.z = 0;
    if (k === 'die') {
      // Hat first. The blades never believed in him anyway.
      imp.position.y = 1.067 + 1.7 * ease(p);
      imp.rotation.y = t * 30;
      boot(0, -1.2 * sin(p * 20), 0.3);
      boot(1, 1.2 * sin(p * 20), 0.3);
      tumble(body, p, c, 2.6, 0.8);
      mood('ko');
      return;
    }
    if (k === 'held') {
      struggle(t, front);
      mood(f.mood);
      return;
    }
    if (k === 'thrown') {
      aloft(body, k, t, p, c, 1.7);
      head.rotation.set(0, 0, 0);
      imp.rotation.set(0.3, t * 9, 0.3 * sin(t * 25));
      boot(0, 0.4 * sin(t * 31), 1);
      boot(1, 0.4 * sin(t * 27), 1);
      mood('shock');
      return;
    }
    if (plunge && (k === 'wind' || k === 'strike' || k === 'recover')) {
      dive(t, k, p, front);
      return;
    }
    if (f.mood) {
      emote(t, k, p, f);
      return;
    }
    if (k === 'act') {
      play(c.extra.act, t, p);
      return;
    }
    if (calm >= 0) {
      fidget(t, calm);
      return;
    }
    mood(down ? 'dazed' : pass ? 'manic' : wind ? (p < 0.5 ? 'wink' : 'grit') : 'idle');
  };
}
