// Clean sweep: he winds himself up, the logs fly round twice, and the swing goes where it can: into him. With one log lost it goes differently.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { Q, TAU, V, part, moves } from './clockwork.js';
import { ELBOW, NUT } from './model.js';
import { COCK, FULL, LOW, WEDGE } from './numbers.js';
import { nut } from './nut.js';
import { arms, face, go } from './pose.js';
import { CATCH, CLONK, DRAG, HITNUT, SPIN, TEAR, WIND } from './times.js';
const { PI, abs, cos, exp, floor, max, min, sin } = Math;

// One log snaps out, then the other, then the ring comes down.
const armsOut = (one, other) =>
    moves([
      [0.12, { [one]: null }],
      [WIND.one, { [one]: 0 }, 'back'],
      [0.26, { rz: 0.05 }],
      [0.42, { [other]: null }],
      [WIND.other, { [other]: 0 }, 'back'],
      [0.72, { s: null }],
      [WIND.down, { s: LOW }, 'slam'],
    ]),
  LEFT_FIRST = armsOut('AL', 'AR'),
  RIGHT_FIRST = armsOut('AR', 'AL');
const WIND_MOVES = moves([
  [0.24, { rz: 0.06 }],
  [0.4, { rz: 0 }],
  [0.56, { rz: -0.06 }],
  [0.72, { rz: 0, y: 0.08 }],
  [0.86, { y: -0.1 }, 'in'],
  [1.0, { y: 0 }],
]);
const WIND_FACE = [
  [0, 'grit', 0.2, -0.2],
  [0.72, 'angry', 0, 0],
  [0.95, 'smug', 0.5, 0],
  [1.8, 'manic', 0.2, 0],
];

export function wind({ lost, P, F }, s) {
  const one = lost.L !== lost.R,
    g = lost.L ? 1 : -1;
  P.Y = P.ry = 0;
  nut(F);
  P.fx = P.fz = 0;
  go(P, s, lost.L ? LEFT_FIRST : RIGHT_FIRST);
  go(P, s, WIND_MOVES);
  const n = part(s, 0.95, 1.75) * 5,
    i = floor(min(4.999, n)),
    e = ease((n - i) / 0.4);
  P.Y = (COCK / 5) * (s < 0.95 ? 0 : i + e);
  P.ry = 0.35 * P.Y;
  P.key = (PI / 4) * (P.Y / COCK) * 5;
  P.lid = 0.05 * (s > 0.95 && s < 1.75 ? beat(n - i, 0, 0.2, 0.25, 0.6) : 0);
  const hold = ease((s - 1.75) / 0.35),
    wh = part(s, 1.75, 2.5);
  P.Y += 0.12 * hold;
  P.y -= 0.13 * hold;
  P.rx = -0.02 - 0.05 * hold;
  P.shake = 1.1 * hold;
  P.RL = P.RR = 5 * wh * wh;
  P.w0 = P.w1 = 0.1 + 0.2 * hold;
  F.glow = 0.55 * hold;
  if (!one) face(F, WIND_FACE, s);
  F.brow = -0.4;
  // One log is gone: he snaps that fork forward first, and nothing clicks. A look there. Then the other one, with all the more anger. (g: 1 the left one is gone, -1 the right one)
  if (one) {
    const flick = beat(s, 0.1, 0.19, 0.22, 0.4),
      see = beat(s, 0.2, 0.27, 0.38, 0.46),
      mad = beat(s, 0.42, 0.53, 0.6, 0.8);
    P.Y -= 0.3 * g * flick;
    P.rz -= g * (0.05 * see - 0.12 * mad);
    P.ry += g * (0.32 * see - 0.3 * mad);
    P.rx += 0.09 * see - 0.07 * mad;
    P.y += 0.06 * mad;
    face(
      F,
      [
        [0, 'grit', 0.6 * g, -0.4],
        [0.22, 'shock', g, -0.6, 0.7],
        [0.42, 'rage', -0.6 * g, -0.2],
        [0.72, 'angry', 0, 0],
        [0.95, 'grit', 0.5, 0],
        [1.8, 'manic', 0.2, 0],
      ],
      s,
    );
    F.brow = s > 0.2 && s < 0.42 ? 0.8 : -0.6;
  }
}

const round1 = (s) =>
  s < 1.5
    ? COCK + 0.12 - (FULL + COCK + 0.12 - 0.906) * (s / 1.5) ** 1.8
    : -FULL + 0.906 * (1 - part(s, 1.5, CLONK)) ** 2;
