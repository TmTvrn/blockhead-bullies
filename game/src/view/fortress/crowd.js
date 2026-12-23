// The Blockheads who came to watch. Everybody is one skinned mesh, so the
// whole crowd is a single draw, and a coil is simply weighted between its foot
// and its head. They are dusted toward the air so the boss in raw paint wins.
import * as T from 'three';
import { red, blue, gold, ink } from '../../core/palette.js';
import { clamp01, mix, wrapAngle, ease } from '../../core/math.js';
import { shape } from '../../actors/kit/builder.js';
import { PI, sin, cos, half, beat } from '../../actors/kit/curves.js';
import { drawFace } from '../../actors/faces.js';
import '../../actors/bullies/boing.js';
import '../../actors/bullies/bonk.js';
import '../../actors/bullies/timber.js';
import '../../actors/bullies/achoo.js';

const AIR = 0x86a39e,
  SLATE = 0x2f5a78;
const FOOT = 0,
  HEAD = 1,
  FACE = 2,
  BONES = 5;
// Asleep, grinning, wide-eyed. Only one is ever full size.
const MOODS = ['blink', 'chuckle', 'shock'];
const BLEND = 0.24,
  WAVE = 1.7,
  LEAVE = 0.58,
  QUEUE = 0.98,
  BACK = 0.4;

const spring =
  (y, h, r) =>
  ({ add }) => {
    const curve = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i * PI) / 3;
      curve.push(new T.Vector3(r * cos(a), (i * h) / 12, r * sin(a)));
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(curve), 12, 0.075, 4, false), blue, 0, y, 0);
  };
const sole = ({ drum }) => {
  drum(ink, 0, 0.03, 0, 0.36, 0.37, 0.06, 8);
  drum(red, 0, 0.1, 0, 0.36, 0.24, 0.08, 8);
};

// Simplified from the rigs: the same big shapes, none of the small ones.
// `neck` is where the head hinges. A face is [mask, size, height, depth].
const kinds = {
  boing: {
    neck: 0.4,
    face: ['boing', 0.68, 0.74, 0.348],
    foot: sole,
    coil: spring(0.12, 0.3, 0.17),
    head({ box, drum }) {
      box(gold, 0, 0.74, 0, 0.68, 0.68, 0.68);
      drum(ink, 0, 1.095, 0, 0.35, 0.35, 0.03, 8);
      drum(red, 0, 1.15, 0, 0.34, 0.27, 0.08, 8);
    },
  },
  bonk: {
    neck: 0.44,
    face: ['bonk', 0.66, 0.77, 0.338],
    foot: sole,
    coil: spring(0.12, 0.34, 0.17),
    head({ box, drum, poly }) {
      box(gold, 0, 0.77, 0, 0.66, 0.66, 0.66);
      // The hammer is a hat here, or he would be too wide for his seat.
      drum(red, -0.17, 1.23, 0, 0.15, 0.17, 0.3, 8, 0, 0, half);
      drum(red, -0.38, 1.23, 0, 0.22, 0.17, 0.14, 8, 0, 0, half);
      drum(ink, -0.49, 1.23, 0, 0.23, 0.23, 0.08, 8, 0, 0, half);
      box(red, 0.03, 1.15, 0, 0.2, 0.14, 0.2);
      poly(red, [-0.05, 1.36, 0.2, 1.34, 0.42, 1.22, 0.52, 1.02, 0.32, 1.12, -0.05, 1.12], -0.11, 0.22);
    },
  },
  timber: {
    neck: 0.96,
    face: ['timber', 0.56, 1.24, 0.288],
    foot({ box }) {
      box(red, 0, 0.24, 0, 0.5, 0.48, 0.5);
    },
    // Half foot, half head: the middle block always lags between the two.
    middle({ box }) {
      box(blue, 0.04, 0.72, -0.02, 0.5, 0.48, 0.5, 0, 0.16, 0);
    },
    head({ box, poly }) {
      box(gold, 0, 1.24, 0, 0.56, 0.56, 0.56);
      poly(ink, [-0.2, 1.52, 0.26, 1.52, 0.28, 1.62, 0.2, 1.76, 0.06, 1.78, 0.12, 1.66, -0.14, 1.64], 0, 0.3, 0.15, 0, 0, -half);
    },
  },
  achoo: {
    neck: 0.42,
    face: ['achoo', 0.8, 0.84, 0.398],
    foot({ box }) {
      box(red, -0.2, 0.07, 0.05, 0.24, 0.14, 0.34);
      box(red, 0.2, 0.07, 0.05, 0.24, 0.14, 0.34);
      box(blue, 0, 0.28, 0, 0.62, 0.3, 0.5);
    },
    head({ box, drum }) {
      box(gold, 0, 0.8, 0, 0.78, 0.76, 0.76);
      drum(red, 0, 0.7, 0.52, 0.22, 0.27, 0.36, 8, half, 0, PI / 8);
      drum(red, 0, 0.7, 0.74, 0.27, 0.32, 0.14, 8, half, 0, PI / 8);
      drum(ink, 0, 0.7, 0.8, 0.23, 0.23, 0.04, 8, half, 0, PI / 8);
    },
  },
};
// Who sits where when a spot does not say.
const SEATS = [
  'boing',
  'boing',
  'bonk',
  'boing',
  'timber',
  'boing',
  'boing',
  'bonk',
  'boing',
  'achoo',
  'boing',
  'boing',
  'boing',
  'timber',
  'boing',
  'bonk',
  'boing',
  'boing',
];

