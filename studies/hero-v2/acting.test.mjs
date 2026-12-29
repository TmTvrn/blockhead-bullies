// node --test acting.test.mjs     needs `npm ci` in game/ (esbuild). REPORT=1 prints every play, ONLY=run,box picks some.
// Plays every move, fidget and still, and measures on the real meshes how deep one part of him sinks into another.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)),
  modules = here + '../../game/node_modules',
  { build } = createRequire(new URL('../../game/package.json', import.meta.url))('esbuild');
const { outputFiles } = await build({
  stdin: {
    contents:
      "export * as T from 'three'; export { makeBody, REST, SEAT } from './body.js'; export { makeHands } from './hands.js'; export { makeHorn } from './horn.js'; export { makeFace } from './face.js'; export { makeMoves } from './moves.js'; export { makePlace } from './place.js'; export { makeActing } from './acting.js'; export { plays } from './bench/plays.js';",
    resolveDir: here,
  },
  bundle: true,
  write: false,
  format: 'esm',
  nodePaths: [modules],
  plugins: [
    {
      name: 'no-pictures',
      setup(b) {
        b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
        b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
      },
    },
  ],
});
const { T, makeBody, REST, SEAT, makeHands, makeHorn, makeFace, makeMoves, makePlace, makeActing, plays } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
const { min, max, hypot, floor, ceil, sqrt, abs } = Math,
  V = () => new T.Vector3();

// ---- a solid as a grid of distances: its skin is laid out as cells, what can not be reached from outside is inside.
const H = 0.024;
function grid(tris) {
  const box = new T.Box3(),
    v = V();
  for (const t of tris) for (let i = 0; i < 9; i += 3) box.expandByPoint(v.set(t[i], t[i + 1], t[i + 2]));
  const lo = box.min.subScalar(H * 4).toArray(),
    n = box.max
      .addScalar(H * 4)
      .toArray()
      .map((x, i) => ceil((x - lo[i]) / H)),
    [nx, ny, nz] = n,
    size = nx * ny * nz,
    far = new Float32Array(size).fill(1e6),
    cell = (x, y, z) => floor((x - lo[0]) / H) + nx * (floor((y - lo[1]) / H) + ny * floor((z - lo[2]) / H));
  for (const t of tris) {
    const e1 = hypot(t[3] - t[0], t[4] - t[1], t[5] - t[2]),
      e2 = hypot(t[6] - t[0], t[7] - t[1], t[8] - t[2]),
      e3 = hypot(t[6] - t[3], t[7] - t[4], t[8] - t[5]),
      m = max(1, ceil((max(e1, e2, e3) / H) * 1.9));
    for (let i = 0; i <= m; i++)
      for (let j = 0; j <= m - i; j++) {
        const a = i / m,
          b = j / m,
          c = 1 - a - b;
        far[cell(a * t[0] + b * t[3] + c * t[6], a * t[1] + b * t[4] + c * t[7], a * t[2] + b * t[5] + c * t[8])] = 0;
      }
  }
  const out = new Uint8Array(size),
    stack = [0];
  out[0] = 1;
  while (stack.length) {
    const i = stack.pop(),
      x = i % nx,
      y = floor(i / nx) % ny,
      z = floor(i / (nx * ny));
    for (const [k, ok] of [
      [i - 1, x > 0],
      [i + 1, x < nx - 1],
      [i - nx, y > 0],
      [i + nx, y < ny - 1],
      [i - nx * ny, z > 0],
      [i + nx * ny, z < nz - 1],
    ])
      if (ok && !out[k] && far[k] > 0) {
        out[k] = 1;
        stack.push(k);
      }
  }
  // Distance to the skin, one axis after the other (Felzenszwalb).
  const line = (at, step, len) => {
    const f = new Float64Array(len),
      q = new Int32Array(len),
      z = new Float64Array(len + 1);
    for (let i = 0; i < len; i++) f[i] = far[at + i * step];
    let k = 0;
    z[0] = -1e9;
    z[1] = 1e9;
    for (let i = 1; i < len; i++) {
      let s;
      for (;;) {
        s = (f[i] + i * i - f[q[k]] - q[k] * q[k]) / (2 * i - 2 * q[k]);
        if (s > z[k] || k === 0) break;
        k--;
      }
      if (s <= z[k]) {
        q[k] = i;
        z[k + 1] = 1e9;
        continue;
      }
      q[++k] = i;
      z[k] = s;
      z[k + 1] = 1e9;
    }
    k = 0;
    for (let i = 0; i < len; i++) {
      while (z[k + 1] < i) k++;
      far[at + i * step] = (i - q[k]) ** 2 + f[q[k]];
    }
  };
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) line(nx * (y + ny * z), 1, nx);
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) line(x + nx * ny * z, nx, ny);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) line(x + nx * y, nx * ny, nz);
  for (let i = 0; i < size; i++) far[i] = sqrt(far[i]) * H * (out[i] ? 1 : -1);
  // Depth of a point inside, 0 outside.
  return (p) => {
    const x = floor((p.x - lo[0]) / H),
      y = floor((p.y - lo[1]) / H),
      z = floor((p.z - lo[2]) / H);
    return x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? 0 : max(0, -far[x + nx * (y + ny * z)]);
  };
}
const trisOf = (gs) =>
  gs.flatMap(({ g, at = (i, v) => v.fromBufferAttribute(g.attributes.position, i) }) => {
    const r = [],
      v = V(),
      n = g.index?.count ?? g.attributes.position.count;
    for (let i = 0; i < n; i += 3) {
      const t = [];
      for (let k = 0; k < 3; k++) {
        at(g.index ? g.index.getX(i + k) : i + k, v);
        t.push(v.x, v.y, v.z);
      }
      r.push(t);
    }
    return r;
  });