const spun = (u) => -FULL * (1 - (1 - clamp01(u)) ** 2);
const SWEEP_FACE = [
  [0, 'rage', 0.1, 0],
  [0.7, 'manic', 0, 0],
  [1.42, 'grit', 0, 0],
];
const SWEEP_FACE_2 = [
  [0, 'rage', 0.1, 0],
  [0.7, 'manic', 0, 0],
  [1.42, 'grit', 0, 0],
  [1.56, 'shock', 0.3, 0],
  [1.93, 'stun', 0, 0],
];

export function sweep(him, s) {
  const { P, lost, F } = him;
  arms(P, 0);
  P.fx = P.fz = 0;
  P.s = LOW;
  P.Y = round1(s);
  P.key = 1.25 * PI + ((max(P.Y, -FULL) - COCK - 0.12) * 5.25 * PI) / (FULL + COCK + 0.12);
  P.y = -0.13 + 0.06 * ease(s / 0.4);
  P.rx = -0.07;
  P.RL = P.RR = 5 - 24 * s;
  P.w0 = P.w1 = 0.3;
  const v = min(1, s / 1.2),
    a = -P.Y,
    up = 1 - ease((s - 1.5) / 0.1);
  P.rx += 0.075 * v * sin(a + PI / 2) * up;
  P.rz = -0.075 * v * cos(a + PI / 2) * up;
  P.ry = (0.48 - 0.75 * ease(s / 0.5)) * up;
  P.shake = 0.5 * v * up;
  P.lid = 0.05 * v * abs(sin(s * 23)) * up;
  if (lost.L !== lost.R) heavy(P, a + (lost.L ? PI : 0), ease(s / 0.5) * up);
  // The nut is gone before the first lap is half round. It will be back.
  const h = lost.L ? (lost.R ? -1 : s - CATCH) : s - HITNUT;
  if (h < 0) nut(F);
  else if (h < 0.8) {
    const e = 1 - exp(-16 * h);
    nut(F, V(NUT[0] * (1 - 0.8 * e), NUT[1] + 9 * e + 19 * h, NUT[2] * (1 - 0.8 * e)), Q(19 * h, 7 * h, 0));
  } // up and in over the ring, out of the way of whoever jumps there
  if (lost.L) {
    if (s > 1.5) dragged(him, s - 1.5);
    else face(F, SWEEP_FACE, s);
    F.glow = 0.5 * (1 - ease((s - 1.3) / 0.2));
    if (s < 1.5) F.brow = -0.6;
    return;
  }
  // Brake! One pin jumps, its log swings in, bites into the ring, and the swing goes where it can: into him.
  const b = part(s, 1.5, CLONK);
  P.AL = WEDGE * b * b;
  P.uL = 0.36 * ease((s - 1.48) / 0.08);
  if (s > 1.5) {
    P.RL = P.RR = -31 - 5 * part(s, 1.5, 1.9);
    P.RL = -31;
  }
  P.tz = 0.05 * beat(s, 1.86, 1.9, 1.92, 2.24);
  const c = s - CLONK;
  if (c > 0 && s < TEAR + 0.2) {
    const rat = exp(-c * 4) * (1 - ease((s - TEAR) / 0.15));
    P.AL += 0.05 * sin(c * 88) * rat;
    P.Y += 0.022 * sin(c * 80 + 1) * rat * ease(c / 0.03);
  }
  spins(P, s - TEAR);
  if (c > 0) {
    const push = ease(c / 0.05) * (1 - ease((s - TEAR) / 0.12));
    P.ry -= (0.16 + 0.12 * part(s, CLONK, TEAR)) * push;
    P.rx = P.rx + 0.07 * push;
    P.rz += 0.09 * push;
    P.shake = max(P.shake, 1.1 * push);
  }
  face(F, SWEEP_FACE_2, s);
  F.glow = 0.5 * (1 - ease((s - 1.3) / 0.2));
  F.brow = s < 1.5 ? -0.6 : 0.8;
}

