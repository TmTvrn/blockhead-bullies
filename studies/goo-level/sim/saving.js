// What is kept when the page is closed: a plain object. L.load(o) before the first tick. The great drain is done again.
// Whoever was beaten or spared is gone from his old place, without paying again; the spared ones turn up as helpers (foes/helper.js).
// At its end L.load sends one event, 'loaded': rooms that hang on a flag put themselves into the finished state there, without a show.
const FLAGS = ['guzzler', 'press', 'squeezer', 'survivors', 'drainOpen', 'hatch', 'pumpSeen', 'duck', 'tubes', 'twin'];

const placesOf = (list, passes) => list.flatMap((o, i) => (passes(o) ? [i] : []));
// `beaten` alone is too early: the beads are paid when he has burst or given up.
const isDone = (f) => !f.helps && f.beaten && (f.dead || f.over);

function takeAway(L, f) {
  const over = !!L.flags.survivors?.[f.id];
  Object.assign(f, { dead: true, away: true, beaten: true, doomed: true, ghost: true, awake: true, over });
}

export function addSaving(L) {
  L.found = new Set();
  L.on('secret', (e) => L.found.add(e.id));
  L.save = () => ({
    v: 1,
    n: L.gems.length,
    check: L.check,
    rung: L.checks.map((c) => +!!c.rung),
    beads: L.beads + L.owed,
    gems: placesOf(L.gems, (g) => g.taken),
    friends: placesOf(L.friends, (f) => f.free),
    foes: placesOf(L.foes, isDone),
    gifts: placesOf(L.foes, (f) => f.gave),
    found: [...L.found],
    flags: Object.fromEntries(FLAGS.filter((n) => L.flags[n]).map((n) => [n, L.flags[n]])),
    clock: L.clock,
    falls: L.falls,
    hits: L.hits,
  });
  L.load = (o) => {
    if (o?.v !== 1 || o.n !== L.gems.length || !(o.check > 0)) return false;
    for (const i of o.gems) if (L.gems[i]) L.gems[i].taken = true;
    L.beads = o.beads ?? o.gems.length; // the lists with ?? are missing in what was kept before 29 December 2026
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
    for (const t of L.things) if (t.view === 'jar' && t.friend.free) t.target.dead = true;
    for (const id of o.found) L.found.add(id);
    Object.assign(L.flags, o.flags);
    // The flag of a boss bears his name, so an old save is enough for him.
    L.foes.forEach((f, i) => {
      if (o.foes?.includes(i) || L.flags[f.id]) takeAway(L, f);
      if (o.gifts?.includes(i)) f.gave = true;
    });
    Object.assign(L, { clock: o.clock, falls: o.falls, hits: o.hits });
    L.restart(o.check);
    L.emit('loaded', {});
    return true;
  };
}
