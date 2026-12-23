// Pip, the outlaw: a black ball in a pink bandana, one blade of cloth flying
// from the knot, and two fists that go wherever they like. The bandana's top
// edge is his brow. The camera lives behind him, so the blade has to say the
// same thing from the back.
//
// Every frame: motion.js works out what lags and leans, acting.js bends the
// pose, and here it is put on: joints, hands, face and cloth.
import * as T from 'three';
import { clampSym } from '../../core/math.js';
import { sides } from '../kit/builder.js';
import { weld } from '../weld.js';
import { act } from './acting.js';
import { makeArms, makeCords } from './arms.js';
import { makeBlade } from './blade.js';
import { makeFace } from './face.js';
import { MOODS } from './moods.js';
import { follow, hear, remember, seam } from './motion.js';
import { look, shapes } from './parts.js';
import { BOOT, PAIR, makePose } from './pose.js';
import { makeSheet } from './sheet.js';

const { PI, sin, cos, abs, max, min, hypot, sqrt } = Math;
const DOWN = new T.Vector3(0, -1, 0);

// body: where he stands. pose: the whole of him tips about a pivot.
// trunk: ball, head and knot lean and squash above planted boots.
function build(all, paint, skin) {
  const cut = shapes(),
    group = (parent, order = 'XYZ') => {
      const g = new T.Group();
      g.rotation.order = order;
      parent.add(g);
      return g;
    };
  const mesh = (parent, shape, name, m = paint) => {
    const o = new T.Mesh(shape, m);
    o.castShadow = true;
    o.name = name;
    parent.add(o);
    return o;
  };
  const pair = (parent, shape, name) => [mesh(parent, shape, name + 'L'), mesh(parent, shape, name + 'R')];

  const body = group(all),
    pose = group(body, 'XZY'),
    trunk = group(pose),
    skull = group(trunk, 'YXZ'),
    head = group(skull);
  head.position.y = look.head * 0.86;
  mesh(trunk, cut.body, 'body');
  mesh(skull, cut.head, 'head');
  mesh(skull, cut.knot, 'knot').position.set(...look.knot);
  const boots = pair(pose, cut.boot, 'boot'),
    legs = pair(pose, cut.leg, 'leg');
  for (const b of boots) b.rotation.order = 'YXZ';
  const mitts = PAIR.map((i) => {
    const m = mesh(all, cut.mitts[i], i ? 'mittR' : 'mittL', skin);
    m.frustumCulled = false;
    m.updateMorphTargets();
    return m;
  });
  const ties = PAIR.map((i) => {
    const t = mesh(mitts[i], cut.ties[i], i ? 'tieR' : 'tieL');
    t.position.set(sides[i] * 0.09, 0.13, -0.13);
    return t;
  });
  return { body, pose, trunk, skull, head, boots, legs, mitts, ties };
}

