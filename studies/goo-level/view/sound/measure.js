// Measuring what cannot be heard here: every voice and every mix, played into a sound card that only computes.
import { makeDesk } from './desk.js';
import { VOICES } from './voices.js';
import { HEAR } from './cues.js';
import { LAYERS, MIX, makeBuses, playStep } from './band.js';
import { S16 } from './tune.js';

const { max, floor, abs } = Math;
const RATE = 44100;

const offline = (sec, channels = 2) =>
  new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(channels, floor(RATE * sec), RATE);
const isDay = (mix) => mix === 'home' || mix === 'slide';
const lengthOf = (voice) => (voice === 'drain' ? 7.5 : voice === 'grand' ? 4.5 : 2.8);

// `n` sixteenths of the tune from `from` on, with the loudness `mix` of every layer.
const playTune = (desk, mix, from, n, day, mood) => {
  const bus = makeBuses(desk),
    live = mix.map((g) => g > 0);
  LAYERS.forEach((l, i) => (bus[l].gain.value = mix[i]));
  for (let i = 0; i < n; i++) playStep(desk, bus, from + i, 0.05 + i * S16, day, mood, live);
};

const look = (buffer) => {
  let peak = 0,
    sum = 0,
    bad = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++)
    for (const v of buffer.getChannelData(c)) {
      if (!Number.isFinite(v)) bad++;
      else {
        peak = max(peak, abs(v));
        sum += v * v;
      }
    }
  return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / buffer.length / 2).toFixed(4), bad };
};

const render = async (sec, play) => {
  const ac = offline(sec),
    desk = makeDesk(ac, ac.destination);
  play(desk);
  return look(await ac.startRendering());
};

// Every voice alone for a level, then every mix, then all together; through the same desk.
export async function test() {
  const list = {};
  for (const n in VOICES) list[n] = await render(lengthOf(n), (d) => VOICES[n](d, d.fx, 0.02, 1));
  for (const [n, mix] of Object.entries(MIX))
    list['music ' + n] = await render(16 * 16 * S16 + 1, (d) => playTune(d, mix, 26 * 16, 256, isDay(n), n));
  list['everything at once'] = await render(5, (d) => {
    playTune(
      d,
      LAYERS.map(() => 1),
      0,
      28,
      false,
    );
    let t = 0.1;
    for (const n in VOICES) VOICES[n](d, d.fx, (t += 0.05), 1);
  });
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

// The A curve: how loud the ear finds a pitch.
const A_CURVE = [
  [
    0.25574112520425, -0.51148225040851, -0.25574112520425, 1.022964500817, -0.25574112520425, -0.51148225040851,
    0.25574112520425,
  ],
  [1, -4.0195761811158, 6.1894064429207, -4.4531989035441, 1.4208429496218, -0.1418254738303, 0.004351177233495],
];
const highpass = (ac, to) => {
  const h = ac.createBiquadFilter();
  h.type = 'highpass';
  h.frequency.value = 250;
  h.connect(to);
  return h;
};
// Decibels as the ear hears them: the loudest 50 ms, or the average. small: without anything below 250 Hz, like a telephone.
const ear = async (sec, play, { average = false, small = false } = {}) => {
  const ac = offline(sec, 1),
    curve = ac.createIIRFilter(...A_CURVE);
  curve.connect(ac.destination);
  play(makeDesk(ac, small ? highpass(ac, highpass(ac, curve)) : curve));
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
  return +(10 * Math.log10((average ? all / n : best) + 1e-12)).toFixed(1);
};

// The loudness of what is not in HEAR because index.js calls it itself.
const CALLED = {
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
};

// [dB, dB on a telephone] of every sound; for music, as an average, also the tune alone. only: a list of names, `music p3` for a mix.
export async function levels(only) {
  const out = {},
    asked = (n) => !only || only.includes(n);
  for (const [n, [voice, g, p]] of Object.entries({ ...CALLED, ...HEAR })) {
    if (!asked(n)) continue;
    const play = (d) => VOICES[voice](d, d.gain(g, d.fx), 0.02, typeof p === 'number' ? p : 1);
    out[n] = [await ear(lengthOf(voice), play), await ear(lengthOf(voice), play, { small: true })];
  }
  for (const [n, mix] of Object.entries(MIX)) {
    if (!asked('music ' + n)) continue;
    const alone = mix.map((g, i) => (LAYERS[i] === 'air' ? g : 0)),
      play = (m) => (d) => playTune(d, m, 0, 128, isDay(n), n);
    out['music ' + n] = [
      await ear(128 * S16, play(mix), { average: true }),
      await ear(128 * S16, play(mix), { average: true, small: true }),
      await ear(128 * S16, play(alone), { average: true }),
    ];
  }
  return out;
}

// A tune as samples, to look at or listen to: go.mods.sound.record('p3') -> Float32Array
export async function record(mix = 'p3', bars = 8, from = 0) {
  const ac = new OfflineAudioContext(1, floor(22050 * (bars * 16 * S16 + 1)), 22050);
  playTune(makeDesk(ac, ac.destination), MIX[mix], from * 16, bars * 16, isDay(mix), mix);
  return (await ac.startRendering()).getChannelData(0);
}
