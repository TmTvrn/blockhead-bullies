// How it ends.
import * as T from 'three';
import { beat, sides, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { falling, gone } from './clips-hurt.js';
import { TY } from './numbers.js';
import { cue, put, target, turn } from './pose.js';
const { PI, abs, exp, floor, max, sin } = Math;

// Nothing left to fight with. The one thing he still has is his own tail: he folds it before his face and hides behind it.
export function surrender(him, u) {
  const { P, hides } = him,
    { F, calm } = P;
  // Out of a fight the drum falls first and he looks after it. After Disarmed all of it lies there already, the tail as well: that he drags in and rolls up from its end.
  // Then the roll goes round him, close by, and leaves the tail behind it before his face. The last bit is pulled tight.
  if (hides.age) gone(him);
  else falling(him, him.lost ?? u, 0.3);
  const A = hides.limp ? 0.38 : hides.age ? 0.15 : 0.5,
    B = A + 0.88,
    look = hides.age ? 0 : beat(u, 0.2, 0.32, 0.5, 0.72),
    tight = beat(u, B - 0.04, B + 0.03, B + 0.06, B + 0.2);
  const fold = clamp01((u - A) / 0.8),
    peek = beat(u, 1.9, 2.06, 2.42, 2.56),
    low = ease((u - 3.05) / 0.75),
    w = fold * (1 - low);
  P.limp = hides.limp ? 1 - clamp01((u - A) / 0.2) : 0;
  P.wrap = clamp01((u - A) / 0.3);
  P.roll = hides.limp && u < A + 0.1 ? mix(14.4, 3.6, ease(u / A)) : mix(3.6, 14.4, ease((u - A - 0.12) / 0.76));
  const rest = hides.limp ? 1 - ease(u / 0.22) : 0;
  // Three short shivers. Between them he holds his breath, and each time he sinks a little and pulls the tail tighter.
  const down = ease(fold),
    bout = (v) => (span(v, 1.46, 1.78, 0.07) + 0.8 * span(v, 2.68, 2.98, 0.07)) * w * calm,
    sh = (v) => bout(v) * sin(v * 2 * PI * 10),
    deep = (ease((u - B) / 0.1) + 0.7 * ease((u - 2.52) / 0.12)) * w;
  P.peek = peek;
  P.rat = 0.075 * sh(u - 0.04);
  P.tdrop = -0.05 * deep - 2.0 * low;
  P.y = -0.22 * rest - 0.86 * down + 0.08 * peek + 0.4 * low - 0.2 * deep - 0.16 * tight;
  P.rx = 0.06 + 0.12 * rest + 0.03 * w + 0.03 * deep + 0.1 * look;
  P.hx = -0.06 + 0.2 * rest - 0.13 * w - 0.2 * peek * w + 0.03 * deep - 0.02 * low + 0.2 * look + 0.08 * tight;
  P.ry = -0.12 * look;
  P.hz = 0.08 * rest - 0.09 * w * (1 - peek) + 0.08 * peek - 0.03 * sh(u - 0.02);
  P.hy = 0.05 * sin(u * 2) * w + 0.08 * low - 0.45 * look + 0.3 * peek * sin((u - 1.98) * 14);
  P.rz = 0.03 * sh(u);
  P.x = 0.03 * sh(u);
  P.knees = -0.42 * down * (1 - 0.6 * low);
  for (const i of [0, 1]) {
    const a = clamp01((u - 0.02 - 0.07 * i) / 0.22);
    put(P, i, -0.1 * ease(a), 0.25 * sin(PI * a), 0, -sides[i] * 0.2 * ease(a), sides[i] * mix(0.18, -0.24, ease(a)));
  }
  F.mood = 'shock';
  F.brow = 1;
  F.up = look > 0.3 ? -0.8 : peek > 0.3 ? 0.2 : low > 0.1 ? 0.3 * (1 - low) : -0.4;
  F.look = look > 0.3 ? -0.8 : peek > 0.3 ? 0.9 * sin((u - 1.98) * 14) : low > 0.6 ? 0.3 * sin(u * 2.3) : 0;
  cue(P, 'fold', u > B - 0.04);
  F.k = 1 - 0.5 * low;
}
// Again! Again! When what happens, and where the well stands.
const GRIP = 1.12,
  HEAVE = [1.34, 1.66, 1.98],
  OFF = 3.34,
  JUMP = 4.4,
  IN = 4.9,
  WZ = 3.75,
  H0 = 0.5; // so high the little one sits on its edge
// There is a little one who has found out that falling in is worth it.
export function helps(him, u) {
  const { P } = him,
    { F, calm } = P;
  // Down it goes; just above the well he stops and aims. It grips, the load pulls his chin down, and he straightens in three heaves, the tail clicking along.
  const grip = u > GRIP,
    free = u > OFF,
    down = 0.7 * ease((u - 0.12) / 0.5) + 0.3 * ease((u - 0.86) / 0.2);
  let lift = 0,
    heave = 0;
  HEAVE.forEach((c, i) => {
    lift += snap(u - c, 0.15, 0.12, 26, 11) / 3;
    heave += beat(u, c - 0.08, c + 0.03, c + 0.08, c + 0.24);
    cue(P, 'click' + i, u > c);
  });
  const over = ease((u - 2.3) / 0.6),
    set = ease((u - 2.86) / 0.4),
    away = ease((u - OFF - 0.06) / 0.4),
    look = beat(u, 3.45, 3.65, 4.4, 4.6),
    jump = clamp01((u - JUMP) / (IN - JUMP)),
    gasp = beat(u, JUMP + 0.02, JUMP + 0.16, IN, IN + 0.2),
    sigh = beat(u, 4.98, 5.14, 5.5, 5.8),
    back = ease((u - 5.45) / 0.5),
    load = snap(u - GRIP, 0.07, 0.3) * (1 - lift) * (1 - set),
    turned = over * (1 - ease((u - 4.5) / 0.45)),
    bend = down * (1 - 0.75 * lift) * (1 - set);
  P.well = 1;
  P.wz = WZ;
  P.wx = -0.1;
  P.wind = -0.2 + 0.2 * (1 - down) + 0.2 * back + 0.9 * lift * (1 - set) + 0.12 * heave;
  P.z = 0.55 + 0.25 * bend + 0.1 * load - 0.25 * heave - 0.2 * gasp;
  P.y = 0.12 - 0.3 * bend - 0.22 * load - 0.12 * heave + 0.12 * lift * (1 - away);
  P.rx = 0.2 + 0.2 * bend + 0.1 * load - 0.26 * heave - 0.16 * gasp;
  P.hx =
    -0.08 + 0.16 * bend + 0.22 * load - 0.12 * heave + 0.08 * set * (1 - away) + 0.1 * look - 0.28 * gasp - 0.3 * sigh;
  P.hz = 0.07 * heave * (u < 1.8 ? 1 : -1);
  P.ry = 0.42 * turned;
  P.hy = 0.42 * turned - 0.05 * look;
  P.shake = 0.6 * heave;
  P.p0 = P.p1 = -0.14 * heave; // on his heels
  // The plunger hangs straight down from his chin; the little one, once it holds, hangs from the plunger. Before the little one jumps it is back in its dock, out of the way.
  const px = mix(-0.1, 2.35, over),
    pz = mix(WZ, 3.35, over),
    swing = 0.16 * sin((u - GRIP) * 6.2) * lift * (1 - set) * calm,
    py = u < GRIP ? mix(2.95, 2.0, down) : mix(mix(2.0, 3.05, lift), 1.54, set);
  P.out = u < 5 ? 1 - away : back;
  if (u < 5) target(P, px + swing * 0.8, mix(py, 2.9, away), pz);
  else target(P, -0.1, 2.95, WZ);
  P.sq =
    u < GRIP
      ? 0
      : free
        ? 0.3 * sin((u - OFF) * 34) * exp(-(u - OFF) * 8)
        : -0.2 * snap(u - GRIP, 0.05, 0.6) + 0.22 * lift * (1 - set) + 0.16 * heave;
  littleOne(P, u, { down, over, lift, set, jump });
  F.mood =
    u < GRIP
      ? 'sniff'
      : u < 2.25
        ? 'grit'
        : u < 2.9
          ? 'sniff'
          : u < JUMP
            ? 'chuckle'
            : u < 4.98
              ? 'shock'
              : u < 5.5
                ? 'blink'
                : 'sniff';
  F.up = sigh > 0.3 ? 0 : -0.9;
  F.look = 0.7 * over * (1 - ease((u - 4.5) / 0.3));
  F.brow = 0.9;
  cue(P, 'grip', grip);
  cue(P, 'plop', free);
  cue(P, 'in', jump >= 1);
  for (let i = 3; i < 6; i++) cue(P, 'click' + i, u > HEAVE[i - 3] + 0.1);
}
// The little one sits on the edge of the well, hangs from the plunger once it holds, and jumps in again by itself.
function littleOne(P, u, { down, over, lift, set, jump }) {
  P.kx = -0.1;
  P.kz = WZ;
  P.ky = H0 + 0.04 * abs(sin(u * 9)) * (1 - down);
  if (u > GRIP && u <= OFF) {
    P.kx = P.px;
    P.kz = P.pz;
    P.ky = max(H0 * (1 - over) + 0.05 * over, P.py - 1.49 - 0.4 * P.sq);
    P.kc = 0.22 * sin((u - GRIP) * 6.2 - 0.9) * lift * (1 - set);
    P.kb = 1.6 * lift;
  }
  if (u > OFF) {
    const g = floor(u * 4) % 2,
      n = u - OFF - 0.3;
    P.kb = 1.6 - 1.9 * ease(n / 0.3);
    P.kx = mix(2.35, -0.1, jump);
    P.kz = mix(3.35, WZ + 0.1 * hop(jump), jump);
    P.ky =
      jump < 1
        ? mix(0.04, H0, jump) + 1.95 * hop(jump) ** 0.8
        : H0 + 0.1 * abs(sin((u - IN) * 12)) * exp(-(u - IN) * 4);
    if (n > 0 && u < JUMP) P.ky += 0.28 * abs(sin((n / (JUMP - OFF - 0.3)) * 3 * PI));
    P.kc = jump > 0 ? 0 : 0.1 * (g ? 1 : -1);
    P.ka = jump < 1 ? 2 * PI * ease(jump) : 0;
  }
}
// Where each piece comes to rest and how it gets there: [piece, x, z, how it lies, how fast it goes up, about which axis it turns, how often].
const PIECES = [
  ['body', -0.4, -1.3, [1.35, 0.5, 0], 12, [1, 0, 0], 1],
  ['head', 0.5, 1.2, [-0.16, 0.25, 0], 19, [0.2, 0, 1], 1],
  ['drum', -3.5, 1.7, [0.3, 0.7, 0], 16, [1, 0, 0], 2],
  ['plug', 1.4, 4.3, [PI / 2, 0, 0], 21, [1, 0, 0], 2],
  ['pin', 4.4, 1.4, [0, 0.5, 0], 18, [0, 1, 0], 2],
  ['footL', 3.0, 2.6, [0, 0.6, 0], 16, [1, 0, 0], 2],
  ['footR', -1.9, 4.6, [0, 0.3, PI / 2], 19, [1, 0, 0], 1],
  ['thighL', 3.6, 0.0, [PI / 2, 0.4, 0], 20, [1, 0, 0], 2],
  ['thighR', -2.6, -1.0, [PI / 2, 2, 0], 15, [1, 0, 0], 2],
  ['shinL', 2.2, -1.0, [PI / 2, 2.2, 0], 17, [1, 0, 0], 2],
  ['shinR', -4.2, 0.2, [PI / 2, 1, 0], 21, [1, 0, 0], 2],
].map(([n, x, z, lie, up, spin, turns]) => ({ n, to: new T.Vector3(x, 0, z), lie: turn(...lie), up, spin, turns }));
const LOST = new Set(['drum', 'plug', 'pin']); // these may lie on the floor already
// The mainspring winds itself up, faster and faster, and there is no more room in it.
export function die(him, u) {
  const { P } = him,
    { F, calm } = P;
  // Click by click the spring presses him down, the drum runs backwards, light comes through his seams. Then, for one moment, nothing at all.
  const B = 1.62,
    HUSH = 1.4,
    k = clamp01(u / HUSH),
    s = u - B,
    hush = ease((u - HUSH) / 0.06),
    q = k * k;
  let g = 0,
    jolt = 0,
    side = 0;
  for (let i = 0; i < 8; i++) {
    const c = 0.16 + (HUSH - 0.2) * (1 - (1 - i / 8) ** 1.6),
      big = (i + 1) / 8;
    g += (big * snap(u - c, 0.05, 0.3)) / 4.5;
    jolt += (0.4 + big) * beat(u, c, c + 0.03, c + 0.04, c + 0.12);
    side = mix(side, (i % 2 ? -1 : 1) * (0.35 + 0.9 * big), ease((u - c) / 0.06));
    cue(P, 'click' + i, u > c);
  }
  const blow = beat(u, 0, 0.05, 0.1, 0.35);
  P.wind = -0.5 * beat(u, 0, 0.05, 0.06, 0.14) + 1.05 * g;
  P.ta = 0.3 + 0.15 * k;
  P.ty0 = mix(TY, -1.35, k);
  P.dspin = -2 * PI * 8 * g;
  P.seam = k * (0.6 + 0.5 * jolt) + 0.6 * hush;
  P.shake = (0.3 + 1.8 * q) * (1 - hush) * calm;
  P.y = -1.1 * g - 0.13 * jolt + 0.12 * hush;
  P.rx = 0.06 - 0.22 * blow + 0.26 * g;
  P.rz = 0.09 * side * (1 - hush);
  P.x = 0.1 * side * (1 - hush);
  P.hx = -0.06 - 0.3 * blow - 0.05 * k + 0.16 * jolt - 0.25 * hush;
  P.hz = -0.29 * side * (1 - hush);
  P.hy = 0.16 * side * (1 - hush);
  P.knees = 0.7 * g;
  P.poke = -0.12 * k + 0.35 * jolt * k;
  P.sq = -0.25 * k;
  if (him.lost !== null) falling(him, him.lost, 0.3);
  F.mood = k < 0.22 ? 'stun' : hush < 0.5 ? 'grit' : 'shock';
  F.look = P.hy;
  F.glow = q;
  F.brow = 1;
  if (s <= 0) return;
  P.seam = 0;
  P.sad = 1;
  P.dspin = 0;
  cue(P, 'burst');
  P.shake = 0;
  F.glow = 0;
  F.mood = 'ko';
  F.look = 0;
  P.poke = 0;
  P.bang = s;
  if (him.lost === null) {
    P.off = 2;
    P.run = ease((s - 0.05) / 0.62);
    P.fly = 1 - ease((s - 0.28) / 0.38);
    P.fall = 0;
  }
  P.hy = 0;
  for (const f of him.lost === null ? PIECES : PIECES.filter((f) => !LOST.has(f.n))) P.fl.push({ ...f, t: s });
  cue(P, 'rain1', s > 0.5);
  cue(P, 'rain2', s > 0.72);
  cue(P, 'rain3', s > 0.9);
}
