// Everything that grows. It leans away from Pip, shuts when a bully comes near
// and opens again in a ring that runs outward from every Hum he frees.
import * as T from 'three';
import { floorAt } from '../../game/course/solids.js';
import { PLANTS, piece, tintOf } from '../../actors/natives/plants.js';

const { PI, sin, cos, min, max, hypot, floor, abs, atan2 } = Math;
// A bully this close shuts everything.
const FEAR = 8.5;
const HALF = 0.62;
// The ring: first flower, last flower, how far it runs. The sound knows these.
const RING = { first: 0.16, last: 1.3, far: 10.5, wide: 34 };
const CARPET = 420;
const HARD = new Set(['stone', 'red', 'blue', 'gold']);
const FROM = { blossom: 'bowl', cone: 'dingle', flowers: 'gawp', bush: 'shyfan', tree: 'tree', stump: 'puff', rock: 'button' };

export const dice = (seed) => {
  let a = seed * 7919 + 13 | 0;
  return () => {
    a = a + 0x6d2b79f5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};

export const inside = (s, x, z) => {
  for (let i = 0; i < s.poly.length; i++) {
    const [ax, az] = s.poly[i];
    const [bx, bz] = s.poly[(i + 1) % s.poly.length];
    if ((x - s.x - ax) * (bz - az) - (z - s.z - az) * (bx - ax) > 0) return false;
  }
  return true;
};

// Where nothing may grow: under other ground, on the way, round anything Pip uses.
export function clearing(course) {
  const spots = [];
  const mark = (list, r) => {
    for (const o of list || []) spots.push([o.x, o.y ?? 0, o.z, r]);
  };
  for (const k of ['springs', 'bells', 'crates', 'signs', 'drawers', 'yarns', 'gates', 'walls']) mark(course[k], 1.5);
  mark(course.mallets, 4.2);
  mark(course.hums, 1.5);
  mark(course.scenes, 4.4);
  mark(course.things, 1.4);
  mark(course.decor, 1);
  mark([course.start], 2.4);
  const way = course.route || [];
  return (x, y, z, r, own) => {
    for (const [a, b, c, d] of spots) if (abs(b - y) < 4 && hypot(a - x, c - z) < d + r) return false;
    if (r > 0.45) for (let i = 1; i < way.length; i++) {
      const p = way[i - 1];
      const q = way[i];
      const dx = q.x - p.x;
      const dz = q.z - p.z;
      const u = max(0, min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1)));
      if (abs(p.y + (q.y - p.y) * u - y) < 5 && hypot(p.x + dx * u - x, p.z + dz * u - z) < 2.1 + r) return false;
    }
    return !course.solids.some((s) => s !== own && s.top > y + 0.05 && s.top - s.depth < y + 3 && hypot(s.x - x, s.z - z) < 40 && inside(s, x, z));
  };
}

// Where the ground is hard, something grows in the cracks all the same. In a
// town somebody even waters it.
function weeds(course, s, roll, free, add) {
  const { poly, top } = s;
  let next = 1 + 3 * roll();
  let pot = 3 * roll();
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[(i + 1) % poly.length];
    const l = hypot(bx - ax, bz - az);
    const nx = (bz - az) / l;
    const nz = (ax - bx) / l;
    for (; next < l; next += 1.4 + 4.6 * roll()) {
      const put = (deep, room) => {
        const x = s.x + ax + (bx - ax) * next / l - nx * deep;
        const z = s.z + az + (bz - az) * next / l - nz * deep;
        return free(x, top, z, room, s) ? [x, z] : null;
      };
      const soft = roll() < 0.6;
      const spot = put(soft ? 0.32 : 0.4, 0.1);
      if (spot) add(soft ? 'moss' : 'tuft', spot[0], top, spot[1], 0.9 + 0.6 * roll(), soft ? atan2(nx, nz) : roll() * 6.3, floor(roll() * 9));
      pot -= 1;
      if (!course.dawn || pot > 0 || nz > 0.4) continue;
      const home = put(1.15, 0.7);
      if (!home || !inside(s, ...home)) continue;
      add('tyre', home[0], top, home[1], 1, roll() * 6, 0);
      add(['gawp', 'shyfan', 'gawp', 'puff'][floor(roll() * 4)], home[0], top + 0.22, home[1], 0.85 + 0.2 * roll(), roll() * 6, floor(roll() * 9));
      pot = 4 + 5 * roll();
    }
    next -= l;
  }
}

