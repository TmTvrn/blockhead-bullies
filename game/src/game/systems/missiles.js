// Whatever flies: blocks, rockets, bombs and loose fists, the bang at the end,
// and the rings that run along the floor.
import { clampSym, mix, wrapAngle } from '../../core/math.js';
import { floorAt } from '../course/solids.js';
import { caughtBlow, clapping } from '../hero/blows.js';
import { pickUp } from '../hero/carry.js';
import { sendHome } from '../hero/mitts.js';
import { CLAP, PIP } from '../tuning.js';

const { sin, cos, atan2, hypot, abs, min, max, PI } = Math;
const under = {};
// How high over his head Pip holds it.
const LIFT = { bomb: 1.72, fist: 2.3, rocket: 2.02 };

export function launch(stage, o) {
  stage.shotId = (stage.shotId || 0) + 1;
  stage.shots.push({ age: 0, r: o.kind === 'fist' ? 0.75 : 0.5, life: 3.4, spin: 0, id: stage.shotId, ...o });
}

export function clearShots(stage) {
  for (const s of stage.shots) if (s.owner === 'foe') shatter(stage, s);
  stage.shots = stage.shots.filter((s) => !s.dead);
  stage.waves.length = 0;
}

function shatter(stage, s) {
  if (s.dead) return;
  s.dead = true;
  const { x, y, z } = s;
  if (s.kind === 'cube') stage.emit({ type: 'crate', kind: 'cube', x, y, z, yaw: atan2(s.vx, s.vz) });
  else if (s.kind === 'rocket') stage.emit({ type: 'boom', kind: 'rocket', x, y, z, power: 1 });
  else if (s.kind === 'fist') stage.boss?.fistReturn(s.foe);
  else if (s.kind === 'bomb') {
    s.foe.dead = true;
    stage.kos++;
    boom(stage, x, y, z, s.foe.blast, s.owner === 'pip');
    if (s.foe.again) stage.later(3.4, () => stage.revive(s.foe));
  }
}

export function boom(stage, x, y, z, r, own = false) {
  const h = stage.hero;
  stage.emit({ type: 'boom', x, y, z, power: r });
  stage.freeze = max(stage.freeze, 0.05);
  if (!own && hypot(h.x - x, h.z - z) < r + 0.2 && abs(h.y - y) < r) stage.blow({ x, z }, { push: 10, clap: false });
  for (const t of stage.targets) {
    if (t.dead || t.ghost || hypot(t.x - x, t.z - z) > r + t.r || abs(t.y + t.h / 2 - y) > r + 1.4) continue;
    t.hit(stage, { dmg: 4, big: true, kind: 'boom', yaw: atan2(t.x - x, t.z - z), x, y, z });
  }
}

// ---- Overhead -----------------------------------------------------------------

// Whatever Pip was carrying hits the floor.
export function dropCargo(stage, h) {
  const c = h.carry;
  h.carry = null;
  if (!c) return;
  if (c.kind === 'fist') stage.boss?.fistReturn(c.foe);
  else if (c.kind === 'bomb') {
    if (!c.foe.dead) launch(stage, { kind: 'bomb', foe: c.foe, owner: 'foe', x: h.x, y: h.y + 1.6, z: h.z, vx: 0, vy: 3, vz: 0 });
  } else stage.emit({ type: 'crate', kind: c.kind, x: h.x, y: h.y + 1.8, z: h.z });
}

export function hoistCargo(h) {
  const c = h.carry;
  if (!c) return;
  const u = 1 - (h.fetch || 0) / 0.16;
  c.x = mix(h.from.x, h.x, u);
  c.y = mix(h.from.y, h.y + (LIFT[c.kind] ?? 2.14), u) + 0.5 * sin(PI * u);
  c.z = mix(h.from.z, h.z, u);
  c.yaw = h.yaw;
  if (c.foe) Object.assign(c.foe, { x: c.x, y: c.y, z: c.z, yaw: h.yaw });
}

// ---- In the air ---------------------------------------------------------------

// What Pip throws finds its way.
function home(s, dt) {
  const t = s.target;
  const dx = t.x - s.x;
  const dy = t.y + (t.aimY ?? t.h * 0.55) - s.y;
  const dz = t.z - s.z;
  const l = hypot(dx, dy, dz) || 1;
  const v = hypot(s.vx, s.vy, s.vz);
  const k = min(1, dt * 11);
  s.vx = mix(s.vx, dx / l * v, k);
  s.vy = mix(s.vy, dy / l * v, k);
  s.vz = mix(s.vz, dz / l * v, k);
}

