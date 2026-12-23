// The hill next door. The claw takes it, house and all, with Queen Trapezia
// on top. It leaves a hole behind and hangs over the rest of the day.
//   phase   sit, shade, grab, lift, fly     age   seconds into it, p 0 to 1
//   claw    { x, y, z, shut }               shadow { x, y, z, r, k }
// `cue(phase)` skips ahead for whoever films it.
import { ease } from '../../../core/math.js';
import { Solid, disc } from '../solids.js';

const { hypot, min, max, sin } = Math;
const TIME = { sit: 1, shade: 2.1, grab: 0.8, lift: 6, fly: 1 };
const HEIGHT = 34;
// Which way it goes with nobody on top.
const AWAY = { x: 0, y: 26, z: -46 };

// Ahead of Pip and up to the right, until it has a place over the ring.
function berth({ rail, camera, course: { ring } }, home) {
  if (!rail) return { x: home.x, y: home.y + 40, z: home.z };
  const s = camera.spot.s + 78;
  if (s > rail.length - 60 && ring) return { x: ring.x + 17, y: ring.y + 24, z: ring.z - 24 };
  let i = 0;
  while (i < rail.at.length - 2 && rail.at[i + 1] < s) i++;
  const u = min(1, (s - rail.at[i]) / (rail.at[i + 1] - rail.at[i] || 1));
  const a = rail.points[i];
  const b = rail.points[i + 1];
  return { x: a.x + (b.x - a.x) * u + 15, y: a.y + (b.y - a.y) * u + 21, z: a.z + (b.z - a.z) * u - 8 };
}

export function hill(stage, data) {
  const { x, y, z, rx = 10.5, rz = 5.2, top = 4.4 } = data;
  const home = { x, y, z };
  const solid = new Solid({ id: 'hill', skin: 'none', role: 'hill', poly: disc(rx, 24, rz), x, z, top: y + top, depth: top + 6, round: true });
  const claw = { x, y: y + HEIGHT, z, shut: 0 };
  const shadow = { x, y, z, r: 0, k: 0 };
  const o = { x, y, z, solid, always: true, phase: 'sit', age: 0, p: 0, claw, shadow, vx: 0, vz: 0, away: 0 };
  const go = (phase) => {
    o.phase = phase;
    o.age = o.p = 0;
    if (phase === 'grab') stage.emit({ type: 'clawGrab', x: o.x, y: o.y + top, z: o.z, power: 2 });
    else if (phase === 'lift') stage.emit({ type: 'hillLift', x: o.x, y: o.y, z: o.z, power: 3 });
    else if (phase === 'shade') stage.emit({ type: 'clawShade', x: o.x, y: o.y + top, z: o.z, power: 1 });
  };
  o.cue = go;
  // Whoever starts later on finds it gone, and up there already.
  let late = stage.checkpoint >= 0;
  if (late) {
    solid.on = false;
    o.phase = 'fly';
  }

  // `lady` is the Queen, as long as she has not left.
  const phases = {
    sit(lady) {
      if (lady ? lady.awake : o.age > 1.5) go('shade');
    },
    shade() {
      shadow.k = ease(o.p);
      if (o.p >= 1) go('grab');
    },
    grab(lady) {
      if (o.p >= 1 && (!lady || lady.phase === 'off')) go('lift');
    },
    lift(lady) {
      // She times it herself: it goes with her.
      o.away = lady ? lady.away ?? 0 : o.p * o.p;
      const way = lady?.route || AWAY;
      solid.x = o.x = x + way.x * o.away;
      o.y = y + way.y * o.away;
      solid.z = o.z = z + way.z * o.away;
      solid.top = o.y + top;
      // Enough to walk under is enough to walk.
      if (o.y > y + 1.2) solid.on = false;
      if (o.p >= 1 || !lady && o.away >= 1) go('fly');
    },
    fly(lady, s, dt) {
      const to = berth(s, home);
      const dx = to.x - o.x;
      const dy = to.y - o.y;
      const dz = to.z - o.z;
      const d = hypot(dx, dy, dz) || 1;
      const v = min(26, d * 0.7) * dt / d;
      o.x += dx * v;
      o.y += dy * v + 0.25 * sin(s.time * 0.8) * dt;
      o.z += dz * v;
    },
  };
  o.tick = (s, dt) => {
    if (late) Object.assign(o, berth(s, home));
    late = false;
    o.age += dt;
    o.p = min(1, o.age / TIME[o.phase]);
    const lady = o.phase === 'fly' ? null : s.foes.find((f) => f.kind === 'queen' && f.data.leave && !f.dead);
    phases[o.phase](lady, s, dt);
    // Where that leaves the claw, and the shadow of the two.
    const { phase, p } = o;
    const drop = phase === 'sit' ? 0 : phase === 'shade' ? max(0, p * 2.4 - 1.4) ** 2 : 1;
    claw.x = o.x;
    claw.z = o.z;
    claw.y = o.y + top + (1 - drop) * HEIGHT;
    claw.shut = phase === 'grab' ? min(1, p * 2) : phase === 'sit' || phase === 'shade' ? 0 : 1;
    shadow.r = rx * (1.5 - 0.5 * drop);
    if (phase === 'fly') shadow.k = 0;
  };
  return o;
}