// A garden for every lawn: low things all along the lip, tall ones only at the
// back and the sides, so that nothing ever stands between Pip and the camera.
function sow(course) {
  const list = [];
  const free = clearing(course);
  const add = (kind, x, y, z, s, yaw, k) => list.push({ kind, x, y, z, s, yaw, k });
  for (const d of course.decor || []) if (FROM[d.kind]) add(FROM[d.kind], d.x, d.y, d.z, d.s || 1, d.yaw || 0, list.length);
  course.solids.forEach((s, n) => {
    if (s.path || s.swap !== undefined || s.gx || s.gz || s.role === 'cave') return;
    const roll = dice((s.seed || 0) * 31 + n);
    if (HARD.has(s.skin)) weeds(course, s, roll, free, add);
    if (s.skin !== 'lawn') return;
    const { poly, top } = s;
    let left = 0.4 + roll();
    let tall = 1.6;
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i];
      const [bx, bz] = poly[(i + 1) % poly.length];
      const l = hypot(bx - ax, bz - az);
      const nx = (bz - az) / l;
      const nz = (ax - bx) / l;
      let at = left;
      for (; at < l; at += 0.55 + 1.5 * roll() ** 2) {
        const deep = 0.3 + 0.35 * roll();
        const x = s.x + ax + (bx - ax) * at / l - nx * deep;
        const z = s.z + az + (bz - az) * at / l - nz * deep;
        if (free(x, top, z, 0.1, s)) add(roll() < 0.76 ? 'tuft' : 'button', x, top, z, 0.8 + 0.5 * roll(), roll() * 6.3, floor(roll() * 9));
        tall -= 1;
        // South is where the camera is.
        if (tall > 0 || nz > 0.55 || s.reach === 0) continue;
        const kinds = nz < -0.4 ? ['bowl', 'gawp', 'dingle', 'shyfan', 'puff', 'gawp'] : ['shyfan', 'bowl', 'puff', 'gawp', 'shyfan'];
        const kind = kinds[floor(roll() * kinds.length)];
        const room = kind === 'bowl' ? 0.95 : 0.5;
        const X = x - nx * room;
        const Z = z - nz * room;
        if (!inside(s, X, Z) || !free(X, top, Z, room, s)) continue;
        add(kind, X, top, Z, 0.8 + 0.35 * roll(), roll() * 6.3, floor(roll() * 9));
        // Never one alone.
        const mate = kind === 'shyfan' || kind === 'puff' ? kind : 'shyfan';
        const mx = X + (bx - ax) / l * 1.1;
        const mz = Z + (bz - az) / l * 1.1;
        if (inside(s, mx, mz) && free(mx, top, mz, 0.4, s)) add(mate, mx, top, mz, 0.6 + 0.2 * roll(), roll() * 6.3, floor(roll() * 9));
        tall = 4 + 4 * roll();
      }
      left = at - l;
    }
  });
  return list;
}

