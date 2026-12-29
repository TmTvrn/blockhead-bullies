// The way home: a wet, polished violet half-pipe (pipe.js, glaze.js) with puddles, beams and crates on it (obstacles.js, L.chute.props). Only what is near him is drawn.
// It rises out of nothing in a wave from the lid to the goal when L.flags.chute comes.
import { smooth, spray } from '../../view/shapes/melted.js';
import { glaze } from './glaze.js';
import { layCrates, layObstacle } from './obstacles.js';
import { layPipe } from './pipe.js';

const { sin, hypot, abs } = Math;

export default function (ctx) {
  const { L, T } = ctx;
  const S = spray(ctx);
  ctx.mats.glaze = glaze(T, ctx.calm);
  const skin = ctx.mats.glaze.userData.u;
  const pieces = layPipe(ctx);
  const obstacles = L.chute.props.filter((p) => p.kind !== 'crate');
  for (const p of obstacles) layObstacle(ctx, p);
  const crates = layCrates(
    ctx,
    L.chute.props.filter((p) => p.kind === 'crate'),
  );
  ctx.on('smash', (e) => S(e.x, e.y, e.z, 5, { vy: 4, spread: 3, size: 0.1 }));
  let drip = 0;

  // The wave: it shakes while it comes up.
  const rise = (p, since, time) => {
    const h = L.me;
    const k = smooth((since * 150 - p.s) / 60);
    const near = hypot(p.x - h.x, p.z - h.z) + abs(p.y - h.y) < 66;
    p.g.visible = near && k > 0;
    p.g.position.y = p.y - 9 * (1 - k) + (k < 1 ? 0.12 * sin(time * 40) * (1 - k) : 0);
  };
  return {
    tick(dt, time) {
      if (!L.flags.chute) {
        for (const p of pieces) p.g.visible = false;
        for (const p of obstacles) p.g.visible = false;
        crates.hide();
        return;
      }
      const since = L.time - L.flags.drainedAt - L.chute.wait;
      const h = L.me;
      skin.uT.value = time;
      for (const p of pieces) rise(p, since, time);
      for (const p of obstacles) p.g.visible = since > 2.4 && hypot(p.x - h.x, p.z - h.z) < 62;
      crates.show(time, since >= 2.4);
      // Spray from under his soles.
      if (L.chute.on && L.s.hero.state === 'ground' && (drip -= dt) < 0) {
        drip = 0.05;
        S(h.x, h.y + 0.1, h.z, 1, { vx: h.vx * 0.4, vz: h.vz * 0.4, vy: 2.2, spread: 1.6, size: 0.075, life: 0.5 });
      }
    },
  };
}
