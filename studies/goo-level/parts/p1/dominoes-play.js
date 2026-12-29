// The first blow of the level: a full sponge beside a row of dominoes as big as he is. It squirts, the first one goes over, and they lie down one after the other: a bridge.
// A fist alone only makes them rock. Whoever wrings the sponge in any way (blow, jump on it) or lands on a domino sets them off. They never stand up again.
// Lying there they are a xylophone: every one he steps on dips and rings a tone higher, and a bead hops up from each as it lands. The brass bell at the end answers a fist: three beads, once.
const COUNT = 6;
const STEP = 1.88; // from one to the next
const TALL = 2.02;
const WIDE = 2.8;
const THICK = 0.34;
const FIRST = -2.2; // z of the first one
const FLOOR = 30;
const BEAD_RESTS = 31.06; // y of a bead that lies on a fallen domino
const LYING = Math.PI / 2 - 0.02; // how far over is flat

// A tile that stands: it rocks when hit, and falls when he stands on its edge.
function rock(L, row, tile, dt) {
  tile.v += (-tile.a * 60 - tile.v * 2.4) * dt;
  tile.a += tile.v * dt;
  if (L.s.hero.floor === tile.up) {
    row.push();
    row.tip(tile);
  }
}

function hopBead(tile, dt) {
  tile.gv -= 24 * dt;
  tile.gem.y += tile.gv * dt;
  if (tile.gem.y < BEAD_RESTS) {
    tile.gem.y = BEAD_RESTS;
    tile.gv = tile.gv < -1.5 ? tile.gv * -0.45 : 0;
  }
}

// A tile that lies: it gives under his boots and rings.
function dip(k, row, tile, i, dt) {
  const { L } = k;
  const on = L.s.hero.floor === tile.down;
  const before = tile.down.top;
  if (on && !tile.on) {
    tile.dv -= 1;
    if (row.done) L.emit('domino', { x: 0, y: 30.3, z: tile.z - 1, n: i, step: true });
  }
  tile.on = on;
  tile.dv += (((on ? -0.05 : 0) - tile.dip) * 190 - tile.dv * 9) * dt;
  tile.dip = Math.max(-0.12, tile.dip + tile.dv * dt);
  tile.down.top = FLOOR + tile.dip;
  k.moved(tile.down, 0, before, tile.down.z, dt);
}

function fall(L, row, tile, i, dt) {
  tile.v += (13 * Math.sin(tile.a) + 2) * dt;
  tile.a += tile.v * dt;
  const next = row.tiles[i + 1];
  if (next && !next.falls && TALL * Math.sin(tile.a) > STEP - 0.36) {
    next.falls = true;
    next.v = 1.5;
    next.up.on = false;
    next.down.on = true;
    L.emit('chime', { x: 0, y: 31.6, z: next.z, n: i });
  }
  if (tile.a <= LYING) return;
  tile.a = LYING;
  if (tile.v > 0.9) {
    tile.v *= -0.2;
    if (!tile.hit) {
      tile.hit = true;
      tile.gv = 7;
      L.emit('domino', { x: 0, y: 30.1, z: tile.z - 1, n: i });
    }
    return;
  }
  tile.v = 0;
  tile.rest = true;
  if (!next) {
    row.done = true;
    L.emit('gong', { x: 0, y: 31, z: tile.z - 2 });
  }
}

// Every tile is two solids: one while it stands (up), one when it lies (down).
const makeTile = (k, z) => ({
  z,
  a: 0, // how far over, and how fast
  v: 0,
  falls: false,
  rest: false,
  hit: false,
  on: false,
  dip: 0,
  dv: 0,
  gv: 0, // speed of its bead
  gem: null,
  up: k.solid('hidden', [0, FLOOR + TALL, z], k.rect(WIDE, THICK), TALL, { slick: true, move: true }),
  down: k.solid('hidden', [0, FLOOR, z - STEP / 2 - 0.02], k.rect(WIDE, STEP + 0.08), THICK, { on: false, move: true }),
});

function makeRow(k) {
  const { L } = k;
  const row = k.thing({
    view: 'dominoes',
    at: { x: 0, y: FLOOR, z: -8 },
    always: true,
    tiles: [],
    tall: TALL,
    wide: WIDE,
    thick: THICK,
    gone: false,
    done: false,
    before(_, dt) {
      this.target.dead = this.gone;
      this.tiles.forEach((tile, i) => {
        if (!tile.falls) {
          rock(L, this, tile, dt);
          return;
        }
        if (tile.gem && tile.hit && !tile.gem.taken) hopBead(tile, dt);
        if (tile.rest) dip(k, this, tile, i, dt);
        else fall(L, this, tile, i, dt);
      });
    },
    tip(tile) {
      if (tile.falls) return;
      tile.falls = true;
      tile.v = Math.max(tile.v, 1.1);
      tile.up.on = false;
      tile.down.on = true;
    },
    push() {
      if (this.gone) return;
      this.gone = true;
      this.tip(this.tiles[0]);
    },
    soak() {
      this.push();
    },
    x: 0,
    y: 31.7,
    z: FIRST,
  });
  for (let i = 0; i < COUNT; i++) row.tiles.push(makeTile(k, FIRST - i * STEP));
  row.target = k.target({
    x: 0,
    y: 30,
    z: FIRST,
    r: 1,
    h: 2,
    kind: 'domino',
    hit() {
      row.tiles.forEach((tile, i) =>
        L.later(0.045 * i, () => {
          if (!tile.falls) tile.v += 1.1 * 0.8 ** i;
        }),
      ); // the whole row shivers
      L.emit('chime', { x: 0, y: 31, z: FIRST, n: 0 });
      return 'clink';
    },
  });
  return row;
}

// The brass bell behind the last one, and the three beads it keeps.
function makeBell(k) {
  const { L } = k;
  const x = 2.68;
  const z = FIRST - (COUNT - 1) * STEP - 2.6;
  const stash = k.stash(3);
  const bell = k.thing({ at: { x, y: 30, z } });
  bell.target = k.target({
    x,
    y: 30.9,
    z,
    r: 0.5,
    h: 1.3,
    kind: 'bell',
    hit() {
      L.emit('gong', { x, y: 32, z });
      stash
        .splice(0)
        .forEach((bead, i) =>
          Object.assign(bead, { x: x - 1.1 - i * 0.75, y: 30.72, z: z - 0.6 - i * 0.5, wait: false }),
        );
    },
  });
}

// The row, and the sponge beside it that sets it off.
export function dominoes(k) {
  const row = makeRow(k);
  const sponge = k.sponge([2.7, 30, 0.2], [1.2], { dry: 1, full: 2.1, spring: 4.6, w: 1, aim: row });
  k.tap([2.7, 38.4, 0.2], sponge, { on: true, rate: 0.12, slow: true });
  row.tiles.forEach((tile, i) => (tile.gem = k.gem(0, FLOOR, FIRST - (i + 0.5) * STEP)));
  makeBell(k);
  return { row, sponge };
}
