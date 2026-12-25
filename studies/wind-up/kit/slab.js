// A thick board on a fat coil in a brass seat; it bobs and the coil stretches with it. Owner: the director.
const { sin, cos, PI, min, max } = Math, mix = (a, b, t) => a + (b - a) * t;
// `boards`: [kind, from, to, strips] across the slab. `bolts`: where along the front.
export function slabOnSpring({ Board, at }, { corners: [fl, fr, br, bl], thick, seat }, { boards, bolts, turns = 4.6, wire: w = 0.052, sink = 0, bob = 1, border = 0.075 }) {
  const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  // A point of the top: u across from left to right, v from front to back, and how far below.
  const top = (u, v, down = 0) => { const p = lerp(lerp(fl, fr, u), lerp(bl, br, u), v); return [p[0], p[1] - down, p[2]]; };
  const slab = [], body = { plank: new Board(), rose: new Board(), gold: new Board(), steel: new Board(), dark: new Board() };
  const solid = (b, u0, u1, v0, v1, y0, y1, bevel) => b.block([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].flatMap(([u, v]) => [top(u, v, y0), top(u, v, y1)]), { bevel });
  const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), wide = dist(fl, fr), long = dist(fl, bl);
  for (const [kind, u0, u1, n] of boards) {
    solid(body.gold, u0, u1, 0, 1, 0.012, thick, 0.03);
    const mu = border / wide, mv = border / long; // the top is let in, with a gold border around it
    for (let i = 0; i < n; i++) solid(body[kind], mix(u0 + mu, u1 - mu, i / n) + (i ? 0.002 : 0), mix(u0 + mu, u1 - mu, (i + 1) / n), mv, 1 - mv, -0.006 - i * 0.003, 0.05, 0.012);
  }
  const face = Math.atan2(fl[2] - fr[2], fr[0] - fl[0]);
  for (const u of bolts) {
    const [x, y, z] = top(u, 0, thick * 0.5), m = at(x, y, z + 0.004, 0, face, 0).multiply(at(0, 0, 0, PI / 2, u * 9, 0));
    body.steel.turned([[0.06, -0.01], [0.06, 0.012, 0.5], [0.05, 0.024, 1], [0.03, 0.031], [0, 0.033]], 24, { at: m }); body.dark.box(0, 0.033, 0, 0.09, 0.004, 0.014, { bevel: 0.001, at: m });
  }
  for (const [k, b] of Object.entries(body)) if (b.pos.length) slab.push(b.take(k, 'slab ' + k));
  // The seat on the ground and the plate under the boards; the coil runs flat into both.
  const still = new Board(), r = seat * 0.62, y0 = 0.13, under = min(fl[1], fr[1]) - thick, high = under - y0;
  still.turned([[0, -sink], [seat, -sink], [seat, 0.07, 0.4], [seat * 0.97, 0.095, 1], [seat * 0.82, 0.1, 0.2], [seat * 0.8, 0.17, 0.6], [seat * 0.77, 0.185, 1], [seat * 0.72, 0.18], [seat * 0.71, 0.1], [0, 0.1]], 56);
  const cap = new Board(); cap.turned([[0, under - 0.05], [r * 1.22, under - 0.05], [r * 1.26, under - 0.03, 1], [r * 1.26, under + 0.03], [0, under + 0.03]], 48); slab.push(cap.take('brass', 'cap'));
  const wire = [], n = Math.round(turns * 32);
  for (let i = 0; i <= n; i++) { const u = i / n, a = u * turns * 2 * PI, flat = (x) => x * x * (3 - 2 * x), rise = u < 0.12 ? 0.12 * flat(u / 0.12) * 0.55 : u > 0.88 ? 1 - 0.066 * flat((1 - u) / 0.12) : mix(0.066, 0.934, (u - 0.12) / 0.76); wire.push([cos(a) * r, mix(w * 0.6, high - 0.05 - w * 0.4, rise), sin(a) * r]); }
  const c = new Board(); c.hose(wire, w, 12, { steps: n });
  return { parts: [still.take('brass', 'seat')], moving: [{ name: 'slab', at: [0, 0, 0], parts: slab }, { name: 'coil', at: [0, y0, 0], parts: [c.take('spring', 'coil')] }],
    tick(t, nodes) { const dy = bob * (0.045 * sin(t * 1.7) + 0.012 * sin(t * 2.9 + 1)); nodes.slab.position.y = dy; nodes.slab.rotation.z = 0.006 * sin(t * 1.3); nodes.coil.scale.y = (high + dy) / high; } };
}
