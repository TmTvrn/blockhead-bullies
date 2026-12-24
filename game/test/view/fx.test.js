import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as T from 'three';
import { CUES } from '../../src/audio/sounds/book.js';
import { makeCuts } from '../../src/view/fx/cuts.js';
import { makeFx } from '../../src/view/fx/fx.js';
import { LIMIT } from '../../src/view/fx/motes.js';
import * as bell from '../../src/view/props/bell.js';
import * as boxes from '../../src/view/props/boxes.js';
import * as drawer from '../../src/view/props/drawer.js';
import * as gate from '../../src/view/props/gate.js';
import * as grip from '../../src/view/props/grip.js';
import * as hazards from '../../src/view/props/hazards.js';
import * as marbles from '../../src/view/props/marbles.js';
import * as signs from '../../src/view/props/signs.js';
import * as spring from '../../src/view/props/spring.js';
import * as yarn from '../../src/view/props/yarn.js';
import { makeActor } from '../../src/actors/cast.js';
import { EMOTES, makeEmotes } from '../../src/view/fx/emotes.js';
import { drawEmblem, emblemGeometry } from '../../src/print/emblem.js';
import { Stage } from '../../src/game/stage.js';
import { buildPractice } from '../../src/modes/yard/course.js';

const names = `jump handup land skid step ledge hoist punch double mittBack hit clink clap catch bigmitts zip fling tug yank
slingPull slingGo throw hurt fall respawn dead checkpoint marble bigMarble yarn bounce swap crate crown win
notice wind lock strike slam wave timberFall thudSlam ah achoo cube sawRev sawGo sawStop edge flap fuse boom doorBash doorOff
ko bossKO roar bossPhase fistOff fistOut fistBack tugStart snap
shrug spin topple stun buckle rocket grab drawer wallBreak revive rope`.split(/\s+/);
const lens = () => {
  const c = new T.PerspectiveCamera();
  c.position.set(0, 9, 11);
  c.lookAt(0, 0, 0);
  c.updateMatrixWorld();
  return c;
};
const props = { ...bell, ...boxes, ...drawer, ...gate, ...grip, ...hazards, ...marbles, ...signs, ...spring, ...yarn };
const finite = (a) => a.every(Number.isFinite);

test('every contract event draws something finite and the pool holds its cap', () => {
  for (const reduce of [false, true]) {
    const scene = new T.Scene(),
      fx = makeFx(scene, { reduce }),
      camera = lens(),
      still = scene.children.length;
    for (const type of names) {
      if (type !== 'wind') assert.ok(fx.handles.includes(type), type);
      fx.event({ type, x: 1, y: 2, z: 3 });
      fx.event({ type, x: 1, y: 2, z: 3, power: 3, yaw: 0.4, groundY: 0 });
      fx.update(1 / 60, camera);
      assert.ok(fx.count <= LIMIT);
      if (reduce) assert.equal(fx.kick, 0);
      for (const m of scene.children) if (m.isInstancedMesh) assert.ok(finite(m.instanceMatrix.array.subarray(0, m.count * 16)), type);
    }
    // The winner is rained on for as long as he stands there. A new run ends it.
    for (let i = 0; i < 500; i++) fx.update(1 / 60, camera);
    assert.ok(fx.count > 0);
    fx.clear();
    for (const type of names) if (type !== 'win') fx.event({ type, x: 1, y: 2, z: 3 });
    fx.event({ type: 'nonsense', x: 0, y: 0, z: 0 });
    for (let i = 0; i < 500; i++) fx.update(1 / 60, camera);
    assert.equal(fx.count, 0);
    assert.equal(scene.children.length, still);
  }
});

