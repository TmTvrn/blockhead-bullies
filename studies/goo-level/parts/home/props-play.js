// What lies on the chute: puddles that spin him round, beams that trip him, crates to run right through, and beads.
import { FORK, GAPS, JOIN, heightAt, metres, pathAt } from './path.js';

const { sin, cos, PI, min, atan2 } = Math;

export function layProps(k) {
  const lay = layer(k);
  firstRound(lay);
  secondRound(lay);
  goldenCrate(k, lay);
  stowaway(k);
  lay.put('beam', metres(15.6));
  lay.weave(metres(16.2), metres(18), 7, 1.6, 2);
  breathingRoom(lay);
  wringers(lay);
  toTheGoal(lay);
  return lay.props;
}

// Everything is laid at s metres along the path and o metres to the right of its middle.
function layer(k) {
  const props = [];
  const put = (kind, s, o = 0, more = {}) => {
    const p = pathAt(s, o);
    const y = heightAt(s, more.upper);
    const prop = { kind, s, o, x: p.x, y, z: p.z, yaw: atan2(p.dx, p.dz), gone: 9, ...more };
    props.push(prop);
    return prop;
  };
  const bead = (s, o = 0, upper = false, more = 0) => {
    const p = pathAt(s, o);
    k.gem(p.x, heightAt(s, upper) + more, p.z).late = true;
  };
  const weave = (from, to, n, wide, turns, upper) => {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      bead(from + (to - from) * u, wide * sin(u * turns * PI), upper);
    }
  };
  // Over a gap: they show how he flies.
  const arc = (g, n = 5, high = 1.5) => {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const p = pathAt(g[0] - 1 + (g[1] - g[0] + 2) * u);
      const ya = heightAt(g[0] - 0.1);
      const yb = heightAt(g[1] + 0.1);
      k.gem(p.x, ya + (yb - ya) * u + 4 * high * u * (1 - u) + 0.3, p.z).late = true;
    }
  };
  const crates = (s, list, upper) => {
    for (const o of list) {
      const c = put('crate', s, o, { upper, r: 0.72 });
      bead(s, o, upper);
      breakable(k, c, 0.75, 1.4);
    }
  };
  return { props, put, bead, weave, arc, crates };
}

function breakable(k, c, r, h) {
  const { L } = k;
  k.thing({
    at: c,
    target: k.target({
      x: c.x,
      y: c.y,
      z: c.z,
      r,
      h,
      kind: 'crate',
      hit() {
        smash(L, c);
      },
    }),
    before() {
      this.target.dead = !L.flags.chute || c.gone < 9;
    },
  });
}

export function smash(L, c) {
  if (c.gone < 9) return;
  c.gone = 0;
  L.emit('smash', { x: c.x, y: c.y + 0.7, z: c.z, yaw: c.yaw, prop: c });
  if (c.gold) {
    const h = L.s.hero;
    h.hp = min(h.max, h.hp + 2);
    L.emit('jackpot', { x: c.x, y: c.y + 1, z: c.z });
    L.emit('heal', {});
  }
}

// Once round: only how it feels and the first jump; then one puddle left, one right, a beam, a stack of crates.
function firstRound({ put, weave, arc, crates }) {
  weave(metres(1.4), metres(2.8), 6, 1.2, 1);
  weave(metres(3), metres(4.6), 6, 1.4, 1);
  arc(GAPS[0]);
  put('puddle', metres(6.4), -1.2, { w: 1.3, l: 3 });
  put('puddle', metres(7.1), 1.3, { w: 1.3, l: 3 });
  weave(metres(6.2), metres(7.3), 5, -1.2, 1);
  put('beam', metres(7.9));
  crates(metres(8.6), [-1.5, 0, 1.5]);
  crates(metres(8.6) + 3, [-0.75, 0.75]);
  weave(metres(9.1), metres(10.2), 6, 1.5, 2);
}

// Twice round: jump and stay on top, where the beads are, or drop and break things.
function secondRound({ put, weave, crates }) {
  weave(FORK + 9, JOIN - 3, 14, 1.5, 5, true);
  put('puddle', metres(12), 1.2, { w: 1.2, l: 2.6, upper: true });
  put('puddle', metres(13.2), -1.2, { w: 1.2, l: 2.6, upper: true });
  crates(metres(11.4), [-1.4, 1.4]);
  crates(metres(12.1), [0]);
  crates(metres(12.8), [-1.4, 0, 1.4]);
  crates(metres(13.6), [-1.5, 1.5]);
}

function goldenCrate(k, { put, bead }) {
  const s = metres(13.6);
  const gold = put('crate', s, 0, { r: 0.8, gold: true });
  for (let i = 0; i < 6; i++) bead(s + 0.45 * sin((i * PI) / 3), 0.45 * cos((i * PI) / 3), false, 0.1 * (i % 2));
  breakable(k, gold, 0.85, 1.6);
}

// He sits on the upper lane.
function stowaway(k) {
  const s = metres(12.7);
  const p = pathAt(s);
  const friend = k.friend('stowaway', [p.x, heightAt(s, true), p.z], { away: true, yaw: atan2(p.dx, p.dz) + PI });
  k.on('chute', () => {
    friend.away = false;
  });
}

function breathingRoom({ put, weave, arc, crates }) {
  put('puddle', metres(19), 0, { w: 1.3, l: 5 });
  weave(metres(20), metres(22), 8, 1.7, 3);
  put('beam', metres(22.8));
  put('puddle', metres(24), -1.2, { w: 1.4, l: 4 });
  crates(metres(25), [-1.5, 0, 1.5]);
  weave(metres(26.6), metres(28.6), 8, 0.6, 2);
  put('puddle', metres(29.6), 1.2, { w: 1.4, l: 3 });
  arc(GAPS[1]);
  put('beam', metres(33.2));
}

// Along the wringers: a slalom.
function wringers({ put, bead, arc, crates }) {
  for (let i = 0; i < 4; i++) {
    const s = metres(34.3 + i * 0.75);
    put('puddle', s, i % 2 ? 1.3 : -1.3, { w: 1.35, l: 3.2 });
    bead(s, i % 2 ? -1.4 : 1.4);
  }
  crates(metres(37.7), [-1.6, 0, 1.6]);
  crates(metres(38.4), [-0.8, 0.8]);
  arc(GAPS[2], 7, 2);
}

function toTheGoal({ put, weave, crates }) {
  weave(metres(41.4), metres(43.4), 9, 1.5, 3);
  put('beam', metres(42.4));
  crates(metres(43.8), [-1.5, 0, 1.5]);
  crates(metres(43.8) + 3, [-0.8, 0.8]);
  weave(metres(44.4), metres(45.4), 5, 1.2, 1);
}
