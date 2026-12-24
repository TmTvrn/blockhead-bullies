import test from 'node:test';
import assert from 'node:assert/strict';
import { FINALE, LAUGH, POUND } from '../../src/game/beats.js';
import { lane, pair } from '../../src/game/royals/king/lane.js';
import { lab, named, run } from '../lab.js';

const king = { kind: 'king', x: 0, y: 0, z: -8, yaw: 0, arena: 11.8 };
const queen = { kind: 'queen', x: 0, y: 3, z: -23, yaw: 0 };

// Skips to a phase of the fight without playing up to it.
function facing(more = [queen]) {
  const s = lab({ foes: [king, ...more], start: { x: 0, y: 0, z: 0 } });
  const boss = s.foes.find((f) => f.kind === 'king');
  run(s, 6, () => ({}), () => s.boss === boss);
  return { s, boss, lady: s.foes.find((f) => f.kind === 'queen') };
}

test('one word from her comes before his first roar', () => {
  const s = lab({ foes: [king, queen], start: { x: 0, y: 0, z: 6 } });
  const boss = s.foes[0];
  run(s, 0.3);
  assert.equal(boss.rig(), 'adore');
  s.hero.z = 0;
  const seen = [];
  const events = run(s, 5, () => {
    seen.push(boss.phase);
  }, () => s.boss === boss);
  assert.ok(seen.includes('meek'));
  assert.equal(named(events, 'order').length, 1);
  assert.equal(named(events, 'roar').length, 1);
});

test('he fights without her too', () => {
  const { s, boss } = facing([]);
  assert.equal(s.boss, boss);
});

test('what he winds up for is what he does, in every round', () => {
  const LANDS = { lane: 'lane', slam: 'leap', spin: 'spin' };
  const seen = new Set();
  for (const round of [1, 2, 3]) {
    const { s, boss } = facing([]);
    Object.assign(boss, { round, step: 0 });
    let told = null;
    run(s, 40, () => {
      s.hero.hp = 6;
      if (boss.phase === 'wind' && !told) told = boss.mode;
      if (boss.phase === 'wind' || !told) return;
      seen.add(told);
      const done = ['punch', 'strike'].includes(boss.phase) ? 'lane' : boss.phase;
      assert.equal(done, LANDS[told], `round ${round}: ${told} became ${boss.phase}`);
      told = null;
    });
  }
  assert.deepEqual([...seen].sort(), ['lane', 'slam', 'spin']);
});

test('a tantrum is four waves and then a good cry', () => {
  const { s, boss } = facing();
  s.hero.inv = 99;
  Object.assign(boss, { round: 2, step: 0 });
  boss.next(s);
  assert.equal(boss.phase, 'tantrum');
  const events = run(s, 6, () => ({}), () => boss.phase === 'sob');
  assert.equal(named(events, 'slam').length, POUND.count);
  assert.equal(boss.phase, 'sob');
  assert.equal(boss.open, true);
});

test('they leave together and the crown stays', () => {
  const { s, boss, lady } = facing();
  boss.launchOff(s);
  const events = run(s, 5);
  assert.equal(named(events, 'bossKO').length, 1);
  assert.equal(named(events, 'twinkle').length, 1);
  assert.ok(boss.dead && lady.dead);
  assert.ok(s.crown);
});

test('where a hill can wake, all four leave as one twinkle inside nine seconds', () => {
  const { s, boss, lady } = facing();
  s.course.oom = { x: 0, y: -70, z: -60 };
  boss.launchOff(s);
  const from = s.time;
  const events = run(s, 9, () => ({}), () => s.hero.crowned);
  const when = (type) => named(events, type).map((e) => e.at - from);
  for (const [type, at] of [['bump', FINALE.bump], ['chainsOff', FINALE.chains], ['oomStir', FINALE.stir], ['oomWake', FINALE.sneeze], ['squeak', FINALE.squeak], ['twinkle', FINALE.twinkle]]) {
    assert.equal(when(type).length, 1, type);
    assert.ok(Math.abs(when(type)[0] - at) < 0.05, `${type} at ${when(type)[0]}`);
  }
  assert.ok(boss.dead && lady.dead);
  assert.ok(!s.foes.some((f) => ['nut', 'bolt'].includes(f.kind) && !f.dead));
  assert.ok(s.hero.crowned && s.time - from < 9);
  // One last look at the hill, and it fits before the stage is over.
  const after = run(s, 6, () => ({}), () => s.status === 'win');
  const [last] = named(after, 'oomSmile');
  assert.ok(last.moment && s.time - last.at > 2.5);
});

test('she laughs in three, and the crown lands last', () => {
  const s = lab({ foes: [{ ...queen, y: 0, z: -10 }], start: { x: 0, y: 0, z: 0 } });
  const events = run(s, LAUGH.time + 1);
  assert.deepEqual(named(events, 'ho').map((e) => e.power), [1, 2, 3]);
  assert.equal(named(events, 'crownOff').length, 1);
  const order = events.filter((e) => ['ho', 'crownOff', 'crownLand'].includes(e.type)).map((e) => e.type);
  assert.deepEqual(order.slice(-3), ['ho', 'crownOff', 'crownLand']);
  const last = named(events, 'ho')[2].at;
  assert.ok(named(events, 'fan').find((e) => e.power === 2).at - last > 0.7, 'the held beat is the joke');
});

