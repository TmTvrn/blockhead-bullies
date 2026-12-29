// The drain, off part 3. A sponge on a grate, a tap above it, a warm light below. Wrung three times the grate gives way: down he goes,
// 29 metres, through a string of beads, onto something soft. A half dry pit, a lamp that swings in the dark, and somebody behind the lamp.
// The way back up is a bubble. It is there from the first moment and leaves him beside the hole he fell into.
//   L.flags.drainOpen, L.flags.guzzler = 'burst' | 'friend'
import { guzzler } from '../../foes/index.js';
import { looseBlocks, tickBlocks } from './blocks-play.js';
import { risingBubble } from './bubble-play.js';
import { duck } from './duck-play.js';
import { grateDeck } from './grate-play.js';
import { BUBBLE, HOLE, PIT } from './places.js';
import { pitTaps } from './taps-play.js';

export { BUBBLE, HOLE, PIT };

const { sin, cos, hypot, PI } = Math;
const { x: X, z: Z } = HOLE;
const P = PIT;

export default function (k) {
  k.part('drain', 'The drain');
  const openGrate = grateDeck(k);
  k.part('pit', 'The pit');
  const { moat, soft } = pitRoom(k);
  risingBubble(k, openGrate);
  const blocks = looseBlocks(k);
  const { taps, valves } = pitTaps(k);
  const boss = k.add(
    guzzler(k, [48, P.y, -106.4], {
      yaw: 0,
      id: 'guzzler',
      pit: { x: P.x, z: P.z, r: P.r, y: P.y },
      blocks: () => blocks,
    }),
  );
  tickBlocks(k, { blocks, taps, valves, soft, boss });
  // The stronger he gets, the thirstier: after the first meal nobody lets the tap run any more.
  k.on('gulp', (e) => {
    if (e.n === 1) taps[0].on = false;
  });
  duck(k);
  afterwards(k, taps, moat);
  wakeInside(k, boss);
}

// Floor, walls, the moat round the floor and the soft thing he lands on.
function pitRoom(k) {
  k.solid('hidden', [P.x, P.y, P.z], k.disc(P.floor, 36), 5);
  for (let i = 0; i < 20; i++) {
    const a = (i * 2 * PI) / 20;
    k.solid(
      'hidden',
      [P.x + sin(a) * (P.r + 0.6), P.top, P.z + cos(a) * (P.r + 0.6)],
      k.turned(k.rect(4.2, 1.2), a),
      24,
      { slick: true },
    );
  }
  const moat = k.pool({ x: P.x, z: P.z, r: P.r + 0.2, y: P.y - 0.55, deep: 6, over: 11, bare: true });
  const soft = k.sponge([X, P.y, Z], [1.9], { kind: 'bale', dry: 1.4, spring: 2.6, tint: 'old' });
  k.zone([P.x, P.y, P.z - 1], P.floor, { look: k.N, pitch: 0.4, dist: 14.5, lean: 0.22, lift: 0.6 });
  // On the way up and down one looks into the shaft, not past it.
  for (const [x, y, z, r, dist] of [
    [X, 27, Z, 3.4, 9],
    [X, 33, Z, 3.4, 7],
    [X, 38, Z, 3.4, 7],
    [52.5, 22, -93, 4, 9],
  ])
    k.zone([x, y, z], r, { look: k.N, pitch: 1.22, dist });
  return { moat, soft };
}

// When the one behind the lamp is done, the moat runs dry: beads and a lost friend on its bottom.
function afterwards(k, taps, moat) {
  k.friend('drop', [39.6, P.y, -94.4], { jar: true, yaw: 1 });
  const lost = k.friend('nap', [58.6, P.y - 2.4, -104.6], { yaw: -2 });
  lost.jar = true;
  k.solid('hidden', [P.x, P.y - 2.6, P.z], k.disc(P.r, 24), 2); // the bottom of the moat
  k.on('guzzler', () => {
    for (const t of taps) t.on = false;
    moat.to(P.y - 3.4, 4);
    k.L.later(3.6, () => {
      lost.jar = false;
    });
  });
  k.on('loaded', () => {
    if (!k.L.flags.guzzler) return;
    for (const t of taps) t.on = false;
    moat.to(P.y - 3.4, 0.01);
    lost.jar = false;
  });
  for (let i = 0; i < 9; i++) {
    const a = -2.4 + i * 0.6;
    k.gem(P.x + sin(a) * 11.4, P.y - 2.6, P.z + cos(a) * 11.4).moat = true;
  }
}

// Down for good in here: he wakes up in here, on the soft thing, and nobody has healed in the meantime.
function wakeInside(k, boss) {
  const { L } = k;
  const bed = { x: X + 3, y: P.y, z: Z + 1, yaw: PI };
  let inside = false;
  k.thing({
    at: { x: P.x, z: P.z },
    always: true,
    tick() {
      const h = L.s.hero;
      const o = h.safe;
      if (h.state !== 'fall' && h.state !== 'dead') inside = boss.inPit;
      // Into the moat costs a breath, not the way down.
      if (boss.inPit && h.state === 'ground' && (o.y > P.y + 6 || hypot(o.x - P.x, o.z - P.z) > P.floor))
        Object.assign(o, bed);
    },
  });
  k.on('restart', () => {
    if (!inside) return;
    inside = false;
    const h = L.s.hero;
    Object.assign(h, bed);
    Object.assign(h.safe, bed);
    L.camera.find(h);
  });
}
