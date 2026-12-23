// Moves that several recipes and cues share.
export const rubber = [1, 0.34, 0.14, 0.05];
export const spring = (k, t, from, to, dur, g) => k.tone(t, from, to, dur, g, { partials: [1, 0.3, 0.5, 0.12, 0.2], vib: 0.16, vibRate: 17, decay: 3.2, attack: 0.002, bend: dur * 0.3 });
// Sproi-oi-oing: the wobble quickens as it dies.
export const sproing = (k, t, f, dur, g) => {
  let at = t;
  for (let i = 0, gap = 0.07; at < t + dur; i++, at += gap, gap *= 0.86) {
    k.tone(at, f * (i % 2 ? 1.32 : 0.92), f * (i % 2 ? 0.95 : 1.28), gap * 1.7, g * 0.82 ** i, { partials: [1, 0.2, 0.45, 0.1], attack: 0.004, decay: 1.4 });
    if (gap < 0.012) break;
  }
};
export const swish = (k, t, dur, g, low, high, back = low * 1.3) => k.air(t, dur, g, [low, high, back], { q: 1.5, attack: dur * 0.45, decay: 1.5 });
export const kick = (k, t, g, rate = 1) => k.clip(t, 'bdrum', g, rate, { dur: 0.34, tail: 0.12 });

// A cue that may be heard again only after `gap` seconds.
export const every = (gap, cue) => Object.assign(cue, { gap });
