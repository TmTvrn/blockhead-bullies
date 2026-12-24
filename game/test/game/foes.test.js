import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, makeActor } from '../../src/actors/cast.js';
import { ACTS, HOLD } from '../../src/game/hums/teasing.js';
import { buildValley } from '../../src/modes/valley/course.js';
import { floorAt } from '../../src/game/course/solids.js';
import { BULLIES } from '../../src/game/foes/lineup.js';
import { DIP } from '../../src/game/hums/teasing.js';
import { GAGS, SKITS } from '../../src/game/hums/gags.js';
import { Stage } from '../../src/game/stage.js';
import { NONE, block, lab, named, run } from '../lab.js';

const { sin, cos, hypot, abs, PI, min } = Math;
const course = buildValley();

// Stands an unbeatable Pip in front of one bully and times every warning:
// from the first sign of a blow to the moment it lands.
function warnings(index, seconds = 9) {
  const s = new Stage(course);
  const foe = s.foes[index];
  const far = { imp: 3.2, achoo: 6, blockade: 4 }[foe.kind] || 2.6;
  const under = {};
  let spot = null;
  for (let i = 0; i < 16 && !spot; i++) {
    const yaw = foe.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * PI / 8;
    const x = foe.x + sin(yaw) * far;
    const z = foe.z + cos(yaw) * far;
    if (floorAt(s.solids, x, z, foe.y + 0.2, 0.5, 1.5, under) && abs(under.y - foe.y) < 1.3) spot = { x, y: under.y, z };
  }
  if (!spot) return null;
  // Only him. The neighbours can wait.
  s.foes = s.foes.filter((f) => f === foe);
  Object.assign(s.hero, { ...spot, state: 'ground' });
  const out = [];
  let wind = null;
  for (let i = 0; i < seconds * 120; i++) {
    s.hero.hp = 6;
    s.tick(NONE);
    if (s.hero.state !== 'air') Object.assign(s.hero, { x: spot.x, z: spot.z });
    for (const e of s.events) {
      if (e.type === 'wind' && e.kind === foe.kind) wind = s.time;
      if (e.type === 'hurt' && wind !== null) {
        out.push(s.time - wind);
        wind = null;
      }
    }
    s.events.length = 0;
  }
  return out;
}

test('every blow in the valley is announced, and the first of each kind slowest', () => {
  const first = {};
  for (const [i, f] of course.foes.entries()) {
    if (f.line || f.sleep || f.taxi || f.kind === 'king') continue;
    const times = warnings(i);
    if (!times?.length) continue;
    const least = Math.min(...times);
    assert.ok(least > 0.6, `${f.kind} ${i} gives only ${least.toFixed(2)} s`);
    if (!(f.kind in first)) {
      first[f.kind] = times[0];
      assert.ok(times[0] > 0.8, `the first ${f.kind} gives only ${times[0].toFixed(2)} s`);
    }
    if (!(f.tier > 1)) assert.ok(times[0] <= first[f.kind] + 0.3, `${f.kind} ${i} should not be slower than the first one`);
  }
  for (const kind of ['boing', 'bonk', 'timber', 'saw', 'blockade', 'achoo', 'walker']) assert.ok(kind in first, `never timed a ${kind}`);
});

test('Bonk guards until he misses, then he is anybody\'s', () => {
  const s = lab({ foes: [{ kind: 'bonk', x: 0, y: 0, z: -3, yaw: 0 }] });
  const [foe] = s.foes;
  run(s, 1, () => NONE, () => foe.phase === 'wind');
  const early = run(s, 0.25, () => ({ hand: true }));
  assert.ok(named(early, 'clink').length > 0, 'a punch bounces off the hammer');
  assert.equal(foe.hp, foe.max);
  // Step aside, let it land, then hit him.
  run(s, 3, () => ({ x: s.hero.x < 4 ? 1 : 0 }), () => foe.phase === 'recover' || foe.phase === 'stuck');
  const late = run(s, 1.4, () => ({ x: s.hero.x > foe.x + 2.4 ? -1 : 0, z: 0, hand: hypot(s.hero.x - foe.x, s.hero.z - foe.z) < 4.5 }));
  assert.ok(named(late, 'hit').length > 0, 'and lands once the hammer is stuck');
});

