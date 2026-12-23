// What every tour asks for: somebody, something, or whether a friend is out.
import { dist } from '../core/math.js';

export const foes = (p, name, more = () => true) => p.s.foes.filter((f) => f.kind === name && !f.dead && more(f));
export const nearest = (p, name, more) => foes(p, name, more).sort((a, b) => p.gap(a) - p.gap(b))[0];
export const things = (p, name) => p.s.things.all.filter((t) => t.kind === name);
// Hooks, cables and lifts by number, in the order the course puts them up.
export const hookAt = (p, i) => things(p, 'hook')[i].hold;
export const cableAt = (p, i) => p.s.cables[i];
export const liftAt = (p, i) => p.s.movers.filter((m) => m.role === 'lift')[i];
const friend = (p, name) => p.s.hums.list.find((h) => h.data.name === name);
export const free = (p, name) => () => friend(p, name).free;

// Walk up to somebody and get them out, whatever they are in.
export function* fetch(p, name) {
  const h = friend(p, name);
  if (h.free) return;
  p.mark(name);
  if (h.held === 'scene') yield* p.until(() => h.free, 4, `${name} is not free`);
  else if (h.held) {
    yield* p.rip(h.x, h.z);
    yield* p.until(() => h.free && !p.h.ripping, 4, `${name} is still inside`);
  } else {
    yield* p.until(() => {
      p.to(h.x, h.z, 0.8);
      return h.free;
    }, 6, `${name} was not found`);
  }
}

// Into a spring from right beside it, and off to somewhere.
export function* bounce(p, x, z, tx, tz, up = false) {
  yield* p.leap(x, z, { still: p.gap({ x, z }) < 2.4, early: 3, land: false });
  yield* p.until(() => p.h.state === 'air', 3, 'the spring did nothing');
  yield* p.glide(tx, tz, { up });
}

// Pick up the nearest bomb and send it into a cracked wall from `x`, `z`, as
// often as it takes. `near` is how close he goes before he throws.
export function* breach(p, wall, x, z, { near = dist(wall, { x, z }) + 0.8, m = 0.7 } = {}) {
  const { h } = p;
  yield* p.until(() => {
    if (wall.dead) return true;
    const bomb = nearest(p, 'bomb');
    if (h.carry) {
      p.to(x, z, m);
      if (h.fetch <= 0 && p.gap(wall) < near) p.keys.hand = true;
    } else if (bomb) p.take(bomb, m - 0.1);
    return false;
  }, 24, 'the wall held');
}
