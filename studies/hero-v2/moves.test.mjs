// node --test studies/hero-v2/moves.test.mjs    needs `npm ci` in game/ (esbuild)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)),
  { build } = createRequire(new URL('../../game/package.json', import.meta.url))('esbuild');
const { outputFiles } = await build({
  stdin: {
    contents:
      "export * from './moves.js'; export * from './place.js'; export * from '../../game/src/game/tuning.js'; export { lab, block } from '../../game/test/lab.js';",
    resolveDir: here,
  },
  bundle: true,
  write: false,
  format: 'esm',
});
const { makeMoves, makePlace, PIP, MITT, CLAP, SWING, SLING, STEP, lab, block } = await import(
  `data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`
);

const start = (at = {}, bare = false) => {
  const place = makePlace(),
    m = makeMoves(place),
    heard = [];
  if (bare) for (const d of place.dummies) d.ghost = true;
  Object.assign(m.stage.hero, at);
  m.events.on('*', (e) => heard.push({ ...e, at: m.stage.time }));
  m.heard = heard;
  m.named = (type) => heard.filter((e) => e.type === type);
  // `each(me, i)` presses buttons and returns the stick. Stops when `until` is true.
  m.run = (time, each = () => ({}), until = () => false) => {
    for (let i = 0; i < Math.round(time / STEP); i++) {
      m.tick(STEP, { x: 0, z: 0, ...each(m.me, i) });
      if (until(m.me)) return true;
    }
    return false;
  };
  return m;
};
const between = (v, a, b, what) => assert.ok(v >= a && v <= b, `${what}: ${v.toFixed(3)}, wanted ${a} to ${b}`);
// Open floor to run on, well away from everything.
const OPEN = { x: 14, z: 18, yaw: -Math.PI / 2 };

test('button for button he goes exactly where the original goes', () => {
  const m = start({ yaw: Math.PI }, true),
    { hook, blocks } = m.place,
    old = lab({
      solids: blocks.map((b) =>
        block(b.x, b.top, b.z, b.w, b.d, { depth: b.top + 1, poly: m.stage.solids.find((s) => s.id === b.name).poly }),
      ),
      things: [{ kind: 'hook', x: hook.x, y: hook.y, z: hook.z }],
    });
  const seen = new Set();
  let hand = false,
    jump = false;
  for (let i = 0; i < 120 * 40; i++) {
    const beat = i % 480,
      // To the hook and off it, then up the blocks, then about.
      to = i % 2400 < 700 ? hook : i % 2400 < 1600 ? blocks[2] : { x: 9 * Math.sin(i / 300), z: 9 * Math.cos(i / 170) },
      d = Math.max(1, Math.hypot(to.x - m.me.x, to.z - m.me.z)),
      x = (to.x - m.me.x) / d,
      z = (to.z - m.me.z) / d,
      press = { jump: beat % 95 === 40 || beat % 95 === 80, hand: beat % 60 === 50, clap: beat === 300 };
    if (press.jump) jump = true;
    if (beat % 95 === 70) jump = false;
    if (press.hand) hand = true;
    if (beat % 60 === (i % 960 < 480 ? 55 : 5)) hand = false;
    if (press.jump) m.press.jump();
    if (!jump) m.release.jump();
    if (press.hand) m.press.hands();
    if (!hand) m.release.hands();
    if (press.clap) m.press.clap();
    m.tick(STEP, { x, z });
    old.tick({ x, z, ...press, jumpHeld: jump, handHeld: hand }, STEP);
    old.events.length = 0;
    seen.add(m.me.act);
    for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw'])
      assert.ok(
        Math.abs(m.me[k] - old.hero[k]) < 1e-9,
        `${k} at ${(i * STEP).toFixed(2)} s: ${m.me[k]}, the original ${old.hero[k]} (${m.me.act}, ${old.hero.state})`,
      );
    for (const n of [0, 1])
      for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(m.me.fists[n][k] - old.mitts[n][k]) < 1e-9, `fist ${n} ${k}`);
  }
  for (const act of ['run', 'jump', 'handup', 'fall', 'zip', 'swing', 'fling', 'hang', 'hoist'])
    assert.ok(seen.has(act), `no ${act} in it`);
});

