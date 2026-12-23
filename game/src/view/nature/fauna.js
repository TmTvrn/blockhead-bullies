// Animals, up in the air and down in the grass, all in one mesh. They are here
// to be startled, to come back, and to be glad when somebody is free.
import * as T from 'three';
import { dice, wrapAngle } from '../../core/math.js';
import { floorAt } from '../../game/course/solids.js';
import { Soup } from '../../actors/natives/soup.js';
import { beast } from '../../actors/natives/beasts.js';
import { clearing, inside } from './garden.js';
import { Sight } from './sight.js';

const { PI, sin, cos, min, max, abs, hypot, atan2, floor } = Math;
const FAR = { drift: 72, loll: 55, eek: 38 };
const FLOCK = 13;

// Somewhere to live for each of them.
function settle(course) {
  const list = [];
  const free = clearing(course);
  const roll = dice(77 * 7919 + 13);
  course.solids.forEach((s, n) => {
    if (s.skin !== 'lawn' || s.path || s.swap !== undefined || s.gx || s.gz) return;
    const wide = Math.sqrt(abs(s.poly.reduce((a, [x, z], i) => a + x * s.poly[(i + 1) % s.poly.length][1] - z * s.poly[(i + 1) % s.poly.length][0], 0)) / 2);
    const find = (room, back) => {
      for (let k = 0; k < 14; k++) {
        const a = roll() * 2 * PI;
        const r = wide * 0.5 * roll() ** 0.5;
        const x = s.x + r * sin(a);
        const z = s.z + r * cos(a) - back * wide * 0.2;
        if (inside(s, x + room, z) && inside(s, x - room, z) && inside(s, x, z + room) && inside(s, x, z - room) && free(x, s.top, z, room, s)) return { x, y: s.top, z };
      }
      return null;
    };
    if (wide > 9 && n % 2 === 0) {
      const at = find(1.6, 1);
      if (at) list.push({ kind: 'loll', ...at, yaw: 1.3 + roll() });
    }
    if (wide > 6) for (let i = 0, k = 1 + floor(roll() * 2.6); i < k; i++) {
      const at = find(0.5, 0);
      if (at) list.push({ kind: 'eek', ...at, yaw: roll() * 6 });
    }
  });
  // Jellies keep to the sides, where there is nothing to stand on.
  const way = course.route?.length ? course.route : (course.roam?.zones || []);
  let since = 30;
  way.forEach((p, i) => {
    const q = way[max(0, i - 1)];
    since += hypot(p.x - q.x, p.z - q.z);
    if (since < 34) return;
    since = 0;
    for (const side of [-1, 1]) {
      const x = p.x + side * (13 + 15 * roll());
      const z = p.z - 14 - 12 * roll();
      const y = (p.y || 0) - 3 + 7 * roll();
      if (!course.solids.some((s) => hypot(s.x - x, s.z - z) < 11 && s.top > y - 6 && s.top - s.depth < y + 3)) list.push({ kind: 'drift', x, y, z, yaw: roll() * 6, size: 1 + 0.9 * roll() });
    }
  });
  return list.map((o, i) => ({ ...o, home: { x: o.x, y: o.y, z: o.z }, phase: i * 1.71 % 6.28, size: o.size || 1 }));
}

