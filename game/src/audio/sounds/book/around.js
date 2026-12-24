// The place itself: what runs on and on, and what is heard now and then from over there.
export const LOOPS = {
  wind: [0.026, 6.5, (k) => { k.air(0, 6.5, 1, [420, 700, 380, 820, 500, 420], { q: 0.8, attack: 0.001, decay: 0, rough: 0 }); k.air(0, 6.5, 0.35, [1500, 2300, 1300, 2600, 1500], { q: 2, attack: 0.001, decay: 0, flutter: 0.5, rate: 0.31 }); }],
  rush: [0.04, 3.5, (k) => { k.air(0, 3.5, 1, [900, 1300, 900], { q: 0.6, attack: 0.001, decay: 0 }); k.air(0, 3.5, 0.6, [2600, 2600], { q: 0.8, attack: 0.001, decay: 0, flutter: 0.7, rate: 11 }); }],
  meadow: [0.013, 7.5, (k) => { for (let i = 0; i < 9; i++) { const f = 2600 + 330 * (i % 4); for (let j = 0; j < 7; j++) k.tone(0.3 + i * 0.72 + j * 0.055, f, f * 1.04, 0.035, 0.3, { attack: 0.008, decay: 1 }); } k.air(0, 7.5, 0.1, [2400, 3100, 2200, 2400], { q: 0.7, attack: 0.001, decay: 0, rough: 0.7 }); }],
  works: [0.022, 6.5, (k) => { for (let i = 0; i < 12; i++) { const t = 0.02 + i * 0.5; k.thud(t, 58, 0.8, 0.12); k.struck(t + 0.25, 260 + 40 * (i % 3), 'iron', 0.14, { ring: 0.3 }); k.air(t + 0.25, 0.16, 0.3, [1300, 500], { q: 0.7 }); } k.air(0, 6.5, 0.3, [170, 210, 170], { q: 2.5, attack: 0.001, decay: 0 }); k.air(0, 6.5, 0.1, [420, 420], { q: 1, attack: 0.001, decay: 0 }); }],
  prop: [0.035, 2.5, (k) => { k.air(0, 2.5, 1, [480, 480], { q: 0.8, attack: 0.001, decay: 0, flutter: 0.85, rate: 14 }); k.tone(0, 56, 56, 2.5, 0.5, { partials: [1, 0.7, 0.4, 0.3, 0.1], decay: 0, attack: 0.001 }); }],
  // Two strokes and a hiccup.
  engine: [0.045, 2.5, (k) => { for (let i = 0; i < 18; i++) { const t = 0.01 + i * 0.111, g = i % 9 === 7 ? 0.25 : 1; k.thud(t, i % 9 === 8 ? 104 : 82, 0.8 * g, 0.08); k.air(t, 0.05, 0.5 * g, [1000, 400], { q: 0.7 }); k.struck(t + 0.05, 620, 'link', 0.12); } }],
  furnace: [0.04, 5.5, (k) => { k.air(0, 5.5, 1, [150, 210, 130, 190, 150], { q: 0.7, attack: 0.001, decay: 0 }); k.air(0, 5.5, 0.3, [620, 820, 560, 620], { q: 0.8, attack: 0.001, decay: 0, rough: 0.7 }); }],
  saw: [0.032, 2.5, (k) => { for (const f of [196, 198.4]) k.tone(0, f, f, 2.5, 0.4, { partials: [1, 0.5, 0.5, 0.3, 0.25, 0.2], decay: 0, attack: 0.001 }); k.air(0, 2.5, 0.35, [2300, 2300], { q: 1.6, attack: 0.001, decay: 0, flutter: 0.6, rate: 32 }); }],
  // A blade rolling along its rail: the grind of the wheel, its joints, and the teeth.
  roller: [0.038, 2.5, (k) => { k.tone(0, 74, 74, 2.5, 0.5, { partials: [1, 0.8, 0.5, 0.3], decay: 0, attack: 0.001, vib: 0.03, vibRate: 12 }); for (let i = 0; i < 20; i++) k.struck(0.01 + i * 0.122, 430 + 40 * (i % 2), 'link', 0.45); k.air(0, 2.5, 0.5, [1900, 1900], { q: 1.4, attack: 0.001, decay: 0, flutter: 0.8, rate: 24 }); }],
  winch: [0.03, 2.5, (k) => { for (let i = 0; i < 20; i++) k.struck(0.01 + i * 0.122, 700 + 60 * (i % 2), 'link', 0.6); k.tone(0, 92, 92, 2.5, 0.5, { partials: [1, 0.5, 0.6, 0.3, 0.3], decay: 0, attack: 0.001, vib: 0.02, vibRate: 8 }); }],
};

