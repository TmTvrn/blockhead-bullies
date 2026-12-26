// node play/deep.mjs [beginning of a name] [SHOW=1]     the hidden paths, the two bosses and the bullies' manners, played in node. Every test starts on a fresh level
// and the last one goes on after L.reset(). A test is a little script: async-like steps on a hand that presses the real buttons.
import course from '../parts/index.js';
import { makeLevel } from '../sim/world.js';
import { floorAt } from '../../../game/src/game/course/solids.js';
import { PIT, HOLE, BUBBLE } from '../parts/drain/play.js';
import { saw, punchy, cobra, slinger, helper } from '../foes/index.js';
const { hypot, atan2, abs, sin, cos, PI, min, max } = Math,
  SHOW = !!process.env.SHOW,
  only = process.argv[2];
let bad = 0;
export function hand(L) {
  const want = { x: 0, z: 0 },
    un = {};
  let upAt = 0;
  const H = {
    L,
    t: 0,
    want,
    fair: 0,
    slip(G) {
      if (!H.fair) return false;
      if (H.sp !== G.phase) {
        H.sp = G.phase;
        H.no = Math.random() < H.fair;
      }
      return H.no && (G.phase === 'wind' || G.phase === 'strike');
    },
    heal(n = 6) {
      if (!H.fair) H.h.hp = max(H.h.hp, n);
    },
    get h() {
      return L.s.hero;
    },
    step(n = 1) {
      for (let i = 0; i < n; i++) {
        if (upAt && H.t > upAt) {
          L.release.jump();
          L.release.hands();
          upAt = 0;
        }
        H.t += 1 / 60;
        L.tick(1 / 60, want);
        const h = H.h;
        if (![h.x, h.y, h.z].every(Number.isFinite)) throw new Error('not a number');
      }
    },
    push(x, z, m = 1) {
      const h = H.h,
        d = hypot(x - h.x, z - h.z) || 1;
      want.x = ((x - h.x) / d) * min(m, d * 1.8);
      want.z = ((z - h.z) / d) * min(m, d * 1.8);
      return d;
    },
    stop() {
      want.x = want.z = 0;
    },
    jump(t = 0.4) {
      L.press.jump();
      upAt = H.t + t;
    },
    hands(x, z) {
      const h = H.h;
      if (x !== undefined) h.yaw = atan2(x - h.x, z - h.z);
      L.press.hands();
      upAt = H.t + 0.05;
    },
    clap() {
      L.press.clap();
    },
    until(f, sec = 10, each, what = f.toString().slice(0, 70)) {
      const end = H.t + sec;
      while (!f()) {
        if (H.t > end) throw new Error(`waited ${sec} s for ${what} | ${where(L)}`);
        each?.();
        H.step();
      }
    },
    go(x, z, o = {}) {
      H.until(
        () => hypot(x - H.h.x, z - H.h.z) < (o.near ?? 0.4),
        o.sec ?? 8,
        () => {
          H.push(x, z);
          o.each?.();
        },
        `go ${x},${z}`,
      );
      H.stop();
    },
    wait(sec, each) {
      const e = H.t + sec;
      while (H.t < e) {
        each?.();
        H.step();
      }
    },
    leap(x, z, o = {}) {
      const y0 = H.h.y;
      let up = 0;
      H.until(
        () =>
          H.h.state === 'ground' &&
          (up > 0 ? H.t - up > 0.25 : !o.now && hypot(x - H.h.x, z - H.h.z) < 0.5) &&
          hypot(x - H.h.x, z - H.h.z) < (o.near ?? 2.4),
        o.sec ?? 6,
        () => {
          const h = H.h,
            d = H.push(x, z);
          if (!up && h.state === 'ground') {
            const f = floorAt(L.solids, h.x + want.x * 0.6, h.z + want.z * 0.6, h.y, 0.1, 0.38, un)?.y ?? -99;
            if (f < h.y - 0.5 || o.now) {
              H.jump(0.45);
              up = H.t;
            }
          } else if (up && h.state === 'air' && !h.spent && h.vy < 1 && (o.double || d > 4)) H.jump(0.4);
          else if (up && h.state === 'ground' && H.t - up > 0.3) up = 0;
        },
        `leap ${x},${z}`,
      );
      H.stop();
      void y0;
    },
    put(x, y, z, yaw = 0) {
      Object.assign(H.h, { x, y, z, yaw, vx: 0, vy: 0, vz: 0, state: 'ground', floor: null, hp: 6 });
      L.camera.find(H.h);
      H.step(2);
    },
  };
  return H;
}
const where = (L) => {
  const h = L.s.hero;
  return `at ${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)} ${h.state} hp ${h.hp} time ${L.time.toFixed(1)}`;
};
const ok = (c, what) => {
  if (!c) throw new Error('not so: ' + what);
};
export const TEST = {
  // ---------------------------------------------------------------- the drain
  descend(H) {
    const { L } = H;
    {
      const P = L.foes.find((f) => f.id === 'punchy3');
      if (P) P.dead = P.away = true;
    }
    H.put(48.4, 43, -84.5, PI);
    H.go(48.2, -86.6);
    H.leap(HOLE.x - 1.6, HOLE.z + 2.4, { near: 2.6 });
    const B = L.sponges.find((s) => s.partId === 'drain');
    H.until(
      () => L.flags.drainOpen,
      40,
      () => {
        const h = H.h,
          d = hypot(B.x - h.x, B.z - h.z);
        if (d > 3) H.push(B.x, B.z);
        else H.stop();
        if (B.w > 0.6 && H.t % 0.5 < 1 / 60 && h.state === 'ground') H.hands(B.x, B.z);
      },
      'the grate',
    );
    H.until(
      () => H.h.y < 30,
      6,
      () => H.push(HOLE.x, HOLE.z),
      'the fall',
    );
    H.until(
      () => H.h.state === 'ground' && H.h.y < 18,
      8,
      () => H.push(HOLE.x + 3, HOLE.z - 0.5),
      'the bottom',
    );
  },
  bubble(H) {
    const { L } = H,
      P = L.foes.find((f) => f.id === 'punchy3');
    if (P) P.dead = P.away = true;
    const b = BUBBLE[0];
    H.until(
      () => hypot(H.h.x - b[0], H.h.z - b[2]) < 0.35 && H.h.y < 15,
      12,
      () => H.push(b[0], b[2]),
      'into the bubble',
    );
    H.stop();
    H.until(
      () => H.h.y > 42.9 && H.h.y < 43.2 && H.h.x > 50.8,
      30,
      () => {
        if (H.h.y < 16 && hypot(H.h.x - b[0], H.h.z - b[2]) > 0.35) H.push(b[0], b[2]);
        else H.stop();
      },
      'the ride up',
    );
    H.wait(0.4);
    H.go(51.6, -89.5);
    H.leap(50.5, -86, { near: 1.8 });
    ok(abs(H.h.y - 43) < 0.1, 'back on the main way');
  },
  // take a block and soak it under a tap
  soaked(H, i) {
    const { L } = H,
      V = L.things.find((t) => t.view === 'blocks'),
      B = V.list;
    let b = null;
    const T = V.taps[i],
      u = T.under;
    H.until(
      () => H.h.carry?.foe?.w > 0.95 || L.flags.guzzler,
      45,
      () => {
        const h = H.h;
        if (h.state === 'dead') return H.stop();
        if (!h.carry) {
          b = B.filter((q) => q.mode === 'loose' && q.y < PIT.y + 0.3).sort(
            (p, q) => hypot(p.x - h.x, p.z - h.z) - q.w * 3 - hypot(q.x - h.x, q.z - h.z) + p.w * -0 - 0,
          )[0];
          if (!b) return H.stop();
          const d = H.push(b.x, b.z);
          if (d < 1.7 && H.t % 0.25 < 1 / 60) H.hands(b.x, b.z);
        } else {
          const v = L.things.find((t) => t.view === 'pitvalve' && hypot(t.at.x - u.x, t.at.z - u.z) < 3);
          H.push(u.x, u.z);
          if (!T.on && hypot(v.at.x - h.x, v.at.z - h.z) < 3) {
            /* both hands full: throw it down, open, take it again */ H.stop();
            drop(H, v);
          }
        }
      },
      'a soaked sponge',
    );
  },
  burst(H) {
    const { L } = H,
      G = L.foes.find((f) => f.id === 'guzzler');
    let eaten = 0;
    H.go(48, -98.4, { near: 1 });
    H.until(() => G.awake, 6);
    H.wait(1.4);
    while (!G.beaten) {
      if (++eaten > 9) throw new Error('nine sponges and still there');
      H.heal(3);
      TEST.soaked(H, eaten % 2);
      aimAt(H, G, () => G.gapes && !(G.phase === 'strike' && G.p > 0.75));
      H.wait(2.4, () => dodge(H, G));
    }
    H.until(() => G.dead, 5);
    ok(L.flags.guzzler === 'burst', 'flag');
  },
  disarm(H) {
    const { L } = H,
      G = L.foes.find((f) => f.id === 'guzzler'),
      V = L.things.find((t) => t.view === 'blocks');
    H.go(48, -98.4, { near: 1 });
    H.until(() => G.awake, 6);
    H.wait(1.4);
    let n = 0;
    while (!G.over) {
      if (++n > 6) throw new Error('six dry ones and still armed');
      H.heal(3);
      H.until(
        () => H.h.carry,
        30,
        () => {
          const h = H.h,
            b = V.list
              .filter((q) => q.mode === 'loose' && q.w < 0.5 && q.y < PIT.y + 0.3)
              .sort((p, q) => hypot(p.x - h.x, p.z - h.z) - hypot(q.x - h.x, q.z - h.z))[0];
          if (!b) return dodge(H, G);
          const d = H.push(b.x, b.z);
          if (d < 1.7 && H.t % 0.25 < 1 / 60) H.hands(b.x, b.z);
        },
        'a dry sponge',
      );
      aimAt(H, G, () => G.gapes);
      if (G.phase !== 'stun') continue;
      for (const side of [-1, 1]) {
        const m = G.mounts.find((q) => Math.sign(q.at) === side);
        if (m.off) continue;
        const px = () => G.x + sin(G.yaw + side * 1.35) * 2.9,
          pz = () => G.z + cos(G.yaw + side * 1.35) * 2.9;
        const end = H.t + 2.6;
        while (H.t < end && !m.off && G.phase === 'stun') {
          if (hypot(px() - H.h.x, pz() - H.h.z) > 0.7) H.push(px(), pz());
          else {
            H.stop();
            if (H.t % 0.2 < 1 / 60) H.hands(G.x, G.z);
          }
          H.step();
        }
      }
      H.stop();
    }
    H.until(() => G.phase === 'surrender', 6);
    ok(L.flags.guzzler === 'friend', 'flag');
    const hp = H.h.hp;
    H.go(48, -96);
    H.wait(4);
    ok(G.extra.peek > 0.9, 'he peeks');
    H.go(48, -102.5);
    H.wait(0.8, () => H.t % 0.3 < 1 / 60 && H.hands(G.x, G.z));
    ok(G.extra.peek < 0.3, 'and hides again');
    H.wait(4);
    ok(H.h.hp >= hp, 'he never attacks again');
  },
  // ---------------------------------------------------------------- the pump room
  enter(H) {
    const { L } = H,
      P = L.pools.find((p) => p.partId === 'p5' && p.wave);
    H.put(71, 55, -128, PI);
    H.until(() => P.phase === 'low' && P.p < 0.25, 40, null, 'the lowest slime');
    H.leap(73.2, -139.6, { double: true, near: 1.6 });
    ok(H.h.y < 51.5, 'on the sill');
    H.go(77.5, -140);
    H.go(81.5, -140);
    ok(H.h.y > 50.5, 'inside');
  },
  shy(H) {
    const f = H.L.friends.find((q) => q.id === 'shy');
    H.go(83.6, -138.2);
    H.stop();
    H.wait(1);
    ok(!f.free, 'not at once');
    H.wait(6);
    ok(f.free, 'the little one comes out by itself');
  },
  locks(H) {
    const { L } = H,
      G = L.foes.find((f) => f.id === 'squeezer'),
      S = G.shields,
      set = (i, a) => {
        const o = S[i];
        let n = 0;
        while (o.a !== a) {
          if (++n > 9) throw new Error('shield does not turn');
          H.heal();
          H.until(
            () => hypot(H.h.x - o.x, H.h.z - o.z) < 1.7,
            8,
            () => H.push(o.x + (H.h.x > o.x ? 1.2 : -1.2), o.z + 0.9),
            'to the shield',
          );
          H.stop();
          const was = o.a;
          H.wait(0.25);
          H.hands(o.x, o.z);
          H.wait(0.35);
          if (o.a === was) H.wait(0.2);
        }
      };
    const bait = (x, z, n, or) =>
      H.until(
        () => G.stage >= n || G.over || or?.(),
        25,
        () => {
          H.heal();
          if (H.slip(G)) return H.push(G.x, G.z + 5);
          const hot = G.phase === 'strike' && G.touches(H.h, 1.3);
          H.push(hot ? x + 1.6 : x, z);
        },
        'lock ' + n,
      );
    H.go(88, -139);
    H.until(
      () => G.awake,
      6,
      () => H.push(88, -141),
    );
    set(0, 3);
    bait(99.6, -144.5, 1);
    set(3, 3);
    bait(84.2, -138.4, 2);
    H.wait(2.5);
    set(2, 1);
    for (let n = 0; n < 5 && !G.over; n++) {
      set(1, 3);
      const was = S[1].a;
      try {
        bait(84.2, -138.4, 3, () => S[1].a !== was && G.phase !== 'wind' && G.phase !== 'strike');
      } catch (e) {
        if (n > 3) throw e;
      }
    }
    ok(L.flags.press === 'off' && L.flags.squeezer === 'locks', 'press off');
    ok(G.over && !G.dead, 'he lives');
    H.wait(6);
    ok(L.friends.filter((f) => /^worker/.test(f.id) && f.free).length === 3, 'three workers');
  },
  punched(H, face) {
    const { L } = H,
      G = L.foes.find((f) => f.id === 'squeezer');
    H.go(88, -139);
    H.until(
      () => G.awake,
      6,
      () => H.push(90, -142),
    );
    H.until(
      () => G.beaten,
      120,
      () => {
        H.heal();
        const h = H.h,
          open = G.phase === 'vain' || G.phase === 'stun',
          d = hypot(G.x - h.x, G.z - h.z);
        if (!open) {
          const m = G.shields[1];
          if (m.a !== 0 && G.phase !== 'strike' && !(H.fair && G.p < 0.4)) {
            if (hypot(m.x - h.x, m.z - h.z) > 1.8) H.push(m.x + 0.8, m.z + 1.4);
            else {
              H.stop();
              if (H.t % 0.3 < 1 / 60) H.hands(m.x, m.z);
            }
            return;
          }
          if (H.slip(G)) return H.push(G.x, G.z + 4.2);
          H.push(94.1 + (abs(h.x - G.x) < 1.2 && G.phase !== 'idle' ? 0.5 : 0), G.z + 5);
          /* the middle lane is the one that comes back */ return;
        }
        if (d > 2.5) return H.push(G.x, G.z);
        H.stop();
        if (face) {
          if (h.state === 'ground' && H.t % 0.3 < 1 / 60) H.jump(0.45);
          if (h.y > G.y + 1.15 && H.t % 0.15 < 1 / 60) H.hands(G.x, G.z);
        } else if (H.t % 0.2 < 1 / 60) H.hands(G.x, G.z);
      },
      'the end of him',
    );
    H.stop();
    H.wait(1.3);
    ok(L.flags.press === 'off', 'press off');
    ok(L.flags.squeezer === (face ? 'burst' : 'friend'), 'how: ' + L.flags.squeezer);
    H.wait(7);
    ok(L.friends.filter((f) => /^worker/.test(f.id) && f.free).length === 3, 'three workers');
  },
  hatch(H) {
    const { L } = H;
    H.go(87.4, -141);
    H.go(86.2, -139.4);
    H.until(
      () => H.h.y > 56 && H.h.state === 'air',
      12,
      () => {
        const h = H.h;
        if (h.state === 'ground') {
          H.push(86, -137);
          if (hypot(h.x - 86, h.z + 137) < 2.2) H.jump(0.45);
        } else H.push(86, -137);
      },
      'off the sponge',
    );
    H.until(
      () => H.h.state === 'ground' && abs(H.h.y - 55) < 0.3,
      6,
      () => {
        const h = H.h;
        H.push(86, -128.6);
        if (h.state === 'air' && h.vy < 0 && !h.spent) H.jump(0.4);
      },
      'the ledge',
    );
    H.go(83.4, -128.4);
    H.wait(0.8);
    ok(L.flags.hatch, 'the hatch');
    H.go(80, -127, { near: 0.9 });
    ok(abs(H.h.y - 55) < 0.2, 'outside');
    H.go(72, -126.5, { sec: 6 });
  },
  low(H) {
    const { L } = H;
    H.go(90, -136);
    H.until(
      () => H.h.y < 49 && H.h.state === 'ground',
      6,
      () => H.push(90, -132),
    );
    H.go(102.6, -132);
    ok(L.friends.find((f) => f.id === 'moss').free, 'moss');
    H.until(
      () => H.h.y > 50.9 && H.h.state === 'ground',
      8,
      () => {
        H.push(101, -137);
        if (H.h.state === 'ground' && H.t % 0.5 < 1 / 60) H.jump(0.45);
        else if (H.h.state === 'air' && H.h.vy < 0 && !H.h.spent) H.jump(0.4);
      },
      'out of the channel',
    );
  },
};
function drop(H, v) {
  const { h } = H;
  if (h.carry) {
    h.yaw = atan2(h.x - v.at.x, h.z - v.at.z);
    H.want.x = sin(h.yaw) * 0.35;
    H.want.z = cos(h.yaw) * 0.35;
    H.step();
    H.L.press.hands();
    H.step(2);
    H.L.release.hands();
    H.stop();
    H.wait(0.7);
  }
  H.until(
    () => hypot(v.at.x - H.h.x, v.at.z - H.h.z) < 1.9,
    6,
    () => H.push(v.at.x, v.at.z),
  );
  H.stop();
  H.hands(v.at.x, v.at.z);
  H.wait(0.4);
}
function dodge(H, G) {
  const h = H.h;
  if (
    H.fair &&
    ((G.sin ??= {}),
    G.sin.p !== G.phase + G.turn_
      ? (G.sin = { p: G.phase + G.turn_, no: Math.random() < H.fair, at: H.t + Math.random() * 0.5 })
      : G.sin,
    G.sin.no || H.t < G.sin.at)
  )
    return H.stop();
  const b = G.extra.blobs?.find((q) => q.t < q.time && hypot(q.to.x - h.x, q.to.z - h.z) < 1.9);
  const w = H.L.waves.find((q) => abs(hypot(h.x - q.x, h.z - q.z) - q.r) < 1.6 && !q.hit);
  if (w && h.state === 'ground') H.jump(0.3);
  if (b) H.push(h.x * 2 - b.to.x + 0.1, h.z * 2 - b.to.z + 0.1);
  else if (hypot(h.x - 48, h.z + 95) > 1) H.push(48, -95);
  else H.stop();
}
function aimAt(H, G, when) {
  H.until(
    () => !H.h.carry || G.beaten,
    25,
    () => {
      const h = H.h,
        d = hypot(G.x - h.x, G.z - h.z);
      if (d > 7.6) H.push(G.x, G.z);
      else if (d < 5) H.push(h.x * 2 - G.x, h.z * 2 - G.z);
      else {
        H.stop();
        if (when() && H.t % 0.2 < 1 / 60) H.hands(G.x, G.z);
      }
    },
    'the throw',
  );
  H.stop();
  H.until(
    () => !H.L.s.shots.length,
    4,
    () =>
      SHOW &&
      H.t % 0.3 < 1 / 60 &&
      H.L.s.shots.forEach((o) =>
        console.log(
          o.kind,
          o.x.toFixed(1),
          o.y.toFixed(1),
          o.z.toFixed(1),
          o.vx.toFixed(1),
          o.vy.toFixed(1),
          o.vz.toFixed(1),
          o.dead,
          o.foe?.mode,
          o.age.toFixed(1),
          G.phase,
        ),
      ),
  );
  H.wait(0.05);
}
const bench = (make) => (k) => {
  k.part('b');
  k.deck([0, 10, 0], 40, 40);
  k.check('b', [0, 10, 8], k.N, 3);
  make(k);
};
const RUNS = {
  drain: (H) => {
    TEST.descend(H);
    TEST.bubble(H);
    TEST.descendAgain(H);
    TEST.burst(H);
    TEST.bubble(H);
  },
  drainFriend: (H) => {
    TEST.descend(H);
    TEST.disarm(H);
    TEST.bubble(H);
  },
  drainLeave: (H) => {
    const G = H.L.foes.find((f) => f.id === 'guzzler');
    TEST.descend(H);
    H.go(48, -98.4, { near: 1 });
    H.until(() => G.awake, 6);
    H.wait(3, () => dodge(H, G));
    TEST.bubble(H);
    H.wait(3);
    TEST.descendAgain(H);
    TEST.burst(H);
    TEST.bubble(H);
  },
  drainDie: (H) => {
    TEST.descend(H);
    H.h.hp = 0;
    H.h.state = 'dead';
    H.h.age = 0;
    H.L.emit('dead');
    H.wait(2);
    ok(H.h.y < 16 && H.h.hp > 3, 'back in the pit');
    TEST.bubble(H);
  },
  pump: (H) => {
    TEST.enter(H);
    TEST.shy(H);
    TEST.locks(H);
    TEST.low(H);
    TEST.hatch(H);
    H.go(80, -127, { near: 0.9 });
    H.go(86, -128.6, { sec: 6 });
    ok(H.h.x > 84, 'in again by the hatch');
  },
  pumpFriend: (H) => {
    TEST.enter(H);
    TEST.punched(H, false);
    TEST.hatch(H);
  },
  pumpBurst: (H) => {
    TEST.enter(H);
    TEST.punched(H, true);
    TEST.hatch(H);
  },
  pumpSkip: (H) => {
    TEST.enter(H);
    TEST.hatch(H);
    TEST.enter(H);
    TEST.locks(H);
    TEST.hatch(H);
  },
  pumpDie: (H) => {
    TEST.enter(H);
    H.h.hp = 0;
    H.h.state = 'dead';
    H.h.age = 0;
    H.L.emit('dead');
    H.wait(2);
    ok(H.h.x > 79 && H.h.hp > 3, 'back at the door inside');
    TEST.hatch(H);
  },
};
TEST.descendAgain = (H) => {
  const P = H.L.foes.find((f) => f.id === 'punchy3');
  if (P) P.dead = P.away = true;
  /* somebody has been there before */ H.put(49, 43, -85, PI);
  H.go(48.6, -86.9);
  H.jump(0.3);
  H.until(
    () => H.h.y < 18 && H.h.state === 'ground',
    8,
    () => H.push(HOLE.x + (H.h.y < 30 ? 3 : 0), HOLE.z),
    'down again',
  );
};
// Somebody presses anything for a while; afterwards the way out must still work, whatever he has left behind.
const chaos = (H, sec, seed, mid, r) => {
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const end = H.t + sec;
  while (H.t < end) {
    const a = rnd() * 6.3,
      n = 10 + rnd() * 70,
      d = hypot(H.h.x - mid[0], H.h.z - mid[1]);
    H.want.x = d > r ? (mid[0] - H.h.x) / d : sin(a);
    H.want.z = d > r ? (mid[1] - H.h.z) / d : cos(a);
    const k = rnd();
    if (k < 0.3) H.jump(0.1 + rnd() * 0.5);
    else if (k < 0.7) H.hands();
    else if (k < 0.8) H.clap();
    H.step(n | 0);
  }
  H.stop();
  H.L.release.all();
};
for (let n = 1; n <= +(process.env.RUNS ?? 2); n++) {
  RUNS['chaosDrain' + n] = (H) => {
    TEST.descend(H);
    chaos(H, 60, n * 77, [48, -98], 9);
    H.until(() => H.h.state === 'ground', 9);
    TEST.bubble(H);
  };
  RUNS['chaosPump' + n] = (H) => {
    TEST.enter(H);
    chaos(H, 60, n * 91, [92, -144], 9);
    H.until(() => H.h.state === 'ground', 9);
    if (H.h.y < 50) {
      H.until(
        () => H.h.y > 50.9 && H.h.state === 'ground',
        12,
        () => {
          H.push(H.h.x, -139);
          if (H.h.state === 'ground' && H.t % 0.5 < 1 / 60) H.jump(0.45);
          else if (H.h.vy < 0 && !H.h.spent) H.jump(0.4);
        },
        'out of the channel',
      );
    }
    TEST.hatch(H);
  };
}

