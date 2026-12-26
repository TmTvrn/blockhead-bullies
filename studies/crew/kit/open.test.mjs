// node --test studies/crew/kit/open.test.mjs : shut and open, on a bully made of two joints.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
const game = new URL('../../../game/package.json', import.meta.url).href;
registerHooks({ resolve: (name, at, next) => next(name, /^three($|\/)/.test(name) ? { ...at, parentURL: game } : at) });
const T = await import('three'),
  { makeFight } = await import('./fight.js'),
  { makeShut } = await import('./open.js');
function meet() {
  const joints = { head: new T.Group(), a: new T.Group(), b: new T.Group() };
  joints.a.position.set(1, 1, 0);
  joints.b.position.set(-1, 1, 0);
  joints.head.position.set(0, 3, 0);
  const mounts = [
      { node: 'a', at: [0, 0, 0], r: 0.4 },
      { node: 'b', at: [0, 0, 0], r: 0.4 },
    ],
    heard = [],
    moods = [],
    face = { express: (m) => moods.push(m) };
  let fight;
  const shut = makeShut(
    { joints, mounts, face },
    {
      windows: {
        Bang: [
          [0, 2, 4],
          [1, 3, 4],
        ],
      },
      fight: () => fight,
      on: (e) => heard.push(e.type + e.mount),
    },
  );
  fight = makeFight({ joints, mounts, core: { node: 'head', at: [0, 0, 0], r: 0.5 }, guard: shut.guard });
  const hit = (n, kind = 'fist') =>
    fight.hit({ point: joints[n].position.clone(), dir: [0, 0, -1], fresh: true, kind });
  return { fight, shut, heard, moods, face, hit };
}
test('shut: the fist rings off, he sneers, nothing is lost', () => {
  const m = meet();
  m.shut.tick(1 / 60, { clip: 'Bang', t: 0.5, phase: 'wind' });
  const [e] = m.hit('a');
  assert.equal(e.type, 'none');
  assert.equal(e.why, 'closed');
  m.shut.rang(e.mount);
  m.face.express('idle');
  assert.equal(m.moods.at(-1), 'smug');
  for (let i = 0; i < 60; i++) m.shut.tick(1 / 60, {});
  m.face.express('idle');
  assert.equal(m.moods.at(-1), 'idle');
  assert.deepEqual(m.heard, ['mountRing0']);
  assert.equal(m.fight.record.mounts[0], 2);
});
test('open: only in its window, one flash and one clunk', () => {
  const m = meet(),
    at = (t) => m.shut.tick(1 / 60, { clip: 'Bang', t, phase: 'recover' });
  at(1);
  at(2.1);
  assert.ok(m.shut.open(0) && !m.shut.open(1));
  assert.ok(Math.abs(m.shut.left(0) - 1.9) < 1e-9);
  assert.equal(m.hit('a')[0].type, 'mount');
  assert.equal(m.hit('b')[0].why, 'closed');
  at(3.1);
  at(3.2);
  at(4.1);
  assert.deepEqual(m.heard, ['mountOpen0', 'mountOpen1', 'mountShut0', 'mountShut1']);
});
test('dizzy and jammed are open, a rocket does not ask', () => {
  const m = meet();
  m.shut.tick(1 / 60, { phase: 'stun' });
  assert.ok(m.shut.open(0) && m.shut.open(1));
  m.shut.tick(1 / 60, {});
  assert.ok(!m.shut.any);
  m.hit('a', 'clap');
  m.shut.tick(1 / 60, {});
  assert.ok(m.shut.open(0));
  assert.ok(m.hit('b', 'rocket').some((e) => e.type === 'toolOff'));
});
test('who has lost it or given up has nothing that could gleam', () => {
  const m = meet();
  m.shut.tick(1 / 60, { phase: 'stun' });
  m.hit('a');
  m.hit('a');
  m.shut.tick(1 / 60, { phase: 'stun' });
  assert.ok(!m.shut.open(0) && m.shut.open(1));
  m.hit('b');
  m.hit('b');
  assert.equal(m.fight.state, 'surrendered');
  m.shut.tick(1 / 60, { phase: 'stun' });
  assert.ok(!m.shut.any);
});
test('a slot without a mount touches nothing', async () => {
  const { gleam } = await import('../../bullies-v2/skin/gleam.js');
  const shared = gleam(),
    m = meet(),
    shut = makeShut(
      { joints: m.fight.joints, mounts: [{ node: 'a', at: [0, 0, 0], r: 0.4 }], face: m.face, paint: { shared } },
      { fight: () => m.fight },
    );
  shut.tick(1 / 60, {});
  assert.deepEqual(
    shared.uMount.value.map((v) => v.w > 0),
    [true, false, false, false],
  );
});
