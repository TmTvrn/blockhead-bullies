// Placeholder until the owner builds him.
import { Board } from '../kit/solid.js';
export function makeModel() {
  const b = new Board(), parts = [];
  b.box(0, 0, 0, 1.8, 1.8, 1.8, { bevel: 0.07 }); parts.push(b.take('body', 'red', 'shell'));
  b.box(0, 0, 0, 1.4, 1.4, 1.4, { bevel: 0.06 }); parts.push(b.take('head', 'yellow', 'head'));
  b.turned([[0, -0.1], [0.3, -0.1, 1], [0.32, -0.06, 1], [0.32, 0.1, 1], [0.3, 0.12, 1], [0, 0.12]], 32); parts.push(b.take('head', 'steel', 'hub', { axis: [[0, 0, 0], [0, 1, 0]] }));
  return { nodes: [{ name: 'body', at: [0, 1.2, 0] }, { name: 'head', parent: 'body', at: [0, 1.6, 0] }], parts };
}
