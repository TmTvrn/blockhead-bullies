// Sound and music, every note made by code. Bouncy, wet, plasticky. Starts with the first press (wake), goes silent with toggle().
//   ctx.sound.play('boing', x, y, z, loudness = 1, pitch = 1)    names: the keys of VOICES. Events of the level call them by themselves (HEAR).
//   ctx.sound.mood('boss' | 'secret' | null)                     otherwise the mood comes from the part he is in; layers fade in from part to part
//   go.mods.sound.changes: the last changes of mood, [mood, second, sixteenth, bar]
//   await go.mods.sound.test()                                   plays everything into an OfflineAudioContext: { peak, bad, list }; levels() measures as the ear hears
//   ctx.sound.now   the mood that plays
// THE TUNE (AIR): two small figures and nothing else. The gallop, DUM da dum DUM dum, up and down a chord; and the slither, F E Eb D, four steps down like slime off a table.
// Gallop, slither, gallop, answer; the same once more, higher; then the gallop climbs through four chords and the slither brings it home. In D major after the drain it slithers F# F E D.
// Form: A A B A of 16 16 8 16 bars. Each part sings it with a voice of its own (LEAD) and beats time in its own way (KIT); who enters a part for the first time hears it from its first bar.
// The mood changes on a bar line, after a small fill: layers that come in start exactly there, those that go fade over it. A boss comes in on the next beat, faster, the tune down in his tuba.
// The little ones have nothing to do with the music: a knock on the glass or a squeak shows the way to a hidden one (view/finds.js calls them), a happy squeak when he is free.
// All tunes are our own: D minor with an Eb that has no business there; after the drain the same people in D major.
const { min, max, exp, hypot, PI, sin, random, floor, abs } = Math,
  hz = (n) => 440 * 2 ** ((n - 69) / 12);

