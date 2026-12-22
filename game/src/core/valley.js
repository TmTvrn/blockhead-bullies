// Spring Valley palette, chosen by VALUE first (CIELAB L*) and hue second.
//
//   Bullies  own saturation: red, blue, yellow and black. Chroma 88 to 108.
//   Pip      owns the two ends of the value scale: ivory L 97 and ink L 6.
//   Mint     means "this helps you": grips, marbles, bells, knobs, yarn.
//   The world owns the muted middle. Nothing natural goes above chroma 34.
//
// Every surface you can stand on sits between L 60 and L 70, so yellow heads
// (L 89), blue bodies (L 38) and Pip all separate from it. Cliffs are darker
// than tops. The drop is darker and cooler than cliffs. Only the sky is pale.
export const ivory=0xfff4df, ink=0x14121f, mint=0x2fe0bd, mintDeep=0x159a86;
export const red=0xff2029, blue=0x193ef5, gold=0xffdf08;

export const valley={
  // Walkable tops, always as a close pair for the two-tone checker.
  lawn:[0x9bb07f,0x8fa574],lawnLip:0xb7c78f,
  stone:[0xb5a48c,0xa99880],stoneLip:0xcbbca2,
  plank:[0xb98e62,0xab8056],
  path:[0xc0a27a,0xb5966e],
  // Vertical faces.
  clay:0xa8735a,clayBand:0x96624e,clayDeep:0x7a4f43,
  // The drop below, then the distance.
  pit:0x4f7d7c,pitDeep:0x3b6468,mist:0x9cc4bd,
  skyTop:0xa9dbdc,skyLow:0xf6ead0,cloud:0xfbf3e2,
  hillNear:0x7fa394,hillFar:0xa7c4b4,
  // Foliage and timber.
  leafDeep:0x4d8272,leaf:0x6d9a7f,leafPale:0xa9c295,
  blossom:0xf7cdb2,blossomPale:0xfbe6cf,
  trunk:0x7d5548,wood:0xc79a6b,rope:0xe4d3ae
};

// Late in the stage the light warms. Values stay in the same bands.
export const keep={skyTop:0xb9d6cf,skyLow:0xfbdcb4,mist:0xb7bfa9,pit:0x5b7672,pitDeep:0x465e60};