const thin = (list, gap = 0.045) => {
  const seen = new Set(),
    r = [];
  for (const p of list) {
    const k = [p.x, p.y, p.z].map((x) => Math.round(x / gap)).join();
    if (!seen.has(k)) {
      seen.add(k);
      r.push(p.clone());
    }
  }
  return r;
};
const pointsOf = (gs) =>
  thin(
    gs.flatMap(({ g, at = (i, v) => v.fromBufferAttribute(g.attributes.position, i) }) =>
      Array.from({ length: g.attributes.position.count }, (_, i) => at(i, V())),
    ),
  );

const body = makeBody(),
  hands = makeHands(),
  horn = makeHorn(),
  face = makeFace(),
  SOFT = new Set(['portal', 'emitter']),
  of = (list, node, side) =>
    list
      .filter((p) => p.geometry && p.node === node && (!side || p.side === side) && !SOFT.has(p.name))
      .map((p) => ({ g: p.geometry }));
const solid = (gs) => ({ deep: grid(trisOf(gs)), pts: pointsOf(gs) });
const PARTS = {
  bowl: solid(of(body.parts, 'body')),
  head: solid([...of(body.parts, 'head'), ...of(horn.parts, 'head').filter((x) => x.g !== horn.mesh.geometry)]),
  bootR: solid(of(body.parts, 'boot', -1)),
  bootL: solid(of(body.parts, 'boot', 1)),
};
// The gloves at six stages of closing, cuffs where the wrist puts them.
const STAGES = 5,
  mitt = [-1, 1].map((side, i) => {
    const all = hands.parts.filter((p) => p.side === side && p.geometry),
      group = new T.Group(),
      mesh = all.map((p) => {
        const m = new T.Mesh(p.geometry);
        m.name = p.name;
        group.add(m);
        return m;
      });
    hands.hands[i].bind(group);
    return Array.from({ length: STAGES + 1 }, (_, k) => {
      hands.hands[i].close(k / STAGES);
      return solid(
        mesh.map((m) => ({
          g: m.geometry,
          at: (n, v) => {
            m.getVertexPosition(n, v);
            return m.matrixAutoUpdate ? v : v.applyMatrix4(m.matrix);
          },
        })),
      );
    });
  });
console.log(`# measured to about ${H} units (${(H * 0.43 * 1000).toFixed(0)} mm at his 1.7 m)`);

function hero(calm) {
  const root = new T.Group(),
    node = {};
  for (const n of ['body', 'head', 'bootL', 'bootR', 'handL', 'handR']) root.add((node[n] = new T.Group()));
  const shut = [0, 0],
    rig = {
      nodes: { root, ...node },
      hands: [0, 1].map((i) => ({ close: (t) => (shut[i] = t) })),
      REST,
      horn: {},
      wind() {},
    };
  return { rig, node, root, shut, acting: makeActing(rig, calm) };
}
const M = new T.Matrix4(),
  p = V(),
  a = V(),
  b = V(),
  c = V(),
  d = V();
