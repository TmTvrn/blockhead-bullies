// Test driver only. Route based on actual surfaces, with no teleports,
// invulnerability or repairs. React to the same catch cue as a player.
import { blocks, courts, found } from '../world/city.js';
import { yard } from '../world/yard.js';
import { finale } from '../world/song.js';
import { STEP } from '../combat/fight.js';
import { catchIn } from '../core/timing.js';

function* walkTo(f, to, { seconds, reach, deadzone, parryLead, ring = false, jumpCheck, onTimeout }) {
  const h = f.hero;
  const steer = d => Math.abs(d) > deadzone ? Math.sign(d) : 0;
  for (let ticks = 0; ticks < seconds / STEP && f.status === 'live'; ticks++) {
    const dx = to.x - h.x;
    const dz = to.z - h.z;
    if (Math.hypot(dx, dz) < reach && !f.air && (!ring || found(f.mask, to.index))) return;
    const x = steer(dx);
    const z = steer(dz);
    const parry = catchIn(f) < parryLead && !h.guardHeld && !h.parry;
    const move = { x: parry ? 0 : x, z: parry ? 0 : z, hit: !!f.targetFoe, parry };
    if (jumpCheck) move.jump = jumpCheck(f, x);
    yield move;
  }
  onTimeout();
}

export function* coursePilot(f, side = 'west') {
  const h = f.hero;
  function* walk(to, ring = false) {
    yield* walkTo(f, to, {
      seconds: 20,
      reach: 0.27,
      deadzone: 0.13,
      parryLead: 0.078,
      ring,
      jumpCheck: (state, x) => {
        const road = state.surface;
        return !!road.gap && !state.air && x === -road.dir && Math.abs(state.hero.x - road.gap.end) < 0.86;
      },
      onTimeout: () => {
        if (to.index === finale && f.status === 'arrived') return;
        throw Error(f.status + ' after ' + f.voices + ' voices at ' + [h.x, h.z] + ' heading to ' + [to.x, to.z]);
      },
    });
  }
  for (const b of blocks) {
    const first = courts[b.first.index + (side === 'west' ? 1 : 2)];
    const other = courts[b.first.index + (side === 'west' ? 2 : 1)];
    if (!found(f.mask, b.first.index)) {
      yield* walk(b.entry);
      yield* walk(b.first, true);
    }
    yield* walk(first, true);
    yield* walk(b.first);
    yield* walk(other, true);
    yield* walk({ x: other.x, z: b.back });
    yield* walk(b.last, true);
    if (f.voices !== b.last.index + 1) throw Error('Incomplete district ' + b.district);
  }
  yield* walk(courts[finale], true);
}

// The usual route crosses the Wheel's lane and optionally doubles back
// for the heart. viaPads takes the heart on the way to the third singer.
export function* alleyPilot(f, first = -1, detour = false, { viaPads = false, soundcheck = false } = {}) {
  const h = f.hero;
  function* go(x, z, bell = -1) {
    yield* walkTo(f, { x, z, index: bell }, {
      seconds: 18,
      reach: 0.31,
      deadzone: 0.14,
      parryLead: 0.077,
      ring: bell >= 0,
      onTimeout: () => {
        if (f.status !== 'arrived') throw Error(f.status + ' heading to ' + [x, z, bell] + ' at ' + [h.x, h.z]);
      },
    });
  }
  function* hop(dir, count, z = 0) {
    for (let i = 0; i < count; i++) {
      for (let wait = 0; wait < 180 && !h.jump; wait++) yield { x: 0, z: 0, jump: true };
      if (!h.jump) throw Error('Jump never started');
      while (h.jump && f.status === 'live') yield { x: dir, z };
      if (f.fall) throw Error('Missed the heart pads');
    }
    if (!f.heart) throw Error('Heart was not picked up');
  }
  const [beach, west, east, peak] = yard.decks;
  const [spring, ramp, crossing] = yard.roads;
  const near = first < 0 ? west : east;
  const far = first < 0 ? east : west;
  const entry = first < 0 ? spring : ramp;
  const exit = first < 0 ? ramp : spring;
  yield* go(beach.bx, beach.bz, beach.index);
  yield* go(entry.x, beach.bz);
  // Cut toward the first bell as soon as we land to leave the Wheel asleep.
  yield* go(entry.x, viaPads ? entry.to - 1 : crossing.z);
  yield* go(near.bx, near.bz, near.index);
  if (viaPads) {
    yield* go(first * 7.25, yard.heart.z);
    yield* hop(-first, 3);
  } else {
    yield* go(entry.x, crossing.z);
    yield* go(exit.x, crossing.z);
  }
  yield* go(far.bx, far.bz, far.index);
  const rise = yard.roads.find(r => r.b === peak && Math.sign(r.x) === -first);
  if (soundcheck) {
    yield* go(-first * 7.25, yard.heart.z);
    yield* hop(first, first < 0 || f.heart ? 1 : 2);
    yield* hop(0, 1, -1);
    if (f.surface !== yard.soundcheck) throw Error('Missed Soundcheck');
    for (let n = 0; n < 5 / STEP && !f.soundcheck?.hit; n++) {
      yield { x: 0, z: 0, parry: catchIn(f) < 0.078 && !h.parry && !h.guardHeld };
    }
    if (!f.soundcheck?.hit) throw Error('Missed the practice catch');
    yield* go(h.x, yard.soundcheck.z - 0.78);
    yield* hop(0, 1, -1);
    if (f.surface !== peak) throw Error('Missed Crown Peak');
    yield* go(peak.bx, peak.bz, finale);
    return;
  }
  if (detour && !viaPads) {
    yield* go(-first * 7.25, yard.heart.z);
    for (const dir of [first, -first]) yield* hop(dir, first < 0 ? 1 : 2);
    // Cut behind Big Bellows on the return to keep the takedown in view.
    if (first < 0) yield* go(east.bx - 2, rise.from + 2);
  }
  yield* go(rise.x, rise.from + 2);
  yield* go(rise.x, rise.to - 2);
  yield* go(peak.bx, peak.bz, finale);
}
