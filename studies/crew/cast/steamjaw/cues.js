// What he sets off when something happens in a clip: steam, sparks, dust, slams, and what of him rattles from it.
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { FOOTX, FOOTZ, H, ROOF } from './model.js';
const { abs, ceil, cos, sin } = Math;

const emit = ({ me }, name, o) => me.fx?.emit(name, o),
  at = ({ J }, n, x, y, z, o) => ({ on: J[n], x, y, z, ...o });
const dust = (him, n = 5, r = 0.2, z = 0) =>
  emit(him, 'puff', { on: him.me.root, x: him.P.x, y: 0.05, z: him.P.z + z, n, r, speed: 1.6 });
function toot(him, n = 2, r = 0.16, speed = 2.2) {
  for (const s of [-1, 1])
    emit(
      him,
      'puff',
      at(him, 'upper', s * 1.72, ROOF - 0.12 - H[1], 0.2, {
        kind: 'steam',
        n: ceil(n / 2),
        r,
        speed,
        dir: [s, 0.7, 0],
      }),
    );
}
function bite(him, n) {
  for (const s of [-1, 0, 1])
    emit(
      him,
      'sparks',
      at(him, 'lower', s * 1.4, -0.1, 3.0 - abs(s) * 0.4, { dir: [s * 1.2, 0.4, 1], n, speed: 6, spread: 0.7 }),
    );
}
// The ring dissolves in three wisps.
function ringPuff(him, a) {
  const { P, me } = him;
  for (const k of [0, 2.1, 4.2])
    emit(him, 'puff', {
      on: me.root,
      x: P.ringX + P.ringR * cos(a + k),
      y: P.ringY + P.ringR * sin(a + k),
      z: P.ringZ,
      kind: 'steam',
      n: 1,
      r: 0.2,
      speed: 0.3,
      dir: [0, 1, 0],
    });
}

