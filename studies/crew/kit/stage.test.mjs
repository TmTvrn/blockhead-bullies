// node --test kit/stage.test.mjs     The order of work, the budget, sleep, and that he stays the same bully in other clothes. The painting itself is a stand-in: there is no graphics card here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
const here = dirname(fileURLToPath(import.meta.url)),
  game = join(here, '../../../game'),
  { build } = createRequire(join(game, 'package.json'))('esbuild'),
  dir = mkdtempSync(join(tmpdir(), 'stage-'));
globalThis.document ??= {
  createElement: () => ({
    getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {}, data: [] }) }),
    width: 1,
    height: 1,
  }),
};
const { outputFiles } = await build({
  stdin: {
    contents: `export * as T from 'three'; export * from './stage.js'; import * as cm from '../cast/cobra/model.js'; import * as ca from '../cast/cobra/acting.js'; import * as sm from '../cast/slinger/model.js'; import * as sa from '../cast/slinger/acting.js'; export const cobra = { ...cm, ...ca }, slinger = { ...sm, ...sa };`,
    resolveDir: here,
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  logLevel: 'error',
  nodePaths: [join(game, 'node_modules')],
  plugins: [
    {
      name: 'none',
      setup(b) {
        b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'n' }));
        b.onLoad({ filter: /.*/, namespace: 'n' }, () => ({ contents: 'export default {}' }));
      },
    },
  ],
});
writeFileSync(join(dir, 'x.mjs'), outputFiles[0].text);
const { T, makeStage, nextStep, whoGoes, weigh, cobra, slinger } = await import(pathToFileURL(join(dir, 'x.mjs')));
rmSync(dir, { recursive: true });
const MB = 1048576;

