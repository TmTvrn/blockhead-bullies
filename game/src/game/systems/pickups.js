// What Pip picks up in passing: marbles, the three big ones, yarn, and bells.
import { isFree } from '../hero/body.js';
import { launch } from '../hero/mitts.js';

const { sin, cos, hypot, abs, min, max } = Math;

// Every twenty-fifth marble mends a bead.
const MEND = 25;

// A bully goes down and the marbles he took come back. Whoever has a `ticket`
// pays once a run, however often a retry stands him up again.
export function pay(stage, from, n) {
  if (from.ticket !== undefined) {
    if (stage.paid.has(from.ticket)) return;
    stage.paid.add(from.ticket);
  }
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + from.x;
    stage.loose.push({ x: from.x, y: from.y + 0.9, z: from.z, vx: 3.1 * sin(a), vy: 7.5 + (i % 3), vz: 3.1 * cos(a), age: -0.03 * i });
  }
}

function gain(stage, x, y, z) {
  const h = stage.hero;
  stage.marbles++;
  stage.streak = stage.streakAge < 1.2 ? stage.streak + 1 : 1;
  stage.streakAge = 0;
  stage.emit({ type: 'marble', x, y, z, power: stage.streak, groundY: y - 1 });
  if (stage.marbles % MEND === 0 && h.hp < h.max && h.hp > 0) {
    h.hp++;
    stage.emit({ type: 'yarn', x: h.x, y: h.y + 1, z: h.z });
  }
}

function takeGems(stage, h, cy) {
  for (const g of stage.gems) {
    if (g.taken) continue;
    const dx = g.x - h.x;
    const dz = g.z - h.z;
    if (dx * dx + dz * dz > 1.44 || abs(g.y - cy) > 1.3) continue;
    g.taken = true;
    gain(stage, g.x, g.y, g.z);
  }
}

// They hop out of him, hang for a moment and come running.
function takeLoose(stage, h, cy, dt) {
  if (!stage.loose.length) return;
  for (const g of stage.loose) {
    g.age += dt;
    if (g.age < 0) continue;
    if (g.age < 0.42) {
      g.vy -= 24 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;
      continue;
    }
    const k = min(1, dt * (4 + (g.age - 0.42) * 26));
    g.x += (h.x - g.x) * k;
    g.y += (cy - g.y) * k;
    g.z += (h.z - g.z) * k;
    if (hypot(h.x - g.x, cy - g.y, h.z - g.z) >= 0.55) continue;
    g.done = true;
    gain(stage, g.x, g.y, g.z);
  }
  if (stage.loose.some((g) => g.done)) stage.loose = stage.loose.filter((g) => !g.done);
}

function takeBigs(stage, h, cy) {
  for (const g of stage.bigs) {
    if (g.taken || hypot(g.x - h.x, g.z - h.z) > 1.35 || abs(g.y - cy) > 1.6) continue;
    g.taken = true;
    stage.shooters[g.index] = true;
    stage.freeze = 0.12;
    stage.emit({ type: 'bigMarble', x: g.x, y: g.y, z: g.z, power: g.index });
  }
}

function takeYarn(stage, h) {
  if (h.hp >= h.max) return;
  for (const y of stage.yarns) {
    if (y.taken || h.hp >= h.max || hypot(y.x - h.x, y.z - h.z) > 1.2 || abs(y.y - h.y) > 1.6) continue;
    y.taken = true;
    h.hp++;
    stage.emit({ type: 'yarn', x: y.x, y: y.y + 0.5, z: y.z });
  }
}

function ringBells(stage, h, dt) {
  for (const b of stage.bells) {
    b.age += dt;
    const d = hypot(b.x - h.x, b.z - h.z);
    const dy = h.y - b.y;
    // Near enough, and level enough. A course may give a bell its own of both.
    const near = d <= (b.r ?? 5.2) && dy <= 3 && -dy <= (b.below ?? 3);
    // Along a line a bell rings once. Where he can come and go it rings
    // whenever he has been to another one in between.
    if (b.rung && (stage.rail || stage.checkpoint === b.index) || !near || h.state === 'fly') continue;
    b.rung = true;
    b.age = 0;
    // Nobody has to walk up to it. A mitten pops over and taps it in passing.
    const m = isFree(h) && stage.mitts.find((o) => o.phase === 'dock');
    if (m) launch(stage, m, { x: b.x, y: b.y + 1.7, z: b.z }, { range: max(1, d - 0.3) });
    stage.checkpoint = stage.rail ? max(stage.checkpoint, b.index) : b.index;
    h.hp = h.max;
    stage.emit({ type: 'checkpoint', x: b.x, y: b.y, z: b.z, power: b.index });
  }
}

export function tickPickups(stage, dt) {
  const h = stage.hero;
  stage.streakAge += dt;
  if (h.hp <= 0 || h.state === 'fall') return;
  const cy = h.y + 0.72;
  takeGems(stage, h, cy);
  takeLoose(stage, h, cy, dt);
  takeBigs(stage, h, cy);
  takeYarn(stage, h);
  ringBells(stage, h, dt);
}
