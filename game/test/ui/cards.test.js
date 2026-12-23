import test from 'node:test';
import assert from 'node:assert/strict';
import { roomOf, shapeOf } from '../../src/core/space.js';
import { HINT, LEAST, hintSpot, lowLane, placeSpot } from '../../src/ui/cards/lanes.js';
import { broken, setLines } from '../../src/ui/cards/strip.js';
import { spotsOf } from '../../src/ui/hud/taken.js';
import { placePlan, villainPlan } from '../../src/ui/paper/posterPlan.js';

const WINDOWS = [
  [667, 375], [844, 390, { top: 0, right: 47, bottom: 21, left: 47 }], [375, 667], [390, 844, { top: 47, right: 0, bottom: 34, left: 0 }],
  [820, 1180], [1180, 820], [1280, 720], [2560, 1080],
];
const PLACES = ['Spring Valley', 'Crash Isles', 'Bully City', 'Practice', 'Arcade'];

// The same board as kit/window.js makes, without a browser.
const boards = WINDOWS.map(([w, h, safe]) => {
  const { tall, short, small } = shapeOf(w, h);
  const u = tall ? w / 1000 : Math.min(w / 1600, h / 1000);
  return { name: `${w} x ${h}`, u, W: w / u, H: h / u, tall, short, small, room: roomOf(w, h, u, safe), g: small ? (tall ? 1.14 : 1.42) : 1 };
});
const each = (check) => boards.forEach((S) => check(S, S.name));

const apart = (a, b) => a.right <= b.x || b.right <= a.x || a.bottom <= b.y || b.bottom <= a.y;
// Wood type is about this wide for every unit of its height.
const wide = (line) => line.length * 0.8;

test('a line breaks where its halves are most alike', () => {
  assert.deepEqual(broken('EVERY VALLEY HAS BULLIES'), ['EVERY VALLEY', 'HAS BULLIES']);
  assert.deepEqual(broken('ARCADE'), ['ARCADE']);
});

test('a line that does not fit is set smaller, and broken once it is too small', () => {
  const set = (room, least) => setLines('HIGH SHELF', { h: 80, room, least, wide });
  assert.deepEqual([set(2000, 40).h, set(2000, 40).lines.length], [80, 1]);
  assert.equal(set(570, 40).lines.length, 1);
  const two = set(285, 40);
  assert.equal(two.lines.length, 2);
  assert.ok(two.h * two.w <= 285.001);
});

test('the hint lies in the room, clear of the corners and the thumbs', () => each((S, name) => {
  for (const touch of [true, false]) for (const [kind, need] of [['valley', 0], ['rescue', 14]]) {
    const { x, y, s } = hintSpot(S, touch, kind, need);
    const box = { x, y, right: x + HINT.w * s, bottom: y + HINT.all * s };
    const { face, strip, panel, friend, cages, boss, thumbs } = spotsOf(S, touch, kind, need);
    assert.ok(x >= S.room.left && box.bottom <= S.room.bottom + 0.001, name);
    assert.ok(HINT.w * s * S.u >= (S.small ? 135 : 180), `${name}: large enough`);
    const others = { face, strip, panel, friend, ...thumbs };
    if (kind === 'rescue') others.cages = cages;
    // On its side the bully's bar is on top of a hint that goes when he comes.
    if (S.tall) others.boss = boss;
    for (const [what, b] of Object.entries(others)) assert.ok(apart(box, b), `${name}, ${touch}, ${kind}: ${what}`);
  }
}));

test('a name that hangs low lies beside the hint and off the captives', () => each((S, name) => {
  const t = lowLane(S, { y: 700, kind: 'rescue', need: 14 });
  const hint = hintSpot(S, true, 'rescue', 14);
  assert.ok(t.from >= hint.x + HINT.w * hint.s, name);
  assert.ok(t.to <= S.room.right && (t.to - t.from) * S.u > 130, name);
}));

test('the name of a place is loud, and no thumb lies on it', () => each((S, name) => {
  const spot = placeSpot(S);
  const { thumbs } = spotsOf(S, true);
  for (const place of PLACES) {
    const set = setLines(place, { h: spot.h, room: spot.to - spot.x, least: LEAST.place / S.u, wide });
    const high = set.h * (1.62 + (set.lines.length - 1) * 1.12);
    const y = Math.min(spot.y, spot.floor - high);
    const box = { x: spot.x, y, right: spot.x + set.w * set.h, bottom: y + high };
    assert.ok(set.h * S.u >= LEAST.place, `${name}: ${place}`);
    assert.ok(box.x >= S.room.left && box.right <= S.room.right, `${name}: ${place}`);
    for (const b of Object.values(thumbs)) assert.ok(apart(box, b), `${name}: ${place}`);
  }
}));

test('a villain has his name in the room and his face free of it', () => each((S, name) => {
  for (const letters of [4, 6, 8]) {
    const { hero, name: n, line, high, mid } = villainPlan(S, letters);
    assert.ok(n.x >= S.room.left && n.x + n.w <= S.room.right, name);
    assert.ok(n.y + line <= S.room.bottom, name);
    if (S.tall) assert.ok(n.y - n.h / 2 > hero.y && mid + high / 2 < S.H, name);
    else assert.ok(hero.x - (n.x + n.w) > 250, name);
  }
}));

test('the page over a place that is being built keeps its words in the room', () => each((S, name) => {
  for (const place of PLACES) {
    const { rows } = placePlan(S, place.split(' '));
    for (const r of rows) assert.ok(r.x - r.w / 2 >= S.room.left && r.x + r.w / 2 <= S.room.right && r.y + r.h / 2 <= S.room.bottom, `${name}: ${place}`);
  }
}));