export function makeFlora({ course, shade, reduce }) {
  const root = new T.Group();
  const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const plants = sow(course).map((p) => ({ ...p, plan: PLANTS[p.kind], open: HALF, speed: 0, want: HALF, woken: false, wake: -1, bx: 0, bz: 0, vx: 0, vz: 0, phase: (p.x * 1.7 + p.z * 2.3) % 6.3 }));
  const carpet = [];
  let laid = 0;

  // One instanced mesh for every kind of piece in use.
  const need = {};
  const count = (plan, n) => plan.parts.forEach((q) => { need[q.kind] = (need[q.kind] || 0) + q.n * n; });
  for (const p of plants) count(p.plan, 1);
  need.bloom = (course.hums || []).length ? CARPET : 0;
  const meshes = {};
  for (const kind in need) if (need[kind]) {
    const tinted = Object.values(PLANTS).some((p) => p.parts.some((q) => q.kind === kind && q.tint));
    const m = new T.InstancedMesh(piece(kind), paint, min(need[kind], 700));
    m.name = `flora ${kind}`;
    m.frustumCulled = false;
    if (tinted) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3), 3);
    shade(m);
    m.castShadow = !['tuft', 'button', 'moss', 'bloom', 'puff', 'fan', 'pipe', 'bell'].includes(kind);
    m.count = 0;
    meshes[kind] = m;
    root.add(m);
  }

  const view = new T.Frustum();
  const whole = new T.Matrix4();
  const ball = new T.Sphere();
  const base = new T.Matrix4();
  const m = new T.Matrix4();
  const at = new T.Vector3();
  const size = new T.Vector3();
  const quat = new T.Quaternion();
  const lean = new T.Quaternion();
  const turn = new T.Euler();
  const axis = new T.Vector3();
  const tint = new T.Color();
  const o = {};
  let clock = 0;
  let bliss = 0;

  function draw(p, t, stage) {
    const { plan, s } = p;
    const h = stage.hero;
    const sway = reduce ? 0 : 0.035;
    const bx = p.bx + sway * sin(t * 1.5 + p.phase);
    const bz = p.bz + sway * cos(t * 1.27 + p.phase * 1.3);
    const bend = hypot(bx, bz);
    lean.setFromAxisAngle(axis.set(bend ? bz / bend : 1, 0, bend ? -bx / bend : 0), min(1.1, bend));
    base.compose(at.set(p.x, p.y, p.z), lean.multiply(quat.setFromAxisAngle(axis.set(0, 1, 0), p.yaw)), size.set(s, s, s));
    const gaze = atan2(h.x - p.x, h.z - p.z) - p.yaw;
    const nod = max(-0.7, min(0.3, 0.12 - (h.y + 1 - p.y - 1.4 * s) / max(2, hypot(h.x - p.x, h.z - p.z))));
    for (const part of plan.parts) {
      const mesh = meshes[part.kind];
      for (let i = 0; i < part.n; i++) {
        if (mesh.count >= mesh.instanceMatrix.count) return;
        o.x = o.y = o.z = o.rx = o.ry = o.rz = o.turn = o.fold = 0;
        o.s = o.sx = o.sy = o.sz = 1;
        part.set(o, i, p.open, t + p.phase, 0);
        if (part.look) {
          o.rx = nod;
          o.ry = gaze;
        }
        m.compose(at.set(o.x, o.y, o.z), quat.setFromEuler(turn.set(o.rx, o.ry, o.rz, 'YXZ')), size.set(o.sx * o.s, o.sy * o.s, o.sz * o.s));
        if (part.face) {
          // Petals round an eye: turned about his line of sight, folded over it.
          whole.makeRotationZ(o.turn).multiply(m2.makeTranslation(0, 0.3, 0.02)).multiply(m2.makeRotationX(-PI / 2 - o.fold));
          m.multiply(whole);
        }
        m.premultiply(base);
        mesh.setMatrixAt(mesh.count, m);
        if (part.tint) mesh.setColorAt(mesh.count, tint.setHex(tintOf(part.tint, p.k + (part.kind === 'plate' ? i : 0))));
        mesh.count++;
      }
    }
  }
  const m2 = new T.Matrix4();

  // Shut fast, open slowly and a little too far.
  function grow(p, dt) {
    if (p.open === p.want) return;
    if (abs(p.want - p.open) < 0.002 && abs(p.speed) < 0.01) {
      p.open = p.want;
      p.speed = 0;
      return;
    }
    if (p.want < p.open && p.want < 0.3) {
      p.open += (p.want - p.open) * min(1, dt * 19);
      p.speed = 0;
    } else {
      const d = min(dt, 0.04);
      p.speed += ((p.want - p.open) * 95 - 8.5 * p.speed) * d;
      p.open = max(0, p.open + p.speed * d);
    }
  }

  function decide(p, stage) {
    if (p.wake >= 0) return;
    let near = false;
    for (const f of stage.foes) {
      if (f.dead || f.doomed || f.sleep || f.y > p.y + 7 || f.y < p.y - 5) continue;
      if (abs(f.x - p.x) < FEAR && abs(f.z - p.z) < FEAR && hypot(f.x - p.x, f.z - p.z) < FEAR) near = true;
    }
    p.want = near ? 0 : p.woken ? 1 : HALF;
  }

  function push(p, h, dt) {
    const dx = p.x - h.x;
    const dz = p.z - h.z;
    const reach = 1.15 + 0.2 * p.plan.size;
    const near = dx * dx + dz * dz < reach * reach;
    // Nothing pushes it and it has stopped swinging.
    if (!near && abs(p.bx) + abs(p.bz) + abs(p.vx) + abs(p.vz) < 0.002) return;
    const d = hypot(dx, dz);
    let fx = 0;
    let fz = 0;
    if (near && h.y < p.y + p.plan.size && h.y > p.y - 0.6) {
      const k = (1 - d / reach) * 1.5 / (0.6 + 0.35 * p.plan.size);
      fx = dx / (d || 1) * k;
      fz = dz / (d || 1) * k;
    }
    const step = min(dt, 0.04);
    p.vx += ((fx - p.bx) * 170 - 7 * p.vx) * step;
    p.vz += ((fz - p.bz) * 170 - 7 * p.vz) * step;
    p.bx += p.vx * step;
    p.bz += p.vz * step;
  }

  // ---- The reward ---------------------------------------------------------------

  const under = {};
  function plant(stage, x, y, z, s, k, wake) {
    const f = floorAt(stage.solids, x, z, y + 0.6, -0.25, 0.1, under);
    if (!f || f.y < y - 3.5 || f.solid.vx || f.solid.vz || f.solid.path || f.solid.skin === 'none') return;
    const p = carpet[laid % CARPET] ||= { kind: 'bloom', plan: PLANTS.bloom };
    laid++;
    Object.assign(p, { x, y: f.y, z, s, k, yaw: k * 1.3, wake, want: wake < 0 ? 1 : 0, open: wake < 0 ? 1 : 0, speed: 0, woken: true, bx: 0, bz: 0, vx: 0, vz: 0, phase: k });
  }

  function open(stage, x, y, z, power, now) {
    if (!meshes.bloom) return;
    const roll = dice(floor(abs(x) * 7 + abs(z) * 3) + 1);
    const { first, last, far, wide } = RING;
    const when = (d) => (now ? -1 : first + (last - first) * min(1.6, d / far));
    // The ones the sound counts: left, right, left, each farther out.
    const n = 9 + min(5, max(0, power - 1));
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const a = (i % 2 ? 1 : -1) * (0.35 + 2.4 * ((i * 0.38) % 1)) + PI;
      const r = 1.1 + (far * 0.72 - 1.1) * u;
      plant(stage, x + r * sin(a), y, z + r * cos(a), 1.7 + 0.5 * roll(), i % 3, now ? -1 : first + (last - first) * u);
    }
    // And the carpet that fills in behind them.
    for (let r = 0.9; r < far; r += 0.95) {
      const m1 = Math.round(5 + r * 1.5);
      for (let i = 0; i < m1; i++) {
        const a = (i + roll() * 0.7) * 2 * PI / m1 + r;
        const d = r + roll() * 0.7;
        plant(stage, x + d * sin(a), y, z + d * cos(a), (0.62 + 0.6 * roll()) * (1.15 - 0.4 * d / far), floor(roll() * 8), when(d));
      }
    }
    for (const p of plants) {
      const d = hypot(p.x - x, p.z - z);
      if (d > wide || abs(p.y - y) > 12) continue;
      p.woken = true;
      if (!now) p.wake = when(d) + 0.1;
      else p.want = 1;
    }
  }

  return {
    root,
    get plants() {
      return plants;
    },
    bind(stage) {
      laid = 0;
      carpet.length = 0;
      bliss = 0;
      for (const p of plants) Object.assign(p, { open: HALF, want: HALF, speed: 0, woken: false, wake: -1, bx: 0, bz: 0, vx: 0, vz: 0 });
      for (const h of stage.hums.list) if (h.free) open(stage, h.home.x, h.home.y, h.home.z, 1, true);
    },
    update() {},
    frame(camera, stage, t, dt) {
      for (const k in meshes) meshes[k].count = 0;
      view.setFromProjectionMatrix(whole.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      clock += dt;
      const think = clock > 0.12;
      if (think) clock = 0;
      const h = stage.hero;
      const c = camera.position;
      for (const list of [plants, carpet]) for (const p of list) {
        const { plan, s } = p;
        // The ring runs even where nobody looks.
        if (p.wake >= 0) {
          p.wake -= dt;
          if (p.wake < 0) {
            p.want = 1;
            p.speed = max(p.speed, 7);
          } else if (list === carpet) continue;
        }
        const far = (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2;
        if (far > (plan.see * s) ** 2) continue;
        ball.center.set(p.x, p.y + plan.size * s * 0.5, p.z);
        ball.radius = plan.size * s;
        if (!view.intersectsSphere(ball)) continue;
        if (think && list === plants) decide(p, stage);
        if (bliss && p.wake < 0) p.want = 1;
        grow(p, dt);
        push(p, h, dt);
        if (p.open > 0.01) draw(p, t, stage);
      }
      for (const k in meshes) {
        const { count: n, instanceMatrix, instanceColor } = meshes[k];
        meshes[k].visible = n > 0;
        for (const b of [instanceMatrix, instanceColor]) if (b && n) {
          b.clearUpdateRanges();
          b.addUpdateRange(0, n * b.itemSize);
          b.needsUpdate = true;
        }
      }
    },
    event(e, stage) {
      if (e.type === 'humFree') open(stage, e.x, e.y - 0.8, e.z, e.power || 1);
      else if (e.type === 'oomWake') {
        // The whole valley at once.
        bliss = 1;
        for (const p of plants) p.woken = true;
      } else if (e.type === 'slam' || e.type === 'boom' || e.type === 'wave') {
        for (const p of plants) {
          const dx = p.x - e.x;
          const dz = p.z - e.z;
          const d = hypot(dx, dz);
          if (d > 7) continue;
          p.vx += dx / (d || 1) * (7 - d);
          p.vz += dz / (d || 1) * (7 - d);
        }
      }
    },
  };
}
