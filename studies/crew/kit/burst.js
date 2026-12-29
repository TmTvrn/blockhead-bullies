// He flies apart into his real toy parts: one piece per joint, with everything that hangs on it. They tumble, bounce, roll, come to rest, and shrink away or stay.
//   const burst = makeBurst(rig, { floor: 0, seed: 7 });     rig = what dress() or rough() of bullies-v2/rig.js returns, standing in a scene
//     floor   a height in metres or (x, z) => height; -Infinity where there is none       into   where the pieces go (the scene; must not be moved or scaled itself)
//     gravity, bounce, grip       land(joint, x, y, z, speed)   a piece knocks on the floor: for sound, dust and sparks
//   burst.burst({ dir, power, stay, seed })    from the pose he is in. dir: the way of the last blow. stay: seconds they lie there (1.6); Infinity = for good.
//   burst.toolOff('bladeL', { dir, power, stay })   one joint with all below it falls off as one piece; it stays unless told otherwise. A later burst leaves it lying.
//                       a list of joints, ['roller0', 'roller1'], falls as so many pieces
//   burst.tick(dt)      -> true while something moves: on any floor a piece lies still at most about 6 s after it first landed (one wedged in a wall: 20). The same seed gives the same fall, whatever the frame rate.
//   burst.reset()       puts every mesh back exactly as it was
// Bullies welded by weld.js are taken apart and welded again in here: callers never call me.unweld or me.reweld.
// What cannot be thrown goes out instead, at once: a mesh with userData.stays (jets, puddles, slime, hoses that bend) and whatever else his acting hung on him besides rig.meshes and rig.own.
// What nobody could see, in a hidden joint or one shrunk to nothing, stays unseen: no guest falls out of him.
// After toolOff go on calling his pose() as always: his joint moves on, empty, and shrunk to nothing so that the swishes and lamps that follow it go too.
// me.joints.bladeL.userData.off is true from toolOff to reset: his acting can ask it, so that no jet comes from a fang that is gone.
// Until reset nothing comes out of a lost tool: me.fx keeps quiet for whatever is emitted on its joint or below, and sockets there read 0 from me.live. A joint that belongs to a tool without hanging on it says so:
//   J.biteL.userData.follows = 'bladeL'. Only what his acting draws itself (lava balls, a bolt, a ribbon of slime) it must leave out itself, by asking userData.off.
// After burst stop calling it, and set the numbers in me.live to 0, or swishes and stars go on without him.
import * as T from 'three';
const { sin, cos, max, min, abs, sqrt, hypot, PI } = Math,
  STEP = 1 / 120,
  LONG = 6,
  V = (x, y, z) => new T.Vector3(x, y, z);
const random = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// The corners he can stand on: the farthest point of a mesh in each of these directions.
const WAYS = [];
for (let x = -1; x < 2; x++)
  for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) WAYS.push(V(x, y, z).normalize());
for (let i = 0; i < 16; i++)
  if (i % 2) {
    const a = (i / 16) * 2 * PI,
      c = cos(a),
      s = sin(a);
    WAYS.push(V(0, c, s), V(c, 0, s), V(c, s, 0));
  }
const farthest = (n, at) => {
  // n points, at(i, v) reads one; the list of the farthest
  const best = new Float32Array(WAYS.length).fill(-Infinity),
    who = new Int32Array(WAYS.length).fill(-1),
    v = V(),
    out = [];
  for (let i = 0; i < n; i++) {
    at(i, v);
    for (let k = 0; k < WAYS.length; k++) {
      const w = WAYS[k],
        d = v.x * w.x + v.y * w.y + v.z * w.z;
      if (d > best[k]) {
        best[k] = d;
        who[k] = i;
      }
    }
  }
  for (const i of new Set(who)) if (i >= 0) out.push(at(i, V()));
  return out;
};
const known = new WeakMap(),
  cornersOf = (g) => {
    const p = g.attributes.position;
    let c = known.get(g);
    if (!c || c.version !== p.version)
      known.set(g, (c = { version: p.version, list: farthest(p.count, (i, v) => v.fromBufferAttribute(p, i)) }));
    return c.list;
  };
