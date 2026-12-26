// The honest broken place where a tool was: a torn collar, two wires, a bent bracket, a loose screw. Out of sight until burst.toolOff takes the tool, away again with burst.reset().
//   In model.js, once nodes and parts are there:
//     stump(m, { after: 'fuse0', parent: 'lid', at: [x, y, z], turn: [rx, ry, rz], size: 1 }, (b, take) => { torn(b, 0.24); take('black', 'torn fuse'); ... });
//       `after`: the joint of the tool. `parent`: a joint that stays (not one below the tool). Draw around the origin with +y pointing out of him, about as big as what broke off.
//       It has corner shadows of its own, so nothing darkens the healthy bully.
//       turn: facing([1, 0, 0]) for a wound on his left side.
//   weld(me) wires it up by itself; an acting that does not weld calls broken(me) once.
// Measure: Punchy's two bent brackets. One big shape and one small joke, metal and cable only: nothing that drips, nothing that hurts.
import * as T from 'three';
import { Board, at } from '../../bullies-v2/kit/solid.js';
const { sin, cos, PI } = Math,
  V = (...p) => new T.Vector3(...p);
export function broken(me) {
  for (const n of me.nodes ?? []) {
    const own = me.joints[n.name],
      tool = me.joints[n.after];
    if (!n.after || !own || !tool || own.userData.stump) continue;
    // burst.js writes tool.userData.off = true or false: that is the moment.
    let off = !!tool.userData.off;
    const show = () => {
      own.visible = off;
    };
    own.userData.stump = true;
    show();
    Object.defineProperty(tool.userData, 'off', {
      configurable: true,
      enumerable: true,
      get: () => off,
      set: (v) => {
        off = !!v;
        for (const f of tool.userData.watch) f();
      },
    });
    (tool.userData.watch ??= []).push(show);
  }
}
export function stump(m, { after, parent, at: p, turn, name = 'stump ' + after }, draw) {
  // The turn goes into the shape, not into the joint: many a pose() sets every joint of his straight first.
  const b = new Board(),
    R = turn && new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn));
  m.nodes.push({ name, parent, at: p, shade: name, after });
  draw(b, (kind, label) => {
    const part = b.take(name, kind, label);
    if (R) part.geometry.applyMatrix4(R);
    m.parts.push(part);
  });
}
// Turn of a stump: its +y points `out`, its +z `down`, x runs along the wound.
export function facing(o, down = [0, -1, 0]) {
  const y = V(...o).normalize(),
    x = y
      .clone()
      .cross(V(...down))
      .normalize(),
    e = new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  return [e.x, e.y, e.z];
}
const dice = (i, s = 0) => {
  const x = sin(i * 127.1 + s * 311.7) * 43758.5;
  return x - Math.floor(x);
};
// A tube of radius r torn off: teeth of uneven height all around, some bent out. `high`: the tallest. `wide`: how far the worst one leans.
export function torn(b, r, { high = r * 1.3, n = 9, thick = r * 0.16, wide = 0.5, seed = 1, y = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    const h = high * (0.35 + 0.65 * dice(i, seed)),
      lean = wide * dice(i, seed + 5) ** 2,
      w = (r * PI) / n,
      tip = w * (0.15 + 0.3 * dice(i, seed + 2)),
      side = w * (dice(i, seed + 3) - 0.5) * 0.9;
    b.block(
      [
        [-w, 0],
        [w, 0],
        [side - tip, 1],
        [side + tip, 1],
      ].flatMap(([x, u]) =>
        [0, 1].map((o) => [x * (o || u ? 1 : 0.86), u * h * cos(lean), r - thick * (1 - o) + u * h * sin(lean)]),
      ),
      { bevel: thick * 0.22, at: at(0, y, 0, 0, (i / n) * PI * 2, 0) },
    );
  }
}
// A cable that was ripped: three points or more, and a tuft of bare strands to be taken as brass with strands().
export const cable = (b, points, r = 0.05) => b.hose(points, r, 8, { steps: 8 });
export function strands(b, points, r = 0.05, { n = 4, long = r * 3.2 } = {}) {
  const e = V(...points.at(-1)),
    d = e
      .clone()
      .sub(V(...points.at(-2)))
      .normalize(),
    u = V(0.3, 0.9, 0.2).cross(d).normalize(),
    w = u.clone().cross(d);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + 0.4,
      o = u.clone().multiplyScalar(cos(a)).addScaledVector(w, sin(a)),
      p = (k, s) =>
        e
          .clone()
          .addScaledVector(d, long * k)
          .addScaledVector(o, r * s)
          .toArray();
    b.hose([p(-0.25, 0.4), p(0.4, 0.6), p(0.75 + 0.35 * dice(i, 3), 1.6)], r * 0.32, 5, { steps: 4 });
  }
}
// A coil spring that jumped out: from the wound upwards, then it hangs over to one side.
export function spring(b, { r = 0.17, high = 0.8, turns = 5, wire = 0.035, lean = 0.5, y = 0 } = {}) {
  const n = turns * 8,
    l = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      a = u * turns * PI * 2,
      k = lean * u * u * 1.6;
    l.push([cos(a) * r + sin(k) * high * u * 0.7, y + high * u * cos(k * 0.7) - cos(a) * r * sin(k) * 0.8, sin(a) * r]);
  }
  b.hose(l, wire, 6, { steps: n });
}
// One link of a chain, long along y, middle at `m`. `open` 0..1: how far its lower end has been pulled apart.
export function chainLink(b, m, r = 0.16, long = 0.12, wire = 0.05, open = 0) {
  const l = [],
    n = 14;
  for (let i = 0; i <= n; i++) {
    const a = -PI / 2 + open * 0.9 + (i / n) * (PI * 2 - open * 1.1),
      k = open && i < 3 ? (3 - i) * 0.09 * open : 0;
    l.push([cos(a) * r + k, sin(a) * r + (sin(a) > 0 ? long : -long), k * 0.6]);
  }
  if (!open) l[n] = l[0].slice();
  b.hose(
    l.map((p) =>
      V(...p)
        .applyMatrix4(m)
        .toArray(),
    ),
    wire,
    7,
    { steps: 20 },
  );
}
// A flat bar of sheet metal, bent where you say: points [y, z] of its middle line from the foot to the free end. The free end is torn.
export function strap(b, line, w = 0.3, t = 0.06, { x = 0, tear = 0.12 } = {}) {
  const N = line.map((_, i) => {
    const a = line[Math.max(0, i - 1)],
      c = line[Math.min(line.length - 1, i + 1)],
      l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
  });
  for (let i = 0; i < line.length - 1; i++) {
    const end = i === line.length - 2;
    b.block(
      [i, i + 1].flatMap((k) =>
        [-1, 1].flatMap((s) =>
          [-1, 1].map((q) => {
            const more = end && k === i + 1 ? tear * (s > 0 ? 1 : -0.6) : 0,
              d = [line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]],
              l = Math.hypot(...d);
            return [
              x + (s * w) / 2,
              line[k][0] + (N[k][0] * q * t) / 2 + (d[0] / l) * more,
              line[k][1] + (N[k][1] * q * t) / 2 + (d[1] / l) * more,
            ];
          }),
        ),
      ),
      { bevel: t * 0.25 },
    );
  }
}
// A screw that came halfway out and hangs askew. `m`: where it sits, +y out.
export function loose(b, m, r = 0.12, out = r * 1.6) {
  b.turned(
    [
      [0.0001, -r],
      [r * 0.45, -r, 1],
      [r * 0.45, out, 1],
      [r, out, 1],
      [r * 1.02, out + r * 0.35, 1],
      [r * 0.7, out + r * 0.62],
      [0, out + r * 0.7],
    ],
    12,
    { at: m },
  );
  for (let i = 0; i < 3; i++)
    b.turned(
      [
        [r * 0.44, 0],
        [r * 0.62, r * 0.09, 1],
        [r * 0.44, r * 0.18],
      ],
      12,
      { at: m.clone().multiply(at(0, -r * 0.3 + i * r * 0.6, 0, 0.12, 0, 0)) },
    );
}
