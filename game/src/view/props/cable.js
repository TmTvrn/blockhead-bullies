// A cable that runs: beads that say which way and how fast, a wheel at either
// end and now and then a saw. The posts are in works/rigs.js.
import * as T from 'three';
import { ink, ivory, pink, primer as P, valley } from '../../core/palette.js';
import { Swarm } from '../works/batch.js';
import { meshOf, shapeOf } from '../works/forge.js';
import { ironPaint } from '../works/ironPaint.js';

const { hypot, min, ceil, atan2, PI } = Math;
const STEP = 3;
const RIM = 0.95;

const beadShape = () => shapeOf((f) => {
  f.drum(ivory, 0, 0, -0.24, 0.17, 0.2, 0.2, 10, ivory, 'z');
  f.drum(pink, 0, 0, 0, 0.23, 0.23, 0.3, 10, pink, 'z');
  f.drum(ivory, 0, 0, 0.24, 0.2, 0.17, 0.2, 10, ivory, 'z');
});
function wheel(f) {
  f.drum(ink, 0, 0, 0, RIM * 0.9, RIM * 0.9, 0.2, 12, P.redDeep, 'x');
  for (const k of [-1, 1]) f.drum(P.red, k * 0.16, 0, 0, RIM, RIM, 0.12, 12, P.red, 'x');
  for (let i = 0; i < 3; i++) f.push(0, 0, 0, 0, (i * PI) / 3).box(P.amber, 0, 0, 0, 0.5, RIM * 1.7, 0.2).pop();
  f.drum(ink, 0, 0, 0, 0.24, 0.24, 0.62, 6, ink, 'x');
}
function blade(f) {
  f.drum(P.amber, 0, 0, 0, 0.62, 0.62, 0.1, 12, P.amber, 'z');
  for (let i = 0; i < 8; i++) f.push(0, 0, 0, 0, 0, (i * PI) / 4).paper(ink, [[0.5, -0.2], [0.98, 0.1], [0.56, 0.24]], -0.05, 0.1).pop();
  f.drum(P.red, 0, 0, 0, 0.22, 0.22, 0.3, 6, P.red, 'z');
}
function lamp(f) {
  f.box(ink, 0, 0.9, 0, 0.5, 0.8, 0.5);
  f.drum(valley.lime, 0, 1.55, 0, 0.42, 0.3, 0.55, 10);
}

export function cableView(data, ctx) {
  const root = new T.Group();
  const coat = ironPaint();
  let beads = null;
  let wheels = [];
  let saws = [];
  const spot = {};

  function put(mesh, o, lift, yaw = 0) {
    mesh.position.set(o.x - data.x, o.y - data.y + lift, o.z - data.z);
    mesh.rotation.set(0, yaw, 0, 'YXZ');
    root.add(mesh);
    return mesh;
  }

  function build(line) {
    const p = line.points.map((o) => [o.x - data.x, o.y - data.y, o.z - data.z]);
    root.add(meshOf((f) => {
      for (let i = 0; i < p.length - 1; i += 2) f.beam(P.iron, p[i], p[min(p.length - 1, i + 2)], 0.15, 0.15, P.ironLight, undefined, false);
    }, coat, { cast: false }));
    beads = new Swarm([beadShape()], ceil(line.length / STEP), ironPaint(), { cast: false, receive: false });
    root.add(beads);
    const ends = [line.at(0, {}), line.at(line.length, {})];
    wheels = ends.map((o) => put(meshOf(wheel, coat), o, 0.05 - RIM, atan2(o.dx, o.dz)));
    saws = line.saws.map((o) => put(meshOf(blade, coat), o, 0.1, atan2(o.dx, o.dz) + PI / 2));
    if (data.lamp) put(meshOf(lamp, new T.MeshLambertMaterial({ vertexColors: true, emissive: valley.lime, emissiveIntensity: 0.25 })), ends[0], 0);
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
      beads.begin();
      for (let s = line.run; s < line.length; s += STEP) {
        line.at(s, spot);
        beads.put(spot.x - data.x, spot.y - data.y, spot.z - data.z, 1, atan2(spot.dx, spot.dz), -atan2(spot.dy, hypot(spot.dx, spot.dz)));
      }
      beads.end();
      for (const w of wheels) w.rotation.x += (run / RIM) * dt;
      for (const w of saws) w.rotation.z += (ctx.reduce ? 4 : 16) * dt;
    },
  };
}
