// Three families, never mixed. Value first (CIELAB L*), hue second.
//
//   The valley   teal and leaf greens, cream, and the fruit inside the land:
//                apricot, orange, terracotta, maroon. Never black, never pink.
//   The bullies  red, blue, yellow and ink at full strength. What they BUILD
//                wears primer, a step or two darker.
//   Pip          white, black and hot pink. Round and pink means "this helps you".
//
// What you stand on is light (L 62 to 82). What lies below it is dark (L 25
// to 45). A pale rim runs along every edge you can fall off.
export const ivory = 0xfffaf0,
  ink = 0x14121f;
export const pink = 0xff2f9a,
  pinkDeep = 0xc4126f;

// Paint: the bullies themselves. The ink on their bodies is a touch colder.
export const red = 0xff2029,
  blue = 0x193ef5,
  gold = 0xffdf08,
  bodyInk = 0x100e20;
// Primer: their cranes, floors, chains and castle.
export const primer = {
  red: 0xc9212c,
  redDeep: 0x8d1424,
  blue: 0x1d42bd,
  blueLight: 0x2a52d8,
  amber: 0xf7b80c,
  iron: 0x26305c,
  ironDeep: 0x191d3a,
  ironLight: 0x44558f,
  plate: 0xb9c3cf,
  plateEdge: 0xdfe6ea,
  timber: 0xe0b272,
  timberDeep: 0xc4925a,
  bone: 0xfff1cf,
};

export const valley = {
  // Walkable tops: a ground and a print on it, at most 7 L apart.
  lawn: [0x5cc78f, 0x55be88],
  lawnLip: 0xdcf58c,
  stone: [0xc9ccc2, 0xc0c3b8],
  stoneLip: 0xfff1cf,
  plank: [0xe3a86c, 0xd6995c],
  path: [0xe2c48e, 0xd7b77e],
  // The hem of grass that hangs over a cut, short row and long row.
  hem: 0x1c8268,
  // Cut land, from the rind to the core.
  pith: 0xffedbd,
  flesh: 0xff9c62,
  fleshDeep: 0xf07f4e,
  terra: 0xc75845,
  core: 0x7d3145,
  coreDeep: 0x4e2136,
  // What a column fades into on its way down. The drop has its own inks, in
  // view/land/script.js.
  floor: 0x0b4a5c,
  cloud: 0xfff6e2,
  cloudDeep: 0xffdcb4,
  // Everything that grows.
  leafDeep: 0x137061,
  leaf: 0x2fa37a,
  leafPale: 0x9adf86,
  lime: 0xd2f47c,
  apricot: 0xffbe86,
  butter: 0xffe08f,
  cream: 0xfff0d2,
  coral: 0xff8a5c,
  trunk: 0x7d3145,
  wood: 0xe0a56b,
  rope: 0xffedbd,
  clayBand: 0xf07f4e,
  clayDeep: 0xc75845,
};