test('no star hides Pip, whichever way the camera looks at him', () => {
  const cam = lens(),
    cuts = makeCuts(new T.Scene(), cam.matrixWorld),
    hero = { x: 0, y: 0, z: 0 };
  const deep = (o) =>
    o.pull
    - (hero.x - o.x) * cam.matrixWorld.elements[8]
    - (hero.y + 0.75 - o.y) * cam.matrixWorld.elements[9]
    - (hero.z - o.z) * cam.matrixWorld.elements[10];
  const own = cuts.cut('star', 0.2, 0.9, 0.4, 1.5, 1, 1),
    far = cuts.cut('star', 5, 0.9, 0.4, 1.5, 1, 1);
  const blow = cuts.cut('star', 0, 1, -1.5, 0.6, 1, 1);
  blow.pull = 1.2;
  cuts.begin(0.01, hero);
  assert.ok(deep(own) < -0.5, 'on him: behind him');
  assert.equal(far.pull, 0, 'elsewhere: left alone');
  assert.equal(blow.pull, 1.2, 'on a bully beyond him: in front of the bully');
  // Smoke and the fire of a bomb that went off beside him, not quite on him.
  const soot = cuts.cut('cloud', 0.6, 0.9, 0.5, 0.9, 1, 1),
    fire = cuts.cut('star', 2.2, 0.9, 0.4, 1.96, 1, 1),
    dust = cuts.cut('cloud', 0, 0.3, 0.3, 0.3, 1, 1);
  cuts.begin(0.01, hero);
  assert.ok(deep(soot) < -0.5, 'smoke on him: behind him');
  const e = cam.matrixWorld.elements,
    off = [soot.x - hero.x, soot.y - hero.y - 0.75, soot.z - hero.z];
  const across = Math.hypot(off[0] * e[0] + off[1] * e[1] + off[2] * e[2], off[0] * e[4] + off[1] * e[5] + off[2] * e[6]);
  assert.ok(across > 1, `and it has made way: ${across}`);
  assert.ok(deep(fire) < -0.5, 'the points of a great burst: behind him');
  assert.equal(dust.pull, 0, 'a puff at his heels stays');
  cam.position.set(9, 1, 0);
  cam.lookAt(0, 1, 0);
  cam.updateMatrixWorld();
  cuts.begin(0.01, hero);
  assert.ok(deep(own) < -0.5, 'still behind him after a cut');
});

test('the world goes dark behind a beaten boss, and not for those who asked for less', () => {
  const reach = (reduce) => {
    const scene = new T.Scene(),
      fx = makeFx(scene, { reduce }),
      cam = lens();
    fx.event({ type: 'bossKO', x: 0, y: 1.5, z: 0, groundY: 0, power: 2 });
    fx.update(1 / 60, cam);
    const { geometry: g } = scene.getObjectByName('Paper on the ground'),
      p = g.attributes.position;
    let far = 0;
    for (let i = 0; i < g.drawRange.count; i++) far = Math.max(far, Math.abs(p.getX(g.index.getX(i))));
    return far;
  };
  assert.ok(reach(false) > 25);
  assert.ok(reach(true) < 12);
});

test('ground marks stay finite and inside their buffers when a frame asks for too many', () => {
  const scene = new T.Scene(),
    fx = makeFx(scene);
  fx.update(0, lens());
  fx.begin(1 / 60);
  for (let i = 0; i < 120; i++) {
    fx.disc(i, 0, 0, 1.5, { p: i / 120 });
    fx.disc(i, 0, 0, 1.5, { locked: true });
    fx.disc(i, 0, 0, 1, { safe: true });
    fx.lane(i, 0, 0, 1, 6, 1.2, { p: 0.5 });
    fx.lane(i, 0, 0, 1, 6, 1.2, { locked: true });
    fx.wave(i, 0, 0, i * 0.1, { fade: i / 120 });
    fx.shadow(i, 0, 0, 0.5, 0.4);
    fx.landing(i, 0, 0, 0.4);
    fx.reticle(i, 1, 0, 0.4, { kind: 'grab', p: 0.5 });
    fx.reticle(i, 1, 0, 0.4, { kind: 'foe', p: 1 });
  }
  fx.end();
  for (const m of scene.children) {
    if (!m.isMesh || m.isInstancedMesh || !m.geometry.index) continue;
    const { position, color } = m.geometry.attributes,
      range = m.geometry.drawRange.count;
    assert.ok(range <= m.geometry.index.count);
    for (let i = 0; i < range; i++) assert.ok(m.geometry.index.array[i] < position.count);
    assert.ok(finite(position.array) && finite(color.array));
  }
});

