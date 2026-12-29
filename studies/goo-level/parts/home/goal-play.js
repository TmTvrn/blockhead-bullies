// The goal: a round deck like the one he started from, beside it and lower, its door in the first picture already.
// Shut, green behind its window; the glass beside it shows how much slime there still is.
import { helper } from '../../foes/index.js';
import { soft } from './path.js';

const { sin, cos, PI, min, max, hypot, abs, atan2, floor } = Math;

const X = -13.4;
const Y = 28.6;
const Z = -2;
const TURN = 0.22;
const DOOR = { x: X + 0.1, y: Y, z: -5.2 };

// A place before the door: r metres in front of it, o to the side.
function front(r, o = 0) {
  return [DOOR.x + sin(TURN) * r + cos(TURN) * o, Y, DOOR.z + cos(TURN) * r - sin(TURN) * o];
}

// Here he stands for the last picture, in the middle before the open door.
export const [BAND_X, , BAND_Z] = front(1.9);

export function addGoal(k, home) {
  const { L } = k;
  L.band = { x: BAND_X, y: Y, z: BAND_Z, yaw: TURN };
  k.round([X, Y, Z], 5.9, { depth: 2, skin: 'toy', feet: [[0, 0, 2.4]], down: 14, medal: true });
  home.look = k.zone([X, Y, Z + 0.6], 5.4, { look: TURN + PI, pitch: 0.2, dist: 11.5, lift: 1.4 });
  home.wide = { ...home.look };
  const last = beads(k);
  frame(k);
  guzzlersDeck(k);
  const party = confetti(k);
  k.on('lookaround', () => {
    goal.show = false;
    Object.assign(home.look, home.wide);
  });
  const goal = k.thing({
    view: 'goal',
    at: { ...DOOR },
    yaw: TURN,
    always: true,
    open: 0,
    won: 0,
    knock: 0,
    full: 1,
    topper: 0,
    show: true,
    guest: party,
    tick(_, dt) {
      const h = L.s.hero;
      const d = hypot(h.x - BAND_X, h.z - BAND_Z);
      const near = L.flags.drained && d < 9 && abs(h.y - Y) < 5;
      this.knock = max(0, this.knock - dt);
      this.full = L.flags.drained ? max(0, this.full - dt / 5) : 1;
      if (near && !this.open) L.emit('door', { x: DOOR.x, y: Y + 1, z: DOOR.z });
      if (near || this.open) this.open = min(1, this.open + dt / 1.1);
      if (L.won) {
        this.won += dt;
        if (this.show) lastPicture(L, this, h, home, last, dt);
      } else if (this.open > 0.6 && d < 1.9 && abs(h.y - Y) < 2 && h.state === 'ground') L.win();
    },
    before() {
      this.target.dead = L.flags.drained;
    },
  });
  goal.target = k.target({
    x: DOOR.x,
    y: Y,
    z: DOOR.z + 0.2,
    r: 1.7,
    h: 4,
    kind: 'door',
    hit() {
      goal.knock = 1;
      L.emit('gong', { x: DOOR.x, y: Y + 2, z: DOOR.z });
      return 'clink';
    },
  });
}

// A ring he flies through, and five on the deck that are for the last picture.
function beads(k) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * PI;
    k.gem(-8.2 + cos(a) * 0.86, 35.2 + sin(a) * 1.4, 6.9 - cos(a) * 0.52);
  }
  return Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * 2 * PI + TURN;
    return k.gem(X + 2.6 * sin(a), Y, Z + 0.3 + 2.6 * cos(a));
  });
}

function frame(k) {
  const [x, , z] = front(-1.25);
  k.solid('hidden', [x, Y + 5, z], k.turned(k.rect(6.6, 2.4), TURN), 5, { slick: true });
  for (const o of [-4.1, 4.1]) {
    const [px, , pz] = front(0.5, o);
    k.solid('hidden', [px, Y + 4, pz], k.disc(0.5, 10), 4, { slick: true });
  }
}

// Whoever was spared down in the drain comes to see it, too: a deck of his own beside the door.
function guzzlersDeck(k) {
  const [x, , z] = front(-0.6, -8.6);
  k.round([x, Y + 0.4, z], 2.7, { depth: 1.4, skin: 'toy', feet: [[0, 0, 1.4]], down: 14 });
  k.ring([x, Y + 0.4, z], 1.5, 3);
  const guest = helper(k, 'guzzler', [x, Y + 0.4, z], { body: 'guzzler', stand: 'bomb', job: 'wave', yaw: TURN + 0.5 });
  k.add(guest).size = 1.5;
}

// Spared Slinger stands beside the last square and throws confetti out of his spoon.
function confetti(k) {
  const [x, , z] = front(3.5, -2.95);
  return k.add(
    helper(k, 'slinger4', [x, Y, z], {
      body: 'slinger',
      stand: 'bomb',
      job: 'wave',
      size: 0.85,
      yaw: TURN + 0.6,
      look: false,
    }),
  );
}

// He walks to the middle, turns round to us, the last beads fly to him, and the camera comes near. With both hidden bosses beaten it stays back: there is one gag more.
function lastPicture(L, goal, h, { look, wide }, last, dt) {
  const u = soft(goal.won / 1.6);
  const bead = last[floor((goal.won - 0.5) / 0.14)];
  if (bead && !bead.taken) {
    bead.taken = true;
    L.beads++;
    L.emit('gem', { x: bead.x, y: bead.y, z: bead.z, n: L.beads });
  }
  const both = L.flags.guzzler && L.flags.press === 'off';
  Object.assign(look, {
    dist: wide.dist + ((both ? 11.5 : 7.6) - wide.dist) * u,
    pitch: wide.pitch + (0.1 - wide.pitch) * u,
    lift: wide.lift + ((both ? 2.3 : 0.75) - wide.lift) * u,
    r: 99,
    x: h.x,
    y: h.y,
    z: h.z,
  });
  const g = min(1, dt * 5);
  h.x += (BAND_X - h.x) * g;
  h.z += (BAND_Z - h.z) * g;
  h.yaw += atan2(sin(TURN - h.yaw), cos(TURN - h.yaw)) * g;
  if (goal.won > 3 && !goal.topper && both) {
    goal.topper = 1e-3;
    L.emit('topper', { x: DOOR.x, y: Y + 5, z: DOOR.z });
  }
  if (goal.topper) goal.topper += dt;
}