test('a felled giant stays down while Pip is standing on him', () => {
  const s = lab({
    floor: false, solids: [block(0, 0, 10, 12, 10), block(0, -1.3, -6, 14, 11)], start: { z: 6.4 },
    foes: [{ kind: 'timber', x: 0, y: -1.3, z: -3, yaw: 0, scale: 2.2, bridge: true, fixed: true, sight: 16, hp: 4, pay: 6, slick: false }],
  });
  const [giant] = s.foes;
  const stand = () => ({ x: giant.x + sin(giant.yaw) * 4, z: giant.z + cos(giant.yaw) * 4 });
  run(s, 12, () => NONE, () => giant.phase === 'down');
  assert.equal(giant.phase, 'down');
  Object.assign(s.hero, { ...stand(), y: giant.top(), vx: 0, vy: 0, vz: 0, state: 'ground', hp: 6 });
  run(s, 9);
  assert.equal(giant.phase, 'down');
  assert.ok(s.hero.y > giant.y + 0.3, 'and he is a floor, not a wall');
});

test('three rounds: no single opening ends one and no blow skips one', () => {
  const s = new Stage(course, { from: course.bells.length - 1 });
  const boss = s.foes.find((f) => f.kind === 'king');
  const share = boss.max / 3;
  const open = (time = 9) => boss.go('recover', time);
  Object.assign(boss, { awake: true });
  s.startBoss(boss);
  const beat = (dmg) => boss.hit(s, { dmg, yaw: 0, x: boss.x, y: boss.y + 1, z: boss.z });
  boss.go('walk', 9);
  assert.equal(beat(4), 'clink', 'fists up');
  open();
  let taken = 0;
  while (boss.phase === 'recover' && taken < 99) taken += beat(1) === 'hit' ? 1 : 99;
  assert.equal(boss.phase, 'shrug');
  assert.ok(taken < share / 2, `one opening is worth ${taken} of ${share}`);
  assert.equal(boss.round, 1);
  open();
  beat(999);
  assert.equal(boss.round, 2);
  assert.equal(boss.hp, share * 2);
  open();
  beat(999);
  assert.equal(boss.round, 3);
  assert.equal(boss.hp, share);
  open();
  beat(999);
  assert.equal(boss.phase, 'last', 'nobody wins without the last sling');
  assert.equal(s.hero.state, 'sling');
  assert.equal(s.status, 'live');
  const said = [];
  const end = run(s, 12, () => {
    if (s.hint && said.at(-1) !== s.hint.text) said.push(s.hint.text);
    return { hand: true, handHeld: s.hero.state === 'sling' && s.hero.stretch < 1, z: -1 };
  }, () => s.status === 'win');
  assert.deepEqual(said.slice(0, 2), ['Stretch the yarn', 'Let go!']);
  assert.equal(named(end, 'bossKO').length, 1);
  assert.equal(s.status, 'win');
});

test('a knocked-out Pip wakes at the last bell with full hearts', () => {
  const s = new Stage(course, { from: 3 });
  assert.equal(s.hero.hp, s.hero.max);
  const { spawn } = course.bells[3];
  assert.ok(hypot(s.hero.x - spawn.x, s.hero.z - spawn.z) < 0.01);
});

// Pip never dodges. Times each kind of blow from the wind-up to the strike.
const spar = (kind, tier, z, seconds = 14, press = () => NONE) => {
  const s = lab({ foes: [{ kind, x: 0, y: kind === 'imp' ? 2 : 0, z, yaw: 0, tier }] });
  const seen = {};
  let was = '';
  let from = 0;
  run(s, seconds, (_, i) => {
    s.hero.hp = 6;
    return press(s, i);
  }, () => {
    const f = s.foes[0];
    if (!f) return true;
    const now = `${f.phase}/${f.mode || ''}`;
    if (now === was) return false;
    if (f.phase === 'wind') from = s.time;
    if (f.phase === 'strike') seen[f.mode || 'main'] = Math.min(seen[f.mode || 'main'] ?? 9, s.time - from);
    was = now;
    return false;
  });
  return seen;
};

