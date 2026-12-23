import test from 'node:test';
import assert from 'node:assert/strict';
import { cardLines } from '../../src/ui/cards/cards.js';
import { bossBlocks } from '../../src/ui/hud/widgets/boss.js';
import { glyphs } from '../../src/ui/kit/keys.js';
import { formatTime } from '../../src/ui/pages/results.js';

test('times read as minutes and seconds', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(437.9), '7:17');
});

test('boss blocks never show a living boss as empty', () => {
  assert.deepEqual(bossBlocks(8, 12), { n: 12, full: 8 });
  assert.deepEqual(bossBlocks(1, 300), { n: 12, full: 1 });
  assert.equal(bossBlocks(0, 12).full, 0);
});

test('a world card leads with the place, an act card is smaller', () => {
  const world = cardLines({ title: 'World 1', sub: 'Spring Valley' });
  assert.deepEqual([world.main, world.under, world.act], ['Spring Valley', 'World 1', false]);
  assert.deepEqual(cardLines({ title: 'Spring Valley', sub: 'World 1' }).main, 'Spring Valley');
  assert.equal(cardLines({ title: 'Act 2', sub: 'High Shelf' }).act, true);
});

test('glyphs follow the device in use', () => {
  assert.deepEqual(glyphs('clap', 'keys').keys, [{ cap: 'X' }]);
  assert.deepEqual(glyphs('punch', 'pad').keys, [{ cap: 'X' }]);
  assert.deepEqual(glyphs('handup', 'touch').keys, [{ pic: 'jump' }, { pic: 'jump' }]);
  assert.equal(glyphs('sling', 'keys').hold, true);
  assert.deepEqual(glyphs('release', 'keys'), { keys: [], hold: false }, 'no key to hold once it is time to let go');
});
