// node --test studies/crew/kit/fight.test.mjs : every rule of the punch system, and falling apart, on a small test bully and on saw, bomb and walker. Needs `npm ci` in game/.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
const game = new URL('../../../game/package.json', import.meta.url).href;
registerHooks({ resolve: (name, at, next) => next(name, /^three($|\/)/.test(name) ? { ...at, parentURL: game } : at) });
const T = await import('three'),
  { rough } = await import('../../bullies-v2/rig.js'),
  { FIRST, fallTimes, makeFight, makeTally, wearDents } = await import('./fight.js'),
  { makeBurst } = await import('./burst.js');
const V = (...a) => new T.Vector3(...a),
  types = (l) => l.map((e) => e.type).join(' ');

// A complete small bully: a body with a face, a hammer on either side. The right one hangs on a pin of the arm.
function tiny() {
  const box = (node, kind, name, x, y, z, w, h, d) => ({
    node,
    kind,
    name,
    geometry: new T.BoxGeometry(w, h, d).translate(x, y, z),
  });
  const nodes = [
    { name: 'body', at: [0, 2, 0] },
    { name: 'head', parent: 'body', at: [0, 1.6, 0] },
    { name: 'armL', parent: 'body', at: [1.2, 0.5, 0] },
    { name: 'hammerL', parent: 'armL', at: [1, 0, 0] },
    { name: 'springL', parent: 'hammerL', at: [0.4, 0, 0] },
    { name: 'armR', parent: 'body', at: [-1.2, 0.5, 0] },
    { name: 'hammerR', parent: 'armR', at: [-1, 0, 0] },
  ];
  const parts = [
    box('body', 'red', 'trunk', 0, 0, 0, 2, 2, 1.4),
    box('body', 'steel', 'belt', 0, -0.6, 0, 2.1, 0.2, 1.5),
    box('head', 'yellow', 'head', 0, 0, 0, 1.8, 1.6, 1.6),
    box('armL', 'blue', 'arm', 0.5, 0, 0, 1, 0.4, 0.4),
    box('armR', 'blue', 'arm', -0.5, 0, 0, 1, 0.4, 0.4),
    box('hammerL', 'steel', 'hammer', 0.5, 0, 0, 0.8, 1.6, 0.8),
    box('springL', 'brass', 'spring', 0.4, 0, 0, 0.3, 0.3, 0.3),
    box('hammerR', 'steel', 'hammer', -0.5, 0, 0, 0.8, 1.6, 0.8),
    {
      node: 'body',
      name: 'heat',
      mesh: new T.Mesh(
        new T.PlaneGeometry(9, 9),
        new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending }),
      ),
    },
  ];
  return {
    nodes,
    parts,
    mounts: [
      { node: 'hammerL', at: [0, 0, 0], r: 0.4 },
      { node: 'armR', at: [-1, 0, 0], r: 0.4, tool: 'hammerR' },
    ],
    core: { node: 'head', at: [0, 0, 0.8], r: 0.8 },
  };
}
// `at` moves and turns him in the world; every place below is taken from his joints.
function meet(o = {}, model = tiny()) {
  const rig = rough('tiny', model.nodes, model.parts),
    scene = new T.Scene();
  scene.add(rig.root);
  rig.root.position.set(3, 0.5, -2);
  rig.root.rotation.y = 0.8;
  const heard = [],
    fight = makeFight({
      id: 'tiny-1',
      joints: rig.joints,
      mounts: model.mounts,
      core: model.core,
      on: (e) => heard.push(e.type),
      ...o,
    });
  const on = (which, off = [0, 0, 0]) => {
    const p = V();
    fight.where(which, p);
    return p.add(V(...off));
  };
  const punch = (which, b = {}) => fight.hit({ point: on(which), fresh: true, ...b }),
    run = (s) => {
      for (let i = 0; i < s * 60; i++) fight.tick(1 / 60);
    };
  return { model, rig, scene, fight, heard, on, punch, run };
}
const disarmed = (o) => {
    const m = meet(o);
    for (const i of [0, 0, 1, 1]) m.punch(i);
    return m;
  },
  given = (o) => {
    const m = disarmed(o);
    m.run(1);
    return m;
  };

