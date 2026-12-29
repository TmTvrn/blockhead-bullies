// An old duck. She has not been squeezed for years. Three times and she remembers what a duck keeps in her tummy.
import { PIT } from './places.js';

const { max } = Math;
const X = 43.4;
const Z = -90;

export function duck(k) {
  const { L } = k;
  const bead = (i) => {
    L.beads++;
    L.emit('gem', { x: 43.6 + i * 0.4, y: PIT.y + 1.8, z: -90.8, n: L.beads, from: 'duck' });
  };
  k.thing({
    view: 'duck',
    at: { x: X, y: PIT.y, z: Z },
    wob: 0,
    n: 0,
    range: 40,
    target: k.target({
      x: X,
      y: PIT.y,
      z: Z,
      r: 1.0,
      h: 2.2,
      kind: 'duck',
      // Known fault: k.target calls this on the options, not on the target that got `duck`. So she never counts, never wobbles and never gives her beads.
      hit() {
        const old = this.duck ?? { n: 0 };
        old.wob = 1;
        old.n++;
        L.emit('squeak', { x: X, y: PIT.y + 1.4, z: Z, n: old.n });
        if (old.n === 3) for (let i = 0; i < 3; i++) L.later(0.15 * i, () => bead(i));
      },
    }),
    before() {
      this.target.duck = this;
    },
    tick(_, dt) {
      this.wob = max(0, this.wob - dt * 1.1);
    },
  });
}