function makeDesk(ac, out) {
  const gain = (v, to) => {
    const g = ac.createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  };
  const lid = ac.createDynamicsCompressor();
  Object.assign(lid.threshold, { value: -9 });
  lid.knee.value = 6;
  lid.ratio.value = 16;
  lid.attack.value = 0.003;
  lid.release.value = 0.16;
  const master = gain(0.95, lid),
    edge = ac.createWaveShaper(),
    curve = new Float32Array(2049);
  for (let i = 0; i < 2049; i++) {
    const x = i / 1024 - 1,
      a = abs(x);
    curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.26 * Math.tanh((a - 0.7) / 0.26));
  }
  edge.curve = curve;
  lid.connect(edge);
  edge.connect(out);
  // The hall: two seconds of its own echo.
  const n = floor(ac.sampleRate * 2.2),
    ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      low += (random() * 2 - 1 - low) * (0.65 - 0.5 * t);
      d[i] = low * (1 - t) ** 3.2 * (i < 900 ? i / 900 : 1);
    }
  }
  const room = ac.createConvolver();
  room.buffer = ir;
  const wet = gain(0.5, master);
  room.connect(wet);
  const fx = gain(0.9, master),
    send = gain(0.3, room),
    music = gain(0.44, master),
    msend = gain(0.22, room);
  fx.connect(send);
  music.connect(msend);
  const hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
    h = hiss.getChannelData(0);
  for (let i = 0; i < h.length; i++) h[i] = random() * 2 - 1;
  const D = {
    ac,
    master,
    fx,
    music,
    gain,
    hiss,
    // One note: f from..to in hertz over time d. o: type, a attack, at start, bend how quickly the pitch gets there, wob [depth, speed], low filter
    tone(to, t, f0, f1, d, g, o = {}) {
      const s = ac.createOscillator(),
        v = ac.createGain();
      s.type = o.type ?? 'sine';
      const f = s.frequency;
      f.setValueAtTime(max(10, f0), t);
      f.exponentialRampToValueAtTime(max(10, f1), t + d * (o.bend ?? 1));
      v.gain.setValueAtTime(0.0001, t);
      v.gain.exponentialRampToValueAtTime(max(0.0002, g), t + (o.a ?? 0.004));
      if (o.hold) v.gain.setValueAtTime(max(0.0002, g), t + o.hold);
      v.gain.exponentialRampToValueAtTime(0.0001, t + d);
      let end = s;
      if (o.wob) {
        const w = ac.createOscillator(),
          wg = ac.createGain();
        w.frequency.setValueAtTime(o.wob[1], t);
        w.frequency.linearRampToValueAtTime(o.wob[2] ?? o.wob[1], t + d);
        wg.gain.setValueAtTime(o.wob[0] * f0, t);
        wg.gain.exponentialRampToValueAtTime(max(0.01, o.wob[0] * f0 * (o.wob[3] ?? 0.08)), t + d);
        w.connect(wg);
        wg.connect(f);
        w.start(t);
        w.stop(t + d + 0.02);
      }
      if (o.low) {
        const q = ac.createBiquadFilter();
        q.type = 'lowpass';
        q.frequency.value = o.low;
        q.Q.value = o.q ?? 0.7;
        s.connect(q);
        end = q;
      }
      end.connect(v);
      v.connect(to);
      s.start(t);
      s.stop(t + d + 0.03);
    },
    // A breath of noise through a filter that moves from f0 to f1.
    puff(to, t, f0, f1, d, g, o = {}) {
      const s = ac.createBufferSource(),
        q = ac.createBiquadFilter(),
        v = ac.createGain();
      s.buffer = hiss;
      s.loop = true;
      q.type = o.type ?? 'bandpass';
      q.Q.value = o.q ?? 1.2;
      q.frequency.setValueAtTime(f0, t);
      q.frequency.exponentialRampToValueAtTime(max(20, f1), t + d);
      v.gain.setValueAtTime(0.0001, t);
      v.gain.exponentialRampToValueAtTime(max(0.0002, g * (o.type ? 1 : 1.9)), t + (o.a ?? 0.004));
      v.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(q);
      q.connect(v);
      v.connect(to);
      s.start(t, random() * 1.5);
      s.stop(t + d + 0.03);
    },
    // A bed that never ends: level and filter are set from outside.
    bed(to, type, f, q = 0.7) {
      const s = ac.createBufferSource(),
        b = ac.createBiquadFilter(),
        v = gain(0, to);
      s.buffer = hiss;
      s.loop = true;
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      s.connect(b);
      b.connect(v);
      s.start();
      return { v: v.gain, f: b.frequency };
    },
  };
  return D;
}
// (desk, where to, start time, pitch) Loudness about equal; the mix is in HEAR.
const VOICES = {
  step: (D, o, t, p) => {
    D.tone(o, t, 210 * p, 120 * p, 0.05, 0.14, { type: 'triangle' });
    D.puff(o, t, 1900 * p, 900, 0.035, 0.1);
  },
  wetstep: (D, o, t, p) => {
    D.puff(o, t, 500 * p, 1500 * p, 0.09, 0.2, { q: 3 });
    D.tone(o, t + 0.02, 260 * p, 520 * p, 0.07, 0.12);
  },
  jump: (D, o, t, p) => {
    D.tone(o, t, 210 * p, 560 * p, 0.17, 0.26, { type: 'triangle', bend: 0.8 });
    D.puff(o, t, 700, 2200, 0.08, 0.07);
  },
  handup: (D, o, t, p) => {
    D.tone(o, t, 392 * p, 1100 * p, 0.2, 0.2, { type: 'triangle' });
    D.tone(o, t + 0.05, 588 * p, 1570 * p, 0.2, 0.12);
    D.puff(o, t, 900, 4200, 0.16, 0.1);
  },
  land: (D, o, t, p) => {
    D.tone(o, t, 170 * p, 66, 0.11, 0.34);
    D.puff(o, t, 1200, 320, 0.07, 0.15);
  },
  boing: (D, o, t, p) => {
    D.tone(o, t, 128 * p, 300 * p, 0.62, 0.42, { type: 'triangle', bend: 0.35, wob: [0.42, 19, 9, 0.03], a: 0.006 });
    D.tone(o, t, 256 * p, 600 * p, 0.35, 0.1, { bend: 0.4, wob: [0.3, 19, 10] });
    D.puff(o, t, 380, 900, 0.09, 0.18, { q: 2 });
  },
  squish: (D, o, t, p) => {
    D.puff(o, t, 1400 * p, 260 * p, 0.2, 0.34, { q: 3.2, a: 0.012 });
    D.tone(o, t + 0.03, 330 * p, 130 * p, 0.14, 0.16, { wob: [0.2, 31] });
    D.tone(o, t + 0.14, 240 * p, 560 * p, 0.08, 0.12);
  },
  squirt: (D, o, t, p) => {
    D.puff(o, t, 900 * p, 3400 * p, 0.36, 0.3, { q: 1.6, a: 0.02 });
    D.puff(o, t, 420, 700, 0.3, 0.2, { q: 5 });
    for (let i = 0; i < 4; i++) D.tone(o, t + 0.12 + i * 0.07, (420 + 160 * i) * p, (800 + 210 * i) * p, 0.06, 0.09);
  },
  soaked: (D, o, t, p) => {
    for (let i = 0; i < 5; i++) D.tone(o, t + i * 0.075, (240 + 34 * i) * p, (420 + 70 * i) * p, 0.09, 0.16);
    D.puff(o, t, 420, 260, 0.36, 0.12, { q: 2 });
  },
  plop: (D, o, t, p) => {
    D.tone(o, t, 190 * p, 760 * p, 0.12, 0.42, { a: 0.008 });
    D.puff(o, t, 600, 1700, 0.08, 0.12);
    D.tone(o, t + 0.13, 420 * p, 980 * p, 0.07, 0.1);
  },
  bubble: (D, o, t, p) => D.tone(o, t, 330 * p, 900 * p, 0.075, 0.16, { a: 0.006 }),
  splash: (D, o, t, p) => {
    D.puff(o, t, 700, 2600, 0.5, 0.36, { q: 0.8, a: 0.01 });
    D.tone(o, t, 150, 520 * p, 0.22, 0.4);
    for (let i = 0; i < 5; i++) D.tone(o, t + 0.16 + i * 0.075, 300 + 280 * random(), 700 + 500 * random(), 0.08, 0.1);
  },
  bead: (D, o, t, p) => {
    D.tone(o, t, 1175 * p, 1175 * p, 0.34, 0.15, { a: 0.002 });
    D.tone(o, t, 3525 * p, 3525 * p, 0.1, 0.05);
    D.tone(o, t + 0.045, 1760 * p, 1760 * p, 0.26, 0.08);
  },
  heal: (D, o, t) =>
    [74, 78, 81, 86].forEach((n, i) => {
      D.tone(o, t + i * 0.07, hz(n), hz(n), 0.4, 0.15, { type: 'triangle' });
      D.tone(o, t + i * 0.07, hz(n + 12), hz(n + 12), 0.2, 0.05);
    }),
  hurt: (D, o, t) => {
    D.tone(o, t, 430, 130, 0.24, 0.3, { type: 'square', low: 1100, wob: [0.1, 24] });
    D.puff(o, t, 1500, 300, 0.12, 0.26);
  },
  ko: (D, o, t) => {
    D.puff(o, t, 1300, 130, 0.5, 0.5, { q: 0.6 });
    D.tone(o, t, 170, 42, 0.42, 0.5);
    for (let i = 0; i < 6; i++)
      D.tone(o, t + 0.1 + i * 0.05, 900 + 700 * random(), 700, 0.07, 0.07, { type: 'square', low: 2600 });
  },
  hit: (D, o, t, p) => {
    D.tone(o, t, 260 * p, 78, 0.12, 0.46, { type: 'triangle' });
    D.puff(o, t, 2100, 420, 0.07, 0.36);
    D.tone(o, t + 0.01, 520 * p, 410 * p, 0.09, 0.1, { type: 'square', low: 1800 });
  },
  punch: (D, o, t, p) => D.puff(o, t, 420 * p, 1500 * p, 0.13, 0.42, { q: 1.1, a: 0.02 }),
  clink: (D, o, t, p) => {
    for (const [f, g] of [
      [2093, 0.15],
      [3322, 0.1],
      [4974, 0.06],
    ])
      D.tone(o, t, f * p, f * p, 0.32, g);
    D.puff(o, t, 4200, 2600, 0.04, 0.14);
  },
  tink: (D, o, t, p) => {
    D.tone(o, t, 2637 * p, 2610 * p, 0.14, 0.12);
    D.tone(o, t, 4699 * p, 4699 * p, 0.07, 0.05);
  },
  jar: (D, o, t) => {
    D.puff(o, t, 5200, 2600, 0.22, 0.34, { q: 0.8 });
    for (let i = 0; i < 9; i++) {
      const f = 1900 + 3600 * random();
      D.tone(o, t + 0.02 + random() * 0.28, f, f, 0.12 + 0.12 * random(), 0.07);
    }
    D.tone(o, t, 340, 900, 0.08, 0.22);
  },
  // A little one laughs: five short vowels that tumble upwards.
  giggle: (D, o, t, p) => {
    let u = t;
    for (let i = 0; i < 6; i++) {
      const f = (620 + 70 * (i % 3) + 34 * i) * p;
      D.tone(o, u, f * 1.2, f * 0.9, 0.085, 0.17, { type: 'triangle', a: 0.012, wob: [0.05, 40] });
      D.tone(o, u, f * 2.4, f * 1.9, 0.07, 0.05, { a: 0.012 });
      u += 0.095 - i * 0.004;
    }
  },
  friend: (D, o, t) => {
    VOICES.peep(D, o, t, 1);
    VOICES.peep(D, o, t + 0.15, 1.3);
    VOICES.giggle(D, o, t + 0.34, 1.15);
    VOICES.boing(D, o, t + 0.05, 1.3);
  },
  // A hidden one: knuckles on glass, and a small rubber duck that is pressed and let go.
  knock: (D, o, t, p) => {
    for (const [u, g] of [
      [0, 1],
      [0.16, 0.8],
      [0.42, 1.1],
    ]) {
      D.tone(o, t + u, 1480 * p, 1400 * p, 0.09, 0.22 * g, { a: 0.001 });
      D.tone(o, t + u, 3300 * p, 3250 * p, 0.05, 0.09 * g, { a: 0.001 });
      D.puff(o, t + u, 2600, 1700, 0.02, 0.22 * g);
    }
  },
  peep: (D, o, t, p) => {
    D.tone(o, t, 700 * p, 1250 * p, 0.09, 0.2, { type: 'triangle', a: 0.01 });
    D.tone(o, t, 1400 * p, 2500 * p, 0.08, 0.06, { a: 0.01 });
    D.tone(o, t + 0.09, 1200 * p, 760 * p, 0.1, 0.12, { type: 'triangle', a: 0.012 });
  },
  check: (D, o, t) => {
    D.tone(o, t, 180, 520, 0.18, 0.3, { wob: [0.25, 22] });
    [69, 74, 78, 81].forEach((n, i) => {
      D.tone(o, t + 0.14 + i * 0.09, hz(n), hz(n), 0.7, 0.15, { type: 'triangle' });
      D.tone(o, t + 0.14 + i * 0.09, hz(n + 12) * 1.003, hz(n + 12), 0.5, 0.06);
    });
  },
  fall: (D, o, t) => {
    D.tone(o, t, 900, 170, 0.5, 0.18, { type: 'triangle', wob: [0.03, 9] });
    VOICES.splash(D, o, t + 0.34, 0.8);
  },
  clap: (D, o, t) => {
    D.puff(o, t, 1500, 700, 0.12, 0.5, { q: 0.7 });
    D.tone(o, t, 210, 95, 0.16, 0.4);
    D.puff(o, t + 0.05, 900, 300, 0.25, 0.14);
  },
  groan: (D, o, t, p) => {
    D.tone(o, t, 74 * p, 118 * p, 1.1, 0.3, { type: 'sawtooth', low: 520, q: 4, a: 0.12, wob: [0.1, 6, 13, 0.6] });
    D.tone(o, t + 0.2, 640 * p, 880 * p, 0.7, 0.045, { type: 'sawtooth', low: 1900, q: 6, a: 0.2, wob: [0.05, 21] });
    D.puff(o, t + 0.9, 2600, 900, 0.5, 0.16, { a: 0.05 });
  },
  creak: (D, o, t, p) =>
    D.tone(o, t, 310 * p, 420 * p, 0.42, 0.13, {
      type: 'sawtooth',
      low: 1500,
      q: 7,
      a: 0.05,
      wob: [0.13, 17, 31, 0.8],
    }),
  // The slime breathes in: a warning that can be heard behind one's back, on a telephone too.
  breath: (D, o, t, p) => {
    D.puff(o, t, 520 * p, 1700 * p, 1.7, 0.42, { q: 1.4, a: 0.7 });
    D.tone(o, t, 175 * p, 330 * p, 1.7, 0.3, { type: 'triangle', a: 0.6, wob: [0.05, 5] });
    D.tone(o, t, 352 * p, 655 * p, 1.6, 0.1, { type: 'triangle', a: 0.8, wob: [0.04, 6] });
    for (let i = 0; i < 8; i++) D.tone(o, t + 0.4 + i * 0.15, (260 + 45 * i) * p, (560 + 95 * i) * p, 0.1, 0.2);
  },
  sigh: (D, o, t) => {
    D.puff(o, t, 1300, 420, 1.9, 0.26, { q: 1.6, a: 0.25 });
    D.tone(o, t, 310, 150, 1.7, 0.22, { type: 'triangle', a: 0.3, wob: [0.03, 4] });
    for (let i = 0; i < 4; i++) D.tone(o, t + 0.5 + i * 0.27, 620 - 80 * i, 380 - 50 * i, 0.12, 0.09);
  },
  sling: (D, o, t) => {
    D.tone(o, t, 140, 460, 0.16, 0.34, { type: 'triangle', wob: [0.3, 27] });
    D.puff(o, t + 0.05, 500, 1900, 0.35, 0.16, { a: 0.08 });
  },
  drain: (D, o, t) => {
    D.tone(o, t, 96, 27, 5.5, 0.55, { a: 0.2, wob: [0.1, 4, 1.5, 0.8] });
    D.puff(o, t, 160, 900, 6.5, 0.55, { q: 0.5, a: 1.2 });
    for (let i = 0; i < 26; i++) D.tone(o, t + 0.6 + i * 0.21, 110 + 160 * random(), 260 + 300 * random(), 0.16, 0.13);
    VOICES.groan(D, o, t, 0.6);
    D.puff(o, t, 420, 1100, 6, 0.3, { q: 1.1, a: 0.8 });
    D.tone(o, t + 0.2, 720, 230, 4.6, 0.13, { type: 'triangle', a: 0.5, wob: [0.16, 3, 7, 1] });
    for (let i = 0; i < 9; i++) D.tone(o, t + 4.2 + i * 0.13 * (1 + i * 0.12), 520 - 22 * i, 300 - 14 * i, 0.11, 0.2);
  },
  door: (D, o, t) => {
    D.tone(o, t, 88, 60, 0.5, 0.4, { type: 'triangle' });
    D.puff(o, t, 340, 210, 0.6, 0.26, { q: 2, a: 0.1 });
    D.tone(o, t + 0.5, 150, 66, 0.2, 0.4);
  },
  stamp: (D, o, t, p) => {
    D.tone(o, t, 120 * p, 36, 0.36, 0.6);
    D.tone(o, t, 560 * p, 170 * p, 0.16, 0.3, { type: 'triangle' });
    D.puff(o, t, 1500, 420, 0.12, 0.26);
    D.puff(o, t, 800, 160, 0.2, 0.4);
    D.puff(o, t + 0.1, 3600, 1500, 0.4, 0.09, { a: 0.05 });
  },
  hiss: (D, o, t, p) => D.puff(o, t, 3800 * p, 1900, 0.5, 0.2, { q: 0.8, a: 0.03 }),
  gulp: (D, o, t, p) => {
    for (let i = 0; i < 3; i++) D.tone(o, t + i * 0.17, 210 * p, 88 * p, 0.13, 0.36, { a: 0.012 });
  },
  burp: (D, o, t, p) => {
    D.tone(o, t, 96 * p, 58 * p, 0.62, 0.42, { type: 'sawtooth', low: 460, q: 5, a: 0.03, wob: [0.34, 26, 17, 0.7] });
    D.puff(o, t, 300, 170, 0.5, 0.14, { q: 3 });
  },
  snore: (D, o, t) => {
    D.tone(o, t, 66, 84, 0.9, 0.24, { type: 'sawtooth', low: 330, q: 3, a: 0.35, wob: [0.2, 22] });
    D.tone(o, t + 1.05, 880, 560, 0.6, 0.05, { a: 0.1 });
  },
  // ---- what a bully says and does before he strikes, and after
  ratchet: (D, o, t, p) => {
    for (let i = 0; i < 9; i++) {
      const u = t + 0.05 * i + 0.012 * i * (9 - i) * 0.3,
        f = (380 + 85 * i) * p;
      D.tone(o, u, f * 1.5, f, 0.035, 0.2 + 0.012 * i, { type: 'square', low: 2600 });
    }
    D.tone(o, t, 210 * p, 520 * p, 0.52, 0.13, { type: 'sawtooth', low: 1500, q: 4, a: 0.1, wob: [0.05, 26] });
  },
  hm: (D, o, t, p) => {
    D.tone(o, t, 205 * p, 190 * p, 0.17, 0.26, { type: 'sawtooth', low: 900, q: 4, a: 0.03 });
    D.tone(o, t + 0.21, 235 * p, 390 * p, 0.26, 0.28, { type: 'sawtooth', low: 1200, q: 4, a: 0.03, bend: 0.8 });
  },
  dizzy: (D, o, t, p) => {
    for (let i = 0; i < 9; i++) {
      const f = [1319, 1568, 1976, 1568][i % 4] * p;
      D.tone(o, t + i * 0.13, f, f, 0.24, 0.11);
      D.tone(o, t + i * 0.13, f * 2.76, f * 2.76, 0.07, 0.035);
    }
    D.tone(o, t, 520 * p, 330 * p, 1.1, 0.07, { type: 'triangle', wob: [0.18, 5, 4, 1], a: 0.05 });
  },
  ow: (D, o, t, p) => {
    D.tone(o, t, 330 * p, 470 * p, 0.1, 0.24, { type: 'sawtooth', low: 1500, q: 3, a: 0.012 });
    D.tone(o, t + 0.1, 460 * p, 210 * p, 0.24, 0.26, { type: 'sawtooth', low: 1100, q: 3, wob: [0.05, 14] });
  },
  tada: (D, o, t) =>
    [
      [0, 62, 66, 69],
      [0.13, 62, 66, 69],
      [0.26, 66, 69, 74, 78],
    ].forEach(([u, ...ns], k) =>
      ns.forEach((n) => {
        D.tone(o, t + 0.3 + u, hz(n), hz(n), k < 2 ? 0.14 : 0.8, 0.1, { type: 'sawtooth', low: 2200, a: 0.012 });
        D.tone(o, t + 0.3 + u, hz(n + 12), hz(n + 12), k < 2 ? 0.1 : 0.5, 0.05, { type: 'triangle' });
      }),
    ),
  grand: (D, o, t) => {
    [
      [0, 38, 50, 57, 62, 66],
      [0.3, 43, 55, 59, 62, 67],
      [0.6, 45, 57, 61, 64, 69],
      [1.0, 38, 50, 62, 66, 69, 74, 78],
    ].forEach(([u, ...ns], k) =>
      ns.forEach((n) =>
        D.tone(o, t + 0.4 + u, hz(n), hz(n), k < 3 ? 0.3 : 1.8, n < 52 ? 0.17 : 0.085, {
          type: 'sawtooth',
          low: n < 52 ? 700 : 2000,
          a: 0.02,
        }),
      ),
    );
    VOICES.secret(D, o, t + 1.5);
  },
  stab: (D, o, t) => {
    for (const n of [38, 50, 57, 62, 63, 69])
      D.tone(o, t, hz(n) * 1.02, hz(n), 0.9, 0.12, { type: 'sawtooth', low: 1900, a: 0.006, bend: 0.1 });
    D.tone(o, t, 180, 45, 0.5, 0.5);
    D.puff(o, t, 5200, 2600, 0.5, 0.14, { type: 'highpass' });
  },
  squeak: (D, o, t, p) => {
    D.tone(o, t, 700 * p, 1500 * p, 0.1, 0.22, { type: 'triangle', a: 0.008, wob: [0.06, 38] });
    D.tone(o, t + 0.1, 1500 * p, 880 * p, 0.17, 0.2, { type: 'triangle', wob: [0.05, 30] });
    D.puff(o, t, 2200, 3400, 0.2, 0.06);
  },
  clack: (D, o, t, p) => {
    D.tone(o, t, 420 * p, 240 * p, 0.1, 0.4, { type: 'triangle' });
    D.tone(o, t, 1260 * p, 1180 * p, 0.12, 0.12);
    D.puff(o, t, 2600, 700, 0.06, 0.34);
    D.tone(o, t, 105, 60, 0.12, 0.3);
  },
  gong: (D, o, t, p) => {
    for (const [m, g, d] of [
      [1, 0.26, 2.2],
      [1.48, 0.13, 1.8],
      [2.02, 0.12, 1.5],
      [2.74, 0.09, 1.1],
      [3.9, 0.06, 0.7],
    ])
      D.tone(o, t, 196 * m * p, 194 * m * p, d, g, { wob: [0.006, 5, 5, 1], a: 0.006 });
    D.puff(o, t, 1800, 600, 0.12, 0.22);
  },
  gold: (D, o, t) => {
    D.tone(o, t, 1500, 240, 0.42, 0.16, { type: 'triangle', bend: 1 });
    VOICES.boing(D, o, t + 0.42, 1.2);
    VOICES.boing(D, o, t + 0.92, 1.6);
    VOICES.peep(D, o, t + 1.2, 0.9);
    VOICES.peep(D, o, t + 1.36, 1.2);
    VOICES.giggle(D, o, t + 1.55, 0.95);
  },
  // Guzzler pulls: down in the throat, with a rattle, and a slurp at the end. Not the clean breath of a lung.
  pull: (D, o, t, p) => {
    D.tone(o, t, 62 * p, 128 * p, 1.4, 0.34, { type: 'sawtooth', low: 420, q: 5, a: 0.25, wob: [0.22, 15, 27, 0.8] });
    D.puff(o, t, 240 * p, 900 * p, 1.4, 0.3, { q: 2.6, a: 0.5 });
    for (let i = 0; i < 7; i++) D.puff(o, t + 0.3 + i * 0.15, 700 + 90 * i, 1300 + 90 * i, 0.06, 0.16, { q: 3 });
    D.tone(o, t + 1.35, 380 * p, 900 * p, 0.13, 0.18);
  },
  gift: (D, o, t) =>
    [
      [0, 62, 69, 74],
      [0.2, 66, 74, 78],
    ].forEach(([u, ...ns]) =>
      ns.forEach((n, i) => {
        D.tone(o, t + u, hz(n), hz(n), 0.55, i ? 0.08 : 0.13, { type: 'triangle', a: 0.02 });
        D.tone(o, t + u, hz(n + 12), hz(n + 12), 0.25, 0.03);
      }),
    ),
  // One tooth of a ratchet, while something carries him.
  tooth: (D, o, t, p) => {
    D.tone(o, t, 523 * p, 494 * p, 0.09, 0.2, { type: 'triangle', a: 0.002 });
    D.tone(o, t, 1568 * p, 1480 * p, 0.03, 0.1, { type: 'square', low: 3000 });
    D.puff(o, t, 2600, 1500, 0.02, 0.12);
  },
  clamp: (D, o, t, p) => {
    D.tone(o, t, 260 * p, 95, 0.14, 0.42, { type: 'triangle' });
    D.puff(o, t, 1100, 380, 0.13, 0.32);
    D.puff(o, t + 0.09, 3600, 1700, 0.5, 0.13, { a: 0.05 });
  },
  burst: (D, o, t, p) => {
    D.tone(o, t, 520 * p, 150, 0.1, 0.4, { type: 'square', low: 1700 });
    D.puff(o, t, 3200, 900, 0.7, 0.32, { q: 0.7 });
    for (let i = 0; i < 4; i++) D.tone(o, t + 0.05 + i * 0.05, 1700 - 200 * i, 1500 - 200 * i, 0.09, 0.07);
  },
  // Air under a dress: a card turns, a door of paper.
  sweep: (D, o, t, p) => D.puff(o, t, 380 * p, 2600 * p, 0.42, 0.26, { q: 0.9, a: 0.16 }),
  pop: (D, o, t, p) => {
    D.tone(o, t, 320 * p, 1300 * p, 0.06, 0.36);
    D.puff(o, t, 2100, 900, 0.05, 0.2);
  },
  chime: (D, o, t, p) => {
    D.tone(o, t, 587 * p, 587 * p, 1.1, 0.16);
    D.tone(o, t, 587 * 2.76 * p, 587 * 2.76 * p, 0.6, 0.06);
    D.tone(o, t, 587 * 5.4 * p, 587 * 5.4 * p, 0.25, 0.03);
  },
  rattle: (D, o, t) => {
    for (let i = 0; i < 8; i++) VOICES.tink(D, o, t + i * 0.035 + random() * 0.02, 0.6 + 0.5 * random());
  },
  whirr: (D, o, t, p) => {
    D.tone(o, t, 170 * p, 90 * p, 0.8, 0.14, { type: 'triangle', wob: [0.4, 26, 8] });
    D.puff(o, t, 900, 380, 0.7, 0.1, { a: 0.05 });
  },
  click: (D, o, t, p) => {
    D.tone(o, t, 900 * p, 500 * p, 0.03, 0.2, { type: 'square', low: 2400 });
    D.puff(o, t, 3000, 1500, 0.02, 0.18);
  },
  whee: (D, o, t, p) => D.tone(o, t, 520 * p, 1180 * p, 0.62, 0.15, { type: 'triangle', a: 0.05, wob: [0.06, 13] }),
  sorry: (D, o, t) =>
    [64, 62, 57].forEach((n, i) =>
      D.tone(o, t + i * 0.2, hz(n) * 1.02, hz(n) * 0.97, 0.26, 0.2, { type: 'triangle', wob: [0.03, 7], a: 0.02 }),
    ),
  secret: (D, o, t) =>
    [81, 86, 85, 90, 93].forEach((n, i) => {
      D.tone(o, t + i * 0.11, hz(n), hz(n), 0.9, 0.1);
      D.tone(o, t + i * 0.11, hz(n + 19), hz(n + 19), 0.3, 0.03);
    }),
  fanfare: (D, o, t) => {
    const b = 0.145;
    for (const [s, l, ...ns] of [
      [0, 1, 62, 66, 69],
      [1.5, 0.5, 62, 66, 69],
      [2, 1, 64, 67, 71],
      [3, 1.5, 66, 69, 74],
      [5, 0.5, 67, 71, 76],
      [5.5, 0.5, 69, 73, 78],
      [6, 5, 69, 74, 78, 81],
    ])
      for (const n of ns) {
        D.tone(o, t + s * b * 2, hz(n), hz(n), l * b * 2 + 0.25, 0.1, {
          type: 'sawtooth',
          low: 2100,
          a: 0.015,
          hold: l * b * 1.6,
        });
        D.tone(o, t + s * b * 2, hz(n - 12), hz(n - 12), l * b * 2 + 0.2, 0.07, { type: 'triangle' });
      }
    for (let i = 0; i < 12; i++)
      D.tone(
        o,
        t + 1.75 + i * 0.06,
        hz(74 + [0, 4, 7, 12][i % 4] + 12 * ((i / 4) | 0)),
        hz(74 + [0, 4, 7, 12][i % 4] + 12 * ((i / 4) | 0)),
        0.35,
        0.06,
      );
  },
};
// event: [voice, loudness, pitch or (e) => pitch, shortest pause]
const HEAR = {
  jump: ['jump', 1.9],
  handup: ['handup', 1.1],
  bounce: ['boing', 0.75, (e) => 0.75 + min(0.6, (e.power ?? 1) * 0.12)],
  boing: ['boing', 0.8, (e) => 0.8 + min(0.7, (e.height ?? e.power ?? 2) * 0.09)],
  squish: ['squish', 0.6],
  squirt: ['squirt', 0.75],
  soaked: ['soaked', 0.6],
  plop: ['plop', 0.7],
  pop: ['pop', 0.7],
  blub: ['bubble', 0.8, 0.7],
  heal: ['heal', 0.7],
  hurt: ['hurt', 0.8],
  ko: ['ko', 0.85],
  hit: ['hit', 0.7],
  punch: ['punch', 1.2],
  clink: ['clink', 0.6],
  jar: ['jar', 0.85],
  friend: ['friend', 0.8],
  check: ['check', 0.75],
  fall: ['fall', 0.7],
  clap: ['clap', 0.75],
  caught: ['clap', 0.8, 1.2],
  catch: ['clap', 0.7, 1.2],
  tap: ['groan', 0.35, 1.7],
  valve: ['groan', 0.9, (e) => 0.8 + 0.16 * (e.n ?? 1)],
  sling: ['sling', 0.7],
  drain: ['drain', 1],
  chute: ['secret', 0.6],
  creak: ['creak', 0.7],
  grate: ['door', 0.8],
  hatch: ['door', 0.8],
  dooropen: ['door', 0.7],
  doorshut: ['door', 0.8, 0.8],
  door: ['door', 0.7],
  wake: ['burp', 0.6, 1.5],
  wind: ['ratchet', 0.75, (e) => (e.kind === 'boxer' || e.foe?.big ? 0.7 : 1)],
  notice: ['hm', 0.7, (e) => (e.foe?.big ? 0.6 : 1)],
  stun: ['dizzy', 0.7],
  ouch: ['ow', 0.6, 0.8],
  beaten: ['tada', 0.65],
  bossKO: ['ko', 1],
  laugh: ['giggle', 0.9, 0.45],
  guzzler: ['grand', 0.9],
  clamp: ['clamp', 0.6],
  haul: ['squish', 0.7, 1.3],
  grab: ['squish', 0.35, 1.7],
  squeak: ['squeak', 0.8, (e) => 1 + 0.16 * (e.n ?? 0)],
  domino: ['clack', 0.8, (e) => 2 ** ([0, 2, 4, 7, 9, 12][min(5, e.n ?? 0)] / 12)],
  gong: ['gong', 0.9],
  jet: ['squirt', 0.8, 0.8],
  pan: ['creak', 0.7, 0.75],
  seam: ['burst', 0.85],
  slam: ['stamp', 0.6, 1.5],
  fling: ['sling', 0.5],
  film: ['sweep', 0.5],
  filmend: ['sweep', 0.4, 0.8],
  edge: ['creak', 0.25, 1.6],
  clack: ['clack', 0.6, 1.2],
  jackpot: ['fanfare', 0.6],
  spill: ['rattle', 0.8, 1.3],
  topper: ['tada', 0.6],
  twin: ['giggle', 0.8, 0.8],
  whirl: ['whee', 0.8, 0.9],
  dark: ['sweep', 0.8, 0.5],
  swell: ['breath', 0.7, 1.3],
  vain: ['whee', 0.7, 0.8],
  stuck: ['creak', 0.7, 1.2],
  swivel: ['whirr', 0.8, 0.8],
  free: ['tada', 0.7],
  sawRev: ['ratchet', 0.7, 1.35],
  sawGo: ['whirr', 0.9, 1.3],
  sawStop: ['creak', 0.6, 1.5],
  sawStuck: ['boing', 0.6, 0.7],
  snore: ['snore', 0.7],
  suck: ['pull', 0.75],
  gulp: ['gulp', 0.8],
  cough: ['burp', 0.6, 2.2],
  burp: ['burp', 0.95],
  flop: ['stamp', 0.7, 1.4],
  turn: ['creak', 0.4, 1.3],
  spray: ['hiss', 0.7],
  spit: ['hiss', 0.5, 1.3],
  hiss: ['hiss', 0.6],
  puff: ['hiss', 0.4, 0.8],
  lock: ['clink', 0.7, 0.6],
  stamp: ['stamp', 0.9],
  press: ['grand', 0.9],
  flatten: ['stamp', 0.7, 1.3],
  flat: ['squish', 0.8, 0.7],
  workers: ['friend', 0.7],
  glove: ['boing', 0.5, 1.5],
  disarmed: ['sorry', 0.6, 1],
  surrender: ['sorry', 0.8],
  helper: ['giggle', 0.4, 0.7],
  hook: ['creak', 0.5, 1.8],
  cable: ['whirr', 0.5, 1.6],
  whirr: ['whirr', 0.6, (e) => 0.8 + min(1, (e.power ?? 1) * 0.3)],
  chime: ['chime', 0.7, (e) => [1, 1.2, 1.5, 1.8, 2.2][(e.n ?? 0) % 4]],
  gum: ['rattle', 0.8],
  sluice: ['door', 0.6, 1],
  scale: ['chime', 0.5, (e) => (e.up ? 1.5 : 1)],
  dial: ['click', 0.6],
  gurgle: ['soaked', 1.3, 0.75],
  breath: ['breath', 0.45],
  sag: ['creak', 1.5, 0.9],
  smash: ['jar', 0.6],
  blast: ['ko', 0.7],
  boom: ['ko', 1],
  throw: ['punch', 0.7, 0.8],
  ledge: ['step', 0.7],
  hoist: ['jump', 0.4, 0.8],
  skid: ['wetstep', 0.4, 1.4],
  whee: ['whee', 0.6],
  secret: ['secret', 0.8],
  glug: ['gulp', 0.6, 1.3],
  sunk: ['plop', 1.7, 0.8],
  up: ['plop', 0.6, 1.3],
  soak: ['soaked', 0.7, 1.2],
  drench: ['splash', 0.7, 1.3],
  won: ['fanfare', 1],
  basket: ['secret', 0.6],
  tug: ['creak', 0.5],
  yank: ['plop', 0.8],
  gift: ['gift', 0.8],
  stuffed: ['boing', 0.9, 0.55],
  feint: ['boing', 0.45, 1.9],
  gondola: ['creak', 0.8, 0.8],
};

