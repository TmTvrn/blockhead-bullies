// 3. The wringer hall. Long sponge mats run into rollers. Ride them, and be off the ground when it gets tight.
export default function (k) {
  const { L } = k, Y = 43;
  k.part('p3', 'The wringer hall');
  k.pool({ x: 34, z: -83, w: 64, d: 11, y: 39, deep: 4, over: 60 });
  k.deck([0, Y, -83.5], 14, 10, { depth: 8 });
  k.check('The wringer hall', [-1, Y, -83], k.E, 5);
  k.zone([10, Y, -83], 10, { look: k.E, pitch: 0.4, dist: 14 });
  // A pair of rollers across a mat. He may walk over the upper one, which hurries him along, but not into the nip.
  const roller = (x, z, wide = 4.6, speed = 6) => { const s = k.solid('roller', [x, Y + 1.45, z], k.rect(1.1, wide), 1.45, { vx: speed, slick: true, wide, r: 0.72 });
    return k.thing({ view: 'wringer', at: { x, y: Y, z }, solid: s, wide, speed, tick() { const h = L.s.hero, d = x - h.x; if (d > 0.1 && d < 1.12 && Math.abs(h.z - z) < wide / 2 && h.y < Y + 0.7 && h.y > Y - 1) k.hurt({ x: x + 0.5, z: h.z }, { push: 8.5 }); }, danger: (h) => Math.abs(h.x - x) < 4 && Math.abs(h.z - z) < 4 }); };
  const mat = (x0, x1, z, v, w = 4) => k.solid('mat', [(x0 + x1) / 2, Y, z], k.rect(x1 - x0, w), 0.7, { vx: v, move: true, from: x0, to: x1, w });
  mat(8, 21, -83, 4.4); roller(20.4, -83);
  k.deck([25, Y, -83], 7, 9, { depth: 5 }); k.trail([10, Y, -83], [18, Y, -83], 4); k.gem(20.4, Y + 2, -83);
  k.foe('saw', [26, Y, -84], { yaw: -Math.PI / 2, sight: 7 });
  k.zone([27, Y, -83], 6, { look: k.E, pitch: 0.42, dist: 14 });
  mat(29.5, 44, -82, 5); roller(36, -82, 4.6); roller(43.4, -82, 4.6); k.trail([31, Y, -82], [34, Y, -82], 2); k.trail([38, Y, -82], [41, Y, -82], 2);
  k.deck([48.4, Y, -83], 7.5, 9, { depth: 5 });
  k.zone([48, Y, -84], 6, { look: k.E, pitch: 0.42, dist: 14 });
  mat(53, 66, -84, 6); roller(58, -84, 4.6, 7); roller(65.4, -84, 4.6, 7);
  k.route({ run: [6.2, -83] }, { jump: [9.5, -83] }, { run: [17.2, -83] }, { jump: [24, -83] }, { fight: 9 }, { run: [27.6, -82] }, { jump: [31, -82] }, { run: [32.4, -82] }, { jump: [38.6, -82] }, { run: [40, -82] }, { jump: [47, -82.4] }, { run: [51.2, -84] }, { jump: [54.4, -84] }, { jump: [61, -84] }, { run: [62, -84] }, { jump: [68.6, -84] });
}