const parts = (name, k) => {
  const g = (part, build) => shape('crowd/' + name + '/' + part, build),
    [id, size, y, z] = k.face;
  const list = [
    [g('foot', k.foot), FOOT],
    [g('head', k.head), HEAD],
  ];
  if (k.coil) list.push([g('coil', k.coil), -1]);
  if (k.middle) list.push([g('middle', k.middle), -2]);
  MOODS.forEach((mood, i) =>
    list.push([
      g(mood, ({ poly }) =>
        drawFace(
          (color, pts, d = 0) =>
            poly(
              color,
              pts.map((n) => n * size),
              z + d * size,
              0,
              0,
              y,
            ),
          id,
          mood,
          ink,
          gold,
        ),
      ),
      FACE + i,
    ]),
  );
  return list;
};

function merge(seats, dust) {
  const lists = new Map();
  for (const { kind } of seats) if (!lists.has(kind)) lists.set(kind, parts(kind, kinds[kind]));
  let n = 0;
  for (const { kind } of seats) for (const [g] of lists.get(kind)) n += g.attributes.position.count;
  const xyz = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    rgb = new Uint8Array(n * 3),
    bone = new Uint16Array(n * 4),
    weight = new Uint8Array(n * 4);
  const c = new T.Color(),
    air = new T.Color(AIR),
    slate = new T.Color(SLATE);
  let v = 0;
  seats.forEach(({ kind }, seat) => {
    const { neck } = kinds[kind],
      base = seat * BONES;
    for (const [g, to] of lists.get(kind)) {
      const { position, normal, color } = g.attributes;
      xyz.set(position.array, v * 3);
      nor.set(normal.array, v * 3);
      for (let i = 0; i < position.count; i++, v++) {
        c.fromBufferAttribute(color, i);
        // Bully blue meets grey in violet, so it goes by way of slate.
        if (c.b > 0.5 && c.r < 0.1) c.lerp(slate, Math.min(1, dust * 2.2));
        c.lerp(air, dust);
        rgb[v * 3] = c.r * 255;
        rgb[v * 3 + 1] = c.g * 255;
        rgb[v * 3 + 2] = c.b * 255;
        const up = to === -1 ? clamp01((position.getY(i) - 0.14) / (neck - 0.14)) : to === -2 ? 0.5 : 0;
        bone[v * 4] = base + Math.max(0, to);
        bone[v * 4 + 1] = base + HEAD;
        weight[v * 4] = 255 - Math.round(up * 255);
        weight[v * 4 + 1] = Math.round(up * 255);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(xyz, 3));
  g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  g.setAttribute('color', new T.BufferAttribute(rgb, 3, true));
  g.setAttribute('skinIndex', new T.BufferAttribute(bone, 4));
  g.setAttribute('skinWeight', new T.BufferAttribute(weight, 4, true));
  return g;
}

// Repeatable odd numbers, one set per seat.
const odd = (i, k) => {
  const v = sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

// spots: [{x,y,z,yaw,kind,s}]. draw() reads only the clock, never the last
// frame, so a paused or skipped frame always lands on the right pose.
export function makeCrowd(spots, { dust = 0.35 } = {}) {
  const seats = spots.map((p, i) => ({
    x: p.x,
    y: p.y || 0,
    z: p.z,
    yaw: p.yaw || 0,
    s: p.s || 1,
    kind: kinds[p.kind] ? p.kind : SEATS[i % SEATS.length],
    a: odd(i, 1),
    b: odd(i, 2),
    u: 0,
    rank: 0,
  }));
  for (const o of seats) if (o.kind === 'timber') o.s *= 0.9;
  const left = Math.min(...seats.map((o) => o.x)),
    wide = Math.max(1, Math.max(...seats.map((o) => o.x)) - left);
  for (const o of seats) o.u = (o.x - left) / wide;
  [...seats]
    .sort((p, q) => p.x - q.x)
    .forEach((o, i, all) => {
      o.rank = i / Math.max(1, all.length - 1);
    });

  const root = new T.Group();
  root.name = 'crowd';
  const mesh = new T.SkinnedMesh(merge(seats, dust), new T.MeshLambertMaterial({ vertexColors: true }));
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = false;
  const bones = Array.from({ length: seats.length * BONES }, () => {
    const b = new T.Bone();
    b.matrixAutoUpdate = false;
    mesh.add(b);
    return b;
  });
  mesh.bind(
    new T.Skeleton(
      bones,
      bones.map(() => new T.Matrix4()),
    ),
    new T.Matrix4(),
  );
  root.add(mesh);

  const stand = new T.Matrix4(),
    pose = new T.Matrix4(),
    drop = new T.Matrix4(),
    e = new T.Euler(0, 0, 0, 'YXZ'),
    q = new T.Quaternion(),
    at = new T.Vector3(),
    size = new T.Vector3();
  // How much of each mood is showing, and what it was when the mood last changed.
  const now = { cheer: 0, ooh: 0, lean: 0 },
    from = { cheer: 0, ooh: 0, lean: 0 };
  const out = new Float32Array(seats.length),
    left0 = new Float32Array(seats.length);
  let mood = '',
    since = 0,
    last = -Infinity;

  function draw(t, _dt = 0, next = 'idle', look) {
    if (next !== mood || t < last) {
      // The first frame, or a clock that jumped back, starts settled.
      const fresh = !mood || t < last;
      since = fresh ? t - 10 : t;
      from.cheer = fresh ? 0 : now.cheer;
      from.ooh = fresh ? 0 : now.ooh;
      from.lean = fresh ? 0 : now.lean;
      if (fresh) left0.fill(0);
      else left0.set(out);
      mood = next;
    }
    last = t;
    const age = t - since,
      on = ease(age / BLEND),
      gone = mood === 'gone';
    now.cheer = mix(from.cheer, +(mood === 'cheer'), on);
    now.ooh = mix(from.ooh, +(mood === 'ooh' || gone), on);
    // Ooh: a sharp lean back, a held breath, then they thaw a little.
    const flinch = mood === 'ooh' ? 1 + 0.35 * beat(age, 0.06, 0.17, 0.19, 0.42) : 1;
    now.lean = mix(from.lean, mood === 'ooh' || gone ? flinch * (1 - 0.35 * ease((age - 1.1) / 0.8)) : 0, on);
    const { cheer, ooh, lean } = now,
      calm = clamp01(1 - cheer - ooh);
    let seen = 0;
    for (let i = 0; i < seats.length; i++) {
      const o = seats[i],
        { neck } = kinds[o.kind],
        { a, b } = o;
      const go = (out[i] = gone ? Math.max(left0[i], clamp01((age - o.rank * QUEUE) / LEAVE)) : left0[i] * (1 - ease(age / BACK)));
      const first = i * BONES;
      if (go >= 1) {
        for (let j = 0; j < BONES; j++) {
          bones[first + j].matrix.makeScale(0, 0, 0);
          bones[first + j].matrixWorldNeedsUpdate = true;
        }
        continue;
      }
      seen++;
      // Idle: slow breath, and now and then somebody nods off and jerks awake.
      const breath = sin(t * (1.5 + 0.5 * a) + b * 6.3),
        doze = (t * (0.1 + 0.05 * b) + a) % 1;
      const slump = beat(doze, 0.5, 0.8, 0.82, 0.86),
        wake = beat(doze, 0.82, 0.86, 0.9, 1);
      let hop = 0,
        stretch = calm * (0.02 * breath - 0.1 * slump + 0.08 * wake),
        nod = calm * (0.09 + 0.04 * breath + 0.36 * slump - 0.16 * wake),
        roll = calm * 0.07 * sin(t * (0.7 + 0.3 * b) + a * 6.3);
      const sway = calm * 0.03 * sin(t * 0.8 + a * 6.3);
      // Cheer: one hop per seat as the wave goes by from left to right.
      if (cheer) {
        const w = (t / WAVE - o.u * 0.72 - 0.05 * a) % 1,
          p = (w < 0 ? w + 1 : w) / 0.56,
          air = clamp01((p - 0.24) / 0.5);
        const crouch = beat(p, 0, 0.17, 0.2, 0.32),
          land = beat(p, 0.7, 0.8, 0.83, 1),
          up = 4 * air * (1 - air),
          bob = Math.abs(sin(t * 7 + a * 3));
        hop = cheer * (0.95 + 0.3 * b) * up;
        stretch += cheer * (-0.2 * crouch + 0.26 * beat(p, 0.2, 0.36, 0.44, 0.72) - 0.22 * land + 0.05 * bob);
        nod += cheer * (0.14 * crouch - 0.3 * up + 0.16 * land);
        roll += cheer * (0.16 * sin(t * 3.5 + a * 6.3) * (1 - up) + 0.2 * (b - 0.5) * up);
      }
      nod -= lean * 0.46;
      stretch += lean * 0.1;
      const squash = clamp01(0.5 + stretch) - 0.5;

      const jump = go ? 5.5 * go - 8.7 * go * go : 0,
        flee = ease(go);
      const turn = o.yaw + PI * ease(go * 1.5) * (b > 0.5 ? 1 : -1),
        back = -1.9 * flee * o.s;
      e.set(0, turn, sway);
      size.set(1 - 0.35 * squash, 1 + 0.4 * squash, 1 - 0.35 * squash).multiplyScalar(o.s);
      at.set(o.x + sin(o.yaw) * back, o.y + (hop + jump) * o.s, o.z + cos(o.yaw) * back);
      stand.compose(at, q.setFromEuler(e), size);

      const face = look ? wrapAngle(Math.atan2(look.x - o.x, look.z - o.z) - o.yaw) : 0;
      e.set(nod, Math.max(-0.6, Math.min(0.6, face * 0.7)) * (1 - 0.5 * calm * (1 - wake)) * (1 - flee), roll);
      const tall = 1 + 0.45 * squash,
        fat = 1 - 0.25 * squash;
      pose.compose(
        at.set(-0.2 * roll, neck + squash * (o.kind === 'timber' ? 0.5 : 0.8), 0.22 * sin(nod)),
        q.setFromEuler(e),
        size.set(fat, tall, fat),
      );
      pose.multiply(drop.makeTranslation(0, -neck, 0)).premultiply(stand);

      const mask = ooh > 0.5 ? 2 : cheer > 0.5 || wake > 0.1 || (a > 0.72 && slump < 0.2) ? 1 : 0;
      bones[first + FOOT].matrix.copy(stand);
      bones[first + HEAD].matrix.copy(pose);
      for (let j = 0; j < MOODS.length; j++) {
        if (j === mask) bones[first + FACE + j].matrix.copy(pose);
        else bones[first + FACE + j].matrix.makeScale(0, 0, 0);
      }
      for (let j = 0; j < BONES; j++) bones[first + j].matrixWorldNeedsUpdate = true;
    }
    mesh.visible = seen > 0;
  }
  draw(0);
  mood = '';
  last = -Infinity;
  return { root, draw };
}
