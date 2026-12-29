// The noises themselves: real toys and tin, worked out sample by sample. No tones, no tunes, no humming, no voices.
// A thing that is struck rings in its own crooked partials (`strike`); a thing that rubs sticks and slips (`rub`); air and water are noise through a filter that moves (`air`), drops are bubbles that shrink (`drop`).
//   const B = bakery(44100); B.names; B.bake('tin', 0) -> { data: Float32Array, loop }     The same name and number give the same noise. Every noise leaves here equally loud for the ear (`LOUD`); how loud it is played stands in ear.js.
// Everything stands inside this one function, because it is sent to a worker as text.
export function bakery(RATE = 44100, TWEAK = 0) {
  const { sin, cos, exp, PI, max, min, abs, floor, sqrt, tanh } = Math,
    TAU = 2 * PI,
    LOUD = 0.16;
  let dice = 1;
  const rnd = () => {
    dice = (dice + 0x6d2b79f5) | 0;
    let t = Math.imul(dice ^ (dice >>> 15), 1 | dice);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const any = (a, b) => a + (b - a) * rnd(),
    white = () => rnd() * 2 - 1,
    near = (x, k = 0.06) => x * (1 + k * white()),
    make = (s) => new Float32Array(floor(s * RATE)),
    at = (t) => max(0, floor(t * RATE));

  // ---- struck. ms: how long the touch lasts; short = hard and bright. Partials: [hertz, loudness, seconds until it is gone].
  function strike(o, t, partials, { g = 1, ms = 0.6, rough = 0.5 } = {}) {
    const n0 = at(t),
      len = max(2, floor((ms / 1000) * RATE)),
      push = new Float32Array(len);
    for (let i = 0; i < len; i++) push[i] = sin((PI * (i + 0.5)) / len) * (1 - rough + rough * white());
    let sum = 0;
    for (const x of push) sum += abs(x);
    for (let i = 0; i < len; i++) push[i] /= sum;
    for (const [f, a, t60] of partials) {
      if (f > RATE * 0.45) continue;
      const r = exp(-6.9 / (t60 * RATE)),
        w = (TAU * f) / RATE,
        c = 2 * r * cos(w),
        rr = r * r,
        k = a * g * sin(w),
        end = min(o.length, n0 + floor(t60 * RATE * 1.15));
      let y1 = 0,
        y2 = 0;
      for (let i = n0; i < end; i++) {
        const j = i - n0,
          y = c * y1 - rr * y2 + (j < len ? push[j] * k : 0);
        y2 = y1;
        y1 = y;
        o[i] += y;
      }
    }
  }
  // Sheet metal: partials that fit nowhere together, the high ones gone first.
  const PLATE = [1, 1.43, 1.91, 2.38, 2.87, 3.49, 4.13, 4.94, 5.81, 6.77, 8.05, 9.4],
    sheet = (f, t60, n = 10, tilt = 0.12) =>
      PLATE.slice(0, n).flatMap((k, i) => {
        const a = any(0.55, 1) / (1 + tilt * i),
          d = (t60 * any(0.75, 1.15)) / (1 + 0.16 * i);
        /* no partial alone, or it is a note; the lowest weak */ return [
          [near(f * k, 0.045), a * (i ? 1 : 0.55), d],
          [f * k * any(1.05, 1.3), a * any(0.4, 0.8), d * any(0.5, 0.9)],
        ];
      });
  const bell = (f, t60) =>
    [1, 1.537, 2.29, 2.93, 3.81, 5.07, 6.63, 8.4].flatMap((k, i) => {
      const x = near(f * k, 0.02),
        a = [0.5, 0.8, 1, 0.8, 0.7, 0.5, 0.35, 0.2][i],
        d = t60 / (1 + 0.3 * i);
      return [
        [x, a, d],
        [x * any(1.01, 1.05), a * 0.35, d * 0.7],
      ];
    });
  const box = (f, t60 = 0.05) => [
    [near(f), 1, t60],
    [near(f * 2.17), 0.8, t60 * 0.8],
    [near(f * 3.9), 0.55, t60 * 0.55],
    [near(f * 6.6), 0.3, t60 * 0.35],
  ]; // hollow plastic
  const pin = (f, t60 = 0.12) => [
    [near(f), 1, t60],
    [near(f * 1.62), 0.8, t60 * 0.8],
    [near(f * 2.31), 0.5, t60 * 0.5],
  ];

  // ---- air: noise through a filter whose middle and width move. f(u), g(u) with u 0..1.
  function air(o, t, d, f, g, { q = 1.2 } = {}) {
    let s1 = 0,
      s2 = 0,
      h = 0,
      a1 = 0,
      a2 = 0;
    const n0 = at(t),
      n = floor(d * RATE),
      kq = 1 / q;
    for (let i = 0; i < n && n0 + i < o.length; i++) {
      if (i % 24 === 0) {
        h = Math.tan(PI * min(0.4, f(i / n) / RATE));
        a1 = 1 / (1 + h * (h + kq));
        a2 = h * a1;
      }
      const e = white() - s2,
        bp = a1 * s1 + a2 * e,
        lo = s2 + a2 * s1 + h * a2 * e;
      s1 = 2 * bp - s1;
      s2 = 2 * lo - s2;
      o[n0 + i] += bp * kq * 0.8 * g(i / n);
    }
  }
  const fall =
      (k = 5, a = 0.02) =>
      (u) =>
        min(1, u / a) * exp(-k * u) * (1 - u),
    hump =
      (p = 0.5) =>
      (u) =>
        (u < p ? sin((u / p) * PI * 0.5) : cos(((u - p) / (1 - p)) * PI * 0.5)) ** 2,
    line = (a, b) => (u) => a * (b / a) ** u;
  // ---- low push of something heavy
  const boom = (o, t, f0, f1, d, g) => {
    let p = 0;
    const n0 = at(t),
      n = floor(d * RATE);
    for (let i = 0; i < n && n0 + i < o.length; i++) {
      const u = i / n;
      p += (TAU * (f1 + (f0 - f1) * exp(-7 * u))) / RATE;
      o[n0 + i] += g * sin(p) * min(1, i / 60) * exp(-4.5 * u) * (1 - u);
    }
  };
  // ---- a drop: the bubble it traps shrinks, so its ring climbs
  const drop = (o, t, f, up, d, g) => {
    let p = 0;
    const n0 = at(t),
      n = floor(d * RATE);
    for (let i = 0; i < n && n0 + i < o.length; i++) {
      const u = i / n;
      p += (TAU * f * (1 + up * u * u)) / RATE;
      o[n0 + i] += g * sin(p) * min(1, i / 90) * exp(-4 * u) * (1 - u);
    }
  };
  // ---- stick and slip: `rate(u)` little slips a second, none exactly like the last, heard through the thing that carries them
  function rub(o, t, d, rate, g, partials, { wild = 0.25, ms = 0.4 } = {}) {
    const list = partials.map(([f, a, t60]) => ({
        c: 2 * exp(-6.9 / (t60 * RATE)) * cos((TAU * f) / RATE),
        r: exp(-13.8 / (t60 * RATE)),
        a: a * sin((TAU * f) / RATE),
        y: 0,
        z: 0,
      })),
      n0 = at(t),
      n = floor(d * RATE),
      len = max(2, floor((ms / 1000) * RATE));
    let next = 0,
      left = 0,
      a = 0;
    for (let i = 0; i < n * 1.1 && n0 + i < o.length; i++) {
      const u = i / n;
      if (i >= next && u < 1) {
        next = i + (RATE / max(3, rate(u))) * (1 + wild * white());
        left = len;
        a = g(u) * any(0.6, 1);
      }
      let x = 0;
      if (left > 0) {
        x = a * sin((PI * left) / len) * (0.7 + 0.3 * white());
        left--;
      }
      let s = 0;
      for (const m of list) {
        const y = m.c * m.y - m.r * m.z + x * m.a;
        m.z = m.y;
        m.y = y;
        s += y;
      }
      o[n0 + i] += s;
    }
  }
  // ---- a spring let go: it wobbles, and its wobble tires. Every turn of the wire answers at its own crooked place.
  function spring(o, t, d, { f = 150, wide = 0.5, fast = 21, slow = 7, g = 1, bright = 0.5 } = {}) {
    const parts = [
        [1, 1],
        [2.76, 0.8 * bright],
        [5.4, 0.7 * bright],
        [8.93, 0.5 * bright],
      ],
      ph = parts.map(() => rnd() * TAU),
      n0 = at(t),
      n = floor(d * RATE);
    let w = 0;
    for (let i = 0; i < n && n0 + i < o.length; i++) {
      const u = i / n;
      w += (TAU * (slow + (fast - slow) * (1 - u) ** 1.5)) / RATE;
      const swing = sin(w),
        bend = 1 + wide * exp(-2.6 * u) * swing,
        e = min(1, i / 40) * exp(-3.6 * u) * (1 - u);
      let s = 0;
      for (let k = 0; k < 4; k++) {
        ph[k] += (TAU * f * parts[k][0] * (1 + (bend - 1) / (1 + 0.45 * k)) * (1 + 0.35 * exp(-9 * u))) / RATE;
        s += sin(ph[k]) * parts[k][1] * exp(-k * 1.6 * u) * (k ? 0.45 + 0.55 * abs(swing) : 1);
      }
      o[n0 + i] += g * 0.5 * e * tanh(1.5 * s);
    }
  }
  const HINGE = () => [
      [near(690), 1, 0.014],
      [near(1230), 1, 0.012],
      [near(1980), 0.8, 0.01],
      [near(3050), 0.5, 0.008],
    ],
    REED = () => [
      [near(470), 1, 0.01],
      [near(1080), 0.9, 0.008],
      [near(2250), 0.6, 0.006],
    ];
  const tock = (o, t, g = 1, f = 1) => {
    strike(
      o,
      t,
      [
        [near(2350 * f, 0.03), 1, 0.022],
        [near(3900 * f, 0.03), 0.8, 0.016],
        [near(6100 * f, 0.04), 0.5, 0.01],
        [near(820 * f), 0.7, 0.014],
      ],
      { g, ms: 0.25, rough: 0.8 },
    );
  };
  const bits = (o, t, d, n, f, late = 1.8) => {
    for (let i = 0; i < n; i++) f(t + d * rnd() ** late, 1 - 0.6 * (i / n));
  };
  // Tin that gives way: many small buckles, close together first.
  const crush = (o, t, d, n, g) => {
    bits(o, t, d, n, (u, k) =>
      strike(
        o,
        u,
        [
          [any(800, 2100), 1, any(0.02, 0.05)],
          [any(2100, 4200), 0.9, any(0.012, 0.03)],
          [any(4200, 7000), 0.5, 0.012],
        ],
        { g: g * k * any(0.35, 1), ms: any(0.2, 0.7), rough: 0.8 },
      ),
    );
    air(o, t, d * 0.8, line(3400, 1400), (u) => 0.16 * g * exp(-4 * u) * (0.4 + 0.6 * rnd()), { q: 0.8 });
  };
  // A lid that spins itself to rest: the blows come faster and faster, and softer, and then it is quiet.
  const settle = (o, t, d, f, g) => {
    let u = 0,
      gap = 0.19;
    while (u < d) {
      const k = 1 - u / d;
      strike(o, t + u, sheet(f * (1 + 0.1 * (1 - k)), 0.07 + 0.07 * k, 8), { g: g * (0.25 + 0.75 * k), ms: 0.8 });
      gap = max(0.017, gap * 0.885);
      u += gap * any(0.95, 1.05);
    }
  };

  // name: [seconds, how, variants, loop]
  const N = {
    // struck things
    tin: [
      0.42,
      (o) => {
        strike(o, 0, sheet(1060, 0.38), { ms: 0.5 });
        strike(o, any(0.04, 0.055), sheet(1180, 0.1, 8), { g: 0.26, ms: 0.5 });
      },
      4,
    ],
    lid: [
      0.26,
      (o) => {
        strike(o, 0, sheet(1350, 0.2, 9), { ms: 0.5 });
        strike(o, 0.028, sheet(1500, 0.08, 7), { g: 0.4 });
        strike(o, 0.001, box(520), { g: 0.5, ms: 1 });
      },
      4,
    ],
    clink: [0.3, (o) => strike(o, 0, sheet(1900, 0.26, 7, 0.08), { ms: 0.3 }), 4],
    nick: [0.12, (o) => strike(o, 0, pin(2500, 0.06), { ms: 0.25 }), 4],
    brass: [
      0.95,
      (o) => {
        strike(o, 0, bell(1240, 1.2), { ms: 0.3, rough: 0.3 });
        strike(o, 0, pin(3300, 0.05), { g: 1.3, ms: 0.2 });
      },
      3,
    ],
    no: [
      0.17,
      (o) => {
        const dead = () => [
          [near(330), 1, 0.06],
          [near(590), 1, 0.05],
          [near(1040), 0.6, 0.035],
          [near(1720), 0.3, 0.02],
        ];
        strike(o, 0, dead(), { ms: 1.6 });
        strike(o, 0.021, dead(), { g: 0.45, ms: 1.6 });
        air(o, 0, 0.05, line(900, 400), fall(6), { q: 0.8 });
      },
      3,
    ],
    knock: [
      0.14,
      (o) => {
        strike(o, 0, box(430, 0.06), { ms: 1.1, rough: 0.3 });
      },
      4,
    ],
    clatter: [
      0.42,
      (o) => {
        let t = 0;
        for (let i = 0; i < 6; i++) {
          strike(o, t, i % 2 ? box(any(480, 720), 0.045) : sheet(any(1200, 1700), 0.07, 7), {
            g: 1 - 0.13 * i,
            ms: 0.6,
          });
          t += any(0.045, 0.085);
        }
      },
      3,
    ],
    thud: [
      0.26,
      (o) => {
        boom(o, 0, 230, 92, 0.16, 0.5);
        air(o, 0, 0.09, line(1500, 420), (u) => 1.5 * fall(5)(u), { q: 0.7 });
        strike(o, 0, box(330, 0.07), { g: 1, ms: 1.2 });
      },
      3,
    ],
    rubber: [
      0.2,
      (o) => {
        boom(o, 0, 260, 140, 0.13, 0.4);
        strike(
          o,
          0,
          [
            [near(430), 1, 0.06],
            [near(890), 0.7, 0.04],
          ],
          { g: 1.1, ms: 2.4, rough: 0.2 },
        );
        air(o, 0, 0.05, line(1500, 600), (u) => 0.25 * fall(6)(u));
      },
      3,
    ],
    step: [
      0.17,
      (o) => {
        strike(o, 0, sheet(1150, 0.075, 8), { g: 0.8, ms: 0.7 });
        strike(o, 0, box(390, 0.05), { g: 0.8, ms: 1.4 });
        strike(o, any(0.03, 0.045), pin(2700, 0.03), { g: 0.25 });
      },
      5,
    ],
    wetstep: [
      0.24,
      (o) => {
        air(o, 0, 0.08, line(1500, 420), (u) => fall(4)(u), { q: 2.4 });
        air(o, 0.05, 0.15, line(480, 1700), (u) => 0.7 * hump(0.6)(u), { q: 4 });
        drop(o, 0.09, any(380, 520), 0.8, 0.06, 0.35);
      },
      4,
    ],
    slab: [
      0.24,
      (o) => {
        strike(o, 0, sheet(780, 0.12, 9), { ms: 0.9 });
        strike(o, 0.018, sheet(860, 0.1, 8), { g: 0.7, ms: 0.8 });
        strike(o, 0, box(340), { g: 0.8, ms: 1.5 });
      },
      4,
    ],
    glass: [
      0.32,
      (o) => {
        strike(
          o,
          0,
          [
            [near(2750, 0.03), 1, 0.22],
            [near(4680, 0.03), 0.7, 0.14],
            [near(7100, 0.03), 0.4, 0.08],
            [near(980), 0.35, 0.03],
          ],
          { ms: 0.3, rough: 0.2 },
        );
      },
      3,
    ],
    // heavy
    stamp: [
      0.5,
      (o) => {
        boom(o, 0, 200, 70, 0.24, 0.55);
        strike(o, 0, sheet(640, 0.34, 11), { g: 1.5, ms: 0.8 });
        air(o, 0, 0.13, line(2200, 420), (u) => 1.1 * fall(5)(u), { q: 0.7 });
        bits(o, 0.05, 0.3, 7, (u, k) => strike(o, u, pin(any(2000, 3600), 0.04), { g: 0.16 * k, ms: 0.3 }));
      },
      3,
    ],
    slam: [
      0.95,
      (o) => {
        boom(o, 0, 170, 48, 0.4, 0.8);
        strike(o, 0, sheet(470, 0.62, 12, 0.03), { g: 1.8, ms: 0.8 });
        strike(o, 0.032, sheet(560, 0.4, 11), { g: 0.9, ms: 0.7 });
        air(o, 0, 0.26, line(2200, 220), (u) => 1.1 * fall(5)(u), { q: 0.6 });
        bits(o, 0.09, 0.7, 16, (u, k) => strike(o, u, pin(any(1700, 3900), 0.05), { g: 0.17 * k, ms: 0.35 }));
      },
      3,
    ],
    blast: [
      1.5,
      (o) => {
        boom(o, 0, 150, 40, 0.6, 0.9);
        air(o, 0, 0.8, line(3000, 240), (u) => 3 * fall(5, 0.006)(u), { q: 0.55 });
        strike(o, 0.004, sheet(420, 0.45, 12, 0.06), { g: 0.9, ms: 1.4 });
        bits(
          o,
          0.16,
          1.2,
          26,
          (u, k) =>
            rnd() < 0.6
              ? strike(o, u, sheet(any(1100, 2300), 0.09, 6), { g: 0.2 * k, ms: 0.5 })
              : strike(o, u, box(any(420, 800), 0.05), { g: 0.25 * k, ms: 1 }),
          1.4,
        );
      },
      2,
    ],
    chips: [
      0.5,
      (o) =>
        bits(
          o,
          0,
          0.42,
          9,
          (u, k) =>
            rnd() < 0.5
              ? strike(o, u, box(any(700, 1300), 0.03), { g: k, ms: 0.6 })
              : strike(o, u, pin(any(2100, 3900), 0.05), { g: 0.6 * k, ms: 0.3 }),
          1.5,
        ),
      4,
    ],
    // clockwork
    tick: [0.05, (o) => tock(o, 0), 6],
    tock: [
      0.09,
      (o) => {
        tock(o, 0, 0.8, 0.62);
        strike(o, 0.004, box(620, 0.035), { g: 0.9, ms: 0.9 });
      },
      5,
    ],
    wind: [
      0.62,
      (o) => {
        let t = 0;
        for (let i = 0; i < 11; i++) {
          tock(o, t, 0.6 + 0.04 * i, any(0.9, 1.05));
          if (i % 2) strike(o, t + 0.005, box(any(560, 700), 0.03), { g: 0.4 });
          t += 0.075 - 0.0042 * i;
        }
      },
      3,
    ],
    crank: [
      0.8,
      (o) => {
        for (let i = 0; i < 5; i++) {
          const t = i * 0.15 + any(0, 0.012);
          strike(o, t, sheet(900, 0.06, 7), { g: 0.7, ms: 0.8 });
          tock(o, t + 0.028, 0.7, 0.8);
          rub(o, t + 0.04, 0.09, line(60, 85), hump(), HINGE());
        }
      },
      3,
    ],
    grit: [
      0.3,
      (o) => {
        let t = 0;
        for (let i = 0; i < 9; i++) {
          strike(
            o,
            t,
            [
              [any(500, 900), 1, 0.02],
              [any(1500, 2600), 0.9, 0.015],
            ],
            { g: any(0.5, 1), ms: 0.5, rough: 0.9 },
          );
          t += any(0.02, 0.042);
        }
      },
      3,
    ],
    unlatch: [
      0.2,
      (o) => {
        tock(o, 0, 0.8, 0.8);
        strike(o, 0.06, sheet(1500, 0.09, 7), { g: 0.9, ms: 0.5 });
      },
      3,
    ],
    // his mounts (kit/open.js): a latch springs free; it shuts again; a fist rings off the shut one, or would, if it were not so dead
    free: [
      0.2,
      (o) => {
        tock(o, 0, 0.5, 1.1);
        strike(o, 0.028, sheet(2300, 0.11, 7), { g: 1, ms: 0.25 });
        spring(o, 0.03, 0.16, { f: 420, wide: 0.25, fast: 38, slow: 26, g: 0.35, bright: 1.2 });
      },
      3,
    ],
    shut: [
      0.16,
      (o) => {
        strike(
          o,
          0,
          [
            [near(260), 1, 0.07],
            [near(440), 0.9, 0.05],
            [near(810), 0.5, 0.03],
          ],
          { ms: 2 },
        );
        air(o, 0, 0.05, line(800, 350), fall(6), { q: 0.8 });
      },
      3,
    ],
    tink: [
      0.09,
      (o) => {
        strike(
          o,
          0,
          [
            [near(1750), 1, 0.045],
            [near(2890), 0.9, 0.035],
            [near(4630), 0.6, 0.022],
            [near(620), 0.5, 0.03],
          ],
          { ms: 0.3 },
        );
      },
      3,
    ],
    // springs
    boing: [
      0.75,
      (o) => {
        spring(o, 0, 0.72, { f: near(165), wide: 0.5, fast: 20, slow: 8, bright: 0.9 });
        strike(o, 0, pin(2300, 0.05), { g: 0.35, ms: 0.3 });
      },
      4,
    ],
    sproing: [
      1.15,
      (o) => {
        strike(o, 0, sheet(1500, 0.1, 7), { g: 0.5, ms: 0.4 });
        spring(o, 0, 1.1, { f: near(125), wide: 0.75, fast: 26, slow: 6, bright: 1.5 });
      },
      3,
    ],
    ping: [
      0.35,
      (o) => {
        spring(o, 0, 0.33, { f: near(330), wide: 0.3, fast: 34, slow: 20, bright: 1.1 });
        strike(o, 0, pin(3100, 0.06), { g: 0.5, ms: 0.2 });
      },
      4,
    ],
    // joints without oil
    creak: [0.42, (o) => rub(o, 0, 0.36, line(any(38, 48), any(80, 110)), hump(0.6), HINGE()), 5],
    creakup: [0.4, (o) => rub(o, 0, 0.34, line(55, 330), (u) => 0.4 + 0.6 * u, HINGE(), { wild: 0.12 }), 3],
    creakdown: [
      1.25,
      (o) => {
        rub(o, 0, 0.85, line(150, 13), (u) => 1 - 0.3 * u, HINGE(), { wild: 0.2 });
        strike(o, 1.0, sheet(1150, 0.12, 8), { g: 0.35, ms: 0.8 });
        strike(o, 1.05, box(480), { g: 0.3 });
      },
      3,
    ],
    squeak: [
      0.16,
      (o) => {
        const a = any(520, 700),
          b = any(900, 1250),
          up = rnd() < 0.6;
        rub(
          o,
          0,
          0.12,
          up ? line(a, b) : line(b, a),
          hump(0.35),
          [
            [near(1450), 1, 0.006],
            [near(2700), 1, 0.005],
            [near(4100), 0.6, 0.004],
          ],
          { wild: 0.1, ms: 0.25 },
        );
        air(o, 0, 0.1, line(3000, 4200), (u) => 0.1 * hump()(u));
      },
      5,
    ],
    honk: [
      0.27,
      (o) => {
        rub(
          o,
          0,
          0.22,
          (u) => (u < 0.2 ? 170 + 420 * u : 254 - 80 * (u - 0.2)),
          (u) => min(1, u / 0.08) * (1 - u) ** 0.4,
          REED(),
          { wild: 0.07, ms: 1.1 },
        );
        air(o, 0, 0.24, line(900, 600), (u) => 0.35 * hump(0.3)(u), { q: 1 });
      },
      4,
    ],
    flap: [
      0.7,
      (o) => {
        rub(
          o,
          0,
          0.62,
          (u) => 74 - 46 * u + 12 * sin(u * 40),
          (u) => min(1, u / 0.05) * (1 - u) ** 0.7,
          [
            [near(330), 0.8, 0.02],
            [near(760), 1, 0.014],
            [near(1650), 0.9, 0.008],
          ],
          { wild: 0.3, ms: 0.9 },
        );
        air(o, 0, 0.6, line(1100, 500), (u) => 0.4 * fall(2)(u), { q: 0.7 });
      },
      3,
    ],
    scrape: [
      0.4,
      (o) => {
        rub(
          o,
          0,
          0.36,
          () => any(180, 420),
          hump(0.3),
          [
            [near(1300), 1, 0.012],
            [near(2350), 1, 0.012],
            [near(3900), 0.7, 0.008],
          ],
          { wild: 0.6, ms: 0.3 },
        );
        air(o, 0, 0.36, line(2600, 3400), (u) => 0.35 * hump(0.3)(u), { q: 1.5 });
      },
      3,
    ],
    // sponge, slime, water
    squelch: [
      0.4,
      (o) => {
        air(o, 0, 0.17, line(1300, 330), (u) => 1.1 * fall(3)(u), { q: 3 });
        air(
          o,
          0.12,
          0.24,
          (u) => 380 + 1500 * u * u + 160 * sin(u * 46),
          (u) => 0.9 * hump(0.55)(u),
          { q: 5 },
        );
        for (let i = 0; i < 5; i++) drop(o, any(0.05, 0.3), any(260, 620), any(0.5, 1.3), any(0.03, 0.07), 0.4);
      },
      4,
    ],
    splat: [
      0.55,
      (o) => {
        air(o, 0, 0.12, line(2600, 500), (u) => 2.6 * fall(4)(u), { q: 0.9 });
        boom(o, 0, 230, 105, 0.12, 0.8);
        for (let i = 0; i < 9; i++)
          drop(o, any(0.05, 0.45), any(420, 1300), any(0.4, 1), any(0.025, 0.06), any(0.1, 0.24));
      },
      3,
    ],
    drip: [
      0.13,
      (o) => {
        strike(o, 0, pin(3400, 0.012), { g: 0.2, ms: 0.3 });
        drop(o, 0.012, any(780, 1050), 0.9, 0.085, 0.9);
      },
      5,
    ],
    glug: [
      0.3,
      (o) => {
        drop(o, 0, any(190, 240), 1.5, 0.13, 1);
        drop(o, 0.12, any(260, 330), 1.1, 0.11, 0.8);
        air(o, 0, 0.24, line(500, 900), (u) => 0.35 * hump()(u), { q: 4 });
      },
      4,
    ],
    spray: [
      0.6,
      (o) => {
        air(o, 0, 0.56, line(1700, 3600), (u) => fall(2.2, 0.04)(u) * (0.75 + 0.25 * sin(u * 150)), { q: 1 });
        for (let i = 0; i < 7; i++) drop(o, any(0.1, 0.5), any(700, 1700), 0.7, 0.04, 0.16);
      },
      3,
    ],
    // air
    puff: [0.26, (o) => air(o, 0, 0.24, line(900, 380), hump(0.12), { q: 0.8 }), 3],
    steam: [
      0.62,
      (o) => {
        air(o, 0, 0.58, line(4200, 2600), fall(3.2, 0.03), { q: 0.6 });
        air(o, 0, 0.5, line(6800, 5200), (u) => 0.5 * fall(3, 0.02)(u), { q: 0.7 });
      },
      4,
    ],
    cough: [
      0.34,
      (o) => {
        air(o, 0, 0.2, line(760, 300), (u) => 1.3 * fall(3, 0.04)(u), { q: 1.4 });
        strike(o, 0, box(360, 0.07), { g: 0.7, ms: 1.6 });
        bits(o, 0.03, 0.25, 6, (u, k) => strike(o, u, pin(any(1500, 2600), 0.02), { g: 0.14 * k }));
      },
      3,
    ],
    whoosh: [0.34, (o) => air(o, 0, 0.32, (u) => 420 + 1500 * sin(PI * u) ** 1.4, hump(0.5), { q: 1.7 }), 4],
    pop: [
      0.12,
      (o) => {
        drop(o, 0, any(330, 400), 1.6, 0.06, 1);
        air(o, 0, 0.03, line(2600, 900), (u) => 0.8 * fall(4)(u));
      },
      4,
    ],
    suck: [
      0.6,
      (o) => {
        air(o, 0, 0.55, line(500, 2700), (u) => u ** 1.4 * (1 - max(0, u - 0.93) / 0.07), { q: 2.2 });
      },
      3,
    ],
    wheeze: [
      0.3,
      (o) => {
        air(o, 0, 0.26, (u) => 1500 + 700 * sin(u * PI), hump(0.4), { q: 5 });
        rub(
          o,
          0.02,
          0.2,
          line(620, 520),
          (u) => 0.35 * hump()(u),
          [
            [1700, 1, 0.005],
            [2900, 0.7, 0.004],
          ],
          { wild: 0.2, ms: 0.25 },
        );
      },
      4,
    ],
    spark: [
      0.2,
      (o) =>
        bits(
          o,
          0,
          0.16,
          15,
          (u, k) =>
            strike(
              o,
              u,
              [
                [any(2800, 5200), 1, any(0.004, 0.012)],
                [any(5200, 9500), 0.8, 0.006],
              ],
              { g: k, ms: 0.12, rough: 1 },
            ),
          1.5,
        ),
      4,
    ],
    launch: [
      0.85,
      (o) => {
        air(o, 0, 0.8, (u) => 500 + 1900 * u ** 0.5, fall(2.4, 0.05), { q: 0.7 });
        air(o, 0, 0.8, line(260, 420), (u) => 1.6 * fall(2.6, 0.03)(u), { q: 0.9 });
        bits(o, 0, 0.6, 24, (u, k) => strike(o, u, [[any(700, 2400), 1, 0.012]], { g: 0.3 * k, rough: 1 }));
      },
      3,
    ],
    // the hero's fists
    face: [
      0.55,
      (o) => {
        boom(o, 0, 230, 90, 0.18, 0.55);
        strike(o, 0, box(290, 0.09), { g: 1.1, ms: 1.5 });
        air(o, 0, 0.07, line(1900, 500), fall(5), { q: 0.7 });
        crush(o, 0.014, 0.4, 34, 1.3);
      },
      3,
    ],
    clap: [
      0.16,
      (o) => {
        air(o, 0, 0.06, line(1900, 1000), (u) => 1.4 * fall(5, 0.02)(u), { q: 0.8 });
        air(o, 0.007, 0.05, line(1300, 800), (u) => 0.8 * fall(5, 0.02)(u), { q: 1 });
        strike(o, 0, box(560, 0.05), { g: 0.7, ms: 1.6 });
      },
      3,
    ],
    // The best one: rivets give, one, two, three four; the sheet tears; the mainspring jumps out.
    rip: [
      1.55,
      (o) => {
        for (const [t, g] of [
          [0, 1],
          [0.105, 0.85],
          [0.175, 0.95],
          [0.215, 1],
        ]) {
          strike(o, t, pin(2900, 0.05), { g, ms: 0.2 });
          strike(o, t, box(520, 0.05), { g: 0.9 * g, ms: 1 });
        }
        rub(
          o,
          0.235,
          0.24,
          line(120, 520),
          (u) => 0.5 + 0.9 * u,
          [
            [840, 1, 0.02],
            [1490, 1, 0.018],
            [2410, 1, 0.014],
            [3900, 0.8, 0.01],
          ],
          { wild: 0.45, ms: 0.35 },
        );
        air(o, 0.235, 0.25, line(1500, 4300), (u) => 0.7 * u, { q: 1 });
        crush(o, 0.24, 0.24, 16, 0.5);
        strike(o, 0.485, bell(1100, 1.2), { g: 1.2, ms: 0.35 });
        strike(o, 0.485, sheet(610, 0.35, 11), { g: 0.8, ms: 1 });
        boom(o, 0.485, 200, 80, 0.16, 0.8);
        spring(o, 0.5, 1.0, { f: near(140), wide: 0.8, fast: 24, slow: 6, g: 2.4, bright: 1.5 });
      },
      3,
    ],
    // The last blow: a dent, half a breath of nothing, a creak that asks, and everything comes down.
    last: [
      2.1,
      (o) => {
        boom(o, 0, 220, 80, 0.2, 0.7);
        strike(o, 0, sheet(520, 0.4, 11), { g: 1.4, ms: 0.8 });
        crush(o, 0.01, 0.22, 24, 0.7);
        rub(o, 0.36, 0.13, line(45, 70), () => 0.55, HINGE());
        boom(o, 0.56, 160, 46, 0.42, 0.9);
        strike(o, 0.56, sheet(430, 0.7, 12, 0.05), { g: 2, ms: 0.8 });
        air(o, 0.56, 0.4, line(2600, 260), (u) => 1.5 * fall(5, 0.01)(u), { q: 0.6 });
        spring(o, 0.6, 0.9, { f: 130, wide: 0.8, fast: 25, slow: 6, g: 0.8, bright: 1.4 });
        bits(
          o,
          0.62,
          1.3,
          30,
          (u, k) =>
            rnd() < 0.55
              ? strike(o, u, sheet(any(900, 2000), 0.12, 8), { g: 0.36 * k, ms: 0.6 })
              : strike(o, u, box(any(380, 760), 0.05), { g: 0.4 * k, ms: 1 }),
          1.3,
        );
      },
      2,
    ],
    settle: [1.5, (o) => settle(o, 0, 1.35, 980, 1), 3],
    rattle: [
      0.4,
      (o) => {
        let t = 0;
        while (t < 0.34) {
          strike(o, t, sheet(any(1500, 1900), 0.05, 6), { g: any(0.4, 1), ms: 0.4 });
          t += any(0.03, 0.06);
        }
      },
      4,
    ],
    // beds: they go round without a seam. Never a hum: air, sparks, clicks.
    hiss: [
      1.6,
      (o) => {
        air(
          o,
          0,
          1.6,
          () => 3600,
          () => 1,
          { q: 0.6 },
        );
      },
      1,
      true,
    ],
    rocket: [
      1.8,
      (o) => {
        air(
          o,
          0,
          1.8,
          (u) => 420 + 90 * sin(u * TAU * 5),
          () => 1.6,
          { q: 0.7 },
        );
        air(
          o,
          0,
          1.8,
          () => 2100,
          () => 0.7,
          { q: 0.6 },
        );
        bits(o, 0, 1.75, 110, (u) => strike(o, u, [[any(500, 2600), 1, 0.014]], { g: any(0.2, 0.7), rough: 1 }), 1);
      },
      1,
      true,
    ],
    sizzle: [
      1.7,
      (o) => {
        air(
          o,
          0,
          1.7,
          () => 5200,
          () => 0.22,
          { q: 0.7 },
        );
        bits(
          o,
          0,
          1.66,
          210,
          (u) => strike(o, u, [[any(2200, 7000), 1, any(0.003, 0.012)]], { g: any(0.1, 1) ** 2, ms: 0.15, rough: 1 }),
          1,
        );
      },
      1,
      true,
    ],
    grind: [
      1.5,
      (o) => {
        rub(
          o,
          0,
          1.48,
          () => any(260, 640),
          () => 1,
          [
            [1420, 1, 0.012],
            [2630, 1, 0.012],
            [4350, 0.8, 0.008],
          ],
          { wild: 0.7, ms: 0.25 },
        );
        air(
          o,
          0,
          1.5,
          () => 3300,
          () => 0.45,
          { q: 1 },
        );
      },
      1,
      true,
    ],
    rubble: [
      1.6,
      (o) => {
        bits(
          o,
          0,
          1.56,
          60,
          (u) =>
            rnd() < 0.6
              ? strike(o, u, box(any(420, 1100), 0.03), { g: any(0.2, 1), ms: 0.8, rough: 0.8 })
              : strike(o, u, pin(any(1700, 3600), 0.03), { g: any(0.1, 0.5), ms: 0.3 }),
          1,
        );
        air(
          o,
          0,
          1.6,
          () => 900,
          () => 0.35,
          { q: 0.7 },
        );
      },
      1,
      true,
    ],
    marbles: [
      1.6,
      (o) => {
        bits(
          o,
          0,
          1.56,
          62,
          (u) =>
            strike(
              o,
              u,
              [
                [near(any(2300, 3700), 0.02), 1, 0.05],
                [any(5200, 7600), 0.5, 0.02],
                [any(600, 900), 0.5, 0.02],
              ],
              { g: any(0.15, 1), ms: 0.3, rough: 0.3 },
            ),
          1,
        );
      },
      1,
      true,
    ],
    slosh: [
      1.8,
      (o) => {
        air(
          o,
          0,
          1.8,
          (u) => 760 + 420 * sin(u * TAU * 2) + 120 * sin(u * TAU * 7),
          (u) => 0.55 + 0.35 * sin(u * TAU * 2 - 1),
          { q: 2.4 },
        );
        bits(o, 0, 1.7, 22, (u) => drop(o, u, any(280, 900), any(0.4, 1.2), any(0.03, 0.08), any(0.1, 0.45)), 1);
      },
      1,
      true,
    ],
    whir: [
      1.2,
      (o) => {
        for (let i = 0; i < 6; i++) {
          air(
            o,
            i * 0.2,
            0.2,
            (u) => 480 + 1100 * sin(PI * u),
            (u) => hump()(u) * any(0.9, 1),
            { q: 1.6 },
          );
          tock(o, i * 0.2 + 0.1, 0.25, 0.8);
        }
      },
      1,
      true,
    ],
    rush: [
      1.6,
      (o) => {
        air(
          o,
          0,
          1.6,
          (u) => 1100 + 260 * sin(u * TAU * 3),
          () => 1,
          { q: 0.8 },
        );
      },
      1,
      true,
    ],
    // Dizzy: his mainspring runs out: clicks that slow down, catch, run again, with a loose coil that slaps.
    unwind: [
      2.4,
      (o) => {
        for (const [t0, n] of [
          [0, 13],
          [1.2, 12],
        ]) {
          let t = t0,
            gap = 0.034;
          for (let i = 0; i < n; i++) {
            tock(o, t, 0.9 - 0.03 * i, 0.95 - 0.015 * i);
            t += gap;
            gap *= 1.17;
          }
        }
        for (const [t, f] of [
          [0.62, 210],
          [1.76, 180],
        ])
          spring(o, t, 0.4, { f, wide: 0.35, fast: 15, slow: 6, g: 0.42, bright: 1 });
      },
      1,
      true,
    ],
  };

  // As the ear hears: little below 300 Hz, most around 3 kHz. The loudest 60 ms count.
  function loudness(x) {
    let hp = 0,
      was = 0,
      hp2 = 0,
      was2 = 0,
      lp = 0,
      sum = 0,
      best = 0;
    const n = floor(0.06 * RATE),
      a = exp((-TAU * 260) / RATE),
      b = exp((-TAU * 110) / RATE),
      c = 1 - exp((-TAU * 1500) / RATE),
      q = new Float32Array(n);
    for (let i = 0; i < x.length + n; i++) {
      const v = i < x.length ? x[i] : 0;
      hp = a * (hp + v - was);
      was = v;
      hp2 = b * (hp2 + hp - was2);
      was2 = hp;
      lp += c * (hp2 - lp);
      const y = hp2 + 0.8 * (hp2 - lp);
      sum += y * y - q[i % n];
      q[i % n] = y * y;
      if (sum > best) best = sum;
    }
    return sqrt(best / n);
  }
  function bake(name, k = 0) {
    const [d, how, , loop] = N[name];
    dice = 77 + k * 1013 + TWEAK;
    for (let i = 0; i < name.length; i++) dice = (dice * 31 + name.charCodeAt(i)) | 0;
    const seam = loop ? 0.08 : 0,
      o = make(d + (loop ? 0 : 0.02));
    how(o);
    let data = o;
    // A bed: its end melts into its beginning.
    if (loop) {
      const m = floor(seam * RATE),
        n = o.length - m;
      data = o.slice(0, n);
      for (let i = 0; i < m; i++) {
        const u = i / m;
        data[i] = o[i] * sqrt(u) + o[n + i] * sqrt(1 - u);
      }
    } else {
      const m = floor(0.012 * RATE);
      for (let i = 0; i < m; i++) data[data.length - 1 - i] *= i / m;
    }
    let mean = 0,
      peak = 0;
    for (const x of data) mean += x;
    mean /= data.length;
    if (loop) for (let i = 0; i < data.length; i++) data[i] -= mean;
    const g = LOUD / max(1e-6, loudness(data));
    for (let i = 0; i < data.length; i++) {
      data[i] *= g;
      peak = max(peak, abs(data[i]));
    }
    // A hard, short knock would stick out by its first spike: it is rounded, not cut.
    if (peak > 0.9)
      for (let i = 0; i < data.length; i++) {
        const x = data[i],
          a = abs(x);
        if (a > 0.55) data[i] = Math.sign(x) * (0.55 + 0.38 * tanh((a - 0.55) / 0.38));
      }
    return { data, loop: !!loop };
  }
  return { names: Object.keys(N), count: (n) => N[n][2] ?? 1, loop: (n) => !!N[n][3], bake, loudness };
}
