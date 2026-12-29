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
// The files: burst/pieces.js takes meshes off him and puts them back, burst/silence.js keeps a lost tool quiet, shared/tumble.js lets a piece tumble.
import * as T from 'three';
import { cornersOf, makeTumble } from '../../shared/tumble.js';
import { makePieces, solid } from './burst/pieces.js';
import { makeSilence } from './burst/silence.js';
const { sin, cos, max, min, sqrt, PI } = Math,
  STEP = 1 / 120,
  FAN = 0.5; // radians between tools that fall together
const random = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const way = new T.Vector3(),
  mid = new T.Vector3(),
  to = new T.Vector3(),
  corner = new T.Vector3();
const isUnder = (o, j) => {
  while (o && o !== j) o = o.parent;
  return !!o;
};
/** Along the floor, into `out`. */
const along = (dir, out) => out.set(dir.x ?? dir[0], 0, dir.z ?? dir[2]);

/** Every piece flies away from his middle and up, and all of them a little the way of the last blow. */
function flingApart(fresh, { dir, power, stay, rnd }) {
  const box = new T.Box3();
  for (const b of fresh) box.expandByPoint(b.p);
  box.getCenter(mid);
  const big = max(...fresh.map((b) => b.size));
  if (dir) along(dir, way).normalize();
  else way.set(0, 0, 0);
  for (const b of fresh) {
    const a = rnd() * 2 * PI,
      light = 1.25 - 0.55 * sqrt(b.size / big);
    to.subVectors(b.p, mid).setY(0);
    if (to.length() < 0.05) to.set(cos(a), 0, sin(a));
    to.normalize()
      .multiplyScalar(1.4 + 1.9 * rnd())
      .addScaledVector(way, 1.2 + 0.8 * rnd());
    b.v.set(to.x + (rnd() - 0.5) * 1.4, 3.4 + 3.2 * rnd(), to.z + (rnd() - 0.5) * 1.4).multiplyScalar(power * light);
    b.w.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(((9 + 11 * rnd()) * power) / max(0.6, b.size * 1.6));
    b.stay = stay + 0.5 * rnd();
  }
}

export function makeBurst(rig, { into, floor = 0, gravity = 20, bounce = 0.42, grip = 0.55, seed = 1, land } = {}) {
  const off = makePieces(rig, into),
    { pieces } = off,
    shrunk = [], // [joint, its size]
    tumble = makeTumble({ floor, gravity, bounce, grip, land }),
    silence = makeSilence(rig);
  let late = 0;
  const moves = (b) => b.state === 'fly' || (b.state === 'rest' && b.stay < Infinity);

  /** How far these meshes reach from `mid` towards `to`, below the height `low`. */
  function reachOf(meshes, low) {
    let far = 0;
    for (const m of meshes)
      if (solid(m) && !m.isInstancedMesh)
        for (const c of cornersOf(m.geometry)) {
          corner.copy(c).applyMatrix4(m.matrixWorld);
          if (corner.y < low) far = max(far, corner.sub(mid).setY(0).dot(to));
        }
    return far;
  }
  /** It must come down beside him, not in his feet: `others` = what is still on him. */
  function throwAside(b, others, { dir, power, stay, rnd }) {
    rig.root.getWorldPosition(mid);
    if (dir) along(dir, to);
    else to.subVectors(b.p, mid).setY(0);
    if (to.length() < 0.05) to.set(1, 0, 0);
    to.normalize();
    const high = b.p.y - mid.y,
      up = (2.4 + 0.8 * rnd()) * power,
      air = (up + sqrt(up * up + 2 * gravity * max(0.1, high - b.girth))) / gravity,
      far = reachOf(others, b.p.y - high * 0.65), // below his knees
      need = far + b.size - way.subVectors(b.p, mid).setY(0).dot(to);
    b.v
      .copy(to)
      .multiplyScalar(min(6, max((1.5 + 0.6 * rnd()) * power, need / air)))
      .setY(up);
    b.w.set(to.z, 0.5 * (rnd() - 0.5), -to.x).multiplyScalar(((2.2 + 1.5 * rnd()) * power) / max(0.5, b.size));
    b.stay = stay + 0.2 * rnd();
  }
  /** His acting goes on moving the joint, empty and shrunk to nothing. */
  function lose(j) {
    shrunk.push([j, j.scale.clone()]);
    j.scale.setScalar(1e-3);
    j.userData.off = true;
    silence.on();
  }

  /** A list falls as so many pieces, fanned out about `dir`: the first one is returned. */
  function toolsOff(joints, { dir, seed: s = seed, ...o }) {
    const { x, z } = dir ? along(dir, to) : to;
    const fallen = joints.map((j, i) => {
      const a = (i - (joints.length - 1) / 2) * FAN;
      return toolOff(j, {
        ...o,
        dir: dir && [x * cos(a) + z * sin(a), 0, z * cos(a) - x * sin(a)],
        seed: s + i,
      });
    });
    return fallen.find((b) => b) ?? null;
  }
  function toolOff(joint, o = {}) {
    if (Array.isArray(joint)) return toolsOff(joint, o);
    const { dir, power = 1, stay = Infinity, seed: s = seed } = o,
      j = typeof joint === 'string' ? rig.joints[joint] : joint;
    rig.unweld?.(j);
    off.begin();
    const all = off.free(),
      list = all.filter((m) => isUnder(m, j)),
      rnd = random(s * 31 + off.size);
    if (!list.length) return null;
    const b = off.piece(j, list);
    lose(j);
    throwAside(
      b,
      all.filter((m) => !list.includes(m)),
      { dir, power, stay, rnd },
    );
    return b;
  }

  return {
    pieces,
    burst({ dir, power = 1, stay = 1.6, seed: s = seed } = {}) {
      rig.unweld?.();
      off.begin();
      const sets = new Map(); // joint -> what hangs on it
      for (const m of off.free()) {
        if (!sets.has(m.parent)) sets.set(m.parent, []);
        sets.get(m.parent).push(m);
      }
      const fresh = [...sets].map(([joint, list]) => off.piece(joint, list));
      off.hideRest();
      if (fresh.length) flingApart(fresh, { dir, power, stay, rnd: random(s) });
      return pieces;
    },
    toolOff,
    tick(dt) {
      late = min(late + dt, 0.1);
      while (late >= STEP - 1e-9) {
        late -= STEP;
        tumble.apart(pieces, STEP);
        for (const b of pieces) {
          if (b.state === 'fly') tumble.advance(b, STEP);
          else if (moves(b)) tumble.fade(b, STEP);
        }
      }
      return pieces.some(moves);
    },
    reset() {
      off.putBack();
      for (const [j, scale] of shrunk) {
        j.scale.copy(scale);
        j.userData.off = false;
      }
      shrunk.length = 0;
      silence.off();
      late = 0;
      rig.reweld?.();
      rig.root.updateMatrixWorld(true);
    },
  };
}
