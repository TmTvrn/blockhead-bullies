// Fights by itself with the stick and the buttons a player has.
//   const bot = makeBot(A, { way: 'friend' | 'burst', clumsy: 0..1, random });   A.tick(dt, bot.tick(dt))
// friend: takes his tools and leaves him in peace.   burst: goes for the face out of a jump; if he gives up first, three more on the face.
const { hypot, atan2, min, max } = Math,
  BUSY = new Set(['wind', 'strike']);
export function makeBot(A, { way = 'friend', clumsy = 0, random = Math.random } = {}) {
  const want = { x: 0, z: 0 },
    h = () => A.stage.hero,
    bot = { way, claps: 0, jumps: 0 };
  let t = 0,
    gap = 0,
    held = null,
    left = 0,
    side = 1,
    seen = null,
    plan = 'jump',
    late = 0,
    lead = 0.2,
    round = 0,
    c = {};
  const tap = (n, time = 0.06) => {
    if (gap > 0) return false;
    A.press[n]();
    held = n;
    left = time;
    gap = 0.13;
    if (n === 'clap') bot.claps++;
    if (n === 'jump') bot.jumps++;
    return true;
  };
  const go = (x, z, m = 1) => {
    const a = h(),
      d = hypot(x - a.x, z - a.z) || 1;
    want.x = ((x - a.x) / d) * m;
    want.z = ((z - a.z) / d) * m;
    return d;
  };
  const face = (f) => {
    const a = h();
    a.yaw = atan2(f.x - a.x, f.z - a.z);
  };
  // When the next of his blows lands, seconds from now.
  const next = (f) => {
    const a = f.attack;
    if (!a) return Infinity;
    const l = [...a.marks.map((m) => m[0]), ...a.hits].map((x) => x - f.ct).filter((x) => x > -0.05);
    return l.length ? min(...l) : f.phase === 'strike' ? 0 : Infinity;
  };
  bot.tick = (dt) => {
    t += dt;
    gap = max(0, gap - dt);
    want.x = want.z = 0;
    if (held && (left -= dt) <= 0) {
      A.release[held]?.();
      held = null;
    }
    const a = h();
    if (a.hp <= 0 || a.state === 'hurt' || a.state === 'dead') return want;
    const foes = A.foes
        .filter((f) => !f.dead && !f.waiting && !(f.ghost && way === 'friend'))
        .sort((p, q) => !!p.ghost - !!q.ghost || hypot(p.x - a.x, p.z - a.z) - hypot(q.x - a.x, q.z - a.z)),
      f = foes.find((x) => x.attack && BUSY.has(x.phase)) ?? foes[0];
    if (!f) return want;
    const dx = a.x - f.x,
      dz = a.z - f.z,
      d = hypot(dx, dz) || 1,
      ux = dx / d,
      uz = dz / d,
      edge = hypot(a.x, a.z) > A.ROOM - 2.2;
    if (f.attack && f.attack !== seen) {
      seen = f.attack;
      side = random() < 0.5 ? -1 : 1;
      const r = random();
      plan = r < 0.3 ? 'clap' : r < 0.75 ? 'side' : 'jump';
      late = clumsy * random() * 0.5;
      lead = 0.1 + random() * 0.5;
    }
    if (!f.attack) seen = null;
    if (f.attack && f.attack.rule.shots === undefined && BUSY.has(f.phase)) {
      const n = next(f),
        near = n < 0.75 - late;
      if (f.phase === 'wind' && !f.scratched && !near && d < 4.4 && a.state === 'ground') {
        face(f);
        tap('hands');
        return want;
      } // one while he winds up
      if (plan === 'clap') {
        face(f);
        if (n < lead && n > -0.1) tap('clap');
        return want;
      }
      if (near) {
        let x = uz * side,
          z = -ux * side;
        if (edge) {
          const k = hypot(a.x, a.z);
          if ((x * a.x + z * a.z) / k > 0.3) {
            side = -side;
            x = -x;
            z = -z;
          }
          x -= (a.x / k) * 0.6;
          z -= (a.z / k) * 0.6;
        }
        go(a.x + x + ux * 0.5, a.z + z + uz * 0.5);
        if (n < 0.2 && a.state === 'ground') tap('jump', 0.3);
        else if (a.state === 'air' && a.vy < 0 && plan === 'jump') tap('jump', 0.3);
      }
      return want;
    }
    if (f.attack && BUSY.has(f.phase)) {
      const s = A.shots.find((x) => x.owner === 'foe');
      if (s) {
        const l = hypot(s.x - a.x, s.z - a.z);
        face(s);
        if (plan === 'clap' ? l < 1.9 : false) tap('clap');
        else if (l < 4) go(a.x + uz * side, a.z - ux * side);
        if (plan !== 'clap' && l < 1.6 && a.state === 'ground') tap('jump', 0.3);
        return want;
      }
    }
    if (a.carry) {
      face(f);
      if (d < 8) tap('hands');
      else go(f.x, f.z);
      return want;
    }
    if (f.ghost && !f.fight.visible) return want;
    const open = f.open || f.ghost;
    if (!open && f.scratched) {
      if (d < f.r + 2.2) go(a.x + ux, a.z + uz, 0.7);
      return want;
    }
    const reach = f.r + 1.7;
    c = {};
    const R = f.fight.where('core', c),
      high = way === 'burst'; // near enough: fists
    if (f.ghost && high) {
      const e = f.body.me.joints[f.body.core.node].matrixWorld.elements,
        l = hypot(e[8], e[10]) || 1,
        px = c.x + (e[8] / l) * 2,
        pz = c.z + (e[10] / l) * 2;
      if (hypot(px - a.x, pz - a.z) > 0.9 && a.state === 'ground') {
        go(px, pz);
        return want;
      }
      face(c);
    }
    if (!high && open && d < reach + 0.6 && (f.spot.which < 0 || !f.spot.sure) && f.fight.left && round < 2.5) {
      round += dt;
      go(a.x + uz * side - ux * 0.2, a.z - ux * side - uz * 0.2);
      return want;
    }
    if (!open) round = 0; // walk round him to the brass
    if (d > reach + 0.5) go(f.x, f.z);
    else if (d < f.r + 0.7) go(a.x + ux, a.z + uz, 0.6);
    if (!high && f.fight.left && f.spot.on && f.spot.which < 0 && a.state === 'air') {
      if (a.vy < 1.5 && f.holds.length && f.brassHigh) tap('jump', 0.3);
      return want;
    } // the ring is on his face, that is not what a friend hits
    if (d < reach + 1.6) {
      face(high ? c : f.spot.on ? f.spot : f);
      if (high && c.y > 1.5) {
        if (a.state === 'ground') {
          tap('jump', 0.35);
          return want;
        }
        const y = a.y + 0.86;
        if (y > c.y - R * 0.7 && y < c.y + R * 0.7) {
          if (hypot(want.x, want.z) < 0.1) go(c.x, c.z, 0.05);
          tap('hands');
        } else if (a.vy < 1 && y < c.y) tap('jump', 0.3);
      } else {
        const j = f.holds.find((g) => !g.off);
        if (j && hypot(j.x - a.x, j.z - a.z) > 2.2) go(j.x, j.z, 0.5);
        if (a.state === 'ground' || f.spot.y + 0.5 - a.y < 1.4) {
          if (f.brassHigh && a.state === 'ground') tap('jump', 0.35);
          else if (f.spot.on && f.spot.sure === false && f.spot.y > 1.6) tap('jump', 0.3);
          else tap('hands');
        }
      }
    }
    return want;
  };
  return bot;
}
