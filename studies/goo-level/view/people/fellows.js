// The little sponge fellows, each with a shape, a hat and a habit of his own.
// A fellow waits, peeks or bounces against his jar; hidden, he knocks on his glass now and then or squeaks like a rubber toy, and hops as he does, and a spark rises over his place.
// Freed he squeaks and jumps for joy, then the latest five run in the hero's own footsteps, the rest sit on the rim of the chute. On the way with him:
//   the newest rides on the hero's head for a while, and one of them again after every checkpoint · the last one is always late and falls on his nose
//   they do what he does: box when he boxes, clap when he claps, hold their heads when he is hurt, cheer when a bully is beaten
//   when he stands still they climb on each other beside him; when he walks on, the tower comes down        at the goal they are the crowd: they hop and clap
// The golden ones: with every 100th bead (four in all) a bead as big as he is falls down beside the hero, bounces, opens its eyes and has a party hat. It runs along like the others, and
// at the goal every golden one throws confetti, one after the other: more beads, more party. They exist only here and follow from L.beads alone, so nothing has to be saved.
// Nobody stands between him and the camera: whoever would, steps to his side, or ducks where there is no floor.
// Reads L.friends: { x y z yaw jar free t, captive, hop, away: true = not drawn }.   L.band = { x, z, yaw, y } may move the crowd at the goal.
// Gives gold: how many golden ones there are, looks(i) = { body, hat } of the friends of the level, then of the golden ones.
// group.js what they do together · moods.js what each of them does · places.js, trail.js where · fellow-shapes.js, fellow-body.js how they look
import * as T from 'three';
import { hash, rnd } from './chance.js';
import { CONE, GOLDEN } from './fellow-shapes.js';
import { makeFellowBodies } from './fellow-body.js';
import { GOLD, FOLLOW, makeGroup } from './group.js';
import { makeMoods, still } from './moods.js';
import { makePlaces } from './places.js';
import { makeTrail } from './trail.js';

const { min, hypot } = Math;

const makeGold = () =>
  Array.from({ length: GOLD }, (_, i) => ({
    id: 'gold' + i,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    free: false,
    away: true,
    jar: false,
    t: 0,
  }));

// Who he is follows from his name and his number. s: what is remembered of him from picture to picture
const lookOf = (f, i, golden) => {
  const h = hash(f.id);
  return {
    body: golden ? GOLDEN : (h + i) % 5,
    hat: golden ? CONE : (h * 3 + i * 2) % 7,
    habit: (i + h) % 6,
    seed: rnd(h) * 10,
    size: 0.92 + 0.22 * rnd(h + 3),
    s: { x: f.x, y: f.y, z: f.z, yaw: f.yaw, sq: 0, sv: 0, v: 0, back: 0, wasY: f.y, show: 1 },
  };
};

export function makeFellows(ctx) {
  const { L } = ctx,
    nf = L.friends.length,
    gold = makeGold(),
    n = nf + GOLD,
    who = (i) => (i < nf ? L.friends[i] : gold[i - nf]),
    looks = [...L.friends, ...gold].map((f, i) => lookOf(f, i, i >= nf)),
    order = [],
    folk = { nf, gold, who, looks, order },
    trail = makeTrail(L),
    places = makePlaces(ctx),
    group = makeGroup(ctx, folk, places),
    bodies = makeFellowBodies(ctx, nf, GOLD),
    top = new T.Vector3();
  const headTop = () => {
    const head = ctx.hero?.rig.nodes.head;
    if (!head) return null;
    head.updateWorldMatrix(true, false);
    return top.setFromMatrixPosition(head.matrixWorld);
  };
  const mood = makeMoods(ctx, { folk, group, trail, places, headTop });
  ctx.on('restart', () => {
    trail.count = 0;
    for (const l of looks) l.s.back = 0;
  });

  // The latest first; at the goal the golden ones behind the others.
  const later = (a, b) => (L.won ? (a >= nf) - (b >= nf) : 0) || (who(b).t ?? 0) - (who(a).t ?? 0);
  const sort = () => {
    order.length = 0;
    for (let i = 0; i < n; i++) if (who(i).free) order.push(i);
    order.sort(later);
  };
  // The pose of the one whose turn it is, see moods.js. Every field from the start: an object that is filled later is slow to read.
  const p = {
    i: 0,
    f: null,
    me: null,
    s: null,
    body: null,
    rank: 0,
    golden: false,
    age: 0,
    T: 0,
    late: false,
    near: 0,
    dt: 0,
    t: 0,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    size: 1,
    blink: 0,
    ...still,
  };
  function one(i, rank, dt, t) {
    const f = who(i),
      me = looks[i],
      { s } = me,
      cam = ctx.camera.position;
    if (f.away) return;
    p.i = i;
    p.f = f;
    p.me = me;
    p.s = s;
    p.body = bodies.shapes[me.body];
    p.rank = rank;
    p.golden = i >= nf;
    p.age = f.free ? t - (f.t ?? t) : 0;
    p.T = t + me.seed;
    p.late = rank > 0 && rank === min(FOLLOW, order.length) - 1;
    p.near = hypot(L.me.x - s.x, L.me.z - s.z);
    p.dt = dt;
    p.t = t;
    mood(p);
    if (s.show <= 0.01 || hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z) > 75) return;
    bodies.draw(p);
  }
  return {
    looks: (i) => looks[i],
    get gold() {
      return group.golds;
    },
    tick(dt, t) {
      trail.tick();
      group.tick(dt);
      group.high = 0;
      sort();
      bodies.begin();
      order.forEach((i, rank) => one(i, rank, dt, t));
      for (let i = 0; i < n; i++) if (!who(i).free) one(i, -1, dt, t);
      bodies.end();
    },
  };
}
