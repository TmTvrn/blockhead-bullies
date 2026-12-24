// Her four tricks. `warn` is how long she winds up, `cue` what she says to it.
// The waltz and the rush cross the floor, the other two come to him.
import { ease, mix } from '../../../core/math.js';
import { ahead, beside } from '../../foes/base/reach.js';

const { sin, cos, hypot, abs, min, max, sqrt, PI } = Math;
const SPAN = 11;
const GUST = { long: 10, wide: 3.2, speed: 15 };
// Nobody has to be good at clapping. She runs out of breath as well.
const PUFFED = 3;

const across = (phase, time, wide, warn) => ({
  warn,
  wide,
  begin(duel) {
    const { q } = duel;
    duel.from = { x: q.x, z: q.z, yaw: q.yaw, long: reach(duel) };
    duel.struck = false;
    q.go(phase, time);
  },
  mark(duel, m, look) {
    const { q } = duel;
    m.lane(q.x, duel.floor, q.z, q.yaw, reach(duel) + 0.8, wide, look);
  },
});

export const TRICKS = {
  waltz: across('waltz', 0.95, 2.8, 1.1),
  rush: across('rush', 1.05, 3.4, 1.2),
  gust: {
    warn: 1.1,
    cue: 'fan',
    begin(duel, s) {
      const { q } = duel;
      duel.front = 1;
      duel.gusts++;
      q.go('gust', (GUST.long - 1) / GUST.speed + 0.2);
      s.emit({ type: 'gust', kind: 'queen', who: 'queen', x: q.x, y: q.y + 1.4, z: q.z, yaw: q.yaw, power: GUST.long });
    },
    mark({ q, front }, m, look, h) {
      // The only one of hers that a clap answers, so its teeth keep time.
      const blowing = q.phase === 'gust';
      const from = blowing ? front + 0.1 : 1.1;
      if (blowing && !(h && ahead(h, q.x, q.z, q.yaw) >= from)) return;
      const left = h && (blowing ? 0 : q.time - q.age) + max(0, min(GUST.long, ahead(h, q.x, q.z, q.yaw)) - from) / GUST.speed;
      m.lane(q.x, q.y, q.z, q.yaw, GUST.long, GUST.wide, { ...look, left });
    },
  },
  shriek: {
    warn: 1.1,
    cue: 'shriek',
    begin(duel) {
      duel.waves = 0;
      duel.q.go('shriek', 2.3);
    },
    mark({ q }, m, look) {
      m.disc(q.x, q.y, q.z, 1.8, look);
    },
  },
};

export const trickStates = {
  waltz(duel, s, dt, h) {
    const { q, from } = duel;
    cross(duel, s, h, TRICKS.waltz.wide);
    q.yaw = from.yaw + 6 * PI * ease(q.p);
    if (q.p < 1) return;
    q.yaw = from.yaw;
    // The first turn is only to show off.
    if (++duel.turns % 2) q.go('recover', 0.8);
    else duel.daze(s);
  },
  rush(duel, s, dt, h) {
    cross(duel, s, h, TRICKS.rush.wide);
    if (duel.q.p >= 1) duel.q.go('pant', 2.4);
  },
  // They need a moment. She is not made of paper.
  pant({ q }, s, dt, h) {
    q.turn(q.toward(h), 1.2, dt);
    if (q.p >= 1) q.go('stroll', 0.6);
  },
  gust(duel, s, dt, h) {
    const { q } = duel;
    const was = duel.front;
    duel.front = q.extra.front = min(GUST.long, was + GUST.speed * dt);
    if (blown(q, h, was, duel.front)) {
      const at = { x: mix(h.x, q.x, 0.2), y: h.y, z: mix(h.z, q.z, 0.2) };
      if (s.blow(q, { at, push: 12 }) === 'caught') return;
    }
    if (q.p < 1) return;
    if (duel.gusts >= PUFFED) duel.daze(s);
    else q.go('recover', 0.9);
  },
  shriek(duel, s) {
    const { q } = duel;
    if (duel.waves < 3 && q.p >= 0.02 + duel.waves * 0.36) {
      duel.waves++;
      s.wave(q.x, q.y, q.z, 14, 7.4, q);
      q.say(s, 'ho', { power: duel.waves });
    }
    if (q.p >= 1) q.go('recover', 0.8);
  },
};

// Not one step further than the floor goes.
function reach({ q, mid }) {
  const x = q.x - mid.x;
  const z = q.z - mid.z;
  const b = x * sin(q.yaw) + z * cos(q.yaw);
  return min(SPAN, max(2, -b + sqrt(max(0, b * b - (x * x + z * z) + (mid.r + 0.6) ** 2))));
}

function cross(duel, s, h, wide) {
  const { q, from } = duel;
  const u = ease(q.p);
  q.x = from.x + sin(from.yaw) * from.long * u;
  q.z = from.z + cos(from.yaw) * from.long * u;
  if (duel.struck || hypot(h.x - q.x, h.z - q.z) > wide / 2 + 0.1 || abs(h.y - duel.floor) > 2.6) return;
  duel.struck = true;
  s.blow(q, { push: 11, clap: false });
}

// Did the front of the wind go past him since the last tick?
function blown(q, h, was, front) {
  const along = ahead(h, q.x, q.z, q.yaw);
  const off = abs(beside(h, q.x, q.z, q.yaw));
  return along >= was - 0.3 && along < front + 0.1 && along < GUST.long && off < GUST.wide / 2 + 0.15 && abs(h.y - q.y) < 2.4;
}
