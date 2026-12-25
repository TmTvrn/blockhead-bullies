// Seven hand-turned raw wood rollers (`trunk`) with deeply grooved concentric end rings,
// stacked stably (4 on bottom, 3 on top) in a snug craftsman wooden cradle with angled
// cheek-braces, cast brass corner straps, end caps, and domed brass pins.
export const info = { id: 'log-pile', size: [1.6, 0.8, 1.6], triangles: 12500 };

export function make({ Board, at }) {
  const parts = [];

  // Roller geometry parameters (tight equilateral nesting: zero floating, zero intersection)
  const r = 0.142;
  const dx = r * 2 + 0.006; // 0.290 m spacing on bottom row
  const dy = Math.sqrt((r * 2) ** 2 - (dx / 2) ** 2); // exact nestled contact height ~0.244 m
  const yBeamTop = 0.14;
  const yBot = yBeamTop + r; // 0.282 m
  const yTop = yBot + dy;    // 0.526 m

  // 1. SEVEN RAW TURNED WOOD ROLLERS (`trunk`) WITH CRISP GROOVED CONCENTRIC END RINGS
  const rollersSpec = [
    // Bottom row (4)
    { x: -1.5 * dx, y: yBot, zOff: 0.022, len: 1.52, dr: 0.002 },
    { x: -0.5 * dx, y: yBot, zOff: -0.024, len: 1.48, dr: -0.001 },
    { x: 0.5 * dx, y: yBot, zOff: 0.016, len: 1.54, dr: 0.001 },
    { x: 1.5 * dx, y: yBot, zOff: -0.018, len: 1.49, dr: -0.002 },
    // Top row (3), nestled cleanly in the valleys
    { x: -1.0 * dx, y: yTop, zOff: -0.015, len: 1.51, dr: 0.001 },
    { x: 0.0, y: yTop, zOff: 0.028, len: 1.55, dr: 0.002 },
    { x: 1.0 * dx, y: yTop, zOff: -0.022, len: 1.47, dr: -0.001 },
  ];

  const logs = new Board();
  for (let i = 0; i < rollersSpec.length; i++) {
    const { x, y, zOff, len, dr } = rollersSpec[i];
    const R = r + dr;
    const hL = len / 2;
    const m = at(x, y, zOff, Math.PI / 2, 0, 0);
    // Crisp concentric year-ring grooves on both ends (2 deep grooves + center lathe dimple)
    const prof = [
      // Back end (-hL)
      [0, -hL + 0.012],
      [R * 0.15, -hL + 0.002, 0.5],
      [R * 0.34, -hL + 0.002, 0.6],
      [R * 0.44, -hL + 0.017, 0.85], // deep inner year-ring groove
      [R * 0.54, -hL + 0.002, 0.6],
      [R * 0.67, -hL + 0.002, 0.6],
      [R * 0.77, -hL + 0.017, 0.85], // deep outer year-ring groove
      [R * 0.86, -hL + 0.002, 0.7],
      [R * 0.94, -hL + 0.004, 0.9],
      [R, -hL + 0.016, 1.0],
      // Gently turned barrel with subtle organic fullness
      [R * 1.008, 0.0, 0.2],
      // Front end (+hL)
      [R, hL - 0.016, 1.0],
      [R * 0.94, hL - 0.004, 0.9],
      [R * 0.86, hL - 0.002, 0.7],
      [R * 0.77, hL - 0.017, 0.85],
      [R * 0.67, hL - 0.002, 0.6],
      [R * 0.54, hL - 0.002, 0.6],
      [R * 0.44, hL - 0.017, 0.85],
      [R * 0.34, hL - 0.002, 0.6],
      [R * 0.15, hL - 0.002, 0.5],
      [0, hL - 0.012],
    ];
    logs.turned(prof, 32, { at: m });
  }
  // Bark side: the grain runs along each log. Every triangle is unrolled for itself, so nothing smears where the angle starts over.
  const rolled = logs.take('trunk', 'rollers'), g = rolled.geometry.index ? rolled.geometry.toNonIndexed() : rolled.geometry, P = g.attributes.position, N = g.attributes.normal, way = P.clone();
  for (let i = 0; i < P.count; i += 3) {
    const cx = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, cy = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, side = Math.abs(N.getZ(i) + N.getZ(i + 1) + N.getZ(i + 2)) < 2;
    const k = rollersSpec.reduce((b, q, j) => ((q.x - cx) ** 2 + (q.y - cy) ** 2 < (rollersSpec[b].x - cx) ** 2 + (rollersSpec[b].y - cy) ** 2 ? j : b), 0), c = rollersSpec[k], mid = Math.atan2(cx - c.x, cy - c.y);
    for (let j = i; j < i + 3; j++) { let a = Math.atan2(P.getX(j) - c.x, P.getY(j) - c.y); a -= Math.round((a - mid) / (2 * Math.PI)) * 2 * Math.PI; way.setXYZ(j, P.getZ(j) + k * 0.61, a * r + k * 1.13, side ? 2 : 0); }
  }
  g.setAttribute('way', way); parts.push({ ...rolled, geometry: g });

  // 2. CRAFTSMAN WOODEN CRADLE (`plank` base sills/stretchers + `gold` snug cheek-posts & braces)
  const cradleWood = new Board();
  const zFrame = 0.46;
  const xOuterLog = 1.5 * dx + r; // 0.577 m — outer surface of the outermost bottom rollers
  const xPost = xOuterLog + 0.052; // 0.629 m — inner face (0.574 m) hugs outer rollers snugly

  for (const sz of [-1, 1]) {
    const z = sz * zFrame;
    // Wide beveled sill beam resting on the ground (y = 0 to 0.14)
    cradleWood.box(0, 0.07, z, xPost * 2 + 0.24, 0.14, 0.14, { bevel: 0.016 });
    // Crisp wooden chock wedges seated cleanly against the lower outer cheeks of the end rollers
    for (const sx of [-1, 1]) {
      cradleWood.box(sx * (xOuterLog - 0.015), 0.156, z, 0.072, 0.044, 0.112, { bevel: 0.009 });
    }
  }
  // Two longitudinal lower stretcher beams connecting front & back sills cleanly off the ground
  for (const sx of [-1, 1]) {
    cradleWood.box(sx * 0.41, 0.068, 0, 0.10, 0.092, zFrame * 2 - 0.06, { bevel: 0.012 });
  }
  parts.push(cradleWood.take('plank', 'cradle-base'));

  // Four stout upright cheek-posts + angled exterior knee braces + side retaining rails
  const posts = new Board();
  for (const sx of [-1, 1]) {
    const x = sx * xPost;
    for (const sz of [-1, 1]) {
      const z = sz * zFrame;
      // Stout upright cheek-post rising from the sill beam to y = 0.70
      posts.box(x, 0.42, z, 0.108, 0.56, 0.12, { bevel: 0.015 });
      // Angled wooden knee brace on the outside of each post tying into the extended sill foot
      const mBrace = at(x + sx * 0.078, 0.21, z, 0, 0, sx * 0.48);
      posts.box(0, 0, 0, 0.062, 0.18, 0.088, { bevel: 0.009, at: mBrace });
    }
    // Longitudinal side retaining rail joining front & back posts
    posts.box(x, 0.46, 0, 0.072, 0.105, zFrame * 2 + 0.06, { bevel: 0.012 });
  }
  parts.push(posts.take('gold', 'cradle-posts'));

  // 3. CAST BRASS CORNER BRACKETS, END CAPS, FOOT PADS & DOMED BRASS PINS (`brass`)
  const brass = new Board();
  const addStud = (x, y, z, rx, ry, rz, rad = 0.025) => {
    const h = rad * 0.48;
    const m = at(x, y, z, rx, ry, rz);
    brass.turned([[0, 0], [rad, 0], [rad, h * 0.4, 1], [rad * 0.72, h * 0.88, 0.7], [0, h]], 10, { at: m });
  };

  for (const sx of [-1, 1]) {
    const x = sx * xPost;
    for (const sz of [-1, 1]) {
      const z = sz * zFrame;
      // Brass cap + domed finial pin on top of each upright post
      brass.box(x, 0.706, z, 0.12, 0.03, 0.132, { bevel: 0.008 });
      addStud(x, 0.721, z, 0, 0, 0, 0.028);
      // Brass face strap wrapping the post-to-sill corner joint
      brass.box(x, 0.145, z + sz * 0.068, 0.124, 0.095, 0.018, { bevel: 0.005 });
      // Domed brass pins fastening the side rails, base corners, and lower stretcher joints
      addStud(x + sx * 0.054, 0.46, z, 0, 0, -sx * Math.PI / 2, 0.025);
      addStud(x, 0.145, z + sz * 0.077, sz * Math.PI / 2, 0, 0, 0.021);
      addStud(sx * 0.41, 0.07, z + sz * 0.07, sz * Math.PI / 2, 0, 0, 0.020);
      // Brass foot pad under each sill end
      brass.box(sx * (xPost + 0.04), 0.012, z, 0.18, 0.024, 0.148, { bevel: 0.005 });
    }
  }
  parts.push(brass.take('brass', 'cradle-brass'));

  return { parts };
}
