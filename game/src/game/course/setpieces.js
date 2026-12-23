// What makes a course change while he runs it: the hill that gets stolen,
// fights that open the way, and whatever comes down to be walked on.
import { ease } from '../../core/math.js';
import { Solid, disc, rect, turned } from './solids.js';

const { hypot, abs, min, max, sin } = Math;

// The hill next door. The claw takes it, house and all, with Queen Trapezia
// on top. It leaves a hole behind and hangs over the rest of the day.
//   phase   sit, shade, grab, lift, fly     age   seconds into it, p 0 to 1
//   claw    { x, y, z, shut }               shadow { x, y, z, r, k }
// `cue(phase)` skips ahead for whoever films it.
const TIME = { sit: 1, shade: 2.1, grab: 0.8, lift: 6, fly: 1 };
const HEIGHT = 34;

export function hill(stage, data) {
  const { rx = 10.5, rz = 5.2, top = 4.4 } = data;
  const home = { x: data.x, y: data.y, z: data.z };
  const solid = new Solid({ id: 'hill', skin: 'none', role: 'hill', poly: disc(rx, 24, rz), x: home.x, z: home.z, top: home.y + top, depth: top + 6, round: true });
  const o = {
    ...home, solid, always: true, phase: 'sit', age: 0, p: 0, claw: { ...home, y: home.y + HEIGHT, shut: 0 },
    shadow: { ...home, r: 0, k: 0 }, vx: 0, vz: 0, away: 0,
  };
  const go = (phase) => {
    o.phase = phase;
    o.age = o.p = 0;
    if (phase === 'grab') stage.emit({ type: 'clawGrab', x: o.x, y: o.y + top, z: o.z, power: 2 });
    else if (phase === 'lift') stage.emit({ type: 'hillLift', x: o.x, y: o.y, z: o.z, power: 3 });
    else if (phase === 'shade') stage.emit({ type: 'clawShade', x: o.x, y: o.y + top, z: o.z, power: 1 });
  };
  o.cue = go;
  // Ahead of him and up to the right, until it has a place over the ring.
  const place = (out) => {
    const { rail, camera, course } = stage;
    if (!rail) return Object.assign(out, home, { y: home.y + 40 });
    const s = camera.spot.s + 78;
    if (s > rail.length - 60 && course.ring) return Object.assign(out, { x: course.ring.x + 17, y: course.ring.y + 24, z: course.ring.z - 24 });
    let i = 0;
    while (i < rail.at.length - 2 && rail.at[i + 1] < s) i++;
    const u = min(1, (s - rail.at[i]) / (rail.at[i + 1] - rail.at[i] || 1));
    const a = rail.points[i];
    const b = rail.points[i + 1];
    return Object.assign(out, { x: a.x + (b.x - a.x) * u + 15, y: a.y + (b.y - a.y) * u + 21, z: a.z + (b.z - a.z) * u - 8 });
  };
  const goal = {};
  if (stage.checkpoint >= 0) {
    solid.on = false;
    o.phase = 'fly';
    o.lost = true;
  }
  o.tick = (s, dt) => {
    const lady = s.foes.find((f) => f.kind === 'queen' && f.data.leave && !f.dead);
    if (o.lost) {
      Object.assign(o, place(goal));
      o.lost = false;
    }
    o.age += dt;
    o.p = min(1, o.age / TIME[o.phase]);
    if (o.phase === 'sit') {
      if (lady ? lady.awake : o.age > 1.5) go('shade');
    } else if (o.phase === 'shade') {
      o.shadow.k = ease(o.p);
      if (o.p >= 1) go('grab');
    } else if (o.phase === 'grab') {
      if (o.p >= 1 && (!lady || lady.phase === 'off')) go('lift');
    } else if (o.phase === 'lift') {
      // She times it herself: it goes with her.
      o.away = lady ? lady.away ?? 0 : o.p * o.p;
      const way = lady?.route || { x: 0, y: 26, z: -46 };
      o.x = home.x + way.x * o.away;
      o.y = home.y + way.y * o.away;
      o.z = home.z + way.z * o.away;
      solid.x = o.x;
      solid.z = o.z;
      solid.top = o.y + top;
      // Enough to walk under is enough to walk.
      if (o.y > home.y + 1.2) solid.on = false;
      if (o.p >= 1 || !lady && o.away >= 1) go('fly');
    } else {
      place(goal);
      const dx = goal.x - o.x;
      const dy = goal.y - o.y;
      const dz = goal.z - o.z;
      const d = hypot(dx, dy, dz) || 1;
      const v = min(26, d * 0.7) * dt / d;
      o.x += dx * v;
      o.y += dy * v + 0.25 * sin(s.time * 0.8) * dt;
      o.z += dz * v;
    }
    const { claw, shadow } = o;
    const drop = o.phase === 'sit' ? 0 : o.phase === 'shade' ? max(0, o.p * 2.4 - 1.4) ** 2 : 1;
    claw.x = o.x;
    claw.z = o.z;
    claw.y = o.y + top + (1 - drop) * HEIGHT;
    claw.shut = o.phase === 'grab' ? min(1, o.p * 2) : o.phase === 'sit' || o.phase === 'shade' ? 0 : 1;
    shadow.r = rx * (1.5 - 0.5 * drop);
    if (o.phase === 'fly') shadow.k = 0;
  };
  return o;
}

