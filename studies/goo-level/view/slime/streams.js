// Ropes of goo that pour, with a splash where they land.
const { min, max, hypot, abs, sqrt, floor } = Math;
const G = 15; // goo falls slowly
const LONG = 9; // seconds: longer than any fall

export function makeStreams({ scene, calm }, { newRope, pools, drops }) {
  const all = [];

  // It runs out and starts again by itself, whenever `on` changes. speed: downwards at the mouth, wide: along x, ring: whether it splashes
  function stream(id, { from, to, r = 0.16, on = true, speed = 1, wide = 1, ring = true }) {
    const { m, u } = newRope(id, r, wide),
      run = u.uRun.value,
      end = [...to];
    let front = on ? LONG : 0, // seconds since it began to run
      tail = on ? 0 : LONG, // seconds since it was shut
      time = 1, // how long it falls
      splash = 0,
      beat,
      pool; // where it ends, null: not in slime
    m.position.set(...from);

    function aim() {
      const h = max(0.05, from[1] - end[1]);
      time = (-speed + sqrt(speed * speed + 2 * G * h)) / G;
      const dx = (end[0] - from[0]) / time,
        dz = (end[2] - from[2]) / time,
        l = hypot(dx, dz),
        ball = m.boundingSphere;
      u.uGo.value.set(dx, -speed, dz);
      if (wide <= 1.01 && l > 0.05) u.uSide.value.set(dz / l, 0, -dx / l);
      ball.center.set((end[0] - from[0]) / 2, -h / 2, (end[2] - from[2]) / 2);
      ball.radius = hypot(end[0] - from[0], h, end[2] - from[2]) / 2 + r * wide + 1;
    }
    function moveEnd(x, y, z) {
      if (abs(end[0] - x) + abs(end[1] - y) + abs(end[2] - z) < 1e-4) return;
      end[0] = x;
      end[1] = y;
      end[2] = z;
      aim();
    }
    // It ends on the slime, wherever that is by now.
    function findPool() {
      if (pools.surveyed && pool === undefined) {
        const o = pools.at(end[0], end[1] + 0.4, end[2]);
        pool = o && abs(o.p.y - end[1]) < 0.6 ? o.p : null;
      }
      if (pool) moveEnd(end[0], pool.y, end[2]);
    }
    function flow(runs, dt) {
      if (runs) {
        if (tail > 0) {
          tail = 0;
          front = 0;
        }
        front = min(LONG, front + dt);
      } else if (front > 0) {
        tail += dt;
        front = min(LONG, front + dt);
        if (tail >= time) front = 0;
      } else if (tail < time) tail = LONG;
    }
    function spatter(t) {
      const now = floor(t * 2.2);
      if (now === beat || calm) return;
      beat = now;
      drops.spray(end[0], end[1] + 0.12, end[2], 2, { up: 2.2, out: 1.6, size: r * 0.32 });
      const o = pools.at(end[0], end[1] + 0.3, end[2]);
      if (o && abs(o.p.y - end[1]) < 0.4) pools.ripple(end[0], end[2], 0.42, end[1]);
    }
    const s = {
      mesh: m,
      on,
      at: moveEnd,
      tick(dt, t) {
        findPool();
        flow(s.on, dt);
        m.visible = front > 0.01 && tail < time;
        const lands = front >= time && tail < time * 0.9;
        splash += ((lands && ring ? 1 : 0) - splash) * min(1, dt * 12 + (dt ? 0 : 1));
        run.x = time;
        run.y = min(front, time);
        run.z = min(tail, time);
        u.uForm.value.z = splash;
        if (m.visible && lands) spatter(t);
      },
    };
    aim();
    all.push(s);
    s.tick(0, 0);
    return s;
  }
  return {
    stream,
    // a stream w metres wide
    fall: (id, { w = 3, r = 0.2, ...o }) => stream(id, { speed: 1.6, ...o, r, wide: w / 2 / r }),
    tick(dt, t) {
      for (const s of all) if (s.mesh.parent === scene || s.mesh.parent.visible) s.tick(dt, t);
    },
  };
}
