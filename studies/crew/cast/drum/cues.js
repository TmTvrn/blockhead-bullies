// What he sets off when something happens in a clip: sparks, dust, slams, and what of him rattles from it. The times stand in times.js.
import * as T from 'three';
import { SCALE } from '../../../bullies-v2/rig.js';
import { BALL, TREAD } from './model.js';
import { side } from './numbers.js';
import { lame } from './pose.js';
import { NUTFALL } from './times.js';
const { max, sign, sin } = Math;
const at = new T.Vector3(); // only for the length of one call

const emit = ({ me }, name, o) => me.fx?.emit(name, o);
// Where a point of a joint is in the world.
function where({ J }, n, p = [0, 0, 0]) {
  J[n].updateWorldMatrix(true, false);
  at.set(...p).applyMatrix4(J[n].matrixWorld);
  return { x: at.x, y: at.y, z: at.z };
}
function dust(him, x, z, n) {
  const { root } = him.me;
  root.updateWorldMatrix(true, false);
  at.set(x, 0.07, z).applyMatrix4(root.matrixWorld);
  emit(him, 'puff', { x: at.x, y: at.y, z: at.z, n, r: 0.15, speed: 0.8 });
}
// Where a beater strikes his own hood.
function low(him, i) {
  const p = where(him, i ? 'stickL' : 'stickR');
  p.y -= BALL * 0.8 * SCALE;
  p.z += BALL * 0.3 * SCALE;
  return p;
}

