// What a run has to show for itself, and what a restart from a bell keeps of it.

export function snapshot(stage) {
  const { hero: h } = stage;
  return {
    gems: stage.gems.map((g) => g.taken), bigs: stage.bigs.map((g) => g.taken),
    // Those still on their way to him are his: nobody will pay them twice.
    marbles: stage.marbles + stage.loose.length, paid: [...stage.paid],
    shooters: stage.shooters, learned: stage.learned, kos: stage.kos, clock: stage.clock,
    falls: h.falls || 0, catches: h.catches || 0, hits: h.hits || 0,
    things: stage.things.save(), hums: stage.hums.save(), rules: stage.rules.save?.(),
    ...(stage.beaten ? { beaten: [...stage.beaten], bells: stage.bells.map((b) => b.rung) } : {}),
  };
}

export function restore(stage, k) {
  stage.gems.forEach((g, i) => { g.taken = k.gems[i]; });
  stage.bigs.forEach((g, i) => { g.taken = k.bigs[i]; });
  stage.marbles = k.marbles;
  stage.shooters = k.shooters;
  stage.learned = k.learned;
  stage.kos = k.kos;
  stage.clock = k.clock;
  stage.past = k;
  if (k.things) stage.things.load(k.things);
  if (k.hums) stage.hums.load(k.hums);
  if (k.bells) stage.bells.forEach((b, i) => { b.rung = k.bells[i]; });
  stage.rules.load?.(k.rules);
}

const FRESH = { falls: 0, catches: 0, hits: 0 };

export function stats(stage) {
  const p = stage.past || FRESH;
  const h = stage.hero;
  return {
    time: stage.clock, marbles: stage.marbles, total: stage.total, shooters: stage.shooters, kos: stage.kos,
    freed: stage.hums.freed, hums: stage.hums.total,
    catches: p.catches + (h.catches || 0), falls: p.falls + (h.falls || 0), hits: p.hits + (h.hits || 0),
  };
}
