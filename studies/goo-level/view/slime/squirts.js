// Squirts out of a wrung sponge: a few ropes that everybody borrows.
const { min, max, hypot, abs } = Math;
const G = 26;
const ROPES = 6;

export function makeSquirts({ newRope, pools }) {
  const jets = Array.from({ length: ROPES }, () => {
    const { m, u } = newRope(null, 0.16, 1);
    m.visible = false;
    u.uForm.value.z = 0;
    return { m, u, t: 9 };
  });
  let next = 0;
  function land({ to }, drops) {
    const o = pools.at(to.x, to.y + 0.3, to.z);
    if (o && abs(o.p.y - to.y) < 0.5) drops.splash(to.x, to.y, to.z, 0.7, { r: 0.2 });
    else drops.spray(to.x, to.y + 0.1, to.z, 9, { up: 3, out: 2.2, size: 0.07 });
  }
  return {
    // time: seconds in the air, r: how thick, long: for how many seconds it leaves the sponge
    squirt(from, to, time, r, long) {
      const j = jets[next++ % ROPES],
        { m, u } = j,
        l = hypot(to.x - from.x, to.z - from.z) || 1;
      Object.assign(j, { t: 0, time, long, to, landed: false });
      m.position.set(from.x, from.y, from.z);
      m.visible = true;
      u.uGo.value.set((to.x - from.x) / time, (to.y - from.y) / time + (G * time) / 2, (to.z - from.z) / time);
      u.uSide.value.set((to.z - from.z) / l, 0, -(to.x - from.x) / l);
      u.uForm.value.w = G;
      u.uRun.value.w = r;
    },
    tick(dt, drops) {
      for (const j of jets) {
        if (!j.m.visible) continue;
        j.t += dt;
        const run = j.u.uRun.value;
        run.x = j.time;
        run.y = min(j.time, j.t);
        run.z = max(0, j.t - j.long);
        if (!j.landed && j.t >= j.time) {
          j.landed = true;
          land(j, drops);
        }
        if (run.z >= j.time) j.m.visible = false;
      }
    },
  };
}