// ---- the tune: 16 bars of 4/4 in sixteenths, a little swung. [bass, chord...]
const BPM = 106,
  S16 = 60 / BPM / 4;
const MINOR = [
  [38, 62, 65, 69],
  [38, 62, 65, 72],
  [34, 62, 65, 69],
  [33, 61, 64, 67],
  [38, 62, 65, 69],
  [41, 60, 65, 69],
  [39, 58, 63, 67],
  [33, 61, 64, 70],
  [43, 58, 62, 65],
  [36, 58, 64, 67],
  [41, 57, 60, 64],
  [34, 58, 62, 65],
  [40, 58, 62, 67],
  [33, 57, 61, 67],
  [38, 57, 62, 65],
  [33, 61, 64, 67],
];
const MAJOR = [
  [38, 62, 66, 69],
  [35, 62, 66, 71],
  [43, 62, 67, 71],
  [45, 61, 64, 69],
  [38, 62, 66, 69],
  [42, 61, 66, 69],
  [43, 59, 62, 67],
  [45, 61, 67, 69],
  [43, 59, 62, 67],
  [45, 61, 64, 69],
  [42, 57, 61, 66],
  [35, 59, 62, 66],
  [40, 59, 64, 67],
  [45, 57, 61, 67],
  [38, 57, 62, 66],
  [45, 61, 64, 67],
];
// The tune itself: [sixteenth, length, note] by bar. go = the gallop on three notes (low, home, high), sl = the slither from a note.
const go = (home, low, high, end = home) => [
    [0, 3, home],
    [4, 1, low],
    [6, 2, home],
    [8, 3, high],
    [12, 2, end],
  ],
  sl = (a, b, c, d, long = 5) => [
    [0, 2, a],
    [2, 2, b],
    [4, 2, c],
    [6, long, d],
  ];
