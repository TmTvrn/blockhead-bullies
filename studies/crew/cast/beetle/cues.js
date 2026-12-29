// What is heard and seen on its moment: dust, chips, slams, and what of him rattles from it.
import { AXLE, LEGS, PIN, SIDE } from './model.js';
import { V } from './numbers.js';
import { TREE } from './props.js';
import { FOOT, PAIR, heavy, off } from './pose.js';
import {
  BACKSTEPS,
  BOWED,
  BURST,
  CLAPPED,
  HELPS,
  HORN_L,
  HORN_R,
  HORN_R_LIES,
  LEAD,
  ON_ROOF,
  POP,
  RUNSTEPS,
  SCRAPES,
  STAMPS,
} from './times.js';

// Only for the length of one call.
const v = V();

const puff = ({ me, J }, x, z, n = 4, r = 0.26, o = {}) =>
  me.fx?.emit('puff', { on: J.all, x, y: 0.08, z, n, r, ...o });
const stamp = (him, i, r = 1.1) => {
  const { J, me } = him,
    f = J['foot' + LEGS[i][0]].position;
  me.fx?.emit('slam', { on: J.all, x: f.x, y: 0.03, z: f.z, r, star: false });
  puff(him, f.x, f.z, 6, 0.24);
  jolt(him, 3);
};
export const jolt = ({ P, springs }, k) => {
  k *= P.calm;
  springs.hood.v += k * 1.1;
  springs.cL.v += k;
  springs.cR.v += k * 0.8;
  springs.hL.v -= k * 0.7;
  springs.hR.v -= k * 0.6;
  springs.y.v -= k * 0.25;
};
const clack = (him) => {
  const { me, placed, J } = him;
  v.set(...me.tip.L).applyMatrix4(placed.hornL);
  puff(him, v.x, v.z, 7, 0.24, { y: v.y, speed: 2.6 });
  me.fx?.emit('chips', {
    on: J.all,
    x: v.x,
    y: v.y,
    z: v.z,
    n: 9,
    speed: 4,
    dir: [0, 1, 0.5],
    colors: ['steel', 'brass'],
    size: 0.06,
  });
};
const scrape = (him, dir, n = 3) => {
  const { me, placed, J } = him;
  for (const [h, sd] of SIDE) {
    if (off(him, h)) continue;
    v.set(...me.tip[h]).applyMatrix4(placed['horn' + h]);
    puff(him, v.x, v.z, n, 0.2, { dir: [dir * sd, 0.5, 0.2], speed: 2.2 });
    me.fx?.emit('chips', {
      on: J.all,
      x: v.x,
      y: 0.1,
      z: v.z,
      n: 3,
      speed: 2.4,
      dir: [dir * sd, 0.9, 0.3],
      colors: ['steel'],
      size: 0.04,
    });
  }
};
const PLACES = [0, 1, 2, 3];
// The two feet of a pair that have just come down (PAIR in pose.js).
const pairOf = (i) => PLACES.filter((j) => PAIR[j] === i % 2);
// Where foot j stands in the ceremony and in the run, seen from the ring.
const inRing = ({ P }, j) => [3.85 * LEGS[j][1], P[FOOT[j].z] + (j < 2 ? 1.2 : -2.35)];
const dustAt = (him, j, n, r) => {
  const { x, z } = him.J['foot' + LEGS[j][0]].position;
  puff(him, x, z, n, r);
};
const NONE = [];
// [when, what], by the name of the clip
const CUES = {
  sumo: [
    [
      BOWED,
      (him) => {
        puff(him, 1.2, 5.4, 2, 0.16);
        puff(him, -1.2, 5.4, 2, 0.16);
      },
    ],
    [STAMPS[0], (him) => stamp(him, 0, 0.9)],
    [
      STAMPS[1],
      (him) => {
        stamp(him, 1, 1.8);
        jolt(him, 3);
      },
    ],
    ...BACKSTEPS.map((c, i) => [
      c,
      (him) => {
        for (const j of pairOf(i)) puff(him, ...inRing(him, j), 2, 0.2);
        jolt(him, 0.8);
      },
    ]),
    [
      SCRAPES[0],
      (him) => {
        scrape(him, 1, 4);
        jolt(him, 1.5);
      },
    ],
    ...[0.05, 0.1].map((c) => [SCRAPES[0] + c, (him) => scrape(him, 1)]),
    ...[0.03, 0.08].map((c) => [SCRAPES[1] + c, (him) => scrape(him, -1)]),
    ...[0.03, 0.08, 0.13, 0.18].map((c) => [SCRAPES[2] + c, (him) => scrape(him, 1)]),
  ],
  charge: [
    ...RUNSTEPS.map((c, i) => [
      c,
      (him) => {
        const { me, J } = him;
        for (const j of pairOf(i)) {
          const [x, z] = inRing(him, j);
          puff(him, x, z - 0.6, 4, 0.28, { dir: [0, 0.4, -1], speed: 3 });
          if (i > 1) me.fx?.emit('slam', { on: J.all, x, y: 0.03, z, r: 0.7, star: false });
        }
        jolt(him, 1.5);
      },
    ]),
    [
      0.66,
      ({ me, J }) => {
        me.fx?.emit('slam', { on: J.all, x: 0, y: 0.03, z: 2.4, r: 2.1, star: false });
      },
    ],
    [
      0.77,
      (him) => {
        const { me, J } = him;
        me.fx?.emit('slash', {
          on: J.all,
          x: 1.9 * heavy(him),
          y: 3.4,
          z: 2.6,
          axis: [-1, 0, 0],
          dir: [0, 0.7, 0.7],
          r: 2.2,
          sweep: 2.6,
          wide: 0.2,
          color: 'cream',
          life: 0.34,
        });
        puff(him, 0, 4.2, 8, 0.34);
        jolt(him, 4);
      },
    ],
  ],
  over: [
    [
      ON_ROOF,
      (him) => {
        const { me, J, P } = him;
        me.fx?.emit('slam', { on: J.all, x: P.x, y: 0.03, z: -0.6, r: 1.9, star: true });
        puff(him, 0, 0, 12, 0.36);
        jolt(him, 6);
      },
    ],
    [
      1.5,
      (him) => {
        puff(him, -3, -1, 5);
        puff(him, 2.4, -1, 5);
      },
    ],
    ...[1.62, 1.74, 1.86].map((c) => [
      c + 0.06,
      (him) => {
        puff(him, -3.2, -2, 4, 0.22, { speed: 3 });
        puff(him, 2.4, -2, 4, 0.22, { speed: 3 });
      },
    ]),
    [
      2.09,
      (him) => {
        const { P } = him;
        puff(him, P.x, 0, 8);
        jolt(him, 3);
      },
    ],
    [
      3.16,
      (him) => {
        const { me, J } = him;
        me.fx?.emit('slam', { on: J.all, x: 0, y: 0.03, z: -1, r: 1.4, star: true });
        puff(him, 0, 0, 9, 0.3);
      },
    ],
    [
      3.57,
      (him) => {
        for (let i = 0; i < 4; i++) stamp(him, i, 0.7);
        jolt(him, 4);
      },
    ],
    [
      POP,
      ({ me, J }) => {
        me.fx?.emit('puff', { on: J.hood, x: 0, y: 2.2, z: -0.35, n: 5, r: 0.14, speed: 1.6 });
      },
    ],
  ],
  brace: [0.2, 0.45, 0.7, 0.95, 1.2].map((c) => [c + 0.08, (him) => jolt(him, 1.6)]),
  clap: [
    [
      CLAPPED,
      (him) => {
        const { me, J } = him;
        clack(him);
        me.fx?.emit('slam', {
          on: J.all,
          x: 1.6 * heavy(him),
          y: 0.03,
          z: 3.2,
          r: heavy(him) ? 1.1 : 2.0,
          star: false,
        });
        puff(him, 1.6 * heavy(him), 3.4, 10, 0.3);
        jolt(him, 5);
      },
    ],
  ],
  rung: [0.08, 0.24, 0.42].map((c) => [
    c,
    (him) => {
      for (const j of PLACES) dustAt(him, j, 1, 0.16);
    },
  ]),
  fidget: [
    ...[0.53, 0.68, 0.83, 0.98, 3.78, 3.93, 4.08, 4.23].map((c, i) => [
      c,
      (him) => {
        for (const j of pairOf(i)) dustAt(him, j, 2, 0.18);
      },
    ]),
    [
      1.47,
      (him) => {
        const { me, J } = him;
        for (const n of ['L', 'R'])
          me.fx?.emit('puff', { on: J['fan' + n], x: 0, y: 0.5, z: 0, kind: 'soot', n: 5, r: 0.24, speed: 2 });
        jolt(him, 1.5);
      },
    ],
    ...[2.0, 2.25, 2.5, 2.8].map((c) => [
      c,
      (him) => {
        puff(him, -2.6, -3.4, 3, 0.2, { speed: 2.4 });
        puff(him, 3.4, -1.6, 3, 0.2, { speed: 2.4 });
      },
    ]),
    [
      3.3,
      (him) => {
        stamp(him, 0, 0.9);
        jolt(him, 4);
      },
    ],
    ...[5.14, 5.64].map((c) => [c, (him) => puff(him, 3.8, 0.2, 6, 0.24, { dir: [0, 0.45, -1], speed: 3 })]),
    ...[6.38, 6.44, 6.5].map((c, i) => [
      c,
      (him) => {
        puff(him, -3.8, 0.9 - i, 6, 0.3, { dir: [0, 0.6, -1], speed: 4.4 });
        if (i === 1) jolt(him, 2);
      },
    ]),
    [7.1, (him) => jolt(him, 3)],
    [7.7, (him) => jolt(him, 2)],
  ],
  disarmed: [
    [
      HORN_L,
      (him) => {
        if (!off(him, 'L')) pop(him, 1);
      },
    ],
    [
      0.93,
      (him) => {
        if (off(him, 'L')) return;
        puff(him, 5, 0.6, 9, 0.28);
        jolt(him, 1);
      },
    ],
    [HORN_R, (him) => pop(him, -1)],
    [3.82, (him) => jolt(him, 1.5)],
    [
      HORN_R_LIES,
      (him) => {
        puff(him, -5, 0.6, 9, 0.3);
        jolt(him, 1);
      },
    ],
  ],
  surrender: [
    [
      0.6 + LEAD,
      (him) => {
        puff(him, 0, 2.6, 5, 0.22);
        puff(him, 3, 0, 4, 0.22);
        puff(him, -3, 0, 4, 0.22);
      },
    ],
  ],
  helps: [
    [HELPS.lift, (him) => [-1, 1].forEach((s) => puff(him, 3.7 * s, TREE.z, 3, 0.2))],
    [HELPS.stuck, (him) => jolt(him, 2)],
    [HELPS.up, (him) => jolt(him, 3)],
    [
      HELPS.blow,
      ({ me, J }) => {
        for (const [speed, r] of [
          [7, 0.2],
          [5, 0.26],
        ])
          me.fx?.emit('puff', { on: J.all, x: 0, y: 2.0, z: 3.9, kind: 'steam', n: 4, r, speed, dir: [-0.3, -0.3, 1] });
      },
    ],
    [
      HELPS.land,
      (him) => {
        const { me, J } = him;
        me.fx?.emit('slam', { on: J.all, x: 0, y: 0.03, z: TREE.z, r: 1.3, star: false, cracks: false });
        for (const x of [-4.2, -1.5, 1.5, 4.4]) puff(him, x, TREE.z, 4, 0.28);
        jolt(him, 4);
      },
    ],
    ...[0.2, 0.5].map((s) => [
      HELPS.land + s,
      ({ me, J }) => {
        me.fx?.emit('puff', { on: J.hood, x: 0, y: 1.6, z: 0.6, kind: 'steam', n: 3, r: 0.16, speed: 1.4 });
      },
    ]),
  ],
  die: [
    [
      BURST,
      (him) => {
        const { me, J } = him;
        me.fx?.emit('blast', { on: J.all, x: 0, y: 2.6, z: 0, r: 1.7, colors: ['red', 'blue', 'brass', 'yellow'] });
        puff(him, 0, 0, 14, 0.4);
      },
    ],
    [
      1.35,
      (him) => {
        puff(him, 5, 2, 4);
        puff(him, -4.6, 1.4, 4);
      },
    ],
  ],
};
const pop = (him, s) => {
  const { J, me } = him,
    p = { on: J.yoke, x: PIN[0] * s, y: PIN[1] - AXLE[1], z: 0.8 };
  me.fx?.emit('clink', { ...p, r: 0.6, dir: [0, 0, 1] });
  me.fx?.emit('chips', { ...p, n: 9, speed: 5, dir: [s, 0.6, 1], colors: ['brass', 'red', 'steel'], size: 0.09 });
  jolt(him, 4);
};
// Plays what lies between the last picture and this one.
export function playCues(him) {
  const { P, played } = him;
  if (P.clip !== played.clip || P.ct < played.at - 0.01) {
    played.clip = P.clip;
    played.at = P.ct > 0.12 ? P.ct : -1;
  }
  for (const [at, effect] of CUES[P.clip] ?? NONE) if (played.at < at && P.ct >= at) effect(him);
  played.at = P.ct;
}
