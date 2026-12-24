// Saw and Bomb, built by the pixels of the picture. Each part has a stand in the picture (POSES) and a
// resting place; built where it stands, it is carried back to where it rests, so that both can walk and fight.
import * as T from 'three';
import { windKey } from '../valley/bullies.js';
import { makeKit, paint, TOY, V, zoom } from './pixels.js';
import { HOMES, ray } from './place.js';

const { sin, cos, PI, sqrt, max } = Math;
const { red, blue, yellow, black, dark, steel } = TOY;
export const SAW = { size: 1, turn: 0.2 };
export const BOMB = { size: 0.66, turn: 0.35 };
// Part: the point of it that lands on a pixel at a distance, where its top looks, where its front looks.
export const POSES = {
  saw: {
    body: [[0, 1.95, 0], [186, 408, 22.8], [0.12, 1, 0], [0.1, 0, 1]],
    head: [[0, 3.55, 0], [200, 328, 22.8], [0.14, 1, 0], [0.2, 0, 1]],
    left: [[-2.1, 2.3, 0], [98.5, 359.6, 23.2], [0.2, 0.98, 0], [0.14, 0, 0.99]],
    right: [[2.1, 2.3, 0], [288.7, 411.7, 22.2], [0.31, 0.95, 0], [0.03, 0, 1]],
    footL: [[-0.62, 0.3, 0], [135, 474, 22.6], [0.2, 1, 0], [-0.3, 0, 1]],
    footR: [[0.62, 0.3, 0], [205, 478, 22.6], [0, 1, 0], [0.2, 0, 1]],
  },
  bomb: {
    body: [[0, 3.45, 0], [430, 388.7, 15.7], [0.21, 0.977, 0.03], [0.4, 0, 0.9]],
    footL: [[-1.1, 0.35, 0.2], [400, 470, 16], [0, 1, 0], [0.4, 0, 1]],
    footR: [[1.1, 0.35, 0.2], [460, 475, 16], [0, 1, 0], [0.4, 0, 1]],
  },
};
const REST = {
  saw: { body: [0, 1.6, 0], head: [0, 2.78, 0], crest: [0, 4.3, 0], left: [-2.1, 2.3, 0], right: [2.1, 2.3, 0], footL: [-0.62, 0.55, 0], footR: [0.62, 0.55, 0], key: [0, 2.12, -0.95], armL: [-1.86, 2.3, 0], armR: [1.86, 2.3, 0], legL: [-0.62, 0.55, 0], legR: [0.62, 0.55, 0] },
  bomb: { body: [0, 1.3, 0], fuse: [0.1, 5.5, 0], star: [0.1, 6.4, 0.1], footL: [-1.1, 0.8, 0], footR: [1.1, 0.8, 0], key: [0, 3.6, -2.3], legL: [-1.1, 0.7, 0], legR: [1.1, 0.7, 0] },
};
const LIMBS = {
  saw: { armL: ['left', [-0.7, 2.3, 0]], armR: ['right', [0.7, 2.3, 0]], legL: ['footL', [-0.38, 1.4, 0]], legR: ['footR', [0.38, 1.4, 0]] },
  bomb: { legL: ['footL', [-0.9, 1.8, 0]], legR: ['footR', [0.9, 1.8, 0]] },
};
const RIDES = { crest: 'head', key: 'body', fuse: 'body', star: 'body' };
const basis = (up, front) => {
  const y = V(...up).normalize(), x = V().crossVectors(y, V(...front)).normalize();
  return new T.Matrix4().makeBasis(x, y, V().crossVectors(x, y));
};
// Where every part stands: matrices from its resting place to the picture.
export function stands(kind) {
  const { size, turn } = kind === 'saw' ? SAW : BOMB, rest = REST[kind], out = {};
  for (const [n, [p, at, up, front]] of Object.entries(POSES[kind]))
    out[n] = basis(up, front).scale(V(size, size, size)).setPosition(ray(...at)).multiply(new T.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
  const root = new T.Matrix4().compose(HOMES[kind], new T.Quaternion().setFromEuler(new T.Euler(0, turn, 0)), V(size, size, size)), inv = root.clone().invert();
  for (const [n, [end, p]] of Object.entries(LIMBS[kind])) {
    // The same rule as in bullies.js: from the hand or foot to a point on the body.
    const E = inv.clone().multiply(out[end]), O = inv.clone().multiply(out.body),
      s = V(...rest[end]), r = V(...rest[n]), d = V(...p).sub(r).normalize(),
      b = r.clone().sub(s).transformDirection(n[0] === 'a' ? O : E).multiplyScalar(r.distanceTo(s)).add(s.applyMatrix4(E)),
      to = V(...p).applyMatrix4(O).sub(b).normalize();
    out[n] = root.clone().multiply(new T.Matrix4().compose(b, new T.Quaternion().setFromUnitVectors(d, to), V(1, 1, 1))).multiply(new T.Matrix4().makeTranslation(-r.x, -r.y, -r.z));
  }
  for (const n in rest) out[n] ??= out[RIDES[n]];
  return { out, rest };
}
const start = (kind) => {
  const kit = makeKit(), { out, rest } = stands(kind), id = Object.keys(rest);
  const on = (n) => (kit.t.on(id.indexOf(n)), kit.frame(out[n]));
  return { ...kit, kit, on, rest, id };
};

export function saw() {
  const { t, P, on, rest, id, facing, upon, bolt, looking, plane, block, behind, pts, draw } = start('saw'),
    z = zoom(30, 240, 4.6), PX = 4.6 * (1000 / 22.8);
  // ---- chest: a cut stone. The front corners are read off, the back ones are the same turned around the middle.
  on('body');
  const stone = (cx, cy, r, list, d = 22.8) => {
    const c = P(...z([[cx, cy]])[0], d),
      front = z(list).map(([x, y], i) => P(x, y, d - sqrt(max(0, r * r - ((list[i][0] - cx) / PX) ** 2)) * 0.95));
    return [...front, ...front.map((p) => c.clone().multiplyScalar(2).sub(p))];
  };
  const mid = [[492, 697], [642, 752], [837, 797], [962, 722]];
  block([...stone(765, 600, 1.0, [[578, 556], [700, 606], [866, 646], [962, 588]]), ...stone(728, 745, 1.2, mid)], { paint: red, bevel: 0.016, flat: 0.95 });
  block([...stone(728, 749, 1.2, mid.map(([x, y]) => [x, y + 3])), ...stone(724, 860, 1.06, [[520, 848], [648, 872], [815, 900], [908, 850]]), ...stone(750, 945, 0.76, [[612, 890], [650, 967], [802, 977], [895, 925]])], { paint: red, bevel: 0.01, flat: 0.9 });
  // The seam down his front.
  for (const [a, b] of [[[700, 606], [642, 752]], [[643, 755], [648, 870]], [[648, 870], [651, 966]]]) {
    const [p, q] = z([a, b]).map(([x, y]) => P(x, y, 21.62)), u = V().subVectors(q, p), s = V(0.012, 0.003, 0), n = V(0, 0.2, 1).normalize(),
      v = [p.clone().sub(s), q.clone().sub(s), q.clone().add(s), p.clone().add(s)].map((e) => t.put(e, n, { paint: dark }, 0));
    if (u.lengthSq() > 0) (t.tri(v[0], v[1], v[2]), t.tri(v[0], v[2], v[3]));
  }
  block(behind([...z([[590, 560], [660, 590], [880, 640], [960, 595], [945, 560], [620, 540]])].map(([x, y]) => [x, y, 22.3]), 1), { paint: dark, bevel: 0.015 });

  // ---- head
  on('head');
  const face = plane(...z([[613, 215, 22.05], [935, 275, 22.4], [555, 545, 22.05]])),
    front = z([[613, 215], [935, 275], [880, 608], [555, 545]]).map(([x, y]) => face.on(x, y)),
    deep = P(...z([[1035, 241]])[0], 23.95).sub(P(...z([[935, 275]])[0], 22.4));
  block([...front, ...front.map((p) => p.clone().add(deep))], { paint: yellow, bevel: 0.028, flat: 0.99 });
  for (const l of [[[617, 322], [733, 360], [652, 403]], [[868, 313], [884, 422], [768, 395]], [[622, 442], [670, 472], [703, 447], [742, 480], [785, 454], [822, 483], [886, 442], [832, 518], [800, 505], [762, 536], [710, 498], [668, 515]]]) draw(face, z(l), { paint: dark });
  block([...z([[668, 197, 22.7], [702, 178, 23.4], [800, 176, 23.6], [990, 225, 23.5], [945, 240, 22.9], [860, 244, 22.7]]), ...z([[668, 214, 22.7], [860, 262, 22.7], [990, 245, 23.5], [702, 200, 23.4]])], { paint: black, bevel: 0.02 });
  on('crest');
  block(z([[788, 212, 22.85], [864, 232, 22.7], [800, 175, 22.85], [836, 118, 22.8], [925, 70, 22.8], [1026, 87, 22.75], [890, 160, 22.68], [950, 112, 22.7], [945, 214, 23.3], [980, 150, 23.3], [830, 200, 23.4], [880, 120, 23.4], [960, 74, 23.4]]), { paint: red, bevel: 0.022, flat: 0.93 });

  // ---- blades: twelve teeth, a black ring, a red plate
  const blade = (n, at, look, up, turn, thick) => {
    on(n);
    const F = looking(at, look, up), o = { at: F.at }, line = [], N = 12;
    // A tooth stands straight, and leans a little into the cut.
    for (let i = 0; i < N; i++) {
      const a = PI / 2 - ((i + turn) / N) * 2 * PI, c = cos(a), s = sin(a);
      for (const [x, r] of [[-0.40, 1.60], [-0.27, 1.74], [-0.235, 2.02], [-0.15, 2.13], [0.17, 2.13], [0.235, 2.04], [0.26, 1.74], [0.38, 1.61]]) line.push([c * r + s * x, s * r - c * x]);
    }
    t.plate(line, -thick, 0, { paint: yellow, ...o, bevel: 0.035, band: 0.05 });
    const spin = F.at.clone().multiply(new T.Matrix4().makeRotationX(PI / 2));
    t.turned([[1.38, -0.02], [1.37, 0.04, 1], [1.33, 0.065, 1], [0.86, 0.065]], 44, { paint: black, at: spin });
    t.turned([[0.95, 0.05], [0.95, 0.09, 1], [0.91, 0.115, 1], [0, 0.115]], 40, { paint: red, at: spin });
    t.turned([[1.38, -thick - 0.05], [1.38, -thick + 0.02]].reverse(), 30, { paint: black, at: spin });
    return { F, spin };
  };
  const chrome = { ...steel, color: new T.Color('#cfc6c0') };
  const Lb = blade('left', [98.5, 359.6, 23.2], [0.96, -0.2, -0.21], [0.2, 0.98, 0], 0.5, 0.33);
  t.turned([[0.42, 0.1], [0.42, 0.24, 1], [0.34, 0.32, 1], [0.2, 0.36]], 26, { paint: chrome, wear: 0, at: Lb.spin });
  t.turned([[0.15, 0.3], [0.15, 0.75], [0, 0.75]], 18, { paint: { ...steel, color: new T.Color('#7d6a62'), rough: 0.35 }, wear: 0, at: Lb.spin });
  const Rb = blade('right', [288.7, 411.7, 22.2], [0.95, -0.31, -0.06], [0.31, 0.95, 0], 0.24, 0.3);
  t.turned([[0.34, 0.1], [0.34, 0.2, 1], [0.28, 0.28, 1], [0.19, 0.3], [0.19, 0.42, 1], [0.15, 0.46], [0, 0.46]], 24, { paint: chrome, wear: 0, at: Rb.spin });

  // ---- arms
  on('armL');
  block(z([[404, 640, 22.9], [414, 572, 22.8], [440, 520, 23.0], [482, 492, 23.3], [560, 500, 23.3], [470, 545, 22.6], [545, 560, 22.5], [410, 680, 22.9], [440, 694, 22.7], [500, 708, 22.6], [560, 640, 22.6], [430, 600, 22.65], [540, 700, 23.2], [450, 680, 23.4]]), { paint: blue, bevel: 0.05, flat: 0.93 });
  t.turned([[0.13, -0.3], [0.13, 0.6]], 14, { paint: { ...steel, color: new T.Color('#6d5a53') }, wear: 0, at: facing([...z([[400, 582]])[0], 23.0], [1, -0.06, 0]) });
  on('armR');
  block(z([[896, 690, 22.2], [912, 640, 22.2], [940, 598, 22.5], [1035, 608, 22.6], [905, 770, 22.2], [1000, 808, 22.2], [930, 790, 22.15], [1050, 640, 22.2], [960, 660, 21.95], [955, 780, 21.95], [1040, 780, 22.3], [930, 640, 23], [930, 760, 23], [1040, 700, 23]]), { paint: blue, bevel: 0.05, flat: 0.93 });

  // ---- legs and boots
  on('legL');
  block(z([[438, 945, 22.55], [512, 848, 22.55], [614, 900, 22.35], [556, 978, 22.25], [600, 1040, 22.3], [648, 968, 22.5], [510, 850, 23.1], [650, 900, 23.1], [600, 1040, 23.1], [470, 960, 23.1]]), { paint: red });
  on('footL');
  block(z([[362, 1055, 22.3], [432, 945, 22.6], [560, 976, 22.4], [528, 1050, 22.05], [606, 1062, 22.35], [576, 1166, 22.2], [400, 1140, 22.25], [366, 1090, 22.25], [440, 945, 23.4], [600, 1040, 23.4], [570, 1150, 23.4], [400, 1130, 23.4]]), { paint: blue, bevel: 0.05, flat: 0.93 });
  block(z([[368, 1066, 22.12], [524, 1056, 21.96], [566, 1160, 22.06], [404, 1140, 22.12], [380, 1070, 22.5], [520, 1070, 22.4], [560, 1150, 22.5], [410, 1130, 22.5]]), { paint: { ...dark, color: new T.Color('#1c1618') }, bevel: 0.03 });
  on('legR');
  block(z([[728, 960, 22.4], [800, 980, 22.25], [905, 905, 22.7], [906, 975, 22.7], [866, 1052, 22.3], [728, 1022, 22.4], [740, 960, 23.1], [900, 960, 23.2], [860, 1040, 23.1], [740, 1010, 23.1]]), { paint: red });
  on('footR');
  block(z([[724, 1018, 22.35], [866, 1050, 22.2], [917, 968, 22.7], [910, 1042, 22.7], [842, 1181, 22.1], [688, 1136, 22.25], [694, 1088, 22.2], [740, 1020, 23.2], [900, 1000, 23.4], [840, 1160, 23.2], [710, 1130, 23.2]]), { paint: blue, bevel: 0.05, flat: 0.93 });
  on('key');
  windKey(t, 0, 2.12, -0.95, 0.62, 0.35);
  return { t, rest, id, tall: 5.13, wide: 1.5, chest: 2 };
}

export function bomb() {
  const { t, P, on, rest, id, facing, bolt, looking, block, draw, upon, toToy } = start('bomb'),
    z = zoom(320, 180, 5.2), up = [0.21, 0.977, 0.03];
  on('body');
  const s = 1 / BOMB.size, M = facing([430, 388.7, 15.7], up), Rr = 1.455 * s, o = { at: M };
  // A smooth ball. The belt lies in a groove; a second, thin seam runs below the middle.
  const line = [], arc = (a, b, n, r = 1, e = 0) => {
    for (let i = 0; i <= n; i++) {
      const w = a + ((b - a) * i) / n;
      line.push([cos(w) * Rr * r, sin(w) * Rr * r, e && (i === 0 || i === n) ? e : 0]);
    }
  };
  arc(-1.25, -0.10, 10);
  arc(-0.085, 0.385, 6);
  t.turned(line.splice(0), 48, { ...o, paint: red });
  arc(0.45, 1.12, 8, 0.995);
  t.turned(line.splice(0), 48, { ...o, paint: red });
  const band = (a, r, r2, h, p) => t.turned([[cos(a) * Rr * r - 0.12, sin(a) * Rr - h], [cos(a) * Rr * r2, sin(a) * Rr - h, 1], [cos(a) * Rr * r2 + 0.02, sin(a) * Rr], [cos(a) * Rr * r2 - 0.01, sin(a) * Rr + h, 1], [cos(a) * Rr * r - 0.14, sin(a) * Rr + h]], 48, { ...o, paint: p });
  band(0.418, 1, 1.012, 0.075, black);
  t.turned([[Rr * 0.985, -0.21], [Rr * 1.0025, -0.205], [Rr * 1.0025, -0.18], [Rr * 0.985, -0.175]], 48, { ...o, paint: dark });
  // Seams from top to bottom.
  for (let k = 0; k < 8; k++) {
    const a = 0.08 + (k * PI) / 4, N = 18;
    let last = null;
    for (let i = 0; i <= N; i++) {
      const w = -1.0 + (2.1 * i) / N, r = Rr * 1.002, c = V(cos(w) * sin(a), sin(w), cos(w) * cos(a)), side = V(cos(a), 0, -sin(a)).multiplyScalar(0.017),
        now = [c.clone().multiplyScalar(r).sub(side), c.clone().multiplyScalar(r).add(side)].map((p) => t.put(p, c, { ...o, paint: dark }, 0));
      if (last) (t.tri(last[0], last[1], now[1]), t.tri(last[0], now[1], now[0]));
      last = now;
    }
  }
  // The lid: a black ring, a red plate on it.
  t.turned([[Rr * 0.47, Rr * 0.86], [Rr * 0.485, Rr * 0.885, 1], [Rr * 0.48, Rr * 0.925, 1], [Rr * 0.44, Rr * 0.93]], 40, { ...o, paint: black });
  t.turned([[Rr * 0.455, Rr * 0.92], [Rr * 0.45, Rr * 0.955, 1], [Rr * 0.42, Rr * 0.965], [0, Rr * 0.965]], 40, { ...o, paint: red });
  // Face plate.
  const F = looking([...z([[628, 1035]])[0], 14.12], [0.4, 0.05, 0.91]);
  t.plate(F.flat(z([[440, 745], [490, 725], [905, 830], [935, 885], [825, 1310], [755, 1350], [378, 1255], [323, 1180]])), -0.42, 0, { paint: yellow, at: F.at, bevel: 0.03 });
  for (const l of [[[448, 868], [632, 915], [507, 994]], [[850, 885], [828, 1060], [675, 993]], [[447, 1115], [548, 1052], [615, 1088], [690, 1078], [732, 1130], [762, 1192], [717, 1200], [690, 1165], [632, 1182], [592, 1140], [530, 1158], [503, 1125]]]) draw(F, z(l), { paint: dark });
  for (const [x, y] of z([[478, 755], [893, 862], [362, 1185], [775, 1305]])) bolt(upon(F, x, y), 0.045);
  on('fuse');
  t.hose(z([[732, 640, 15.65], [738, 560, 15.65], [716, 490, 15.6], [665, 428, 15.5], [600, 400, 15.45]]).map((q) => P(...q).toArray()), 0.118 * s, 14, { paint: black, steps: 10 });
  on('star');
  {
    const G = looking([...z([[540, 370]])[0], 15.25], [0.3, 0.05, 1]), c = { paint: { ...yellow, color: new T.Color('#ffc400'), glow: 0.16 }, at: G.at },
      p = G.flat(z([[455, 235], [548, 298], [640, 222], [609, 325], [730, 355], [604, 398], [615, 522], [526, 438], [440, 528], [471, 411], [380, 385], [482, 345]])).map(([x, y]) => V(x, y, 0)),
      mid = p.reduce((a, b) => a.add(b), V()).divideScalar(12);
    for (const f of [1, -1])
      for (let i = 0; i < 12; i++) {
        const [a, b] = [p[i], p[(i + 1) % 12]].map((q) => q.clone().setZ(f > 0 ? 0 : -0.2)), m = mid.clone().setZ(f > 0 ? 0.24 : -0.44), n = V().subVectors(b, a).cross(V().subVectors(m, a)).normalize();
        if (n.z * f < 0) n.negate();
        const v = [t.put(a, n, c, 0.3), t.put(b, n, c, 0.3), t.put(m, n, c, 0)];
        V().subVectors(b, a).cross(V().subVectors(m, a)).z * f > 0 ? t.tri(...v) : t.tri(v[1], v[0], v[2]);
        if (f > 0) {
          const w = V(b.y - a.y, a.x - b.x, 0).normalize();
          if (w.dot(a.clone().add(b).multiplyScalar(0.5).sub(mid)) < 0) w.negate();
          const q = [a, b, b.clone().setZ(-0.2), a.clone().setZ(-0.2)].map((e) => t.put(e, w, c, 0.3));
          V().subVectors(b, a).cross(V(0, 0, -1)).dot(w) > 0 ? (t.tri(q[0], q[1], q[2]), t.tri(q[0], q[2], q[3])) : (t.tri(q[0], q[2], q[1]), t.tri(q[0], q[3], q[2]));
        }
      }
  }
  // He always sits in his truck: feet and legs are only joints.
  on('key');
  windKey(t, 0, 3.6, -2.3, 1.0, 0.5);
  return { t, rest, id, tall: 7.4, wide: 2.4, chest: 3 };
}