test('a second trick arrives with the third act, never before, and it is always announced', () => {
  for (const [kind, mode, z] of [['boing', 'sky', -6], ['bonk', 'sweep', -2.4], ['timber', 'kick', -7], ['saw', 'back', -7], ['imp', 'drop', -5], ['achoo', 'fan', -7]]) {
    assert.ok(!(mode in spar(kind, 1, z)), `${kind} knows ${mode} too early`);
    const seen = spar(kind, 2, z);
    assert.ok(seen[mode] > 0.55, `${kind} ${mode}: ${JSON.stringify(seen)}`);
  }
  const backOff = (s) => (s.foes[0]?.fuse < 1.5 ? { x: 0, z: 1 } : {});
  assert.ok(!('leap' in spar('bomb', 1, -4, 5, backOff)));
  assert.ok('leap' in spar('bomb', 2, -4, 5, backOff), 'a lit bomb jumps after whoever runs');
});

test('they laugh when Pip is hurt, and a laugher is wide open', () => {
  const s = lab({ foes: [{ kind: 'boing', x: 5, y: 0, z: -2, yaw: 0 }, { kind: 'bonk', x: -5, y: 0, z: -2, yaw: 0 }] });
  run(s, 1);
  s.blow({ x: 0, z: -2 });
  const laughs = named(run(s, 1.2), 'laugh');
  assert.ok(laughs.length > 0, 'nobody laughed');
  assert.ok(s.foes.filter((f) => f.phase === 'laugh').every((f) => f.soft));
});

test('every act a bully can do has a pose, a hold and a seamless loop', () => {
  const snap = (actor) => {
    const all = [];
    actor.root.updateMatrixWorld(true);
    actor.root.traverse((o) => { if (o.isMesh && o.visible && o.name !== 'face') all.push(...o.matrixWorld.elements); });
    return all;
  };
  for (const [kind, acts] of Object.entries(HOLD)) for (const act of Object.keys(acts)) {
    assert.ok(act in ACTS, act);
    // Rolling wheels, blades and flames turn on the clock, so the clock stands still here.
    const at = (p) => {
      const actor = makeActor(kind);
      actor.pose({ time: 1, phase: 'act', p, extra: { act } });
      return snap(actor);
    };
    const a = at(0);
    const b = at(0.9999);
    assert.ok(a.every(Number.isFinite), `${kind} ${act}`);
    const gap = Math.max(...a.map((v, i) => abs(v - b[i])));
    assert.ok(gap < 0.06, `${kind} ${act} jumps ${gap.toFixed(2)} at the seam`);
  }
});

test('no bully pops when one mood cuts into another', () => {
  const phases = ['idle', 'laugh', 'gasp', 'panic', 'fume', 'ouch', 'notice', 'wind', 'stun'];
  for (const kind of KINDS.filter((k) => k in HOLD)) {
    const actor = makeActor(kind);
    let time = 0;
    for (const a of phases) for (const b of phases) {
      if (a === b) continue;
      const heads = [];
      for (const [phase, n] of [[a, 24], [b, 3]]) for (let i = 0; i < n; i++) {
        time += 1 / 60;
        actor.pose({ time, phase, p: i / 60, yaw: 0.3, extra: { calm: true, from: 1 } });
        actor.root.updateMatrixWorld(true);
        actor.root.traverse((o) => {
          if (o.isMesh) assert.ok(o.matrixWorld.elements.every(Number.isFinite), `${kind} ${phase}`);
          if (o.name === 'face') heads.push([o.matrixWorld.elements[12], o.matrixWorld.elements[13], o.matrixWorld.elements[14]]);
        });
      }
      const wide = heads.length / 27;
      const [p, q] = [heads[23 * wide], heads[24 * wide]];
      const jump = hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      assert.ok(jump < 0.4, `${kind} ${a} to ${b} jumps ${jump.toFixed(2)}`);
    }
  }
});

test('a beaten bully bowls over the one behind him', () => {
  const s = lab({ foes: [{ kind: 'boing', x: 0, y: 0, z: -1.5, yaw: 0 }, { kind: 'boing', x: 0, y: 0, z: -3.4, yaw: 0 }] });
  s.foes[0].hp = 1;
  s.foes[0].hit(s, { x: 0, y: 1, z: -1, yaw: PI, dmg: 2, kind: 'punch' });
  const events = run(s, 1);
  assert.equal(named(events, 'knock').length, 2);
  assert.equal(named(events, 'bowl').length, 1);
  assert.equal(named(events, 'ko').length, 2);
});

