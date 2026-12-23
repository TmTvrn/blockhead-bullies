// The six kinds of Hum.
// w and h are half sizes in metres, `ear` how long, `note` what he sings.
export const BREEDS = {
  la: { w: 0.4, h: 0.37, ear: 1, ears: 2, note: 69, back: 0xffa66e, face: 0xfff0d8, frill: 0xe26a42, tip: 0xfff3da },
  loo: { w: 0.33, h: 0.49, ear: 1.35, ears: 2, note: 71, back: 0xdd7350, face: 0xffe6cf, frill: 0xa94732, tip: 0xffe2b4 },
  mi: { w: 0.38, h: 0.38, ear: 1.1, ears: 2, note: 73, back: 0xa6e4da, face: 0xf4fff4, frill: 0x2f9d9b, tip: 0xffd27a },
  fa: { w: 0.38, h: 0.32, ear: 0.62, ears: 3, note: 74, back: 0xf8ecd2, face: 0xfffaf0, frill: 0x79b455, tip: 0x5c9c4a },
  pim: { w: 0.29, h: 0.29, ear: 1.25, ears: 1, note: 78, back: 0xffd56b, face: 0xfff6dc, frill: 0xf0933e, tip: 0xe26a42 },
  oom: { w: 0.62, h: 0.47, ear: 0.62, ears: 2, note: 57, back: 0xc3a4ec, face: 0xf6ebff, frill: 0x8a6fca, tip: 0xffe2c0 },
};
// Who turns up where. The lilac one stays rare.
export const breedOf = (hum) => hum.breed || (hum.kind === 'large' ? 'oom' : ['la', 'pim', 'mi', 'loo', 'fa'][hum.index % 5]);
