// What everybody stands on: glossy tiles, the melted hole, steps of foam, and three spots that acid eats.
import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { pbr } from '../common/pbr.js';
import { HOMES, SLIME, spot } from './place.js';
import { LONG, away, clamp, ease, meltedRim, nets, noise, rim, rng } from './ground-solid.js';
import { MAP, floorCoat, foamCoat, wallCoat } from './ground-shade.js';

const { sin, cos, min, max, hypot, exp, PI, abs } = Math;

// Loaves of foam: middle, half length, half width, height, turn. Each one a step up from the last.
const LOAVES = [
  { x: -2.2, z: -6.49, a: 1.32, b: 0.37, h: 0.51, t: 0.67, R: 0.17, k: 0.27 },
  { x: -3.12, z: -6.95, a: 1.19, b: 0.44, h: 0.83, t: 0.37, R: 0.19, k: 0.3 },
  { x: -4.86, z: -7.27, a: 1.24, b: 0.36, h: 1.31, t: 0.099, R: 0.22, k: 0.3 },
  { x: -6.56, z: -9.2, a: 1.09, b: 0.36, h: 1.25, t: -0.156, R: 0.22, k: 0.3 },
  { x: -4.23, z: -9.26, a: 0.7, b: 0.36, h: 0.476, t: 0, R: 0.16, k: 0.24 },
].map((l) => ({ ...l, c: cos(l.t), s: sin(l.t), dip: 0, v: 0, px: l.x, pz: l.z }));
const across = (l, x, z) => [(x - l.x) * l.c - (z - l.z) * l.s, (x - l.x) * l.s + (z - l.z) * l.c];
const solid = (l, i) => (x, y, z) => {
  const [u, v] = across(l, x, z),
    lump = (noise(x * 1.5 + i * 9, y * 1.5, z * 1.5) - 0.5) * 0.06 + (noise(x * 3.4, y * 3.4 + i * 5, z * 3.4) - 0.5) * 0.025,
    { R, k } = l;
  // Round in plan, then round over the top.
  const du = max(abs(u) - l.a + k, 0), dv = max(abs(v) - l.b + k, 0), plan = hypot(du, dv) - k + min(max(abs(u) - l.a + k, abs(v) - l.b + k), 0),
    p = plan + 0.03 * y - 0.035 * sin(PI * clamp(y / l.h)), q = y - l.h + 0.05 * hypot(u / l.a, v / l.b) ** 2;
  return hypot(max(p + R, 0), max(q + R, 0)) + min(max(p, q) + R, 0) - R - lump;
};
const TOPS = LOAVES.map(solid);
const top = (i, x, z) => {
  const l = LOAVES[i], [u, v] = across(l, x, z);
  if (abs(u) > l.a + 0.1 || abs(v) > l.b + 0.1) return null;
  let lo = 0, hi = l.h + 0.15;
  if (TOPS[i](x, 0.05, z) > 0) return null;
  for (let n = 0; n < 9; n++) {
    const m = (lo + hi) / 2;
    if (TOPS[i](x, m, z) < 0) lo = m;
    else hi = m;
  }
  const d2 = (x - l.px) ** 2 + (z - l.pz) ** 2;
  return lo - l.dip * exp(-d2 * 0.55) * ease(0, 1, lo);
};
function bread() {
  const all = LOAVES.map((l, i) => {
    const w = hypot(l.a, l.b) + 0.15,
      m = nets(TOPS[i], [l.x - w, -0.1, l.z - w], [l.x + w, l.h + 0.2, l.z + w], 0.105),
      g = new T.BufferGeometry(), n = m.pos.length / 3, shade = new Float32Array(n), nor = new Float32Array(n * 3);
    for (let j = 0; j < n; j++) {
      const p = m.pos.slice(j * 3, j * 3 + 3), k = m.nor.slice(j * 3, j * 3 + 3), s = hypot(...k) || 1;
      nor.set(k.map((c) => c / s), j * 3);
      let near = p[1] * 1.3;
      LOAVES.forEach((o, q) => q !== i && (near = min(near, TOPS[q](p[0] + (k[0] / s) * 0.12, p[1] + (k[1] / s) * 0.12, p[2] + (k[2] / s) * 0.12))));
      shade[j] = 0.9 * (1 - ease(-0.05, 0.42, near));
    }
    g.setAttribute('position', new T.Float32BufferAttribute(m.pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('shade', new T.BufferAttribute(shade, 1));
    g.setAttribute('loaf', new T.BufferAttribute(new Float32Array(n).fill(i), 1));
    g.setIndex(m.index);
    return g;
  });
  return mergeGeometries(all);
}

// Acid spots, clear of everybody.
const SPOTS = [[-6.2, -1.9], [4.6, -1.4], [12.2, -6.6]].map(([x, z], i) => ({ x, z, i, heat: 0, open: 0, v: 0, hold: 0, rest: 0, shown: -1 }));
const WIDE = 1.75, BITE = 1.02, ROUND = 64, RINGS = 16;
const bite = (i, a) => BITE + 0.09 * sin(a * 3 + i * 2) + 0.05 * sin(a * 7 + i);
const tear = (i, a) => 0.34 + 0.5 * (0.5 + 0.5 * sin(a * 5 + i * 2.1)) ** 3 + 0.26 * (0.5 + 0.5 * sin(a * 8 + i + 1)) ** 4;

function near() {
  const w = 216, h = 144, data = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = MAP.x + ((i + 0.5) / w) * MAP.w, z = MAP.z + ((j + 0.5) / h) * MAP.d, o = (j * w + i) * 4;
      let foam = 9;
      TOPS.forEach((f) => (foam = min(foam, f(x, 0.12, z))));
      data[o] = clamp((away(x, z) + 1) / 4) * 255;
      data[o + 1] = clamp(foam / 2) * 255;
      data[o + 3] = 255;
    }
  const t = new T.DataTexture(data, w, h);
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}
const ring = (x, z, r, n) => Array.from({ length: n }, (_, i) => new T.Vector2(x + r * cos((i / n) * 2 * PI), -(z + r * sin((i / n) * 2 * PI))));

function screwShape() {
  const p = [[0, 0.1], [0.05, 0.1], [0.11, 0.09], [0.16, 0.066], [0.187, 0.035], [0.192, 0.012], [0.186, 0], [0.07, -0.005], [0.066, -0.02], [0.066, -0.5], [0.03, -0.55], [0, -0.55]];
  return new T.LatheGeometry(p.reverse().map(([x, y]) => new T.Vector2(x, y)), 16);
}
// The recess of a screw is cut into its normal, which has to turn along with the screw.
const steelTurn = (mist) => (s) => {
  s.vertexShader = 'varying mat3 vTurn;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vTurn=mat3(viewMatrix)*mat3(modelMatrix)*mat3(instanceMatrix);\n#include <begin_vertex>');
  s.fragmentShader = s.fragmentShader.replace('totalEmissiveRadiance+=gG;', 'normal=normalize(normal+normalize(vTurn*vec3(gL.x,gL.y,gL.z)+1e-6)*length(gL));');
  mist(s);
};
const steel = (mist) =>
  pbr({
    color: '#a9a3b4', color2: '#7f7888', metalness: 1, roughness: 0.26, vary: 0.16, scratches: 0, scale: 5, grain: 40, height: 0, world: false, grime: 0.5, grimeColor: '#2a1d33', dust: 0, envMapIntensity: 1.5, key: 'screw',
    paint: `float r=length(p.xz),cr=min(abs(p.x),abs(p.z)),ln=max(abs(p.x),abs(p.z)),px=fwidth(r);
      float cut2=(1.-smoothstep(.016-ln*.05,.026-ln*.05+px,cr))*(1.-smoothstep(.085,.10+px,ln))*step(.05,p.y);
      vec3 d_=abs(p.x)<abs(p.z)?vec3(sign(p.x),0.,0.):vec3(0.,0.,sign(p.z));float wall=smoothstep(.006,.016,cr)*(1.-smoothstep(.018,.032,cr))*(1.-smoothstep(.085,.10,ln))*step(.05,p.y);gL=-d_*wall*.8;col*=1.-cut2*.82;rough+=cut2*.3;metal*=1.-cut2*.5;
      float th=sin(p.y*95.+atan(p.z,p.x))*step(p.y,-.03);gL.y+=th*.5;col*=1.+th*.25;`,
    head: 'varying mat3 vTurn;vec3 gL=vec3(0.);',
    mist: steelTurn(mist),
  });

