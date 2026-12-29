// The squeezer, guardian of the acid press: a C-shaped press on blue treads. Soles on y = 0, he faces +z, his left is +x. 1 unit = .43 m.
//
// Joints: all > base (chassis) > wheels; base > body (turntable) > head (his upper jaw, hinge at the back of the C) > platen (on two steel pistons), valve;
//   body > barrel / rod (the cylinder at his back that closes the jaw), lever, lock (the ratchet wheel in front: his mount), pawl, sponge, armL/R > foreL/R > fistL/R.
//   `ground` never moves: slime on the floor, the cup.
// Everything is drawn in his own standing space and moved into its joint by `add`.
import * as T from 'three';
import { normals } from '../../kit/normals.js';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
import { rub } from './marks.js';
import { glass, liquid, sponge as spongeOf, rubber, goo, Tread, Tube } from '../../kit/stuff.js';
const { PI, sin, cos } = Math,
  SIDE = at(0, 0, 0, 0, -PI / 2, 0); // a plate drawn in [z, y], standing along x
export const TRAY = 3.42,
  MID = 0.35,
  SPONGE = { w: 1.95, h: 1.1, d: 1.65 },
  STROKE = 0.82,
  HINGE = [0, 5.0, -1.42],
  PLATEN = TRAY + SPONGE.h,
  CHIN = 4.8;
export const SHOULDER = [1.74, 3.14, -0.02],
  UPPER = 1.5,
  FORE = 1.5,
  LEVER = [1.66, 3.08, 0.86],
  ARM = 1.25,
  NOZZLE = [0, 1.7, 2.16],
  TURN = [0, 1.3, -0.2];
export const CYL = { foot: [0, 2.2, -2.42], eye: [0, 5.16, -2.28] },
  WHEELS = [-1.35, -0.1, 1.15],
  WHEEL = { y: 0.606, r: 0.46 },
  TANK = { r: 0.88, y0: 1.78, y1: 2.72 },
  LOCK = [0, 3.0, 1.62],
  CUP = [0, 0, 2.95];
const round = (g) => (g.setAttribute('normal', g.attributes.position.clone()), g);
const lathe = (l, n) =>
  new T.LatheGeometry(
    l.map((p) => new T.Vector2(...p)),
    n,
  );