// The three ordinary ones on an empty floor: what a good player needs, and what a player who only stands there gets.
for (const [n, make] of Object.entries({ saw, punchy, cobra, slinger })) {
  RUNS[n] = {
    course: bench((k) => {
      const f = make(k, [0, 10, 0], { id: 'x', yaw: 0, sight: 12 });
      k.L.it = k.add(f);
    }),
    run(H) {
      const { L } = H;
      let first = 0;
      H.put(0, 10, 4, PI);
      L.on('wind', () => (first ||= H.t));
      let warned = 9;
      const on = L.on('hurt', () => (warned = min(warned, H.t - first)));
      H.until(() => L.hits > 0, 12, null, n + ' hits somebody who stands still');
      on();
      ok(warned >= 0.7, `warning ${warned.toFixed(2)} s`);
      H.wait(2);
      const f = L.it;
      let blows = 0;
      L.on('hit', (e) => e.foe === f && blows++);
      H.until(
        () => f.beaten,
        60,
        () => {
          H.h.hp = 6;
          const h = H.h,
            open = f.phase === 'recover' || f.phase === 'stun',
            d = hypot(f.x - h.x, f.z - h.z),
            side = f.phase === 'wind' || f.phase === 'strike';
          if (side) H.push(f.x + cos(f.yaw) * 3.4, f.z - sin(f.yaw) * 3.4);
          else if (d > (open ? 1.9 : 3.4)) H.push(f.x, f.z);
          else H.stop();
          if (open && d < 4.6 && H.t % 0.24 < 1 / 60) H.hands(f.x, f.z);
        },
        n + ' beaten',
      );
      H.stop();
      SHOW && console.log(`   ${n}: ${f.over ? 'disarmed' : 'burst'} after ${blows} blows, beads`, L.beads);
      H.wait(6);
      SHOW && console.log('   beads', L.beads);
      ok(f.over ? f.phase === 'surrender' && L.flags.survivors.x : f.dead, 'an end');
      ok(L.beads === f.pay, 'beads ' + L.beads);
      if (f.over) {
        const hp = H.h.hp;
        H.go(f.x, f.z + 2);
        for (let i = 0; i < 4; i++) {
          H.hands(f.x, f.z);
          H.wait(0.6);
        }
        ok(L.flags.incidents === 1, 'one incident, counted once');
        ok(H.h.hp === hp, 'harmless');
      }
    },
  };
}
// The bosses again without a single heart given, by somebody clumsy: he sleeps through every third warning, is up to half a second late with the others,
// and dies and comes back like everybody else. Printed: seconds, hearts lost, deaths, how it ended. 5 fights each.
for (const [n, f] of Object.entries({
  guzzlerBurst: (H) => {
    TEST.descend(H);
    H.t0 = H.t;
    TEST.burst(H);
  },
  guzzlerFriend: (H) => {
    TEST.descend(H);
    H.t0 = H.t;
    TEST.disarm(H);
  },
  squeezerLocks: (H) => {
    TEST.enter(H);
    H.t0 = H.t;
    TEST.locks(H);
  },
  squeezerFriend: (H) => {
    TEST.enter(H);
    H.t0 = H.t;
    TEST.punched(H, false);
  },
  squeezerBurst: (H) => {
    TEST.enter(H);
    H.t0 = H.t;
    TEST.punched(H, true);
  },
}))
  RUNS['fair-' + n] = {
    duel() {
      const out = [];
      let bad = 0;
      for (let i = 0; i < 5; i++) {
        const L = makeLevel(course),
          H = hand(L);
        let hits = 0,
          dead = 0;
        L.on('hurt', () => hits++);
        L.on('dead', () => dead++);
        H.fair = 0.33;
        let how = 'won';
        try {
          f(H);
        } catch (e) {
          bad++;
          how = e.message.slice(0, 90);
        }
        const G = L.foes.find((q) => q.id === (n[0] === 'g' ? 'guzzler' : 'squeezer'));
        out.push(
          `${(H.t - (H.t0 ?? 0)).toFixed(0)} s ${hits} hearts ${dead} deaths ${how === 'won' ? (G.over ? 'friend' : 'burst') : how}`,
        );
      }
      if (bad > 1) throw new Error(out.join(' | '));
      return out.join(' | ');
    },
  };