test('on cue she laughs to the beat of the trailer, however far away', () => {
  const s = lab({ foes: [{ ...queen, y: 0, z: -90 }], start: { x: 0, y: 0, z: 0 } });
  run(s, 1);
  const from = s.time;
  s.foes[0].cue(s);
  const events = run(s, 4);
  const at = [...named(events, 'ho'), ...named(events, 'crownLand')].map((e) => e.at - from);
  [1.04, 1.46, 1.93, 3.07].forEach((t, i) => assert.ok(Math.abs(at[i] - t) < 0.02, `${i}: ${at[i]}`));
});

test('with `leave` she has her laugh and goes, ground and all', () => {
  const s = lab({ foes: [{ ...queen, y: 0, z: -10, leave: { x: 5, y: 20, z: -30, time: 4 } }], start: { x: 0, y: 0, z: 0 } });
  const lady = s.foes[0];
  const events = run(s, LAUGH.time + 5);
  assert.equal(named(events, 'ho').length, 3);
  assert.equal(named(events, 'queenOff').length, 1);
  assert.equal(lady.away, 1);
  assert.ok(lady.dead && !s.foes.length);
});

// Pip on the spot, the King `gap` metres off and about to punch with `side`.
function squaringUp(gap, side, blow = 'lane', round = 1, quick = 1) {
  const s = lab({ foes: [{ ...king, z: -gap }] });
  const boss = s.foes[0];
  s.startBoss(boss);
  Object.assign(boss, { round, step: 0, awake: true });
  boss.go('walk', 99);
  // The two arms take turns, so the one before is the other one.
  boss.extra.side = -side;
  (blow === 'lane' ? lane : pair).begin(boss, s, quick);
  return { s, boss };
}

// Puts Pip `far` metres to one side of the middle of the painted lane.
function besideThePaint(s, boss, far) {
  let paint;
  boss.marks({ lane: (x, y, z, yaw, length, width) => (paint = { x, z, yaw, width }) });
  const c = Math.cos(paint.yaw),
    n = Math.sin(paint.yaw);
  const off = (s.hero.x - paint.x) * c - (s.hero.z - paint.z) * n;
  s.hero.x += c * (far - off);
  s.hero.z -= n * (far - off);
  assert.ok(Math.abs(far) > paint.width / 2, 'that is still on the paint');
}

test('either glove finds a Pip who stands still, near or far', () => {
  for (const side of [-1, 1]) {
    for (const gap of [1.8, 3, 5, 7, 9]) {
      const { s } = squaringUp(gap, side);
      const events = run(s, 3, () => ({}), () => s.hero.hp < 6);
      assert.equal(named(events, 'hurt').length, 1, `side ${side} at ${gap} m`);
    }
  }
});

test('both punches of the pair find a Pip who stands still, in every round', () => {
  for (const round of [1, 2, 3]) {
    for (const gap of [1.8, 4, 8]) {
      const { s, boss } = squaringUp(gap, 1, 'pair', round, [0, 1, 1.16, 1.24][round]);
      for (const punch of [1, 2]) {
        const events = run(s, 3, () => ({}), () => s.hero.hp < 6);
        assert.equal(named(events, 'hurt').length, 1, `punch ${punch} at ${gap} m, round ${round}`);
        // Back on his spot, hale, for the next one.
        Object.assign(s.hero, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hp: 6, inv: 0, state: 'ground' });
        run(s, 3, () => ({}), () => boss.phase === 'wind' || boss.phase === 'reel');
      }
    }
  }
});

test('stepping out of the lane once it has locked is enough, even for the short one', () => {
  for (const gap of [1.8, 4, 8]) {
    for (const way of [-1, 1]) {
      const { s, boss } = squaringUp(gap, 1, 'pair');
      for (const punch of [1, 2]) {
        run(s, 3, () => ({}), () => boss.locked);
        const locked = boss.yaw,
          left = boss.swings;
        // Well clear of the paint, at once. Whether Pip is that quick is below.
        besideThePaint(s, boss, way * 1.3);
        const events = run(s, 3, () => ({}), () => boss.swings < left);
        assert.equal(boss.yaw, locked);
        assert.equal(named(events, 'hurt').length, 0, `punch ${punch}, ${way} at ${gap} m`);
      }
    }
  }
});

// Seeing the lane turn red takes a moment. The single punch and the pair's
// first leave more of one than the short second.
test('a Pip who sees the lock and then runs gets clear, in every round', () => {
  const NOTICE = { lane: [0.3], pair: [0.3, 0.25] };
  for (const round of [1, 2, 3]) {
    for (const [blow, notice] of Object.entries(NOTICE)) {
      for (const gap of [1.8, 4, 8]) {
        for (const way of [-1, 1]) {
          const { s, boss } = squaringUp(gap, 1, blow, round, [0, 1, 1.16, 1.24][round]);
          notice.forEach((late, punch) => {
            run(s, 3, () => ({}), () => boss.locked);
            run(s, late);
            const keys = { x: way * Math.cos(boss.yaw), z: -way * Math.sin(boss.yaw) },
              left = boss.swings;
            const events = run(s, 3, () => keys, () => boss.swings < left);
            assert.equal(named(events, 'hurt').length, 0, `${blow} ${punch + 1}, ${way} at ${gap} m, round ${round}`);
            // Back on his spot for the next one.
            Object.assign(s.hero, { x: 0, y: 0, z: 0, vx: 0, vz: 0 });
          });
        }
      }
    }
  }
});
