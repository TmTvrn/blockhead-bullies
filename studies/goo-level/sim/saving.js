// What is kept when the page is closed: a plain object. L.load(o) before the first tick. Bosses beaten stay beaten through L.flags; the great drain is done again.
export function addSaving(L) {
  L.found = new Set();
  L.on('secret', (e) => L.found.add(e.id));
  L.save = () => ({
    v: 1,
    n: L.gems.length,
    check: L.check,
    rung: L.checks.map((c) => +!!c.rung),
    gems: L.gems.flatMap((g, i) => (g.taken ? [i] : [])),
    friends: L.friends.flatMap((f, i) => (f.free ? [i] : [])),
    found: [...L.found],
    flags: Object.fromEntries(['guzzler', 'press', 'squeezer'].filter((n) => L.flags[n]).map((n) => [n, L.flags[n]])),
    clock: L.clock,
    falls: L.falls,
    hits: L.hits,
  });
  L.load = (o) => {
    if (o?.v !== 1 || o.n !== L.gems.length || !(o.check > 0)) return false;
    for (const i of o.gems) if (L.gems[i]) L.gems[i].taken = true;
    L.beads = o.gems.length;
    o.rung.forEach((r, i) => {
      if (L.checks[i]) L.checks[i].rung = !!r;
    });
    for (const i of o.friends) {
      const f = L.friends[i];
      if (f) {
        f.free = true;
        f.jar = null;
        f.t = -20 - i;
        L.s.freed++;
      }
    }
    for (const id of o.found) L.found.add(id);
    Object.assign(L.flags, o.flags);
    Object.assign(L, { clock: o.clock, falls: o.falls, hits: o.hits });
    L.restart(o.check);
    return true;
  };
}
