// What happens when: dust, sparks, steam, and what it does to his springs. A clip names it, it is heard once, when it begins.
import { MUD } from './numbers.js';

const dust = ({ J, me }, joint, at, n = 5, r = 0.24, speed = 1.6) =>
    me.fx?.emit('puff', { on: J[joint], at, n, r, speed }),
  emit = ({ J, me }, kind, joint, more) => me.fx?.emit(kind, { on: J[joint], ...more }),
  boot = (i) => (i === '1' ? 'bootL' : 'bootR'),
  mud = (him, at, dir, n, size) => emit(him, 'oil', 'ground', { at, n, dir, size }),
  clink = (him, at, r = 0.8) => emit(him, 'clink', 'front', { at, r });
function smack(him, at) {
  const { G } = him;
  clink(him, at);
  G.rx.v -= 1.2;
  G.key.v += 6;
  G.q.v -= 3;
}
// The figure behind a name comes along as a letter: stamp1 = the left boot.
const EFFECT = {
  stamp(him, i) {
    const { G } = him;
    dust(him, boot(i), [0, 0.05, 0.3], 5, 0.2, 1.9);
    G.key.v += 3;
    G.q.v += 1.6;
    G.fr.v += 0.8;
    if (him.P.k === 'wind') emit(him, 'slam', boot(i), { at: [0, 0.03, 0.2], r: 0.7, cracks: false, star: false });
  },
  step: (him, i) => dust(him, boot(i), [0, 0.05, 0.4], 2, 0.16, 1),
  ha: (him, i) => dust(him, 'all', [i === '1' ? 1 : -1, 0.05, 0.4], 2, 0.16, 1),
  // ---- the attack
  twang(him) {
    const { G } = him;
    emit(him, 'sparks', 'front', { at: [0, -1.7, 1], dir: [0, 0.3, 1], n: 16, speed: 6 });
    emit(him, 'slash', 'body', {
      at: [3, 0, 0],
      axis: [1, 0, 0],
      dir: [0, 0.4, -1],
      r: 0.55,
      sweep: -3,
      wide: 0.07,
      life: 0.25,
      color: 'cream',
    });
    dust(him, 'all', [0, 0.05, 2.4], 9, 0.3, 2.6);
    G.fr.v += 2;
    G.key.v -= 9;
  },
  dud(him) {
    const { G } = him;
    dust(him, 'all', [0, 0.05, 1.5], 5, 0.22, 1.8);
    G.key.v -= 9;
    G.fr.v += 1.6;
  },
  tick({ G }) {
    G.key.v += 3;
    G.rz.v -= 0.3;
  },
  puff(him, i) {
    const { G } = him,
      n = i === '3' ? 4 : 3;
    emit(him, 'puff', 'front', { kind: 'steam', at: [0, -1.65, 1.0], dir: [0, 0.35, 1], n, r: 0.15, speed: 1.5 });
    G.fr.v += 0.8;
    G.key.v -= 5;
  },
  reach(him) {
    const { x, z } = him.band.info.roll;
    emit(him, 'slam', 'all', { at: [x, 0.03, z], r: 1.0, cracks: false });
    dust(him, 'all', [x, 0.05, z + 0.2], 8, 0.28, 2.4);
    him.G.rx.v += 0.6;
  },
  knock(him, i) {
    const { x, z } = him.band.info.roll;
    dust(him, 'all', [x, 0.05, z], i === '1' ? 6 : 3, 0.2, 1.8);
  },
  thud(him) {
    const { G } = him;
    emit(him, 'slam', 'all', { at: [0, 0.03, -2.4], r: 1.3, cracks: false });
    dust(him, 'all', [0, 0.05, -2.6], 10, 0.3, 2.4);
    G.key.v -= 8;
    G.fr.v += 1.6;
  },
  back(him) {
    const { G } = him;
    for (const i of '10') dust(him, boot(i), [0, 0.05, 0.3], 5, 0.22, 1.9);
    G.key.v += 6;
    G.fr.v -= 1.2;
  },
  // ---- the second trick
  gulp(him) {
    clink(him, [0, -1.7, 1.1], 0.6);
    dust(him, 'all', [0, 0.05, -0.8], 5, 0.2, 1.4);
    him.G.key.v += 9;
  },
  toot(him) {
    const { G } = him;
    emit(him, 'puff', 'front', { kind: 'steam', at: [0, -1.6, 1.2], dir: [0, 0.2, 1], n: 6, r: 0.22, speed: 3 });
    G.fr.v += 1.2;
    G.key.v -= 6;
  },
  slap: (him) => smack(him, [0, -1.2, 1.2]),
  nose: (him) => smack(him, [0, 0.7, 1.2]),
  empty({ G }) {
    G.key.v += 7;
    G.wave.v += 2.4;
  },
  // ---- standing about
  tooth({ G }) {
    G.key.v -= 5;
    G.fr.v += 0.6;
  },
  heels(him) {
    dust(him, 'all', [0, 0.05, 0.2], 6, 0.2, 1.8);
    him.G.key.v += 4;
  },
  sproing(him) {
    emit(him, 'sparks', 'front', { at: [0, -1.7, 1], dir: [0, 0.6, 1], n: 6, speed: 3 });
    him.G.key.v -= 5;
  },
  // ---- hurt, and the end
  clamp(him) {
    emit(him, 'sparks', 'front', { at: [1.3, -1.7, 1], dir: [1, 0.6, 0.6], n: 16, speed: 5 });
    clink(him, [1.3, -1.7, 1.1]);
    him.G.rz.v += 1.2;
  },
  flop(him) {
    dust(him, 'all', [0, 0.05, 3.2], 8, 0.28, 2);
    him.G.wave.v += 5;
  },
  lie(him) {
    dust(him, 'all', [0, 0.05, 3], 4, 0.2, 1.2);
    him.G.wave.v += 1;
  },
  jerk(him, i) {
    const { G } = him;
    G.key.v -= 6;
    G.fr.v += 1;
    dust(him, 'all', [0, 0.05, 0.6], 3, 0.18, 1.6);
    emit(him, 'sparks', 'front', { at: [0, 0.4 * (i - 1), 0.1], dir: [0, 0.4, 1], n: 5, speed: 4 });
  },
  boom: (him) => emit(him, 'blast', 'all', { at: [0, 3, 0], r: 1.8, colors: ['red', 'yellow', 'blue', 'steel'] }),
  // ---- he helps
  tug(him) {
    mud(him, [0, 0.35, MUD - 1], [0, 1, -0.5], 3, 0.07);
    him.G.key.v += 4;
  },
  slip(him) {
    const { G } = him;
    mud(him, [0, 0.35, MUD], [0, 1, -0.3], 8, 0.09);
    G.key.v -= 9;
    G.fr.v += 1;
  },
  free: (him) => mud(him, [0, 0.35, MUD + 0.9], [0, 1, 0.5], 10, 0.1),
  mud: (him) => mud(him, [0, 0.35, MUD], [0, 1, -0.4], 10, 0.1),
};

export function happen(him) {
  const { on } = him.P,
    { heard } = him;
  for (const name in on)
    if (!heard.has(name)) {
      heard.add(name);
      const word = name.replace(/\d.*$/, '');
      EFFECT[word]?.(him, name[word.length]);
    }
  for (const name of heard) if (!on[name]) heard.delete(name);
}