export function makeFauna({ course, reduce }) {
  const root = new T.Group();
  const list = settle(course);
  const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  // Jellies hang over the drop and have nothing to throw a shadow on.
  const soup = new Soup(5000, paint);
  const air = new Soup(5000, paint);
  soup.mesh.name = air.mesh.name = 'fauna';
  soup.mesh.castShadow = true;
  root.add(soup.mesh, air.mesh);
  const sight = new Sight();
  const flock = Array.from({ length: FLOCK }, (_, i) => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, i }));
  const lead = { x: 0, y: 0, z: 0, fear: 0, joy: 0, to: null };
  const m = new T.Matrix4();
  const n = new T.Matrix4();
  const at = new T.Vector3();
  const size = new T.Vector3();
  const quat = new T.Quaternion();
  const turn = new T.Euler();
  const under = {};
  const place = (o, x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => o.compose(at.set(x, y, z), quat.setFromEuler(turn.set(rx, ry, rz, 'YXZ')), size.set(sx, sy, sz));

  // They go on living out of the picture, but nobody paints them there.
  const draw = (to, kind, how) => {
    const e = how.elements;
    if (sight.sees(e[12], e[13], e[14], 4)) to.add(beast(kind), how);
  };
  const bully = (stage, x, y, z, r) => stage.foes.some((f) => !f.dead && !f.doomed && !f.sleep && abs(f.y - y) < 5 && hypot(f.x - x, f.z - z) < r);
  const turnTo = (o, yaw, k, dt) => {
    o.yaw += wrapAngle(yaw - o.yaw) * min(1, k * dt);
  };

  const live = {
    drift(o, stage, t, dt) {
      o.glad = max(0, o.glad - dt * 0.4);
      o.beat += dt * (1.5 + 3 * o.glad);
      const p = sin(o.beat);
      const y = o.home.y + 1.1 * sin(t * 0.31 + o.phase) + 0.3 * p + 2 * o.glad;
      const x = o.home.x + 1.6 * sin(t * 0.17 + o.phase);
      const s = o.size;
      const tilt = reduce ? 0 : 0.1 * sin(t * 0.6 + o.phase);
      place(m, x, y, o.home.z, tilt, o.yaw + t * 0.1, tilt * 0.7, s * (1 + 0.1 * p), s * (1 - 0.13 * p), s * (1 + 0.1 * p));
      draw(air, 'bell', m);
      place(m, x, y + 0.05, o.home.z, tilt * 1.8 + 0.1 * sin(o.beat - 1), o.yaw + t * 0.1, tilt, s, s * (1 + 0.16 * sin(o.beat - 0.8)), s);
      draw(air, 'arms', m);
    },
    loll(o, stage, t, dt) {
      const h = stage.hero;
      const d = hypot(h.x - o.x, h.z - o.z);
      const scared = bully(stage, o.x, o.y, o.z, 9);
      o.shut += ((scared ? 1 : 0) - o.shut) * min(1, dt * (scared ? 14 : 1.6));
      const look = d < 5 && !scared;
      if (look) turnTo(o, atan2(h.x - o.x, h.z - o.z), 1.6, dt);
      else if (!scared) {
        // Grazes in a circle and never notices.
        o.yaw += 0.22 * dt;
        o.x += sin(o.yaw) * 0.25 * dt;
        o.z += cos(o.yaw) * 0.25 * dt;
      }
      o.hop = max(0, o.hop - dt * 1.6);
      const w = sin(t * 2.2 + o.phase);
      const q = 1 - 0.42 * o.shut;
      const shake = o.shut > 0.5 ? 0.02 * sin(t * 44) : 0;
      place(m, o.x + shake, o.y + 0.9 * sin(PI * o.hop), o.z, look ? -0.06 : 0.03 * w, o.yaw, 0.03 * sin(t * 1.1 + o.phase), 1 + 0.12 * o.shut, q * (1 + 0.03 * w), (1 - 0.22 * o.shut) * (1 - 0.04 * w));
      draw(soup, 'loll', m);
    },
    eek(o, stage, t, dt) {
      const h = stage.hero;
      const { home } = o;
      const dx = o.x - h.x;
      const dz = o.z - h.z;
      const d = hypot(dx, dz);
      const near = abs(h.y - o.y) < 3;
      const scared = bully(stage, home.x, o.y, home.z, 8);
      o.age += dt;
      // Brave once somebody near him has been freed.
      const friend = o.brave && !scared;
      let go = 0;
      if (o.mode === 'sit') {
        if (scared) o.mode = 'hide';
        else if (friend && near && d > 2.4 && d < 9) {
          go = 3.4;
          turnTo(o, atan2(-dx, -dz), 12, dt);
        } else if (!friend && near && d < 2.6) {
          o.mode = 'run';
          o.age = 0;
          o.yaw = atan2(dx, dz) + (o.phase - 3) * 0.2;
        } else if (d < 7) turnTo(o, atan2(-dx, -dz), 5, dt);
        else if (hypot(home.x - o.x, home.z - o.z) > 0.6) {
          go = 1.6;
          turnTo(o, atan2(home.x - o.x, home.z - o.z), 8, dt);
        }
      } else if (o.mode === 'run') {
        go = 6;
        if (o.age > 0.7) {
          o.mode = 'hide';
          o.age = 0;
        }
      } else if (o.age > 1.8 && !scared && (d > 3.4 || friend)) o.mode = 'sit';
      if (go) {
        const x = o.x + sin(o.yaw) * go * dt;
        const z = o.z + cos(o.yaw) * go * dt;
        // Looks before he leaps, which is more than most.
        if (floorAt(stage.solids, x + sin(o.yaw) * 0.4, z + cos(o.yaw) * 0.4, o.y + 0.4, 0, 0.1, under) && abs(under.y - o.y) < 0.5) {
          o.x = x;
          o.z = z;
        } else {
          o.yaw += PI * 0.7;
          if (o.mode === 'run') o.mode = 'hide';
        }
      }
      const down = o.mode === 'hide' ? 0.62 : 0;
      o.low += (down - o.low) * min(1, dt * (down ? 16 : 3));
      o.hop = max(0, o.hop - dt * 1.4);
      const step = go ? abs(sin(t * 13 + o.phase)) * 0.26 : 0.02 * sin(t * 3 + o.phase);
      const shake = o.mode === 'hide' ? 0.014 * sin(t * 50 + o.phase) : 0;
      const q = 1 - o.low + (go ? step * 0.5 : 0);
      place(m, o.x + shake, o.y + max(0, step) + 1.1 * abs(sin(PI * 2 * o.hop)), o.z, 0, o.yaw, 0.1 * sin(t * 13 + o.phase) * (go ? 1 : 0), 1.1 * (1 + 0.4 * o.low), 1.1 * q, 1.1 * (1 + 0.4 * o.low));
      draw(soup, 'eek', m);
    },
  };

  function fly(stage, eye, t, dt) {
    const h = stage.hero;
    lead.fear = max(0, lead.fear - dt);
    lead.joy = max(0, lead.joy - dt);
    // They wheel over the drop ahead of him, or round whoever is free.
    const a = t * (lead.joy ? 1.9 : 0.34);
    const c = lead.joy ? lead.to : h;
    const r = lead.joy ? 4.5 : 21;
    lead.x = c.x + r * 1.25 * sin(a);
    lead.y = c.y + (lead.joy ? 3 + sin(a * 2) : 1.5 + 3 * sin(a * 1.7));
    lead.z = c.z + (lead.joy ? 0 : -14) + r * 0.7 * sin(a * 2 + 0.6);
    const step = min(dt, 0.04);
    for (const f of flock) {
      const k = f.i * 2.4;
      const w = lead.joy ? 0.9 : 1 + lead.fear * 3;
      const back = 0.9 * (f.i % 5) * w;
      const goal = [lead.x + w * 1.5 * sin(k) - back * cos(a), lead.y + w * 0.8 * sin(k * 1.7 + t), lead.z + w * 1.5 * cos(k)];
      if (hypot(f.x - lead.x, f.z - lead.z) > 70) [f.x, f.y, f.z] = goal;
      f.vx += ((goal[0] - f.x) * 9 - 4.4 * f.vx) * step;
      f.vy += ((goal[1] - f.y) * 9 - 4.4 * f.vy) * step;
      f.vz += ((goal[2] - f.z) * 9 - 4.4 * f.vz) * step;
      f.x += f.vx * step;
      f.y += f.vy * step;
      f.z += f.vz * step;
      // Lovely, but not in anybody's face.
      if (hypot(f.x - eye.x, f.y - eye.y, f.z - eye.z) < 7) continue;
      const flap = sin(t * (9 + f.i % 3) + k) * 0.75 + 0.15;
      place(m, f.x, f.y, f.z, max(-0.7, min(0.7, -f.vy * 0.09)), atan2(f.vx, f.vz), max(-0.6, min(0.6, -0.05 * f.vx)), 0.85);
      draw(soup, 'flit', m);
      for (const s of [-1, 1]) draw(soup, 'wing', place(n, 0, 0, 0, 0, 0, s * flap, s, 1, 1).premultiply(m));
    }
  }

  return {
    root,
    bind(stage) {
      const h = stage.hero;
      Object.assign(lead, { fear: 0, joy: 0, to: null });
      for (const f of flock) Object.assign(f, { x: h.x, y: h.y + 200, z: h.z + 99, vx: 0, vy: 0, vz: 0 });
      for (const o of list) Object.assign(o, { ...o.home, shut: 0, hop: 0, low: 0, age: 9, mode: 'sit', brave: false, glad: 0, beat: o.phase });
    },
    update() {},
    frame(camera, stage, t, dt) {
      const { x, y, z } = camera.position;
      sight.look(camera);
      soup.begin();
      air.begin();
      for (const o of list) if (hypot(o.x - x, o.y - y, o.z - z) < FAR[o.kind]) live[o.kind](o, stage, t, dt);
      if (list.length) fly(stage, camera.position, t, dt);
      soup.end();
      air.end();
    },
    event(e) {
      if (e.type === 'humFree') {
        lead.joy = 4;
        lead.to = { x: e.x, y: e.y, z: e.z };
        for (const o of list) if (hypot(o.x - e.x, o.z - e.z) < 26) Object.assign(o, { brave: true, hop: 1, glad: 1 });
      } else if (e.type === 'slam' || e.type === 'boom') {
        lead.fear = 1;
        for (const o of list) if (o.kind === 'eek' && hypot(o.x - e.x, o.z - e.z) < 9) Object.assign(o, { mode: 'hide', age: 0 });
      }
    },
  };
}