const AIR = [
  go(74, 69, 77),
  sl(77, 76, 75, 74),
  go(74, 70, 77),
  sl(76, 74, 73, 69),
  go(74, 69, 77),
  [...sl(81, 79, 78, 77), [14, 1, 74]],
  go(75, 70, 79),
  [
    [0, 2, 76],
    [4, 2, 73],
    [8, 5, 69],
  ],
  go(74, 70, 79),
  sl(79, 77, 76, 72),
  go(72, 69, 77),
  sl(77, 76, 75, 74),
  go(70, 67, 76, 74),
  [
    [0, 2, 73],
    [2, 2, 74],
    [4, 2, 76],
    [6, 2, 79],
    [8, 5, 76],
  ],
  sl(77, 76, 75, 74, 8),
  [
    [10, 1, 69],
    [12, 1, 71],
    [14, 1, 73],
  ],
];
const AIR_DAY = [
  go(74, 69, 78),
  sl(78, 77, 76, 74),
  go(74, 71, 79),
  sl(76, 74, 73, 69),
  go(74, 69, 78),
  [...sl(81, 80, 79, 78), [14, 1, 74]],
  go(74, 71, 79, 76),
  [
    [0, 2, 76],
    [4, 2, 73],
    [8, 5, 69],
  ],
  go(74, 71, 79),
  sl(79, 78, 76, 73),
  go(73, 69, 78),
  sl(78, 77, 76, 74),
  go(71, 67, 76, 74),
  [
    [0, 2, 73],
    [2, 2, 74],
    [4, 2, 76],
    [6, 2, 79],
    [8, 5, 76],
  ],
  sl(78, 77, 76, 74, 8),
  [
    [10, 1, 69],
    [12, 1, 71],
    [14, 1, 73],
  ],
];
const DAY = (n) => ({ 77: 78, 70: 71, 82: 83 })[n] ?? n; // the middle part by day
// The middle part: eight bars with long breath, sung by a toy trumpet.
const MINOR_B = [
    [34, 58, 62, 65],
    [36, 60, 64, 67],
    [41, 57, 60, 65],
    [38, 57, 62, 65],
    [43, 58, 62, 67],
    [39, 58, 63, 67],
    [33, 57, 61, 64],
    [33, 61, 64, 67],
  ],
  MAJOR_B = [
    [43, 59, 62, 66],
    [45, 61, 64, 69],
    [42, 57, 61, 66],
    [35, 59, 62, 66],
    [40, 59, 64, 67],
    [43, 59, 62, 67],
    [45, 57, 61, 64],
    [45, 61, 64, 67],
  ];
