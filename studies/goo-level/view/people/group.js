// What the little ones do together: the tower beside a hero who stands still, the one who rides on his head, the golden ones,
// the calls of the hidden ones, the party at the goal. moods.js says what each of them looks like doing it.
import { rnd } from './chance.js';

const { min, hypot, abs, floor } = Math;
export const FOLLOW = 5; // so many run along
export const GOLD = 4; // so many golden ones there can be, one for every 100 beads

// folk: { nf: how many friends the level has, gold: the golden ones, who(i), looks: [...], order: who is free, the latest first }
export function makeGroup(ctx, folk, places) {
  const { L } = ctx,
    { nf, gold, who, looks, order } = folk,
    say = (...a) => ctx.sound?.play?.(...a);
  let quiet = 0, // how long he has been standing still
    told = false,
    rest = 0,
    wait = 0,
    spark = 1,
    nextCall = 2,
    won = 0,
    pat = 0,
    shot = 0;

  const g = {
    golds: 0,
    // the tower: seconds since they began to climb (-1: none), since it came down, where, how high
    stack: -1,
    tumble: 9,
    spot: null,
    high: 0,
    // who sits on his head, and how far he has jumped up there
    ride: -1,
    hop: 0,
    // seconds since the hero did this or that
    box: 9,
    clap: 9,
    fright: 9,
    cheer: 9,
    // who calls from his hiding place, who throws confetti, and since when
    caller: -1,
    called: 9,
    popper: -1,
    pops: 9,
    tick(dt) {
      grow(dt);
      const h = L.s.hero,
        still = h.state === 'ground' && L.me.speed < 0.3 && !h.floor?.move && !L.won && h.floor?.skin !== 'chute';
      quiet = still ? quiet + dt : 0;
      g.box += dt;
      g.clap += dt;
      g.fright += dt;
      g.cheer += dt;
      g.tumble += dt;
      const n = min(FOLLOW, order.length);
      if (g.stack < 0 && quiet > 3.2 && n > 1 && g.tumble > 1.5) {
        if (danger(h)) {
          quiet = 1;
          return;
        }
        climb();
      }
      if (g.stack >= 0) tower(dt, still, n);
      if (g.ride >= 0) carry(dt);
      sparkle(dt);
      call(dt);
      if (L.won && !L.show?.quiet) party(dt);
      else won = 0;
    },
  };

  const mount = (i, time) => {
    g.ride = i;
    rest = time;
    g.hop = 0;
  };
  ctx.on('punch', () => (g.box = 0));
  ctx.on('clap', () => (g.clap = 0));
  ctx.on('hurt', () => {
    g.fright = 0;
    if (g.ride >= 0) rest = min(rest, 0);
  });
  ctx.on('beaten', () => (g.cheer = 0));
  ctx.on('restart', () => {
    g.ride = -1;
    g.stack = -1;
    g.tumble = 9;
    quiet = 0;
  });
  ctx.on('fall', () => (g.ride = -1));
  ctx.on('friend', (e) => {
    const i = L.friends.findIndex((f) => f.id === e.id);
    if (i >= 0 && L.time > 0.1) L.later(2, () => mount(i, 14));
  });
  ctx.on('check', () => {
    if (L.time > 1 && order.length > 1 && g.ride < 0) mount(order[floor(rnd(L.time) * min(FOLLOW, order.length))], 9);
  });

  // Golden ones: as many as the beads allow. One at a time, and only while he stands on something, so that he sees it.
  function grow(dt) {
    const want = min(GOLD, floor(L.beads / 100));
    wait -= dt;
    if (want < g.golds) {
      g.golds = want;
      for (let i = want; i < GOLD; i++) {
        gold[i].free = false;
        gold[i].away = true;
      }
    }
    if (want === g.golds || wait > 0) return;
    const quick = !dt || L.time < 1, // he had them before: no show
      h = L.s.hero;
    if (!quick && !L.won && (h.state !== 'ground' || L.show)) return;
    const p = places.tower() ?? places.beside() ?? (quick ? L.me : null);
    if (!p) {
      wait = 0.4;
      return;
    }
    born(g.golds++, p, quick);
    if (!quick) wait = 1.2;
  }
  function born(k, p, quick) {
    const f = gold[k],
      i = nf + k,
      s = looks[i].s;
    f.free = true;
    f.away = false;
    f.t = quick ? L.time - 30 : L.time;
    s.x = f.x = p.x;
    s.y = f.y = s.wasY = p.y;
    s.z = f.z = p.z;
    s.show = 1;
    s.back = 0;
    s.sq = s.sv = 0;
    s.bang = false;
    if (quick) return;
    say('gold', undefined, 0, 0, 0.8);
    L.later(3.2, () => {
      if (f.free && g.ride < 0) mount(i, 12);
    });
  }

  const danger = (h) =>
    L.foes.some((f) => !f.dead && !f.over && !f.beaten && hypot(f.x - h.x, f.z - h.z) < 14 && abs(f.y - h.y) < 6);
  function climb() {
    g.spot = places.tower();
    if (!g.spot) {
      quiet = -4;
      return;
    }
    g.stack = 0;
    told = false;
    g.ride = -1;
    g.high = 0;
  }
  function tower(dt, still, n) {
    const h = L.s.hero,
      { spot } = g;
    g.stack += dt;
    if (!still || hypot(h.x - spot.x, h.z - spot.z) > 2.6) {
      g.stack = -1;
      g.tumble = 0;
      say('giggle', spot.x, spot.y + 1, spot.z, 0.5, 1.2);
    } else if (!told && g.stack > n * 0.42 + 0.5) {
      told = true;
      say('tada', spot.x, spot.y + 2, spot.z, 0.35);
      ctx.effects?.stars?.({ x: spot.x, y: spot.y + g.high, z: spot.z }, 8, 2, '#ffd45c', 0.24, 1);
    }
  }
  function carry(dt) {
    const h = L.s.hero;
    rest -= dt;
    g.hop = min(1, g.hop + dt * 2.6);
    if (rest > 0 && who(g.ride)?.free && !L.won && h.state !== 'fall' && h.state !== 'dead') return;
    if (looks[g.ride]) looks[g.ride].s.off = 0;
    g.ride = -1;
  }

  // Now and then a spark rises over the place of everybody who still waits.
  function sparkle(dt) {
    spark -= dt;
    if (spark >= 0) return;
    spark = ctx.calm ? 3.2 : 1.5;
    const h = L.s.hero;
    for (const f of L.friends) {
      if (f.free || f.away) continue;
      const d = hypot(f.x - h.x, f.y - h.y, f.z - h.z);
      if (d > 6 && d < 34) ctx.effects?.stars?.({ x: f.x, y: f.y + 1.5, z: f.z }, 2, 0.5, '#ffdf80', 0.34, 2.4);
    }
  }
  // The nearest hidden one within 26 m makes himself heard: knock, knock on the glass, or a short squeak. Not while there is a fight.
  function call(dt) {
    if (!L.won && (nextCall -= dt) < 0) {
      nextCall = 3.6;
      const i = ctx.sound?.now === 'boss' ? -1 : nearestHidden();
      if (i >= 0) {
        const f = L.friends[i];
        g.caller = i;
        g.called = 0;
        say(f.jar ? 'knock' : 'peep', f.x, f.y + 0.5, f.z, f.jar ? 0.55 : 0.9, 0.9 + 0.35 * rnd(i + 0.5));
      }
    }
    g.called += dt;
  }
  function nearestHidden() {
    const h = L.s.hero;
    let best = -1,
      reach = 26;
    L.friends.forEach((f, i) => {
      if (f.free || f.away || f.hop) return;
      const d = hypot(f.x - h.x, f.y - h.y, f.z - h.z);
      if (d >= reach) return;
      reach = d;
      best = i;
    });
    return best;
  }
  // They clap, thickly at first, and one golden one after the other throws confetti.
  function party(dt) {
    won += dt;
    pat -= dt;
    if (pat < 0) {
      pat = won < 9 ? 0.09 + 0.12 * rnd(won * 31) : 0.5;
      const s = looks[order[floor(rnd(won * 17) * order.length)] ?? 0].s;
      if (order.length) say('clap', s.x, s.y, s.z, 0.22, 1);
    }
    const c = floor(won / 1.6);
    if (g.golds && c !== shot && won > 1.6 && won < 40) {
      shot = c;
      g.popper = nf + (c % g.golds);
      g.pops = 0;
      const { s } = looks[g.popper];
      ctx.effects?.paper?.({ x: s.x, y: s.y + 1.2, z: s.z }, ctx.calm ? 8 : 26, 3.4, 7);
      say('pop', s.x, s.y, s.z, 0.7, 0.7);
    }
    g.pops += dt;
  }
  return g;
}
