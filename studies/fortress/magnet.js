// The magnet: it hangs from its crane and holds a staircase of girders in the air. Now and then the current
// goes off. Then the girders sink low, slowly enough to ride, and rise again when it comes back.
import * as T from 'three';
import { START } from './place.js';
import { BONE, HEAD, MAG, build } from './magnet-parts.js';
import { V, turned } from './magnet-kit.js';
import { chainPaint, metalPaint } from './magnet-paint.js';
import { makeField } from './magnet-field.js';

const { sin, cos, min, max, abs, PI } = Math;
const clamp = (x) => min(1, max(0, x)),
  ease = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
// Seconds: held up, fading out, sinking, low, building up, rising.
const HELD = 15,
  FADE = 3,
  SINK = 7,
  LOW = 4,
  BUILD = 3.5,
  RISE = 5,
  T1 = HELD + FADE,
  T2 = T1 + SINK,
  T3 = T2 + LOW,
  T4 = T3 + BUILD,
  ROUND = T4 + RISE;

function links(chains, mist) {
  // One link: a round bar bent into a long ring.
  const N = 12,
    K = 5,
    pos = [],
    idx = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * PI,
      x = cos(a) * 0.12 + Math.sign(Math.round(cos(a) * 1e3)) * 0.12,
      y = sin(a) * 0.125,
      l = Math.hypot(cos(a), sin(a) * 1.1);
    for (let k = 0; k < K; k++) {
      const b = (k / K) * 2 * PI,
        r = 0.066 * cos(b);
      pos.push(x + (cos(a) / l) * r, y + (sin(a) / l) * r, 0.066 * sin(b));
      const [p, q, u, v] = [i * K + k, i * K + ((k + 1) % K), ((i + 1) % N) * K + k, ((i + 1) % N) * K + ((k + 1) % K)];
      idx.push(p, u, q, q, u, v);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const at = [];
  for (const { line, pitch, size } of chains) {
    const c = new T.CatmullRomCurve3(line),
      n = Math.round(c.getLength() / pitch);
    for (let i = 0; i <= n; i++) {
      const t = c.getTangentAt(i / n),
        z = V(0, 0, 1).addScaledVector(t, -t.z).normalize(),
        m = new T.Matrix4().makeBasis(t, V(0, 0, 0).crossVectors(z, t), z);
      m.multiply(new T.Matrix4().makeRotationX((i % 2 ? 0.9 : -0.55) + sin(i * 7.3) * 0.12)).scale(V(size * 1.18, size, size));
      at.push(m.setPosition(c.getPointAt(i / n)));
    }
  }
  const mesh = new T.InstancedMesh(g, chainPaint(mist), at.length);
  at.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.computeBoundingSphere();
  return mesh;
}

export function makeMagnet({ mist, calm: quiet }) {
  const root = new T.Group(),
    U = { uPower: { value: 0.5 }, uLamp: { value: 1 }, uWarn: { value: 0 } },
    { kit, tops, girders, nuts, lamps, chains, blocks } = build(),
    bones = Array.from({ length: BONE.nuts + nuts.length }, () => new T.Bone()),
    geometry = kit.geometry(),
    mesh = new T.SkinnedMesh(geometry, metalPaint(mist, U));
  // Every joint starts where its part hangs in the picture.
  bones[BONE.magnet].position.copy(HEAD);
  girders.forEach((g, i) => bones[BONE.girders[i]].position.copy(g.at));
  nuts.forEach((n, i) => bones[BONE.nuts + i].position.copy(n.at));
  mesh.add(...bones);
  mesh.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(bones));
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.onBeforeShadow = () => geometry.setDrawRange(geometry.userData.full, geometry.userData.coarse);
  mesh.onAfterShadow = () => geometry.setDrawRange(0, geometry.userData.full);
  const chain = links(chains, mist),
    field = makeField({ mist, lamps, girders });
  root.add(mesh, chain, field.root);

  // ---- what one stands on
  const p = V(0, 0, 0);
  for (const t of tops) {
    const b = bones[t.bone];
    t.local = b.matrixWorld.clone().invert().multiply(t.m); // the face, as its joint sees it
    const xs = t.line.map((q) => q[0]),
      ys = t.line.map((q) => q[1]);
    t.box = [min(...xs), max(...xs), min(...ys), max(...ys)];
    t.joint = b;
    t.now = new T.Matrix4();
  }
  const refresh = (t) => {
    const e = t.now.multiplyMatrices(t.joint.matrixWorld, t.local).elements,
      d = e[0] * e[6] - e[4] * e[2];
    t.a = [e[6] / d, -e[4] / d, -e[2] / d, e[0] / d];
  };
  const inside = (line, x, y, room) => {
    // Distance to the outline, taken as convex or nearly so: good enough for a foot.
    let hit = false,
      near = 1e9;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [ax, ay] = line[i],
        [bx, by] = line[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
      const dx = bx - ax,
        dy = by - ay,
        k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
      near = min(near, Math.hypot(x - ax - dx * k, y - ay - dy * k));
    }
    return hit || near < room;
  };
  const step = (t) => (x, z) => {
    const e = t.now.elements,
      dx = x - e[12],
      dz = z - e[14],
      u = t.a[0] * dx + t.a[1] * dz,
      v = t.a[2] * dx + t.a[3] * dz,
      room = 0.3; // his feet are wider than a point
    if (u < t.box[0] - room || u > t.box[1] + room || v < t.box[2] - room || v > t.box[3] + room) return null;
    if (!inside(t.line, u, v, room)) return null;
    const h = e[1] * u + e[5] * v + e[13];
    return t.lip ? h - 0.3 * (1 - ease(t.box[2], t.box[2] + 0.7, v)) : h;
  };
  for (const t of tops) (refresh(t), (t.h = step(t)));

  // ---- the rhythm
  const S = { clock: 0, awake: false, lift: 1, power: 0.5, load: girders.map(() => ({ x: 0, v: 0 })) },
    q = new T.Quaternion(),
    e = new T.Euler();
  // How each girder must turn to lie flat.
  girders.forEach((g, i) => {
    const t = tops.find((o) => o.girder === i),
      n = V(0, 0, 1).transformDirection(t.m);
    g.flat = new T.Quaternion().setFromUnitVectors(n, V(0, 1, 0));
    g.none = new T.Quaternion();
  });
  function update(dt, time, calm, me) {
    calm = calm || quiet;
    // The picture's moment lasts until somebody plays.
    if (me && !S.awake && Math.hypot(me.x - START.x, me.z - START.z) > 0.6) S.awake = true;
    if (S.awake && !calm) S.clock = (S.clock + dt) % ROUND;
    const c = calm ? 0 : S.clock,
      soft = calm ? 0 : ease(0, 4, time),
      building = c > T3 ? ease(T3, T4, c) : 0,
      fading = c > HELD && c < T2 ? ease(HELD, T1, c) : 0,
      flicker = c > HELD && c < T1 ? 0.5 + 0.5 * cos((c - HELD) * 2 * PI * 1.0) : 0, // one beat a second: slow, no strobe
      shiver = c > HELD && c < T1 ? fading : c > T3 && c < T4 ? building : 0;
    S.power = c < HELD ? 0.45 + 0.55 * (1 - ease(0, 6, c)) * (S.awake && c > 0 ? 1 : 0) : c < T1 ? 0.45 * (1 - fading) + 0.4 * flicker : c < T3 ? 0 : 0.1 + 1.1 * building;
    if (!S.awake || calm) S.power = 0.45;
    U.uPower.value += (S.power - U.uPower.value) * (dt ? min(1, dt * 6) : 1);
    U.uWarn.value = calm ? 0 : c > HELD && c < T1 ? flicker : building * (c < T4 ? 1 : 1 - ease(T4, ROUND, c));
    U.uLamp.value = c > T1 && c < T3 ? 0.55 : 1 + 0.9 * U.uWarn.value;

    // Who carries him now, and where on it he stands.
    let on = null;
    if (me && !me.air)
      for (const t of tops)
        if (t.girder !== undefined) {
          const h = t.h(me.x, me.z);
          if (h !== null && abs(h - me.y) < 0.2) on = t;
        }
    if (on) p.set(me.x, on.h(me.x, me.z), me.z).applyMatrix4(on.now.clone().invert());

    const m = bones[BONE.magnet];
    m.rotation.set(soft * 0.012 * sin(time * 0.61), soft * 0.03 * sin(time * 0.37), soft * (0.016 * sin(time * 0.83) + 0.004 * shiver * sin(time * 21)));
    girders.forEach((g, i) => {
      const late = i * 0.45, // the top one goes last, and comes up first
        down = c > T1 && c < T4 ? ease(T1 + late, T1 + late + SINK - 1.4, c) : c >= T4 ? 1 - ease(T4 + (3 - i) * 0.4, T4 + (3 - i) * 0.4 + RISE - 1.3, c) : 0,
        s = S.load[i],
        b = bones[BONE.girders[i]],
        w = i * 1.9;
      s.v += ((on?.girder === i ? -0.22 : 0) - s.x) * 46 * dt - s.v * 7 * dt;
      s.x += s.v * dt;
      const bob = soft * 0.09 * sin(time * 0.9 + w),
        shake = shiver * soft * 0.022;
      b.position.set(g.at.x + soft * 0.05 * sin(time * 0.53 + w) + shake * sin(time * 41 + w), g.at.y + (g.off - g.at.y) * down + bob + (calm ? 0 : s.x) + shake * sin(time * 53 + w), g.at.z);
      b.quaternion.slerpQuaternions(g.none, g.flat, 0.72 * down);
      e.set(soft * 0.022 * sin(time * 0.7 + w), soft * 0.03 * sin(time * 0.41 + w), soft * 0.022 * sin(time * 0.8 + w) + shake * 0.5 * sin(time * 37));
      b.quaternion.premultiply(q.setFromEuler(e));
    });
    nuts.forEach((n, i) => {
      const down = c > T1 && c < T4 ? ease(T1, T1 + SINK * 0.8, c) : c >= T4 ? 1 - ease(T4, ROUND, c) : 0,
        b = bones[BONE.nuts + i],
        w = i * 2.3;
      b.position.set(n.at.x + soft * 0.06 * sin(time * 0.8 + w), n.at.y + (n.off - n.at.y) * down + soft * 0.13 * sin(time * 1.15 + w) + shiver * 0.03 * sin(time * 47 + w), n.at.z);
      // They turn around their own middle, faster than the heavy ones.
      b.rotation.set(soft * 0.3 * sin(time * 0.5 + w), soft * 0.5 * sin(time * 0.33 + w), soft * 0.25 * sin(time * 0.7 + w));
    });
    mesh.updateMatrixWorld(true);
    for (const t of tops) if (t.girder !== undefined) refresh(t);
    if (on && dt) {
      p.applyMatrix4(on.now);
      me.x = p.x;
      me.z = p.z;
      me.y = p.y;
    }
    field.update(time, S.awake && !calm ? U.uPower.value : 0, U.uLamp.value, calm);
  }
  update(0, 0, true, null);
  return {
    root,
    steps: tops.map((t) => t.h),
    blocks,
    update,
    face: (camera) => field.face(camera, m4.copy(bones[BONE.magnet].matrixWorld).multiply(hung)),
    quality(level) {
      field.quality(level);
      mesh.castShadow = level !== 'light';
    },
    state: S,
    span: { HELD, T1, T2, T3, T4, ROUND },
    tops,
  };
}
const m4 = new T.Matrix4(),
  hung = new T.Matrix4().makeTranslation(-HEAD.x, -HEAD.y, -HEAD.z).multiply(turned(MAG.at, ...MAG.rot));