// The guardian of the press against somebody who only runs at him and hammers, five times a second, from four starting places. That must be the slow way.
RUNS['squeezer-masher'] = {
  duel() {
    const out = [];
    for (const [i, x] of [82, 84, 88, 96].entries())
      for (const beat of [0.18, 0.3]) {
        const L = makeLevel(course),
          H = hand(L),
          G = L.foes.find((q) => q.id === 'squeezer');
        let turns = 0,
          hits = 0,
          dead = 0,
          next = 0;
        H.put(x, 51, -140 + i * 0.7, PI / 2);
        L.on('turn', (e) => e.by === 'pip' && turns++);
        L.on('hurt', () => hits++);
        L.on('dead', () => dead++);
        while (!G.beaten && H.t < 100) {
          const d = H.push(G.x, G.z);
          if (d < 2.2) H.stop();
          if ((next -= 1 / 60) <= 0) {
            next = beat;
            H.hands();
          }
          H.step();
        }
        out.push([
          H.t,
          `${G.beaten ? H.t.toFixed(0) + ' s' : 'never'} ${turns} turns ${hits} hearts ${dead} deaths`,
          G.beaten,
        ]);
      }
    const say = out.map((o) => o[1]).join(' | ');
    ok(
      out.every((o) => o[0] > 30),
      'not under 30 s: ' + say,
    );
    return say;
  },
};
// The same four against people. `masher` stands in front of him and presses the fist button five times a second, never looks, never steps aside.
// `newcomer` steps out of the way two times in three, half a second late, and hits when he sees an opening. `robber` goes for the weapon with his
// ordinary fists. Nobody gets hearts back. Median of 9 fights is printed: seconds, hearts lost, how it ended.
const WHERE = { saw: [PI / 2, -PI / 2], punchy: [0], cobra: [PI / 3, -PI / 3], slinger: [PI / 2] };
const MAKE = { saw, punchy, cobra, slinger };
function duel(make, who, seed, kind) {
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296,
    L = makeLevel(
      bench((k) => {
        k.L.it = k.add(make(k, [0, 10, 0], { id: 'x', yaw: 0, sight: 12 }));
      }),
    ),
    H = hand(L),
    f = L.it;
  let was = '',
    react = 0,
    see = '',
    skip = false,
    beat = 0,
    lost = 0,
    dead = 0,
    first = 0;
  H.put(0, 10, 5 + rnd(), PI);
  H.step(1 + rnd() * 30);
  L.on('hurt', () => lost++);
  while (!f.beaten && H.t < 90) {
    const h = H.h;
    if (h.hp <= 0 || h.state === 'dead') {
      dead++;
      break;
    }
    if (f.phase !== was) {
      was = f.phase;
      react = who === 'masher' ? 0 : 0.2 + rnd() * 0.35;
      if (was === 'wind') skip = rnd() < 0.33;
    }
    if ((react -= 1 / 60) <= 0) see = f.phase;
    if (f.awake) first ||= H.t;
    const d = hypot(f.x - h.x, f.z - h.z),
      open = ['recover', 'stun', 'boast', 'laugh'].includes(see);
    let go = false;
    if (who === 'masher') {
      if (d > 2.4) H.push(f.x, f.z);
      else H.stop();
      go = d < 4.8;
    } else if ((see === 'wind' || see === 'strike') && !skip) {
      H.push(f.x + cos(f.yaw) * 3.8, f.z - sin(f.yaw) * 3.8);
    } else if (open) {
      let tx = f.x,
        tz = f.z;
      if (who === 'robber') {
        const m = f.mounts.find((q) => !q.off),
          a = f.yaw + (WHERE[kind][f.mounts.indexOf(m)] ?? 0);
        if (kind === 'punchy' && f.arm.dead === false) {
          tx = f.arm.x;
          tz = f.arm.z;
          const e = hypot(tx - h.x, tz - h.z);
          if (e > 1.8) H.push(tx, tz);
          else H.stop();
          if (e < 3.4) go = true;
        } else {
          tx += sin(a) * 2.3;
          tz += cos(a) * 2.3;
          if (hypot(tx - h.x, tz - h.z) > 0.5) {
            const over = abs(((atan2(h.x - f.x, h.z - f.z) - a + 9.4248) % 6.2832) - PI) > 1.4;
            if (over) {
              const b = atan2(h.x - f.x, h.z - f.z),
                w = ((a - b + 9.4248) % 6.2832) - PI,
                c = b + (w > 0 ? 0.6 : -0.6);
              H.push(f.x + sin(c) * 2.6, f.z + cos(c) * 2.6);
            } else H.push(tx, tz);
          } else {
            H.stop();
            go = true;
          }
        }
        if (go) {
          if ((beat -= 1 / 60) <= 0) {
            beat = 0.26;
            H.hands(kind === 'punchy' && !f.arm.dead ? f.arm.x : f.x, kind === 'punchy' && !f.arm.dead ? f.arm.z : f.z);
          }
        }
        H.step();
        continue;
      }
      if (d > 2.2) H.push(tx, tz);
      else H.stop();
      go = d < 4.2;
    } else {
      if (d > 4.2) H.push(f.x, f.z);
      else if (d < 3) H.push(h.x * 2 - f.x, h.z * 2 - f.z);
      else H.stop();
      go = who === 'newcomer' && rnd() < 0.02;
    }
    if (go && (beat -= 1 / 60) <= 0) {
      beat = who === 'masher' ? 0.2 : 0.3 + rnd() * 0.15;
      H.hands(f.x, f.z);
    }
    H.step();
  }
  return { sec: H.t - first, lost, dead, how: f.beaten ? (f.over ? 'friend' : 'burst') : dead ? 'dead' : 'never' };
}
for (const kind of Object.keys(MAKE))
  for (const who of ['masher', 'newcomer', 'robber'])
    RUNS[`${kind}-${who}`] = {
      duel() {
        const r = Array.from({ length: 9 }, (_, i) => duel(MAKE[kind], who, 31 + i * 97, kind)),
          mid = (l) => l.sort((a, b) => a - b)[4],
          won = r.filter((q) => q.how === 'friend' || q.how === 'burst'),
          sec = won.length
            ? mid(
                won.length === 9
                  ? won.map((q) => q.sec)
                  : [...won.map((q) => q.sec), ...Array(9 - won.length).fill(99)],
              )
            : 99,
          ends = {};
        for (const q of r) ends[q.how] = (ends[q.how] ?? 0) + 1;
        const say = `${sec.toFixed(1)} s (${min(...r.map((q) => q.sec)).toFixed(1)}..${max(...r.map((q) => q.sec)).toFixed(1)}), hearts lost ${mid(r.map((q) => q.lost))}, ${JSON.stringify(ends)}`;
        ok(min(...won.map((q) => q.sec), 99) > 5, 'nobody falls in five seconds: ' + say);
        if (who === 'newcomer') ok(sec > 7 && sec < 26 && won.length >= 7, 'ten to twenty seconds: ' + say);
        if (who === 'robber') ok((ends.friend ?? 0) >= 6, 'disarmed: ' + say);
        return say;
      },
    };