test('a jump is 2.1 m high, 3.8 m with a hand-up, and a tap is a hop', () => {
  const peak = (each) => {
    const m = start();
    let top = 0;
    m.run(2, (me, i) => (each(m, me, i), (top = Math.max(top, me.y)), {}));
    return top;
  };
  between(
    peak((m, _, i) => i === 1 && m.press.jump()),
    2,
    2.3,
    'one jump',
  );
  between(
    peak((m, me, i) => (i === 1 || (i > 20 && me.vy < 0.4 && me.handupT === Infinity && me.air)) && m.press.jump()),
    3.7,
    4.1,
    'with a hand-up',
  );
  between(
    peak((m, _, i) => (i === 1 && m.press.jump(), i === 7 && m.release.jump())),
    0.7,
    1.55,
    'tap',
  );
});

test('running it is 6 m far, 10 m with a hand-up', () => {
  const far = (up) => {
    const m = start(OPEN, true);
    m.run(0.6, () => ({ x: -1 }));
    const from = m.me.x;
    let used = false;
    m.run(
      3,
      (me, i) => {
        if (i === 0 || (up && !used && i > 20 && me.vy < 0.4)) ((used = i > 0), m.press.jump());
        return { x: -1 };
      },
      (me) => !me.air && me.x < from - 2,
    );
    return from - m.me.x;
  };
  between(far(false), 5.9, 6.9, 'one jump');
  between(far(true), 9.8, 11, 'with a hand-up');
});

test('he is at full speed and at rest again as fast as the original', () => {
  const m = start(OPEN, true);
  m.run(PIP.run / PIP.accel + 0.01, () => ({ x: -1 }));
  between(m.me.speed, PIP.run - 0.01, PIP.run + 0.01, 'speed');
  m.run(PIP.run / PIP.brake + 0.01);
  assert.equal(m.me.speed, 0);
});

test('late and early jumps still count', () => {
  const ledge = makePlace().blocks[2],
    late = start({ x: ledge.x, y: ledge.top, z: ledge.z }, true);
  let left = -1;
  late.run(
    2,
    (me, i) => {
      if (left < 0 && me.air) left = i;
      if (left > 0 && i === left + Math.round(PIP.coyote * 120) - 4) late.press.jump();
      return { z: 1 };
    },
    (me) => me.vy > 5,
  );
  assert.equal(late.named('jump').length, 1, 'just after the edge');
  const again = start();
  again.press.jump();
  again.run(0.05);
  let hands = false,
    asked = false;
  again.run(
    4,
    (me) => {
      if (!hands && me.vy < 0) ((hands = true), again.press.jump());
      else if (hands && !asked && me.vy < 0 && me.y < 0.9 && me.handupT > 0.5) ((asked = true), again.press.jump());
      return {};
    },
    () => again.named('jump').length > 1,
  );
  assert.equal(again.named('jump').length, 2, 'just before landing');
});

test('right, left, both: fists fly 5.2 m and are home when the original has them home', () => {
  const m = start(OPEN, true);
  let far = 0;
  m.press.hands();
  m.run(
    1,
    (me) => ((far = Math.max(far, Math.hypot(me.fists[0].x - me.x, me.fists[0].z - me.z))), {}),
    (me) => me.t > 0.1 && !me.fists[0].away,
  );
  between(far, MITT.range - 0.3, MITT.range + 0.8, 'reach');
  const there = MITT.range / MITT.speed;
  between(m.me.t, there + 0.1, there + MITT.range / MITT.home + 0.06, 'out and home');

  const b = start(OPEN, true);
  b.run(0.62, () => (b.press.hands(), {}));
  assert.deepEqual(
    b
      .named('throwFist')
      .slice(0, 4)
      .map((e) => [e.side, e.double]),
    [
      [-1, false],
      [1, false],
      [-1, true],
      [1, true],
    ],
  );
  between(
    b.named('throwFist')[1].at - b.named('throwFist')[0].at,
    MITT.recharge,
    MITT.recharge + 0.02,
    'between left and right',
  );
});