// How deep the points of one lie in the other, either way round.
function overlap(A, na, B, nb) {
  let most = 0;
  for (const [P, np, Q, nq] of [
    [A, na, B, nb],
    [B, nb, A, na],
  ]) {
    M.copy(nq.matrixWorld).invert().multiply(np.matrixWorld);
    for (const v of P.pts) {
      p.copy(v).applyMatrix4(M);
      most = max(most, Q.deep(p));
    }
  }
  return most * na.parent.scale.x;
}
// The spring: a bent tube between the two collars.
function inCoil(A, na, { body: B, head: C }) {
  let most = 0;
  M.copy(na.matrixWorld);
  a.set(0, SEAT.bowl + 0.05, 0).applyMatrix4(B.matrixWorld);
  b.set(0, SEAT.head - 0.05, 0).applyMatrix4(C.matrixWorld);
  const len = a.distanceTo(b),
    u = c.set(0, 1, 0).transformDirection(B.matrixWorld),
    w = d.set(0, 1, 0).transformDirection(C.matrixWorld),
    mid = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8,
        q = 1 - t;
      return V()
        .addScaledVector(a, (1 + 2 * t) * q * q)
        .addScaledVector(b, t * t * (3 - 2 * t))
        .addScaledVector(u, t * q * q * len)
        .addScaledVector(w, -t * t * q * len);
    });
  const s = V();
  for (const v of A.pts) {
    p.copy(v).applyMatrix4(M);
    for (let i = 0; i < 8; i++) {
      s.subVectors(mid[i + 1], mid[i]);
      const t = V0.subVectors(p, mid[i]).dot(s) / s.lengthSq();
      if (t < 0 || t > 1) continue;
      most = max(most, 0.385 - V0.addScaledVector(s, -t).length());
    }
  }
  return most;
}
const V0 = V();
function inHorn(A, na, C) {
  let most = 0;
  M.copy(C.matrixWorld).invert().multiply(na.matrixWorld);
  for (const v of A.pts) {
    p.copy(v).applyMatrix4(M);
    for (const s of horn.uniforms.uSpine.value)
      if (s.w > 0.1 && s.z < -1.02) most = max(most, 0.9 * s.w - hypot(p.x - s.x, p.y - s.y, p.z - s.z));
  }
  return most;
}
const PAIRS = {},
  WHO = ['handR', 'handL'];
let bad = 0;
function measure(h, note, tol, me) {
  const { node, root, shut, acting } = h,
    put = (k, x) => {
      const o = (PAIRS[k] ??= { x: 0, at: '' });
      if (x > o.x) {
        o.x = x;
        o.at = note;
      }
      const r = (h.rows[k] ??= { x: 0, at: '' });
      if (x > r.x) {
        r.x = x;
        r.at = note;
      }
    };
  root.updateMatrixWorld(true);
  root.matrixWorld.identity();
  for (const n of Object.values(node)) {
    n.updateMatrix();
    n.matrixWorld.copy(n.matrix);
    for (const x of n.matrix.elements) if (!Number.isFinite(x)) bad++;
  }
  const G = [0, 1].map((i) => mitt[i][Math.round(shut[i] * STAGES)]),
    away = [0, 1].map((i) => (me?.fists?.[i].away ? me.fists[i].phase : '')),
    join = acting.S.join ?? 0;
  for (const i of [0, 1]) {
    const n = node[WHO[i]];
    G[i].node = n;
    for (const k of ['bowl', 'head']) put('glove in ' + k, overlap(G[i], n, PARTS[k], node[k === 'bowl' ? 'body' : k]));
    put('glove in spring', inCoil(G[i], n, node));
    put('glove in horn', inHorn(G[i], n, node.head));
    // Under his own soles the palms push him up: that is a touch.
    for (const k of ['bootR', 'bootL'])
      put(away[i] === 'under' ? 'glove under boot (touch)' : 'glove in boot', overlap(G[i], n, PARTS[k], node[k]));
    const k = i ? 'bootL' : 'bootR';
    put('boot in bowl', overlap(PARTS[k], node[k], PARTS.bowl, node.body));
    put('boot in head', overlap(PARTS[k], node[k], PARTS.head, node.head));
    put('boot in spring', inCoil(PARTS[k], node[k], node));
  }
  put(
    join > 0.3 || away[0] === 'clap' ? 'glove in glove (clasped)' : 'glove in glove',
    overlap(G[0], node.handR, G[1], node.handL),
  );
  put('boot in boot', overlap(PARTS.bootR, node.bootR, PARTS.bootL, node.bootL));
  put('bowl in head', overlap(PARTS.bowl, node.body, PARTS.head, node.head));
  // Air between the bowl's lowest point and the rim of a boot that stands flat.
  for (const k of ['bootR', 'bootL'])
    if (node[k].position.y < 0.02 && abs(node[k].matrix.elements[6]) < 0.1) {
      let low = 9;
      for (const v of PARTS.bowl.pts) low = min(low, p.copy(v).applyMatrix4(node.body.matrix).y);
      h.air = min(h.air ?? 9, low - 0.62);
    }
  // How suddenly things move: the change of speed from picture to picture.
  if (h.dt)
    for (const [k, n] of Object.entries(node)) {
      const was = (h.was ??= {})[k],
        now = n.position,
        o = { x: now.x, y: now.y, z: now.z };
      if (was) {
        o.vx = (o.x - was.x) / h.dt;
        o.vy = (o.y - was.y) / h.dt;
        o.vz = (o.z - was.z) / h.dt;
        if (was.vx !== undefined) {
          const j = hypot(o.vx - was.vx, o.vy - was.vy, o.vz - was.vz);
          if (j > (h.jerk?.x ?? 0)) h.jerk = { x: j, at: k + ' ' + note };
        }
      }
      h.was[k] = o;
    }
}
const only = process.env.ONLY?.split(','),
  wanted = (n) => !only || only.includes(n),
  REPORT = process.env.REPORT,
  lines = [];
