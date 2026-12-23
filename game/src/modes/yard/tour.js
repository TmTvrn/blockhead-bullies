// How the pilot fights in the yard: whoever is worth hitting next, with an eye
// on everybody else, on whatever is spinning, and on the edge.
import { OFF, small } from '../../game/hero/hands.js';
import { floorAt } from '../../game/course/solids.js';

const { sin, cos, hypot, abs, min, max } = Math;
const under = {};
const BUSY = new Set(['wind', 'strike', 'spin', 'charge']);
const LOOSE = new Set(['ground', 'air']);

const live = (p) => p.s.foes.filter((f) => !f.dead && !f.doomed && !f.ghost && f.hp < 90);

// The three hires are fools for a bit of patience: how far off he waits for
// them to have a go.
const HIRE = { oi: 5.6, conk: 5.2, yoink: 2.8 };
// In Practice everybody gets his turn, that is what it is for.
const TURN = { ...HIRE, boing: 3.4, bonk: 3.2, timber: 4, saw: 5, achoo: 6, blockade: 3.6 };
const met = new WeakMap();

const shy = (p, f) => {
  if (!met.has(f)) met.set(f, p.s.time);
  if (!(p.fair ? TURN : HIRE)[f.kind]) return false;
  return !SORRY.has(f.phase) && p.s.time - met.get(f) < 7;
};
const SORRY = new Set(['recover', 'stun', 'down', 'hooded', 'die']);

// Standing on a floor that a clap takes away.
const trapped = (p, f) => p.s.swaps.some((o) => o.on && f.floor === o);

// Close, open and dangerous come first. Nobody is worth a walk off the deck.
function pick(p) {
  let best = null;
  let low = Infinity;
  for (const f of live(p)) {
    let v = p.gap(f);
    if (f.kind === 'bomb') v -= 3;
    // Him first, while his friends are still there to share it.
    if (HIRE[f.kind]) v -= shy(p, f) ? 6 : 1.5;
    if (trapped(p, f)) v += 9;
    if (OFF.has(f.phase) || f.phase === 'recover') v -= 2;
    if (f.phase === 'edge') v += 20;
    if (abs(f.y - p.h.y) > 3) v += 8;
    if (f === p.prey) v -= 2.5;
    if (v < low) {
      low = v;
      best = f;
    }
  }
  p.prey = best;
  return best;
}

const deck = (p, x, z) => {
  const f = floorAt(p.s.solids, x, z, p.h.y + 0.4, 0, 0.6, under);
  return !!f && under.y > p.h.y - 6;
};

// Aside from a line that starts at `o` and runs along `yaw`.
function aside(p, o, yaw) {
  const { h } = p;
  const x = h.x - o.x;
  const z = h.z - o.z;
  let k = x * cos(yaw) - z * sin(yaw) >= 0 ? 1 : -1;
  if (!deck(p, h.x + cos(yaw) * k * 1.8, h.z - sin(yaw) * k * 1.8)) k = -k;
  p.push(cos(yaw) * k, -sin(yaw) * k);
}

// The answers `Pilot.threat` does not have: the three hires.
function answer(p) {
  const { s, h, keys } = p;
  const clap = () => {
    if (h.clapWait <= 0 && !h.carry) keys.clap = true;
    keys.hand = false;
  };
  if (!s.swaps.includes(h.floor) && s.foes.some((f) => !f.dead && f.awake && trapped(p, f)) && calm(p)) clap();
  for (const f of s.foes) {
    if (f.dead || f.ghost && f.kind !== 'thud') continue;
    const d = p.gap(f);
    if (f.kind === 'oi' && f.phase === 'strike') {
      const along = (h.x - f.x) * sin(f.yaw) + (h.z - f.z) * cos(f.yaw);
      if (d < 9.6 && along > f.front - 0.4 && along - f.front < 2.4) clap();
    } else if (f.kind === 'conk' && f.phase === 'strike' && f.p > 0.66 && hypot(f.aim.x - h.x, f.aim.z - h.z) < 1.4) clap();
    else if (f.kind === 'yoink' && f.phase === 'wind' && f.p > 0.5 && d < 4.4) {
      const at = f.ahead(2.7);
      if (hypot(at.x - h.x, at.z - h.z) < 1.9) aside(p, f, f.yaw);
    } else if (f.kind === 'yoink' && f.phase === 'recover' && d < 5 && !h.carry && !UPSET.has(h.state)) {
      p.to(f.grab.x, f.grab.z, 0.5);
      keys.hand = s.focus === f.grab;
    } else if (f.kind === 'thud' && f.beneath(h, 1.2) && h.y < f.y && !(p.fair && f.phase === 'idle')) p.push(h.x - f.x || 0.1, h.z - f.z);
  }
}
const calm = (p) => !p.s.foes.some((f) => !f.dead && !f.ghost && BUSY.has(f.phase) && p.gap(f) < 4);
const UPSET = new Set(['tug', 'hurt', 'zip', 'swing']);

