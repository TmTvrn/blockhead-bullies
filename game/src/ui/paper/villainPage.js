// A villain's own poster, pasted across the picture in four lengths.
import { GOLD, INK, RED, brush, sheet, step, stick } from '../../print/ink.js';
import { dots, piece, trace } from '../../print/paper.js';
import { ORANGE, RUST } from '../../print/tones.js';
import { slip, slipHeight, word } from '../../print/type.js';
import { over, paste, quick, span, stamp } from './moves.js';
import { villainPlan } from './posterPlan.js';

const { PI, hypot, max, sin } = Math;
const TILT = -0.1;
const GIVE = { size: 0.05, time: 0.15 };
// How far every length is off level, and where it is cut.
const OFF = [0, 13, -8, 9];
const LATE = [0, 0, 0.06, -0.04];
const SIDES = ['tcct', 'tctc', 'tctt', 'ttcc'];

function printPoster(PW, PH) {
  const p = sheet(PW, PH);
  const y = brush(p);
  const wedge = (color, a, b, e, f) => {
    y.fillStyle = color;
    trace(y, [[0, PH * a], [PW, PH * b], [PW, PH * f], [0, PH * e]]);
    y.fill();
  };
  y.fillStyle = RED;
  y.fillRect(0, 0, PW, PH);
  dots(y, PW, PH, { pitch: 24, color: RUST, tone: (u, v) => step(0.5, -0.35, u * 0.7 + v * 0.5) * 1.1 });
  dots(y, PW, PH, { pitch: 24, color: '#ff6a3c', tone: (u, v) => step(0.45, 1.1, u * 0.7 + (1 - v) * 0.45) * 0.38 });
  wedge(INK, 0.56, 0.8, 1, 1);
  wedge(GOLD, 0.5, 0.77, 0.56, 0.8);
  return p;
}

function printLengths(PW, PH, n) {
  const p = printPoster(PW, PH);
  const cuts = Array.from({ length: n + 1 }, (_, i) => (i === n ? PW + 40 : i ? (PW * (i + LATE[i])) / n : -40));
  return cuts.slice(0, n).map((a, i) => {
    const w = cuts[i + 1] - a + 26;
    const s = piece({
      w, h: PH, pts: [[0, 6], [w - 30, -6 + (i % 2) * 8], [w, PH - 4], [26, PH + 6]], sides: SIDES[i], seed: 90 + i, core: 13, fill: RED,
      fold: 0.42, foldScale: 2, shadow: [10, 16, 16, 0.55], paint: (z) => stick(z, p, -a, OFF[i]),
    });
    return { s, x: a + s.w / 2 - s.pad - PW / 2, y: OFF[i], from: i % 2 ? 1 : -1 };
  });
}

// What is left of the game while he is up.
function printVeil({ W, H }) {
  const v = sheet(W, H);
  const y = brush(v);
  y.fillStyle = 'rgba(20,18,31,.42)';
  y.fillRect(0, 0, W, H);
  dots(y, W, H, { pitch: 18, tone: (a, b) => 0.2 + 0.35 * step(0.3, 0.7, b) });
  return v;
}

const partsOf = (title) => {
  const lines = title.toUpperCase().split(' ');
  return { last: lines.pop(), first: lines.join(' ') };
};

function printName({ last, first }, { w, h }, sub, u) {
  const k = h / 250;
  return {
    big: word(last, { w, h, top: [34, -26], bot: [-6, 18], fill: GOLD, side: RUST, depth: [13, 20], line: 12, cut: 9, seed: 9, worn: 0.55, wornColor: ORANGE, shade: { color: ORANGE, pitch: 13 } }),
    small: first && word(first, { h: 128 * k, top: [10, -6], bot: [0, -2], side: INK, depth: [10, 13], line: 9, seed: 4, worn: 0.4 }),
    line: sub && slip(sub, { h: slipHeight(62 * k, u) }),
  };
}

// Prints everything the poster needs. -> draw(t)
export function villainPage({ x, S, once, art }, { who, title, sub }) {
  const { W, tall, u } = S;
  const parts = partsOf(title);
  const { mid, high, hero: at, name, first, line: under } = villainPlan(S, parts.last.length);
  const lengths = once('lengths', () => printLengths(hypot(W, 300) + 200, high, tall ? 3 : 4));
  const veil = once('veil', () => printVeil(S));
  const { big, small, line } = once(`villain ${title} ${sub}`, () => printName(parts, name, sub, u));
  const hero = art.foe(who, 'laugh', 'card');

  function pasteLength(p, i, t) {
    const k = span(t, 0.02 + i * 0.045, 0.17 + i * 0.045);
    if (!k) return;
    x.save();
    x.translate(W / 2, mid);
    x.rotate(TILT);
    x.translate(p.x + (1 - over(k)) * p.from * W, p.y);
    x.transform(1, 0, (1 - k) * p.from * -0.5, 1, 0, 0);
    stick(x, p.s, -p.s.w / 2, -p.s.h / 2);
    x.restore();
  }

  function enter(k, t, breathe) {
    const e = quick(k);
    const X = at.x + (1 - e) * 620 - breathe * 9;
    const Y = at.y - (1 - e) * 220;
    const z = (at.size / hero.height) * (1.55 - 0.55 * e - 0.035 * sin(span(t, 0.36, 0.5) * PI) + 0.012 * breathe);
    // He is fast enough to be seen in three more places.
    x.globalAlpha = 0.16;
    for (let i = 3; k < 1 && i; i--) paste(x, hero, X + i * 70 * (1 - k), Y - i * 26 * (1 - k), 0, z);
    x.globalAlpha = 1;
    paste(x, hero, X, Y, 0, z);
  }

  return (t) => {
    const breathe = max(0, t - 0.6);
    x.globalAlpha = span(t, 0, 0.05);
    stick(x, veil);
    x.globalAlpha = 1;
    lengths.forEach((p, i) => pasteLength(p, i, t));
    const k = span(t, 0.24, 0.36);
    if (k) enter(k, t, breathe);
    const drift = breathe * 4;
    if (small) stamp(x, small, name.x + small.W / 2 - drift, name.y - first, TILT * 0.9, t, 0.42, 1.3, GIVE);
    stamp(x, big, name.x + big.W / 2 - drift, name.y, TILT * 0.9, t, 0.5, 1.3, GIVE);
    const s = span(t, 0.66, 0.8);
    if (line && s) paste(x, line, name.x + 20 + line.w / 2 - (1 - over(s)) * 700, name.y + under, TILT * 0.9);
  };
}
