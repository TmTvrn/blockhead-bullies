import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../src/qa/gauntlet.js';

function makeEnv(game, elements = {}) {
  const prevDoc = globalThis.document;
  globalThis.document = {
    getElementById: id => elements[id] ?? null,
  };
  const view = {
    renderer: { info: { render: { calls: 10, triangles: 200 } } },
    rockets: { count: 0 },
    sparks: { count: 0, instanceMatrix: { count: 64 } },
    singerCount: 0,
    floor: { n: 0, pos: { count: 128 } },
    bowTriangle: { visible: false },
    roll: { visible: false },
    actors: { bruiser: { root: { visible: false } } },
  };
  const run = createRun({
    current: () => game,
    reset: () => {},
    drawGame: () => {},
    snapshot: () => ({ tickNumber: 0, hero: { hp: game.hero.hp } }),
    drive: () => {},
    view,
    finish: () => {},
  });
  return {
    run,
    restore() {
      if (prevDoc !== undefined) globalThis.document = prevDoc;
      else delete globalThis.document;
    },
  };
}

function fakeGame(overrides = {}) {
  return {
    city: true,
    status: 'live',
    title: 'Crash Isles',
    hero: { hp: 6, chord: 0 },
    voices: 0,
    mask: 0,
    tuned: 0,
    short: undefined,
    lesson: null,
    crownGuard: false,
    parries: 2,
    kos: 1,
    crownEcho: null,
    backbeat: null,
    hands: [{ phase: 'dock' }, { phase: 'dock' }],
    targetFoe: null,
    approach: 0,
    ...overrides,
  };
}

test('createRun handles missing f.short and missing DOM nodes on islands and boss states', t => {
  const islands = makeEnv(fakeGame({ city: true, short: undefined }));
  t.after(() => islands.restore());

  const islandSample = islands.run(0);
  assert.equal(islandSample.label, 'beach');
  assert.equal(islandSample.scoreScope, 'islands');
  assert.equal(islandSample.golden, 0);
  assert.equal(islandSample.parries, 2);
  assert.equal(islandSample.kos, 1);
  assert.deepEqual(islandSample.hud, {});
  islands.restore();

  const boss = makeEnv(
    fakeGame({ city: false, short: undefined, parries: 3, kos: 4 }),
    { score: { getClientRects: () => [{}], textContent: '450' } },
  );
  t.after(() => boss.restore());

  const bossSample = boss.run(0);
  assert.equal(bossSample.scoreScope, 'boss');
  assert.equal(bossSample.golden, 0);
  assert.equal(bossSample.parries, 3);
  assert.equal(bossSample.kos, 4);
  assert.deepEqual(bossSample.hud, { score: '450' });
});