const say = (h, name, fps) => {
  if (REPORT)
    console.log(
      `${name}@${fps}`.padEnd(16) +
        Object.entries(h.rows)
          .filter(([, r]) => r.x > 0.03)
          .map(([k, r]) => `${k} ${r.x.toFixed(2)} (${r.at.split(' ')[1]})`)
          .join(', ') +
        `  air ${(h.air ?? 9).toFixed(3)} jerk ${h.jerk?.x.toFixed(1)} ${h.jerk?.at}`,
    );
  h.air !== undefined && (AIR = min(AIR, h.air));
};
let AIR = 9;
function runPlay(name, fps) {
  const place = makePlace(),
    moves = makeMoves(place),
    S = plays(moves, place, 1 / fps),
    o = S[name],
    h = hero(false),
    dt = 1 / fps;
  h.rows = {};
  h.dt = dt;
  const s = moves.stage.hero,
    f = o.from?.();
  if (f) {
    s.x = f.x;
    s.z = f.z;
    s.y = f.y ?? 0;
    s.yaw = f.yaw;
    if (f.y) s.state = 'air';
  }
  const step = (want, fake) => {
    let { me } = moves;
    moves.tick(dt, want);
    if (fake) me = { ...me, ...fake };
    h.acting.tick(me, dt);
    h.acting.pose(me);
    h.root.updateMatrixWorld(true);
    horn.tick(dt, h.node.head.matrixWorld, h.rig.horn);
    return me;
  };
  horn.reset();
  for (let i = 0; i < 12; i++) step({});
  if (f?.y) Object.assign(s, { y: f.y, vy: 0 });
  for (let t = 0; t < o.b + 0.9; t += dt) {
    const me = step(o.each(t), o.fake?.(t));
    measure(h, `${name} ${t.toFixed(2)}s ${me.act}`, 0, me);
  }
  say(h, name, fps);
}
const FPS = REPORT ? [60, 30] : [60, 30],
  all = Object.keys(plays(makeMoves(makePlace()), makePlace()));
for (const n of all) if (wanted(n)) for (const fps of FPS) runPlay(n, fps);
{
  const h0 = hero(false);
  for (const n of h0.acting.FIDGETS)
    if (wanted(n))
      for (const fps of FPS) {
        const h = hero(false);
        h.rows = {};
        h.dt = 1 / fps;
        horn.reset();
        for (let i = 0; i < fps; i++) h.acting.idle(1 / fps);
        h.acting.fidget(n);
        for (let i = 0; i < 4.6 * fps; i++) {
          h.acting.idle(1 / fps);
          h.root.updateMatrixWorld(true);
          horn.tick(1 / fps, h.node.head.matrixWorld, h.rig.horn);
          measure(h, `${n} ${(i / fps).toFixed(2)}s`);
        }
        say(h, n, fps);
      }
  for (const n of h0.acting.STILLS)
    if (wanted(n)) {
      const h = hero(false);
      h.rows = {};
      h.acting.still(n);
      horn.reset();
      for (let i = 0; i < 90; i++) {
        h.acting.idle(1 / 60);
        h.root.updateMatrixWorld(true);
        horn.tick(1 / 60, h.node.head.matrixWorld, h.rig.horn);
      }
      measure(h, `${n} still`);
      say(h, n, 60);
    }
}
console.log('# deepest overlap per pair, rig units');
for (const [k, o] of Object.entries(PAIRS)) console.log(`#   ${k.padEnd(26)} ${o.x.toFixed(3)}  ${o.at}`);
console.log('#   air between bowl and rim   ' + AIR.toFixed(3));

test('no wrong numbers at 30 and 60 frames a second', () => assert.equal(bad, 0));
for (const [k, o] of Object.entries(PAIRS))
  test(`${k}: about nothing`, () =>
    assert.ok(o.x <= (/touch|clasped/.test(k) ? 0.12 : 0.05), `${o.x.toFixed(3)} at ${o.at}`));
if (!only) test('the bowl floats over the cuffs of boots that stand', () => assert.ok(AIR >= 0.045, AIR.toFixed(3)));
