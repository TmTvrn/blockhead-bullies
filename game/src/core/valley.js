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
export const ivory=0xfffaf0, ink=0x14121f;
export const accent=0xff2f9a, accentDeep=0xc4126f;
// Old names for the same colour. They go once nobody asks for them.
export const mint=accent, mintDeep=accentDeep;

// Paint: the bullies themselves.
export const red=0xff2029, blue=0x193ef5, gold=0xffdf08;
// Primer: their cranes, floors, chains and castle.
export const primer={
  red:0xc9212c,redDeep:0x8d1424,blue:0x1d42bd,blueLight:0x2a52d8,amber:0xf7b80c,
  iron:0x26305c,ironDeep:0x191d3a,ironLight:0x44558f,
  plate:0xb9c3cf,plateEdge:0xdfe6ea,timber:0xe0b272,timberDeep:0xc4925a,bone:0xfff1cf
};

export const valley={
  // Walkable tops: a ground and a print on it, at most 7 L apart.
  lawn:[0x5cc78f,0x4fb984],lawnLip:0xdcf58c,stitch:0xc3ecae,
  stone:[0xe6cd9f,0xd9bd8d],stoneLip:0xfff1cf,
  plank:[0xe3a86c,0xd6995c],plankLip:0xffe0ab,
  path:[0xe8c890,0xdcb97f],
  // The hem of grass that hangs over a cut, short row and long row.
  hem:0x1c8268,hemDeep:0x125f58,
  // Cut land, from the rind to the core.
  pith:0xffedbd,flesh:0xff9c62,fleshDeep:0xf07f4e,terra:0xc75845,core:0x7d3145,coreDeep:0x4e2136,seed:0x8a3a3f,
  // The drop, near to far.
  floor:0x0b4a5c,field:[0x0f5a69,0x12666f,0x177677],fieldPrint:[0x187079,0x1c7d7d,0x2a8f86],
  hill:[0x15757c,0x1f8d89,0x34a893],hillSide:[0x15727a,0x105f6c,0x0c4f5f],ring:0x8fe0b8,
  river:0xffeccb,flow:0xffcf9f,bank:0x083c4c,mist:0xb9eedb,
  cloud:0xfff6e2,cloudDeep:0xffdcb4,
  // Everything that grows.
  leafDeep:0x137061,leaf:0x2fa37a,leafPale:0x9adf86,lime:0xd2f47c,
  apricot:0xffbe86,butter:0xffe08f,cream:0xfff0d2,aqua:0xa9e6dc,coral:0xff8a5c,
  trunk:0x7d3145,wood:0xe0a56b,rope:0xffedbd,

  // Names from the first round, for the modules that still use them.
  clay:0xff9c62,clayBand:0xf07f4e,clayDeep:0xc75845,
  pit:0x0f5a69,pitDeep:0x0b4a5c,skyTop:0x86dfd9,skyLow:0xfff6dc,
  hillNear:0x1f8d89,hillFar:0x34a893,blossom:0xffbe86,blossomPale:0xfff0d2
};

// Late in the stage the light warms.
export const keep={skyTop:0x144166,skyLow:0xfff0c4,mist:0x2a6a86,pit:0x0c4f5f,pitDeep:0x083c4c};