const AIR_B = [
  [
    [0, 3, 74],
    [4, 3, 77],
    [8, 6, 82],
  ],
  [
    [0, 3, 81],
    [4, 3, 79],
    [8, 6, 76],
  ],
  [
    [0, 3, 77],
    [4, 1, 76],
    [6, 1, 77],
    [8, 6, 81],
  ],
  [
    [2, 1, 81],
    [4, 1, 79],
    [6, 1, 77],
    [8, 6, 74],
  ],
  [
    [0, 3, 79],
    [4, 3, 82],
    [8, 4, 86],
    [13, 1, 82],
  ],
  [
    [0, 3, 79],
    [4, 3, 74],
    [8, 6, 70],
  ],
  [
    [0, 2, 69],
    [3, 1, 73],
    [6, 2, 76],
    [10, 1, 79],
    [12, 3, 81],
  ],
  [
    [0, 2, 73],
    [8, 1, 69],
    [10, 1, 73],
    [12, 1, 76],
    [14, 1, 79],
  ],
];
const AIR_B_DAY = AIR_B.map((l) => l.map(([s, d, n]) => [s, d, DAY(n)]));
const FORM = 56 * 16,
  FAST = 118; // A A B A; tempo with a boss
const plan = (step, day) => {
  const bar = floor(step / 16) % 56,
    b = bar >= 32 && bar < 40,
    k = b ? bar - 32 : bar % 16,
    round = bar < 16 ? 0 : bar < 32 ? 1 : b ? 2 : 3;
  return {
    bar: k,
    b,
    round,
    chord: b ? (day ? MAJOR_B : MINOR_B)[k] : (day ? MAJOR : MINOR)[k],
    air: b ? (day ? AIR_B_DAY : AIR_B)[k] : (day ? AIR_DAY : AIR)[(bar >= 40 ? bar - 40 : bar) % 16],
  };
};
export const LAYERS = ['bass', 'mallet', 'drums', 'air', 'pad', 'glass', 'dread', 'rush'];
const MIX = {
  p1: [0.7, 0.7, 0, 0.6, 0.25, 0.4, 0, 0],
  p2: [0.75, 0.7, 0.25, 0.42, 0.2, 0.15, 0, 0],
  p3: [0.7, 0.55, 0.66, 0.8, 0, 0, 0, 0],
  p4: [0.7, 0.62, 0.6, 0.85, 0.25, 0, 0, 0],
  p5: [0.44, 0.34, 0.38, 0.5, 0.42, 0.32, 0, 0],
  p6: [0.7, 0.6, 0.72, 0.75, 0.4, 0.35, 0, 0.3],
  top: [0.3, 0.3, 0, 0.62, 0.6, 0.5, 0, 0],
  slide: [0.95, 0.9, 1, 1.1, 0.5, 0.75, 0, 1],
  home: [0.55, 0.3, 0.2, 0.8, 0.8, 0.5, 0, 0],
  secret: [0, 0.3, 0, 0, 0.75, 0.9, 0, 0],
  boss: [0.5, 0.3, 0.75, 0, 0.12, 0, 0.72, 0.5],
  quiet: [0, 0.16, 0, 0, 0.5, 0.5, 0, 0],
};
const OPENS = { p1: 1, p2: 1, p3: 1, p4: 1, p5: 1, p6: 1, slide: 1, home: 1 }; // these are announced by a fill

