// The long hall, the way up through the face, and the ring under the crown.
import { N } from '../../../game/course/kit.js';
import { disc, rect, turned } from '../../../game/course/solids.js';
import { liftAt } from '../../../pilot/words.js';
import { FORT } from '../keep.js';

const { sin, cos, PI } = Math;

export function ground({ course, hang, solid, foe, bell, yarn, way, act, mover, thing }) {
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

// ---- How the pilot gets through, from bell to bell -----------------------------

export const tour = [
  function* tongue(p) {
    p.mark('the long hall');
    yield* p.walk(0, -690);
    yield* p.lift(liftAt(p, 1));
    yield* p.walk(3.6, -711.4);
  },
  function* crown(p) {
    const { s, h } = p;
    p.mark('king vertex');
    yield* p.walk(0, -713);
    yield* p.walk(0, -717.6);
    const boss = s.foes.find((f) => f.kind === 'king');
    yield* p.until(() => boss.awake, 5, 'he never woke');
    yield* p.duel(boss, () => boss.phase === 'last', 240);
    p.mark('last stand');
    while (h.state === 'sling' && h.stretch < 0.97) {
      p.keys.handHeld = true;
      yield;
    }
    yield* p.until(() => s.status === 'win', 20, 'no crown');
  },
];
