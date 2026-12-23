// Act 5. The Overhang, and the ring under the crown.
import { E, N } from '../../game/course/kit.js';
import { disc, rect, turned } from '../../game/course/solids.js';

const { sin, cos, PI } = Math;

// The Overhang. The mouth is the gate, the tongue is the hall, and the ring is
// the inside of the crown.
export const KEEP = { x: 0, y: 80, z: -750 };
export const FORT = {
  x: 0, y: 80, z: -709, w: 36, h: 30, d: 36,
  tongue: { x: 0, y: 80, w: 9, from: -683, to: -709.5 },
  slot: { x: 0, z: -711.6, w: 4.6, d: 4.6, from: 80, to: 110 },
  crown: { y: 110, x: 0, z: -727, w: 36, d: 36, wall: 15 },
  box: { x: 0, y: 113.4, z: -743, w: 5.4, d: 3.6 },
};

// The way up goes round the building, so it is written round it: an angle from
// due south, a distance from the middle and a height above the shoulders.
export const polar = (deg, r, y = 0) => {
  const a = deg * PI / 180;
  return { x: KEEP.x + r * sin(a), y: KEEP.y + y, z: KEEP.z + r * cos(a), a };
};

export function climb({ course, hang, put, solid, gem, way, act, hum, scene }) {
  hang('chain');
  const slab = (skin, deg, r, y, w, d, depth = 3, more = {}) => {
    const p = polar(deg, r, y);
    return solid(skin, p.x, p.y, p.z, turned(rect(w, d, skin === 'stone' ? 0.8 : skin === 'lawn' ? 1.8 : 0), p.a), depth, more);
  };
  const bend = (deg, r, y, more) => {
    const p = polar(deg, r, y);
    way(p.x, p.y, p.z, { yaw: p.a, ...more });
  };
  const add = (list, deg, r, y, more = {}) => {
    const p = polar(deg, r, y);
    return put(list, { x: p.x, y: p.y, z: p.z, yaw: p.a, ...(list === 'foes' ? { tier: 3 } : {}), ...more });
  };
  const bead = (deg, r, y) => {
    const p = polar(deg, r, y);
    gem(p.x, p.y, p.z);
  };
  const toll = (name, deg, r, y, sd, sr, turn = 0) => {
    const b = polar(deg, r, y);
    const p = polar(sd, sr, y);
    put('bells', { x: b.x, y: b.y, z: b.z, name, yaw: b.a, spawn: { x: p.x, y: p.y, z: p.z, yaw: b.a + turn } });
  };

  bend(-70, 84, -20, { pitch: 0.24, dist: 15, kill: 40, lift: 0 });
  act('Act 5', 'The Overhang', { works: 0.7, sky: 0.6, warmth: 1 });
  bend(-64, 78, -21, { pitch: 0.4, dist: 14.6, kill: 11 });
  slab('lawn', -64, 78, -21, 14, 12, 5);
  toll('overhang', -66, 81, -21, -64, 79, E);
  for (const d of [-65.6, -64, -62.4]) bead(d, 78, -21);
  add('foes', -61.6, 75, -21, { kind: 'conk' });

  // Every idea once more, at double speed. Sleepy first, as at the start.
  slab('stone', -53, 77, -16.4, 9, 8, 4);
  add('foes', -59.6, 78, -21, { kind: 'boing', sleep: true });
  bead(-57, 77.6, -15.4);
  bend(-54, 77, -16.4);
  for (const [i, d] of [-47.6, -44, -40.4].entries()) {
    const p = polar(d, 76.5, -16.4 + i * 0.6);
    solid(i % 2 ? 'swapBlue' : 'swapRed', p.x, p.y, p.z, turned(rect(3.4, 3.4), p.a), 1.1, { swap: i % 2 });
    if (i < 2) bead(d + 1.8, 76.5, -15 + i * 0.6);
  }
  bend(-44, 76.5, -15.6, { dist: 15 });
  slab('stone', -34.6, 76, -14.4, 12, 9, 4);
  bend(-35, 76, -14.4);
  toll('climb', -32, 78.6, -14.4, -33.6, 78.4, E);
  add('yarns', -31.4, 77, -14.4);
  for (const [d, offset] of [[-37, 0], [-35, 1.4]]) {
    const a = polar(d, 80);
    const b = polar(d, 72.4);
    course.rails.push({ from: { x: a.x, z: a.z }, to: { x: b.x, z: b.z }, y: KEEP.y - 14.4, period: 2.9, offset });
  }

  // A press to ride, a hook to swing on.
  add('foes', -31, 74.6, -14.4, { kind: 'thud', cycle: 4.2, lift: 4.9, rests: 1.5, climb: 1.4 });
  slab('stone', -24.4, 74.6, -7.8, 11, 8, 6);
  bend(-25, 74.6, -7.8, { dist: 15.5 });
  add('foes', -23.6, 74.6, -7.8, { kind: 'bonk', twice: true, quick: 1.15, sight: 8 });
  {
    const p = polar(-14.4, 74, -1.4);
    put('things', { kind: 'hook', x: p.x, y: p.y, z: p.z, yaw: p.a });
  }
  bead(-15.4, 74, -5.6);
  bead(-13.4, 74, -5.6);

  // The last two between Pip and the gate. One of them is being mean.
  slab('stone', -4, 72.6, -6, 19, 11, 5);
  bend(-9, 73, -6);
  {
    const at = polar(-4.4, 72.8, -6);
    scene('hat', at.x, at.y, at.z, {
      r: 7, yaw: at.a, foes: [add('foes', -4.4, 72.8, -6, { kind: 'blockade', rush: true, sight: 10 })], hums: [hum(at.x, at.y, at.z, { held: 'scene' })],
    });
  }
  add('foes', 1.6, 71, -6, { kind: 'oi', sight: 10 });
  // Behind the portrait of the Queen.
  slab('stone', 14, 71, -6, 7, 7, 4, { role: 'wardrobe' });
  add('grips', 9.4, 71.6, -2.4, { kind: 'grip', style: 'float' });
  {
    const at = polar(14.4, 70, -6);
    hum(at.x, at.y, at.z, { kind: 'wigstand', secret: true });
  }
  bend(-1, 72.6, -6, { pitch: 0.44, yaw: 0 });
  put('drawers', { x: 1.6, y: KEEP.y - 4.1, z: -683, yaw: 0 });
}

