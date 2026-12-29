// The bomb as he is in studies/bullies-v2/bomb, and what he needs to survive: a fuse one can hit, and for later two
// little ones who sleep at his feet in a pool of warm light.
import { makeModel as original } from '../../../bullies-v2/bomb/model.js';
import { Board } from '../../../bullies-v2/kit/solid.js';
import { helpers } from './helps.js';
import { cable, strands, stump, torn } from '../../kit/broken.js';
export * from '../../../bullies-v2/bomb/model.js';
const mounts = [{ node: 'fuse0', at: [0, 0.15, 0], r: 0.6 }];
const core = { node: 'petal0', at: [0, 0.95, 0.45], r: 1.35, half: [1.28, 1.26] };
export function makeModel() {
  const m = original(),
    later = helpers(m);
  // The foot of the fuse sits in a brass socket: that is what a fist goes for, and what gleams when it may.
  const b = new Board();
  b.turned(
    [
      [0.29, -0.06],
      [0.5, -0.06, 1],
      [0.5, 0.12, 1],
      [0.41, 0.17, 1],
      [0.41, 0.36, 1],
      [0.35, 0.42, 1],
      [0.27, 0.42],
    ],
    14,
  );
  m.parts.push(b.take('fuse0', 'brass', 'socket of the fuse'));
  // The fuse was torn out: its rubber skin in rags, and the two wires that should have told him when.
  stump(
    m,
    { after: 'fuse0', parent: 'lid', at: m.nodes.find((n) => n.name === 'fuse0').at, turn: [0.06, 0.5, -0.1] },
    (b, take) => {
      torn(b, 0.27, { high: 0.42, n: 9, wide: 0.75, thick: 0.05, seed: 2 });
      take('black', 'torn fuse');
      const red = [
          [0.08, 0, 0],
          [0.1, 0.42, 0.03],
          [0.26, 0.74, 0.1],
          [0.56, 0.72, 0.14],
        ],
        blue = [
          [-0.08, 0, 0],
          [-0.09, 0.4, 0.02],
          [-0.2, 0.86, 0.08],
          [-0.44, 1.12, 0.04],
        ];
      cable(b, red, 0.065);
      take('red', 'wire');
      cable(b, blue, 0.065);
      take('blue', 'wire');
      strands(b, red, 0.065);
      strands(b, blue, 0.065);
      take('brass', 'strands');
    },
  );
  return { ...m, mounts, core, ...later };
}
