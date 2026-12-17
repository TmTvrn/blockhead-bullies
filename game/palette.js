// Materials sample these sRGB paints once when a mesh is baked.
// Match the roles across districts. Never recolor a whole actor with light.
export const classic={red:0xff2029,blue:0x193ef5,gold:0xffdf08,ink:0x100e20};
export const glacier={red:0xf52b45,blue:0x2057ef,gold:0xffe632,ink:classic.ink};

// Dark footing and a single ivory seam recur at every walkable edge.
// Accents mark connected thresholds. Inlays stay close to the field value.
export const rail=0x172039,ivory=0xfff0c9;
export const goldNote=0xffde43;
export const courts={
  0:{field:0x418f74,stamp:0x337e6c,rim:0x236658,accent:0x71e1ab,rock:0x205959},
  1:{field:0x508da9,stamp:0x417f9d,rim:0x2f6586,accent:0x90e9f5,rock:0x365577},
  2:{field:0x753b32,stamp:0x653239,rim:0x4c2630,accent:0xff9751,rock:0x492537},
  24:{field:0x614d80,stamp:0x715b90,rim:0x45346a,accent:0xff91ae,rock:0x392954}
};
// The physical order of the singers at the gate and on the Crown stage.
export const stageOrder=[1,0,2];
export const voiceColors=[courts[0].accent,courts[1].accent,courts[2].accent];
