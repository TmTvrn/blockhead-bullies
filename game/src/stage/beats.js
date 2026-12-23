// Beats the simulation, the rigs and the sound share, as parts of a phase.

// The King's tantrum: fists down this many times, each at `at` of its turn.
export const POUND = { count: 4, at: 0.72 };

// HO, HO, HOOO, nothing at all for a moment, and then up straight as if none
// of it had happened. Her crown leaves on the third one.
export const LAUGH = { time: 3.6, fan: 0.06, breath: 0.2, ho: [0.29, 0.405, 0.535], hold: 0.71, snap: 0.79, land: 0.853 };

// The end of the fortress, in seconds since the King's `bossKO`. The stage
// says when that was in `stage.finale.from`. He lands in her lap, the chains
// go, the hill sneezes, the hat comes off, and four of them are one twinkle.
// The ring is stolen land, not iron: it stays in the air with Pip on it.
export const FINALE = { bump: 0.45, chains: 1.3, stir: 1.6, sneeze: 3, slide: 3.15, ho: [3.5, 3.9, 4.35], squeak: 4.9, twinkle: 5.6, off: 6.4, crown: 8.7, smile: 10.6 };