// A rocket turns towards Pip, and never faster than `s.seek`.
function seek(s, h, dt) {
  const have = atan2(s.vx, s.vz);
  const yaw = have + clampSym(wrapAngle(atan2(h.x - s.x, h.z - s.z) - have), s.seek * dt);
  const v = hypot(s.vx, s.vz);
  s.vx = sin(yaw) * v;
  s.vz = cos(yaw) * v;
  s.y = mix(s.y, h.y + 0.95, min(1, dt * 2.6));
}

function steer(stage, s, dt) {
  const mine = s.owner === 'pip';
  if (s.seek && !mine) {
    if (s.age > 0.12) seek(s, stage.hero, dt);
    s.yaw = atan2(s.vx, s.vz);
  }
  if (mine && s.target && !s.target.dead) home(s, dt);
  else if (s.kind === 'bomb') s.vy -= 26 * dt;
}

function hitTargets(stage, s) {
  for (const t of stage.targets) {
    if (t.dead || t.ghost || t === s.foe || hypot(t.x - s.x, t.z - s.z) > t.r + s.r || s.y < t.y - 0.5 || s.y > t.y + t.h + 0.5) continue;
    if (s.kind !== 'bomb') {
      const out = t.hit(stage, { dmg: s.kind === 'fist' ? 5 : 3, kind: 'throw', yaw: atan2(s.vx, s.vz), x: s.x, y: s.y, z: s.z, push: 7 });
      if (!out) continue;
      if (out === 'hit' && t.boss && !t.dead && t.phase !== 'rip' && t.phase !== 'roar') t.stun(stage, 2.2);
    }
    shatter(stage, s);
    return;
  }
}

function hitPip(stage, s) {
  const h = stage.hero;
  const ready = clapping(h);
  const dx = h.x - s.x;
  const dz = h.z - s.z;
  const r = s.r + PIP.r + (ready ? CLAP.reach * 0.35 : -0.06);
  if (dx * dx + dz * dz >= r * r || h.y >= s.y + 0.42 || h.y + PIP.h <= s.y - 0.4) return;
  if (ready) {
    caughtBlow(stage, s, true);
    s.dead = true;
    pickUp(stage, { kind: s.kind, wide: s.kind === 'cube' ? 0.46 : 0.4 }, s);
  } else if (h.carry && h.carry.kind !== 'bomb') {
    // Cargo makes a decent shield, once.
    dropCargo(stage, h);
    sendHome(stage);
    h.inv = max(h.inv, 0.35);
    shatter(stage, s);
  } else if (stage.blow(s.from || s, { push: 8, at: s, silent: true, dmg: s.dmg }) === 'hurt') shatter(stage, s);
}

function hitWorld(stage, s) {
  const wall = s.age > 0.06 && stage.wallAt(s.x, s.y - 0.1, s.z);
  const down = s.kind === 'bomb' && s.vy < 0 ? floorAt(stage.solids, s.x, s.z, s.y, 0.2, 0.2, under) : null;
  if (wall || (down && s.y < down.y + 0.55) || s.age > s.life) shatter(stage, s);
  else if (s.y < stage.killY() - 2) s.dead = true;
}

export function tickMissiles(stage, dt) {
  if (!stage.shots.length) return;
  for (const s of stage.shots) {
    s.age += dt;
    s.spin += dt * 9;
    steer(stage, s, dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    if (s.foe) Object.assign(s.foe, { x: s.x, y: s.kind === 'bomb' ? s.y - 0.6 : s.y, z: s.z });
    if (s.owner === 'pip') hitTargets(stage, s);
    else if (s.kind !== 'bomb' && stage.status === 'live') hitPip(stage, s);
    if (!s.dead) hitWorld(stage, s);
  }
  if (stage.shots.some((s) => s.dead)) stage.shots = stage.shots.filter((s) => !s.dead);
}

// ---- Along the floor ----------------------------------------------------------

export function tickWaves(stage, dt) {
  if (!stage.waves.length) return;
  const h = stage.hero;
  for (const w of stage.waves) {
    w.r += w.speed * dt;
    const d = hypot(h.x - w.x, h.z - w.z);
    if (w.hit || abs(d - w.r) >= 0.4 || h.y >= w.y + 0.42 || h.y <= w.y - 0.9) continue;
    w.hit = true;
    stage.blow({ x: w.x, z: w.z }, { push: 7.5, clap: false });
  }
  if (stage.waves.some((w) => w.r > w.limit)) stage.waves = stage.waves.filter((w) => w.r <= w.limit);
}
