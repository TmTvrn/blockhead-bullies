// What every tour asks for: somebody, something, or whether a friend is out.
export const kind = (p, name, more = () => true) => p.s.foes.filter((f) => f.kind === name && !f.dead && more(f));
export const thing = (p, name) => p.s.things.all.filter((t) => t.kind === name);
export const hum = (p, name) => p.s.hums.list.find((h) => h.data.name === name);
export const free = (p, name) => () => hum(p, name).free;

// Walk up to somebody and get them out, whatever they are in.
export function* fetch(p, name) {
  const h = hum(p, name);
  if (h.free) return;
  p.mark(name);
  if (h.held === 'scene') {
    yield* p.until(() => h.free, 4, `${name} is not free`);
  } else if (h.held) {
    yield* p.rip(h.x, h.z);
    yield* p.until(() => h.free && !p.h.ripping, 4, `${name} is still inside`);
  } else {
    yield* p.until(() => {
      p.to(h.x, h.z, 0.8);
      return h.free;
    }, 6, `${name} was not found`);
  }
}

// Pick up the nearest bomb and send it into a cracked wall, as often as it takes.
export function* breach(p, wall, x, z) {
  const { s, h } = p;
  const off = Math.hypot(wall.x - x, wall.z - z) || 1;
  yield* p.until(() => {
    if (wall.dead) return true;
    const bomb = s.foes.filter((f) => f.kind === 'bomb' && !f.dead).sort((a, b) => p.gap(a) - p.gap(b))[0];
    if (h.carry) {
      p.to(x, z, 0.7);
      if (h.fetch <= 0 && p.gap(wall) < off + 0.8) p.keys.hand = true;
    } else if (bomb && s.focus === bomb.grab) p.keys.hand = true;
    else if (bomb) p.to(bomb.x, bomb.z, 0.6);
    return false;
  }, 24, 'the wall held');
}