const EFFECT = {
  snap(him) {
    const { G } = him;
    bite(him, 16);
    emit(him, 'clink', at(him, 'lower', 0, 0.1, 3.4, { dir: [0, 0, 1], r: 0.75 }));
    G.nod.v += 5;
    G.low.v += 4;
  },
  land(him) {
    const { P, me } = him;
    emit(him, 'slam', { on: me.root, x: 0, y: 0.02, z: P.z + 0.2, r: 1.5, cracks: true, star: false });
    dust(him, 8, 0.26);
  },
  pop(him) {
    const { G } = him;
    emit(him, 'puff', at(him, 'lower', 0, 0.1, 2.8, { kind: 'steam', n: 9, r: 0.34, speed: 4, dir: [0, 0.25, 1] }));
    emit(him, 'sparks', at(him, 'lower', 0, 0.2, 3.1, { dir: [0, 0.6, 1], n: 12, speed: 5 }));
    G.roof.v -= 6;
  },
  seat(him) {
    const { G, P, me } = him;
    dust(him, 9, 0.3);
    emit(him, 'slam', { on: me.root, x: P.x, y: 0.02, z: P.z - 0.6, r: 1.1, cracks: false, star: false });
    G.lid.v += 5;
    G.nod.v -= 4;
  },
  plop(him) {
    const { G, P, J } = him,
      o = { on: J.all, x: P.x, y: 0.05, z: P.z - 0.6 };
    emit(him, 'puff', { ...o, n: 9, r: 0.3, speed: 1.6 });
    emit(him, 'slam', { ...o, y: 0.02, r: 1.1, cracks: false, star: false });
    G.lid.v += 5;
    G.nod.v -= 4;
  },
  chindown(him) {
    dust(him, 6, 0.2, 1.4);
  },
  suck(him) {
    const { G } = him;
    G.low.v += 3;
    G.nod.v += 3;
    bite(him, 2);
  },
  gulp(him) {
    const { G } = him;
    toot(him, 3, 0.14);
    G.low.v += 3;
  },
  bite(him) {
    bite(him, 5);
  },
  spit(him) {
    const { G } = him;
    emit(him, 'puff', at(him, 'lower', 0, 0.5, 3.0, { kind: 'steam', n: 8, r: 0.3, speed: 7, dir: [0, 1.3, 1] }));
    emit(him, 'sparks', at(him, 'lower', 0, 0.4, 3.2, { dir: [0, 1.4, 1], n: 18, speed: 8, spread: 0.35 }));
    G.nod.v -= 4;
  },
  wisp(him) {
    ringPuff(him, 0.4);
  },
  wisp2(him) {
    ringPuff(him, 2.6);
  },
  bonk(him) {
    const { G } = him;
    emit(him, 'clink', at(him, 'upper', 0, 3.0, 1.2, { dir: [0, 1, 0.3], r: 0.6 }));
    G.nod.v += 5;
  },
  chin(him) {
    const { G, me } = him;
    emit(him, 'puff', { on: me.root, x: 0, y: 0.05, z: 3, n: 6, r: 0.2, speed: 1.6 });
    G.low.v -= 3;
    G.nod.v -= 3;
  },
  burp(him) {
    const { G } = him;
    G.roof.v += 4;
    G.nod.v -= 2;
  },
  back(him) {
    dust(him, 5);
  },
  fold(him) {
    dust(him, 4, 0.18, 0.8);
  },
  peep(him) {
    toot(him, 2, 0.13, 3);
  },
  peep2(him) {
    toot(him, 2, 0.13, 2);
  },
  late(him) {
    const { G, P } = him;
    if (P.loose) {
      emit(him, 'sparks', at(him, 'lower', 1.7 * P.loose, 0, 2.0, { dir: [P.loose, 0.4, 0.6], n: 7, speed: 4 }));
      G.loose.v += 1.5;
    }
  },
  pin(him) {
    const { G, P } = him;
    emit(him, 'clink', at(him, 'upper', 2.1 * P.m, 0, 0, { dir: [P.m, 0.2, 0.4], r: 0.7 }));
    emit(him, 'sparks', at(him, 'upper', 2.1 * P.m, 0, 0, { dir: [P.m, 0.5, 0], n: 14, speed: 5 }));
    G.nod.v -= 3;
  },
  pin2(him) {
    const { G, P } = him;
    emit(him, 'sparks', at(him, 'upper', -2.1 * P.m, 0, 0, { dir: [-P.m, 0.5, 0], n: 14, speed: 5 }));
    G.nod.v -= 2;
  },
  jawdrop(him) {
    const { G } = him;
    dust(him, 9, 0.28, 1);
    G.swing.v += 7;
    G.swing2.v += 4;
  },
  burst(him) {
    emit(him, 'blast', at(him, 'body', 0, 0.2, 1.4, { r: 1.5, colors: ['red', 'blue', 'yellow', 'brass'] }));
    emit(him, 'puff', at(him, 'body', 0, 0.2, 1.4, { kind: 'steam', n: 12, r: 0.5, speed: 4 }));
    emit(him, 'chips', at(him, 'body', 0, 0.2, 1.4, { n: 16, speed: 6, colors: ['red', 'blue', 'yellow'] }));
  },
  thump(him) {
    const { me } = him;
    dust(him, 10, 0.28);
    emit(him, 'slam', { on: me.root, x: 0.3, y: 0.02, z: -1.6, r: 1.0, cracks: false, star: false });
  },
  rain1(him) {
    const { me } = him;
    emit(him, 'puff', { on: me.root, x: 1.5, y: 0.05, z: 1.5, n: 6, r: 0.2, speed: 1.2 });
  },
  rain2(him) {
    const { me } = him;
    emit(him, 'puff', { on: me.root, x: -2, y: 0.05, z: 1, n: 6, r: 0.2, speed: 1.2 });
  },
};
// Those with a number behind their name. i = the number; of `heave` the last figure is the boot.
const NUMBERED = {
  notch(him, i) {
    const { G } = him;
    toot(him, 2 + (i > 3), 0.13 + 0.02 * i, 2.6);
    G.nod.v -= 1.5;
    G.roof.v += 2;
  },
  stamp(him, i) {
    const { P, me } = him;
    const j = i % 10 === 1 ? 1 : 0;
    emit(him, 'puff', {
      on: me.root,
      x: sides[j] * FOOTX,
      y: 0.05,
      z: P['z' + j] + FOOTZ + 0.3,
      n: 4,
      r: 0.18,
      speed: 1.3,
    });
  },
  step(him) {
    const { P, me } = him;
    emit(him, 'puff', { on: me.root, x: P.x, y: 0.04, z: -0.8, n: 1, r: 0.12, speed: 0.7 });
  },
  tug(him) {
    const { G } = him;
    toot(him, 2, 0.14);
    G.nod.v -= 1;
  },
  clang(him, i) {
    const { P, me } = him;
    emit(him, 'sparks', { on: me.root, x: P.ox, y: 0.05, z: P.oz, n: 7 - i, speed: 2.5 });
  },
  // He stands turned when he plays with the little ones: this dust goes by his own boots.
  backstep(him, i) {
    const { P, J } = him;
    emit(him, 'puff', { on: J.all, x: sides[i] * FOOTX, y: 0.05, z: P['z' + i] + FOOTZ, n: 4, r: 0.18, speed: 1.3 });
  },
  skid(him, i) {
    const { P, J } = him;
    emit(him, 'puff', { on: J.all, x: sides[i % 2] * FOOTX, y: 0.05, z: P.z + FOOTZ, n: 3, r: 0.22, speed: 1.8 });
    if (i % 2) toot(him, 2, 0.14);
  },
  trail(him, i) {
    const { P, me } = him;
    emit(him, 'sparks', {
      on: me.root,
      x: P.ox,
      y: P.oy,
      z: P.oz,
      dir: [0, i < 30 ? -1 : 1, 0],
      n: 3,
      speed: 1.2,
      spread: 0.25,
      life: 0.5,
    });
    if (i < 22 && i % 2 === 0)
      emit(him, 'puff', {
        on: me.root,
        x: P.ox,
        y: P.oy - 0.4,
        z: P.oz,
        kind: 'steam',
        n: 1,
        r: 0.16,
        speed: 0.2,
        dir: [0, -1, 0],
      });
  },
  scrape(him, i) {
    const { P, me } = him;
    for (const x of [-1.3, 0, 1.3])
      emit(him, 'sparks', { on: me.root, x, y: 0.05, z: P.z + 1.3, dir: [x * 0.3, 0.4, 1], n: 4, speed: 3 });
    if (i === 1) dust(him, 4, 0.18, 1.2);
  },
  jetB(him) {
    emit(him, 'puff', at(him, 'lower', 0, 0.2, 2.9, { kind: 'steam', n: 3, r: 0.26, speed: 11, dir: [0, -0.05, 1] }));
  },
  jerk(him, i) {
    const { G } = him;
    toot(him, 2 + 2 * i, 0.13 + 0.03 * i, 2.5 + i);
    G.roof.v += 2 + i;
    dust(him, 2, 0.12, -1.4);
  },
  jetA(him) {
    emit(him, 'puff', at(him, 'lower', 0, 0.5, 2.8, { kind: 'steam', n: 2, r: 0.2, speed: 8, dir: [0, 1.4, 1] }));
  },
  tick(him) {
    const { P, me } = him;
    emit(him, 'sparks', { on: me.root, x: P.cx1, y: 0.05, z: P.cz1, n: 3, speed: 1.5 });
  },
  jet(him, i) {
    emit(
      him,
      'puff',
      at(him, 'lower', 1.5, 0.05, 2.8, {
        kind: 'steam',
        n: 3 + 3 * i,
        r: 0.12 + 0.06 * i,
        speed: 3 + 1.6 * i,
        dir: [1, 0.05, 0.5],
      }),
    );
  },
  hic(him) {
    const { G } = him;
    G.lid.v += 5;
    G.roof.v += 3;
    toot(him, 1, 0.12);
  },
  clack(him, i) {
    if (i % 2)
      emit(him, 'sparks', at(him, 'lower', i % 4 > 1 ? 0.8 : -0.8, 0.1, 3.3, { dir: [0, 0.6, 1], n: 3, speed: 2.5 }));
  },
  peck(him, i) {
    const { G } = him;
    emit(him, 'sparks', at(him, 'upper', 0, -0.7, 2.2, { dir: [0, 0.8, 1], n: 7 + 5 * i, speed: 4 }));
    G.nod.v -= 3;
  },
  teeth(him) {
    const { me } = him;
    emit(him, 'sparks', { on: me.root, x: 3.5, y: 0.05, z: 1.7, n: 4, speed: 2 });
  },
  pant(him, i) {
    if (i % 2) toot(him, 1, 0.12);
  },
};
NUMBERED.heave = NUMBERED.stamp;

// Most names have no effect: they only say that this happened.
export function hear(him, name) {
  if (EFFECT[name]) EFFECT[name](him);
  else NUMBERED[name.replace(/\d+[ab]?$|[ab]$/, '')]?.(him, +(name.match(/\d+/)?.[0] ?? 0));
}