// Whose voice sings the tune in which part: (desk, where to, time, note, seconds). All about equally loud.
const LEAD = {
  p1: (D, o, t, n, l) => {
    D.tone(o, t, hz(n) * 0.72, hz(n), l + 0.35, 0.17, { bend: 0.06, a: 0.003 });
    D.tone(o, t, hz(n) * 4, hz(n) * 4, 0.14, 0.035, { a: 0.002 });
    D.tone(o, t + 0.02, hz(n + 12), hz(n + 12), 0.22, 0.045);
  }, // drops on glass
  p2: (D, o, t, n, l) => {
    D.tone(o, t, hz(n), hz(n), l + 0.16, 0.17, { a: 0.018, hold: l * 0.8, wob: [0.007, 5.4, 6, 1] });
    D.tone(o, t, hz(n), hz(n), l + 0.1, 0.05, { type: 'triangle', a: 0.02 });
    D.puff(o, t, hz(n), hz(n), l + 0.05, 0.03, { q: 9 });
  }, // a whistle
  p3: (D, o, t, n, l) => {
    D.tone(o, t, hz(n) * 0.97, hz(n), l + 0.06, 0.105, {
      type: 'sawtooth',
      low: 1250,
      q: 3.5,
      a: 0.014,
      bend: 0.15,
      hold: l * 0.75,
    });
    D.tone(o, t, hz(n - 12), hz(n - 12), l + 0.05, 0.07, { type: 'square', low: 900, a: 0.012 });
  }, // a trumpet with a plug
  p4: (D, o, t, n, l) => {
    D.tone(o, t, hz(n), hz(n), l + 0.5, 0.14, { a: 0.002, wob: [0.004, 7, 7, 1] });
    D.tone(o, t, hz(n) * 3.98, hz(n) * 3.98, 0.2, 0.05, { a: 0.001 });
    D.tone(o, t, hz(n) * 9.2, hz(n) * 9.2, 0.04, 0.02, { a: 0.001 });
  }, // steel bars
  p5: (D, o, t, n, l) => {
    D.puff(o, t, hz(n), hz(n), l + 0.2, 0.15, { q: 14, a: 0.05 });
    D.tone(o, t, hz(n) * 0.985, hz(n), l + 0.3, 0.15, { a: 0.055, bend: 0.3, hold: l, wob: [0.01, 4.6, 5, 1] });
    D.tone(o, t + 0.03, hz(n - 12), hz(n - 12), l + 0.2, 0.04, { type: 'triangle', a: 0.08 });
  }, // breath over a bottle
  p6: (D, o, t, n, l) => {
    for (const [k, g, w] of [
      [0, 0.075, 'sawtooth'],
      [-12, 0.08, 'sawtooth'],
      [-5, 0.035, 'triangle'],
    ])
      D.tone(o, t, hz(n + k) * 0.985, hz(n + k), l + 0.12, g, {
        type: w,
        low: 1500,
        q: 1,
        a: 0.022,
        bend: 0.15,
        hold: l * 0.8,
      });
  }, // horns
  top: (D, o, t, n, l) => {
    D.tone(o, t, hz(n) * 0.98, hz(n), l + 0.35, 0.15, { a: 0.05, bend: 0.2, hold: l, wob: [0.011, 5, 5.6, 1] });
    D.tone(o, t, hz(n + 12), hz(n + 12), l + 0.3, 0.035, { a: 0.06 });
  }, // somebody whistles alone on a roof
  slide: (D, o, t, n, l) => {
    LEAD.p6(D, o, t, n, l);
    D.tone(o, t, hz(n + 12), hz(n + 12), 0.4, 0.07, { a: 0.002 });
    D.tone(o, t, hz(n + 24), hz(n + 24), 0.14, 0.03, { a: 0.002 });
  }, // everybody
  home: (D, o, t, n, l) => {
    for (const [k, d, g] of [
      [0, 1.004, 0.05],
      [0, 0.996, 0.05],
      [12, 1, 0.022],
      [-12, 1, 0.05],
    ])
      D.tone(o, t, hz(n + k) * d, hz(n + k) * d, l + 0.12, g, { type: 'square', low: 1900, a: 0.03, hold: l * 0.9 });
  }, // a squeeze box
  boss: (D, o, t, n, l) => {
    D.tone(o, t, hz(n - 24) * 0.94, hz(n - 24), l + 0.05, 0.42, {
      type: 'sawtooth',
      low: 760,
      q: 4,
      a: 0.012,
      bend: 0.2,
      hold: l * 0.7,
    });
    D.tone(o, t, hz(n - 12), hz(n - 12), l, 0.1, { type: 'square', low: 1300, a: 0.01 });
  }, // his tuba
};
LEAD.secret = LEAD.quiet = LEAD.p1;
// What beats time: the sound of 2 and 4, and what runs in between. null = nothing.
const KIT = {
  p3: {
    clap: (D, o, t) => {
      for (const f of [1046, 1660, 2480]) D.tone(o, t, f, f * 0.995, 0.11, 0.075, { a: 0.001 });
      D.puff(o, t, 1700, 900, 0.07, 0.2);
    },
  }, // hammer and anvil
  p4: {
    clap: (D, o, t) => {
      D.puff(o, t, 3400, 2100, 0.05, 0.26);
      D.tone(o, t, 1700, 1500, 0.05, 0.12, { type: 'square', low: 2600 });
    },
    hat: (D, o, t, i) => {
      D.tone(o, t, i % 4 ? 2093 : 1568, i % 4 ? 2093 : 1568, 0.03, 0.09, { type: 'square', low: 4000 });
    },
  }, // relays that click
  p5: { clap: null, kick: [0, 3, 8, 11], hat: null }, // a heart
  slide: {
    clap: (D, o, t) => {
      D.puff(o, t, 1700, 900, 0.1, 0.26, { q: 1 });
      D.puff(o, t + 0.014, 1300, 900, 0.09, 0.22, { q: 0.8 });
      D.tone(o, t, 420, 900, 0.05, 0.13);
    },
  },
};
const HOPS = [
  [0, 3, 4, 7, 10, 11, 14],
  [0, 2, 3, 6, 9, 10, 13],
  [0, 4, 6, 8, 12, 14],
  [0, 3, 6, 7, 10, 12, 14, 15],
];
// One sixteenth of all layers. live[i] false: layer i is silent and is not even made. mood picks voice and kit.
const ALL_ = LAYERS.map(() => true);
function playStep(D, bus, step, t, day, mood = 'p2', live = ALL_) {
  const P = plan(step, day),
    { bar, round } = P,
    i = step % 16,
    [b, ...ch] = P.chord,
    N = (o, n, d, g, x) => D.tone(o, t, hz(n), hz(n), d, g, x),
    B = bus,
    kit = KIT[mood] ?? {},
    wetly = mood === 'p1' || mood === 'p5' || mood === 'secret',
    [lBass, lMallet, lDrums, lAir, lPad, lGlass, lDread, lRush] = live;
  if (i % 2) t += S16 * 0.17; // swing
  if (lBass && ([0, 6, 8, 14].includes(i) || (bar % 4 === 3 && i === 11))) {
    const n = b + (i === 6 ? 12 : i === 14 ? 7 : 0);
    D.tone(B.bass, t, hz(n) * 1.5, hz(n), 0.26, 0.55, { type: 'triangle', bend: 0.12, low: 700 });
    D.tone(B.bass, t, hz(n + 12) * 0.8, hz(n + 12) * 1.7, 0.06, 0.12);
  }
  if (lMallet && HOPS[round].includes(i)) {
    const n = ch[(i * 5 + bar + round) % 3] + ((i * 3 + bar + round) % 4 === 0 ? 12 : 0);
    if (wetly) D.tone(B.mallet, t, hz(n) * 0.62, hz(n), 0.24, i === 0 ? 0.24 : 0.17, { a: 0.004, bend: 0.22 });
    else {
      N(B.mallet, n, 0.3, i === 0 ? 0.2 : 0.13, { a: 0.002 });
      N(B.mallet, n + 24, 0.05, 0.05, { a: 0.001 });
    }
  }
  if (lDrums) {
    if ((kit.kick ?? KICK).includes(i)) D.tone(B.drums, t, 150, 48, 0.16, kit.kick && i % 8 ? 0.4 : 0.6);
    if (i % 8 === 4) {
      if (kit.clap) kit.clap(D, B.drums, t);
      else if (kit.clap !== null) {
        D.puff(B.drums, t, 1700, 900, 0.1, 0.26, { q: 1 });
        D.tone(B.drums, t, 420, 900, 0.05, 0.13);
      }
    }
    if (i % 2 === 0) {
      if (kit.hat) kit.hat(D, B.drums, t, i);
      else if (kit.hat !== null)
        D.puff(B.drums, t, 6200, 5200, i % 4 === 2 ? 0.07 : 0.03, i % 4 === 2 ? 0.1 : 0.05, { type: 'highpass' });
    }
    if (kit.hat !== null && (i === 7 || i === 13)) D.tone(B.drums, t, 780, 640, 0.045, 0.12);
    if (bar % 8 === 7 && i > 11) D.tone(B.drums, t, 520 - 60 * (i - 12), 300, 0.09, 0.2);
  }
  // The second time round only the ends of the lines are sung; a second voice joins in the last time. The middle part is always the toy trumpet's.
  const to = mood === 'boss' ? lDread && B.dread : lAir && B.air;
  if (to)
    for (const [s, l, n] of P.air)
      if (s === i) {
        const d = l * S16;
        if (mood === 'boss') LEAD.boss(D, to, t, n, d);
        else if (P.b) {
          N(to, n, d + 0.14, 0.085, {
            type: 'square',
            low: 1700,
            q: 1,
            a: 0.02,
            hold: d * 0.85,
            wob: [0.008, 5.5, 6, 1],
          });
          N(to, n - 12, d + 0.1, 0.08, { type: 'triangle', a: 0.02, hold: d * 0.8 });
        } else if (round !== 1 || bar % 4 > 1) {
          if (round === 3)
            N(
              to,
              ch.reduce((a, c) => (c + 12 < n - 2 && c + 12 > a ? c + 12 : a), ch[0]),
              d + 0.1,
              0.07,
              { type: 'triangle', a: 0.02 },
            );
          (LEAD[mood] ?? LEAD.p2)(D, to, t, n, d);
        }
      }
  if (lPad && i === 0)
    for (const n of ch) {
      D.tone(B.pad, t, hz(n) * 0.998, hz(n) * 0.998, 16 * S16 + 0.7, 0.045, {
        type: 'sawtooth',
        low: 640,
        a: 0.35,
        hold: 12 * S16,
      });
      D.tone(B.pad, t, hz(n) * 1.003, hz(n) * 1.003, 16 * S16 + 0.7, 0.05, {
        type: 'triangle',
        a: 0.45,
        hold: 12 * S16,
      });
    }
  if (lGlass && ((step * 7) % 16 === 5 || (bar % 2 && i === 12))) {
    const n = ch[(step >> 2) % 3] + 24;
    N(B.glass, n, 1.3, 0.07);
    N(B.glass, n + 19, 0.5, 0.018);
  }
  if (lDread) {
    if (!(i % 2)) {
      const n = b + [0, 0, 12, 0, 1, 0, 12, 10][i >> 1];
      D.tone(B.dread, t, hz(n), hz(n), 0.13, 0.26, { type: 'sawtooth', low: 620 + 60 * (bar % 8), q: 3 });
      if (i % 4 === 2) D.tone(B.dread, t, hz(n + 24), hz(n + 24), 0.11, 0.1, { type: 'square', low: 1300 });
    }
    if (i === 0 && bar % 4 === 0) {
      for (const n of [b + 24, b + 25, b + 31])
        D.tone(B.dread, t, hz(n), hz(n) * 0.97, 1.1, 0.08, { type: 'sawtooth', low: 1500, a: 0.05 });
      D.tone(B.dread, t, 70, 36, 0.7, 0.5);
    }
  }
  if (lRush) {
    D.puff(B.rush, t, 5200, 4300, 0.035, i % 4 === 0 ? 0.1 : 0.055, { type: 'highpass' });
    if (i % 4 === 2 || i % 8 === 5) N(B.rush, ch[(i >> 1) % 3] + 12, 0.11, 0.09, { type: 'square', low: 1500 });
  }
}
const KICK = [0, 8];
// The last quarter of a bar before something new: a roll that climbs, and a gulp of air.
const fill = (D, o, t) => {
  for (let i = 0; i < 6; i++) {
    D.tone(o, t + i * S16 * 0.66, 300 + 70 * i, 170 + 40 * i, 0.09, 0.18 + 0.03 * i, { type: 'triangle' });
    D.puff(o, t + i * S16 * 0.66, 2400, 1500, 0.04, 0.1 + 0.02 * i);
  }
  D.puff(o, t, 700, 5200, S16 * 4, 0.11, { a: S16 * 3 });
};
const makeBuses = (D, to = D.music) => Object.fromEntries(LAYERS.map((n) => [n, D.gain(0, to)]));