export function crown({ course, hang, solid, foe, bell, yarn, way, act, mover, thing }) {
  const { tongue, slot, crown: top, box } = FORT;
  hang('chain');
  // Nobody. Only the ones he has freed, singing far below.
  way(0, 80, -684, { yaw: 0, pitch: 0.3, dist: 14.6, kill: 10, lift: 0.6 });
  solid('gold', 0, 80, (tongue.from + tongue.to) / 2, rect(tongue.w, tongue.from - tongue.to), 8, { part: 'tongue' });
  bell(3.2, 80, -686, 1.6, -686.4, N, 'tongue');
  way(0, 80, -704, { pitch: 0.2 });
  // Up through the face.
  mover(0, 80, slot.z, 4.4, 4.2, [[0, 80, slot.z], [0, 110, slot.z]], 4.5, { wake: true, part: 'lift', role: 'lift' });
  thing('winch', 0, 80, slot.z, { role: 'lift', index: 1, until: 'king' });
  way(0, 80, slot.z, { pitch: 0.2, dist: 15.5 });
  way(0, 109, slot.z, { pitch: 0.24 });
  for (const side of [-1, 1]) solid('gold', side * 10.15, 110, -711.5, rect(15.7, 5), 30, { part: 'crown' });
  solid('gold', 0, 110, -729.5, rect(36, 31), 30, { part: 'crown' });
  bell(6, 110, -711, 4, -711.4, N, 'crown');
  yarn(-6, 110, -711.4);

  act('Act 5', 'King Vertex', { boss: true, warmth: 1, works: 0.7 });
  way(0, 110, -713.6, { pitch: 0.3, dist: 14.6 });
  const ring = { x: 0, y: 110.2, z: top.z };
  solid('stone', ring.x, ring.y, ring.z, disc(12.4, 32), 2, { round: true, part: 'ring' });
  foe('king', ring.x, ring.y, ring.z, { arena: 11.8 });
  // The royal box. Somebody has to tell him what he is doing wrong. Nothing
  // solid goes north of it: that is the King's way out.
  solid('gold', box.x, box.y, box.z, rect(box.w, box.d), 1.2, { part: 'box' });
  foe('queen', box.x, box.y, box.z, { quiet: true });
  way(0, ring.y, ring.z, { pitch: 0.28 });
  way(0, ring.y, ring.z - 12);
  // The ropes, as far as boots are concerned.
  const wall = (x, z, w, d, yaw = 0) => solid('none', x, ring.y + 14, z, turned(rect(w, d), yaw), 15);
  for (const side of [-1, 1]) wall(side * 17.4, -711.5, 1.2, 5);
  for (let i = 0; i < 20; i++) {
    const a = 1.16 + (i + 0.5) * (2 * PI - 2.32) / 20;
    wall(ring.x + 13.4 * sin(a), ring.z + 13.4 * cos(a), 3, 1.2, a);
  }
  course.ring = { ...ring, r: 12.75, gap: 1.1 };
}
