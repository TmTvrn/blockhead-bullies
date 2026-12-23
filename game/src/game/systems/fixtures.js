// The parts of a course that move or open: lifts, slingshot posts, cliff
// drawers, crates and walls.
import { clamp01, ease, mix } from '../../core/math.js';
import { Solid, rect } from '../course/solids.js';
import { STEP } from '../tuning.js';

const { sin, cos, abs, min, floor } = Math;

export function makeGate(g) {
  const dx = sin(g.yaw);
  const dz = cos(g.yaw);
  return {
    arc: 9, time: 2, ...g, dx, dz,
    posts: [-1, 1].map((side) => ({ x: g.x + dz * side * 1.6, y: g.y + 1.25, z: g.z - dx * side * 1.6 })),
  };
}

// A cliff drawer. Pull the knob and it is a step.
export function makeDrawer(stage, d) {
  const o = { w: 3, h: 1.2, d: 2.4, out: 0, open: false, ...d };
  const dx = sin(o.yaw);
  const dz = cos(o.yaw);
  const poly = abs(dx) > 0.5 ? rect(o.d, o.w) : rect(o.w, o.d);
  o.solid = new Solid({ id: 'drawer', skin: 'none', drawer: true, poly, x: o.x - dx * o.d / 2, z: o.z - dz * o.d / 2, top: o.y + o.h / 2, depth: o.h });
  stage.solids.push(o.solid);
  o.slide = (out, dt = STEP) => {
    const { solid } = o;
    const nx = o.x + dx * (out * (o.d - 0.12) - o.d / 2);
    const nz = o.z + dz * (out * (o.d - 0.12) - o.d / 2);
    solid.vx = (nx - solid.x) / dt;
    solid.vz = (nz - solid.z) / dt;
    solid.x = nx;
    solid.z = nz;
    o.out = out;
    o.knob.x = o.x + dx * (out * o.d + 0.24);
    o.knob.y = o.y;
    o.knob.z = o.z + dz * (out * o.d + 0.24);
  };
  o.knob = {
    kind: 'knob', range: 6.6, cone: 1.25, front: { x: -dx, z: -dz },
    pull: (p) => { o.want = 0.16 * p; },
    done: () => {
      o.open = true;
      o.age = 0;
      o.knob.off = true;
      stage.emit({ type: 'drawer', x: o.knob.x, y: o.y, z: o.knob.z, yaw: o.yaw });
    },
  };
  o.want = 0;
  o.slide(0);
  return o;
}

export function makeCrate(stage, c) {
  const crate = { kind: 'crate', r: 0.75, h: 1.4, aimY: 0.7, minor: true, dead: false, shake: 0, ...c };
  crate.solid = new Solid({ id: 'crate', skin: 'none', poly: rect(1.4, 1.4), x: c.x, z: c.z, top: c.y + 1.4, depth: 1.4, slick: false });
  stage.solids.push(crate.solid);
  crate.hit = (_s, b) => {
    crate.dead = true;
    crate.solid.on = false;
    stage.emit({ type: 'crate', x: crate.x, y: crate.y + 0.7, z: crate.z, yaw: b.yaw });
    stage.pay(crate, 2);
    return 'hit';
  };
  return crate;
}

// Only a bang opens a wall.
export function makeWall(stage, w) {
  const wall = { kind: 'wall', w: 4, h: 3, d: 0.9, yaw: 0, r: 1.3, aimY: 1.2, minor: true, dead: false, ...w };
  const poly = abs(sin(wall.yaw)) > 0.5 ? rect(wall.d, wall.w) : rect(wall.w, wall.d);
  wall.solid = new Solid({ id: 'wall', skin: 'none', slick: true, poly, x: w.x, z: w.z, top: w.y + wall.h, depth: wall.h });
  stage.solids.push(wall.solid);
  wall.hit = (_s, b) => {
    if (b.kind !== 'boom') {
      stage.emit({ type: 'clink', kind: 'wall', x: b.x, y: b.y, z: b.z });
      return 'clink';
    }
    wall.dead = true;
    wall.solid.on = false;
    stage.emit({ type: 'wallBreak', x: wall.x, y: wall.y + 1.4, z: wall.z, yaw: b.yaw });
    return 'hit';
  };
  return wall;
}

export function tickFixtures(stage, dt) {
  for (const s of stage.movers) moveLift(stage, s, dt);
  for (const d of stage.drawers) moveDrawer(stage, d, dt);
}

function moveDrawer(stage, d, dt) {
  if (!d.open) {
    if (d.out !== d.want) d.slide(mix(d.out, d.want, min(1, dt * 20)), dt);
    if (stage.hero.state !== 'tug') d.want = 0;
  } else if (d.age < 0.6) {
    d.age += dt;
    const u = min(1, d.age / 0.5);
    d.slide(mix(0.16, 1, 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2), dt);
    if (d.age >= 0.6) d.slide(1, dt);
  } else d.solid.vx = d.solid.vz = 0;
}

// A lift that waits for its passenger. A locked one hangs out of reach until
// its owner is beaten.
function called(stage, s, dt) {
  const on = stage.hero.floor === s;
  const locked = s.lock && stage.foes.some((f) => f.kind === s.lock && !f.dead);
  s.ride = s.ride ?? (locked ? 1 : 0);
  s.idle = on ? 0 : (s.idle ?? 9) + dt;
  const dir = locked ? 1 : on ? 1 : s.idle > 2.2 ? -1 : 0;
  s.ride = clamp01(s.ride + dir * dt / s.period);
  return ease(s.ride);
}

function moveLift(stage, s, dt) {
  const { path } = s;
  const px = s.x;
  const py = s.top;
  const pz = s.z;
  let i = 0;
  let u;
  if (s.wake) u = called(stage, s, dt);
  else {
    // There and back, or round and round, with a stop at every corner.
    const n = path.length - 1;
    const t = (stage.time + (s.offset || 0)) / s.period;
    const leg = s.loop ? path.length : 2 * n;
    const k = ((t % leg) + leg) % leg;
    i = floor(k);
    u = ease(clamp01((k - i - 0.12) / 0.76));
    if (!s.loop && i >= n) {
      i = 2 * n - i - 1;
      u = 1 - u;
    }
  }
  const a = path[i];
  const b = path[(i + 1) % path.length];
  s.x = mix(a.x, b.x, u);
  s.top = mix(a.top, b.top, u);
  s.z = mix(a.z, b.z, u);
  s.vx = (s.x - px) / dt;
  s.vy = (s.top - py) / dt;
  s.vz = (s.z - pz) / dt;
}