test('only the part that was struck takes damage', () => {
  const { fight, punch, on } = meet(),
    { record } = fight;
  assert.equal(types(punch(0)), 'mount');
  assert.deepEqual(record.mounts, [1, 2]);
  assert.equal(record.core, 6);
  const [e] = punch('core');
  assert.equal(e.type, 'crack');
  assert.equal(e.level, 1);
  assert.equal(e.of, 6);
  assert.deepEqual(record.mounts, [1, 2]);
  assert.equal(record.core, 5);
  assert.deepEqual(fight.hit({ point: on('core', [0, -1.1, 0]) }), [{ type: 'none', why: 'body' }]);
  assert.deepEqual([record.mounts, record.core], [[1, 2], 5]);
  const p = on(1);
  assert.equal(fight.hit({ point: [p.x, p.y, p.z] })[0].mount, 1); // arrays too
});
test('the aim: as thick as a fist, no more, and the square hit wins', () => {
  const { on } = meet(),
    r = 0.4 * 0.43,
    near = (d, o) => meet().fight.hit({ point: on(0, [0, d, 0]), ...o })[0].type;
  assert.equal(near(r + 0.14), 'mount');
  assert.equal(near(r + 0.18), 'none');
  assert.equal(near(r + 0.18, { r: 0.3 }), 'mount');
  // The fist moves on by its own thickness, along its way only.
  assert.equal(near(r + 0.28, { dir: [0, -9, 0] }), 'mount');
  assert.equal(near(r + 0.28, { dir: [0, 9, 0] }), 'none');
  assert.equal(near(r + 0.34, { dir: [0, -9, 0] }), 'none');
  // Between two parts: inside the face and just beside the pin is the face; on the pin it is the pin, however big the face.
  const m = tiny();
  m.mounts = [{ node: 'head', at: [0.5, 0, 0.8], r: 0.2 }];
  const a = (x) => {
    const h = meet({}, m);
    h.scene.updateMatrixWorld(true);
    const q = V(x, 0, 0.8).applyMatrix4(h.rig.joints.head.matrixWorld);
    return h.fight.hit({ point: q })[0].type;
  };
  assert.equal(a(0.25), 'crack');
  assert.equal(a(0.5), 'mount');
});
test('it goes where his joints are now', () => {
  const { fight, rig, on } = meet(),
    before = on(0);
  rig.joints.armL.rotation.z = 1.4;
  assert.equal(fight.hit({ point: before })[0].type, 'none');
  assert.equal(fight.hit({ point: on(0) })[0].type, 'mount');
});
test('two mounts: he looks tough, then he surrenders, and never attacks again', () => {
  const { fight, punch, run, heard, rig } = meet();
  assert.ok(fight.mayAttack && fight.lockable);
  punch(0);
  const first = punch(0);
  assert.equal(types(first), 'mount toolOff tough');
  assert.equal(first[1].tool, 'hammerL');
  assert.equal(first[1].left, 1);
  assert.equal(fight.state, 'tough');
  assert.ok(!fight.mayAttack && fight.lockable);
  run(1.6);
  assert.equal(fight.state, 'armed');
  assert.ok(fight.mayAttack);
  assert.equal(punch(0)[0].why, 'body'); // where the first one was there is nothing left to hit
  punch(1);
  const last = punch(1);
  assert.equal(types(last), 'mount toolOff surrender cancel release');
  assert.equal(last[1].tool, 'hammerR');
  assert.ok(rig.joints.hammerR);
  assert.equal(fight.record.fate, 'spared');
  assert.ok(!fight.lockable && !fight.visible);
  run(1);
  assert.ok(fight.visible);
  assert.equal(heard.filter((t) => t === 'visible').length, 1);
  run(60);
  assert.ok(!fight.mayAttack);
  assert.equal(fight.state, 'surrendered');
});
test('two clamps on one tool: the first only loosens it', () => {
  const m = tiny();
  m.mounts = [0.3, -0.3].map((y) => ({ node: 'hammerL', at: [0, y, 0], r: 0.25 }));
  const { punch } = meet({}, m);
  punch(0);
  assert.equal(types(punch(0)), 'mount loose tough');
  punch(1);
  const l = punch(1);
  assert.equal(types(l), 'mount toolOff surrender cancel release');
  assert.equal(l[1].tool, 'hammerL');
});
test('one mount: no tough act', () => {
  const m = tiny();
  m.mounts.pop();
  const { punch } = meet({}, m);
  punch(0);
  assert.equal(types(punch(0)), 'mount toolOff surrender cancel release');
});
test('after the surrender queued blows, combos, ricochets, rockets and claps do nothing', () => {
  const { fight, punch, on } = given(),
    before = JSON.stringify(fight.record);
  for (const b of [
    { fresh: false },
    { fresh: undefined },
    { age: 1.1 },
    { kind: 'ricochet' },
    { kind: 'rocket' },
    { kind: 'clap' },
    { kind: 'pull' },
  ])
    assert.deepEqual(punch('core', b), [{ type: 'none', why: 'cancelled' }], JSON.stringify(b));
  assert.equal(punch(0)[0].why, 'body');
  assert.equal(fight.hit({ point: on('core', [0, -2, 0]), fresh: true })[0].why, 'body');
  assert.equal(JSON.stringify(fight.record), before);
});
test('before his cover can be seen nothing counts, and the disarming hit never does', () => {
  const { fight, punch, run } = disarmed();
  assert.equal(fight.record.pokes, 0);
  for (let i = 0; i < 5; i++) assert.equal(punch('core')[0].why, 'cancelled');
  assert.equal(fight.record.pokes, 0);
  run(1);
  punch('core', { age: 0.5 });
  assert.equal(fight.record.pokes, 0);
  punch('core');
  assert.equal(fight.record.pokes, 1);
  const by = disarmed({ cover: Infinity });
  by.run(9);
  assert.ok(!by.fight.visible);
  by.fight.show();
  by.fight.show();
  assert.ok(by.fight.visible);
  assert.equal(types(by.punch('core')), 'crack');
});
test('three fresh blows on the face are one incident, at most one, even if he survives', () => {
  const { fight, punch, run } = given();
  assert.equal(types(punch('core')), 'crack');
  run(5);
  assert.equal(types(punch('core')), 'crack');
  assert.ok(!fight.record.incident);
  assert.equal(types(punch('core')), 'crack incident');
  assert.equal(fight.record.fate, 'spared');
  assert.equal(types(punch('core')), 'crack');
  const t = makeTally();
  t.note(fight.record);
  t.note(fight.record);
  assert.equal(t.incidents, 1);
  assert.ok(!t.clean);
  assert.equal(t.spared, 1);
  punch('core');
  const end = punch('core');
  assert.equal(types(end), 'burst release');
  assert.equal(end[0].armed, false);
  t.note(fight.record);
  assert.equal(t.incidents, 1);
  assert.equal(t.destroyed, 1);
  assert.equal(t.spared, 0);
});
test('two fists of one press count once, in any order', () => {
  for (const order of [
    [7, 7, 8, 8],
    [7, 8, 7, 8, 7, 8],
  ]) {
    const { fight, punch } = given();
    for (const press of order) punch('core', { press });
    assert.equal(fight.record.pokes, 2);
    assert.ok(!fight.record.incident);
    punch('core', { press: 9 });
    assert.ok(fight.record.incident);
  }
  const { fight, punch, run } = disarmed();
  punch('core', { press: 3 });
  run(1);
  assert.equal(punch('core', { press: 3 })[0].why, 'cancelled');
  assert.equal(fight.record.pokes, 0); // pressed before he could be seen
});
test('after the surrender only the plate is the face, and only from the front', () => {
  const go = (x, y, z, d) => {
    const { fight, rig, scene } = given();
    scene.updateMatrixWorld(true);
    const e = rig.joints.head.matrixWorld;
    return fight.hit({ point: V(x, y, z).applyMatrix4(e), dir: d && V(...d).transformDirection(e), fresh: true })[0];
  };
  for (const a of [
    [0, 0, 0.8],
    [0.7, -0.7, 0.8],
    [0, 0, 0.8, [0, 0, -1]],
    [0.5, 0, 0.8, [-1, 0, -0.6]],
    [0, 0, 1.1, [0, 0, -3]],
  ])
    assert.equal(go(...a).type, 'crack', JSON.stringify(a)); // the last one: the middle of the fist, not its skin
  for (const a of [
    [0, 0, 0.8, [-1, 0, 0]],
    [0, 0, 0.8, [0, 0, 1]],
    [0, 0, 0.8, [0, -1, 0]],
    [0.9, 0, 0.8],
    [0, -0.95, 0.8],
    [0, 0.8, 0.3, [0, -1, -1]],
    [0.8, 0, 0.3],
  ])
    assert.equal(go(...a).why, 'body', JSON.stringify(a));
});
test('however cracked he was, it takes three to break him once he gave up', () => {
  const { fight, punch, run } = meet();
  for (let i = 0; i < 5; i++) assert.equal(types(punch('core')), 'crack');
  assert.equal(fight.record.core, 1);
  for (const i of [0, 0, 1, 1]) punch(i);
  run(1);
  const [a] = punch('core', { power: 4 });
  assert.equal(a.type, 'crack');
  assert.equal(a.level, 5);
  assert.equal(types(punch('core', { power: 4 })), 'crack');
  assert.equal(types(punch('core', { power: 4 })), 'incident burst release');
});
test('destroying an armed bully is no incident, and neither is acid', () => {
  const a = meet(),
    all = [];
  for (let i = 0; i < 6; i++) all.push(...a.punch('core'));
  assert.equal(types(all), 'crack crack crack crack crack burst release');
  assert.deepEqual(all.at(-2), { type: 'burst', cause: 'fist', armed: true });
  assert.equal(a.fight.state, 'gone');
  assert.ok(!a.fight.mayAttack && !a.fight.lockable);
  assert.equal(a.punch('core')[0].why, 'gone');
  const b = given();
  b.punch('core');
  b.punch('core');
  assert.equal(types(b.fight.hit({ kind: 'world' })), 'burst release');
  assert.equal(b.fight.record.fate, 'destroyed');
  assert.ok(!b.fight.record.incident);
  const t = makeTally();
  t.note(a.fight.record);
  t.note({ ...b.fight.record, id: 'other' });
  assert.ok(t.clean);
  assert.equal(t.destroyed, 2);
});
test('a clap jams the blades, a returned rocket takes the launcher off', () => {
  const { fight, punch, run } = meet(),
    both = fight.hit({ kind: 'clap' });
  assert.equal(types(both), 'mount mount');
  assert.ok(both.every((e) => e.jammed && e.damage === 0));
  assert.ok(fight.jammed(1));
  assert.deepEqual(fight.record.mounts, [2, 2]);
  assert.equal(types(punch(0, { kind: 'pull' })), 'mount toolOff tough');
  run(2.5);
  assert.equal(punch(1, { kind: 'pull' })[0].why, 'closed'); // too late
  punch(1, { kind: 'clap' });
  assert.equal(types(punch(1)), 'mount toolOff surrender cancel release');
  const r = meet();
  assert.equal(types(r.punch(1, { kind: 'rocket' })), 'mount toolOff tough');
  assert.equal(r.punch('core', { kind: 'rocket' })[0].level, 2);
  assert.equal(r.punch('core', { kind: 'clap' })[0].type, 'none');
  assert.deepEqual(r.fight.record.mounts, [2, 0]);
});
test('a clap jams a shut mount, and a jammed one is open', () => {
  for (const at of [true, false]) {
    const { fight, on, punch, run } = meet({ guard: () => true });
    fight.hit({ kind: 'clap', ...(at && { point: on(0) }) });
    assert.ok(fight.jammed(0));
    assert.equal(fight.jammed(1), !at);
    assert.equal(types(punch(0)), 'mount toolOff tough');
    run(3);
    assert.equal(punch(1)[0].why, 'closed');
  }
});
test('his cover may fall in the middle of the last blow: nothing is lost from the list', () => {
  let f;
  const m = meet({ on: (e) => e.type === 'surrender' && f.show() });
  f = m.fight;
  for (const i of [0, 0, 1]) m.punch(i);
  assert.equal(types(m.punch(1)), 'mount toolOff surrender cancel release');
  assert.ok(f.visible);
});
test('a mount can be shut, or taken by a trick', () => {
  let stuck = false;
  const { fight, punch } = meet({ guard: () => !stuck });
  assert.deepEqual(punch(0), [{ type: 'none', why: 'closed', mount: 0 }]);
  stuck = true;
  assert.equal(punch(0)[0].type, 'mount');
  assert.equal(types(fight.disarm(1)), 'toolOff tough');
  assert.equal(types(fight.disarm()), 'toolOff surrender cancel release');
  assert.deepEqual(fight.disarm(), []);
  const m = tiny();
  m.mounts = [];
  assert.equal(types(meet({}, m).fight.disarm()), 'surrender cancel release');
  m.mounts = [{ node: 'nowhere', at: [0, 0, 0], r: 1 }];
  const h = meet({}, m);
  assert.deepEqual(h.fight.lost, ['nowhere']);
  assert.equal(h.punch('core')[0].type, 'crack');
});
test('the same dented bully comes back', () => {
  const a = given(),
    stamps = [],
    damage = { hit: (...x) => stamps.push(x), clear() {} };
  a.punch('core');
  a.punch('core');
  for (let i = 0; i < 30; i++) a.fight.dent(damage, i % 3, { x: 0.123 * i, y: -1.5, z: 0.7 }, { r: 0.21, dent: 0.8 });
  const save = JSON.stringify(a.fight.record);
  assert.equal(a.fight.record.dents.length, 24);
  assert.ok(save.length < 1800, `${save.length} characters`);
  const record = JSON.parse(save),
    seen = stamps.slice(6);
  stamps.length = 0;
  wearDents(record, damage);
  assert.deepEqual(stamps, seen);
  const b = meet({ record });
  assert.equal(b.fight.state, 'surrendered');
  assert.ok(b.fight.visible && !b.fight.mayAttack && !b.fight.lockable);
  assert.equal(types(b.punch('core')), 'crack incident');
  assert.equal(record.pokes, 2, 'the saved record is his own');
  const half = meet();
  half.punch(0);
  half.punch(0);
  const c = meet({ record: JSON.parse(JSON.stringify(half.fight.record)) });
  assert.ok(c.fight.mayAttack);
  assert.equal(c.fight.left, 1);
  c.punch(1);
  assert.equal(types(c.punch(1)), 'mount toolOff surrender cancel release');
  const t = makeTally(
    JSON.parse(
      JSON.stringify(
        (() => {
          const u = makeTally();
          u.note(b.fight.record);
          return u;
        })(),
      ),
    ),
  );
  t.note({ ...record, incident: false });
  assert.equal(t.incidents, 1);
});
test('he comes back spared with other mounts, or none', () => {
  const a = given();
  for (let i = 0; i < 3; i++) a.punch('core');
  const save = JSON.stringify(a.fight.record);
  for (const n of [0, 1, 3]) {
    const m = tiny();
    m.mounts = [m.mounts[0], m.mounts[1], m.mounts[0]].slice(0, n);
    const { fight, punch } = meet({ id: 'other', record: JSON.parse(save) }, m),
      { record } = fight,
      t = makeTally();
    t.note(record);
    assert.deepEqual(
      [record.id, record.fate, record.incident, record.pokes, record.core, record.mounts],
      ['tiny-1', 'spared', true, 3, 3, Array(n).fill(0)],
    );
    assert.ok(!fight.mayAttack && !fight.lockable && fight.visible && !t.clean);
    if (n) assert.equal(punch(0)[0].why, 'body');
    assert.equal(types(punch('core')), 'crack');
  }
  const b = meet();
  b.punch(0);
  b.punch('core');
  const m = tiny();
  m.mounts.pop();
  const c = meet({ record: b.fight.record }, m);
  assert.deepEqual([c.fight.record.mounts, c.fight.record.core, c.fight.state], [[2], 5, 'armed']);
  a.fight.hit({ kind: 'world' });
  m.mounts = [];
  assert.equal(meet({ record: a.fight.record }, m).fight.state, 'gone');
});

