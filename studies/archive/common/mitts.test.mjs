// node --test studies/archive/common/mitts.test.mjs after npm ci in game/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../../../game/package.json', import.meta.url));
const { buildSync } = require('esbuild');
const bundle = buildSync({
  entryPoints: [fileURLToPath(new URL('./mitts.js', import.meta.url))],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  nodePaths: [fileURLToPath(new URL('../../../game/node_modules', import.meta.url))],
});
const { mitts } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

function setup(targets = []) {
  const me = { t: 0, x: 0, y: 0, z: 0, turn: 0 };
  const hits = [];
  const hands = mitts({ add() {} }, me, { impact: [(_, b) => hits.push(b)] }, false);
  hands.reset();
  hands.bind(targets);
  const advance = (frames) => {
    for (let i = 0; i < frames; i++) {
      me.t += 1 / 120;
      hands.tick(1 / 120, { x: 0, z: 0 });
    }
  };
  return { hands, me, advance, hits };
}
const toy = (z) => ({ x: 0, y: 0, z, r: 1, tall: 3, hop: -1, kind: 'bomb' });

test('queued punches alternate and finish with both, then reset', () => {
  const { hands, me, advance } = setup();
  for (const side of [-1, 1, 0]) {
    hands.fire();
    advance(45);
    assert.equal(me.side, side);
  }
  advance(80);
  hands.fire();
  advance(1);
  assert.equal(me.side, -1);
});

test('a near clap pushes once, then spends its charge on a double', () => {
  const near = toy(2);
  const { hands, me, advance, hits } = setup([near, toy(7)]);
  hands.clap();
  advance(8);
  assert.deepEqual(hits, [near]);
  assert.ok(me.charged > 0);
  hands.fire();
  advance(18);
  assert.equal(me.side, 0);
  assert.equal(me.power, 1);
  assert.equal(me.charged, 0);
  assert.deepEqual(hits, [near, near]);
});

test('empty clap gives no reward and reset clears queued actions', () => {
  const { hands, me, advance } = setup([toy(10)]);
  hands.clap();
  advance(32);
  assert.equal(me.charged, 0);
  hands.fire();
  hands.reset();
  advance(60);
  assert.equal(me.punch, -1);
});

test('air hit bounces once and restores the hand-up', () => {
  const { hands, me, advance, hits } = setup([toy(5)]);
  Object.assign(me, { air: true, late: 1, spent: true });
  hands.fire();
  advance(45);
  assert.equal(hits.length, 1);
  assert.ok(me.vy > 0);
  assert.equal(me.spent, false);
});
