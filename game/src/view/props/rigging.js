// Pictures for what Pip borrows from their building site: hooks and running
// cables. Dark iron and red steel are theirs. Where his hands go it is round,
// white and pink.
import * as T from 'three';
import { pink, ink, ivory, primer as P, valley } from '../../core/palette.js';
import { Forge } from '../works/forge.js';
import { hook as hookShape, links, rope } from '../works/iron.js';
import { ironPaint } from '../works/ironPaint.js';

const { sin, cos, exp, hypot, min, max, ceil, atan2, PI } = Math;
const HOOK = 1.15;
const LIFT = 8;

const shape = (build) => {
  const f = new Forge(256);
  build(f);
  return f.geometry();
};
const mesh = (geo, mat, cast = true) => {
  const m = new T.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
};

// `ctx.rigs` knows how high the crane is that it hangs from (see works.js).
export function hookView(data, ctx) {
  const root = new T.Group();
  const top = ctx.rigs?.get(data) ?? 9;
  const steel = ironPaint();
  const swing = new T.Group();
  swing.position.y = top;
  const chain = mesh(shape((f) => {
    if (top > 12) for (const k of [-0.2, 0.2]) rope(f, [k, -top + 12, 0], [k, 0, 0], 0.1);
    links(f, [0, -top + 2.6 * HOOK, 0], [0, min(0, -top + 12), 0], 0.62);
  }), steel);
  const block = mesh(shape((f) => hookShape(f, 0, 1.2 * HOOK, 0, HOOK, 0, { grip: true })), steel);
  block.position.y = -top;
  swing.add(chain, block);
  root.add(swing);
  let up = data.after ? LIFT : 0;
  let nod = 0;
  return {
    root,
    far: 90,
    update(thing, t, dt, stage) {
      const { hold } = thing;
      const h = stage.hero;
      root.position.set(thing.x, thing.y, thing.z);
      // Nothing may fill the lens as it goes by.
      const { eye } = ctx;
      const gap = hypot(eye.x - thing.x, eye.z - thing.z);
      swing.visible = gap > 3.4;
      const mine = h.state === 'swing' && h.swing.hook === hold;
      const yaw = mine ? atan2(h.swing.dx, h.swing.dz) : root.rotation.y;
      root.rotation.y = yaw;
      nod += ((mine ? -h.swing.a * 0.55 : 0) - nod) * min(1, dt * 18);
      block.rotation.x = nod;
      const age = thing.age ?? 9;
      const still = ctx.reduce ? 0.3 : 1;
      swing.rotation.x = mine ? 0 : still * (0.012 * sin(t * 1.1 + data.x) + 0.1 * exp(-1.3 * age) * sin(age * 4.4));
      up += ((hold.off && data.after ? LIFT : 0) - up) * min(1, dt * 2.6);
      swing.position.y = top + up;
    },
  };
}

const STEP = 3;
const RIM = 0.95;