// The post hangs in it for a moment, pressed on into the turn, then tears loose and turns inside the ring like a top, his boots run after it. d: seconds since it tore loose.
export function spins(P, d) {
  if (d < 0) return;
  const u = d / SPIN,
    r = d < SPIN ? 1 : 0;
  P.ry = d < SPIN ? spun(u) : 0;
  P.fy = d < SPIN + 0.15 ? max(-FULL, spun((d - 0.09) / SPIN)) : 0;
  if (d >= SPIN && r === 0 && d < SPIN + 0.15) P.fy += FULL;
  const w = ease(d / 0.15) * (1 - ease((d - SPIN + 0.15) / 0.2)),
    a = d * 15;
  P.rx = -0.05 + 0.13 * w * cos(a);
  P.rz = 0.13 * w * sin(a);
  P.y = 0.03 + 0.06 * w;
  const q = d * 34;
  P.y0 = w * (0.07 + 0.2 * max(0, sin(q)));
  P.y1 = w * (0.07 + 0.2 * max(0, -sin(q)));
  P.p0 = 0.3 * w * sin(q);
  P.p1 = -0.3 * w * sin(q);
}

// One heavy log, nothing on the other side: it pulls his hips out to it, he leans back against it, the light boot comes up and the ring dips. The log itself stays as high as ever. al: where the log is, k: how much
function heavy(P, al, k) {
  const c = cos(al),
    n = sin(al),
    dip = 0.055 * k;
  P.rx = mix(P.rx, -0.03 - 0.17 * n, k);
  P.rz = mix(P.rz, 0.17 * c, k);
  P.x = 0.3 * k * c;
  P.z = 0.3 * k * n;
  P.lv = mix(P.lv, 0, k);
  P.tx = dip * n;
  P.tz = -dip * c;
  P.dL = P.dR = -dip;
  P.s += ELBOW * dip;
  P.y0 = 0.2 * k * max(0, c);
  P.y1 = 0.2 * k * max(0, -c);
}

const ON = [
  [0, 0, 15.7],
  [0.2, 1.75, 4.6],
  [0.45, 2.75, 4.2],
  [DRAG, TAU + 0.906, 0],
];
const along = (d) => {
  let i = 0;
  while (i < 2 && d > ON[i + 1][0]) i++;
  const [a, x, m] = ON[i],
    [b, y, n] = ON[i + 1],
    h = b - a,
    u = clamp01((d - a) / h),
    w = 1 - u;
  return x * (1 + 2 * u) * w * w + m * h * u * w * w + y * u * u * (3 - 2 * u) - n * h * u * u * w;
};
export function dragged({ P, F }, d) {
  const al = PI - 0.906 + along(d),
    brace = beat(d, 0, 0.06, 0.2, 0.3),
    oh = beat(d, 0.22, 0.3, 0.42, 0.54),
    pull = ease((d - 0.42) / 0.3),
    yank = ease((d - 1.3) / 0.24),
    after = PI - 0.906 + along(d - 0.13),
    c = cos(al),
    n = sin(al),
    k = 0.36 * pull + 0.08 * yank,
    dip = 0.05 * pull,
    q = d * 30,
    run = pull * (1 - yank);
  P.AL = 0;
  P.uL = 0;
  P.Y = -FULL + 0.906 - along(d);
  P.key = 0;
  P.RL = -31;
  P.RR = -31 - 5 * ease(d / DRAG);
  P.w0 = P.w1 = 0.3 - 0.2 * ease(d / DRAG);
  P.lv = 0;
  P.lid = 0.07 * beat(d, 0.24, 0.29, 0.31, 0.44);
  P.shake = 0.9 * brace;
  P.rx = -0.05 - 0.09 * brace + 0.2 * oh + k * n;
  P.rz = 0.07 * brace - k * c;
  P.ry = -0.27 * (1 - ease(d / 0.12)) - 0.22 * brace + 0.12 * oh * cos(al - PI) + 0.6 * pull * c;
  P.y = -0.07 - 0.11 * brace + 0.06 * pull + 0.34 * yank;
  P.x = (0.45 * pull + 0.25 * yank) * c;
  P.z = (0.45 * pull + 0.25 * yank) * n;
  P.tx = dip * n;
  P.tz = -dip * c;
  P.dR = -dip;
  P.s = LOW + ELBOW * dip;
  P.fx = pull * (0.22 * cos(after));
  P.fz = pull * (0.22 * sin(after));
  P.fy = 0.7 * P.ry * pull;
  P.y0 = run * (0.07 + 0.24 * max(0, sin(q))) + 0.3 * yank;
  P.y1 = run * (0.07 + 0.24 * max(0, -sin(q))) + 0.36 * yank;
  P.p0 = 0.35 * run * sin(q);
  P.p1 = -0.35 * run * sin(q);
  face(
    F,
    [
      [0, 'stun', 0, 0],
      [0.23, 'shock', 0, -1, 0.6],
      [0.46, 'shock', c, -0.4],
    ],
    d,
  );
  if (d > 0.22 && d < 0.46) F.look = -c;
  F.brow = 1;
}
