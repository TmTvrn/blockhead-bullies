import test from 'node:test';
import assert from 'node:assert/strict';
import { makePip } from '../../src/actors/pip/pip.js';
import { MOODS } from '../../src/actors/pip/moods.js';

const never = Infinity,
  dt = 1 / 60,
  { sin, cos } = Math;
const still = () => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  run: 0,
  state: 'ground',
  age: 1,
  air: never,
  land: never,
  handup: never,
  clap: never,
  caught: never,
  punch: [never, never],
  charged: 0,
  carry: null,
  inv: 0,
  stretch: 0,
  groundY: 0,
  crowned: false,
});
const pair = (phase = 'dock', at = {}) =>
  [-1, 1].map((side) => ({ side, phase, age: 0, x: side * 0.4, y: 1.8, z: 0.5, yaw: 0, pitch: 0, big: 0, ...at }));
const find = (pip, name) => {
  let out;
  pip.root.traverse((o) => {
    if (o.name === name) out = o;
  });
  return out;
};
const sound = (pip) =>
  pip.root.traverse((o) => {
    assert.ok(o.matrixWorld.elements.every(Number.isFinite), o.name);
    if (o.isMesh) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name);
  });

test('Pip stays inside his budget and casts shadows', () => {
  const pip = makePip();
  let tris = 0,
    calls = 0;
  pip.update(still(), pair(), dt);
  pip.root.traverse((o) => {
    if (!o.isMesh || !o.layers.mask) return;
    const g = o.geometry;
    calls++;
    tris += (g.index ?? g.attributes.position).count / 3;
    assert.ok(o.castShadow, o.name);
  });
  assert.ok(tris < 6000, `${tris} triangles`);
  assert.ok(calls <= 6, `${calls} draws`);
});

test('every state and hand phase poses cleanly, with no pops at the seams', () => {
  const pip = makePip(),
    h = still(),
    skull = find(pip, 'head');
  let last = null;
  const states = [
    'ground',
    'air',
    'hang',
    'hoist',
    'zip',
    'swing',
    'air',
    'cable',
    'sling',
    'fly',
    'ride',
    'tug',
    'hurt',
    'ground',
    'rest',
    'win',
    'dead',
    'ground',
  ];
  const phases = ['dock', 'out', 'back', 'latch', 'ledge', 'under', 'hold', 'clap'],
    rip = { role: 'rip' };
  states.forEach((state, n) => {
    for (let i = 0; i < 40; i++) {
      Object.assign(h, {
        state,
        age: i * dt,
        air: state === 'air' ? i * dt : never,
        land: i * dt,
        stretch: 0.8,
        swing: { a: sin(i * 0.1), w: cos(i * 0.1), dx: 0, dz: 1 },
        line: { v: 14 },
        carry: state === 'ground' && i > 30 ? { kind: 'bully' } : null,
        run: state === 'ground' ? 1 : 0,
        vz: 3,
        z: h.z + 3 * dt,
      });
      const phase = phases[(n + (i > 20)) % 8];
      pip.update(h, pair(phase, { z: h.z + 0.5, ...(i > 30 && phase === 'latch' ? rip : {}) }), dt);
      sound(pip);
      const at = skull.getWorldPosition(skull.position.clone());
      at.z -= h.z;
      if (last && i < 2) assert.ok(at.distanceTo(last) < 0.3, `${state} popped ${at.distanceTo(last)}`);
      last = at;
    }
  });
});

test('hands report exactly where the sim put them on contact', () => {
  const pip = makePip(),
    h = still();
  pip.update(h, pair(), dt);
  const m = pair('clap', { y: 0.8, z: 0.6 });
  m[0].x = -0.16;
  m[1].x = 0.16;
  for (let i = 0; i < 4; i++) pip.update(h, m, dt);
  assert.ok(Math.abs(pip.mitts[0].position.x + 0.16) < 1e-6);
  m[0].x = m[1].x = 0;
  pip.update(h, m, dt);
  assert.ok(pip.mitts[1].position.x - pip.mitts[0].position.x > 0.15, 'palms never pass through each other');
});

test('the blade survives a teleport and stays above the ground', () => {
  const pip = makePip(),
    h = still(),
    n = pip.nodes;
  for (let i = 0; i < 30; i++) pip.update(h, pair(), dt);
  h.x = 80;
  h.y = h.groundY = 12;
  h.z = -40;
  pip.update(h, pair(), dt);
  for (let i = 0; i < n.length; i += 3) {
    assert.ok(Math.hypot(n[i] - 80, n[i + 2] + 40) < 1.9);
    assert.ok(n[i + 1] >= 12);
  }
});