export function cableView(data, ctx) {
  const root = new T.Group();
  const coat = ironPaint();
  const bead = shape((f) => {
    f.drum(ivory, 0, 0, -0.24, 0.17, 0.2, 0.2, 10, ivory, 'z');
    f.drum(pink, 0, 0, 0, 0.23, 0.23, 0.3, 10, pink, 'z');
    f.drum(ivory, 0, 0, 0.24, 0.2, 0.17, 0.2, 10, ivory, 'z');
  });
  const wheel = shape((f) => {
    f.drum(ink, 0, 0, 0, RIM * 0.9, RIM * 0.9, 0.2, 12, P.redDeep, 'x');
    for (const k of [-1, 1]) f.drum(P.red, k * 0.16, 0, 0, RIM, RIM, 0.12, 12, P.red, 'x');
    for (let i = 0; i < 3; i++) f.push(0, 0, 0, 0, (i * PI) / 3).box(P.amber, 0, 0, 0, 0.5, RIM * 1.7, 0.2).pop();
    f.drum(ink, 0, 0, 0, 0.24, 0.24, 0.62, 6, ink, 'x');
  });
  const blade = shape((f) => {
    f.drum(P.amber, 0, 0, 0, 0.62, 0.62, 0.1, 12, P.amber, 'z');
    for (let i = 0; i < 8; i++) f.push(0, 0, 0, 0, 0, (i * PI) / 4).paper(ink, [[0.5, -0.2], [0.98, 0.1], [0.56, 0.24]], -0.05, 0.1).pop();
    f.drum(P.red, 0, 0, 0, 0.22, 0.22, 0.3, 6, P.red, 'z');
  });
  let beads = null;
  let wheels = [];
  let saws = [];
  const spot = {};
  const m4 = new T.Matrix4();
  const e = new T.Euler(0, 0, 0, 'YXZ');
  const q = new T.Quaternion();
  const at = new T.Vector3();
  const one = new T.Vector3(1, 1, 1);

  function build(line) {
    const p = line.points.map((o) => [o.x - data.x, o.y - data.y, o.z - data.z]);
    root.add(mesh(shape((f) => {
      const n = ceil((p.length - 1) / 2);
      for (let i = 0; i < n; i++) f.beam(P.iron, p[i * 2], p[min(p.length - 1, i * 2 + 2)], 0.15, 0.15, P.ironLight, undefined, false);
    }), coat, false));
    beads = new T.InstancedMesh(bead, coat, ceil(line.length / STEP));
    beads.frustumCulled = false;
    root.add(beads);
    const ends = [line.at(0, {}), line.at(line.length, {})];
    wheels = ends.map((o) => {
      const w = mesh(wheel, coat);
      w.position.set(o.x - data.x, o.y - data.y - RIM + 0.05, o.z - data.z);
      w.rotation.set(0, atan2(o.dx, o.dz), 0, 'YXZ');
      root.add(w);
      return w;
    });
    saws = line.saws.map((o) => {
      const w = mesh(blade, coat);
      w.position.set(o.x - data.x, o.y - data.y + 0.1, o.z - data.z);
      w.rotation.y = atan2(o.dx, o.dz) + PI / 2;
      root.add(w);
      return w;
    });
    if (data.lamp) {
      const s = line.at(0, {});
      const lamp = mesh(shape((f) => {
        f.box(ink, 0, 0.9, 0, 0.5, 0.8, 0.5);
        f.drum(valley.lime, 0, 1.55, 0, 0.42, 0.3, 0.55, 10);
      }), new T.MeshLambertMaterial({ vertexColors: true, emissive: valley.lime, emissiveIntensity: 0.25 }));
      lamp.position.set(s.x - data.x, s.y - data.y, s.z - data.z);
      root.add(lamp);
    }
  }

  return {
    root,
    bind(line) {
      // The points are where they are, whichever way the piece was turned.
      root.rotation.y = 0;
      if (!beads) build(line);
    },
    update(line, t, dt, stage) {
      const h = stage.hero;
      line.near(h.x, h.y, h.z, spot);
      root.visible = spot.d < 120;
      if (!root.visible) return;
      const speed = line.speed ?? 16;
      // At full speed the beads would flicker. A quarter of it still says which way.
      const run = (h.state === 'cable' && h.line?.cable === line ? 1 : 0.28) * speed;
      line.run = ((line.run || 0) + run * dt) % STEP;
      let n = 0;
      for (let s = line.run; s < line.length && n < beads.instanceMatrix.count; s += STEP) {
        line.at(s, spot);
        e.set(-atan2(spot.dy, hypot(spot.dx, spot.dz)), atan2(spot.dx, spot.dz), 0);
        beads.setMatrixAt(n++, m4.compose(at.set(spot.x - data.x, spot.y - data.y, spot.z - data.z), q.setFromEuler(e), one));
      }
      beads.count = n;
      beads.instanceMatrix.needsUpdate = true;
      for (const w of wheels) w.rotation.x += (run / RIM) * dt;
      for (const w of saws) w.rotation.z += (ctx.reduce ? 4 : 16) * dt;
    },
  };
}

// Where a cable begins and ends there is a post for the wheel. `foot` finds
// what it stands on.
export function post(f, [x, y, z], yaw, foot, k = 1) {
  const s = sin(yaw);
  const c = cos(yaw);
  const side = 0.85 * k;
  const bx = x + c * side;
  const bz = z - s * side;
  const low = max(foot, y - 34);
  f.truss(P.iron, [bx, low, bz], [bx, y + 0.6, bz], 0.8, { bar: 0.13, bay: 1.4, top: P.ironLight });
  f.box(P.blue, bx, y - RIM + 0.05, bz, 0.9, 1.1, 1.3, undefined, yaw);
  f.beam(ink, [bx, y - RIM + 0.05, bz], [x - c * side * 0.4, y - RIM + 0.05, z + s * side * 0.4], 0.3);
  f.box(P.red, bx, y + 0.85, bz, 1.3, 0.5, 1.3, undefined, yaw);
  if (y - foot < 14) f.hazard([bx - 0.8, foot + 0.15, bz], [bx + 0.8, foot + 0.15, bz], 1.6, 0.3, { pitch: 0.5 });
}

// Where the line comes in from the south he lands right behind it. There the
// machine hangs below the edge and only a thin arm reaches over to the wheel.
export function lowPost(f, [x, y, z], [px, pz], yaw, foot) {
  const low = max(foot, y - 34);
  const m = y - 5.4;
  const hub = y - RIM + 0.05;
  const s = sin(yaw) * 0.4;
  const c = cos(yaw) * 0.4;
  f.truss(P.iron, [px, low, pz], [px, m, pz], 0.8, { bar: 0.13, bay: 1.4, top: P.ironLight });
  f.box(P.blue, px, m, pz, 0.9, 1.1, 1.3, undefined, yaw);
  f.box(P.red, px, m + 0.7, pz, 1.2, 0.4, 1.2, undefined, yaw);
  f.beam(ink, [px, m + 0.8, pz], [px, hub, pz], 0.2);
  f.beam(ink, [px, hub, pz], [x + c, hub, z - s], 0.2);
  f.beam(ink, [x + c, hub, z - s], [x - c, hub, z + s], 0.2);
}
