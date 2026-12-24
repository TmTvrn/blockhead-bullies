import test from 'node:test';
import assert from 'node:assert/strict';
import { APART, GAP, PRESS, READ, roomOf, shapeOf } from '../../src/core/space.js';
import { MOVE, pausePlan } from '../../src/print/pausePlan.js';
import { follow } from '../../src/ui/kit/column.js';

const { cos, sin, min, PI } = Math;
const NOTCH = { top: 0, right: 47, bottom: 21, left: 47 };
const UPRIGHT = { top: 47, right: 0, bottom: 34, left: 0 };
const WINDOWS = [[667, 375], [844, 390, NOTCH], [375, 667], [390, 844, UPRIGHT], [820, 1180], [1180, 820], [1280, 720], [2560, 1080]];

function board(w, h, safe) {
  const shape = shapeOf(w, h);
  const u = shape.tall ? w / 1000 : min(w / 1600, h / 1000);
  return { u, W: w / u, H: h / u, ...shape, room: roomOf(w, h, u, safe) };
}

// The four corners of the column's words, tilted as they are printed.
function corners({ x, y, size, height, tilt }) {
  const a = (tilt * PI) / 180;
  return [[40, 0], [600, 0], [40, 1], [600, 1]].map(([k, v]) => {
    const [px, py] = [k * size, v * (height + GAP.snug)];
    return [x + px * cos(a) - py * sin(a), y + px * sin(a) + py * cos(a)];
  });
}

for (const [w, h, safe] of WINDOWS) {
  for (const rows of [3, 4]) {
    test(`the pause has room for ${rows} choices in ${w} x ${h}`, () => {
      const S = board(w, h, safe);
      const { room, u, tall } = S;
      const { menu, moves, speaker, word, half } = pausePlan(S, rows);
      assert.ok(menu.pitch * u >= PRESS - 0.01, 'a row fits a thumb');
      assert.ok(menu.hot >= 165 * menu.size, 'the slab keeps off the next word');
      assert.ok(speaker.d * u >= PRESS);
      for (const [x, y] of corners(menu)) {
        assert.ok(x >= room.left - 1 && x <= room.right, `words at ${x} are in the room`);
        assert.ok(y >= room.top - 1 && y <= moves.y, `words at ${y} are over the moves`);
      }
      const end = moves.x + moves.s * 5;
      assert.ok(moves.x >= room.left && moves.y + MOVE.h <= room.bottom + 0.01);
      assert.ok(tall ? end + APART / u <= speaker.x : end <= half.x, 'the moves are by themselves');
      assert.ok(word.x >= room.left && word.x + word.w <= room.right + 0.01);
      if (!tall) assert.ok(word.x > half.x + half.slant, 'the word is on his paper');
    });
  }
}

test('the arrows go round the rows and the buttons beside them', () => {
  assert.equal(follow(0, 'down', 4, 1), 1);
  assert.equal(follow(3, 'down', 4, 1), 4);
  assert.equal(follow(4, 'down', 4, 1), 0);
  assert.equal(follow(0, 'up', 4, 1), 4);
  assert.equal(follow(1, 'right', 4, 2), 4);
  assert.equal(follow(4, 'right', 4, 2, 1), 5);
  assert.equal(follow(5, 'left', 4, 2, 1), 4);
  assert.equal(follow(4, 'left', 4, 2, 1), 1, 'back to the row he came from');
});

test('a column on its own still goes round', () => {
  assert.equal(follow(2, 'down', 3, 0), 0);
  assert.equal(follow(0, 'left', 3, 0), 2);
  assert.equal(follow(0, 'right', 3, 0), 1);
});

for (const [w, h, safe] of WINDOWS) {
  test(`the pause says who is still out without covering anything in ${w} x ${h}`, () => {
    const S = board(w, h, safe);
    const { note, moves, speaker, word, half } = pausePlan(S, 4, 6);
    assert.ok(note.rows * note.cols >= 6, 'all six districts are named');
    assert.ok(note.slip * S.u * 0.53 >= READ - 0.01);
    assert.ok(note.x >= half.x && note.x + note.w <= S.room.right + 0.01);
    assert.ok(note.y >= word.y + word.h, 'under the word');
    if (S.tall) assert.ok(note.y >= pausePlan(S, 4, 6).him.y + 60, 'under his face');
    assert.ok(note.y + note.h <= S.room.bottom + 0.01);
    if (S.tall) assert.ok(note.y + note.h <= half.y + half.h && note.y + note.h <= moves.y);
    else assert.ok(note.x + note.w <= speaker.x && note.x >= moves.x + moves.s * 5);
    assert.equal(pausePlan(S, 4).note, null);
  });
}
