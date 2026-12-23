import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, makeActor } from '../../src/actors/cast.js';
import { ROSTER } from '../../src/game/foes/roster.js';
import { KO } from '../../src/core/math.js';

function faces(actor) {
  const list = [];
  actor.root.traverseVisible((m) => {
    if (m.name === 'face') list.push(m);
  });
  return list;
}
const contour = (panel) => panel.geometry.attributes.position.array.join();

test('Every bully in the game has a body', () => {
  assert.deepEqual(
    Object.keys(ROSTER).filter((kind) => !KINDS.includes(kind)),
    [],
  );
});

const ATTACK = ['wind', 'strike', 'recover'];
// What each of them really does. Whoever is not here fights the plain way:
//   phases  where his faces come from
//   blows   the kinds of blow he announces
//   ko      the two faces of a defeat. The Queen is never beaten, only upset.
//           A machine goes from glee to shock.
const ACTS = {
  boing: { blows: ['', 'sky'] },
  bonk: { blows: ['', 'sweep'] },
  timber: { blows: ['', 'kick'] },
  bomb: { blows: ['pop'] },
  imp: { blows: ['', 'drop'] },
  achoo: { blows: ['', 'fan'] },
  king: { phases: ['wind', 'punch', 'roar', 'leap', 'slam', 'spin', 'tug'], blows: ['lane', 'slam', 'spin'] },
  nut: { phases: ['laugh', 'panic', 'bicker', 'bonk'], blows: [] },
  bolt: { phases: ['laugh', 'panic', 'bicker', 'bonk'], blows: [] },
  crane: { phases: ['wind', 'strike', 'lift', 'stuck', 'free', 'stomp', 'roar', 'reel', 'haywire'], blows: [''] },
  airship: {
    phases: ['roar', 'wind', 'hang', 'hurt', 'haywire'],
    blows: [''],
    ko: [
      ['roar', 0.5],
      ['haywire', 0.9],
    ],
  },
  muncher: {
    phases: ['roar', 'walk', 'spit', 'edge', 'topple'],
    blows: [''],
    ko: [
      ['edge', 0.2],
      ['edge', 0.8],
    ],
  },
  queen: {
    phases: ['laugh', 'fan', 'point', 'scold', 'gasp', 'gone'],
    blows: [],
    ko: [
      ['gasp', 0.5],
      ['scold', 0.5],
    ],
  },
};
const DIE = [
  ['die', KO.split - 0.001],
  ['die', KO.split],
];

// Nut and Bolt drive the machines, so there they are allowed to be themselves.
const MACHINES = ['crane', 'airship', 'muncher'];

test('Every idle face has its own cut', () => {
  const signatures = new Set(),
    crew = new Set();
  for (const kind of ['nut', 'bolt']) {
    const actor = makeActor(kind),
      [panel] = faces(actor);
    for (const phase of ['idle', ...ACTS[kind].phases]) {
      actor.pose({ phase, p: 0.5 });
      crew.add(contour(panel));
    }
  }
  for (const kind of KINDS) {
    const list = faces(makeActor(kind));
    assert.ok(list.length >= 1, kind);
    for (const panel of list) {
      assert.ok(panel.material.isMeshBasicMaterial, kind);
      if (MACHINES.includes(kind) && crew.has(contour(panel))) continue;
      assert.ok(!signatures.has(contour(panel)), kind);
      signatures.add(contour(panel));
    }
  }
});

function stance(actor) {
  const list = [];
  actor.root.updateMatrixWorld(true);
  actor.root.traverse((o) => {
    if (o !== actor.root) list.push(...o.matrixWorld.elements);
  });
  return list;
}
const apart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

test('Each actor has four faces for what he does and two for losing', () => {
  for (const kind of KINDS) {
    const { phases = ATTACK, blows = [''], ko = DIE } = ACTS[kind] || {},
      actor = makeActor(kind);
    for (const panel of faces(actor)) {
      const idle = panel.geometry,
        poses = new Set([contour(panel)]);
      for (const phase of phases)
        for (const mode of blows.length ? blows : ['']) {
          for (let i = 0; i < 20; i++) {
            actor.pose({ phase, p: i / 20, mode });
            poses.add(contour(panel));
          }
        }
      assert.ok(poses.size >= 4, `${kind} has ${poses.size} faces`);
      const [first, last] = ko.map(([phase, p]) => {
        actor.pose({ phase, p });
        return contour(panel);
      });
      assert.notEqual(first, last, kind);
      actor.pose();
      assert.equal(panel.geometry, idle, kind);
    }
  }
});

test('No announced blow looks like another, or like standing about', () => {
  for (const kind of KINDS) {
    const blows = (ACTS[kind]?.blows || ['']).map((mode) => ['wind', mode]);
    const seen = [['idle', ''], ...blows].map(([phase, mode]) => {
      const actor = makeActor(kind);
      for (let i = 1; i <= 30; i++) actor.pose({ time: i / 60, phase, p: (0.7 * i) / 30, mode });
      return [mode || phase, stance(actor)];
    });
    seen.forEach(([a, x], i) => seen.slice(i + 1).forEach(([b, y]) => assert.ok(apart(x, y) > 0.15, `${kind}: ${a} and ${b}`)));
  }
});

test('Closing the eyes leaves the King’s original teeth in place', () => {
  const actor = makeActor('king'),
    panel = faces(actor)[0];
  function mouth() {
    const pos = panel.geometry.attributes.position;
    const points = [];
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0) points.push(pos.getX(i), pos.getY(i));
    return points;
  }
  const idle = panel.geometry,
    teeth = mouth();
  for (let time = 0.1; time <= 3 && panel.geometry === idle; time += 0.04) actor.pose({ time });
  assert.notEqual(panel.geometry, idle);
  assert.deepEqual(mouth(), teeth);
  assert.equal(panel.scale.x, panel.scale.y);
});