// Saws are jumped, the mallet is walked round.
function mind(p) {
  const { s, h, keys } = p;
  if (h.state === 'ground') {
    for (const r of s.rails) {
      if (r.dead || !r.now) continue;
      const l = hypot(r.to.x - r.from.x, r.to.z - r.from.z);
      const ux = (r.to.x - r.from.x) / l;
      const uz = (r.to.z - r.from.z) / l;
      const v = (r.now.x - (r.was?.x ?? r.now.x)) * ux + (r.now.z - (r.was?.z ?? r.now.z)) * uz;
      const along = (h.x - r.now.x) * ux + (h.z - r.now.z) * uz;
      const off = (h.x - r.now.x) * -uz + (h.z - r.now.z) * ux;
      r.was = { ...r.now };
      if (abs(off) > 1.7) continue;
      const coming = along * v > 0;
      if (abs(along) < (coming ? 1.5 + abs(v) * 120 * 0.16 : 1.4)) keys.jump = keys.jumpHeld = true;
      // Nobody waits on the rail.
      else p.push(-uz * (off < 0 ? -1 : 1), ux * (off < 0 ? -1 : 1));
    }
  }
  for (const m of s.mallets) {
    if (m.dead) continue;
    const d = p.gap(m) || 0.01;
    const rim = m.len + 1.5;
    if (d > rim + 0.8) continue;
    const ox = (h.x - m.x) / d;
    const oz = (h.z - m.z) / d;
    if (d < rim) {
      if (h.state === 'ground' && d < m.len + 1) for (let i = 0; i < m.arms; i++) {
        const a = m.angle + i * 2 * Math.PI / m.arms;
        const along = d * (ox * sin(a) + oz * cos(a));
        const side = d * (ox * cos(a) - oz * sin(a));
        if (along > 0 && side * m.speed > -0.6 && abs(side) < 2.1) keys.jump = keys.jumpHeld = true;
      }
      p.push(ox, oz);
    } else {
      // Round it, not through it.
      const { x, z } = want(p);
      if (x * ox + z * oz < -0.2) {
        const k = x * oz - z * ox > 0 ? 1 : -1;
        p.push(oz * k + ox * 0.15, -ox * k + oz * 0.15);
      }
    }
  }
}

// Where the stick points on the ground.
function want({ keys, s }) {
  const { yaw } = s.camera;
  return { x: keys.x * cos(yaw) + keys.z * sin(yaw), z: keys.z * cos(yaw) - keys.x * sin(yaw) };
}

// He may lean over the edge, he may not leave it.
function stay(p) {
  const { s, h, keys } = p;
  if (!LOOSE.has(h.state)) return;
  const { x, z } = want(p);
  const t = h.state === 'ground' ? 0.16 : max(0.2, min(0.6, (h.vy + Math.sqrt(max(0, h.vy ** 2 + 78 * max(0, h.y)))) / 39));
  const px = h.x + h.vx * t + x * 0.5;
  const pz = h.z + h.vz * t + z * 0.5;
  if (deck(p, px, pz)) return;
  p.to(0, 0);
  if (h.state === 'ground') keys.jump = false;
  else {
    keys.jumpHeld = true;
    if (h.y < 0.4 && h.vy < 0 && !deck(p, h.x, h.z)) {
      if (!h.spent) keys.jump = true;
      else if (s.focus?.kind === 'grip') keys.hand = true;
    }
  }
}

