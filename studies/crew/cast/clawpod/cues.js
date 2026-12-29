// What he sets off when something happens in a clip: dust, sparks, slams, and what of him rattles from it.
import * as T from 'three';
import { matrixIn } from '../../kit/joints.js';
import { FOOT, L2, SX, SZ, TIP } from './hand.js';
import { HUT } from './model.js';
import { ALL, FAR, ROTL } from './numbers.js';
import { limp, slips } from './pose.js';
const { PI, cos, floor, sin } = Math;
const v = new T.Vector3(),
  M = new T.Matrix4(); // only for the length of one call

const emit = ({ me }, name, o) => me.fx?.emit(name, o),
  at = ({ J }, n, x, y, z, o) => ({ on: J[n], x, y, z, ...o }),
  ground = ({ me }, x, z, o) => ({ on: me.root, x, y: 0.05, z, ...o });
const dust = (him, x = him.P.x, z = him.P.z, n = 6, r = 0.22) =>
  emit(him, 'puff', ground(him, x, z, { n, r, speed: 1.6 }));
// Sparks where fingertip i stands.
const spark = (him, i, n = 3) =>
  emit(
    him,
    'sparks',
    ground(him, SX[i] * FOOT[0] + him.P['x' + i], SZ[i] * FOOT[1] + him.P['z' + i], { n, speed: 1.6 }),
  );