test('the small ones can be carried, and look it', () => {
  const s = lab({ foes: ['boing', 'imp', 'bomb', 'achoo', 'saw', 'bonk', 'timber', 'blockade', 'thud', 'walker'].map((kind, i) => ({ kind, x: i * 4, y: 0, z: -20, yaw: 0 })) });
  const light = () => s.foes.filter((f) => f.light).map((f) => f.kind);
  assert.deepEqual(light(), ['boing', 'imp', 'bomb', 'achoo']);
  s.foes[4].phase = 'stun';
  assert.ok(light().includes('saw'));
  for (const kind of ['boing', 'imp', 'bomb', 'achoo', 'saw']) {
    const actor = makeActor(kind);
    for (const phase of ['held', 'thrown']) {
      let last;
      for (let i = 0; i <= 60; i++) {
        actor.pose({ time: i / 60, phase, p: phase === 'thrown' ? i / 60 : 0, yaw: 2.9, extra: { calm: true } });
        actor.root.updateMatrixWorld(true);
        const now = [];
        actor.root.traverse((o) => o.name === 'face' && now.push(o.matrixWorld.elements[12], o.matrixWorld.elements[13], o.matrixWorld.elements[14]));
        assert.ok(now.every(Number.isFinite), `${kind} ${phase}`);
        assert.ok(Math.max(...now.map(abs)) < 3.4, `${kind} ${phase} leaves the hands`);
        if (last && i > 12) assert.ok(hypot(now[0] - last[0], now[1] - last[1], now[2] - last[2]) < 0.75, `${kind} ${phase} pops`);
        last = now;
      }
    }
  }
});

test('nobody lands a blow sooner than six tenths after the first sign', () => {
  for (const kind of ['boing', 'bonk', 'timber', 'saw', 'bomb', 'imp', 'achoo', 'blockade', 'thud', 'walker']) for (const tier of [1, 2, 3]) {
    const s = lab({ foes: [{ kind, x: 0, y: 0, z: -5, yaw: 0, tier, quick: 1.6 }] });
    const f = s.foes[0];
    let since = null;
    run(s, 12, () => NONE, () => {
      s.hero.hp = 6;
      if (f.phase === 'wind') since = since ?? s.time;
      else {
        if (f.phase === 'strike' && since !== null) assert.ok(s.time - since > 0.59, `${kind} tier ${tier}: ${(s.time - since).toFixed(2)}`);
        since = null;
      }
      return f.dead;
    });
  }
});

// Everything a gag sets, frozen at one moment.
function still(gag, t) {
  const list = [];
  const keep = (who) => (i, o) => list.push({ who: `${who} ${i}`, x: o.x, y: o.y, z: o.z, yaw: o.yaw, spin: o.spin || 0, roll: o.roll || 0 });
  gag.play(t, keep('foe'), keep('hum'), () => {});
  return list;
}

test('no gag jumps, not even where it starts again', () => {
  for (const [name, gag] of Object.entries({ ...GAGS, ...SKITS })) {
    const dt = 1 / 120;
    let last = still(gag, gag.time - dt);
    for (let t = 0; t < gag.time; t += dt) {
      const now = still(gag, t);
      assert.equal(now.length, gag.foes.length + (gag.hums || 0), name);
      now.forEach((o, i) => {
        const p = last[i];
        // Out of sight, under the floor or over the edge, anything goes.
        if (min(o.y, p.y) < -1.2) return;
        const d = hypot(o.x - p.x, o.y - p.y, o.z - p.z);
        assert.ok(d < 0.3, `${name} ${t.toFixed(2)} ${o.who} jumps ${d.toFixed(2)}`);
        const turn = abs(Math.atan2(Math.sin(o.yaw - p.yaw), Math.cos(o.yaw - p.yaw)));
        assert.ok(turn < 0.35, `${name} ${t.toFixed(2)} ${o.who} snaps ${turn.toFixed(2)}`);
      });
      last = now;
    }
    for (const [at, , i] of gag.cues) assert.ok(at < gag.time && i < Math.max(gag.foes.length, gag.hums || 0), `${name} cue ${at}`);
  }
});