// The sponge keeps its holes where they are while it is squashed: the pattern reads the shape at rest.
function makeSponge() {
  const { w, h, d } = SPONGE;
  let g = new T.BoxGeometry(w, h, d, 12, 8, 10);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const P = g.attributes.position,
    r = 0.16,
    v = new T.Vector3(),
    c = new T.Vector3(),
    bites = [
      [0.55, 0.75, 1, 0.24],
      [-0.5, 0.3, 1, 0.2],
      [0.05, 0.42, 1, 0.13],
      [-0.72, 0.8, 1, 0.13],
      [0.8, 0.25, 1, 0.13],
      [1, 0.7, 0.3, 0.22],
      [1, 0.3, -0.45, 0.19],
      [-1, 0.6, -0.1, 0.24],
      [-1, 0.25, 0.6, 0.15],
      [0.3, 0.6, -1, 0.22],
      [-0.45, 0.35, -1, 0.19],
      [0.2, 1, 0.2, 0.2],
      [-0.5, 1, -0.4, 0.17],
    ].map(([x, y, z, q]) => [new T.Vector3((x * w) / 2, y * h - h / 2, (z * d) / 2), q]);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    c.set(
      Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)),
      Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)),
      Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z)),
    );
    v.sub(c);
    if (v.lengthSq() > 1e-9) v.normalize().multiplyScalar(r);
    v.add(c);
    for (const [m, q] of bites) {
      const k = v.distanceTo(m) / q;
      if (k < 1)
        v.addScaledVector(
          c
            .copy(v)
            .setY(v.y * 0.6)
            .normalize(),
          -0.5 * q * (1 - k * k),
        );
    }
    P.setXYZ(i, v.x, v.y + h / 2, v.z);
  }
  g.setAttribute('rest', P.clone());
  g.computeVertexNormals();
  const mesh = spongeOf(g),
    m = mesh.material,
    old = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    old(s);
    s.vertexShader = s.vertexShader
      .replace('varying vec3 vP;', 'attribute vec3 rest;varying vec3 vP;')
      .replace('vP=position;', 'vP=rest;');
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => 'rest' + key;
  // How high he is now, and how much his top leans to the front (radians).
  const R = Float32Array.from(g.attributes.rest.array),
    O = P.array;
  let was0 = -1,
    was1 = 0,
    was2 = 0;
  mesh.squash = (now, lean = 0, sway = 0) => {
    if (now === was0 && lean === was1 && sway === was2) return;
    was0 = now;
    was1 = lean;
    was2 = sway;
    const f = now / h,
      wide = f < 1 ? 0.6 * (1 - f) : -0.32 * (f - 1),
      tilt = Math.tan(lean);
    for (let i = 0; i < R.length; i += 3) {
      const u = R[i + 1] / h,
        z = R[i + 2],
        k = 1 + wide * (0.45 + 0.55 * 4 * u * (1 - u));
      O[i] = R[i] * k + sway * u * u;
      O[i + 1] = u * now + tilt * z * u;
      O[i + 2] = z * k;
    }
    P.needsUpdate = true;
    normals(g);
  };
  return mesh;
}
// A flat wave of slime over the floor: a sheet out of the spout, a crest in front. acting.js lays its corners.
function makeWave() {
  const n = 16,
    m = 22,
    mesh = new T.Mesh(new T.PlaneGeometry(1, 1, n, m), goo({ glow: 0.1 }));
  mesh.material.side = T.DoubleSide;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.visible = false;
  return Object.assign(mesh, { across: n, along: m });
}
export function makeModel() {
  const W = {
      ground: [0, 0, 0],
      all: [0, 0, 0],
      base: [0, 0, 0],
      body: TURN,
      head: HINGE,
      platen: [0, PLATEN, MID],
      valve: [0, 7.62, -0.1],
      barrel: CYL.foot,
      rod: CYL.eye,
      lever: LEVER,
      lock: LOCK,
      pawl: [0.44, 3.32, 1.6],
      sponge: [0, TRAY, MID],
      cup: CUP,
    },
    nodes = [],
    parts = [],
    b = new Board();
  const node = (name, parent, shade = name) => {
    const w = W[name],
      p = W[parent] ?? [0, 0, 0];
    nodes.push({ name, parent, at: w.map((v, i) => v - p[i]), shade });
  };
  const add = (name, kind, label, o = {}) => {
    const p = b.take(name, kind, label, o);
    p.geometry.translate(...W[name].map((v) => -v));
    parts.push(p);
    return p;
  };
  const own = (name, mesh, label, [x, y, z] = [0, 0, 0]) => {
    const w = W[name];
    mesh.position.set(x - w[0], y - w[1], z - w[2]);
    mesh.name = label;
    parts.push({ node: name, mesh, name: label });
    return mesh;
  };
  const local = (name, p) => p.map((v, i) => v - W[name][i]),
    hw = (make, name, p, o) => parts.push(...make(name, { ...o, at: local(name, p) }));
  node('ground');
  node('cup', 'ground');
  node('all');
  node('base', 'all');
  node('body', 'base');
  node('head', 'body');
  node('platen', 'head');
  node('valve', 'head');
  node('barrel', 'body');
  node('rod', 'body');
  node('lever', 'body');
  node('lock', 'body');
  node('pawl', 'body');
  node('sponge', 'body');

  // ---- treads: blue rubber round three brass wheels, on a low chassis
  const treads = [-1, 1].map((s) => {
    const t = new Tread({
      wheels: WHEELS.map((z) => [z, WHEEL.y, WHEEL.r - 0.08]),
      width: 0.8,
      link: 0.25,
      thick: 0.13,
      x: s * 1.55,
    });
    own('base', t.mesh, 'tread');
    return t;
  });
  for (const s of [-1, 1])
    WHEELS.forEach((z, i) => {
      const n = `wheel${s > 0 ? 'L' : 'R'}${i}`;
      W[n] = [s * 1.55, WHEEL.y, z];
      node(n, 'base', 'wheels');
      const M = at(s * 1.55, WHEEL.y, z, 0, 0, (-s * PI) / 2),
        r = WHEEL.r - 0.075;
      b.turned(
        [
          [0.12, 0.1],
          [r - 0.13, 0.12, 0.4],
          [r - 0.09, 0.3, 1],
          [r - 0.02, 0.34, 1],
          [r, 0.3, 1],
          [r, -0.3, 1],
          [r - 0.05, -0.34],
        ],
        14,
        { at: M },
      );
      b.turned(
        [
          [0.19, 0.1],
          [0.19, 0.36, 1],
          [0.15, 0.41, 1],
          [0, 0.43],
        ],
        8,
        { at: M },
      );
      for (let k = 0; k < 4; k++)
        b.box(0.21, 0.17, 0, 0.18, 0.14, 0.09, {
          at: M.clone().multiply(at(0, 0, 0, 0, (k * 2 * PI) / 4, 0)),
          bevel: 0.015,
        });
      add(n, 'brass', 'wheel', {
        axis: [
          [s * 1.55, WHEEL.y, z],
          [1, 0, 0],
        ],
      });
    });
  b.plate(
    [
      [1.4, 0.4],
      [1.55, 0.6],
      [1.5, 1.02],
      [1.3, 1.14],
      [-1.55, 1.14],
      [-1.75, 0.98],
      [-1.75, 0.55],
      [-1.55, 0.4],
    ],
    -1.12,
    1.12,
    { at: SIDE, bevel: 0.05 },
  );
  add('base', 'red', 'chassis');
  for (const s of [-1, 1]) b.box(s * 1.32, WHEEL.y, -0.1, 0.5, 0.3, 2.7, { bevel: 0.03 });
  add('base', 'black', 'axle beam');
  b.turned(
    [
      [0.95, 1.1],
      [0.95, 1.2, 1],
      [0.86, 1.24],
      [0.86, 1.4],
    ],
    24,
    { at: at(0, 0, -0.2) },
  );
  add('base', 'black', 'turntable');
  for (const x of [-0.72, 0.72]) hw(screw, 'base', [x, 0.8, 1.545], { out: [0, 0.1, 1], r: 0.1, n: 14, spin: x + 1 });

  // ---- the C: spine and lower jaw in one casting, standing on a blue plate
  const deck = [
    [-1.06, -1.6],
    [-0.7, -2.08],
    [0.7, -2.08],
    [1.06, -1.6],
    [1.06, 0.75],
    [0.62, 1.32],
    [-0.62, 1.32],
    [-1.06, 0.75],
  ].map(([x, z]) => [x, -z]);
  b.plate(deck, 1.34, 1.56, { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.045 });
  add('body', 'blue', 'deck');
  const top = [HINGE[2], HINGE[1]],
    arc = (r, a0, a1, n) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const q = a0 + ((a1 - a0) * i) / n;
        return [top[0] + r * cos(q), top[1] + r * sin(q)];
      });
  b.plate(
    [
      [-2.0, 1.54],
      [-0.9, 1.54],
      [-0.9, 2.5],
      [-0.62, 2.84],
      [0.9, 2.84],
      [0.9, 3.3],
      [-0.72, 3.3],
      [-0.96, 3.55],
      ...arc(0.44, -0.1, PI * 0.95, 9),
      [-1.92, 4.3],
      [-2.0, 4.1],
    ],
    -0.92,
    0.92,
    { at: SIDE, bevel: 0.05, band: 0.1 },
  );
  b.plate(
    [
      [-0.95, 2.95],
      [-0.8, 2.82],
      [1.35, 2.82],
      [1.52, 2.98],
      [1.52, 3.24],
      [1.42, 3.34],
      [-0.95, 3.34],
    ],
    -1.34,
    1.34,
    { at: SIDE, bevel: 0.05, band: 0.1 },
  );
  add('body', 'red', 'frame');
  // Two ribs and a foot down the spine, between them the seat of the cylinder.
  for (const s of [-1, 1])
    b.plate(
      [
        [-1.9, 1.6],
        [-2.2, 1.6],
        [-2.24, 1.85],
        [-2.12, 2.4],
        [-2.12, 3.9],
        [-1.9, 4.2],
      ],
      s * 0.66 - 0.13,
      s * 0.66 + 0.13,
      { at: SIDE, bevel: 0.035 },
    );
  add('body', 'red', 'ribs');
  for (const s of [-1, 1])
    b.plate(
      [
        [-1.95, 1.9],
        [-2.4, 1.98],
        [-2.58, 2.1],
        [-2.6, 2.28],
        [-2.48, 2.4],
        [-2.3, 2.38],
        [-1.95, 2.6],
      ],
      s * 0.36 - 0.07,
      s * 0.36 + 0.07,
      { at: SIDE, bevel: 0.025 },
    );
  add('body', 'black', 'cylinder seat');
  parts.push(
    ...pin('body', {
      from: local('body', [-0.45, ...CYL.foot.slice(1)]),
      to: local('body', [0.45, ...CYL.foot.slice(1)]),
      r: 0.09,
      caps: 0.13,
      n: 10,
    }),
  );
  for (const y of [3.05, 3.75])
    for (const s of [-1, 1]) hw(rivet, 'body', [s * 0.66, y, -2.122], { out: [0, 0, -1], r: 0.075, n: 8, gap: false });
  // The tray: a brass dish with a grating, wide enough for a squashed sponge.
  b.plate(
    [
      [-1.36, -1.2],
      [-1.2, -1.36],
      [1.2, -1.36],
      [1.36, -1.2],
      [1.36, 0.62],
      [1.2, 0.78],
      [-1.2, 0.78],
      [-1.36, 0.62],
    ].map(([x, y]) => [x, y + 0.05]),
    3.37,
    TRAY,
    { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.03 },
    [0, 1, 2, 3, 4].map((i) => [
      [-0.62 + i * 0.31 - 0.07, -0.95],
      [-0.62 + i * 0.31 + 0.07, -0.95],
      [-0.62 + i * 0.31 + 0.07, 0.25],
      [-0.62 + i * 0.31 - 0.07, 0.25],
    ]),
  );
  add('body', 'brass', 'tray');
  b.box(0, 3.355, MID, 1.6, 0.02, 1.3, { bevel: 0.004 });
  add('body', 'ink', 'drain');
  for (const x of [-1.08, 1.08]) hw(rivet, 'body', [x, 3.1, 1.522], { r: 0.08, n: 12 });

  // ---- the press lock: a ratchet wheel that holds the pressure, one tooth for every pump. His weak spot, right in front
  b.plate(circle(0.52, 24, LOCK[0], LOCK[1]), 1.4, 1.57, { bevel: 0.03 });
  add('body', 'black', 'lock seat');
  b.plate(
    cog12(0.36, 0.46).map(([x, y]) => [x + LOCK[0], y + LOCK[1]]),
    1.59,
    1.76,
    { bevel: 0.022 },
  );
  b.turned(
    [
      [0.34, 0],
      [0.34, 0.06, 1],
      [0.3, 0.1, 1],
      [0, 0.16],
    ],
    20,
    { at: at(LOCK[0], LOCK[1], 1.75, PI / 2, 0, 0) },
  );
  add('lock', 'brass', 'press lock', {
    axis: [
      [0, 0, 0],
      [0, 0, 1],
    ],
  });
  b.plate(
    [
      [0.36, 3.2],
      [0.44, 3.17],
      [0.6, 3.27],
      [0.6, 3.42],
      [0.42, 3.44],
      [0.24, 3.42],
      [0.29, 3.27],
    ].map(([x, y]) => [x + 0.02, y]),
    1.55,
    1.72,
    { bevel: 0.02 },
  );
  add('pawl', 'steel', 'pawl');

  // ---- the tank under the lower jaw, brass foot and rim, and one spout
  const ax = [
      [0, 2, MID],
      [0, 1, 0],
    ],
    O = { at: at(0, 0, MID) };
  b.turned(
    [
      [1.02, 1.55],
      [1.02, 1.74, 1],
      [0.98, 1.79, 1],
      [0.94, 1.8],
      [0.94, 1.72],
      [0, 1.72],
    ],
    32,
    O,
  );
  b.turned(
    [
      [0.9, 2.68],
      [1.0, 2.68, 1],
      [1.03, 2.72, 1],
      [1.03, 2.82, 1],
      [0.9, 2.84],
      [0.9, 2.68],
    ],
    32,
    O,
  );
  b.turned(
    [
      [0.36, 2.83],
      [0.3, 2.66, 1],
      [0.24, 2.64, 1],
      [0, 2.64],
    ],
    20,
    O,
  );
  add('body', 'blue', 'tank rings', { axis: ax });
  b.block(
    [
      [-0.3, 1.58, 1.2],
      [0.3, 1.58, 1.2],
      [-0.3, 1.9, 1.2],
      [0.3, 1.9, 1.2],
      [-0.34, 1.56, 1.58],
      [0.34, 1.56, 1.58],
      [-0.34, 1.92, 1.58],
      [0.34, 1.92, 1.58],
    ],
    { bevel: 0.03 },
  );
  b.box(0, 1.74, 1.5, 0.86, 0.5, 0.12, { bevel: 0.03 });
  b.block(
    [-1, 1].flatMap((s) => [
      [s * 0.33, 1.58, 1.52],
      [s * 0.33, 1.9, 1.52],
      [s * 0.74, 1.58, 2.06],
      [s * 0.74, 1.8, 2.06],
    ]),
    { bevel: 0.03 },
  );
  b.box(0, 1.69, 2.08, 1.56, 0.3, 0.13, { bevel: 0.035 });
  add('body', 'brass', 'spout');
  b.box(0, 1.69, 2.143, 1.34, 0.12, 0.012, { bevel: 0.002 });
  add('body', 'ink', 'mouth of the spout');
  for (const x of [-0.34, 0.34])
    for (const y of [1.6, 1.88]) hw(rivet, 'body', [x, y, 1.56], { r: 0.05, n: 8, gap: false });

  // ---- his head is the upper jaw: a big cast block on two ears, hinged at the top of the spine
  const H = 1.52,
    y0 = 4.9,
    y1 = 7.42,
    c = 0.34;
  b.plate(
    [
      [-H + 0.16, y0],
      [H - 0.16, y0],
      [H, y0 + 0.16],
      [H, y1 - c],
      [H - c, y1],
      [-H + c, y1],
      [-H, y1 - c],
      [-H, y0 + 0.16],
    ],
    -0.86,
    1.42,
    { bevel: 0.06, band: 0.12 },
  );
  b.plate(
    [
      [-0.62, y1 - 0.04],
      [0.98, y1 - 0.04],
      [0.86, y1 + 0.17],
      [-0.5, y1 + 0.17],
    ],
    -0.92,
    0.92,
    { at: SIDE, bevel: 0.045 },
  );
  for (const s of [-1, 1]) {
    b.plate([...arc(0.42, PI * 0.62, PI * 1.62, 8), [-0.78, 4.94], [-0.78, 6.2]], s * 1.13 - 0.16, s * 1.13 + 0.16, {
      at: SIDE,
      bevel: 0.04,
    }); // ear
    b.plate(
      [
        [-1.42, 5.34],
        [-1.6, 4.66],
        [-2.3, 4.92],
        [-2.5, 5.06],
        [-2.52, 5.26],
        [-2.38, 5.4],
      ],
      s * 1.13 - 0.13,
      s * 1.13 + 0.13,
      { at: SIDE, bevel: 0.035 },
    ); // the horn that the cylinder pushes
    b.plate(
      [
        [-0.72, 5.4],
        [-0.57, 5.25],
        [0.57, 5.25],
        [0.72, 5.4],
        [0.72, 6.75],
        [0.57, 6.9],
        [-0.57, 6.9],
        [-0.72, 6.75],
      ],
      0,
      0.11,
      { at: at(s * (H - 0.015), 0, 0.3, 0, (s * PI) / 2, 0), bevel: 0.035 },
    );
  }
  add('head', 'red', 'head');
  for (const s of [-1, 1])
    for (const z of [-0.26, 0.86])
      for (const y of [5.42, 6.72])
        hw(rivet, 'head', [s * (H + 0.094), y, z], { out: [s, 0, 0], r: 0.075, n: 8, gap: false });
  parts.push(
    ...pin('head', {
      from: local('head', [-1.3, ...HINGE.slice(1)]),
      to: local('head', [1.3, ...HINGE.slice(1)]),
      r: 0.16,
      caps: 0.24,
      n: 14,
    }),
    ...pin('head', {
      from: local('head', [-1.27, ...CYL.eye.slice(1)]),
      to: local('head', [1.27, ...CYL.eye.slice(1)]),
      r: 0.1,
      caps: 0.15,
      n: 12,
    }),
  );
  const mount = (g, z0, z1, kind, label, o) => {
    const X = 1.36 + g,
      Y = 1.2 + g,
      k = 0.3;
    b.plate(
      [
        [-X + k, -Y],
        [X - k, -Y],
        [X, -Y + k],
        [X, Y - k],
        [X - k, Y],
        [-X + k, Y],
        [-X, Y - k],
        [-X, -Y + k],
      ].map(([x, y]) => [x, y + 6.17]),
      z0,
      z1,
      o,
    );
    add('head', kind, label);
  };
  mount(0.05, 1.38, 1.5, 'black', 'gasket', { bevel: 0.03 });
  mount(0, 1.46, 1.66, 'yellow', 'face plate', { bevel: 0.06, band: 0.1 });
  [
    [-1.11, 0.96],
    [1.11, 0.96],
    [-1.11, -0.96],
    [1.11, -0.96],
  ].forEach(([x, y], i) => hw(screw, 'head', [x, y + 6.17, 1.66], { r: 0.1, n: 14, spin: 0.4 + i * 1.3 }));
  const f = local('head', [0, 6.23, 1.66]),
    face = makeFace('walker', { node: 'head', size: 2.5, x: f[0], y: f[1], z: f[2] });
  parts.push(...face.parts);
  // Two pistons come out of brass glands in his chin and push the platen.
  for (const x of [-0.62, 0.62]) {
    b.turned(
      [
        [0.27, CHIN],
        [0.36, CHIN, 1],
        [0.38, 4.83, 1],
        [0.38, 4.94, 1],
      ],
      18,
      { at: at(x, 0, MID) },
    );
    add('head', 'brass', 'gland', {
      axis: [
        [x - W.head[0], 0, MID - W.head[2]],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [0.25, PLATEN + 0.08],
        [0.25, PLATEN + 1.7, 1],
        [0, PLATEN + 1.72],
      ],
      16,
      { at: at(x, 0, MID) },
    );
    add('platen', 'chrome', 'piston', {
      axis: [
        [x, 0, 0],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [0.42, PLATEN + 0.09],
        [0.42, PLATEN + 0.24, 1],
        [0.38, PLATEN + 0.27, 1],
        [0.24, PLATEN + 0.27],
      ],
      18,
      { at: at(x, 0, MID) },
    );
  }
  b.plate(
    [
      [-1.18, -0.72],
      [-1.02, -0.88],
      [1.02, -0.88],
      [1.18, -0.72],
      [1.18, 0.72],
      [1.02, 0.88],
      [-1.02, 0.88],
      [-1.18, 0.72],
    ].map(([x, y]) => [x, y - MID]),
    PLATEN,
    PLATEN + 0.1,
    { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.035 },
  );
  add('platen', 'steel', 'platen');
  // A safety valve: it lifts and whistles when he strains.
  b.turned(
    [
      [0.3, 7.56],
      [0.3, 7.64, 1],
      [0.2, 7.67],
      [0.2, 7.76],
    ],
    20,
    { at: at(0, 0, -0.1) },
  );
  add('head', 'brass', 'valve seat', {
    axis: [
      [0, 0, 1.32],
      [0, 1, 0],
    ],
  });
  b.turned(
    [
      [0.1, 7.6],
      [0.1, 7.78],
      [0.29, 7.78, 1],
      [0.31, 7.82, 1],
      [0.29, 7.94, 1],
      [0.16, 8.03],
      [0.09, 8.04],
      [0.09, 8.12, 1],
      [0, 8.14],
    ],
    14,
    { at: at(0, 0, -0.1) },
  );
  add('valve', 'brass', 'valve', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });

  // ---- the cylinder at his back: both halves drawn upright on their eyes; acting.js points them at each other
  const [, by, bz] = CYL.foot;
  b.turned(
    [
      [0.2, -0.16],
      [0.25, 0.1, 1],
      [0.25, 1.72, 1],
      [0.2, 1.76, 1],
      [0.13, 1.77],
    ],
    20,
    { at: at(0, by, bz) },
  );
  add('barrel', 'blue', 'barrel');
  b.turned(
    [
      [0.11, -1.62],
      [0.11, -0.05],
    ],
    14,
    { at: at(...CYL.eye) },
  );
  b.turned(
    [
      [0.12, -0.18],
      [0.2, -0.15, 1],
      [0.2, 0.15, 1],
      [0.12, 0.18],
    ],
    16,
    { at: at(...CYL.eye, 0, 0, PI / 2) },
  );
  add('rod', 'chrome', 'rod', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });

  // ---- the lever: brass boss, bar and ball
  b.turned(
    [
      [0.24, -0.34],
      [0.26, -0.3, 1],
      [0.26, 0.08, 1],
      [0.2, 0.14, 1],
      [0, 0.15],
    ],
    20,
    { at: at(...LEVER, 0, 0, -PI / 2) },
  );
  b.hose(
    [
      [0, 0, 0],
      [0, 0.4, 0],
      [0, 0.8, 0],
      [0, ARM, 0],
    ].map((p) => p.map((v, i) => v + LEVER[i])),
    0.085,
    10,
    { steps: 3 },
  );
  b.turned(
    [
      [0, -0.24],
      [0.13, -0.2],
      [0.22, -0.09],
      [0.24, 0.02],
      [0.2, 0.14],
      [0.1, 0.22],
      [0, 0.24],
    ],
    12,
    { at: at(LEVER[0], LEVER[1] + ARM, LEVER[2]) },
  );
  add('lever', 'steel', 'lever');

  // ---- arms. Each hangs along -y; the elbow folds toward -z, where the biceps sits: a ball of blue rubber under pressure
  const biceps = {};
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const S = [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]],
      E = [S[0], S[1] - UPPER, S[2]],
      F = [S[0], E[1] - FORE, S[2]];
    W['arm' + n] = S;
    W['fore' + n] = E;
    W['fist' + n] = F;
    node('arm' + n, 'body');
    node('fore' + n, 'arm' + n);
    node('fist' + n, 'fore' + n);
    b.turned(
      [
        [0, -0.46],
        [0.23, -0.4],
        [0.4, -0.23],
        [0.46, 0],
        [0.4, 0.23],
        [0.23, 0.4],
        [0, 0.46],
      ],
      16,
      { at: at(...S) },
    );
    b.block(
      [-1, 1]
        .flatMap((x) => [
          [x * 0.31, -0.2, 0.27],
          [x * 0.31, -0.2, -0.14],
          [x * 0.25, -1.15, 0.24],
          [x * 0.25, -1.15, -0.09],
        ])
        .map(([x, y, z]) => [S[0] + x, S[1] + y, S[2] + z]),
      { bevel: 0.045 },
    );
    for (const x of [-1, 1])
      b.plate(
        [
          [-0.24, -0.95],
          [0.24, -0.95],
          [0.24, -1.5],
          [0.17, -1.67],
          [0, -1.74],
          [-0.17, -1.67],
          [-0.24, -1.5],
        ],
        x * 0.29 - 0.07,
        x * 0.29 + 0.07,
        { at: at(...S, 0, -PI / 2, 0), bevel: 0.03 },
      );
    add('arm' + n, 'blue', 'upper arm');
    parts.push(
      ...pin('arm' + n, { from: [-0.37, -UPPER, 0], to: [0.37, -UPPER, 0], r: 0.12, caps: 0.18, n: 14, kind: 'blue' }),
    );
    b.turned(
      [
        [0.27, -0.42],
        [0.27, -0.3, 1],
        [0.27, 0.0],
      ],
      18,
      { at: at(S[0] - s * 0.04, S[1], S[2], 0, 0, (s * PI) / 2) },
    );
    add('body', 'black', 'socket');
    biceps[n] = rubber(
      lathe(
        [
          [0, -0.52],
          [0.15, -0.5],
          [0.28, -0.38],
          [0.37, -0.2],
          [0.405, 0],
          [0.37, 0.2],
          [0.28, 0.38],
          [0.15, 0.5],
          [0, 0.52],
        ],
        16,
      ),
      { color: '#1746b4' },
    );
    own('arm' + n, biceps[n], 'biceps', [S[0], S[1] - 0.72, S[2] - 0.24]);
    b.turned(
      [
        [0.2, -0.2],
        [0.24, -0.16, 1],
        [0.24, 0.16, 1],
        [0.2, 0.2],
      ],
      16,
      { at: at(...E, 0, 0, PI / 2) },
    );
    b.block(
      [-1, 1]
        .flatMap((x) =>
          [-1, 1].flatMap((z) => [
            [x * 0.19, -0.05, z * 0.19],
            [x * 0.4, -0.55, z * 0.4],
            [x * 0.32, -1.06, z * 0.32],
          ]),
        )
        .map(([x, y, z]) => [E[0] + x, E[1] + y, E[2] + z]),
      { bevel: 0.06 },
    );
    add('fore' + n, 'blue', 'forearm');
    b.turned(
      [
        [0.32, -1.24],
        [0.37, -1.21, 1],
        [0.37, -1.01, 1],
        [0.32, -0.98],
      ],
      14,
      { at: at(...E) },
    );
    add('fore' + n, 'blue', 'cuff');
    // The fist: palm, four fingers, a thumb across them.
    b.box(F[0], F[1] + 0.06, F[2] + 0.08, 0.8, 0.62, 0.5, { bevel: 0.06 });
    for (let i = 0; i < 4; i++)
      b.box(F[0] - 0.291 + i * 0.194, F[1] - 0.04, F[2] - 0.25, 0.182, 0.58, 0.4, { bevel: 0.045 });
    b.box(F[0] - s * 0.34, F[1] + 0.08, F[2] - 0.4, 0.28, 0.25, 0.36, { bevel: 0.05 });
    add('fist' + n, 'blue', 'fist');
  }

  // ---- for later: a brass cup and a jaw full of golden berries
  b.turned(
    [
      [0, 0.02],
      [0.34, 0, 1],
      [0.38, 0.04, 1],
      [0.44, 0.7, 1],
      [0.41, 0.72, 1],
      [0.35, 0.1],
      [0, 0.09],
    ],
    18,
    { at: at(...CUP) },
  );
  add('cup', 'brass', 'cup', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  const juice = own(
    'cup',
    new T.Mesh(
      new T.CircleGeometry(1, 24).rotateX(-PI / 2),
      new T.MeshPhysicalMaterial({ color: '#f59a12', roughness: 0.1, clearcoat: 1 }),
    ),
    'juice',
    CUP,
  );
  juice.visible = false;
  const berries = own(
    'sponge',
    new T.Mesh(
      mergeGeometries(
        [
          [-0.52, 0.3, 0.1],
          [0.08, 0.3, 0.36],
          [0.6, 0.3, -0.05],
          [0.02, 0.3, -0.36],
          [-0.2, 0.78, 0.02],
          [0.36, 0.76, 0.08],
        ].map(([x, y, z], i) => new T.SphereGeometry(0.31 - (i % 3) * 0.015, 10, 7).translate(x, y, z)),
      ),
      new T.MeshPhysicalMaterial({ color: '#f39a12', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 }),
    ),
    'berries',
    W.sponge,
  );
  berries.castShadow = berries.receiveShadow = true;
  berries.visible = false;

  // ---- what he works with
  const sponge = own('sponge', makeSponge(), 'sponge', W.sponge);
  sponge.squash(SPONGE.h);
  const h = TANK.y1 - TANK.y0 + 0.02,
    tank = own('body', glass(new T.CylinderGeometry(0.96, 0.96, h - 0.04, 40, 1, true), { strength: 0.12 }), 'glass', [
      0,
      (TANK.y0 + TANK.y1) / 2 - 0.02,
      MID,
    ]);
  const slime = own('body', liquid(new T.CylinderGeometry(TANK.r, TANK.r, h, 32, 1), { glow: 0.16 }), 'slime', [
    0,
    (TANK.y0 + TANK.y1) / 2,
    MID,
  ]);
  {
    const m = slime.material,
      old = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      old(s);
      m.userData.u = s.uniforms;
      slime.tone?.(slime.juice ?? 0, true);
    };
    const a = [new T.Color('#7be314'), new T.Color('#1f7a06')],
      j = [new T.Color('#ffb21c'), new T.Color('#c25a04')],
      c = new T.Color();
    slime.tone = (k, force) => {
      if (k === slime.juice && !force) return;
      slime.juice = k;
      const u = m.userData.u;
      if (!u) return;
      for (const [i, n] of [
        [0, 'uTop'],
        [1, 'uDeep'],
      ]) {
        c.copy(a[i]).lerp(j[i], k);
        u[n].value.set(c.r, c.g, c.b);
      }
    };
  }
  const stream = new Tube(10, 0.2, goo({ glow: 0.16 }), 10);
  own('body', stream.mesh, 'stream', TURN);
  const pour = new Tube(12, 0.12, goo({ glow: 0.16 }), 8);
  own('body', pour.mesh, 'pour', TURN);
  const wave = own('ground', makeWave(), 'wave'),
    bubble = own('body', glass(new T.SphereGeometry(1, 14, 8), { tint: '#8df03a', strength: 0.3 }), 'bubble', NOZZLE);
  bubble.visible = false;
  const drops = own(
    'ground',
    new T.InstancedMesh(round(new T.IcosahedronGeometry(1, 0)), goo({ glow: 0.12 }), 38),
    'drops',
  );
  drops.frustumCulled = false;
  drops.castShadow = true;

  const m = (kind, n, a, q, w, power, x) =>
    mark(kind, nodes, n, local(n, a), q && local(n, q), w, power, x && local(n, x));
  const mine = [
    // His forehead has been under many things. A scratch, and a knock on the corner of the plate.
    m('knock', 'head', [1.3, 7.3, 1.66], [1.5, 7.1, 1.42], 0.2, 1, [1.18, 7.42, 1.42]),
    m('cut', 'head', [0.55, 5.32, 1.66], [0.86, 5.6, 1.66], 0.013, 0.8),
    m('dent', 'head', [1.55, 5.4, 0.2], null, 0.3, 0.9),
    m('scrape', 'head', [-1.62, 6.8, -0.1], [-1.62, 6.6, 0.5], 0.08, 0.9),
    m('crush', 'head', [-0.95, 6.4, -0.87], null, 0.2, 0.9),
    // The lower jaw is where it all lands: chips along the lip, slime has run and dried.
    m('chip', 'body', [-1.1, 3.3, 1.5], [-0.7, 3.32, 1.5], 0.08, 1),
    m('chip', 'body', [0.75, 3.3, 1.5], [1.0, 3.31, 1.5], 0.075, 1),
    m('dent', 'body', [0.92, 3.9, -1.4], null, 0.3, 0.9),
    m('scrape', 'body', [-0.93, 4.2, -1.1], [-0.93, 3.7, -1.6], 0.09, 0.8),
    m('drip', 'body', [0.82, 3.2, 1.52], [0.82, 2.95, 1.52], 0.03, 0.8),
    // What he does all day: the lower rim of the head goes down on the block, the bow goes first through every wall, the fists hold it still.
    mark('knock', nodes, 'head', [-1.35, -0.38, 2.7], [1.35, -0.38, 2.7], 0.3, 1, [1.55, -0.3, 1.5]),
    mark('knock', nodes, 'head', [-1.55, 2.3, 2.6], [-1.3, 2.55, 0.6], 0.26, 0.9, [1.5, 2.4, -0.9]),
    mark('knock', nodes, 'base', [-1.08, 1.05, 1.5], [1.08, 1.05, 1.5], 0.28, 1, [0.95, 0.5, 1.5]),
    mark('knock', nodes, 'base', [-1.08, 1.05, -1.65], [1.08, 1.05, -1.65], 0.26, 0.9),
    mark('scrape', nodes, 'base', [-0.75, 0.9, 1.55], [-0.2, 0.75, 1.55], 0.09, 0.9),
    mark('dent', nodes, 'base', [0.35, 0.75, 1.55], null, 0.3, 0.9),
    ...[
      [-1.05, -0.45, 1.0, 1.47],
      [0.05, 0.4, 1.0, 1.47],
      [0.7, 1.05, 1.0, 1.47],
      [-0.6, 0.1, 0.6, 1.51],
      [0.55, 1.0, 0.6, 1.51],
    ].map(([x, u, y, z], i) =>
      mark('chip', nodes, 'base', [x, y, z], [u, y, z], [0.085, 0.05, 0.075, 0.06, 0.08][i], 1),
    ),
    ...['L', 'R'].map((n) => mark('knock', nodes, 'fist' + n, [-0.3, -0.2, -0.55], [0.3, 0.2, -0.55], 0.2, 0.9)),
    m('scuff', 'fistL', [1.95, 0.1, -0.45], [1.5, 0.1, -0.45], 0.09, 0.9),
  ];
  const wear = wearOf(
    nodes,
    parts.filter(
      (p) =>
        ![
          'ribs',
          'cylinder seat',
          'axle beam',
          'socket',
          'turntable',
          'gasket',
          'lock seat',
          'tank rings',
          'barrel',
          'deck',
          'cuff',
          'upper arm',
          'pin',
          'cap',
          'forearm',
        ].includes(p.name),
    ),
    { room: 96 - mine.length, amount: 0.6 },
  );
  rub(parts);
  for (const p of parts)
    if (['juice', 'glass', 'slime', 'stream', 'pour', 'wave', 'bubble', 'drops'].includes(p.name))
      p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  return {
    nodes,
    parts,
    face,
    treads,
    sponge,
    berries,
    juice,
    slime,
    tank,
    stream,
    pour,
    wave,
    bubble,
    drops,
    biceps,
    // His weapon hangs on the press lock; under it the platen on its two pistons.
    mounts: [
      { node: 'lock', at: [0, 0, 0.1], r: 0.52 },
      { node: 'platen', at: [0, 0.1, 0.9], r: 0.6 },
    ],
    core: { node: 'head', at: local('head', [0, 6.17, 1.66]), r: 1.2 },
    marks: [...mine, ...wear],
    sockets: [
      { fx: 'steam', node: 'valve', live: 'steam', o: { at: [0, 0.3, 0], r: 0.24 } },
      { fx: 'steam', node: 'lock', live: 'sizzle', o: { at: [0, 0.2, 0.3], r: 0.22 } },
      { fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 3.0, 1.4], r: 1.3, size: 0.34 } },
    ],
  };
}
// Ratchet teeth: steep on one side, so the wheel holds one way.
function cog12(r0, r1, n = 10) {
  const p = [];
  for (let i = 0; i < n; i++)
    for (const [k, r] of [
      [0, r0],
      [0.12, r1],
      [0.32, r1],
      [0.8, r0 + 0.02],
    ]) {
      const a = -((i + k) / n) * 2 * PI;
      p.push([r * cos(a), r * sin(a)]);
    }
  return p;
}
