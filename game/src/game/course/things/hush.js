// Whoever stands here looks up only when the last big one is gone. Its farewell
// takes the camera and the buttons, and nobody is hit while that lasts.
const { hypot, abs, max } = Math;

export function hush(stage, data) {
  const { until, wait = 0.6 } = data;
  const o = { x: data.x, y: data.y, z: data.z, always: true, left: 0 };
  let who = null;
  let sight = 0;
  o.tick = (s, dt) => {
    if (!who) {
      who = s.foes.find((f) => hypot(f.home.x - o.x, f.home.z - o.z) < 0.1 && abs(f.home.y - o.y) < 1);
      if (!who) return;
      ({ sight } = who);
    }
    const loud = s.foes.some((f) => f.kind === until && f.awake && !f.dead);
    o.left = loud ? wait : max(0, o.left - dt);
    who.sight = o.left > 0 ? 0 : sight;
  };
  return o;
}