// While nobody is there: to the middle, or to the side of whatever is in it.
function idle(p) {
  if (p.h.carry) p.keys.hand = p.h.fetch <= 0;
  const m = p.s.mallets.find((o) => !o.dead);
  // Somebody has to stand under a Thud, or he never falls for it.
  const thud = p.fair && p.s.foes.find((f) => f.kind === 'thud' && f.phase === 'idle');
  const to = thud || { x: 0, z: m ? 5.6 : 3.4 };
  if (p.gap(to) > 0.5) p.to(to.x, to.z, min(1, p.gap(to) * 0.6));
}

const ready = (f) => f.awake || f.floor || f.boss || f.kind === 'imp' || f.y < 1;

// In front of him, at the distance he likes, until he tries.
function* tempt(p, foe) {
  const { s } = p;
  const far = TURN[foe.kind];
  while (!foe.dead && !foe.doomed && shy(p, foe) && s.status === 'live' && p.h.hp > 0) {
    if (!p.react()) {
      const d = p.gap(foe);
      if (d > far + 0.4) p.stalk(foe);
      else if (d < far - 0.6) p.retreat(foe, 0.8);
      else p.to(foe.x, foe.z, 0.05);
    }
    yield;
    if (pick(p) !== foe) return;
  }
}

function* bout(p, foe) {
  const { s, h } = p;
  const from = s.time;
  const over = () => foe.dead || foe.doomed || foe.phase === 'last' || s.status !== 'live'
    || !foe.boss && s.time - from > 1.2 && h.state === 'ground' && !h.carry && !BUSY.has(foe.phase) && pick(p) !== foe;
  const fight = p.duel(foe, over, foe.boss ? 300 : 24);
  while (!fight.next().done) yield;
}

// Down to his last beads he goes for the yarn on the step, and comes back.
function* mend(p, yarn) {
  const inside = yarn.x - Math.sign(yarn.x) * 4.4;
  p.loose = true;
  yield* p.walk(inside, yarn.z, { near: 0.7, limit: 3 });
  yield* p.leap(yarn.x, yarn.z, { early: 4, limit: 3 });
  yield* p.leap(inside - Math.sign(yarn.x) * 1.5, yarn.z, { still: true, limit: 3 });
}

function* fights(p) {
  const { s, h } = p;
  while (s.status === 'live') {
    const foe = pick(p);
    if (h.state === 'sling') p.keys.handHeld = h.stretch < 0.97;
    else if (foe && ready(foe)) {
      p.show = small(foe) && !s.rails.some((r) => !r.dead) && !s.mallets.some((m) => !m.dead);
      try {
        const yarn = h.hp < 4 && !h.carry && h.state === 'ground' && !s.boss && s.yarns.find((y) => !y.taken);
        if (yarn) yield* mend(p, yarn);
        else if (shy(p, foe) && !h.carry) yield* tempt(p, foe);
        else yield* bout(p, foe);
      } catch (e) {
        // One he cannot get at is no reason to go home.
        if (h.hp <= 0) throw e;
      }
      p.loose = false;
      if (s.status !== 'live') return;
    } else {
      p.react();
      idle(p);
    }
    yield;
  }
}

// From the ledge, or from somebody's head.
function climbDown(p) {
  p.to(0, p.h.z < -9 ? 0 : 4);
  p.keys.jump = p.keys.jumpHeld = p.h.z < -9;
}

// A last look at the buttons before they are pressed.
function* minded(p) {
  const fight = fights(p);
  while (!fight.next().done) {
    if (LOOSE.has(p.h.state)) {
      if (p.h.y > 2.4 && p.h.state === 'ground') climbDown(p);
      else {
        answer(p);
        mind(p);
        if (!p.loose) stay(p);
      }
    }
    yield;
  }
}

export function* brawl(p) {
  p.mark('the yard');
  yield* minded(p);
  yield* p.until(() => p.s.status === 'win', 8, 'the yard is not won');
}

// Practice never ends.
export function* lesson(p) {
  p.mark('practice');
  p.fair = true;
  yield* minded(p);
}