test('a burst never outlives its bully, keeps his face and lands the head last', () => {
  const scene = new T.Scene(),
    fx = makeFx(scene),
    camera = lens();
  for (const [kind, boss, life] of [
    ['bonk', false, 1.1],
    ['king', true, 1.9],
  ]) {
    const actor = makeActor(kind),
      before = scene.children.length;
    actor.pose({ phase: 'die', p: 0.1, time: 1 });
    const b = fx.burst(actor.root, { x: 0, y: 0, z: 0, groundY: 0, yaw: 0, power: 1, boss });
    const head = b.parts.find((a) => a.head);
    assert.ok(head?.face, kind);
    assert.ok(b.parts.length > 4 && b.parts.length <= 14, kind + ' is made of ' + b.parts.length + ' blocks');
    assert.ok(b.parts.every((a) => a.head || a.land < head.land));
    let peak = 0;
    const start = head.y;
    for (let t = 0; t < life; t += 1 / 60) {
      fx.update(1 / 60, camera);
      peak = Math.max(peak, head.y);
    }
    assert.ok(peak > start + 0.5, kind + ' head pops up');
    assert.equal(scene.children.length, before);
  }
});

test('props build, share geometry and survive unset ages', () => {
  const makers = [
    ['makeSpring'],
    ['makeGrip', 'post'],
    ['makeGrip', 'hang'],
    ['makeGrip', 'float'],
    ['makeGate'],
    ['makeDrawer', 2, 1, 2],
    ['makeBell'],
    ['makeShooter'],
    ['makeYarn'],
    ['makeMallet', 2, 3],
    ['makeSawRail', 4],
    ['makeRailSaw'],
    ['makeCrate'],
    ['makeWall', 3, 3, 1],
    ['makeRocket'],
    ...'jump handup punch grab clap sling bounce'.split(' ').map((k) => ['makeSign', k]),
  ];
  for (const [name, ...args] of makers) {
    const a = props[name](...args),
      b = props[name](...args);
    for (const state of [
      undefined,
      { age: Infinity, rung: true, press: 0 },
      { age: 0.1, rung: true, press: 0.4, near: 1, held: true, pull: 1, x: 0, y: 1, z: 2, hit: 1 },
      { pull: 0 },
    ])
      for (let i = 0; i < 8; i++) a.update(state, i / 60, 1 / 60);
    a.root.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(a.root);
    assert.ok(finite([...box.min.toArray(), ...box.max.toArray()]), name);
    if (name !== 'makeGate')
      assert.equal(a.root.getObjectByProperty('isMesh', true).geometry, b.root.getObjectByProperty('isMesh', true).geometry, name);
  }
  const coil = props.makeSpring();
  coil.update({ press: 0, age: Infinity }, 0, 0);
  assert.ok(Math.abs(new T.Box3().setFromObject(coil.root).max.y - 0.55) < 0.02);
});

test('nothing in the valley happens silently or unseen', () => {
  const said = new Set();
  const dir = new URL('../../src/game/', import.meta.url);
  for (const file of readdirSync(dir, { recursive: true })) {
    if (!file.endsWith('.js')) continue;
    const text = readFileSync(new URL(file, dir), 'utf8');
    for (const [, name] of text.matchAll(/type: '([a-zA-Z]+)'/g)) said.add(name);
    for (const [, a, b] of text.matchAll(/type: [^,]*\? '([a-zA-Z]+)' : '([a-zA-Z]+)'/g)) said.add(a).add(b);
  }
  assert.ok(said.size > 60);
  const fx = makeFx(new T.Scene());
  // A title card, a crowd that moves by itself and a telegraph on the ground.
  const drawn = new Set([...fx.handles, 'act', 'crowd', 'wind']),
    heard = new Set([...Object.keys(CUES), 'act']);
  assert.deepEqual(
    [...said].filter((n) => !drawn.has(n)),
    [],
  );
  assert.deepEqual(
    [...said].filter((n) => !heard.has(n)),
    [],
  );
});