export default function (ctx) {
  const { L } = ctx,
    H = L.me;
  let D = null,
    bus = null,
    on = true,
    step = 0,
    next = 0,
    forced = null,
    run = 0,
    lastBead = -9,
    beds = null,
    bub = 1,
    ducks = 0,
    low = 0.12,
    rode = null,
    climb = 0,
    teeth = 0,
    id = 'p1',
    level = 1,
    mood = 'p1',
    stood = 0,
    lvl = null,
    again = false,
    now_ = null,
    deep = -99,
    first = 0,
    ride = null;
  const last = {},
    changes = [],
    opened = new Set(['p1']),
    until = LAYERS.map(() => 0),
    live = LAYERS.map(() => false),
    same = new Map();
  const rollers = L.things.filter((t) => t.view === 'wringer' || t.view === 'gatewringer'),
    jets = L.things.filter((t) => t.view === 'jet'),
    mills = L.things.filter((t) => t.view === 'wheel' || t.view === 'stirrer'),
    SOFT = new Set(['mat', 'chute', 'roller', 'cork', 'sponge']),
    duck = (time, to = 0.12) => {
      low = ducks > 0 ? min(low, to) : to;
      ducks = max(ducks, time);
    };
  function wake() {
    if (D) {
      if (D.ac.state === 'suspended' && on) D.ac.resume();
      return;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    try {
      const ac = new A({ latencyHint: 'interactive' });
      D = makeDesk(ac, ac.destination);
      lvl = D.gain(1, D.music);
      bus = makeBuses(D, lvl);
      level = 1;
      now_ = null;
      beds = {
        hall: D.bed(D.fx, 'lowpass', 110),
        roll: D.bed(D.fx, 'bandpass', 210, 2.5),
        wind: D.bed(D.fx, 'bandpass', 700, 0.6),
        slime: D.bed(D.fx, 'bandpass', 330, 1.4),
        jet: D.bed(D.fx, 'bandpass', 2300, 0.8),
        mill: D.bed(D.fx, 'bandpass', 170, 3),
      };
      // What carries him: a motor of two strings behind a filter.
      {
        const g = D.gain(0, D.fx),
          q = ac.createBiquadFilter(),
          a = ac.createOscillator(),
          b = ac.createOscillator(),
          h = D.gain(0.35, q);
        q.type = 'lowpass';
        q.frequency.value = 900;
        q.connect(g);
        a.type = 'triangle';
        b.type = 'sawtooth';
        a.connect(q);
        b.connect(h);
        a.start();
        b.start();
        ride = { g: g.gain, a: a.frequency, b: b.frequency };
      }
      next = first = ac.currentTime + 0.15;
    } catch {
      D = null;
    }
  }
  const turned = (dx, dy, dz) => {
    const e = ctx.camera.matrixWorld.elements;
    return max(-0.75, min(0.75, (dx * e[0] + dy * e[1] + dz * e[2]) / 14));
  };
  function play(name, x, y, z, g = 1, p = 1) {
    if (!D || !on || !VOICES[name]) return;
    const ac = D.ac,
      t = ac.currentTime;
    if (ac.state !== 'running' || t - (last[name] ?? -9) < 0.045) return;
    let far = 0,
      pan = 0;
    if (x !== undefined) {
      const dx = x - H.x,
        dy = (y ?? H.y) - H.y,
        dz = (z ?? H.z) - H.z;
      far = hypot(dx, dy * 1.3, dz);
      if (far > 46) return;
      pan = turned(dx, dy, dz);
    }
    last[name] = t;
    const v = ac.createGain(),
      s = ac.createStereoPanner?.();
    v.gain.value = g / (1 + (far / 13) ** 2);
    if (s) {
      s.pan.value = pan;
      v.connect(s);
      s.connect(D.fx);
    } else v.connect(D.fx);
    VOICES[name](D, v, t + 0.003, p);
    setTimeout(
      () => {
        v.disconnect();
        s?.disconnect();
      },
      name === 'drain' ? 9000 : 4500,
    );
  }
  // What a machine does by itself, again and again at the same place: loud the first two times and close by, else a third, falling off sooner, in three pitches by turns.
  const MACHINE = new Set([
      'squirt',
      'squish',
      'clamp',
      'hiss',
      'puff',
      'plop',
      'blub',
      'pop',
      'jet',
      'flatten',
      'spit',
    ]),
    WARN = new Set(['wind', 'sag', 'gurgle', 'sunk', 'sawRev', 'stamp', 'swell', 'seam']),
    TURN = [0.85, 1, 1.18];
  const habit = (n, e) => {
    const key = `${n}${floor((e.x ?? 0) / 3)},${floor((e.z ?? 0) / 3)}`;
    let h = same.get(key);
    if (!h) same.set(key, (h = { t: -99, c: 0, k: 1, p: 1 }));
    h.c = L.time - h.t < 7 && L.time >= h.t ? h.c + 1 : 0;
    h.t = L.time;
    const d = hypot((e.x ?? H.x) - H.x, ((e.y ?? H.y) - H.y) * 1.3, (e.z ?? H.z) - H.z);
    h.p = h.c > 1 ? TURN[h.c % 3] : 0.97 + 0.06 * random();
    h.k = h.c < 2 || d < 4 ? 1 : ((d < 8 ? 0.6 : 0.33) * (1 + (d / 13) ** 2)) / (1 + (d / 7) ** 2);
    return h;
  };
  for (const [n, [voice, g, p]] of Object.entries(HEAR))
    ctx.on(n, (e) => {
      if (n === 'beaten' && (e.foe?.big || e.how === 'lost')) return;
      if ((n === 'wind' || n === 'notice') && hypot(e.x - H.x, e.z - H.z) > 26) return;
      let k = 1,
        turn = 0.97 + 0.06 * random();
      if (MACHINE.has(n)) {
        const h = habit(n, e);
        k = h.k;
        turn = h.p;
      }
      if (WARN.has(n) && hypot(e.x - H.x, e.z - H.z) < 20) duck(0.7, 0.55);
      if (n === 'breath') deep = L.time;
      play(voice, e.x, e.y, e.z, g * k, (typeof p === 'function' ? p(e) : (p ?? 1)) * turn);
    });
  const soaked = () => {
    const f = L.s.hero.floor;
    if (!f) return 0;
    for (const s of L.sponges) if (s.solid === f) return s.w > 0.25 ? 2 : 1;
    return ['mat', 'cork', 'chute', 'raft'].includes(f.skin) ? 1 : 0;
  };
  ctx.on('step', () => {
    const w = soaked();
    play(
      w === 2 ? 'wetstep' : 'step',
      undefined,
      0,
      0,
      w === 2 ? 2.4 : w ? 3.4 : 3.6,
      (w === 1 ? 0.7 : 1.05) * (0.92 + 0.16 * random()),
    );
  });
  ctx.on('land', (e) => {
    const w = soaked(),
      k = min(1, (e.power ?? 6) / 14);
    play(w === 2 ? 'squish' : 'land', undefined, 0, 0, 0.85 + 1.1 * k, w === 1 ? 0.8 : 1.1 - 0.2 * k);
  });
  // Beads climb a scale as long as he keeps picking them up, in the key of the tune; at the top they start over half way.
  const DARK = [0, 3, 5, 7, 10, 12, 15, 17, 19],
    LIGHT = [0, 2, 4, 7, 9, 12, 14, 16, 19];
  ctx.on('gem', (e) => {
    if (L.time - lastBead > 1.3) run = 0;
    lastBead = L.time;
    const S = L.flags.chute ? LIGHT : DARK,
      k = run < 9 ? run : 4 + ((run - 9) % 5);
    run++;
    play('bead', e.x, e.y, e.z, 0.6, 2 ** ((S[k] - 12) / 12));
  });
  ctx.on('tide', (e) => {
    const near = hypot(e.x - H.x, e.z - H.z) < 34;
    if (!near) return;
    if (e.phase === 'rise' && L.time - deep > 1.5) {
      play('breath', undefined, 0, 0, 0.5);
      duck(1.7, 0.6);
    }
    if (e.phase === 'fall') play('sigh', undefined, 0, 0, 0.6);
  });
  ctx.on('breath', (e) => {
    if (hypot(e.x - H.x, e.z - H.z) < 34) duck(1.7, 0.6);
  });
  ctx.on('won', () => duck(4.6));
  ctx.on('drain', () => duck(6, 0.05));
  ctx.on('chute', () => {
    again = true;
  });
  ctx.on('guzzler', () => duck(3));
  ctx.on('press', () => duck(3));
  ctx.on('wake', (e) => {
    if (e.foe?.big) play('stab', undefined, 0, 0, 0.9);
  });
  ctx.on('hiss', (e) => {
    if (id === 'p5') play('sigh', e.x, e.y, e.z, 1, 0.75);
  }); // the horn lets the lung's air go
  ctx.on('friend', () => {
    if (L.time > 0.1) duck(1.3, 0.5);
  });
  const boss = () => {
    for (const f of L.foes)
      if (
        f.big &&
        f.awake &&
        !f.dead &&
        !f.beaten &&
        !f.over &&
        hypot(f.x - H.x, f.z - H.z) < 26 &&
        abs(f.y - H.y) < 14
      )
        return true;
    return false;
  };
  const where = () => {
    if (forced) return forced;
    if (L.won) return 'home';
    if (boss()) return 'boss';
    const f = L.s.hero.floor?.partId;
    if (f && f !== id) {
      id = f;
      stood = 0;
    }
    if (L.flags.drained) return L.s.hero.floor?.skin === 'chute' ? 'slide' : MIX[id] && id !== 'p6' ? 'home' : 'top';
    if (id === 'p6' && H.y > 85) return 'top';
    return MIX[id] ? (stood > 20 ? 'quiet' : id) : 'secret';
  };
  // A new mix, from the time of this very note on. Layers that come in have their first note here, so they may open at once.
  function blend(t) {
    changes.push([mood, +(t - first).toFixed(3), step % 16, floor(step / 16)]);
    if (changes.length > 30) changes.shift();
    const slow = mood === 'quiet' || now_ === 'quiet' ? 0.8 : mood === 'boss' ? 0.05 : 0;
    now_ = mood;
    MIX[mood].forEach((g, k) => {
      bus[LAYERS[k]].gain.setTargetAtTime(g, t, slow || (live[k] ? 0.12 : 0.004));
      if (live[k] && !g) until[k] = t + 1.2;
      live[k] = g > 0;
    });
  }
  // One sixteenth of everything.
  function beat(t) {
    const day = !!L.flags.chute,
      i = step % 16,
      to = where();
    if (again && i % 4 === 0) {
      again = false;
      step = 0;
    }
    if (to !== mood) {
      if (step % 16 === 0 || (to === 'boss' && i % 4 === 0)) {
        mood = to;
        if (to === 'boss' || (OPENS[to] && !opened.has(to))) step = 0;
        opened.add(to);
      } else if (i === 12 && OPENS[to] && OPENS[mood]) fill(D, lvl, t);
    }
    if (now_ !== mood) blend(t);
    playStep(
      D,
      bus,
      step,
      t,
      day,
      mood,
      live.map((on, k) => on || t < until[k]),
    );
    step = (step + 1) % FORM;
  }
  // The test: every voice alone for a level, then all layers together; through the same desk.
  const A44 = 44100,
    off = (sec, ch = 2) =>
      new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(ch, floor(A44 * sec), A44),
    isDay = (n) => n === 'home' || n === 'slide',
    tune = (ac, d, m, from, n, day, mood) => {
      const b = makeBuses(d);
      LAYERS.forEach((l, i) => (b[l].gain.value = m[i]));
      for (let i = 0; i < n; i++)
        playStep(
          d,
          b,
          from + i,
          0.05 + i * S16,
          day,
          mood,
          m.map((g) => g > 0),
        );
    };
  const look = (b) => {
    let peak = 0,
      sum = 0,
      bad = 0;
    for (let c = 0; c < b.numberOfChannels; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < d.length; i++) {
        const v = d[i];
        if (!Number.isFinite(v)) bad++;
        else {
          peak = max(peak, abs(v));
          sum += v * v;
        }
      }
    }
    return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / b.length / 2).toFixed(4), bad };
  };
  const long = (n) => (n === 'drain' ? 7.5 : n === 'grand' ? 4.5 : 2.8);
  async function test() {
    const list = {};
    for (const n in VOICES) {
      const ac = off(long(n)),
        d = makeDesk(ac, ac.destination);
      VOICES[n](d, d.fx, 0.02, 1);
      list[n] = look(await ac.startRendering());
    }
    for (const [n, m] of Object.entries(MIX)) {
      const ac = off(16 * 16 * S16 + 1),
        d = makeDesk(ac, ac.destination);
      tune(ac, d, m, 26 * 16, 256, isDay(n), n);
      list['music ' + n] = look(await ac.startRendering());
    }
    {
      const ac = off(5),
        d = makeDesk(ac, ac.destination);
      tune(
        ac,
        d,
        LAYERS.map(() => 1),
        0,
        28,
        false,
      );
      let t = 0.1;
      for (const n in VOICES) VOICES[n](d, d.fx, (t += 0.05), 1);
      list['everything at once'] = look(await ac.startRendering());
    }
    const all = Object.values(list);
    return {
      peak: max(...all.map((v) => v.peak)),
      bad: all.reduce((n, v) => n + v.bad, 0),
      silent: Object.entries(list)
        .filter(([, v]) => v.peak < 0.01)
        .map(([n]) => n),
      list,
    };
  }
  // As the ear hears (A curve), in dB: sounds at their loudest 50 ms with the loudness of HEAR, music as the average. second number = without anything below 250 Hz, like a telephone; third, for music = the tune alone.
  async function levels(only) {
    const ear = async (sec, make, avg, small) => {
      const ac = off(sec, 1),
        f = ac.createIIRFilter(
          [
            0.25574112520425, -0.51148225040851, -0.25574112520425, 1.022964500817, -0.25574112520425,
            -0.51148225040851, 0.25574112520425,
          ],
          [
            1, -4.0195761811158, 6.1894064429207, -4.4531989035441, 1.4208429496218, -0.1418254738303,
            0.004351177233495,
          ],
        );
      f.connect(ac.destination);
      let out = f;
      if (small)
        for (let i = 0; i < 2; i++) {
          const h = ac.createBiquadFilter();
          h.type = 'highpass';
          h.frequency.value = 250;
          h.connect(out);
          out = h;
        }
      make(makeDesk(ac, out));
      const b = (await ac.startRendering()).getChannelData(0),
        w = 2205;
      let best = 0,
        all = 0,
        n = 0;
      for (let i = 0; i + w <= b.length; i += w) {
        let q = 0;
        for (let j = 0; j < w; j++) q += b[i + j] ** 2;
        best = max(best, q / w);
        all += q / w;
        n++;
      }
      return +(10 * Math.log10((avg ? all / n : best) + 1e-12)).toFixed(1);
    };
    const out = {},
      loud = {
        knock: ['knock', 0.55],
        peep: ['peep', 0.9],
        gold: ['gold', 0.8],
        step: ['step', 3.6],
        wetstep: ['wetstep', 2.4],
        land: ['land', 1.6],
        gem: ['bead', 0.6],
        tideup: ['breath', 0.5],
        tidedown: ['sigh', 0.6],
        bossin: ['stab', 0.9],
        ...HEAR,
      };
    for (const [n, [v, g, p]] of Object.entries(loud)) {
      if (only && !only.includes(n)) continue;
      const make = (d) => VOICES[v](d, d.gain(g, d.fx), 0.02, typeof p === 'number' ? p : 1);
      out[n] = [await ear(long(v), make), await ear(long(v), make, false, true)];
    }
    for (const [n, m] of Object.entries(MIX))
      if (!only || only.includes('music ' + n)) {
        const make = (d) => tune(d.ac, d, m, 0, 128, isDay(n), n);
        out['music ' + n] = [
          await ear(128 * S16, make, true),
          await ear(128 * S16, make, true, true),
          await ear(
            128 * S16,
            (d) =>
              tune(
                d.ac,
                d,
                m.map((g, i) => (i === 3 ? g : 0)),
                0,
                128,
                isDay(n),
                n,
              ),
            true,
          ),
        ];
      }
    return out;
  }
  // A tune as samples, to look at or listen to: go.mods.sound.record('p3') -> Float32Array
  async function record(mix = 'p3', bars = 8, from = 0) {
    const ac = new OfflineAudioContext(1, floor(22050 * (bars * 16 * S16 + 1)), 22050),
      d = makeDesk(ac, ac.destination);
    tune(ac, d, MIX[mix], from * 16, bars * 16, isDay(mix), mix);
    return (await ac.startRendering()).getChannelData(0);
  }
  addEventListener('visibilitychange', () => {
    if (D) document.hidden ? D.ac.suspend() : on && D.ac.resume();
  });
  return {
    play,
    wake,
    test,
    levels,
    record,
    heard: HEAR,
    mood(m) {
      forced = m;
    },
    get now() {
      return where();
    },
    changes,
    toggle() {
      wake();
      on = !on;
      if (D) {
        D.master.gain.setTargetAtTime(on ? 0.95 : 0, D.ac.currentTime, 0.03);
        if (on) D.ac.resume();
      }
      return on;
    },
    tick(dt, t) {
      stood = H.speed > 0.6 || L.s.hero.state !== 'ground' ? 0 : stood + dt;
      if (!D || !on || D.ac.state !== 'running') return;
      const ac = D.ac,
        now = ac.currentTime,
        menu = document.body.classList.contains('menu');
      ducks = max(0, ducks - dt);
      level += ((ducks > 0 ? low : menu ? 0.45 : 1) - level) * min(1, dt * 3);
      if (next < now - 0.3) next = now + 0.05;
      while (next < now + 0.22) {
        beat(next);
        next += mood === 'boss' ? 15 / FAST : S16;
      }
      lvl.gain.setTargetAtTime(level, now, 0.04);
      // What carries him: louder the faster it goes, higher the further up; a tooth of the ratchet every 0.8 m, up the scale of the tune.
      {
        const f = L.s.hero.floor,
          on = f?.move && !SOFT.has(f.skin) && f.on !== false && !menu,
          v = on ? hypot(f.vx ?? 0, f.vy ?? 0, f.vz ?? 0) : 0,
          up = on ? (f.vy ?? 0) : 0;
        if (f !== rode) {
          rode = f;
          climb = 0;
          teeth = 0;
        }
        const go_ = v > 0.12 && v < 20;
        if (go_) {
          climb = max(-9, min(16, climb + up * dt));
          teeth += (abs(up) + (v - abs(up)) * 0.5) * dt;
          if (teeth > 0.8) {
            teeth = 0;
            const S = L.flags.chute ? LIGHT : DARK,
              q = floor(climb / 0.8),
              n = ((q % 5) + 5) % 5;
            play(
              'tooth',
              undefined,
              0,
              0,
              abs(up) > 0.3 ? 0.9 : 0.4,
              2 ** ((S[n] + 12 * floor(q / 5) + (q < 0 ? 0 : 0)) / 12),
            );
          }
        }
        ride.g.setTargetAtTime(go_ ? min(1, 0.35 + v / 4) * (abs(up) > 0.3 ? 0.11 : 0.06) : 0, now, go_ ? 0.12 : 0.18);
        const p = 73.4 * 2 ** ((climb * 1.5) / 12) * (1 + 0.012 * sin(t * 31));
        ride.a.setTargetAtTime(p * 2, now, 0.05);
        ride.b.setTargetAtTime(p * 1.005, now, 0.05);
      }
      // What goes on by itself: the hall, the nearest roller, slime, wind on the chute, jets.
      let r = 0,
        w = 0,
        s = 0,
        j = 0,
        m = 0;
      const near = (p, k) => {
        const d = hypot(p.x - H.x, ((p.y ?? H.y) - H.y) * 1.4, p.z - H.z);
        return max(0, 1 - d / k) ** 2;
      };
      if (!menu) {
        for (const q of rollers) r = max(r, near(q.at, 17));
        for (const q of mills) m = max(m, near(q.at, 20));
        for (const q of jets) if (q.on) j = max(j, near(q.at, 15));
        for (const p of L.pools) {
          const dx = max(0, abs(H.x - p.x) - (p.r ?? p.w / 2)),
            dz = max(0, abs(H.z - p.z) - (p.r ?? p.d / 2));
          s = max(s, max(0, 1 - hypot(dx, dz, H.y - p.y) / 15));
        }
        if (L.s.hero.floor?.skin === 'chute' || H.y - H.groundY > 6) w = min(1, H.speed / 15 + 0.2);
      }
      const set = (b, v) => b.v.setTargetAtTime(v, now, 0.15);
      set(beds.hall, menu ? 0.1 : 0.26);
      set(beds.roll, r * 0.55);
      beds.roll.f.setTargetAtTime(200 + 40 * sin(t * 9), now, 0.05);
      set(beds.wind, w * 0.35);
      beds.wind.f.setTargetAtTime(450 + 60 * min(20, H.speed) + 120 * sin(t * 2.3), now, 0.1);
      set(beds.slime, s * 0.07);
      set(beds.jet, j * 0.32);
      set(beds.mill, m * 0.42 * (0.45 + 0.55 * max(0, sin(t * 3.7)) ** 2));
      if ((bub -= dt * (0.4 + s * 4)) < 0) {
        bub = 0.5 + random();
        if (s > 0.05)
          play(
            'bubble',
            H.x + 12 * (random() - 0.5),
            H.y,
            H.z + 12 * (random() - 0.5),
            0.12 + 0.35 * s,
            0.5 + 0.9 * random(),
          );
      }
    },
  };
}
void exp;
void PI;