// A place that has to be won. Over when nobody who lives there is left, or
// when `on` happens. Whoever wants to know asks `stage.won[name]`.
export function trial(stage, data) {
  const { name, r = 10, on } = data;
  stage.won ||= {};
  stage.won[name] = false;
  const o = { x: data.x, y: data.y, z: data.z, always: true, met: false, done: false, age: 0 };
  const win = () => {
    if (o.done) return;
    o.done = stage.won[name] = true;
    stage.emit({ type: 'trialWon', name, x: o.x, y: o.y, z: o.z, power: 1 });
  };
  o.event = (e) => {
    if (on && e.type === on) win();
  };
  o.tick = (s, dt) => {
    if (o.done || on) return;
    const h = s.hero;
    if (!o.met) o.met = hypot(h.x - o.x, h.z - o.z) < r && abs(h.y - o.y) < 3;
    const left = s.foes.some((f) => !f.dead && !f.numb && hypot(f.home.x - o.x, f.home.z - o.z) < r);
    o.age = left ? 0 : o.age + dt;
    if (o.met && o.age > 0.35) win();
  };
  return o;
}

// Whoever stands here looks up only when the last big one is gone. Its farewell
// takes the camera and the buttons, and nobody is hit while that lasts.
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

// Ground that is not there until a trial is won. `parts` are [along, up, wide,
// long] from the thing's place, so a wreck can be a ramp.
export function bridge(stage, data) {
  const { after, parts, skin = 'none', yaw = 0 } = data;
  const solids = parts.map(([along, up, w, d], i) => new Solid({
    id: `bridge${i}`, skin, role: 'bridge', poly: turned(rect(w, d), yaw), x: data.x + sin(yaw) * along, z: data.z + Math.cos(yaw) * along,
    top: data.y + up, depth: 0.6, on: false, held: 'girder',
  }));
  const o = { x: data.x, y: data.y, z: data.z, solids, always: true, down: false, age: 0 };
  o.tick = (s, dt) => {
    o.age += dt;
    if (o.down || !s.won?.[after]) return;
    o.down = true;
    o.age = 0;
    for (const p of solids) p.on = true;
  };
  return o;
}

// The machine that pulls a lift up. It only makes itself heard.
const EARLY = 0.36;
export function winch(stage, data) {
  const lift = stage.movers.filter((m) => m.role === data.role)[data.index || 0];
  const o = { x: lift.x, y: lift.top, z: lift.z, always: true, hum: '', way: 0, lift };
  const say = (type) => stage.emit({ type, x: lift.x, y: lift.top, z: lift.z, power: 2 });
  let was = lift.ride ?? 0;
  let told = true;
  // Once its owner is awake it stays up. Nobody falls down a shaft in a fight.
  const owner = data.until && stage.foes.find((f) => f.kind === data.until);
  o.tick = () => {
    if (owner?.awake) lift.idle = 0;
    const now = lift.ride ?? 0;
    const way = Math.sign(now - was);
    const left = (way > 0 ? 1 - now : now) * lift.period;
    if (way && way !== o.way) {
      told = false;
      say('liftGo');
    }
    o.way = way;
    if (way && !told && left <= EARLY) {
      told = true;
      say('liftStop');
    }
    o.hum = way && !told ? 'winch' : '';
    Object.assign(o, { x: lift.x, y: lift.top, z: lift.z });
    was = now;
  };
  return o;
}