export const TAKES = {
  'far:hammer': [0.05, 1.6, 4, (k) => { const f = k.rnd(0.5, 0.75), n = 2 + Math.floor(k.rnd(0, 3)); for (let i = 0; i < n; i++) { const t = 0.02 + i * 0.34; k.clip(t, 'drumA', 0.8, f, { tail: 0.16 }); k.struck(t, 900 * f, 'iron', 0.12, { ring: 0.4 }); k.thud(t, 85, 0.1, 0.1); } k.echo(0.19, 0.4, 0.3); }],
  'far:anvil': [0.035, 1.5, 3, (k) => { for (let i = 0; i < 3; i++) { const t = i === 2 ? 0.52 : i * 0.17; k.clip(t, 'anvil', i ? 0.6 : 0.9, k.rnd(0.6, 0.64), { tail: 0.18 }); k.struck(t, 1900, 'iron', 0.1, { ring: 0.5 }); } k.echo(0.23, 0.35, 0.3); }],
  'far:chain': [0.045, 1.6, 4, (k) => { k.creak(0, 1.1, 0.6, [9, 22], 640, 'link', { ring: 2 }); k.creak(0.1, 1, 0.5, [30, 48], 190, 'girder', { ring: 0.15 }); }],
  // Tons of iron thinking about it.
  'far:groan': [0.05, 2.6, 4, (k) => { const f = k.rnd(70, 105); k.tone(0, f, f * 1.35, 2, 0.4, { partials: [0.5, 1, 0.8, 0.9, 0.4, 0.5, 0.2], attack: 0.5, decay: 0.8, vib: 0.03, vibRate: 3.1 }); k.creak(0.1, 1.8, 0.5, [36, 62], f * 3, 'girder', { ring: 0.12, uneven: 0.1 }); k.echo(0.31, 0.35, 0.25); }],
  'far:crane': [0.05, 2.2, 3, (k) => { const f = k.rnd(62, 84); k.tone(0, f, f * k.rnd(1.5, 1.9), 1.7, 0.6, { partials: [1, 0.4, 0.6, 0.3, 0.3, 0.1], attack: 0.3, decay: 0.4, vib: 0.015, vibRate: 9 }); k.clip(0.1, 'ratchet', 0.25, 0.7); k.struck(1.7, 170, 'girder', 0.6, { ring: 0.5 }); k.echo(0.27, 0.3, 0.3); }],
  'far:steam': [0.03, 1.2, 2, (k) => { k.air(0, 0.9, 1, [2600, 1500], { q: 0.7, attack: 0.05, decay: 2 }); k.echo(0.2, 0.3, 0.3); }],
  'far:whistle': [0.03, 1.2, 1, (k) => { k.clip(0, 'whistle', 0.7, 0.8); k.tone(0, 2050, 2100, 0.4, 0.12, { vib: 0.04, vibRate: 34, attack: 0.02 }); k.echo(0.22, 0.4, 0.3); }],
  'far:horn': [0.045, 1.9, 2, (k) => { const f = k.rnd(0.54, 0.68); k.clip(0.02, 'blatLow', 0.7, f); k.clip(k.rnd(0.5, 0.75), 'blatLow', 0.7, f * k.rnd(0.78, 0.86)); k.tone(0, 110 * f, 104 * f, 0.5, 0.3, { partials: [1, 0.8, 0.6, 0.4, 0.3], attack: 0.03 }); k.echo(0.3, 0.45, 0.2); }],
  // Small lives.
  'far:bird': [0.03, 1.2, 6, (k) => { const f = k.rnd(1500, 2300), n = 2 + Math.floor(k.rnd(0, 4)); for (let i = 0; i < n; i++) k.tone(i * k.rnd(0.1, 0.17), f * k.rnd(0.9, 1.2), f * k.rnd(1, 1.6), k.rnd(0.05, 0.12), 0.7, { attack: 0.012, vib: 0.05, vibRate: 34, decay: 1.4 }); k.echo(0.17, 0.25, 0.3); }],
  'far:bloop': [0.035, 0.7, 5, (k) => { const n = 1 + Math.floor(k.rnd(0, 3)); for (let i = 0; i < n; i++) { const f = 300 * k.rnd(0.9, 1.4); k.tone(i * 0.16, f, f * 2.1, 0.11, 0.8, { attack: 0.006, bend: 0.04, partials: [1, 0.1] }); } }],
  'far:trill': [0.028, 1, 4, (k) => { const f = k.rnd(900, 1300); k.tone(0, f, f * 1.2, 0.6, 0.7, { vib: 0.12, vibRate: 22, attack: 0.08, partials: [1, 0.2], decay: 1.2 }); }],
  'far:rustle': [0.03, 0.8, 4, (k) => k.air(0, 0.6, 1, [2600, 3800, 2200], { q: 0.7, attack: 0.15, rough: 0.9, decay: 1.5 })],
  steam: [0.08, 0.9, 2, (k) => { k.air(0, 0.7, 1, [3800, 2600], { q: 0.7, attack: 0.03, decay: 2.5 }); k.tone(0, 1150, 1500, 0.3, 0.2, { attack: 0.05 }); }],
};

export const CUES = {
  chainLoad: (a) => a.hit('far:chain', { gain: 1.6 }),
  chainSnap: (a) => { a.hit('chainSnap', { prio: 7, wet: 0.5 }); },
  craneGo: (a) => a.hit('far:crane', { gain: 1.7 }),
  groan: (a) => a.hit('far:groan', { gain: 1.8 }),
  steam: (a) => a.hit('steam'),
  whistle: (a) => a.hit('far:whistle', { gain: 1.6 }),
};