const EFFECT = {
  tick(him) {
    const { G } = him;
    G.vis.v += 4;
    him.keyBy++;
    emit(him, 'clink', { ...where(him, 'stickL', [0, 0.1 - BALL, 0]), dir: [0, 0.3, 1], r: 0.2 });
  },
  clang(him) {
    const { G, J } = him;
    if (J.stickR.userData.off) return;
    emit(him, 'clink', { on: J.hoop, x: -2.0, y: 0.2, z: 0.4, dir: [-0.4, 0.6, 0.6], r: 0.42 });
    G.rim.v += 5;
    G.visz.v += 3;
    G.vis.v -= 5;
    him.keyBy += 3;
  },
  clack({ G }) {
    G.vis.v -= 3;
    G.visz.v += 1.2;
  },
  soft({ G }) {
    G.visz.v += 0.8;
  },
  boom(him) {
    const { J, skin, nuts } = him;
    skin.hit(lame(him) < 0 ? 0 : side[1 - lame(him)] * 1.1, 0.3, 30, 1.0);
    emit(him, 'slam', { on: J.all, x: 0, y: 0, z: 0, r: lame(him) < 0 ? 2.2 : 1.9, cracks: true });
    for (const n of nuts) {
      n.v = 13;
      n.y = 0.1;
      n.s = 14;
    }
  },
  thud(him) {
    const { G, J } = him;
    emit(him, 'slam', { on: J.all, x: 0, y: 0, z: 0, r: lame(him) < 0 ? 1.9 : 1.4, star: false });
    G.vis.v += 8;
    G.visz.v += 2;
  },
  start({ G }) {
    G.vis.v += 5;
    G.visz.v += 1.5;
  },
  drop(him) {
    const { G } = him;
    G.vis.v += 3;
    const p = where(him, 'stickL', [0, 0, 0]);
    emit(him, 'puff', { ...p, y: 0.03, n: 4, r: 0.13, speed: 0.8 });
  },
  plop(him) {
    const { G, J } = him;
    emit(him, 'slam', { on: J.all, x: 0, y: 0, z: 0, r: 0.9, cracks: false, star: false });
    G.vis.v += 5;
  },
  knock(him) {
    const { G } = him;
    const o = lame(him) === 0 ? 1 : 0;
    emit(him, 'clink', { ...low(him, o), dir: [0, 0.7, 0.6], r: 0.17 });
    G.vis.v += 5;
    G.visz.v -= side[o] * 2;
  },
  bonk(him) {
    const { G } = him;
    emit(him, 'clink', { ...low(him, 1), dir: [0, 0.9, 0.5], r: 0.5 });
    G.vis.v += 9;
    G.visz.v -= 4;
    G.y.v -= 3;
    him.keyBy += 3;
  },
  whoosh(him) {
    const { J } = him;
    emit(him, 'slash', {
      on: J.all,
      at: [0, 3.9, 0],
      axis: [0, 1, 0],
      dir: [-0.2, 0, 1],
      r: 2.0,
      sweep: -2.6,
      wide: 0.12,
      life: 0.34,
      color: 'cream',
    });
  },
  skid(him) {
    const { J } = him;
    emit(him, 'puff', { on: J.all, x: 0, y: 0.04, z: 0, n: 8, r: 0.16, speed: 1.6 });
  },
  thud2(him) {
    const { G, J } = him;
    emit(him, 'puff', { on: J.all, x: side[lame(him) ? 1 : 0] * TREAD, y: 0.04, z: 0, n: 7, r: 0.16, speed: 1.3 });
    G.vis.v += 5;
    G.visz.v += 2;
    G.rim.v += 2;
  },
  tok0(him) {
    const { G } = him;
    G.vis.v += 6;
    G.visz.v += 2.5;
    emit(him, 'clink', { ...where(him, 'visor', NUTFALL[0].on), dir: [0, 1, 0.3], r: 0.2 });
  },
  tok1(him) {
    const { G } = him;
    G.vis.v += 5;
    G.visz.v -= 2.5;
    emit(him, 'clink', { ...where(him, 'visor', NUTFALL[1].on), dir: [0, 1, 0.3], r: 0.17 });
  },
  grip(him) {
    const { G } = him;
    G.visz.v += 0.8;
    emit(him, 'clink', { ...where(him, 'handL'), dir: [0.5, 0.6, 0.6], r: 0.12 });
  },
  jig(him) {
    const { G, P, nuts } = him;
    nuts.forEach((n, i) => {
      if (n.y < 0.3) {
        n.v = 2.2 + 3 * P.F.glow + 0.8 * sin(++him.seed * 2.3 + i);
        n.y = max(n.y, 0.05);
        n.s = 9;
      }
    });
    G.vis.v += 1.5;
  },
  creak(him) {
    const { G, J } = him;
    emit(him, 'sparks', { on: J.tuner, x: 0, y: 0.1, z: 0, n: 4, speed: 1.6, life: 0.3 });
    G.rim.v += 0.6;
  },
  tss(him) {
    const { G } = him;
    emit(him, 'clink', {
      ...where(him, 'visor', [lame(him) === 1 ? -1.6 : 1.6, 0.45, 2.75]),
      dir: [lame(him) === 1 ? -0.3 : 0.3, 0.8, 0.5],
      r: 0.34,
    });
    G.vis.v += 6;
    G.visz.v += 4;
  },
  dong({ G, skin }) {
    G.rim.v += 4;
    G.visz.v += 3;
    skin.shake(5);
  },
  click(him) {
    const { G } = him;
    him.keyBy++;
    G.vis.v += 3;
  },
  pop0(him) {
    const { G, J } = him;
    emit(him, 'clink', { on: J.body, at: [-2.6, 1.3, 0], dir: [-1, 0.4, 0.5], r: 0.45 });
    G.visz.v -= 3;
  },
  pop1(him) {
    const { J } = him;
    emit(him, 'sparks', { on: J.body, at: [2.6, 1.3, 0], dir: [1, 0.6, 0.3], n: 16, speed: 4 });
    emit(him, 'puff', { on: J.body, at: [2.6, 1.3, 0], kind: 'steam', n: 4, r: 0.16 });
  },
  drop0(him) {
    dust(him, -4.2, 0.4, 5);
  },
  slap0(him) {
    dust(him, -5.8, 2.6, 3);
  },
  drop1(him) {
    dust(him, 4.0, -0.75, 5);
  },
  slap1(him) {
    dust(him, 5.4, 1.6, 3);
  },
  shiver(him) {
    const { nuts } = him;
    nuts.forEach((n, i) => {
      if (n.y < 0.2) {
        n.v = 1.7 + 0.5 * sin(++him.seed * 2.3 + i);
        n.y = max(n.y, 0.05);
        n.s = 0;
      }
    });
  },
  clatter(him) {
    dust(him, 3.4, 1.5, 3);
  },
  sigh(him) {
    const { skin } = him;
    skin.shake(2.2);
    emit(him, 'puff', {
      ...where(him, 'hoop', [0, 0.2, 1.4]),
      kind: 'steam',
      n: 2,
      r: 0.11,
      speed: 0.4,
      dir: [0, 0.6, 0.6],
    });
  },
  boing(him) {
    const { G, J, skin } = him;
    skin.hit(0, 0.55, 26, 0.7);
    G.rim.v += 1.5;
    G.visz.v += 0.5 * sign(sin(++him.seed));
    emit(him, 'puff', { on: J.all, x: 0, y: 0.05, z: 0, n: 3, r: 0.12, speed: 1.6 });
  },
  burst(him) {
    emit(him, 'blast', {
      ...where(him, 'body', [0, 1.2, 0]),
      r: 1.15,
      colors: ['red', 'red', 'brass', 'steel', 'blue'],
    });
  },
};