// Who makes Punchy box out over an edge sees him sail after his own glove.
RUNS.edge = {
  course: bench((k) => {
    k.L.it = k.add(punchy(k, [0, 10, -18.4], { id: 'x', yaw: PI, sight: 12 }));
  }),
  run(H) {
    const { L } = H,
      f = L.it;
    let how = '';
    H.put(0, 10, -19.5, 0);
    L.on('beaten', (e) => (how = e.how));
    H.until(
      () => how,
      60,
      () => {
        H.h.hp = 6;
        const out = f.phase === 'wind' || f.phase === 'strike';
        if (H.h.state === 'ground' || H.h.y > 9.5) H.push(out ? f.x - 2 : f.x, -19.55);
        if (H.h.y < 9) H.put(-1, 10, -19.3, 0);
      },
      'over the edge',
    );
    ok(how === 'lost', how);
    H.wait(2);
    ok(f.dead && L.beads >= f.pay, 'gone and paid');
  },
};
// Three seconds of peace for whoever has just come back, from every one of them, in the real level. After a death he is asleep again at home.
RUNS.peace = (H) => {
  const { L } = H;
  for (const id of ['saw2', 'punchy3', 'slinger4', 'cobra5'])
    for (const dead of [false, true]) {
      const f = L.foes.find((q) => q.id === id);
      H.put(f.home.x + 2.2, f.home.y, f.home.z + 2.2, PI);
      H.until(
        () => f.phase === 'wind' || f.phase === 'strike' || L.lift?.S.busy,
        20,
        () => H.push(f.x + cos(H.t) * 2.4, f.z + sin(H.t) * 2.4),
        id + ' attacks',
      );
      const hits = L.hits;
      if (dead) {
        H.h.hp = 0;
        H.h.state = 'dead';
        H.h.age = 9;
        H.step(2);
        ok(!f.awake && hypot(f.x - f.home.x, f.z - f.home.z) < 0.6, id + ' sleeps at home');
        H.put(f.home.x + 2.2, f.home.y, f.home.z + 2.2, PI);
        f.wake(L.s);
        f.peace = 3;
      } else L.emit('respawn');
      const was = L.hits;
      H.wait(2.9);
      ok(L.hits === was, id + ' leaves him alone');
      void hits;
    }
};
// Their own weapon against them: the slinger's sponge in his spoon, and the cobra's hood wrung out from above.
RUNS.stuffed = {
  course: bench((k) => {
    k.L.it = k.add(slinger(k, [0, 10, 0], { id: 'x', yaw: 0, sight: 12 }));
  }),
  run(H) {
    const { L } = H,
      f = L.it;
    H.put(0, 10, 6, PI);
    H.until(
      () => f.cube.on,
      20,
      () => {
        if (f.phase === 'strike' || (f.phase === 'wind' && f.p > 0.7)) H.push(f.x + cos(f.yaw) * 4, f.z + 6);
        else H.stop();
      },
      'a sponge that lies about',
    );
    const c = f.cube;
    H.until(
      () => H.h.carry,
      12,
      () => {
        H.heal();
        if (H.push(c.x, c.z) < 1.7 && H.t % 0.25 < 1 / 60) H.hands(c.x, c.z);
      },
      'the sponge in his hands',
    );
    H.until(
      () => f.mode === 'stuffed',
      12,
      () => {
        H.heal();
        H.push(f.x, f.z, 0.2);
        if (H.t % 0.3 < 1 / 60) H.hands(f.x, f.z);
      },
      'back into the spoon',
    );
    H.stop();
    ok(f.open && f.time > 4, 'wide open');
    H.wait(4.8);
    ok(f.mode !== 'stuffed', 'and out again');
  },
};
RUNS.hood = {
  course: bench((k) => {
    k.L.it = k.add(cobra(k, [0, 10, 0], { id: 'x', yaw: 0, sight: 12 }));
  }),
  run(H) {
    const { L } = H,
      f = L.it;
    H.put(0, 10, 3, PI);
    H.until(() => f.phase === 'wind', 12);
    const h = H.h;
    Object.assign(h, { x: f.x, z: f.z, y: f.y + 4.4, vx: 0, vz: 0, vy: 0, state: 'air', floor: null });
    H.until(() => f.phase === 'stun', 2, null, 'wrung out from above');
    H.wait(0.2);
    ok(h.vy > 0 || h.state === 'air', 'and up he goes');
  },
};
RUNS.feint = {
  course: bench((k) => {
    k.L.it = k.add(punchy(k, [0, 10, 0], { id: 'x', yaw: 0, sight: 12 }));
  }),
  run(H) {
    const { L } = H,
      seen = [];
    L.on('glove', () => seen.push('punch'));
    L.on('feint', () => seen.push('feint'));
    H.put(0, 10, 3, PI);
    H.until(
      () => seen.length > 4,
      60,
      () => {
        H.heal();
        H.push(0, 3);
      },
    );
    ok(
      seen.slice(0, 5).join() === 'punch,feint,punch,punch,feint' ||
        seen.slice(0, 5).join() === 'punch,feint,punch,feint,punch',
      seen.join(),
    );
  },
};
RUNS.helper = {
  course: bench((k) => {
    k.deck([0, 10, -60], 20, 60);
    k.L.it = k.add(punchy(k, [0, 10, 0], { id: 'x' }));
    k.L.he = k.add(helper(k, 'x', [0, 10, -70], { body: 'punchy' }));
  }),
  run(H) {
    const { L } = H;
    H.put(0, 10, 4, PI);
    ok(!L.he.here, 'not yet');
    L.it.disarm(L.s);
    H.wait(8);
    H.put(0, 10, -40, PI);
    H.wait(3);
    ok(L.it.dead && L.he.here && !L.he.unseen, 'he turned up');
  },
};
if (process.argv[1].endsWith('deep.mjs'))
  for (const [name, t] of Object.entries(RUNS)) {
    if (only && !name.startsWith(only)) continue;
    if (t.duel) {
      try {
        console.log(`ok     ${name}  ${t.duel()}`);
      } catch (e) {
        bad++;
        console.log(`WRONG  ${name}: ${e.message}`);
      }
      continue;
    }
    const L = makeLevel(t.course ?? course),
      H = hand(L),
      run = t.run ?? t;
    if (SHOW > 0 || SHOW)
      for (const n of [
        'gulp',
        'cough',
        'boing',
        'burp',
        'flop',
        'suck',
        'lock',
        'surrender',
        'soaked',
        'hurt',
        'fall',
        'restart',
        'dead',
        'respawn',
        'tap',
        'creak',
        'grate',
      ])
        L.on(n, (e) => console.log('     ', H.t.toFixed(1), n, e.n ?? '', e.kind ?? '', e.power ?? ''));
    try {
      run(H);
      const s = H.t;
      if (['drain', 'pump', 'punchy'].includes(name)) {
        L.release.all();
        L.reset();
        const G = hand(L);
        run(G);
        console.log(`ok     ${name}  ${s.toFixed(0)} s, falls ${L.falls}; again after reset ${G.t.toFixed(0)} s`);
      } else console.log(`ok     ${name}  ${s.toFixed(0)} s, hits ${L.hits}, falls ${L.falls}`);
    } catch (e) {
      bad++;
      console.log(`WRONG  ${name}: ${e.message}`);
      if (SHOW) console.log(where(L), e.stack.split('\n').slice(1, 6).join('\n'));
    }
  }
if (process.argv[1].endsWith('deep.mjs')) process.exit(bad ? 1 : 0);
