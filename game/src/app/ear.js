// What the band and the sounds want to know about the stage, once a frame.
const { hypot } = Math;
const NEAR = 28;

export function makeEar() {
  const ear = { machines: [] };
  const rollers = []; // one record for each saw on a rail, used again every frame
  return function listen(stage, view, quiet) {
    const { hero: h, boss, hums, things } = stage;
    const fight = boss && !boss.dead;
    // Everything that hums: what the view hung up, and things on the course.
    ear.machines.length = 0;
    for (const m of view.machines) if (stage.near(m, NEAR)) ear.machines.push(m);
    for (const t of things.all) if (t.hum && stage.near(t, NEAR)) ear.machines.push({ kind: t.hum, x: t.x, y: t.y, z: t.z, load: t.load });
    // The saws on rails, while there is still a game for them to spoil.
    if (stage.status === 'live') for (let i = 0; i < stage.rails.length; i++) {
      const r = stage.rails[i];
      if (r.dead || !r.now) continue;
      const roller = rollers[i] ||= { kind: 'roller' };
      roller.x = r.now.x;
      roller.y = r.y;
      roller.z = r.now.z;
      if (stage.near(roller, NEAR)) ear.machines.push(roller);
    }
    ear.x = h.x;
    ear.y = ear.height = h.y;
    ear.z = h.z;
    ear.speed = hypot(h.vx, h.vz) / 14;
    ear.flow = stage.flow;
    ear.act = stage.act;
    ear.works = stage.course.acts[stage.act].works;
    ear.hums = hums.total;
    ear.freed = hums.total ? hums.freed / hums.total : 1;
    ear.boss = fight ? boss.kind : null;
    ear.round = fight ? boss.round || 1 : 0;
    ear.danger = stage.foes.some((f) => !f.dead && f.awake && !f.sleep && stage.near(f, 13)) ? 1 : 0;
    ear.quiet = quiet;
    return ear;
  };
}
