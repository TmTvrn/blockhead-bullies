import test from 'node:test';
import assert from 'node:assert/strict';
import { cardLines } from '../../src/ui/cards/cards.js';
import { bossBlocks } from '../../src/ui/hud/widgets/boss.js';
import { glyphs } from '../../src/ui/kit/keys.js';
import { pauseSummary } from '../../src/ui/pages/pause.js';
import { figures, formatTime, summary } from '../../src/ui/pages/results.js';
import { stillOut } from '../../src/app/session.js';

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

const RUN = { mode: 'valley', won: true, time: 277, hits: 0, falls: 4, marbles: 12, total: 40, freed: 9, hums: 10, letter: 'C', fresh: { time: true } };

test('falls count against the letter, so the results tell them', () => {
  assert.equal(figures(RUN)[1].note, '4 falls');
  assert.equal(figures({ ...RUN, falls: 1 })[1].note, '1 fall');
  assert.equal(figures({ ...RUN, falls: 0 })[1].note, '');
});

test('the results can be heard in one piece', () => {
  assert.equal(summary(RUN), 'Promoted. Grade C. Time 4:37, new best. Hits 0. Marbles 12 of 40. 4 falls. 9 of 10 Hums free.');
});

test('the pause says how many are left and where', () => {
  const hum = (place, free) => ({ free, data: { place } });
  const left = stillOut({ hums: { list: [hum(0, false), hum(0, false), hum(1, true), hum(2, false)] }, course: { rules: { places: ['Alley', 'Line', 'Mill'] } } });
  assert.deepEqual(left, { n: 3, places: [['Alley', 2], ['Mill', 1]] });
  assert.equal(pauseSummary({ name: 'City', stats: { freed: 1, hums: 4 }, left }, 'keys'),
    'City. 3 Hums left: Alley 2, Mill 1. 1 of 4 Hums free. Jump: Space. Handstand: jump twice. Punch: V. Sling: hold V. Clap: X.');
});