test('the blade hangs still on a still hero and streams behind a running one', () => {
  const pip = makePip(),
    h = still(),
    n = pip.nodes,
    reach = () => n[n.length - 1] - n[2];
  for (let i = 0; i < 90; i++) pip.update(h, pair(), dt);
  const rest = [...n];
  for (let i = 0; i < 12; i++) pip.update(h, pair(), dt);
  assert.ok(
    n.every((v, i) => Math.abs(v - rest[i]) < 0.12),
    'only a breath of wind',
  );
  h.yaw = Math.PI / 2;
  h.vx = 6.5;
  h.run = 1;
  for (let i = 0; i < 60; i++) {
    h.x += 6.5 * dt;
    pip.update(h, pair(), dt);
  }
  assert.ok(n[n.length - 3] - n[0] < -0.7, 'behind him');
  assert.ok(Math.abs(reach()) < 0.8);
});

test('a freed friend gets a grin that never moves his feet', () => {
  const a = makePip(),
    b = makePip(),
    h = still(),
    bandana = [];
  h.run = 1;
  h.vz = -6.5;
  h.yaw = Math.PI;
  b.event({ type: 'humFree' });
  for (let i = 0; i < 90; i++) {
    h.z -= 6.5 * dt;
    a.update(h, pair(), dt);
    b.update(h, pair(), dt);
    for (const name of ['bootL', 'bootR']) assert.ok(find(a, name).position.distanceTo(find(b, name).position) < 1e-6);
    bandana.push(Math.abs(find(a, 'head').parent.rotation.y - find(b, 'head').parent.rotation.y));
  }
  assert.ok(Math.max(...bandana) > 1, 'he looks back');
  assert.ok(bandana.at(-1) < 0.02, 'and it is over');
});

test('he blinks after a hit and at no other time', () => {
  const pip = makePip(),
    h = still(),
    blinks = () => {
      let n = 0;
      for (let i = 0; i < 40; i++) {
        pip.update(h, pair(), dt);
        n += !pip.root.children[0].visible;
      }
      return n;
    };
  h.inv = 1;
  assert.equal(blinks(), 0, 'safe is not hurt');
  pip.event({ type: 'hurt' });
  assert.ok(blinks() > 5);
  h.inv = 0;
  blinks();
  h.inv = 1;
  assert.equal(blinks(), 0, 'and it is forgotten');
});

test('after a cut to the side of a flight his face is there at once, even in a freeze', () => {
  const pip = makePip(),
    h = still(),
    head = find(pip, 'head'),
    face = () => {
      const e = head.matrixWorld.elements;
      return e[8] / Math.hypot(e[8], e[9], e[10]);
    };
  Object.assign(h, { state: 'fly', yaw: Math.PI, vz: -14, y: 2, air: 0 });
  for (let i = 0; i < 12; i++) {
    h.age = i * dt;
    h.z -= 14 * dt;
    pip.update(h, pair(), dt, { eye: { x: 0, y: 4, z: h.z + 12 } });
  }
  pip.update(h, pair(), 0, { eye: { x: 7, y: 2, z: h.z - 1 } });
  assert.ok(face() > 0.45, `turned ${face()} to the lens`);
});

test('a print never catches him in the middle of a blink', () => {
  const pip = makePip();
  for (let t = 0; t < 9; t += 0.05) {
    let shut = 1;
    pip.portrait(
      {
        act(P, fns) {
          MOODS.ready.act(P, fns);
          shut = P.blink;
        },
      },
      t,
    );
    assert.equal(shut, 0, `at ${t}`);
  }
});

test('every portrait mood stands at the origin, and only those exist', () => {
  const pip = makePip();
  for (const mood of Object.keys(MOODS)) {
    pip.portrait(mood);
    sound(pip);
    const at = find(pip, 'head').getWorldPosition(find(pip, 'head').position.clone());
    assert.ok(Math.hypot(at.x, at.z) < 0.7 && at.y > 0.6, mood);
  }
  assert.throws(() => pip.portrait('toString'));
  // And afterwards he is himself again.
  pip.update(still(), pair(), dt);
  sound(pip);
});

test('knocked out, he lies on the floor and not in it', () => {
  const pip = makePip(),
    h = still(),
    bell = find(pip, 'body'),
    skull = find(pip, 'head');
  h.state = 'dead';
  for (let i = 0; i < 180; i++) {
    h.age = i * dt;
    pip.update(h, pair(), dt);
  }
  for (const m of [bell, skull]) {
    m.geometry.computeBoundingBox();
    const p = m.geometry.attributes.position,
      v = skull.position.clone();
    let low = 9;
    for (let i = 0; i < p.count; i++) low = Math.min(low, v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).y);
    assert.ok(low > -0.02 && low < 0.1, `${m.name} rests at ${low}`);
  }
});