// ---- falling apart
const shape = (o) => {
  const l = [];
  o.traverse((x) => l.push([x.name, x.parent?.name, x.visible, x.matrixAutoUpdate, ...x.matrixWorld.elements]));
  return JSON.stringify(l);
};
const fall = (b, s, dt = 1 / 60) => {
  let t = 0;
  while (t < s && b.tick(dt)) t += dt;
  return t;
};
const lowest = (p) => {
  const v = V();
  let y = Infinity;
  for (let i = 0; i < p.c.length; i += 3) y = Math.min(y, v.fromArray(p.c, i).applyQuaternion(p.q).y + p.p.y);
  return y;
};
const look = (b) => b.pieces.map((p) => [...p.p.toArray(), ...p.q.toArray()].map((v) => +v.toFixed(6)));
test('burst: one piece per joint, no jump, down to the floor, away, and back exactly', () => {
  const { rig, scene } = meet();
  scene.updateMatrixWorld(true);
  const was = shape(scene),
    before = new Map(rig.meshes.map((m) => [m, m.matrixWorld.clone()])),
    knocks = [],
    b = makeBurst(rig, { floor: 0.5, seed: 3, land: (...a) => knocks.push(a) });
  b.burst({ dir: [0, 0, 1] });
  scene.updateMatrixWorld(true);
  assert.equal(b.pieces.length, 7);
  assert.ok(rig.meshes.every((m) => m.parent.name.endsWith('-piece')));
  for (const [m, e] of before)
    m.matrixWorld.elements.forEach((v, i) => assert.ok(Math.abs(v - e.elements[i]) < 1e-5, m.name));
  assert.ok(!rig.meshes.find((m) => m.name === 'heat').visible);
  const high = Math.max(...b.pieces.map((p) => p.p.y));
  let top = 0;
  for (let i = 0; i < 30; i++) {
    b.tick(1 / 60);
    top = Math.max(top, ...b.pieces.map((p) => p.p.y));
  }
  assert.ok(top > high + 0.2, 'they fly up');
  const t = fall(b, 20);
  assert.ok(t < 9, `${t}`);
  assert.ok(b.pieces.every((p) => p.state === 'gone' && !p.g.visible));
  assert.ok(knocks.length >= 7);
  b.reset();
  scene.updateMatrixWorld(true);
  assert.equal(shape(scene), was);
  assert.equal(b.pieces.length, 0);
});
test('burst: the pieces lie on the floor, not in it, and stay', () => {
  const { rig } = meet(),
    b = makeBurst(rig, { floor: (x) => (x > 3 ? 0.5 : 0.2) });
  b.burst({ stay: Infinity });
  fall(b, 12);
  for (const p of b.pieces) {
    assert.equal(p.state, 'rest');
    const d = lowest(p);
    assert.ok(Math.abs(d - 0.5) < 0.02 || Math.abs(d - 0.2) < 0.02, `${p.name} ${d}`);
  }
  assert.equal(b.tick(1 / 60), false);
});
test('burst: the same seed, the same fall, at any frame rate', () => {
  const go = (seed, dt) => {
    const { rig } = meet(),
      b = makeBurst(rig, { floor: 0.5, seed });
    b.burst({ stay: Infinity });
    for (let i = 0; i < Math.round(1.5 / dt); i++) b.tick(dt);
    return look(b);
  };
  assert.deepEqual(go(5, 1 / 60), go(5, 1 / 60));
  assert.deepEqual(go(5, 1 / 60), go(5, 1 / 30));
  assert.notDeepEqual(go(5, 1 / 60), go(6, 1 / 60));
});
test('toolOff: one weapon with all that hangs on it, lies there while he moves on, and outlasts his burst', () => {
  const { rig, scene } = meet(),
    was = (scene.updateMatrixWorld(true), shape(scene)),
    b = makeBurst(rig, { floor: 0.5 }),
    p = b.toolOff('hammerL');
  assert.equal(p.g.children.length, 2);
  assert.ok(rig.joints.hammerL.userData.off);
  assert.equal(b.toolOff('hammerL'), null);
  assert.equal(rig.joints.hammerL.children.length, 1);
  const t = fall(b, 9);
  assert.equal(p.state, 'rest');
  assert.ok(t < 4, `${t}`);
  const at = p.p.clone();
  assert.ok(Math.hypot(at.x - 3, at.z + 2) - p.size * 0.6 > 1.05 * 0.43, 'beside him, not in him');
  rig.joints.armL.rotation.z = 1;
  rig.root.position.x += 1;
  rig.root.updateMatrixWorld(true);
  assert.equal(b.tick(1 / 60), false);
  assert.ok(at.equals(p.p));
  b.burst();
  fall(b, 12);
  assert.equal(p.state, 'rest');
  assert.ok(p.g.visible);
  assert.equal(b.pieces.length, 6); // the pin of the spring went with the hammer
  b.reset();
  assert.ok(!rig.joints.hammerL.userData.off);
  rig.joints.armL.rotation.z = 0;
  rig.root.position.x -= 1;
  scene.updateMatrixWorld(true);
  assert.equal(shape(scene), was);
});
test('burst: jets and puddles go out, guests stay unseen, and all are back after reset', () => {
  const { rig, scene } = meet(),
    glass = () => new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial()),
    put = (name, joint) => {
      const m = glass();
      m.name = name;
      rig.joints[joint].add(m);
      return m;
    };
  const hose = put('hose', 'armL'),
    jet = put('jet', 'hammerL'),
    puddle = put('puddle', 'body'),
    rag = put('rag', 'body'),
    drop = glass(),
    idle = put('idle', 'head'),
    kid = put('kid', 'springL'),
    far = put('far', 'armR');
  hose.userData.stays = jet.userData.stays = drop.userData.stays = true;
  rag.add(drop);
  idle.visible = false;
  rig.own.push(hose, jet, rag, idle, kid, far); // the puddle hangs on him without being on any list
  rig.joints.springL.visible = false;
  rig.joints.armR.scale.setScalar(1e-3);
  scene.updateMatrixWorld(true);
  const was = shape(scene),
    b = makeBurst(rig, { floor: 0.5 }),
    inPiece = (m) => {
      for (let o = m; o; o = o.parent) if (o.name.endsWith('-piece')) return true;
      return false;
    };
  const lit = (o) => {
    for (; o; o = o.parent) if (!o.visible) return false;
    return true;
  };
  const t = b.toolOff('hammerL');
  assert.deepEqual(
    t.g.children.map((m) => m.name),
    ['hammer'],
  );
  b.burst();
  assert.deepEqual(b.pieces.map((p) => p.name).sort(), ['armL', 'body', 'hammerL', 'head']);
  assert.ok(inPiece(rag) && lit(rag));
  for (const m of [hose, jet, puddle, drop, idle, kid, far]) assert.ok(!lit(m), m.name);
  for (const m of [hose, jet, puddle, idle, kid, far]) assert.ok(!inPiece(m), m.name);
  fall(b, 12);
  b.reset();
  scene.updateMatrixWorld(true);
  assert.equal(shape(scene), was);
});
test('burst: a welded bully comes apart like any other, and is one mesh again after reset', async () => {
  const { weld } = await import('./weld.js'),
    plain = meet(),
    { rig, scene } = meet(),
    node = globalThis.process;
  Object.defineProperty(globalThis, 'process', { value: undefined, configurable: true, writable: true });
  let made;
  try {
    made = weld(rig);
  } finally {
    globalThis.process = node;
  }
  scene.updateMatrixWorld(true);
  const was = shape(scene),
    single = rig.meshes.filter((m) => m.name !== 'heat'),
    on = (l) => l.every((m) => m.visible),
    off = (l) => l.every((m) => !m.visible);
  assert.ok(made.length && on(made) && off(single));
  const go = (r) => {
      const b = makeBurst(r, { floor: 0.5, seed: 4 });
      b.toolOff('hammerL');
      for (let i = 0; i < 40; i++) b.tick(1 / 60);
      return b;
    },
    a = go(plain.rig),
    b = go(rig);
  assert.ok(on(made));
  assert.deepEqual(
    single.filter((m) => m.visible).map((m) => m.name),
    ['hammer', 'spring'],
  );
  assert.deepEqual(look(b), look(a));
  made[0].skeleton.update();
  const k = made[0].skeleton.bones.indexOf(rig.joints.hammerL) * 16;
  assert.ok(
    made[0].skeleton.boneMatrices.slice(k, k + 16).every((v) => v === 0),
    'his hand is empty',
  );
  for (const x of [a, b]) {
    x.burst();
    for (let i = 0; i < 60; i++) x.tick(1 / 60);
  }
  assert.ok(off(made) && on(single));
  assert.deepEqual(look(b), look(a));
  b.reset();
  scene.updateMatrixWorld(true);
  assert.equal(shape(scene), was);
  b.burst();
  assert.equal(b.pieces.length, 7);
  b.reset();
  assert.equal(shape(scene), was);
});
test('toolOff: a list of joints falls as so many pieces', () => {
  const { rig, scene } = meet(),
    was = (scene.updateMatrixWorld(true), shape(scene)),
    b = makeBurst(rig, { floor: 0.5 }),
    p = b.toolOff(['hammerL', 'hammerR'], { dir: [0, 0, 1] });
  assert.equal(p.name, 'hammerL');
  assert.equal(b.pieces.length, 2);
  assert.ok(b.pieces[0].v.angleTo(b.pieces[1].v) > 0.1);
  assert.equal(b.toolOff(['hammerL']), null);
  fall(b, 9);
  b.reset();
  scene.updateMatrixWorld(true);
  assert.equal(shape(scene), was);
});
test('tough: he plays `disarmed` only until it would drop the next tool', () => {
  const m = meet(),
    J = m.rig.joints,
    home = J.hammerR.position.clone(),
    acting = {
      pose({ phase, p = 0 }) {
        const s = phase === 'act' ? p * 5 : 0,
          u = Math.max(0, s - 0.9);
        J.body.rotation.y = 0.8 * s;
        J.body.position.x = s;
        J.armR.rotation.x = s;
        J.hammerR.position.copy(home);
        J.hammerR.position.y -= 10 * u * u;
        J.hammerL.position.y = s > 0.1 && phase === 'act' ? -9 : 0;
      },
    };
  const falls = fallTimes(m.rig, acting, m.model.mounts, 5);
  assert.ok(falls[1] > 0.8 && falls[1] < 1.02, String(falls));
  assert.ok(falls[0] < 0.2);
  assert.ok(J.hammerR.position.equals(home));
  const tough = (i, o) => {
    const f = meet({ falls, ...o });
    f.punch(i);
    return f.punch(i).find((e) => e.type === 'tough');
  };
  assert.deepEqual(tough(0), { type: 'tough', time: 1.5, play: 'disarmed', until: falls[1] });
  assert.deepEqual(tough(1), { type: 'tough', time: 1.5, play: 'gasp', until: 1.5 });
  assert.deepEqual(tough(0, { falls: undefined }), { type: 'tough', time: 1.5, play: 'disarmed', until: 1.5 });
});
test('a tool that carries another takes it along', () => {
  const m = tiny();
  m.mounts[0].tool = ['hammerL', 'hammerR'];
  const falls = Object.assign([0, 1], { by: { hammerL: 1, hammerR: 0 } });
  const a = meet({ falls }, m);
  a.punch(0);
  assert.equal(types(a.punch(0)), 'mount toolOff surrender cancel release');
  const b = meet({ falls }, m);
  b.punch(1);
  const l = b.punch(1);
  assert.equal(types(l), 'mount toolOff tough');
  assert.deepEqual([l[2].play, l[2].until], ['disarmed', 1]);
  b.punch(0);
  assert.equal(types(b.punch(0)), 'mount toolOff surrender cancel release');
});
test('toolOff: nothing comes out of a lost tool, until reset', () => {
  const { rig, scene } = meet(),
    said = [],
    fx = { emit: (n, o) => said.push(n) },
    live = { spin: [1, 1], smoke: 1, dizzy: 1 };
  Object.assign(rig, {
    fx,
    live,
    sockets: [
      { fx: 'swish', node: 'hammerL', live: 'spin', i: 0 },
      { fx: 'swish', node: 'hammerR', live: 'spin', i: 1 },
      { fx: 'steam', node: 'springL', live: 'smoke' },
      { fx: 'stars', node: 'head', live: 'dizzy' },
    ],
  });
  rig.joints.armL.userData.follows = 'hammerL';
  const b = makeBurst(rig, { floor: 0 });
  b.toolOff('hammerL');
  for (const n of ['hammerL', 'springL', 'armL', 'hammerR', 'body']) rig.fx.emit(n, { on: rig.joints[n] });
  rig.fx.emit('free');
  assert.deepEqual(said, ['hammerR', 'body', 'free']);
  rig.live.spin[1] = 3;
  live.spin[0] = 5;
  assert.deepEqual([rig.live.spin[0], rig.live.spin[1], rig.live.smoke, rig.live.dizzy], [0, 3, 0, 1]);
  b.reset();
  assert.equal(rig.fx, fx);
  assert.equal(rig.live, live);
  assert.deepEqual(live.spin, [5, 3]);
  scene.clear();
});
test('burst: into a hole they are gone', () => {
  const { rig } = meet(),
    b = makeBurst(rig, { floor: () => -Infinity });
  b.burst();
  fall(b, 9);
  assert.ok(b.pieces.every((p) => p.state === 'gone'));
});
for (const name of ['saw', 'bomb', 'walker'])
  test(`${name}: on hills and stairs every piece comes to rest, on the floor, and goes away`, async () => {
    const { makeModel } = await import(`../../bullies-v2/${name}/model.js`),
      { rig } = meet({}, { ...makeModel(), ...FIRST[name] }),
      v = V();
    for (const floor of [
      (x) => (x - 3) * 0.364,
      (x) => Math.floor(x / 0.5) * 0.2 - 1,
      (x, z) => 0.05 * ((x - 3) ** 2 + (z + 2) ** 2),
    ])
      for (let seed = 1; seed < 5; seed++) {
        const b = makeBurst(rig, { floor });
        b.burst({ seed, stay: Infinity });
        const t = fall(b, 30);
        assert.ok(t < 9, `${floor} ${seed}: ${t}`);
        for (const p of b.pieces)
          if (p.state === 'rest') {
            let gap = Infinity;
            for (let i = 0; i < p.c.length; i += 3) {
              v.fromArray(p.c, i).applyQuaternion(p.q).add(p.p);
              gap = Math.min(gap, v.y - floor(v.x, v.z));
            }
            assert.ok(gap < 0.02, `${p.name} hangs ${gap}`);
          }
        b.reset();
        b.burst({ seed });
        assert.ok(fall(b, 30) < 12);
        assert.ok(b.pieces.every((p) => p.state === 'gone' && !p.g.visible));
        b.reset();
      }
  });