export function makeGround({ mist, scene }) {
  const root = new T.Group(),
    uni = { uNear: { value: near() }, uPink: { value: new T.Vector4() }, uToy: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, uTime: { value: 0 } },
    coat = floorCoat(mist, uni),
    add = (g, m, cast = false) => {
      const o = new T.Mesh(g, m);
      o.receiveShadow = true;
      o.castShadow = cast;
      root.add(o);
      return o;
    };

  // ---- the floor and the lip, one skin
  const s = new T.Shape([[-34, -46], [34, -46], [34, 18], [-34, 18]].map(([x, z]) => new T.Vector2(x, -z)));
  s.holes.push(new T.Path(Array.from({ length: 200 }, (_, i) => rim((i / 200) * LONG, 0.52)).map((p) => new T.Vector2(p.x, -p.z))));
  for (const o of SPOTS) s.holes.push(new T.Path(ring(o.x, o.z, WIDE, ROUND)));
  const flat = new T.ShapeGeometry(s).rotateX(-PI / 2);
  flat.deleteAttribute('uv');
  flat.setAttribute('lip', new T.BufferAttribute(new Float32Array(flat.attributes.position.count), 1));
  const lip = meltedRim(SLIME);
  add(mergeGeometries([flat, lip.g]), coat);

  // ---- shaft, and the wells under the spots
  const strip = (at, n, ys) => {
    const g = new T.PlaneGeometry(1, 1, n, ys.length - 1), p = g.attributes.position;
    for (let j = 0; j < ys.length; j++) for (let i = 0; i <= n; i++) p.setXYZ(j * (n + 1) + i, ...at(i / n, ys[j]));
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    return g;
  };
  const wells = SPOTS.flatMap((o) => [
    strip((u, y) => [o.x + 1.3 * cos(u * 2 * PI), y, o.z + 1.3 * sin(u * 2 * PI)], 32, [-0.44, -1, SLIME - 0.1]),
    new T.CircleGeometry(1.31, 32).rotateX(-PI / 2).translate(o.x, SLIME, o.z).deleteAttribute('uv'),
  ]);
  // The shaft under the slab is wider than the hole and rounder: seen from its middle, as far out as the rim ever
  // reaches in that direction, and farther still behind on the left.
  const C = [4.9, -9.9], far = Array.from({ length: 180 }, () => 0);
  for (let i = 0; i < 1200; i++) {
    const q = rim((i / 1200) * LONG, 0.6), a = Math.atan2(q.z - C[1], q.x - C[0]), l = hypot(q.x - C[0], q.z - C[1]);
    for (let k = -9; k <= 9; k++) { const at = (((Math.round((a / (2 * PI)) * 180) + k) % 180) + 180) % 180; far[at] = max(far[at], l * cos(k * 0.035)); }
  }
  const shaft = (u) => {
    let l = 0;
    for (let k = -6; k <= 6; k++) l += far[(((Math.round(u * 180) + k) % 180) + 180) % 180] / 13;
    const a = u * 2 * PI, d = hypot(cos(a) + 0.72, sin(a) + 0.7);
    l += 1.1 * exp(-d * d * 3);
    return { x: C[0] + cos(a) * l, z: C[1] + sin(a) * l };
  };
  add(mergeGeometries([strip((u, y) => { const p = shaft(1 - u); return [p.x, y, p.z]; }, 180, [-0.2, -0.7, -1.2, -1.8, SLIME - 0.4]), ...wells]), wallCoat(mist));

  // ---- foam
  const give = { value: LOAVES.map(() => new T.Vector4()) },
    crust = foamCoat(mist, { uGive: give });
  add(bread(), crust, true);
  const r = rng(5), m4 = new T.Object3D();
  const crumbShape = mergeVertices(new T.IcosahedronGeometry(1, 2).deleteAttribute('uv').deleteAttribute('normal'));
  {
    const p = crumbShape.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i), k = 0.72 + 0.55 * noise(v.x * 1.1 + 4, v.y * 1.1 + 4, v.z * 1.1 + 4);
      p.setXYZ(i, v.x * k, v.y * k * 0.72, v.z * k);
    }
    crumbShape.computeVertexNormals();
  }
  const crumbs = new T.InstancedMesh(crumbShape, foamCoat(mist, { uGive: { value: LOAVES.map(() => new T.Vector4()) } }), 4);
  [[-7.4, -6.6, 0.2], [2.4, -3.8, 0.12], [-9.4, -5.6, 0.16], [6.5, -2.6, 0.1]].forEach(([x, z, k], i) => {
    m4.position.set(x, k * 0.5, z);
    m4.rotation.set(r() * 0.4, r() * 6, r() * 0.4);
    m4.scale.setScalar(k);
    m4.updateMatrix();
    crumbs.setMatrixAt(i, m4.matrix);
  });
  crumbs.receiveShadow = true;
  root.add(crumbs);

  // ---- screws set in the floor, the big one in the lip, and a few that got away
  const set = [[543, 842]].map(([x, y]) => spot(x, y)).map((p) => [p.x, p.z]);
  set.push([-3.2, -4.3], [2.6, -5.2], [6.9, -5.6], [9.3, -6.4], [12.4, -9.6], [12.5, -13.2], [-8.9, -4.2], [0.2, 0.4], [-3.4, -17.6], [3.4, -18.4]);
  const loose = [[1.4, -4.4, 0.7, 1], [3.2, -5.6, 1.9, 1.15], [-7.9, -5.2, 4, 1.2]],
    screws = new T.InstancedMesh(screwShape(), steel(mist), set.length + loose.length + 1);
  let n = 0;
  const screw = () => (m4.updateMatrix(), screws.setMatrixAt(n++, m4.matrix));
  for (const [x, z] of set) {
    if (away(x, z) < 0.4) m4.position.set(rimOut(x, z)[0], 0, rimOut(x, z)[1]);
    else m4.position.set(x, 0, z);
    m4.rotation.set(0, r() * 6, 0);
    m4.scale.setScalar(1 + r() * 0.15);
    screw();
  }
  for (const [x, z, a, k] of loose) {
    m4.position.set(x, 0.12 * k, z);
    m4.rotation.set(PI / 2 - 0.3, 0, a, 'YXZ');
    m4.rotation.set(1.25, a, 0, 'YXZ');
    m4.scale.setScalar(k);
    screw();
  }
  {
    const q = rim(lip.screw, lip.face(lip.screw, -0.42) - 0.02);
    m4.position.set(q.x, -0.42, q.z);
    m4.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-q.nx, 0.12, -q.nz).normalize());
    m4.scale.setScalar(1.05);
    screw();
  }
  screws.receiveShadow = true;
  root.add(screws);

  // ---- the spots that melt
  const skin = new T.BufferGeometry(), per = (RINGS + 1) * ROUND, idx = [];
  for (const o of SPOTS)
    for (let j = 0; j < RINGS; j++)
      for (let i = 0; i < ROUND; i++) {
        const b = o.i * per, p = b + j * ROUND + i, q = b + j * ROUND + ((i + 1) % ROUND);
        idx.push(p, p + ROUND, q, q, p + ROUND, q + ROUND);
      }
  for (const [k, c] of [['position', 3], ['normal', 3], ['lip', 1], ['warm', 1]]) skin.setAttribute(k, new T.BufferAttribute(new Float32Array(per * SPOTS.length * c), c));
  skin.setIndex(idx);
  const sheet = add(skin, coat);
  sheet.frustumCulled = false;
  function shape(o, time) {
    const { position: p, lip: l, warm: w } = skin.attributes, e = ease(0, 1, o.open), dip = 0.2 * o.heat + 0.12 * e;
    for (let j = 0; j <= RINGS; j++) {
      const t = 1 - j / RINGS; // 1 at the outside
      for (let i = 0; i < ROUND; i++) {
        const a = (i / ROUND) * 2 * PI, k = o.i * per + j * ROUND + i, R = bite(o.i, a), rim0 = 0.45;
        const wob = o.heat * 0.03 * sin(time * 7 + a * 3 + t * 9) * (1 - t);
        const r0 = t * WIDE, y0 = -dip * (1 - t * t) ** 2 + wob;
        let r1, y1;
        if (t > rim0) {
          const u = (t - rim0) / (1 - rim0);
          r1 = R + (WIDE - R) * u;
          y1 = -(dip + 0.1) * (1 - ease(0, 0.9, u)) + 0.06 * exp(-(((u - 0.18) / 0.14) ** 2));
        } else {
          const u = 1 - t / rim0;
          r1 = R - 0.13 * sin(min(1, u * 2.2) * PI * 0.5) + 0.1 * u * u;
          y1 = -(dip + 0.04) - tear(o.i, a) * u ** 1.3;
        }
        const x = r0 + (r1 - r0) * e;
        p.setXYZ(k, o.x + x * cos(a), y0 + (y1 - y0) * e, o.z + x * sin(a));
        l.setX(k, e * (1 - ease(rim0 - 0.05, 0.8, t)));
        const mark = exp(-(((t - 0.62) / 0.045) ** 2)) * (0.5 + 0.5 * sin(a * 12) > 0.35 ? 0.42 : 0.1);
        w.setX(k, clamp(mark * (1 - e) + 0.12 * (1 - ease(0.4, 0.8, t)) + o.heat * (1 - ease(0.35, 0.98, t)) * (1 - e * 0.55)) * (1 - ease(0.93, 1, t)));
      }
    }
    // Normals from the neighbors round about; the rings close on themselves.
    const N = skin.attributes.normal, A = p.array, q = (j, i) => (o.i * per + clamp(j, 0, RINGS) * ROUND + ((i + ROUND) % ROUND)) * 3;
    for (let j = 0; j <= RINGS; j++)
      for (let i = 0; i < ROUND; i++) {
        const a = q(j - 1, i), b = q(j === RINGS ? j - 0 : j + 1, i), c = q(j, i - 1), d = q(j, i + 1);
        const ux = A[a] - A[b], uy = A[a + 1] - A[b + 1], uz = A[a + 2] - A[b + 2], vx = A[d] - A[c], vy = A[d + 1] - A[c + 1], vz = A[d + 2] - A[c + 2];
        let nx = uz * vy - uy * vz, ny = ux * vz - uz * vx, nz = uy * vx - ux * vy, k = hypot(nx, ny, nz);
        nx = -nx; nz = -nz;
        if (k < 1e-7 || j === 0) ((nx = 0), (ny = 1), (nz = 0), (k = 1));
        N.setXYZ(q(j, i) / 3, nx / k, ny / k, nz / k);
      }
    for (const v of Object.values(skin.attributes)) v.needsUpdate = true;
  }
  SPOTS.forEach((o) => shape(o, 0));

  // ---- who stands about, for the mirror
  const homes = [HOMES.saw, HOMES.bomb, HOMES.walker], tall = [3.1, 3.4, 7.2], who = [null, null, null];
  function cast(me) {
    if (me) uni.uToy.value[0].set(me.x, me.y, me.z, 2.9);
    homes.forEach((h, i) => {
      who[i] ??= scene?.children.find((o) => o.isGroup && o !== root.parent && hypot(o.position.x - h.x, o.position.z - h.z) < 0.02) ?? null;
      const o = who[i]?.position ?? h;
      uni.uToy.value[i + 1].set(o.x, o.y, o.z, tall[i]);
    });
  }
  cast();
  const air = { was: false, y: 0, vy: 0 };
  // A hole that is open now, for whoever decides where one can stand: true over a melted spot.
  const pit = (x, z) => SPOTS.some((o) => o.open > 0.55 && hypot(x - o.x, z - o.z) < BITE - 0.1);

  return {
    root,
    pit,
    spots: SPOTS,
    steps: LOAVES.map((_, i) => (x, z) => top(i, x, z)),
    blocks: [],
    glow(x, y, z, power) {
      uni.uPink.value.set(x, y, z, power);
    },
    quality() {},
    update(dt, time, still, me) {
      uni.uTime.value = still ? 0 : time;
      cast(me);
      if (!me) return;
      const landed = air.was && !me.air, fall = air.vy;
      if (dt > 0) air.vy = (me.y - air.y) / dt;
      air.y = me.y;
      air.was = me.air;
      // Foam gives, swings past, and creeps back.
      let on = -1, best = -1;
      if (!me.air) LOAVES.forEach((l, i) => { const h = top(i, me.x, me.z); if (h !== null && h > best && abs(h - me.y) < 0.4) ((best = h), (on = i)); });
      LOAVES.forEach((l, i) => {
        if (i === on) {
          l.px += (me.x - l.px) * min(1, dt * 14);
          l.pz += (me.z - l.pz) * min(1, dt * 14);
          if (landed) {
            l.px = me.x;
            l.pz = me.z;
            l.v += min(3.2, max(0, -fall) * 0.22) * (still ? 0.35 : 1);
          }
        }
        const goal = i === on ? 0.13 * min(1, l.h) : 0, stiff = i === on ? 150 : 46, drag = still ? 22 : i === on ? 8.5 : 6;
        for (let left = min(dt, 0.1); left > 1e-6; left -= 1 / 120) {
          const h = min(left, 1 / 120);
          l.v += ((goal - l.dip) * stiff - l.v * drag) * h;
          l.dip = clamp(l.dip + l.v * h, -0.08, l.h * 0.42);
        }
        give.value[i].set(l.px, l.pz, l.dip, 0);
      });
      // Acid: a warning first, then the hole, and later it grows shut.
      for (const o of SPOTS) {
        const here = !me.air && abs(me.y) < 0.5 && hypot(me.x - o.x, me.z - o.z) < 1.05;
        o.rest = max(0, o.rest - dt);
        if (o.hold > 0) o.hold -= dt;
        else o.heat = clamp(o.heat + (here && !o.rest ? dt / 1.6 : -dt / 1.4));
        if (o.heat >= 1 && !o.rest) ((o.hold = 4.5), (o.rest = 7.5));
        const goal = o.hold > 0 ? 1 : 0;
        o.v += ((goal - o.open) * (goal ? 60 : 9) - o.v * (still ? 16 : goal ? 9 : 6)) * min(dt, 0.03);
        o.open = clamp(o.open + o.v * min(dt, 0.03), 0, 1.08);
        const now = o.heat + o.open * 3;
        if (now !== o.shown || o.heat > 0) shape(o, still ? 0 : time);
        o.shown = now;
      }
    },
  };
}
function rimOut(x, z) {
  // Move a screw that sits too near the hole a little outward.
  let best = 1e9, at = null;
  for (let i = 0; i < 300; i++) {
    const p = rim((i / 300) * LONG, 0.75), d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < best) ((best = d), (at = [p.x, p.z]));
  }
  return at;
}