const glows = (o) => o.material?.blending === T.AdditiveBlending,
  solid = (o) => o.geometry && o.visible && !glows(o) && o.material?.depthWrite !== false;

export function makeBurst(rig, { into, floor = 0, gravity = 20, bounce = 0.42, grip = 0.55, seed = 1, land } = {}) {
  const all = [...rig.meshes, ...(rig.own ?? [])],
    pieces = [],
    taken = [],
    shrunk = [],
    flat = typeof floor === 'number',
    ground = flat ? () => floor : floor;
  for (const m of all) m.traverse((o) => o.geometry?.attributes.position && cornersOf(o.geometry)); // now, not in the middle of the fight
  const hidden = [],
    hide = (o) => {
      hidden.push(o, o.visible);
      o.visible = false;
    },
    stays = (o) => !!o.userData.stays,
    drawn = (o) => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  const seen = (o) => {
      for (; o; o = o.parent) {
        if (!o.visible) return false;
        if (o === rig.root) return true;
      }
      return true;
    },
    tiny = (o) => o.matrixWorld.getMaxScaleOnAxis() < 0.01;
  let home = into,
    late = 0,
    loud = null,
    quiet = null,
    raw = null,
    held = null;
  // What comes out of a tool that is gone, or out of a joint that belongs to one.
  const gone = (o) => {
    for (; o; o = o.parent) {
      if (o.userData.off || rig.joints[o.userData.follows]?.userData.off) return true;
      if (o === rig.root) return false;
    }
    return false;
  };
  function hush() {
    if (!quiet && rig.fx) {
      loud = rig.fx;
      rig.fx = quiet = Object.create(loud, { emit: { value: (n, o) => (gone(o?.on) ? undefined : loud.emit(n, o)) } });
    }
    if (!held && rig.live && rig.sockets?.length) {
      raw = rig.live;
      const off = (k, i) => {
          const l = rig.sockets.filter((s) => s.live === k && (i === null || (s.i ?? 0) === i));
          return l.length > 0 && l.every((s) => gone(rig.joints[s.node]));
        },
        lists = new Map();
      const list = (k, v) => {
        if (lists.get(k)?.v !== v)
          lists.set(k, {
            v,
            p: new Proxy(v, { get: (t, i) => (typeof i === 'string' && /^\d+$/.test(i) && off(k, +i) ? 0 : t[i]) }),
          });
        return lists.get(k).p;
      };
      rig.live = held = new Proxy(raw, {
        get: (t, k) => {
          const v = t[k];
          return Array.isArray(v) ? list(k, v) : typeof v === 'number' && off(k, null) ? 0 : v;
        },
      });
    }
  }
  function speak() {
    if (quiet && rig.fx === quiet) rig.fx = loud;
    if (held && rig.live === held) rig.live = raw;
    loud = quiet = raw = held = null;
  }

  // Moves these meshes off him into one piece of their own, without a jump. `joint` gives it its axes.
  function piece(joint, list) {
    const g = new T.Group(),
      q = new T.Quaternion(),
      s = V(),
      p = V(),
      pts = [],
      m4 = new T.Matrix4(),
      m5 = new T.Matrix4();
    g.name = joint.name + '-piece';
    joint.matrixWorld.decompose(p, q, s);
    const inv = new T.Matrix4().makeRotationFromQuaternion(q).setPosition(p).invert(),
      show = list.some(solid) ? solid : (o) => o.geometry;
    for (const m of list)
      m.traverse((o) => {
        if (!show(o)) return;
        m4.multiplyMatrices(inv, o.matrixWorld);
        const c = cornersOf(o.geometry);
        if (!o.isInstancedMesh) for (const v of c) pts.push(v.clone().applyMatrix4(m4));
        else
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, m5);
            m5.premultiply(m4);
            for (const v of c) pts.push(v.clone().applyMatrix4(m5));
          }
      });
    if (!pts.length) pts.push(V());
    const box = new T.Box3().setFromPoints(pts),
      mid = box.getCenter(V()),
      half = box.getSize(V()).multiplyScalar(0.5),
      corners = farthest(pts.length, (i, v) => v.copy(pts[i]).sub(mid)),
      c = new Float64Array(corners.length * 3);
    corners.forEach((v, i) => v.toArray(c, i * 3));
    inv.premultiply(new T.Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z));
    for (const m of list) {
      const up = m.parent;
      taken.push({
        m,
        up,
        i: up.children.indexOf(m),
        auto: m.matrixAutoUpdate,
        matrix: m.matrix.clone(),
        visible: m.visible,
      });
      g.add(m);
      m.matrixAutoUpdate = false;
      m.matrix.multiplyMatrices(inv, m.matrixWorld);
      if (glows(m)) m.visible = false;
      m.traverse((o) => {
        if (o !== m && o.visible && (stays(o) || glows(o))) hide(o);
      });
    }
    g.position.copy(mid).applyQuaternion(q).add(p);
    g.quaternion.copy(q);
    home.add(g);
    half.clampScalar(0.03, 99); // metres
    const b = {
      name: joint.name,
      g,
      p: g.position,
      q: g.quaternion,
      v: V(),
      w: V(),
      c,
      n: corners.length,
      reach: max(...corners.map((v) => v.length())),
      size: hypot(half.x, half.y, half.z),
      girth: (half.x + half.y + half.z) / 3,
      ix: 3 / (half.y ** 2 + half.z ** 2),
      iy: 3 / (half.x ** 2 + half.z ** 2),
      iz: 3 / (half.x ** 2 + half.y ** 2),
      stay: 0,
      calm: 0,
      age: 0,
      state: 'fly',
      touched: false,
      from: g.position.y,
      rest: 0,
      under: 0,
      quiet: 0,
    };
    pieces.push(b);
    return b;
  }
  function begin() {
    if (!home) {
      home = rig.root;
      while (home.parent) home = home.parent;
    }
    if (home === rig.root) throw new Error('burst: he stands in no scene');
    rig.root.updateWorldMatrix(true, true);
  }
  // Still on him, can be seen, and may fly.
  const flies = (m) => m.visible && !stays(m) && !taken.some((t) => t.m === m) && seen(m.parent) && !tiny(m.parent),
    free = () => all.filter(flies),
    under = (o, j) => {
      while (o && o !== j) o = o.parent;
      return !!o;
    };
  const way = V(),
    mid = V(),
    to = V();

  // ---- a hard body on its corners
  const HIT = new Float64Array(WAYS.length * 9); // per corner that touches: arm (3), depth, wanted speed, pushes so far: up, x, z
  function advance(b, h) {
    const { p, q, v, w } = b;
    b.age += h;
    b.quiet -= h;
    v.y -= gravity * h;
    p.addScaledVector(v, h);
    {
      const x = w.x * h * 0.5,
        y = w.y * h * 0.5,
        z = w.z * h * 0.5,
        a = q.x,
        c = q.y,
        d = q.z,
        e = q.w;
      q.set(
        a + x * e + y * d - z * c,
        c + y * e + z * a - x * d,
        d + z * e + x * c - y * a,
        e - x * a - y * c - z * d,
      ).normalize();
    }
    if (p.y < b.from - 40 || b.age > 20) {
      b.state = 'gone';
      b.g.visible = false;
      return;
    }
    if (flat && p.y - b.reach > floor) return;
    // Turning matrix, and how easily he turns about each axis of the world.
    const { x, y, z, w: e } = q,
      a = 1 - 2 * (y * y + z * z),
      b1 = 2 * (x * y - z * e),
      c1 = 2 * (x * z + y * e),
      a2 = 2 * (x * y + z * e),
      b2 = 1 - 2 * (x * x + z * z),
      c2 = 2 * (y * z - x * e),
      a3 = 2 * (x * z - y * e),
      b3 = 2 * (y * z + x * e),
      c3 = 1 - 2 * (x * x + y * y),
      { ix, iy, iz } = b;
    const xx = a * a * ix + b1 * b1 * iy + c1 * c1 * iz,
      xy = a * a2 * ix + b1 * b2 * iy + c1 * c2 * iz,
      xz = a * a3 * ix + b1 * b3 * iy + c1 * c3 * iz,
      yy = a2 * a2 * ix + b2 * b2 * iy + c2 * c2 * iz,
      yz = a2 * a3 * ix + b2 * b3 * iy + c2 * c3 * iz,
      zz = a3 * a3 * ix + b3 * b3 * iy + c3 * c3 * iz;
    let n = 0,
      deep = 0,
      knock = 0;
    for (let i = 0; i < b.n * 3; i += 3) {
      const X = b.c[i],
        Y = b.c[i + 1],
        Z = b.c[i + 2],
        ry = a2 * X + b2 * Y + c2 * Z;
      if (ry > 0 && !flat) continue;
      const rx = a * X + b1 * Y + c1 * Z,
        rz = a3 * X + b3 * Y + c3 * Z,
        d = ground(p.x + rx, p.z + rz) - p.y - ry;
      if (!(d > 0) || d > 0.45) continue; // deeper than that: it came from the side of a step
      const fall = v.y + w.z * rx - w.x * rz;
      HIT[n] = rx;
      HIT[n + 1] = ry;
      HIT[n + 2] = rz;
      HIT[n + 4] = fall < -0.9 ? -bounce * fall : 0;
      HIT[n + 5] = HIT[n + 6] = HIT[n + 7] = 0;
      n += 9;
      deep = max(deep, d);
      knock = max(knock, -fall);
    }
    if (!n) {
      // in the air, or a hop too small to see: that does not wake him up, and after LONG seconds on the floor it does not matter at all
      b.calm = v.y < -1 ? 0 : max(0, b.calm - h);
      if (!b.touched || b.age < LONG) return;
      let gap = Infinity,
        low = 0;
      for (let i = 0; i < b.n * 3; i += 3) {
        const X = b.c[i],
          Y = b.c[i + 1],
          Z = b.c[i + 2],
          ry = a2 * X + b2 * Y + c2 * Z;
        low = min(low, ry);
        gap = min(gap, p.y + ry - ground(p.x + a * X + b1 * Y + c1 * Z, p.z + a3 * X + b3 * Y + c3 * Z));
      }
      if (gap > -0.45 && gap < 0.1) {
        p.y -= max(0, gap);
        lie(b, low);
      }
      return; // deeper: he slipped under the ground and falls out of sight
    }
    if (!b.touched) {
      b.touched = true;
      b.age = 0;
    }
    // One push at a corner changes how all of him moves; a few rounds and they agree.
    for (let round = 0; round < 6; round++)
      for (let i = 0; i < n; i += 9) {
        const rx = HIT[i],
          ry = HIT[i + 1],
          rz = HIT[i + 2];
        for (let k = 0; k < 3; k++) {
          // up, then the two ways along the floor
          const nx = k === 1 ? 1 : 0,
            ny = k === 0 ? 1 : 0,
            nz = k === 2 ? 1 : 0,
            tx = ry * nz - rz * ny,
            ty = rz * nx - rx * nz,
            tz = rx * ny - ry * nx,
            ax = xx * tx + xy * ty + xz * tz,
            ay = xy * tx + yy * ty + yz * tz,
            az = xz * tx + yz * ty + zz * tz;
          const now =
              (v.x + w.y * rz - w.z * ry) * nx + (v.y + w.z * rx - w.x * rz) * ny + (v.z + w.x * ry - w.y * rx) * nz,
            ease = 1 / (1 + tx * ax + ty * ay + tz * az),
            was = HIT[i + 5 + k],
            limit = grip * HIT[i + 5];
          let j = was + ((k ? 0 : HIT[i + 4]) - now) * ease;
          j = k ? max(-limit, min(limit, j)) : max(0, j);
          HIT[i + 5 + k] = j;
          j -= was;
          v.x += nx * j;
          v.y += ny * j;
          v.z += nz * j;
          w.x += ax * j;
          w.y += ay * j;
          w.z += az * j;
        }
      }
    p.y += max(0, deep - 0.003) * 0.3;
    const slow = 1 - (1.8 + 4 * max(0, b.age - 2.5)) * h;
    w.multiplyScalar(slow);
    v.x *= slow;
    v.z *= slow; // he tires, so that nobody rolls down a hill for ever
    if (knock > 1.1 && b.quiet <= 0) {
      b.quiet = 0.09;
      land?.(b.name, p.x, p.y - b.girth, p.z, knock);
    }
    const stir = v.x * v.x + v.z * v.z + (v.y * v.y + (w.x * w.x + w.y * w.y + w.z * w.z) * b.size * b.size) * 0.5;
    b.calm = stir < 0.012 || b.age > LONG ? b.calm + h : 0;
    if (b.calm > 0.3) {
      let low = 0,
        wide = 0;
      for (let i = 0; i < n; i += 9) {
        low = min(low, HIT[i + 1]);
        wide = max(wide, sqrt(HIT[i] ** 2 + HIT[i + 2] ** 2));
      }
      b.girth = max(b.girth, 0.85 * wide);
      lie(b, low);
    }
  }
  function lie(b, low) {
    b.state = 'rest';
    b.age = 0;
    b.rest = b.p.y;
    b.under = b.p.y + low;
    b.v.set(0, 0, 0);
    b.w.set(0, 0, 0);
  }
  // Parts that have landed do not lie in each other: they shove each other aside along the floor.
  function apart(h) {
    for (let i = 0; i < pieces.length; i++) {
      const a = pieces[i];
      if (!a.touched || a.state === 'gone') continue;
      for (let j = i + 1; j < pieces.length; j++) {
        const b = pieces[j];
        if (!b.touched || b.state === 'gone' || (a.state !== 'fly' && b.state !== 'fly')) continue;
        let x = b.p.x - a.p.x,
          z = b.p.z - a.p.z;
        const near = (a.girth + b.girth) * 0.95,
          d = sqrt(x * x + z * z);
        if (d >= near || abs(a.p.y - b.p.y) > near) continue;
        if (d > 1e-4) {
          x /= d;
          z /= d;
        } else {
          x = cos(i * 7 + j);
          z = sin(i * 7 + j);
        }
        const push = (near - d) * 60 * h,
          k = a.size / (a.size + b.size);
        if (a.state === 'fly') {
          a.v.x -= x * push * (1 - k);
          a.v.z -= z * push * (1 - k);
        }
        if (b.state === 'fly') {
          b.v.x += x * push * k;
          b.v.z += z * push * k;
        }
      }
    }
  }
  function fade(b, h) {
    // he shrinks onto the floor he lies on, not into his middle
    b.age += h;
    if (b.age < b.stay) return;
    const u = min(1, (b.age - b.stay) / 0.32),
      s = max(1e-3, (1 + 0.5 * u) * (1 - u) ** 1.2);
    b.g.scale.setScalar(s);
    b.p.y = b.under + (b.rest - b.under) * s;
    if (u >= 1) {
      b.state = 'gone';
      b.g.visible = false;
    }
  }

  return {
    pieces,
    burst({ dir, power = 1, stay = 1.6, seed: s = seed } = {}) {
      rig.unweld?.();
      begin();
      const rnd = random(s),
        rest = free(),
        sets = new Map(),
        box = new T.Box3(),
        fresh = [];
      for (const m of rest) {
        if (!sets.has(m.parent)) sets.set(m.parent, []);
        sets.get(m.parent).push(m);
      }
      for (const [joint, list] of sets) {
        const b = piece(joint, list);
        fresh.push(b);
        box.expandByPoint(b.p);
      }
      rig.root.traverse((o) => {
        if (drawn(o) && o.visible) hide(o);
      }); // what is left of him now has nothing to hang on
      if (!fresh.length) return pieces;
      box.getCenter(mid);
      const big = max(...fresh.map((b) => b.size));
      if (dir) way.set(dir.x ?? dir[0], 0, dir.z ?? dir[2]).normalize();
      else way.set(0, 0, 0);
      for (const b of fresh) {
        const a = rnd() * 2 * PI,
          light = 1.25 - 0.55 * sqrt(b.size / big);
        to.subVectors(b.p, mid).setY(0);
        if (to.length() < 0.05) to.set(cos(a), 0, sin(a));
        to.normalize()
          .multiplyScalar(1.4 + 1.9 * rnd())
          .addScaledVector(way, 1.2 + 0.8 * rnd());
        b.v
          .set(to.x + (rnd() - 0.5) * 1.4, 3.4 + 3.2 * rnd(), to.z + (rnd() - 0.5) * 1.4)
          .multiplyScalar(power * light);
        b.w
          .set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)
          .multiplyScalar(((9 + 11 * rnd()) * power) / max(0.6, b.size * 1.6));
        b.stay = stay + 0.5 * rnd();
      }
      return pieces;
    },
    toolOff(joint, { dir, power = 1, stay = Infinity, seed: s = seed } = {}) {
      // A list falls as so many pieces, fanned out about `dir`: the first one is returned.
      if (Array.isArray(joint)) {
        const n = joint.length,
          x = dir?.x ?? dir?.[0],
          z = dir?.z ?? dir?.[2];
        return (
          joint
            .map((j, i) => {
              const a = (i - (n - 1) / 2) * 0.5;
              return this.toolOff(j, {
                dir: dir && [x * cos(a) + z * sin(a), 0, z * cos(a) - x * sin(a)],
                power,
                stay,
                seed: s + i,
              });
            })
            .find((b) => b) ?? null
        );
      }
      const j = typeof joint === 'string' ? rig.joints[joint] : joint;
      rig.unweld?.(j);
      begin();
      const rest = free(),
        list = rest.filter((m) => under(m, j)),
        rnd = random(s * 31 + taken.length);
      if (!list.length) return null;
      const b = piece(j, list);
      rig.root.getWorldPosition(mid);
      if (dir) to.set(dir.x ?? dir[0], 0, dir.z ?? dir[2]);
      else to.subVectors(b.p, mid).setY(0);
      if (to.length() < 0.05) to.set(1, 0, 0);
      to.normalize();
      shrunk.push([j, j.scale.clone()]);
      j.scale.setScalar(1e-3);
      j.userData.off = true;
      hush();
      // It must come down beside him, not in his feet: how far does he reach that way, below his knees?
      let far = 0;
      const low = b.p.y - (b.p.y - mid.y) * 0.65,
        up = (2.4 + 0.8 * rnd()) * power,
        air = (up + sqrt(up * up + 2 * gravity * max(0.1, b.p.y - mid.y - b.girth))) / gravity;
      for (const m of rest)
        if (!list.includes(m) && solid(m) && !m.isInstancedMesh)
          for (const c of cornersOf(m.geometry)) {
            way.copy(c).applyMatrix4(m.matrixWorld);
            if (way.y < low) far = max(far, way.sub(mid).setY(0).dot(to));
          }
      b.v
        .copy(to)
        .multiplyScalar(
          min(6, max((1.5 + 0.6 * rnd()) * power, (far + b.size - way.subVectors(b.p, mid).setY(0).dot(to)) / air)),
        )
        .setY(up);
      b.w.set(to.z, 0.5 * (rnd() - 0.5), -to.x).multiplyScalar(((2.2 + 1.5 * rnd()) * power) / max(0.5, b.size));
      b.stay = stay + 0.2 * rnd();
      return b;
    },
    tick(dt) {
      late = min(late + dt, 0.1);
      let busy = false;
      while (late >= STEP - 1e-9) {
        late -= STEP;
        apart(STEP);
        for (let i = 0; i < pieces.length; i++) {
          const b = pieces[i];
          if (b.state === 'fly') advance(b, STEP);
          else if (b.state === 'rest' && b.stay < Infinity) fade(b, STEP);
        }
      }
      for (let i = 0; i < pieces.length; i++) {
        const b = pieces[i];
        if (b.state === 'fly' || (b.state === 'rest' && b.stay < Infinity)) busy = true;
      }
      return busy;
    },
    reset() {
      while (hidden.length) {
        const on = hidden.pop();
        hidden.pop().visible = on;
      }
      while (taken.length) {
        const { m, up, i, auto, matrix, visible } = taken.pop();
        up.add(m);
        up.children.pop();
        up.children.splice(i, 0, m);
        m.matrixAutoUpdate = auto;
        m.matrix.copy(matrix);
        m.matrixWorldNeedsUpdate = true;
        m.visible = visible;
      }
      for (const [j, scale] of shrunk) {
        j.scale.copy(scale);
        j.userData.off = false;
      }
      shrunk.length = 0;
      speak();
      for (const b of pieces) b.g.removeFromParent();
      pieces.length = 0;
      late = 0;
      rig.reweld?.();
      rig.root.updateMatrixWorld(true);
    },
  };
}