// A beater comes down on his skin. Fifth number of a hit: where, if not in its own half.
function beat(him, [x, h, k, alone, spot]) {
  const { P, G, J, skin } = him,
    both = h === 2,
    hands = both ? [0, 1] : [h],
    middle = both ? 0 : side[h];
  if (k > 0) for (const i of hands) skin.hit(!both && spot ? spot : side[i] * 0.62, 0.28, 24 * k * P.calm);
  if (P.id === 'solo' && (both || alone === 2))
    emit(him, 'slam', { on: J.all, x: 0, y: 0, z: 0, r: 2.8, cracks: false, star: false });
  if (P.id !== 'cough' && k > 0.35 && (h !== 0 || x % 0.2 < 0.12))
    for (const i of hands)
      emit(him, 'slash', {
        on: J.body,
        at: [side[i] * 1.9 + (!both && spot ? spot - side[i] * 0.62 : 0), 2.9, 0.4],
        axis: [0, 0, -side[i]],
        dir: [-side[i] * 0.75, 0.75, 0],
        r: 0.62,
        sweep: 1.0 + 0.5 * k,
        wide: 0.07,
        life: 0.2,
        color: 'cream',
      });
  him.keyBy++;
  G.rim.v += 3 * k;
  G.visz.v += middle * 1.6 * k;
  G.swing[h & 1].v += 4 * k;
  if (k > 0.7 && P.id !== 'march' && P.id !== 'laugh')
    emit(him, 'puff', { on: J.all, x: middle * 1.6, y: 0.04, z: 1.5, n: 2, r: 0.13, speed: 0.7 });
}

// After a long picture not everything that was missed comes at once: only the heaviest blow, and the strongest beat on his skin.
const LONG = 0.3, // seconds. What is longer than JUMP is no picture: somebody has set the clock.
  JUMP = 1,
  HEAVY = ['burst', 'boom', 'thud', 'plop'];
// The cues up to `heard` only: those after it have been played.
function catchUp(him, from, to, heard = to) {
  const { cue, hits } = him.P,
    missed = cue.filter(([x]) => x > from && x <= heard).map(([, name]) => name),
    blow = HEAVY.find((name) => missed.includes(name));
  let strongest = null;
  for (const hit of hits) if (hit[0] > from && hit[0] <= to && !(hit[2] < strongest?.[2])) strongest = hit;
  if (blow) EFFECT[blow](him);
  if (strongest) beat(him, strongest);
}
// What happened since the last picture. A clip that has just begun catches up on what lies at its very start.
export function happen(him) {
  const { P, told } = him,
    goesOn = P.id === told.id,
    step = P.u - told.u,
    picture = P.t - told.t;
  if (goesOn && step > 0 && step < LONG) {
    for (const [x, name] of P.cue) if (x > told.u && x <= P.u) EFFECT[name](him);
    for (const hit of P.hits) if (hit[0] > told.u && hit[0] <= P.u) beat(him, hit);
  } else if (goesOn) {
    if (step >= LONG && step < JUMP) catchUp(him, told.u, P.u);
  } else {
    for (const [x, name] of P.cue) if (x <= P.u && x > P.u - 0.05) EFFECT[name](him);
    // It began during a long picture: its first blow may be over already.
    if (picture >= LONG && picture < JUMP && P.u <= picture) catchUp(him, 0, P.u, P.u - 0.05);
  }
  told.id = P.id;
  told.u = P.u;
  told.t = P.t;
}
