import { blue, gold, red } from '../../core/palette.js';
import { clampSym, wrapAngle, ease } from '../../core/math.js';
import { ink } from '../kit/builder.js';
import { PI, sin, cos, max, abs, half, sides, beat, recoil, now, span } from '../kit/curves.js';
import { jolt, push } from '../kit/acts.js';
import { aloft, tumble, wear } from '../kit/body.js';
import { feel } from '../kit/feel.js';
import { registerMask } from '../faces.js';

registerMask('saw', {
  // One lazy lid, one raised brow and a grin that climbs up his cheek
  eyes: ['low', 'peak'],
  tense: ['blade', 'hook'],
  side: 1,
  gasp: 3,
  teeth: [-35, -19, -21, -20, -13, -14, -1, -21, 11, -10, 22, -14, 45, 6, 36, -22, 21, -23, 7, -37, -7, -28, -20, -33],
});

export function buildSaw(part, body, face) {
  // Dasher is a sprinter. His wheels sit on a narrow waist, crest and
  // boot blades rake back, and the feet disappear as he folds into a roll.
  const hull = part(body, ({ drum, box }) => {
    drum(red, 0, -0.24, 0, 0.438, 0.785, 0.608, 8);
    drum(red, 0, 0.267, 0, 0.785, 0.538, 0.411, 8);
    drum(ink, 0, 0.492, 0, 0.532, 0.482, 0.064, 8);
    for (const s of sides) {
      box(blue, s * 0.811, 0.133, 0, 0.373, 0.44, 0.54);
      drum(blue, s * 1.246, 0.133, 0, 0.19, 0.19, 0.66, 8, 0, 0, half);
    }
  });
  const head = part(
    hull,
    ({ box, poly }) => {
      box(gold, 0, 0, 0, 0.91, 0.91, 0.91);
      // One raked fin, short and low. He thinks it makes him faster.
      poly(red, [-0.34, 0.42, 0.33, 0.42, 0.78, 0.76, 0.14, 0.68], -0.13, 0.26, 0, 0, 0, half);
      box(ink, 0, 0.46, 0.02, 0.62, 0.04, 0.62);
    },
    0,
    0.92,
    0.138,
  );
  const act = face(head, 0.91);
  const wheels = sides.map((d) => {
    const leg = part(
      hull,
      ({ box, shell }) => {
        box(red, 0, -0.21, 0, 0.243, 0.505, 0.267, 0, 0, 0.218 * d);
        shell([
          [-0.579, 0.19, 0.408, blue, 0.115],
          [-0.44, 0.193, 0.383, blue, 0.088],
          [-0.306, 0.133, 0.237, blue, -0.022],
        ]);
      },
      0.339 * d,
      -0.47,
    );
    const blade = part(
      hull,
      ({ drum, poly, box }) => {
        // Gold only at the rim. Ink and red inside keep the wheel apart from
        // the head, and ten big teeth still count at thumbnail size.
        const rim = [];
        for (let i = 0; i < 10; i++) {
          const a = (i * PI) / 5;
          rim.push(0.86 * cos(a), 0.86 * sin(a), 1.12 * cos(a + 0.42), 1.12 * sin(a + 0.42), 0.9 * cos(a + 0.47), 0.9 * sin(a + 0.47));
        }
        poly(gold, rim, 0, 0.17, -0.085, 0, 0, half);
        drum(ink, 0, 0, 0, 0.745, 0.745, 0.21, 10, 0, 0, half);
        drum(red, 0, 0, 0, 0.55, 0.55, 0.27, 8, 0, 0, half);
        drum(gold, 0, 0, 0, 0.2, 0.2, 0.34, 6, 0, 0, half);
        // A single notch makes the spin visible on a flat plate.
        box(ink, 0, 0.4, 0, 0.28, 0.2, 0.13);
      },
      1.603 * d,
      0.133,
    );
    return { leg, blade, d };
  });

  function hang(t, yaw) {
    // Nothing under him yet. The legs know, the blades do not, and he has
    // just thought to check with you. Every so often he risks a look down.
    const look = (t * 0.62) % 1,
      dread = ease((look - 0.62) / 0.07) * (1 - ease((look - 0.84) / 0.06));
    const you = wrapAngle(-yaw),
      sag = 0.05 * sin(t * 7);
    hull.position.y = 1.42 + sag;
    hull.rotation.set(-0.16 + 0.05 * sin(t * 9), 0, 0.06 * sin(t * 11));
    head.position.y = 1.0 - 0.12 * dread + 0.03 * sin(t * 31);
    head.rotation.set(-0.3 + 0.95 * dread, you * (1 - dread) + 0.5 * clampSym(you, 1) * dread, 0.1 * sin(t * 5));
    for (const { leg, blade, d } of wheels) {
      const a = t * 23 + d * half;
      leg.position.y = -0.5 + 0.07 * cos(a);
      leg.scale.y = 1.12;
      leg.rotation.x = 1.15 * sin(a);
      blade.position.y = 0.133 + 0.2 * sin(t * 14 + d);
      blade.rotation.z = d * (0.3 + 0.22 * sin(t * 14 + d));
    }
  }

  function struggle(t, held, f) {
    // His feet still think this is a race.
    for (const { leg, blade, d } of wheels) {
      const s = sin(t * 19 + d);
      leg.rotation.x = 0.95 * s * d;
      leg.scale.y = 1.08;
      blade.rotation.set(t * (held ? 9 : 30), 0, d * (held ? 0.35 * s : -0.2), 'ZXY');
      blade.position.y = 0.133 + (held ? 0.2 * s : 0.1);
    }
    head.rotation.y += f.look;
    act(f.mood);
  }

  function laugh(t, f) {
    // Slapping his own knee with his own foot, wheels going like elbows.
    hull.rotation.y = 0.34 * (1 - f.back);
    head.rotation.x -= 0.3 * f.back - 0.12;
    head.rotation.z += 0.12 * sin(t * 3.7);
    for (const { leg, blade, d } of wheels) {
      blade.position.y += 0.22 * f.ha - 0.05;
      blade.rotation.z = d * (0.42 * f.ha - 0.1);
      if (d > 0) {
        leg.rotation.x = -1.25 * (1 - f.back) - 0.3 * f.ha;
        leg.position.y += 0.1;
      }
    }
    act(f.mood);
  }

  function play(what, t, p, calm) {
    if (what === 'march') {
      const a = p * 2 * PI,
        step = sin(a);
      hull.rotation.set(-0.2, 0.1 * step, 0.06 * step);
      hull.position.y = 1.24 + 0.09 * abs(cos(a));
      head.rotation.set(-0.3, -0.1 * step, 0.07 * cos(a));
      for (const { leg, blade, d } of wheels) {
        leg.rotation.x = -0.85 * max(0, d * step) + 0.45 * max(0, -d * step);
        leg.position.y = -0.492 + 0.16 * max(0, d * cos(a));
        blade.position.z = -0.24 * d * step;
        blade.rotation.z = d * 0.12;
      }
      act('smug');
    } else if (what === 'shove') {
      // Shoulder first. The wheel is behind it, humming.
      const back = span(p, 0.1, 0.29, 0.12),
        go = push(p);
      hull.rotation.set(-0.2 * back + 0.24 * go, 0.5 * back - 0.55 * go, 0);
      hull.position.z = -0.3 * back + 0.62 * go;
      hull.position.y -= 0.12 * back;
      head.rotation.x += 0.1 * back - 0.2 * go;
      head.rotation.z += 0.2 * (p > 0.4 ? jolt(p) : 0);
      for (const { leg, d } of wheels) leg.rotation.x = d * (0.5 * back - 0.6 * go);
      act(p < 0.3 ? 'grit' : p < 0.8 ? 'haha' : 'smug');
    } else {
      // One wheel swung round front, buzzing closer than anyone would like.
      const near = beat(p, 0.24, 0.5, 0.56, 0.84),
        buzz = calm ? 0 : 0.03 * sin(t * 70) * near;
      hull.rotation.set(0.12 * near, -0.95 - 0.12 * near, 0.05 + 0.16 * near);
      hull.position.z = 0.05 + 0.22 * near;
      head.rotation.y += 0.8;
      head.rotation.z += 0.1 * sin(p * 2 * PI);
      for (const { leg, blade, d } of wheels) {
        leg.rotation.x = 0.24 * d;
        blade.position.y += buzz;
        blade.rotation.x = t * (d > 0 ? 22 : 4);
      }
      act(near > 0.35 ? 'haha' : 'smug');
    }
  }

  function fidget(t) {
    // Checks an edge, likes it, gives it a flick and watches it go.
    const fuss = now(t, 7.6, 3.2, 1.2),
      yawn = now(t, 7.6, 1.8, 5.4);
    if (fuss >= 0) {
      const up = span(fuss, 0.06, 0.9, 0.12),
        flick = ease((fuss - 0.45) / 0.05);
      const { blade } = wheels[1];
      blade.position.y += 0.42 * up;
      blade.position.z = 0.34 * up;
      blade.rotation.y = -0.9 * up;
      blade.rotation.x = fuss < 0.45 ? t * 0.4 : t * 0.4 + 34 * (1 - (1 - (fuss - 0.45) / 0.55) ** 2);
      head.rotation.y += 0.75 * up;
      head.rotation.x += 0.12 * up;
      head.rotation.z -= 0.14 * up;
      hull.rotation.z = -0.07 * up;
      act(flick ? 'wink' : 'smug');
    } else if (yawn >= 0) {
      const gape = beat(yawn, 0, 0.3, 0.6, 0.9);
      head.rotation.x -= 0.35 * gape;
      hull.position.y += 0.08 * gape;
      for (const { blade, d } of wheels) {
        blade.position.y += 0.3 * gape;
        blade.rotation.z = d * 0.35 * gape;
      }
      act(yawn > 0.1 && yawn < 0.74 ? 'yawn' : 'sleepy');
    }
  }

  return (t, k, p, m, w, c) => {
    const roll = k === 'strike',
      recover = k === 'recover',
      edge = k === 'edge';
    const rev = k === 'wind' ? p * p : roll ? 1 + 2 * p : edge ? t * 1.6 : recover ? 1 - (1 - p) ** 4 : 0;
    const brake = recover ? 1 - ease(p / 0.42) : 0;
    const skid = recover ? recoil(p, 1.5) : 0;
    const tuck = recover ? 1 - ease((p - 0.246) / 0.433) : max(+roll, ease((w - 0.32) / 0.6));
    const drive = roll ? ease(p / 0.09) : brake;
    const ready = roll ? 1 - drive : w;
    const loose = 1 - tuck;
    hull.position.x = hull.position.z = 0;
    hull.position.y = 1.07 + loose * (0.11 + 0.033 + 0.047 * abs(sin(t * 10)) * m + 0.018 * (1 + sin(t * 4))) + 0.073 * abs(skid);
    // At rest he leans into a race nobody else is running.
    const lean = 0.17 * loose * (1 - ready) * (edge ? 0 : 1) + 0.1 * m * loose;
    hull.rotation.set(lean - 0.176 * ready + 0.286 * drive - 0.61 * skid, 0, 0);
    head.rotation.set(
      -0.179 - 0.8 * lean + 0.067 * ready - 0.194 * drive + 0.229 * skid,
      -0.123 * sin(t * 3) * loose + 0.488 * skid,
      0.108 - 0.24 * ready + 0.42 * skid,
    );
    head.position.y = 0.92 - 0.104 * ready + 0.108 * drive;
    act(edge ? 'shock' : recover && p < 0.47 ? 'shock' : recover && p < 0.74 ? 'dazed' : drive > 0.24 ? 'wink' : ready > 0.54 ? 'grit' : 'idle');
    for (const { leg, blade, d } of wheels) {
      leg.rotation.set(0.3 * d * loose * (1 - m) * (1 - ready) + d * 0.462 * sin(t * 12) * m * loose + 0.917 * skid * d, 0, 0);
      leg.position.y = -0.492 + 0.514 * tuck + 0.11 * abs(sin(t * 12)) * m * loose;
      leg.scale.y = 1 - tuck * 0.72;
      blade.position.x = d * (1.603 + 0.147 * ready - 0.158 * drive);
      blade.position.y = 0.133 - 0.094 * tuck;
      blade.position.z = 0;
      blade.rotation.set(t * 1.79 + rev * 4 * PI, d * 0.205 * loose, d * (0.285 * ready - 0.087 * drive + 0.317 * skid), 'ZXY');
    }
    if (edge) hang(t, c.yaw);
    const f = feel(t, k, p, c, 12);
    if (k === 'die') {
      // His wheels have somewhere else to be.
      for (const { blade, leg, d } of wheels) {
        blade.position.x = d * (1.6 + 0.95 * ease(p));
        blade.rotation.x = t * 31;
        leg.rotation.x = d * 1.1 * sin(p * 23);
      }
      tumble(body, p, c, 2, 0.7);
      return;
    }
    if (aloft(body, k, t, p, c, 1.15, 0.6)) {
      struggle(t, k === 'held', f);
      return;
    }
    wear(body, f, 0.3);
    if (f.on) {
      laugh(t, f);
    } else if (f.mood) {
      head.rotation.y += f.look;
      for (const { blade, d } of wheels) {
        blade.position.y -= 0.9 * f.squash;
        blade.rotation.z += d * 1.3 * max(0, -f.squash);
      }
      act(f.mood);
    } else if (k === 'act') {
      play(c.extra.act, t, p, c.reduce);
    } else if (k === 'idle' && c.extra.calm) {
      fidget(t);
    }
  };
}
