// What he sets off when something happens in a clip: steam, dust, slams, and what of him rattles from it.
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { sinceLast } from '../../kit/cues.js';
import { FOOT, THIGH } from './model.js';
import { LAND, SEAT } from './numbers.js';
import { lame } from './pose.js';
import { HOME } from './pump.js';
import {
  BANG,
  BUMP,
  CLACK,
  CLAP,
  DROP,
  FALL,
  HEAD,
  HEAVE,
  HISS,
  HIT,
  HOP,
  JAM,
  JUMPS,
  LANDS,
  LATE,
  NOTCH,
  OVER,
  PIN2,
  POP,
  PULLS,
  PUMP,
  PUSH,
  RAMS,
  SIT,
  TOP1,
  TOP2,
  TOTAL,
  TUGS,
  YANK,
} from './times.js';

const emit = ({ me }, n, o) => me.fx?.emit(n, o),
  dust = (him, x, z, n = 4, r = 0.2, speed = 1.4) => emit(him, 'puff', { on: him.me.root, x, y: 0.05, z, n, r, speed });
const hiss = (him, n = 3, r = 0.14, speed = 2) => {
  const { J } = him;
  for (const [j, s] of [
    ['shinL', 1],
    ['shinR', -1],
  ])
    emit(him, 'puff', { on: J[j], x: 0, y: -2.85, z: -0.3, dir: [s * 0.6, 0.1, -1], kind: 'steam', n, r, speed });
};
const slam = (him, x, z, r, cracks = false, star = false) =>
    emit(him, 'slam', { on: him.me.root, x, y: 0.02, z, r, cracks, star }),
  spark = (him, n, x, y, z, d, k = 10) => emit(him, 'sparks', { on: him.J[n], x, y, z, dir: d, n: k, speed: 5 }),
  oneLeg = (him) => lame(him) >= 0,
  landAt = (him) => (oneLeg(him) ? sides[1 - lame(him)] * (FOOT - 0.4) : 0);
export const feet = (him, n = 4, r = 0.2) => {
  const { J } = him;
  for (const j of ['footL', 'footR']) if (!J[j].userData.off) dust(him, J[j].position.x, J[j].position.z + 0.3, n, r);
};
const streak = (him, axis, r, d = [0, 0, 1], sweep = 4.6) =>
  emit(him, 'slash', {
    on: him.me.root,
    x: him.middle.x,
    y: him.middle.y,
    z: him.middle.z,
    axis,
    dir: d,
    r,
    sweep,
    wide: 0.07,
    life: 0.26,
    color: 'cream',
  });
// Out of the open end of a cylinder.
const steam = (him, n, count, r, speed) =>
  emit(him, 'puff', { on: him.J[n], x: 0, y: -2.85, z: 0, kind: 'steam', n: count, r, speed });