test('whoGoes: the longest unseen first, nobody who is looked at, no more than needed', () => {
  const k = (name, last, seen = false, bytes = 20) => ({ name, last, seen, bytes }),
    l = [k('a', 5), k('b', 2), k('c', 9, true), k('d', 1)],
    names = (x) => x?.map((o) => o.name);
  assert.deepEqual(names(whoGoes(l, 20, 100)), []);
  assert.deepEqual(names(whoGoes(l, 20, 80)), ['d']);
  assert.deepEqual(names(whoGoes(l, 20, 60)), ['d', 'b']);
  assert.equal(whoGoes(l, 20, 30), null);
});
test('nextStep: far first, near later; near first if you stand before him; no paint for whoever is far away', () => {
  const b = (o) => ({ kind: { cut: {} }, look: 'cut', d: 40, seen: true, lists: {}, far: null, near: false, ...o });
  assert.equal(nextStep(b({ kind: {} })), 'lay out');
  assert.equal(nextStep(b({ look: 'plain' })), 'put on');
  assert.equal(nextStep(b()), 'far');
  assert.equal(nextStep(b({ far: {} })), 'burst');
  assert.equal(nextStep(b({ far: {}, warmed: true })), '');
  assert.equal(nextStep(b({ d: 25 })), 'far');
  assert.equal(nextStep(b({ d: 25, far: {} })), 'paint');
  assert.equal(nextStep(b({ d: 10 })), 'paint');
  assert.equal(nextStep(b({ d: 60, near: true })), 'paint');
  assert.equal(nextStep(b({ d: 60, lists: null })), 'paint');
});
function world(o = {}) {
  const log = [],
    camera = new T.PerspectiveCamera(40, 1, 0.1, 200);
  camera.position.set(0, 2, 10);
  camera.lookAt(0, 1, 0);
  const scene = new T.Scene();
  const tools = {
    *paint() {
      yield;
      log.push('paint');
      return {
        bytes: 18 * MB,
        dispose() {
          log.push('gone');
        },
      };
    },
    coat: (r, toys, maps, { shared, damage }) => ({
      damage: damage ?? {
        hits: [],
        hit(...a) {
          this.hits.push(a);
        },
        clear() {
          this.hits.length = 0;
        },
      },
      paint: { shell: new T.MeshBasicMaterial(), metal: new T.MeshBasicMaterial(), shared: { ...shared } },
    }),
    far: () => {
      log.push('far');
      return {
        on: false,
        set(x) {
          this.on = x;
          return this;
        },
        at(d) {
          this.on = d > 22;
        },
        dispose() {},
        mesh: null,
      };
    },
  };
  const cast = makeStage(null, scene, { crew: { cobra, slinger, other: cobra }, camera, tools, ...o });
  return {
    cast,
    camera,
    scene,
    log,
    run: async (n) => {
      for (let i = 0; i < n; i++) {
        cast.tick(1 / 60);
        if (i % 20 === 0) await 0;
      }
    },
  };
}
test('he stays the same bully in other clothes: joints, meshes, pose and place; the numbers of his paint go on', async () => {
  const { cast, run } = world();
  await cast.ready;
  const b = cast.call('cobra', { at: [0, 0, 0] });
  assert.equal(b.look, 'plain');
  const { root, joints, meshes, face } = b.me,
    M = [...meshes],
    gleam = b.me.paint.shared.uGleam,
    flash = b.me.paint.shared.uFlash;
  gleam.value[0].x = 0.7;
  assert.equal(b.me.damage.tears, true);
  b.me.damage.hit(2, { x: 0.1, y: 0.2, z: 0.3 }, { r: 0.3 }); // before he has any paint
  b.state.phase = 'wind';
  b.state.p = 0.4;
  b.state.time = 2;
  cast.tick(1 / 60);
  const seen = [];
  b.play = () => {
    root.updateMatrixWorld(true);
    seen.push([b.look, M.map((m) => m.matrixWorld.elements.map((x) => x.toFixed(5)).join()).join()]);
  };
  await run(400);
  assert.equal(b.look, 'painted');
  assert.ok(
    b.me.root === root && b.me.joints === joints && b.me.face === face && b.me.meshes.every((m, i) => m === M[i]),
  );
  assert.equal(b.me.paint.shared.uGleam, gleam);
  assert.equal(b.me.paint.shared.uFlash, flash);
  assert.equal(gleam.value[0].x, 0.7);
  assert.deepEqual([...new Set(seen.map((s) => s[0]))], ['plain', 'cut', 'painted']);
  assert.equal(b.blows.hits.length, 1);
  assert.equal(b.blows.hits[0][0], 2);
  b.me.damage.hit(1, { x: 0, y: 0, z: 0 });
  assert.equal(b.blows.hits.length, 2);
  const at = seen.findIndex((s) => s[0] === 'painted');
  assert.ok(at > 0);
  for (const i of [at, seen.findIndex((s) => s[0] === 'cut')]) {
    const [p, q] = [seen[i - 1][1], seen[i][1]].map((s) => s.split(',').map(Number));
    assert.ok(
      p.every((x, k) => Math.abs(x - q[k]) < 0.06),
      'a jump when he changed',
    );
  }
  for (const m of M) assert.ok(m.geometry.attributes.uv, 'no place on the sheet');
});
test('two of a kind are painted once', async () => {
  const { cast, log, run } = world();
  await cast.ready;
  const a = cast.call('cobra', { at: [-2, 0, 0] }),
    b = cast.call('cobra', { at: [2, 0, 0] });
  await run(400);
  assert.equal(log.filter((x) => x === 'paint').length, 1);
  assert.ok(a.look === 'painted' && b.look === 'painted');
  assert.equal(a.me.meshes[3].geometry, b.me.meshes[3].geometry);
  assert.notEqual(a.me.paint, b.me.paint);
});
test('budget: the paint of whoever is out of sight goes, never that of somebody in sight', async () => {
  const { cast, log, run } = world({ budget: weigh(1024) / MB + 5 });
  await cast.ready;
  const a = cast.call('cobra', { at: [0, 0, 0] });
  await run(300);
  assert.equal(a.look, 'painted');
  const b = cast.call('slinger', { at: [3, 0, 0] });
  await run(300);
  assert.equal(b.look, 'cut');
  assert.equal(a.look, 'painted');
  assert.ok(!log.includes('gone'));
  a.me.root.position.set(0, 0, 60);
  await run(300);
  assert.equal(b.look, 'painted');
  assert.equal(a.look, 'cut');
  assert.ok(log.includes('gone'));
  assert.ok(a.asleep);
  assert.equal(cast.report().dropped, 1);
  a.me.root.position.set(0, 0, 0);
  b.me.root.position.set(0, 0, 60);
  await run(300);
  assert.equal(a.look, 'painted');
  assert.equal(b.look, 'cut');
});
test('far away: far version, no paint; coming near: paint, and the far one stays until it is there', async () => {
  const { cast, log, run } = world({ lists: { cobra: {} } });
  await cast.ready;
  const b = cast.call('cobra', { at: [0, 0, -50] });
  await run(200);
  assert.deepEqual(log, ['far']);
  assert.equal(b.look, 'cut');
  assert.ok(b.far.on);
  b.me.root.position.z = 0;
  cast.tick(1 / 60);
  assert.ok(b.far.on);
  await run(100);
  assert.equal(b.look, 'painted');
  assert.ok(!b.far.on);
});
test('sleep: out of sight he is not posed; close by, awake or in sight he is', async () => {
  const { cast, run } = world();
  await cast.ready;
  const b = cast.call('cobra', { at: [0, 0, 40] });
  let n = 0;
  const { pose } = b.act;
  b.act.pose = (s) => {
    n++;
    pose(s);
  };
  await run(60);
  assert.ok(b.asleep && !b.me.root.visible);
  n = 0;
  await run(30);
  assert.equal(n, 0);
  b.awake = true;
  await run(5);
  assert.equal(n, 5);
  b.awake = false;
  await run(40);
  b.me.root.position.z = 0;
  await run(2);
  assert.ok(!b.asleep && b.me.root.visible);
});
test('leave and come again: the same body, clean; expect: he stands ready', async () => {
  const { cast, run, scene } = world();
  await cast.ready;
  const p = cast.expect('cobra', { paint: true });
  let got = null;
  p.then((l) => (got = l));
  await run(300);
  await 0;
  assert.equal(got.length, 1);
  assert.equal(got[0].look, 'painted');
  const b = cast.call('cobra', { at: [0, 0, 0] });
  assert.equal(b, got[0]);
  b.me.damage.hit(0, { x: 0, y: 0, z: 0 });
  assert.ok(scene.children.includes(b.me.root));
  b.leave();
  assert.ok(!scene.children.includes(b.me.root));
  assert.equal(b.blows.hits.length, 0);
  assert.equal(cast.call('cobra', { at: [1, 0, 0] }), b);
  assert.equal(cast.report().bodies, 1);
});
test('in pieces: he is not posed, and whole again after reset', async () => {
  const { cast, run } = world();
  await cast.ready;
  const b = cast.call('cobra', { at: [0, 0, 0] });
  b.burst.burst({ power: 1 });
  let n = 0;
  const { pose } = b.act;
  b.act.pose = (s) => {
    n++;
    pose(s);
  };
  await run(300);
  assert.equal(n, 0);
  assert.equal(b.look, 'painted');
  b.burst.reset();
  await run(2);
  assert.equal(n, 2);
  assert.ok(b.me.meshes.every((m) => m.parent?.name && b.me.joints[m.parent.name] === m.parent));
});
test('one who breaks does not stop the others', async () => {
  const { cast, run } = world();
  await cast.ready;
  const a = cast.call('cobra', { at: [0, 0, 0] });
  a.kind.cut = null;
  a.kind.sets = null;
  const b = cast.call('slinger', { at: [2, 0, 0] });
  await run(300);
  assert.ok(a.broken);
  assert.equal(b.look, 'painted');
  assert.equal(cast.report().broken.length, 1);
});
test('expect: a budget full of bullies in sight does not hold up the loading picture; a model that cannot be built neither', async () => {
  const { cast, run } = world({
    budget: weigh(1024) / MB + 5,
    crew: {
      cobra,
      slinger,
      bad: {
        makeModel() {
          throw new Error('half written');
        },
      },
    },
  });
  await cast.ready;
  const a = cast.call('cobra', { at: [0, 0, 0] });
  await run(300);
  assert.equal(a.look, 'painted');
  let got = 0;
  cast.expect('bad').then(() => got++);
  cast.expect('slinger', { paint: true }).then(() => got++);
  await run(600);
  await 0;
  assert.equal(got, 2);
  assert.equal(a.look, 'painted');
  assert.match(cast.report().broken[0].join(), /half written/);
});
