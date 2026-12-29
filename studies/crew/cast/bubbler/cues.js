// What he sets off when something happens in a clip: steam, dust, slams, and what of him wobbles from it.
import { sinceLast } from '../../kit/cues.js';
import { flightOf } from './clips-pops.js';
import { END, PLOP, SIDE, TOP } from './numbers.js';
import {
  AGAIN,
  AIM,
  BANG,
  BATH,
  BLOWS,
  CLAPS,
  DUD,
  FAIL,
  GO,
  HIT,
  LAND,
  LEAVE,
  NOSE,
  PFFT,
  PUFF,
  REC,
  RINGOFF,
  SHOTS,
  SLIP,
  THUD,
  TOTAL,
} from './times.js';
const { cos, sin } = Math;
const SMALL = [0, 0.13, 0.26, 0.39]; // four small ones, one after the other

const emit = ({ me }, n, o) => me.fx?.emit(n, o),
  steam = (him, n = 4, r = 0.16, speed = 1.6, y = 1.5, dir = [0, 1, 0]) =>
    emit(him, 'puff', { on: him.J.crown, x: 0, y, z: 0, dir, kind: 'steam', n, r, speed }),
  dust = (him, x, z, n = 4, r = 0.2) => emit(him, 'puff', { on: him.me.root, x, y: 0.05, z, n, r });

// A push for the skin of the big bubble.
const kick = ({ wobble, P }, n, a) => {
  wobble[n].v += a * P.calm;
};

const whirl = (him, r, y = 1.9) =>
    emit(him, 'slash', {
      on: him.J.crown,
      x: 0,
      y,
      z: 0,
      axis: [0.1, -1, 0.05],
      dir: [cos(y * 7), 0, sin(y * 7)],
      r,
      sweep: 4.2,
      wide: 0.05,
      life: 0.32,
      color: 'cream',
    }),
  streak = (him, x, y, z, r) =>
    emit(him, 'slash', {
      on: him.me.root,
      x,
      y,
      z,
      axis: [0.2, 1, 0.1],
      dir: [0, 0, 1],
      r,
      sweep: 5.6,
      wide: 0.05,
      life: 0.24,
      color: 'cream',
    }),
  pop = (him, n, at, r) =>
    emit(him, 'slash', {
      on: him.J[n],
      at,
      axis: [0, 0, 1],
      dir: [0, 1, 0],
      r,
      sweep: 5.8,
      wide: 0.02,
      life: 0.16,
      color: 'cream',
    });

