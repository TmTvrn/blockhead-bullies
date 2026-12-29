// The mixing desk, made anew for every sound card: what goes out (a limiter, a soft edge), the echo of the hall, and the three
// instruments everything is made of: tone (one note), puff (a breath of noise), bed (noise that never ends).
const { max, floor, random, abs } = Math;

// The pitch of a note number, as on a keyboard: 69 is the A of 440 hertz.
export const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export function makeDesk(ac, out) {
  const gain = (v, to) => {
    const g = ac.createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  };
  const lid = ac.createDynamicsCompressor();
  lid.threshold.value = -9;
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
  return {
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
}