export function makePip() {
  const root = new T.Group(),
    all = new T.Group();
  root.name = 'pip';
  root.add(all);
  const paint = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x100e18 });
  const skin = paint.clone();
  skin.emissive.set(0x26263a);
  const cloth = paint.clone();
  cloth.emissive.set(0x3a0822);
  cloth.side = T.DoubleSide;

  const { body, pose, trunk, skull, head, boots, legs, mitts, ties } = build(all, paint, skin);
  const { P, words, clear, bridge } = makePose(),
    arms = makeArms(mitts, ties, pose, P);
  const sheet = makeSheet(),
    drawFace = makeFace(sheet),
    blade = makeBlade(sheet),
    drawCords = makeCords(sheet, arms.hold);
  const rag = new T.Mesh(sheet.finish(), cloth);
  rag.name = 'soft';
  rag.castShadow = true;
  rag.frustumCulled = false;
  all.add(rag);
  // Ball, head, knot, boots, legs and ties reach the screen in one draw.
  const whole = weld(all, paint);
  whole.body.frustumCulled = false;
  whole.body.castShadow = true;

  const me = remember(),
    a = new T.Vector3(),
    b = new T.Vector3();

  // Boots do not ride along with a bob, they reach for the floor.
  function stand(i, bob) {
    const d = sides[i],
      f = boots[i],
      l = legs[i],
      k = BOOT[i];
    f.position.set(d * (P[k.x] + look.stance), P[k.y] - P.pivot - bob, P[k.z]);
    f.rotation.set(P[k.pitch], d * P[k.turn], 0);
    // A tilting sole pivots on toe or heel instead of digging in.
    f.position.y += abs(sin(P[k.pitch])) * 0.13;
    a.set(d * look.hipX, look.hipY, 0).applyMatrix4(trunk.matrix);
    b.set(0, 0.12, -0.03).applyEuler(f.rotation).add(f.position).sub(a);
    const n = b.length();
    l.position.copy(a);
    l.scale.set(1, max(0.05, n), 1);
    l.quaternion.setFromUnitVectors(DOWN, b.divideScalar(n || 1));
  }

  function seat() {
    pose.position.set(P.px, P.pivot + P.py, P.pz);
    pose.rotation.set(P.rx, P.ry, P.rz);
    trunk.position.y = -P.pivot;
    const s = 1 + max(-0.42, min(0.24, P.sq)),
      w = 1 / sqrt(max(0.4, s));
    trunk.scale.set(w, s, w);
    trunk.rotation.set(P.lean, P.twist, P.roll);
    // The head keeps its own roundness: it takes under half of the squash.
    const hs = 1 + 0.34 * P.sq,
      hw = 1 / sqrt(hs);
    skull.position.set(0, look.headY + P.hup - look.head * 0.28 * max(0, -P.sq), 0);
    skull.scale.set(hw / w, hs / s, hw / w);
    skull.rotation.set(P.hx, P.hy, P.hz);
    if (P.stick > 0) {
      // Lying down, head and ball carry him. Drop him onto whichever is lower.
      const z = min(PI / 2, hypot(P.rx, P.rz)),
        low = min(cos(z) * look.headY - look.head, cos(z) * look.ballY - look.ball, -sin(z) * 0.13);
      pose.position.y += (-low - pose.position.y) * P.stick;
    }
    trunk.updateMatrix();
    const bob = P.py && !P.rx && !P.rz ? P.py * 0.8 : 0;
    for (const i of PAIR) stand(i, bob);
  }

  // `h` is the hero of the sim, `hs` his two hands: pitch > 0 aims up, big is
  // 0..1 or a boolean. `eye` is the camera.
  function update(h, hs, dt, { reduce = false, eye = null } = {}) {
    dt = min(max(dt || 0, 0), 0.1);
    follow(me, h, hs, dt, reduce, eye);
    clear();
    act(P, words, me, h);
    me.still?.(P, words);
    bridge(seam(me, h), me.cut, dt);

    body.position.set(h.x, h.y, h.z);
    body.rotation.y = me.yaw;
    seat();
    root.updateMatrixWorld(true);
    arms.update(me, h, hs, dt);
    drawFace(skull.matrixWorld, P, clampSym(-me.nodZ.at * 0.05 - me.rate * 0.02, 0.35));
    blade.draw(skull.matrixWorld, P, me, h, dt, a.set(0, look.ballY, 0).applyMatrix4(trunk.matrixWorld));
    sheet.light(drawCords(trunk.matrixWorld, mitts, me, h, hs));

    // A soft flicker while he can not be hit again. Hurt itself stays solid.
    // He is also safe after a clean clap or at the end of a duel. Only pain blinks.
    if (!(h.inv > 0)) me.sore = false;
    all.visible = !(me.sore && h.state !== 'hurt' && h.state !== 'dead' && sin(me.clock * (reduce ? 16 : 44)) > 0.45);
    whole.sync();
    me.first = false;
  }

  // One still for a print, at the origin and facing the camera. `mood` is a name
  // from moods.js or an entry of the same shape, `t` lets the cloth and the
  // breathing move on.
  function portrait(mood, t = 0) {
    if (typeof mood === 'string' && !Object.hasOwn(MOODS, mood)) throw new Error('No such mood ' + mood);
    const far = Infinity,
      { act: still, wind = 0 } = typeof mood === 'string' ? MOODS[mood] : mood;
    const h = {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      run: 0,
      state: 'ground',
      age: 0.3,
      groundY: 0,
      air: far,
      land: far,
      handup: far,
      clap: far,
      caught: far,
      punch: [far, far],
      charged: 0,
      carry: null,
      inv: 0,
      stretch: 0,
    };
    const hs = sides.map((side) => ({ side, phase: 'dock', role: '', age: 9, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, big: 0 }));
    Object.assign(me, { first: true, joy: 99, sore: false, clock: t, lens: 0, still, wind });
    // The cloth needs a moment to settle, and the wind is only pretended.
    for (let i = 0; i < 50; i++) {
      update(h, hs, 1 / 60);
      me.clock = t;
    }
    Object.assign(me, { first: true, still: null, wind: 0 });
    return root;
  }

  return {
    root,
    update,
    portrait,
    event: (e) => hear(me, e),
    sync: whole.sync,
    // A crown band about .42 m across comes to rest on `head`.
    head,
    mitts,
    nodes: blade.nodes,
    dispose() {
      rag.geometry.dispose();
      paint.dispose();
      skin.dispose();
      cloth.dispose();
    },
  };
}