const EFFECT = {
  off(him) {
    dust(him, 0, 0, 10, 0.3);
  },
  gasp(him) {
    const { G } = him;
    G.nod.v += 3;
  },
  clap(him) {
    const { G } = him;
    emit(
      him,
      'slam',
      ground(him, 0, FAR, { y: 0.02, r: slips(him) || limp(him) ? 0.8 : 1.7, cracks: !limp(him), star: false }),
    );
    if (!limp(him)) emit(him, 'sparks', ground(him, 0, FAR + 1.2, { y: 0.4, dir: [0, 0.6, 1], n: 22, speed: 7 }));
    for (const s of [-1, 1]) dust(him, s * 2, FAR, 7, 0.3);
    G.nod.v += 7;
    G.rx.v += 2;
  },
  land2(him) {
    dust(him, 0, FAR + 1, 5);
  },
  plop(him) {
    const { G } = him;
    emit(him, 'slam', ground(him, 0, FAR, { y: 0.02, r: 1.3, cracks: false, star: false }));
    for (const s of [-1, 1]) dust(him, s * 1.9, FAR + 0.6, 6, 0.28);
    G.nod.v += 9;
    G.rx.v += 1.2;
  },
  empty(him) {
    const { G } = him;
    G.nod.v += 3;
    G.rx.v += 1;
  },
  leap(him) {
    dust(him, 0, FAR, 8, 0.28);
  },
  home(him) {
    const { G } = him;
    for (const i of ALL) dust(him, SX[i] * FOOT[0], SZ[i] * FOOT[1], 3, 0.2);
    G.nod.v -= 5;
  },
  push(him) {
    spark(him, 2);
  },
  shoot(him) {
    const { G, P } = him;
    emit(him, 'clink', ground(him, P.bx, P.bz - 0.2, { y: 0.5, dir: [0, 0.3, 1], r: 0.6 }));
    emit(him, 'sparks', ground(him, 0, 3.4, { y: 0.3, dir: [0, 0.4, 1], n: 16, speed: 7, spread: 0.4 }));
    G.nod.v -= 4;
    G.rx.v -= 2;
  },
  hug(him) {
    const { G } = him;
    G.rz.v += 1.2;
  },
  hug1(him) {
    const { G } = him;
    G.rz.v -= 1.4;
  },
  slip(him) {
    const { G } = him;
    spark(him, 1, 5);
    G.nod.v += 3;
  },
  pocket(him) {
    const { G } = him;
    G.nod.v += 3;
  },
  duck(him) {
    const { G } = him;
    for (const i of ALL) dust(him, SX[i] * FOOT[0], SZ[i] * FOOT[1] + FAR, 2, 0.18);
    G.nod.v += 5;
  },
  belly(him) {
    dust(him, 1.6, 1.4, 4, 0.2);
    dust(him, -1.6, 1.4, 4, 0.2);
  },
  bolt(him) {
    const { G, P } = him;
    emit(him, 'sparks', ground(him, P.x, P.z + 1.2, { y: 1.9, n: 8, speed: 3 }));
    G.nod.v += 3;
  },
  crack(him) {
    const { G } = him;
    emit(him, 'sparks', at(him, 'shank0', 0, -L2, 0, { dir: [0, 1, 0], n: 9, speed: 3 }));
    emit(him, 'puff', at(him, 'shank0', 0, -L2, 0, { kind: 'steam', n: 2, r: 0.12, speed: 1 }));
    G.rz.v += 1.5;
  },
  brood(him) {
    const { G } = him;
    G.nod.v += 4;
  },
  whirr(him) {
    emit(him, 'sparks', at(him, 'mast', 0, 0.9, 0, { n: 12, speed: 4 }));
  },
  fold(him) {
    dust(him, 0, 2.4, 3, 0.16);
  },
  nutoff(him) {
    const { G } = him;
    emit(him, 'clink', at(him, 'mast', 0, 0.4, 0, { dir: [-1, 0.3, 0.4], r: 0.7 }));
    emit(him, 'sparks', at(him, 'mast', 0, 0.4, 0, { dir: [-1, 0.5, 0.2], n: 16, speed: 5 }));
    G.nod.v += 5;
  },
  crash(him) {
    emit(him, 'slam', ground(him, ROTL[0].x, ROTL[0].z, { y: 0.02, r: 1.0, cracks: false, star: false }));
    emit(him, 'sparks', ground(him, ROTL[0].x - 1, ROTL[0].z, { n: 14, speed: 4 }));
    dust(him, ROTL[0].x, ROTL[0].z, 6);
  },
  jump(him) {
    dust(him, 0, 0, 6);
  },
  thud(him) {
    for (const i of ALL) dust(him, SX[i] * FOOT[0], SZ[i] * FOOT[1], 2, 0.18);
  },
  pinoff(him) {
    const { G } = him;
    emit(him, 'sparks', at(him, 'body', 0, -1.6, 0.4, { dir: [-0.3, 0.2, 1], n: 12, speed: 4 }));
    G.nod.v += 4;
  },
  pinhit(him) {
    emit(him, 'clink', ground(him, 0, 0.4, { y: 0.15, dir: [0, 0.4, 1], r: 0.7 }));
    emit(him, 'sparks', ground(him, 0, 0.5, { y: 0.1, dir: [0, 0.4, 1], n: 8, speed: 3 }));
  },
  splat(him) {
    const { G } = him;
    emit(him, 'slam', ground(him, 0, 0, { y: 0.02, r: 1.5, cracks: false, star: false }));
    for (const i of ALL) dust(him, SX[i] * 4, SZ[i] * 3.6, 3, 0.2);
    G.nod.v += 6;
  },
  soft(him) {
    const { G } = him;
    for (const s of [-1, 1]) emit(him, 'puff', ground(him, s * 1.5, 0.6, { y: HUT[1], n: 3, r: 0.14, speed: 1.4 }));
    G.nod.v += 3;
  },
  burst(him) {
    emit(him, 'blast', at(him, 'body', 0, 0, 0, { r: 1.5, colors: ['red', 'blue', 'yellow', 'steel'] }));
    emit(him, 'puff', at(him, 'body', 0, 0, 0, { kind: 'dust', n: 12, r: 0.5, speed: 4 }));
    emit(him, 'chips', at(him, 'body', 0, 0, 0, { n: 16, speed: 6, colors: ['red', 'blue', 'yellow'] }));
  },
  rain1(him) {
    dust(him, 2, 1.5);
  },
  rain2(him) {
    dust(him, -2.6, 1);
  },
};
// Those with a number behind their name.
const NUMBERED = {
  wash(him, i) {
    const { P } = him;
    const a = i * 2.4;
    for (const s of [0, PI])
      emit(
        him,
        'puff',
        ground(him, P.x + 2.4 * cos(a + s), P.z + 2.4 * sin(a + s), {
          n: 1,
          r: 0.2,
          speed: 1.4,
          dir: [cos(a + s), 0.12, sin(a + s)],
        }),
      );
  },
  tap(him, i) {
    emit(him, 'puff', ground(him, SX[i] * FOOT[0], SZ[i] * FOOT[1] + 0.5, { n: 1, r: 0.1, speed: 0.6 }));
  },
  drum(him, i) {
    const { G } = him;
    spark(him, floor(i / 10), 2);
    G.nod.v += 0.6;
  },
  knock(him) {
    const { G } = him;
    emit(him, 'clink', at(him, 'body', 1.05, 1.75, -0.7, { dir: [0.2, 1, 0], r: 0.4 }));
    G.rx.v += 0.8;
  },
  count(him) {
    const { G } = him;
    G.nod.v += 1.5;
  },
  slap(him, i) {
    const { G, J } = him;
    v.set(0, -TIP * 0.7, 0).applyMatrix4(matrixIn(J.all, J.tip1, M));
    emit(him, 'sparks', ground(him, v.x, v.z, { n: 7, speed: 3 }));
    dust(him, v.x, v.z, 3, 0.18);
    G.nod.v += i % 2 ? 4 : -4;
    G.sy.v += 1;
  },
  flop(him, i) {
    const { G } = him;
    const s = SX[i % 2];
    dust(him, s * 3, 3.4, i > 5 ? 1 : 2, 0.16);
    G.nod.v -= s * (i > 5 ? 0.6 : 1.6);
  },
  rap(him, i) {
    const { G } = him;
    emit(him, 'clink', ground(him, 0, 0, { y: HUT[1] + 0.9, dir: [0, 1, 0.3], r: 0.45 + 0.15 * i }));
    G.nod.v += 3;
  },
  clench(him) {
    const { G } = him;
    G.nod.v += 5;
    for (const j of ALL) dust(him, SX[j] * 1.8, SZ[j] * 1.6, 1, 0.14);
  },
  spin(him) {
    const { P } = him;
    emit(him, 'sparks', ground(him, P.bx, P.bz, { dir: [0, 0.3, 1], n: 3, speed: 2.4, spread: 0.4, life: 0.35 }));
  },
};

// Most names have no effect: they only say that this happened.
export function hear(him, name) {
  if (EFFECT[name]) EFFECT[name](him);
  else NUMBERED[name.replace(/\d+$/, '')]?.(him, +(name.match(/\d+/)?.[0] ?? 0));
}
