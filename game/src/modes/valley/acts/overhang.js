// Act 5. The Overhang: once round the building, up to the gate.
import { E } from '../../../game/course/kit.js';
import { rect, turned } from '../../../game/course/solids.js';
import { foes, hookAt } from '../../../pilot/words.js';
import { KEEP, polar, spot } from '../keep.js';

export function ground({ hang, put, solid, gem, way, act, bell, rail, hum, scene }) {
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
    bell(b.x, b.y, b.z, p.x, p.z, b.a + turn, name, { yaw: b.a });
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
    rail([a.x, a.z], [b.x, b.z], KEEP.y - 14.4, { period: 2.9, offset });
  }

  // A press to ride, a hook to swing on.
  add('foes', -31, 74.6, -14.4, { kind: 'thud', cycle: 4.2, lift: 4.9, rests: 1.5, climb: 1.4 });
  slab('stone', -24.4, 74.6, -7.8, 11, 8, 6);
  bend(-25, 74.6, -7.8, { dist: 15.5 });
  add('foes', -23.6, 74.6, -7.8, { kind: 'bonk', twice: true, quick: 1.15, sight: 8 });
  add('things', -14.4, 74, -1.4, { kind: 'hook' });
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

// ---- How the pilot gets through, from bell to bell -----------------------------

export const tour = [
  function* overhang(p) {
    p.mark('conk again');
    yield* p.fool('conk', ...spot(-61.6, 75));
    p.mark('sleepy again');
    yield* p.hopOn(foes(p, 'boing', (f) => f.sleep).at(-1), ...spot(-54, 77));
    p.mark('clap corner');
    yield* p.walk(...spot(-51.4, 76.8));
    yield* p.beatIs(0);
    yield* p.leap(...spot(-47.6, 76.5), { edge: 0.3 });
    yield* p.flipTo(...spot(-44, 76.5), 1);
    yield* p.flipTo(...spot(-40.4, 76.5), 0);
    yield* p.leap(...spot(-38.4, 76), { still: true });
    p.mark('rail pair');
    yield* p.walk(...spot(-38.2, 76));
    yield* p.cross(p.s.rails[0], ...spot(-36, 76));
    yield* p.cross(p.s.rails[1], ...spot(-33.8, 76));
  },
  function* climb(p) {
    p.mark('press up');
    yield* p.walk(...spot(-33.4, 75.4));
    yield* p.lifted(foes(p, 'thud').at(-1), ...spot(-26, 74.6));
    p.mark('double bonk');
    yield* p.clear(...spot(-23.6, 74.6), 5);
    p.mark('last hook');
    yield* p.walk(...spot(-21.4, 74.4));
    yield* p.hooks([hookAt(p, 11)], ...spot(-7, 73));
    p.mark('door and horn');
    yield* p.fool('blockade', ...spot(-4.4, 72.8));
    yield* p.fool('oi', ...spot(1.6, 71));
    yield* p.clear(...spot(-2, 72), 9);
    if (p.show) {
      p.mark('wardrobe');
      const [grip] = p.s.grips;
      yield* p.walk(...spot(1.8, 71.6));
      yield* p.swing(grip, ...spot(13.4, 71));
      yield* p.walk(...spot(13.6, 70.6));
      yield* p.walk(...spot(11.8, 71));
      yield* p.swing(grip, ...spot(2.4, 71.2));
    }
    p.mark('last drawer');
    yield* p.walk(...spot(1.4, 71.2));
    yield* p.drawer(p.s.drawers[1], 1.4, -686);
  },
];