// For each clip: now(second) is true in the one picture in which that second passes.
const CUES = {
  notice(him, now) {
    if (now(0.02)) steam(him, 3, 0.1);
  },
  wind(him, now) {
    if (now(0.05)) whirl(him, 0.75, 2.6);
    if (now(0.16)) whirl(him, 0.62, 2.2);
    if (now(0.27)) whirl(him, 0.5, 1.9);
    if (now(0.52)) steam(him, 3, 0.09, 1, 0.3, [1, 0.3, 0]);
    BLOWS.forEach((a) => {
      if (now(a + 0.1)) {
        kick(him, 'a', 1.8);
        kick(him, 'b', 1);
        dust(him, -1, 0, 2, 0.13);
        dust(him, 1, 0, 2, 0.13);
      }
    });
  },
  strike(him, now) {
    const { me, wobble, springs } = him;
    if (now(HIT + 0.005)) {
      emit(him, 'slam', { on: me.root, x: END[0], y: 0, z: END[2], r: 1.7, cracks: false });
      streak(him, END[0], 0.35, END[2], 2.3);
      dust(him, END[0] + 1.6, END[2] + 0.8, 4, 0.24);
      dust(him, END[0] - 1.6, END[2] + 0.8, 4, 0.24);
      wobble.b.v += 1.5;
      springs.tip.v += 5;
      springs.goo.v += 7;
      springs.s2.v += 3;
    }
    if (now(LEAVE + 0.02)) streak(him, END[0], 0.6, END[2], 1.2);
    if (now(0.01)) {
      kick(him, 'a', -4.5);
      kick(him, 'e', 3);
      steam(him, 3, 0.12);
    }
    if (now(PUFF)) {
      steam(him, 6, 0.2, 2.6, 1.6, [0, 1, 0.25]);
      kick(him, 'a', 2.6);
      kick(him, 'c', -1.6);
    }
  },
  strikebare(him, now) {
    const { J, springs } = him;
    if (now(0.03)) steam(him, 3, 0.12, 1, 1.0);
    if (now(NOSE)) {
      emit(him, 'slash', {
        on: J.hood,
        at: [0, 0.6, 1.9],
        axis: [0, 0, 1],
        dir: [0, 1, 0],
        r: 0.24,
        sweep: 5.8,
        wide: 0.03,
        life: 0.16,
        color: 'cream',
      });
      springs.rx.v -= 2;
      springs.s1.v += 3;
    }
  },
  recoverbare(him, now) {
    SMALL.forEach((a) => {
      if (now(AGAIN - TOTAL.strike + a)) steam(him, 2, 0.09, 1.0, 1.15, [0, 0.8, 0.6]);
    });
    [0.4, 1.56, 2.72].forEach((a) => {
      if (now(a)) steam(him, 2, 0.1, 0.8, 1.1, [0, 0.3, 1]);
    });
  },
  recover(him, now) {
    const { J, me, springs } = him;
    CLAPS.forEach((a) => {
      if (now(a)) emit(him, 'puff', { on: J.body, x: 0, y: 0.3, z: 2.3, n: 4, r: 0.13 });
    });
    if (now(0.78)) kick(him, 'a', -1.6);
    if (now(REC.plop)) {
      kick(him, 'a', 4);
      kick(him, 'b', 2.5);
      streak(him, SIDE, 2.4, 0, 1.4);
    }
    if (now(REC.plop + 0.5)) kick(him, 'c', 2);
    if (now(REC.boot)) {
      kick(him, 'a', -4.5);
      kick(him, 'c', 2);
      streak(him, SIDE * 0.9, 1.3, 0.3, 0.7);
    }
    if (now(REC.plop + 1.0)) kick(him, 's', 3);
    if (now(REC.plop + 2.0)) kick(him, 's', -3);
    if (now(REC.burst)) {
      streak(him, 0, 4.8, 0, 1.6);
      emit(him, 'puff', { on: me.root, x: 0, y: 4.8, z: 0.2, kind: 'steam', n: 6, r: 0.24, speed: 2.4 });
    }
    if (now(REC.land)) {
      dust(him, 0, 0.3, 9, 0.3);
      springs.s1.v += 5;
      springs.s2.v += 4;
      springs.hy0.v += 7;
      springs.hy1.v += 7;
      springs.c0.v += 5;
      springs.c1.v -= 5;
    }
    if (now(REC.hic)) springs.s2.v += 3;
    if (now(REC.pop)) pop(him, 'crown', [0.02, -0.55, 2.0], 0.14);
  },
  recoverspit(him, now) {
    if (now(DUD.drop - TOTAL.strikespit + FAIL)) steam(him, 2, 0.09, 0.8, 1.4, [0, 0.4, 1]);
    if (now(DUD.plop - TOTAL.strikespit + FAIL)) streak(him, 0, 0.12, PLOP, 0.5);
  },
  windspit(him, now) {
    if (now(0.05)) whirl(him, 0.6, 2.2);
  },
  strikespit(him, now) {
    const {
      life,
      ring: [far, high, nearer],
    } = flightOf(him);
    SHOTS.forEach((a) => {
      if (now(a)) steam(him, 5, 0.18, 2.6, 1.45);
    });
    if (now(FAIL + 0.05)) steam(him, 3, 0.12, 0.8, 1.5);
    SHOTS.forEach((a, i) => {
      if (now(a + life)) streak(him, sin(AIM[i]) * far, high, cos(AIM[i]) * far - nearer, 0.35);
    });
  },
  panic(him, now) {
    [0.2, 0.5, 0.8, 1.1, 1.35].forEach((a, i) => {
      if (now(a)) {
        dust(him, i % 2 ? 1 : -1, 0, 2, 0.13);
        steam(him, 2, 0.12, 1.6, 1.9);
      }
    });
  },
  gasp(him, now) {
    if (now(0.02)) whirl(him, 0.5, 2);
  },
  ouch(him, now) {
    const { springs } = him;
    if (now(0.0)) {
      springs.c0.v += 6;
      springs.c1.v += 6;
    }
    if (now(0.36)) pop(him, 'crown', [0, -0.2, 1.6], 0.12);
  },
  laugh(him, now) {
    if (now(1.9)) steam(him, 2, 0.1);
  },
  disarmed(him, now) {
    const { J, springs } = him;
    if (now(0.0)) emit(him, 'clink', { on: J.crown, x: 0.9, y: 0.6, z: 0.4, dir: [0.7, 0.2, 0.6], r: 0.42 });
    if (now(0.07)) streak(him, 0, TOP + 0.5, 0, 0.7);
    if (now(0.06)) emit(him, 'sparks', { on: J.crown, x: 0, y: 0.6, z: 0.8, dir: [0, 0.4, 1], n: 14 });
    if (now(RINGOFF)) steam(him, 6, 0.2, 2.2, 1.0);
    if (now(RINGOFF + 1.03)) dust(him, 2.7, 2.5, 4, 0.16);
    SMALL.forEach((a) => {
      if (now(PFFT + a)) steam(him, 2, 0.09, 1.0, 1.15, [0, 0.8, 0.6]);
    });
    if (now(SLIP)) {
      emit(him, 'puff', {
        on: J.hood,
        x: -1.9,
        y: 1,
        z: 0,
        dir: [-1, 0.2, 0],
        kind: 'steam',
        n: 6,
        r: 0.2,
        speed: 2.2,
      });
      springs.rz.v -= 2.5;
      springs.c1.v += 5;
    }
    [0.12, 0.24, 0.36, 0.48, 0.6, 0.72].forEach((a) => {
      if (now(SLIP + a))
        emit(him, 'puff', {
          on: J.cheekR,
          x: 0,
          y: -0.15,
          z: 0,
          dir: [0, -1, 0],
          kind: 'steam',
          n: 2,
          r: 0.1,
          speed: 1.2,
        });
    });
    if (now(SLIP + GO + LAND)) dust(him, -3.4, 2.0, 5, 0.17);
  },
  helps(him, now) {
    const { springs } = him,
      { over, pop: bang, hug, down } = BATH,
      [x, y, z] = [3.4, 1.9, 1.55]; // the middle of the bath
    if (now(0.08)) whirl(him, 0.6, 2.2);
    if (now(over[0])) {
      steam(him, 4, 0.13, 1.8, 1.6, [0.4, 0.8, 0.2]);
      kick(him, 'a', -4);
    }
    if (now(over[1])) kick(him, 'a', 3);
    if (now(bang)) {
      streak(him, x, y, z, 1.0);
      emit(him, 'puff', { on: him.me.root, x, y, z, kind: 'steam', n: 5, r: 0.2, speed: 2.4 });
    }
    if (now(bang + 0.13)) {
      springs.rx.v -= 2.5;
      springs.s1.v += 3;
      springs.tip.v += 4;
    }
    if (now(bang + 0.25)) dust(him, x, z, 3, 0.14);
    if (now(hug)) {
      springs.rx.v -= 1.6;
      springs.c1.v += 3;
      springs.goo.v += 4;
    }
    if (now(down)) dust(him, x - 0.75, z + 0.5, 3, 0.13);
  },
  die(him, now) {
    const { J, me } = him;
    if (now(0.0))
      emit(him, 'chips', { on: J.hood, x: 0, y: 1, z: 1.6, dir: [0, 0.3, 1], n: 6, colors: ['red', 'yellow'] });
    if (now(0.45)) steam(him, 4, 0.16);
    if (now(0.75)) steam(him, 5, 0.2);
    if (now(BANG)) {
      emit(him, 'slam', { on: me.root, x: 0, y: 0, z: 0, r: 1.9 });
      streak(him, 0, 3.4, 0, 1.7);
      emit(him, 'puff', { on: me.root, x: 0, y: 3.2, z: 0, kind: 'steam', n: 12, r: 0.4, speed: 3 });
      emit(him, 'chips', {
        on: me.root,
        x: 0,
        y: 3.4,
        z: 0,
        n: 18,
        speed: 5,
        colors: ['red', 'yellow', '#6fd40c', 'blue'],
      });
    }
    if (now(BANG + 0.95)) {
      dust(him, 4.6, 0.3, 2, 0.15);
      dust(him, -3.6, 3, 2, 0.15);
    }
    if (now(BANG + 1.17)) dust(him, -3.5, 1.6, 5, 0.22);
    if (now(BANG + THUD[0])) {
      dust(him, 2.0, -2.0, 7, 0.32);
      dust(him, 3.6, -1.8, 4, 0.26);
    }
    if (now(BANG + THUD[1])) {
      dust(him, -0.6, 3.6, 7, 0.34);
      dust(him, 2.6, 3.6, 7, 0.34);
    }
  },
};

// What happened since the last picture: the clip `name` is `u` seconds old.
export const cues = (him, name, u) => CUES[name]?.(him, sinceLast(him.cue, name, u));