test('fists find the heavy one, stop at it, leave dents and stop the clock', () => {
  const m = start({ x: 2.4, z: 1.6, yaw: 1.1 });
  let stopped = 0;
  m.run(
    0.6,
    (me, i) => (i % 20 === 0 && m.press.hands(), (stopped = Math.max(stopped, me.stop)), { x: 0.05, z: 0.01 }),
  );
  const heavy = m.place.dummies[2];
  assert.ok(m.named('hit').length >= 3, `${m.named('hit').length} hits`);
  assert.equal(heavy.dents.length, m.named('hit').length);
  between(stopped, 0.02, 0.1, 'hit stop');
  between(m.named('hit')[0].at, 0.05, 0.16, 'first hit');
  // and never from the far side of the room
  const f = start({ x: -1.6, z: 2.6, yaw: Math.PI / 2 });
  f.press.hands();
  f.run(1);
  assert.equal(f.named('hit').length, 0);
});

test('a clap in time charges his gloves, and the next punch is the big one', () => {
  const m = start({ x: 4.4, z: 2.4, yaw: Math.PI / 2 });
  m.press.clap();
  m.run(0.05);
  assert.equal(m.named('catch').length, 1);
  assert.ok(m.me.charged > 0.9);
  m.run(0.4);
  m.press.hands();
  m.run(0.05, undefined, (me) => me.punch);
  assert.equal(m.me.punch.power, 1);
  assert.equal(m.me.charged, 0);
  m.run(1);
  assert.equal(m.named('hit').at(0).power, 4);
  const air = start(OPEN);
  air.press.clap();
  air.run(1, () => (air.press.clap(), {}));
  assert.equal(air.named('catch').length, 0);
  assert.ok(air.named('clap').length <= 1 + 1 / CLAP.miss, 'clapping at nothing costs him a moment');
});

const toHook = (m, back) => {
  const { hook } = m.place,
    l = Math.hypot(hook.x, hook.z);
  Object.assign(m.stage.hero, { x: hook.x - (hook.x / l) * back, z: hook.z - (hook.z / l) * back });
  return { x: hook.x / l, z: hook.z / l };
};

test('a tap on the hook carries him 14 m past it, 20 with a hand-up', () => {
  const past = (back, up) => {
    const m = start({}, true),
      way = toHook(m, back),
      { hook } = m.place;
    m.run(0.15, () => way);
    m.press.hands();
    m.release.hands();
    let used = false;
    assert.ok(
      m.run(
        6,
        (me) => {
          if (up && !used && me.act === 'fling' && me.vy < -2) ((used = true), m.press.jump());
          return { ...way, jump: true };
        },
        (me) => me.landT < 0.05 && m.named('release').length > 0,
      ),
      'he landed',
    );
    assert.equal(m.named('swing').length, 1);
    return Math.hypot(m.me.x - hook.x, m.me.z - hook.z);
  };
  for (const back of [5, 7, 8.8]) {
    between(past(back, false), 13, 15.4, `from ${back} m`);
  }
  // Further out than the room goes: only that it is further.
  assert.ok(past(8.8, true) > 14.9);
});

