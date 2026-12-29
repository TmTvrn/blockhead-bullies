// The hero's own footsteps: one every 0.3 m, on the ground or in the air. The little ones run in them.
const { hypot, min, max, floor } = Math;
const LENGTH = 160;

export function makeTrail(L) {
  const steps = Array.from({ length: LENGTH }, () => ({ x: 0, y: 0, z: 0, air: false }));
  let head = 0;
  return {
    count: 0, // how many are known; none after he has been put somewhere else
    tick() {
      const h = L.me,
        a = steps[head],
        state = L.s.hero.state;
      if (this.count && hypot(h.x - a.x, h.y - a.y, h.z - a.z) < 0.3) return;
      if (this.count && hypot(h.x - a.x, h.z - a.z) > 9) this.count = 0;
      if (state === 'fall' || state === 'dead') return;
      head = (head + 1) % LENGTH;
      const p = steps[head];
      p.x = h.x;
      p.y = h.y;
      p.z = h.z;
      p.air = state !== 'ground' && state !== 'press';
      this.count = min(LENGTH, this.count + 1);
    },
    // `back` steps ago, or the oldest one there is
    at(back) {
      const j = min(this.count - 1, back);
      return steps[(head - floor(max(0, j)) + LENGTH * 2) % LENGTH];
    },
  };
}
