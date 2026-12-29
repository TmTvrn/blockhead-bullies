// Up there: a deck with a hole in it, on the hole a grate, on the grate a sponge under a running tap. The third good wring opens it.
// => open(): gives way at once, also for whoever comes from below
import { HOLE } from './places.js';

const { min, max } = Math;
const { x: X, y: Y, z: Z } = HOLE;

export function grateDeck(k) {
  const { L } = k;
  for (const [x, z, w, d] of [
    [X, Z + 2.9, 11, 1.6],
    [X, Z - 2.9, 11, 1.6],
    [X - 3.8, Z, 3.4, 4.2],
    [X + 3.8, Z, 3.4, 4.2],
  ])
    k.solid('hidden', [x, Y, z], k.rect(w, d), 1.2);
  const lid = k.solid('hidden', [X, Y, Z], k.disc(HOLE.r + 0.2, 20), 0.4, { move: true });
  const bale = k.sponge([X, Y, Z], [1.35], { kind: 'bale', dry: 1.2, spring: 4.4, w: 1, tint: 'old' });
  const tap = k.tap([X, Y + 5.4, Z], bale, { on: true, rate: 0.3 });
  const grate = k.thing({
    view: 'grate',
    at: { x: X, y: Y, z: Z },
    n: 0,
    open: 0,
    shake: 0,
    range: 40,
    tick(_, dt) {
      this.shake = max(0, this.shake - dt * 1.6);
      if (L.flags.drainOpen) this.open = min(1, this.open + dt * 2.2);
    },
  });
  bale.onWring = (n) => {
    if (n < 0.4 || L.flags.drainOpen) return;
    grate.n++;
    grate.shake = 1;
    L.emit('creak', { x: X, y: Y, z: Z, n: grate.n });
    if (grate.n >= 3) open();
  };
  const clear = () => {
    tap.on = bale.on = bale.solid.on = lid.on = false;
  };
  function open() {
    if (L.flags.drainOpen) return;
    L.flags.drainOpen = true;
    grate.shake = 1;
    tap.on = false;
    L.later(0.35, () => {
      clear();
      L.emit('grate', { x: X, y: Y, z: Z });
    });
  }
  k.on('loaded', () => {
    if (!L.flags.drainOpen) return;
    clear();
    grate.open = 1;
  });
  k.zone([X, Y, Z], 4.5, { look: k.N, pitch: 0.6, dist: 13 });
  for (let y = 38; y > 22; y -= 2.2) k.gem(X, y, Z);
  return open;
}
