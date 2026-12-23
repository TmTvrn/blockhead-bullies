// Bodies in each other's way: landing on heads, shoulders in a crowd, and the
// ropes round a boss.
import { bounce, isFree, press } from '../hero/body.js';
import { PIP } from '../tuning.js';

const { hypot, abs, min } = Math;
const pad = {};

// Pip is coming down on something springy, or on somebody's head.
export function overhead(stage, h, before) {
  return onSpring(stage, h, before) || onHead(stage, h, before);
}

function onSpring(stage, h, before) {
  for (const p of stage.springs) {
    const top = p.y + 0.55;
    if (before < top - 0.06 || h.y > top || hypot(h.x - p.x, h.z - p.z) > 1.25) continue;
    p.age = 0;
    press(stage, h, { at: p, high: top, low: p.y + 0.18, time: 0.085, height: p.height, power: 2 });
    return true;
  }
  return false;
}

function onHead(stage, h, before) {
  for (const f of stage.foes) {
    if (f.dead || f.ghost || f.rider || !stage.near(f, 3.2)) continue;
    const own = f.pad?.(pad);
    if (!own) {
      pad.x = f.x;
      pad.z = f.z;
      pad.r = f.r + (f.line ? 0.72 : f.minor ? 0.52 : 0.12);
      pad.top = f.top();
    }
    if (before < pad.top - 0.14 || h.y > pad.top || hypot(h.x - pad.x, h.z - pad.z) > pad.r) continue;
    const act = f.stomp(stage);
    if (!act) continue;
    if (act.press) press(stage, h, { at: own ? { x: pad.x, z: pad.z } : f, high: pad.top, low: f.y + act.low, time: act.press, height: act.height, power: act.power });
    else bounce(stage, h, act.height, act.power, f);
    return true;
  }
  return false;
}

// Coming down near somebody who is only there to be landed on, the air leans a
// little that way. The hopping line is kinder still: however they meet, he
// goes up.
export function lure(stage, dt) {
  const h = stage.hero;
  if (h.state !== 'ground' && (h.state !== 'air' || h.vy > 0)) return;
  for (const f of stage.foes) {
    if (f.dead || !(f.line || f.sleep)) continue;
    const d = hypot(f.x - h.x, f.z - h.z);
    const up = h.y - f.top();
    if (f.line && d < 0.95 && up < 0 && h.y + PIP.h > f.y + 0.1) {
      const act = f.stomp(stage);
      bounce(stage, h, act.height, act.power, f);
      return;
    }
    if (h.state !== 'air' || h.vy > -1) continue;
    if (d > 1.9 || d < 0.05 || up < -0.1 || up > 3.4) continue;
    const k = min(d, 2.4 * dt) / d;
    h.x += (f.x - h.x) * k;
    h.z += (f.z - h.z) * k;
    return;
  }
}

// Bodies do not overlap. Nobody is hurt by a shoulder.
export function jostle(stage, dt) {
  const h = stage.hero;
  if (!isFree(h) && h.state !== 'hurt') return;
  for (const f of stage.foes) {
    // A tower lying down has left the spot where he stood.
    if (f.dead || f.ghost || f.taxi || f.line || f.kind === 'imp' || (f.kind === 'timber' && f.phase === 'down')) continue;
    const dx = h.x - f.x;
    const dz = h.z - f.z;
    const d = hypot(dx, dz);
    const r = f.r * 0.82 + PIP.r;
    if (d >= r || h.y > f.top() - 0.25 || h.y + PIP.h < f.y) continue;
    const push = min(r - d, 10 * dt);
    h.x += (d > 0.01 ? dx / d : 0) * push;
    h.z += (d > 0.01 ? dz / d : 1) * push;
  }
  elbows(stage.foes);
}

const stays = (f) => f.dead || f.ghost || f.fixed || f.sleep || f.line || f.taxi || f.kind === 'imp';

function elbows(foes) {
  for (let i = 0; i < foes.length; i++) {
    const a = foes[i];
    if (!a.awake || stays(a)) continue;
    for (let j = i + 1; j < foes.length; j++) {
      const b = foes[j];
      const dx = a.x - b.x;
      const dz = a.z - b.z;
      const r = (a.r + b.r) * 0.85;
      if (abs(dx) >= r || abs(dz) >= r || stays(b)) continue;
      const d = hypot(dx, dz) || 0.01;
      if (d >= r || abs(a.y - b.y) > 2) continue;
      const push = (r - d) * 0.25;
      a.x += dx / d * push;
      a.z += dz / d * push;
      b.x -= dx / d * push;
      b.z -= dz / d * push;
    }
  }
}

// The ropes have closed. Nobody leaves until somebody is flat.
export function ropes(stage) {
  const h = stage.hero;
  const b = stage.boss;
  if (!b?.arena || b.dead || h.state === 'sling' || h.state === 'dead') return;
  const dx = h.x - b.home.x;
  const dz = h.z - b.home.z;
  const d = hypot(dx, dz);
  const rim = b.arena + 0.5;
  if (d <= rim || d > rim + 4) return;
  const nx = dx / d;
  const nz = dz / d;
  const out = h.vx * nx + h.vz * nz;
  h.x = b.home.x + nx * rim;
  h.z = b.home.z + nz * rim;
  if (out <= 0) return;
  h.vx -= nx * out;
  h.vz -= nz * out;
  if (out > 6.5) stage.emit({ type: 'rope', x: h.x, y: h.y + 0.9, z: h.z, power: out });
}
