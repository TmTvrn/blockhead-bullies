// Where everything lies while you play, and so what is taken. Pip's things are
// top left, what he has gathered top right, pause in the corner, the thumbs at
// the bottom, and the bully's bar where no thumb and no fight is.
// It reckons in units of the board and needs no page, so a test can check it.
import { GAP, atLeast } from '../../core/space.js';

const { max, min } = Math;

// How large the sheets are before `g` or `s` scales them.
export const PANEL = { loot: [270, 134], score: [340, 134], friend: [210, 118] };
// `poke` is how far the bully's head sticks out above his bar.
export const BOSS = { bar: 520, face: [178, 170], tail: 36, poke: 76 };
// So many cages in a row.
export const ROW = 7;
// What a thumb needs, in pixels on the glass.
const THUMB = { jump: [22, 108], other: [17, 84], pause: 48, apart: 16, cage: 28 };
// Pip's round begins and ends here on his own sheet, and his strip ends here.
const PIP = { from: 14, top: 28, face: 190, low: 184, strip: 560, under: 140 };
const TAKEOVER = [300, 92];

const box = (x, y, w, h) => ({ x, y, w, h, right: x + w, bottom: y + h });

function thumbsOf({ W, H, u, room }) {
  const glass = min(W, H) / 100;
  const size = ([share, most]) => min(share * glass, most / u);
  const [d, k] = [size(THUMB.jump), size(THUMB.other)];
  const apart = THUMB.apart / u;
  const jump = box(room.right - GAP.snug - d, room.bottom - GAP.snug - d, d, d);
  return { jump, hand: box(jump.x - apart - k, room.bottom - k, k, k), clap: box(jump.x + (d - k) / 2, jump.y - apart - k, k, k) };
}

// His cages hang under the marbles, large enough to tell who is still shut in.
export function cagesOf({ u, g }, need) {
  const size = need > ROW ? atLeast(46, THUMB.cage, u * g) : 78;
  return { size, w: min(need, ROW) * size * 1.12, h: Math.ceil(need / ROW) * size * 1.16 };
}

// The bar has his name on it where there is room for one. Everybody has just
// read it on his page.
function bossOf(S, { health, face, thumbs }) {
  const { tall, small, g, W, room } = S;
  const f = small ? 0.68 : 1;
  const w = BOSS.face[0] * f + BOSS.bar + BOSS.tail;
  const h = BOSS.face[1] * f;
  const poke = BOSS.poke * f;
  const place = (x, y, s) => ({ ...box(x, y, w * s, h * s), s, f, poke: poke * s, named: !small });
  if (tall) {
    const x = face.right + GAP.snug;
    const s = min(g, (room.right - x) / w);
    return place(x, health.y + PIP.under * g + GAP.tight + poke * s, s);
  }
  const end = (thumbs ? thumbs.hand.x : room.right - TAKEOVER[0] * g) - THUMB.apart / S.u;
  const s = min(g, (end - room.left) / w);
  return place(min((W - w * s) / 2, end - w * s), room.bottom - h * s, s);
}

// `kind` is the kind of rules that are on: the yard shows a score, a rescue
// shows cages. Without one it is a place with marbles and friends.
export function spotsOf(S, touch, kind, need = 0) {
  const { tall, g, u, room } = S;
  const health = { x: room.left - PIP.from * g, y: room.top - PIP.top * g };
  const face = box(room.left, health.y, (PIP.face - PIP.from) * g, PIP.low * g);
  const strip = box(health.x, health.y, PIP.strip * g, PIP.under * g);
  const d = atLeast(76, THUMB.pause, u);
  const pause = touch ? box(room.right - d, room.top, d, d) : null;
  const thumbs = touch ? thumbsOf(S) : null;

  // On its side a phone has room beside the pause button, upright below it.
  const right = tall || !pause ? room.right : pause.x - GAP.group;
  const top = tall ? max(pause?.bottom ?? 0, strip.bottom) + GAP.snug : room.top;
  const [w, h] = PANEL[kind === 'arena' || kind === 'spar' ? 'score' : 'loot'];
  const panel = box(right - w * g, top, w * g, h * g);
  const [fw, fh] = PANEL.friend;
  const friend = tall ? box(panel.x - GAP.snug - fw * g, top, fw * g, fh * g) : box(right - fw * g, panel.bottom + GAP.tight, fw * g, fh * g);
  const many = cagesOf(S, need);
  const cages = box(right - many.w * g, panel.bottom + GAP.snug, many.w * g, many.h * g);
  const boss = bossOf(S, { health, face, thumbs });

  // The streak hangs under his health. Upright that is where a prompt goes and
  // in the yard it belongs to the score, so there it is on the right.
  const onRight = tall || kind === 'arena';
  const low = max(kind === 'rescue' ? cages.bottom : panel.bottom, tall ? boss.bottom : 0) + GAP.snug;
  const streak = onRight ? { x: right, y: low, onRight } : { x: health.x + 270 * g, y: health.y + 148 * g, onRight };
  return { health, face, strip, pause, thumbs, panel, friend, cages, streak, boss };
}

// How far all that reaches in from each edge, for whoever puts something
// between it. On its side: `left` and `right` are the corners, `top` is below
// his health and `bottom` above the bully's bar. Upright: `top` is below the
// corners and the bully's bar, `right` and `bottom` are the thumbs.
export function takenOf(S, touch, kind, need) {
  const { W, H, room, tall } = S;
  const { face, strip, panel, cages, thumbs, boss } = spotsOf(S, touch, kind, need);
  if (tall) {
    return {
      top: max(face.bottom, boss.bottom, panel.bottom, kind === 'rescue' ? cages.bottom : 0), left: room.left,
      right: W - (thumbs?.hand.x ?? room.right), bottom: H - (thumbs?.clap.y ?? room.bottom),
    };
  }
  return { top: face.bottom, left: strip.right, right: W - panel.x, bottom: H - boss.y + boss.poke };
}