for (const name of ['saw', 'bomb', 'walker'])
  test(`${name}: disarmed, spared, or in pieces`, async () => {
    const at = `../../bullies-v2/${name}/`,
      { makeModel } = await import(at + 'model.js'),
      { makeActing } = await import(at + 'acting.js'),
      m = { ...makeModel(), ...FIRST[name] },
      { rig, scene, fight, punch, run } = meet({}, m),
      acting = makeActing(Object.assign({ live: {} }, m, rig)),
      pose = (time) => {
        acting.pose({ time, phase: 'wind', p: 0.4, move: 0, flash: 0, extra: {} });
        acting.tick?.(1 / 60);
      };
    pose(1);
    scene.updateMatrixWorld(true);
    const was = shape(scene),
      b = makeBurst(rig, { floor: 0.5, seed: 2 }),
      { mounts } = m;
    mounts.forEach((k, i) => {
      const e = [...punch(i), ...punch(i)];
      assert.equal(types(e.slice(0, 3)), 'mount mount toolOff', JSON.stringify(e));
      const p = b.toolOff(e[2].tool);
      for (let t = 0; t < 60; t++) {
        pose(1 + t / 60);
        b.tick(1 / 60);
      }
      assert.ok(p.g.children.length);
    });
    assert.equal(fight.state, 'surrendered');
    run(1);
    assert.equal(types(punch('core')), 'crack');
    fall(b, 9);
    for (const p of b.pieces) assert.ok(p.state === 'rest' && lowest(p) > 0.47, `${p.name} ${lowest(p)}`);
    b.reset();
    pose(1);
    const c = makeBurst(rig, { floor: 0.5 });
    c.burst({ stay: Infinity });
    let worst = 0,
      n = 0;
    while (n++ < 900) {
      const t0 = performance.now();
      if (!c.tick(1 / 60)) break;
      worst = Math.max(worst, performance.now() - t0);
    }
    console.log(
      name,
      c.pieces.length,
      'pieces at rest after',
      (n / 60).toFixed(1),
      's; slowest step',
      worst.toFixed(1),
      'ms; far',
      Math.max(...c.pieces.map((p) => Math.hypot(p.p.x - 3, p.p.z + 2))).toFixed(1),
      'm',
    );
    assert.ok(n < 600);
    for (const p of c.pieces) assert.ok(lowest(p) > 0.46, `${p.name} ${lowest(p)}`);
    c.reset();
    scene.updateMatrixWorld(true);
    assert.equal(JSON.parse(shape(scene)).length, JSON.parse(was).length);
    assert.ok(rig.meshes.every((x) => !x.parent.name.endsWith('-piece')));
  });