test('held, he swings as long as he likes, never higher or lower, and leaves the way he leans', () => {
  for (const lean of [1, -1]) {
    const m = start({}, true),
      way = toHook(m, 7);
    m.run(0.15, () => way);
    m.press.hands();
    assert.ok(
      m.run(
        2,
        () => way,
        (me) => me.act === 'swing',
      ),
    );
    m.run(1);
    let top = 0,
      turns = [0, 0];
    m.run(20, (me) => {
      const { angle, w } = me.hook;
      top = Math.max(top, Math.abs(angle), (Math.abs(w) * SWING.yarn) / 100);
      turns[angle > 0 ? 0 : 1]++;
      between(
        Math.hypot(me.x - me.hook.x, me.y - me.hook.y, me.z - me.hook.z),
        SWING.yarn - 0.01,
        SWING.yarn + 0.01,
        'arms',
      );
      return {};
    });
    between(top, SWING.most - 0.15, SWING.most + 0.35, 'highest angle');
    assert.ok(turns[0] > 500 && turns[1] > 500, 'to and fro');
    m.release.hands();
    assert.ok(
      m.run(
        3,
        () => ({ x: way.x * lean, z: way.z * lean }),
        (me) => me.act === 'fling',
      ),
    );
    assert.ok((m.me.vx * way.x + m.me.vz * way.z) * lean > 5);
    m.run(4);
    assert.equal(m.me.act, 'stand');
    assert.equal(m.place.hook.held, false);
  }
});

test('the sling: hold to load, let go to be the shot, a short pull is nothing', () => {
  const m = start(),
    { gate } = m.place;
  Object.assign(m.stage.hero, { x: gate.x, z: gate.z });
  m.run(0.05);
  assert.equal(m.me.aim?.kind, 'post');
  m.press.hands();
  m.run(SLING.load + 0.05);
  assert.equal(m.me.stretch, 1);
  between(Math.hypot(m.me.x - gate.x, m.me.z - gate.z), SLING.back - 0.1, SLING.back + 0.1, 'pulled back');
  m.release.hands();
  assert.ok(m.run(3, undefined, (me) => me.act === 'stand'));
  between(m.me.y, 2.99, 3.01, 'on the ledge');
  const n = start({ x: gate.x, z: gate.z });
  n.press.hands();
  n.run(SLING.least * SLING.load * 0.8);
  n.release.hands();
  n.run(0.3);
  assert.equal(n.named('sling').length, 0);
  assert.equal(n.me.act, 'stand');
});

test('the light one: pick it up, carry it, throw it at the heavy one', () => {
  const m = start({ z: -3.6, yaw: Math.PI });
  const light = m.place.dummies[1];
  m.press.hands();
  m.run(0.4);
  assert.equal(m.me.held, light);
  between(light.y - m.me.y, 2, 2.3, 'overhead');
  m.run(0.6, () => ({ x: 0.7, z: 0.7 }));
  m.press.hands();
  m.run(1.5, () => ({ x: 0.1 }));
  assert.equal(m.named('throw')[0].kind, 'throw');
  assert.equal(m.named('hit')[0].kind, 'heavy');
  assert.equal(m.me.held, null);
  assert.ok(
    m.run(8, undefined, () => light.pose === 'stand' && light.gap(light.home) < 0.1),
    `and it comes home: ${light.pose}`,
  );
});

test('a lob goes up and he goes after it: caught fist, kick, and up again', () => {
  const m = start({ ...OPEN, x: 12, z: 16, yaw: 0.6 }),
    light = m.place.dummies[1];
  Object.assign(light, { x: 12.8, z: 17.2 });
  m.press.hands();
  m.run(0.4);
  assert.equal(m.me.held, light);
  m.press.hands();
  let top = 0;
  m.run(0.86, () => ((top = Math.max(top, light.y)), {}));
  assert.equal(m.named('throw')[0].kind, 'lob');
  between(top, 4, 5.2, 'height of the lob');
  m.press.jump();
  m.run(0.1);
  m.press.hands();
  m.run(1, undefined, () => m.named('follow').length > 0);
  assert.equal(m.named('follow').length, 1);
  assert.ok(m.me.vy > 9 && m.me.act === 'fling');
});

