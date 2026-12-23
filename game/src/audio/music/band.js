// The players: which recordings each one uses and how a note behaves in its hands.
// a attack, r release, both in seconds. vib [cents, times a second, seconds before it starts].
export const BAND = {
  mute: { a: 0.012, r: 0.07, vib: [16, 5.4, 0.28], gain: 0.75 },
  trumpet: { a: 0.012, r: 0.07, gain: 0.62 },
  horn: { a: 0.03, r: 0.14, vib: [7, 4.8, 0.5], gain: 0.8 },
  bone: { a: 0.012, r: 0.07, gain: 0.7 },
  tuba: { a: 0.012, r: 0.08, gain: 0.95 },
  bassoon: { a: 0.012, r: 0.06, gain: 0.8 },
  clarinet: { a: 0.02, r: 0.08, vib: [8, 5, 0.4], gain: 0.75 },
  flute: { a: 0.03, r: 0.1, gain: 0.85 },
  ocarina: { a: 0.03, r: 0.1, vib: [18, 5.2, 0.25], gain: 0.75 },
  sax: { a: 0.014, r: 0.08, gain: 0.7 },
  harmonica: { a: 0.02, r: 0.06, gain: 0.5 },
  organ: { a: 0.01, r: 0.09, gain: 0.55 },
  violin: { a: 0.02, r: 0.09, gain: 0.62 },
  strings: { zones: ['celli', 'violas', 'vlns'], a: 0.09, r: 0.28, gain: 0.62 },
  spic: { r: 0.12, gain: 0.85 },
  pizz: { r: 0.15, gain: 0.95 },
  upright: { r: 0.09, gain: 1.1 },
  harp: { r: 0.5, gain: 0.8 },
  kalimba: { r: 0.4, gain: 0.8 },
  marimba: { r: 0.3, gain: 0.8 },
  vibes: { r: 0.45, gain: 0.7 },
  glock: { r: 0.5, gain: 0.45 },
  bell: { r: 1.2, gain: 0.6 },
  harpsi: { r: 0.09, gain: 0.55 },
  clav: { r: 0.05, gain: 0.55 },
  fmkey: { r: 0.18, gain: 0.7 },
  ebass: { a: 0.002, r: 0.05, gain: 1 },
  growl: { a: 0.004, r: 0.07, gain: 0.62 },
  pad: { a: 0.22, r: 0.5, gain: 0.5 },
  ooh: { a: 0.09, r: 0.3, gain: 0.7 },
  aah: { a: 0.08, r: 0.3, gain: 0.6 },
  lead: { a: 0.006, r: 0.08, vib: [22, 5.6, 0.3], gain: 0.5 },
  chug: { r: 0.04, gain: 0.7 },
  timp: { r: 0.4, gain: 1 },
};

// Struck things ring out by themselves. Pitch 60 means "as recorded".
export const KIT = {
  kick: 0.8, boom: 0.6, snare: 0.7, cajon: 0.8, clap: 0.6, hat: 1.25, open: 0.75, crash: 0.42, shaker: 1.2, tamb: 1,
  conga: 0.75, quinto: 0.7, slap: 0.55, tom: 0.85, rope: 0.95, log: 0.8, block: 0.5, anvil: 0.36, brake: 0.42, ratchet: 0.4, triangle: 0.25,
};
