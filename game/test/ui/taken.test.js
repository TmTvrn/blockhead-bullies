import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESS, roomOf, shapeOf } from '../../src/core/space.js';
import { spotsOf, takenOf } from '../../src/ui/hud/taken.js';

const WINDOWS = {
  'a small phone on its side': [667, 375],
  'a phone on its side': [844, 390, { top: 0, right: 47, bottom: 21, left: 47 }],
  'a small phone upright': [375, 667],
  'a phone upright': [390, 844, { top: 47, right: 0, bottom: 34, left: 0 }],
  'a tablet upright': [820, 1180],
  'a tablet on its side': [1180, 820],
  'a laptop': [1280, 720],
  'a very wide screen': [2560, 1080],
};
const KINDS = [['valley', 0], ['arena', 0], ['spar', 0], ['rescue', 3], ['rescue', 14]];

// The same board as kit/window.js makes, without a browser.
function boardOf(w, h, safe) {
  const { tall, short, small } = shapeOf(w, h);
  const u = tall ? w / 1000 : Math.min(w / 1600, h / 1000);
  return { u, W: w / u, H: h / u, tall, short, small, room: roomOf(w, h, u, safe), g: small ? (tall ? 1.14 : 1.42) : 1 };
}

const gap = (a, b) => Math.hypot(Math.max(0, a.x - b.right, b.x - a.right), Math.max(0, a.y - b.bottom, b.y - a.bottom));

// What is on the screen at the same time. Upright, the bully's bar takes the
// place of what Pip has gathered.
function shown(S, touch, kind, need, fight) {
  const { strip, face, pause, thumbs, panel, friend, cages, boss } = spotsOf(S, touch, kind, need);
  const all = { strip, ...thumbs };
  if (pause) all.pause = pause;
  if (fight) all.boss = { ...boss, y: boss.y - (S.tall ? 0 : boss.poke) };
  if (!(fight && S.tall)) {
    all.panel = panel;
    if (kind === 'valley') all.friend = friend;
    if (kind === 'rescue') all.cages = cages;
  }
  return { all, face };
}

for (const [name, [w, h, safe]] of Object.entries(WINDOWS)) {
  const S = boardOf(w, h, safe);
  for (const [kind, need] of KINDS) for (const touch of [true, false]) for (const fight of [true, false]) {
    test(`${name}, ${kind} ${need || ''}${touch ? ', thumbs' : ''}${fight ? ', a fight' : ''}: nothing touches`, () => {
      const { all, face } = shown(S, touch, kind, need, fight);
      const things = Object.entries(all);
      things.forEach(([a, p], i) => {
        for (const [b, q] of things.slice(i + 1)) assert.ok(gap(p, q) * S.u >= 3, `${a} and ${b}: ${gap(p, q) * S.u}`);
        if (a !== 'strip') assert.ok(gap(p, face) * S.u >= 3, `${a} and his face: ${gap(p, face) * S.u}`);
        // His strip is torn paper and hangs a little above the room.
        if (a === 'strip') return;
        assert.ok(p.x >= S.room.left - 0.1 && p.right <= S.room.right + 0.1, `${a} sideways`);
        assert.ok(p.y >= S.room.top - 0.1 && p.bottom <= S.room.bottom + 0.1, `${a} up and down`);
      });
    });
  }

  test(`${name}: a thumb fits, and has room`, () => {
    const { thumbs, pause } = spotsOf(S, true);
    const all = [...Object.values(thumbs), pause];
    all.forEach((a, i) => {
      assert.ok(a.w * S.u >= PRESS && a.h * S.u >= PRESS);
      for (const b of all.slice(i + 1)) assert.ok(gap(a, b) * S.u >= 15.9);
    });
  });

  test(`${name}: the fight keeps the middle`, () => {
    const { boss } = spotsOf(S, true);
    const top = (boss.y - boss.poke) / S.H;
    assert.ok(S.tall ? boss.bottom / S.H < 0.34 : top > 0.68, `${top} to ${boss.bottom / S.H}`);
    const t = takenOf(S, true);
    if (!S.tall) assert.ok(S.W - t.left - t.right > S.W * 0.19, 'room for a name between the corners');
    else assert.ok(S.H - t.top - t.bottom > S.H * 0.3);
  });
}