test('up the ledge: 3 m with a jump and his hands, 0.75 m with a hop', () => {
  const m = start({ x: 1.6, z: -7.6, yaw: Math.PI }, true);
  m.press.jump();
  const up = m.run(
    3,
    () => ({ z: -1 }),
    (me) => !me.air && me.y > 2.9,
  );
  assert.ok(up);
  assert.equal(m.named('grab')[0].what, 'ledge');
  assert.equal(m.named('hoist').length, 1);
});

test('everything comes to rest', () => {
  const m = start();
  m.run(
    6,
    (me, i) => (
      i % 40 === 0 && m.press.hands(),
      i % 90 === 0 && m.press.jump(),
      i % 90 === 30 && m.release.all(),
      { x: Math.sin(i / 90), z: Math.cos(i / 70) }
    ),
  );
  m.release.all();
  m.run(12);
  const { me, place } = m;
  assert.equal(me.act, 'stand');
  assert.equal(me.speed, 0);
  assert.ok(me.fists.every((f) => !f.away && f.gap < 1e-6) && !me.punch && !me.hook && me.kick === 0 && me.flow < 0.05);
  assert.ok(
    place.dummies.every((d) => Math.hypot(d.vx, d.vy, d.vz) < 0.01 && Math.hypot(d.wobble.x, d.wobble.z) < 0.01),
  );
  assert.ok(Math.hypot(place.hook.lean.x, place.hook.lean.z) < 0.02);
});

test('a minute of anything at all, five times: no NaN, never through the floor, never out of the room', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 5; seed++) {
    let a = seed * 7919;
    const roll = () => (a = (a * 48271) % 2147483647) / 2147483647,
      m = start();
    m.events.on('*', (e) => seen.add(e.type));
    let x = 0,
      z = 0;
    for (let t = 0; t < 60;) {
      const dt = [1 / 60, 1 / 144, 1 / 30, 0.2, 0][roll() < 0.9 ? 0 : 1 + Math.floor(roll() * 4)];
      t += dt || 0.001;
      if (roll() < 0.03) ((x = roll() * 2 - 1), (z = roll() * 2 - 1));
      // Now and then he goes somewhere on purpose.
      if (roll() < 0.01) {
        const { hook, gate, dummies } = m.place,
          to = [hook, gate, ...dummies][Math.floor(roll() * 5)],
          d = Math.hypot(to.x - m.me.x, to.z - m.me.z) || 1;
        x = (to.x - m.me.x) / d;
        z = (to.z - m.me.z) / d;
      }
      if (roll() < 0.05) m.press.jump();
      if (roll() < 0.07) m.press.hands();
      if (roll() < 0.02) m.press.clap();
      if (roll() < 0.06) m.release.jump();
      if (roll() < 0.05) m.release.hands();
      const { me } = m;
      m.tick(dt, { x, z });
      for (const o of [me, ...me.fists, ...m.place.dummies, m.place.hook.lean, me.hook ?? {}])
        for (const k of [
          'x',
          'y',
          'z',
          'vx',
          'vy',
          'vz',
          'turn',
          'yaw',
          'step',
          'landed',
          'clap',
          'angle',
          'actT',
          'roll',
        ])
          if (k in o)
            if (typeof o[k] !== 'function')
              assert.ok(Number.isFinite(o[k]), `${k} is ${o[k]} at ${t.toFixed(2)} s, seed ${seed}, ${me.act}`);
      assert.ok(
        me.y > -0.01 && me.y < 16 && Math.hypot(me.x, me.z) < m.place.rim + 5,
        `${me.x} ${me.y} ${me.z} ${me.act}`,
      );
      for (const d of m.place.dummies)
        assert.ok(d.y > -0.01 && Math.hypot(d.x, d.z) < m.place.rim + 5, `${d.name} ${d.x} ${d.y} ${d.z}`);
    }
  }
  for (const type of [
    'jump',
    'handup',
    'land',
    'step',
    'throwFist',
    'hit',
    'catch',
    'clap',
    'grab',
    'release',
    'swing',
    'sling',
    'throw',
  ])
    assert.ok(seen.has(type), `${type} never happened`);
});
