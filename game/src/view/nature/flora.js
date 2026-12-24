// Everything that grows. It leans away from Pip, shuts when a bully comes near
// and opens again in a ring that runs outward from every Hum he frees.
import * as T from 'three';
import { dice } from '../../core/math.js';
import { floorAt } from '../../game/course/solids.js';
import { PLANTS, piece, tintOf } from '../../actors/natives/plants.js';
import { sow } from './garden.js';
import { HALF, decide, grow, push } from './growth.js';
import { Sight } from './sight.js';

const { PI, sin, cos, min, max, hypot, floor, abs, atan2 } = Math;
// The ring: first flower, last flower, how far it runs. The sound knows these.
const RING = { first: 0.16, last: 1.3, far: 10.5, wide: 34 };
const CARPET = 420;

// Every plant, sown with the place or grown for a Hum, is made here with the same
// fields in the same order. Then the engine knows one shape of plant, and reads
// its numbers without copying each one first, many thousand times a frame.
const sprout = (kind, x, y, z, s, yaw, k) => ({ kind, x, y, z, s, yaw, k, plan: PLANTS[kind], open: HALF, speed: 0, want: HALF, woken: false, wake: -1, bx: 0, bz: 0, vx: 0, vz: 0, phase: 0 });

export function makeFlora({ course, shade, reduce }) {
  const root = new T.Group();
  const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const plants = sow(course).map((o) => Object.assign(sprout(o.kind, o.x, o.y, o.z, o.s, o.yaw, o.k), { phase: (o.x * 1.7 + o.z * 2.3) % 6.3 }));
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

  const sight = new Sight();
  const base = new T.Matrix4();
  const m = new T.Matrix4();
  const fold = new T.Matrix4();
  const step = new T.Matrix4();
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
          fold.makeRotationZ(o.turn).multiply(step.makeTranslation(0, 0.3, 0.02)).multiply(step.makeRotationX(-PI / 2 - o.fold));
          m.multiply(fold);
        }
        m.premultiply(base);
        mesh.setMatrixAt(mesh.count, m);
        if (part.tint) mesh.setColorAt(mesh.count, tint.setHex(tintOf(part.tint, p.k + (part.kind === 'plate' ? i : 0))));
        mesh.count++;
      }
    }
  }

  // ---- The reward ---------------------------------------------------------------

  const under = {};
  function plant(stage, x, y, z, s, k, wake) {
    const f = floorAt(stage.solids, x, z, y + 0.6, -0.25, 0.1, under);
    if (!f || f.y < y - 3.5 || f.solid.vx || f.solid.vz || f.solid.path || f.solid.skin === 'none') return;
    const p = carpet[laid % CARPET] ||= sprout('bloom', 0, 0, 0, 1, 0, 0);
    laid++;
    Object.assign(p, { x, y: f.y, z, s, k, yaw: k * 1.3, wake, want: wake < 0 ? 1 : 0, open: wake < 0 ? 1 : 0, speed: 0, woken: true, bx: 0, bz: 0, vx: 0, vz: 0, phase: k });
  }

  function open(stage, x, y, z, power, now) {
    if (!meshes.bloom) return;
    const roll = dice((floor(abs(x) * 7 + abs(z) * 3) + 1) * 7919 + 13);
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
      sight.look(camera);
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
        if (!sight.sees(p.x, p.y + plan.size * s * 0.5, p.z, plan.size * s)) continue;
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
