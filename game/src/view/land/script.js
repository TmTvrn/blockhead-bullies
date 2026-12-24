// The colour script. One place, five times of day. The quilt keeps its drawing
// and changes its ink; the sky and the light change with it.
//
//   meadow  mint morning, cream sun
//   row     butter noon
//   works   apricot dust, a furnace glowing from below
//   haul    peach and cream, so high up that the drop is a floor of cloud
//   keep    petrol dusk, a cream moon, floodlights and embers
//
// `haze` is where the mist begins and where it has swallowed everything.
export const AIR = {
  meadow: {
    rings: [0xfffdf2, 0xfff6dc, 0xeafae0, 0xd2f5e2, 0xb8eee0, 0x9fe6dc, 0x86dcd8], mist: 0xb4efdf, haze: [60, 450],
    sun: 0xfff0d0, sunI: 2.1, sky: 0xe6fbff, ground: 0xffd2a0, skyI: 1.72, rim: 0xd6f3ff, cloud: 0xffffff,
  },
  row: {
    rings: [0xffffff, 0xfffbe6, 0xfff5c8, 0xffefae, 0xffe898, 0xffe18a, 0xffd97c], mist: 0xffefb8, haze: [80, 560],
    sun: 0xfff4d2, sunI: 2.3, sky: 0xfffbe8, ground: 0xffd89a, skyI: 1.62, rim: 0xfff0c0, cloud: 0xfffcf0,
  },
  works: {
    rings: [0xfff6dc, 0xffe9c0, 0xffd9a4, 0xffc88e, 0xffb67c, 0xffa56e, 0xf5946a], mist: 0xffc18c, haze: [75, 520],
    sun: 0xffe8c6, sunI: 2.2, sky: 0xfff4e4, ground: 0xff9a50, skyI: 1.6, rim: 0xffc080, cloud: 0xffe0bc,
  },
  haul: {
    rings: [0xffffff, 0xfffaee, 0xfff3de, 0xffeace, 0xffe0be, 0xffd4ae, 0xffc79f], mist: 0xffe9cf, haze: [110, 720],
    sun: 0xfff0d6, sunI: 2.15, sky: 0xfff6ea, ground: 0xffe0b8, skyI: 1.78, rim: 0xffffff, cloud: 0xffffff,
  },
  keep: {
    rings: [0xfff6d8, 0xfff0c4, 0x5fa0a4, 0x43858f, 0x2f7080, 0x215c70, 0x174a60], mist: 0x2a6a86, haze: [90, 620],
    sun: 0xffeccc, sunI: 2.05, sky: 0xdcf0f2, ground: 0xff9a58, skyI: 1.66, rim: 0x9fe4f0, cloud: 0x7fb6bc,
  },
};

// Ink for the drop. The print is a factor, so a field needs only its ground.
// `warm` and `light` are the rarer districts. Under a floor you can stand on,
// no water, hill top or district is lighter than the floor.
export const QUILT = {
  meadow: {
    base: 0x0b4a5c, field: [0x17757a, 0x1a7f7c, 0x146c78, 0x1f8a80], warm: [0x4a9f78, 0x6caf79], light: [0x3aa788, 0x59b181],
    hill: [0x167479, 0x1f8a83, 0x2f9f8b, 0x48b590], side: 0x0f5d69, edge: 0xa9e6b4, river: 0xc99b5d, bank: 0x083c4c, tree: [0x2a9880, 0xe9c98c], soil: 0xf09a5e,
  },
  row: {
    base: 0x0f5a5c, field: [0x23847a, 0x2b9180, 0x1c7874, 0x35a084], warm: [0xb98c37, 0xc29e4d], light: [0x5da666, 0x84af65],
    hill: [0x1f8279, 0x2f9a80, 0x43a479, 0x6fb173], side: 0x166a6a, edge: 0xf2f2ac, river: 0xc79c54, bank: 0x0c4a50, tree: [0x3fa67c, 0xf6cf7c], soil: 0xf2a25e,
  },
  works: {
    base: 0x93472f, field: [0xcc7748, 0xbd683f, 0xd88754, 0xb05c39], warm: [0xd4934b, 0xcf8540], light: [0xc79c5e, 0x2f7f78],
    hill: [0xc26a42, 0xd07c49, 0xd28b4f, 0xcb9a5e], side: 0xa04f35, edge: 0xffe2b0, river: 0xcb9a56, bank: 0x5a2424, tree: [0x2f7f78, 0xf2b468], soil: 0xffb060,
  },
  haul: {
    base: 0xf5c69c, field: [0xffeed8, 0xffe9cd, 0xfff4e4, 0xffe3c2], warm: [0xffd6ae, 0xffcda0], light: [0xfff6ea, 0xfffaf2],
    hill: [0xffe2c2, 0xffecd4, 0xfff4e4, 0xfffaf2], side: 0xf8c79f, edge: 0xfffaf0, river: 0xfff8ea, bank: 0xf2b088, tree: [0xffc896, 0xffe9cc], soil: 0xffa566, cloud: true,
  },
  keep: {
    base: 0x072e3c, field: [0x0f5060, 0x135c68, 0x0c4555, 0x176a70], warm: [0x7d3a30, 0xb85a34], light: [0x1f7d78, 0x2a9080],
    hill: [0x0f4f5e, 0x155f6a, 0x1c7074, 0x2a8780], side: 0x0a3d4c, edge: 0x7fd6b4, river: 0xffa860, bank: 0x05232f, tree: [0x1a6a6c, 0xd98a52], soil: 0xff8a40,
  },
};

// Petrol country seen through peach mist is only grey, and the other way round.
// So where the last act follows on another, its country is printed in that one's
// ink and the whole quilt is dyed as the dusk comes in. A town that starts out
// at night is dyed the other way when the sun comes up. Factors, linear.
const DYE = { dusk: [0.028, 0.16, 0.24], dawn: [1.9, 2.3, 1.75] };
export const inkFor = (course) => {
  const before = course.route?.length && course.acts.some((_, i) => lookOf(course, i) !== 'keep');
  return (look) => QUILT[before && look === 'keep' ? 'haul' : look];
};
export const dyeAt = (course) => {
  const looks = new Set(course.acts.map((_, i) => lookOf(course, i)));
  if (!looks.has('keep') || looks.size < 2) return () => [1, 1, 1];
  return course.route?.length ? (dusk) => DYE.dusk.map((k) => 1 + (k - 1) * dusk) : (dusk) => DYE.dawn.map((k) => k + (1 - k) * dusk);
};

const LOOKS = Object.keys(AIR);
// An act may name its `look`, and so may a whole course. Along a route the
// others take the times of day in turn. A place without one has one weather.
export const lookOf = (course, i) => {
  const look = course.acts[i]?.look || course.look;
  if (AIR[look]) return look;
  return course.route?.length ? LOOKS[Math.min(i, LOOKS.length - 1)] : LOOKS[0];
};
