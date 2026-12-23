// How the pilot dances with the Queen: beside the lanes, over the rings, one
// clap for the wind, one fist for whoever carries her, and then the hair.
const { sin, cos, abs, sign, hypot } = Math;

export function* gown(p, q) {
  const { s, h, keys } = p;
  const end = s.time + 110;
  let next = 0;
  let side = 0;
  const press = (key, gap) => {
    if (s.time < next) return;
    keys[key] = true;
    next = s.time + gap;
  };
  while (!q.dead) {
    if (h.hp <= 0) p.fail('lost to the queen');
    if (s.time > end) p.fail('the queen would not leave');
    const { act, front, mid, open } = q.fight;
    const d = p.gap(q);
    const blows = q.phase === 'wind' || q.phase === 'gust' || q.phase === 'waltz' || q.phase === 'rush';
    if (p.react() || h.state !== 'ground' || q.phase === 'leave' || q.phase === 'huff') {
      yield;
      continue;
    }
    if (open) {
      if (d > 2.6) p.to(q.x, q.z);
      else p.push(q.x - h.x, q.z - h.z, 0.2);
      if (s.focus === q.grab) press('hand', 0.15);
    } else if (q.phase === 'pant') {
      const [one] = q.fight.crew;
      if (one) p.to(one.x, one.z);
      if (d < 3.2) press('hand', 0.2);
    } else if (act === 'gust' && blows) {
      if (d < 4) p.push(h.x - q.x, h.z - q.z, 0.6);
      if (q.phase === 'gust' && d - front < 1.4 && h.clapWait <= 0) keys.clap = true;
    } else if (blows && mid) {
      // Sideways, once she has made up her mind, to where there is more floor.
      const cx = cos(q.yaw);
      const cz = -sin(q.yaw);
      const off = (h.x - q.x) * cx + (h.z - q.z) * cz;
      const room = (mid.x - h.x) * cx + (mid.z - h.z) * cz;
      if (!side || (q.phase === 'wind' && q.p < 0.5)) side = sign(abs(off) > 1 ? off : room) || 1;
      if (off * side < 3.2 && hypot(h.x + cx * side - mid.x, h.z + cz * side - mid.z) < mid.r + 2) p.push(cx * side, cz * side);
    } else if (d < 5) p.push(mid.x - h.x + (h.x - q.x), mid.z - h.z + (h.z - q.z), 0.8);
    else if (d > 8) p.to(q.x, q.z);
    yield;
  }
}