test('the hands have what they are holding', () => {
  const hum = (gag, t) => still(gag, t).find((o) => o.who === 'hum 0');
  for (const t of [0.1, 1.2, 2.6, 3.4]) {
    const o = hum(GAGS.tea, t);
    assert.ok(abs(o.y - HOLD.achoo.toss[1]) < 0.4, `tea ${t}`);
  }
  assert.ok(abs(hum(GAGS.keepaway, 1.5).y - HOLD.boing.toss[1]) < 0.1);
  assert.ok(DIP.blockade < HOLD.blockade.tease[1]);
});

test('a skit is only a clock and its noises', () => {
  const s = lab({ things: Object.keys(SKITS).map((name, i) => ({ kind: 'skit', name, x: i * 9, y: 4, z: -14 })) });
  const events = run(s, 14);
  assert.equal(s.foes.length, 0);
  assert.equal(events.filter((e) => e.type === 'gag' && e.kind === 'knock' && e.who === 'boing').length, 4 + 3);
  assert.equal(named(events, 'ko').length, 0);
});

test('Practice has two tips for everybody, short enough for a sign', () => {
  for (const b of BULLIES) for (const tip of [b.line, b.more]) assert.ok(tip && tip.length < 36, b.kind);
});

// The same rule for whoever is not in front of him. Pip waits there until the
// bully announces, then is beside, behind or anywhere else around him.
test('nobody is hit within six tenths, wherever he stands when it starts', () => {
  const kinds = ['boing', 'bonk', 'timber', 'saw', 'bomb', 'imp', 'achoo', 'blockade', 'thud', 'walker', 'oi', 'yoink', 'conk'];
  for (const kind of kinds) for (const tier of [1, 2, 3]) for (const round of kind === 'walker' ? [0, 1, 2, 3] : [0]) {
    let heard = 0;
    for (let way = 0; way < 8; way++) for (const far of [1.2, 2, 2.7, 4]) {
      // The press only comes down unasked when it keeps a beat.
      const beat = kind === 'thud' ? { cycle: 3 } : {};
      const s = lab({ foes: [{ kind, x: 0, y: 0, z: -3, yaw: 0, tier, sight: 14, ...beat }] });
      const [f] = s.foes;
      const h = s.hero;
      let spot = { x: 0, z: 0 };
      let since = null;
      let hit = null;
      for (let i = 0; i < 9 * 120 && hit === null && !f.dead; i++) {
        f.round = round;
        Object.assign(h, { hp: 6, inv: 0 });
        if (h.state === 'ground' || h.state === 'air') Object.assign(h, spot);
        s.tick(NONE);
        const said = f.phase === 'wind' || (kind === 'bomb' && s.events.some((e) => e.type === 'fuse'));
        s.events.length = 0;
        if (said && since === null) {
          since = s.time;
          heard++;
          const yaw = f.yaw + way * PI / 4;
          spot = { x: f.x + sin(yaw) * far, z: f.z + cos(yaw) * far };
          Object.assign(h, spot);
        }
        if (since !== null && h.state === 'hurt') hit = s.time - since;
      }
      assert.ok(hit === null || hit > 0.59, `${kind} tier ${tier} round ${round}, ${far} m at ${way}/8: ${hit?.toFixed(2)}`);
    }
    assert.equal(heard, 32, `${kind} tier ${tier} did not announce`);
  }
});

test('every disc of the Walker is red only where it will land', () => {
  const s = lab({ foes: [{ kind: 'walker', x: 0, y: 0, z: -4, yaw: 0 }] });
  const [f] = s.foes;
  const red = [];
  const stamps = [];
  for (let i = 0; i < 6 * 120 && stamps.length < 4; i++) {
    s.hero.hp = 6;
    // Pip runs round him the whole time, so he wants to keep turning.
    if (f.phase === 'wind') Object.assign(s.hero, { x: f.x + sin(f.yaw + 1.6) * 5, z: f.z + cos(f.yaw + 1.6) * 5 });
    s.tick(NONE);
    for (const e of s.events) if (e.type === 'slam') stamps.push(e);
    s.events.length = 0;
    let next = f.step;
    f.marks({ disc: (x, _y, z, _r, o) => { if (o.locked) red[next] ??= { x, z }; next++; } });
  }
  assert.equal(stamps.length, 4);
  stamps.forEach((e, i) => assert.ok(hypot(e.x - red[i].x, e.z - red[i].z) < 0.05, `disc ${i} moved ${hypot(e.x - red[i].x, e.z - red[i].z).toFixed(2)} m`));
});