test('fists smear, flying bullies trail and a run at full flow leans in, from what the stage really holds', () => {
  const scene = new T.Scene(),
    fx = makeFx(scene),
    camera = lens();
  const paper = scene.children.find((m) => m.name === 'Paper in the air'),
    drawn = (stage, n = 40) => {
      for (let i = 0; i < n; i++) fx.update(1 / 60, camera, stage);
      return paper.geometry.drawRange.count;
    };
  const stage = new Stage(buildPractice('bonk'));
  assert.equal(typeof stage.flow, 'number');
  assert.equal(drawn(stage), 0);
  const run = { flow: 1, foes: [], mitts: [], hero: { vx: 9, vz: 0 } };
  assert.ok(drawn(run) > 0, 'speed lines');
  assert.equal(drawn({ ...run, flow: 0 }), 0);
  const fist = { phase: 'out', dist: 2, big: 0, x: 0, y: 1, z: 0, dx: 1, dy: 0, dz: 0 };
  assert.ok(drawn({ ...run, flow: 0, mitts: [fist] }) > 0, 'smear');
});

test('feelings follow whoever has them, one at a time, and end', () => {
  const scene = new T.Scene(),
    em = makeEmotes({ scene }),
    camera = lens(),
    layer = scene.children[0];
  const bonk = { kind: 'bonk', x: 0, y: 0, z: 0, h: 1.7 },
    boing = { kind: 'boing', x: 3, y: 0, z: 0, h: 1, emote: 'snore' },
    stage = { foes: [bonk, boing], hums: { list: [] } };
  const run = (t) => {
    for (let i = 0; i < t * 60; i++) em.frame(camera, stage, 0, 1 / 60);
  };
  for (const name of EMOTES) {
    em.show(bonk, name);
    run(0.2);
    assert.equal(em.active, 1, name);
    const { position, color } = layer.geometry.attributes;
    assert.ok(layer.geometry.drawRange.count > 0 && finite(position.array) && finite(color.array), name);
  }
  run(4);
  assert.equal(em.active, 0);
  em.event({ type: 'panic', kind: 'bonk', x: 0.2, y: 1.7, z: 0 }, stage);
  bonk.x = 5;
  run(0.1);
  assert.equal(em.active, 1);
  // One that is worn stays as long as he wants it.
  bonk.emote = 'sulk';
  run(6);
  assert.equal(em.active, 1);
  bonk.emote = null;
  run(1);
  assert.equal(em.active, 0);
  bonk.emote = 'sulk';
  run(0.2);
  bonk.dead = true;
  run(0.1);
  assert.equal(em.active, 0);
  // Freed and cheering in the same breath is still one Hum with one feeling.
  stage.hums.list.push({ kind: 'loo', x: 0, y: 0, z: 0, free: true });
  em.event({ type: 'humFree', kind: 'loo', x: 0, y: 1, z: 0 }, stage);
  em.event({ type: 'humCheer', kind: 'x', x: 0, y: 0, z: 0 }, stage);
  run(0.1);
  assert.equal(em.active, 1);
});

test('the emblem is the same on a flag, a button and a bell', () => {
  const g = emblemGeometry();
  assert.equal(emblemGeometry(), g);
  assert.ok(g.attributes.position.count < 400 && finite(g.attributes.position.array));
  g.computeBoundingBox();
  assert.ok(g.boundingBox.min.y < -1.4 && g.boundingBox.max.y < 1.01);
  let fills = 0;
  const quiet = () => {},
    ctx = new Proxy(
      {},
      {
        get: (o, k) =>
          k === 'fill'
            ? () => {
                fills++;
              }
            : (o[k] ?? quiet),
        set: (o, k, v) => {
          o[k] = v;
          return true;
        },
      },
    );
  drawEmblem(ctx, 0, 0, 20, { ring: 3 });
  assert.equal(fills, 4);
});
