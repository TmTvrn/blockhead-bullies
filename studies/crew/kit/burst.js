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
// After burst stop calling it, and call hush(me) of bullies-v2/fx/fx.js, or swishes and stars go on without him.
import * as T from 'three';
import { cornersOf, farthest, makeTumble } from '../../shared/tumble.js';
const { sin, cos, max, min, sqrt, hypot, PI } = Math,
  STEP = 1 / 120,
  V = (x, y, z) => new T.Vector3(x, y, z);
const random = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const glows = (o) => o.material?.blending === T.AdditiveBlending,
  solid = (o) => o.geometry && o.visible && !glows(o) && o.material?.depthWrite !== false;

// The outer corners of these meshes, in the space of `inv`. What only glows counts if there is nothing else.
function pointsOf(list, inv) {
  const pts = [],
    here = new T.Matrix4(),
    each = new T.Matrix4(),
    show = list.some(solid) ? solid : (o) => o.geometry;
  for (const m of list)
    m.traverse((o) => {
      if (!show(o)) return;
      here.multiplyMatrices(inv, o.matrixWorld);
      const corners = cornersOf(o.geometry);
      if (!o.isInstancedMesh) for (const v of corners) pts.push(v.clone().applyMatrix4(here));
      else
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, each);
          each.premultiply(here);
          for (const v of corners) pts.push(v.clone().applyMatrix4(each));
        }
    });
  if (!pts.length) pts.push(V());
  return pts;
}

// silence.on()   nothing comes out of a lost tool from now on, may be called again       silence.off()   he has his own fx and live back
function makeSilence(rig) {
  let loud = null,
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
  function on() {
    if (!quiet && rig.fx) {
      loud = rig.fx;
      rig.fx = quiet = Object.create(loud, { emit: { value: (n, o) => (gone(o?.on) ? undefined : loud.emit(n, o)) } });
    }
    if (!held && rig.live && rig.sockets?.length) {
      raw = rig.live;
      const lost = (k, i) => {
          const l = rig.sockets.filter((s) => s.live === k && (i === null || (s.i ?? 0) === i));
          return l.length > 0 && l.every((s) => gone(rig.joints[s.node]));
        },
        lists = new Map();
      const list = (k, v) => {
        if (lists.get(k)?.v !== v)
          lists.set(k, {
            v,
            p: new Proxy(v, { get: (t, i) => (typeof i === 'string' && /^\d+$/.test(i) && lost(k, +i) ? 0 : t[i]) }),
          });
        return lists.get(k).p;
      };
      rig.live = held = new Proxy(raw, {
        get: (t, k) => {
          const v = t[k];
          return Array.isArray(v) ? list(k, v) : typeof v === 'number' && lost(k, null) ? 0 : v;
        },
      });
    }
  }
  function off() {
    if (quiet && rig.fx === quiet) rig.fx = loud;
    if (held && rig.live === held) rig.live = raw;
    loud = quiet = raw = held = null;
  }
  return { on, off };
}

export function makeBurst(rig, { into, floor = 0, gravity = 20, bounce = 0.42, grip = 0.55, seed = 1, land } = {}) {
  const all = [...rig.meshes, ...(rig.own ?? [])],
    pieces = [],
    taken = [],
    shrunk = [],
    tumble = makeTumble({ floor, gravity, bounce, grip, land }),
    silence = makeSilence(rig);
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
    late = 0;
  // Moves these meshes off him into one piece of their own, without a jump. `joint` gives it its axes.
  function piece(joint, list) {
    const g = new T.Group(),
      q = new T.Quaternion(),
      s = V(),
      p = V();
    g.name = joint.name + '-piece';
    joint.matrixWorld.decompose(p, q, s);
    const inv = new T.Matrix4().makeRotationFromQuaternion(q).setPosition(p).invert(),
      pts = pointsOf(list, inv),
      box = new T.Box3().setFromPoints(pts),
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
      silence.on();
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
        tumble.apart(pieces, STEP);
        for (let i = 0; i < pieces.length; i++) {
          const b = pieces[i];
          if (b.state === 'fly') tumble.advance(b, STEP);
          else if (b.state === 'rest' && b.stay < Infinity) tumble.fade(b, STEP);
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
      silence.off();
      for (const b of pieces) b.g.removeFromParent();
      pieces.length = 0;
      late = 0;
      rig.reweld?.();
      rig.root.updateMatrixWorld(true);
    },
  };
}