// For each clip: now(second) is true in the one picture in which that second passes.
const CUES = {
  notice(him, now) {
    if (now(0.34)) feet(him, 2, 0.12);
  },
  wind(him, now) {
    const { springs } = him;
    if (now(0.2)) dust(him, -FOOT, 0, 2, 0.12);
    if (now(0.45)) dust(him, FOOT, 0, 2, 0.12);
    if (now(0.7)) dust(him, -FOOT, 0, 2, 0.12);
    NOTCH.forEach((a, i) => {
      if (now(a + 0.05)) {
        hiss(him, 3 + i, 0.12 + 0.03 * i);
        springs.rat.v += 2;
        springs.pad.v += 2;
      }
    });
    [1.86, 1.99, 2.11, 2.22, 2.32, 2.41, 2.49].forEach((a, i) => {
      if (now(a)) {
        hiss(him, 2 + i, 0.12 + 0.025 * i, 2 + 0.35 * i);
        if (i > 3) feet(him, 1, 0.1);
      }
    });
    RAMS.forEach((a, i) => {
      if (now(a)) {
        feet(him, 2 + i, 0.12 + 0.03 * i);
        springs.rat.v += 2 + i;
      }
    });
  },
  strike(him, now) {
    if (now(0.04)) {
      feet(him, 9, 0.32);
      hiss(him, 7, 0.26, 4);
      slam(him, landAt(him), 0, oneLeg(him) ? 0.7 : 1.3, false, false);
    }
    if (now(0.14)) dust(him, 0, 0, 8, 0.4, 2.4);
    // The steam that carries him gives out.
    [0.24, 0.38, 0.54, 0.7].forEach((a, i) => {
      if (now(a)) hiss(him, 4 - i, 0.24 - 0.04 * i, 3);
    });
    if (now(HIT)) {
      oneLeg(him)
        ? slam(him, LAND[0] + landAt(him), LAND[1], 1.2, false, true)
        : slam(him, LAND[0], LAND[1], 2.4, true, true);
      feet(him, 8, 0.34);
      spark(him, 'footL', 0, 0.2, 1.5, [0.5, 0.6, 1], 9);
      spark(him, 'footR', 0, 0.2, 1.5, [-0.5, 0.6, 1], 9);
    }
  },
  recover(him, now) {
    const { springs } = him;
    JUMPS.forEach((b) => {
      if (now(b.t - 0.02)) {
        feet(him, 5, 0.24);
        hiss(him, 4, 0.2, 3);
      }
    });
    [0, 1].forEach((i) => {
      if (now(JUMPS[i].t + JUMPS[i].d)) {
        slam(him, JUMPS[i].x, JUMPS[i].z, 1.4 - 0.2 * i);
        feet(him, 4, 0.22);
        springs.rat.v += 3;
      }
    });
    if (now(HEAD)) {
      slam(him, 0, 0.1, 1.2, false, true);
      dust(him, 0, 0.4, 7, 0.26);
      springs.rx.v += 2;
    }
    CLAP.forEach((a, i) => {
      if (now(a)) {
        dust(him, sides[i] * FOOT, 1.4, 5, 0.22);
        springs.rat.v += 4;
        springs.pad.v += 3;
      }
    });
    if (now(HEAVE + 0.3)) {
      dust(him, 0, 0.6, 5, 0.22);
      springs.rat.v += 3;
    }
    if (now(OVER + 0.1)) {
      feet(him, 4, 0.2);
      streak(him, [0.3, 1, 0], 2.3);
    }
    if (now(OVER + 0.68)) {
      feet(him, 5, 0.22);
      springs.rat.v += 4;
    }
    if (now(6.92)) feet(him, 2, 0.12);
  },
  kickwind(him, now) {
    if (now(0.55)) dust(him, -FOOT, -1, 2, 0.12);
    PULLS.forEach((a, i) => {
      if (now(a + 0.04)) steam(him, 'shinR', 2 + i, 0.1 + 0.03 * i, 2);
    });
    if (now(HISS)) steam(him, 'shinR', 5, 0.2, 3);
  },
  lamewind(him, now) {
    if (now(0.55)) feet(him, 2, 0.12);
  },
  lamestrike(him, now) {
    const { springs } = him;
    if (now(SIT)) {
      dust(him, 0.9 * sides[1 - lame(him)], -0.6, 9, 0.28);
      springs.rat.v += 4;
      springs.pad.v += 4;
    }
  },
  lamerecover(him, now) {
    if (now(2.36 - TOTAL.kickstrike)) feet(him, 4, 0.2);
  },
  kickstrike(him, now) {
    const { J } = him;
    if (now(0.0)) {
      steam(him, 'shinR', 7, 0.26, 4);
      emit(him, 'slash', {
        on: J.footR,
        x: 0,
        y: 0,
        z: 0,
        axis: [0, 1, 0],
        dir: [0, -1, 0.2],
        r: 1.2,
        sweep: 2.2,
        wide: 0.12,
        life: 0.2,
      });
    }
    if (now(0.26)) streak(him, [-1, 0, 0], 2.05);
    if (now(0.42)) streak(him, [-1, 0, 0], 2.05, [0, 0, -1]);
  },
  kickrecover(him, now) {
    if (now(0.26)) {
      dust(him, -FOOT, 6.6, 6, 0.24);
      slam(him, -FOOT, 6.6, 0.8);
    }
    [...TUGS, YANK].forEach((a, i) => {
      if (now(a + 0.12)) steam(him, 'shinR', 3 + 2 * i, 0.16 + 0.03 * i, 2);
    });
    if (now(TUGS[1] + 0.17)) dust(him, -FOOT, 6.2, 3, 0.15);
    if (now(CLACK + 0.12)) {
      dust(him, -FOOT, 0.2, 6, 0.22);
      spark(him, 'shinR', 0, -2.7, 0.3, [-0.4, 0.4, 1], 8);
    }
  },
  laugh(him, now) {
    [1.15, 1.25, 1.35, 1.45, 1.55, 1.65].forEach((a, i) => {
      if (now(a)) dust(him, sides[i % 2] * FOOT, 0.4, 2, 0.13);
    });
  },
  gasp(him, now) {
    if (now(0.06)) {
      feet(him, 4, 0.2);
      hiss(him, 5, 0.2, 3);
    }
    if (now(0.8)) hiss(him, 4, 0.18);
  },
  panic(him, now) {
    [0.15, 0.4, 0.65, 0.9, 1.15].forEach((a, i) => {
      if (now(a)) dust(him, sides[i % 2] * FOOT, 0.3, 2, 0.15);
    });
  },
  ouch({ springs }, now) {
    if (now(0)) {
      springs.rat.v += 5;
      springs.pad.v += 4;
    }
  },
  stun(him, now) {
    if (now(0.05)) streak(him, [-1, 0, 0], 2.05);
    if (now(0.25)) streak(him, [-1, 0, 0], 2.05, [0, 0, -1], 3);
  },
  fidget(him, now) {
    const { J, springs } = him;
    [2.03, 2.11, 2.18, 2.24].forEach((a, i) => {
      if (now(a)) steam(him, 'shinL', 2 + i, 0.1 + 0.04 * i, 1.5 + i * 0.6);
    });
    if (now(PUMP[0] + 0.03)) steam(him, 'shinL', 2, 0.12);
    if (now(PUMP[1] + 0.03)) steam(him, 'shinL', 2, 0.12);
    [1.96, 2.1, 2.24, 2.38].forEach((a) => {
      if (now(a + LATE)) {
        emit(him, 'puff', { on: J.footL, x: 0, y: 0, z: 0, kind: 'steam', n: 3, r: 0.24, speed: 2 });
        dust(him, -FOOT, 0, 2, 0.13);
      }
    });
    if (now(2.74 + LATE)) {
      dust(him, FOOT, 0.4, 6, 0.24);
      springs.rat.v += 4;
    }
    [4.78, 5.13, 5.48, 5.78].forEach((a) => {
      if (now(a + LATE)) hiss(him, 2, 0.12);
    });
    if (now(7.95 + LATE)) hiss(him, 4, 0.18);
    if (now(8.18 + LATE)) hiss(him, 4, 0.18);
    if (now(8.45 + LATE)) {
      feet(him, 5, 0.22);
      springs.rat.v += 4;
    }
  },
  disarmed(him, now) {
    const { J, springs } = him;
    if (now(0.0)) {
      emit(him, 'clink', { on: J.shinL, x: 0.7, y: 0, z: 0, dir: [1, 0.3, 0.6], r: 0.6 });
      spark(him, 'shinL', 0.6, 0, 0, [1, 0.6, 0.4], 14);
      springs.rat.v += 4;
    }
    if (now(0.42)) dust(him, -FOOT + 0.75, 0.2, 3, 0.16);
    if (now(BUMP)) {
      emit(him, 'clink', { on: J.thighL, x: 0.25, y: THIGH, z: 0, dir: [1, 0.3, 0.3], r: 0.45 });
      springs.rat.v += 2;
    }
    if (now(TOP1 + FALL)) {
      dust(him, 4.6, -1.8, 8, 0.28);
      slam(him, 4.4, -1.6, 0.9);
      springs.h.v += 5;
    }
    if (now(HOP.t)) {
      dust(him, -FOOT + 0.75, 0, 5, 0.22);
      hiss(him, 3);
    }
    if (now(HOP.t + HOP.d)) {
      slam(him, -FOOT + 0.75, 0.2, 1.2);
      springs.rat.v += 4;
    }
    if (now(PIN2)) {
      spark(him, 'thighR', -0.6, THIGH, 0, [-1, 0.7, 0.3], 14);
      emit(him, 'clink', { on: J.thighR, x: -0.8, y: THIGH, z: 0, dir: [-1, 0.3, 0.6], r: 0.5 });
    }
    if (now(DROP)) {
      slam(him, SEAT, 0, 1.3, false, true);
      dust(him, SEAT, 0.8, 8, 0.28);
      springs.rat.v += 5;
      springs.pad.v += 5;
    }
    if (now(TOP2 + FALL)) {
      dust(him, -4.3, -1.8, 8, 0.28);
      slam(him, -4.1, -1.6, 0.9);
    }
    if (now(5.2)) {
      slam(him, SEAT, 0, 1.0);
      dust(him, SEAT, 0.8, 7, 0.24);
      springs.rat.v += 4;
    }
    if (now(5.6)) dust(him, SEAT + 2.8, 0.6, 3, 0.16);
    if (now(5.74)) dust(him, SEAT + 1, 0.8, 4, 0.18);
  },
  helps(him, now) {
    const { J, springs, me } = him;
    PUSH.forEach((a, i) => {
      if (now(a + 0.12)) {
        dust(him, FOOT, 2.2, 2 + i, 0.12 + 0.03 * i);
        springs.rat.v += 1 + i;
        springs.pad.v += 2;
      }
    });
    if (now(POP)) emit(him, 'clink', { on: me.root, x: 4.4, y: 1.6, z: 3, dir: [-0.3, 0.6, 1], r: 0.5 });
    // What was in the ball comes out behind it, less and less.
    for (let i = 0; i < 10; i++)
      if (now(POP + 0.03 + i * 0.11))
        emit(him, 'puff', {
          on: J.ball,
          x: 0,
          y: 0,
          z: 0,
          kind: 'steam',
          n: 4 - (i >> 2),
          r: 0.3 - 0.018 * i,
          speed: 1.6,
        });
    if (now(LANDS)) {
      dust(him, HOME[0], HOME[1] + 1, 7, 0.24);
      springs.rat.v += 3;
    }
  },
  die(him, now) {
    const { J, springs, me } = him;
    if (now(0.02)) hiss(him, 5, 0.2, 3);
    [0.24, 0.44, 0.6, 0.72, 0.84].forEach((a) => {
      if (now(a)) {
        streak(him, [-1, 0, 0], 2.05);
        hiss(him, 3, 0.18, 3);
        spark(him, 'body', 1.4, 0, 0, [1, 0.4, 0.3], 6);
      }
    });
    if (now(JAM)) {
      emit(him, 'clink', { on: J.body, x: 1.5, y: 0, z: 0.6, dir: [1, 0.4, 0.8], r: 0.6 });
      feet(him, 3, 0.18);
      springs.rat.v += 4;
    }
    [0.99, 1.06, 1.13].forEach((a, i) => {
      if (now(a)) hiss(him, 4 + 2 * i, 0.18 + 0.05 * i, 3 + i);
    });
    if (now(BANG)) {
      emit(him, 'blast', { on: me.root, x: 0, y: 3.8, z: 0, r: 1.4, colors: ['red', 'blue', 'yellow', 'brass'] });
      emit(him, 'puff', { on: me.root, x: 0, y: 3.8, z: 0, kind: 'steam', n: 12, r: 0.5, speed: 4 });
      emit(him, 'chips', { on: me.root, x: 0, y: 3.8, z: 0.6, n: 18, speed: 5, colors: ['red', 'blue', 'yellow'] });
    }
    if (now(BANG + 0.75)) {
      dust(him, 3, 1, 5, 0.2);
      dust(him, -3, 1, 5, 0.2);
    }
  },
};

// What happened since the last picture.
export function cues(him) {
  const { name, u } = him.clip;
  CUES[name]?.(him, sinceLast(him.cue, name, u));
}
