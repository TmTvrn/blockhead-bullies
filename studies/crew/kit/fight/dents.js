// The dents of one bully as plain numbers for the savegame. A dent is twelve whole ones: which mesh, then hundredths: place (3), size, dent, scrape, chip, soot, way of the scratches (3).
const { cos, max, round, sin } = Math;
const MOST = 24; // the last so many are kept

function stamp(damage, d) {
  const [, x, y, z, r, dent, scrape, chip, soot, ax, ay, az] = d.map((v) => v / 100);
  damage?.hit(d[0], { x, y, z }, { r, dent, scrape, chip, soot, along: { x: ax, y: ay, z: az } });
}

/** Stamps a dent and remembers it in the record. */
export function addDent({ dents }, damage, toy, at, o = {}) {
  const along = o.along ?? { x: sin(at.x * 37 + dents.length), y: 0.4, z: cos(at.z * 53) },
    { r = 0.2, dent = 1, scrape = 0.8, chip = 0.8, soot = 0 } = o,
    numbers = [at.x, at.y, at.z, r, dent, scrape, chip, soot, along.x, along.y, along.z],
    d = [toy, ...numbers.map((v) => round(v * 100))];
  dents.push(d);
  if (dents.length > MOST) dents.shift();
  stamp(damage, d);
}

/** What one blow leaves: one or two dents. `crack` = the event of that name for a blow on the face, nothing for one on the body; `tears` = the new look. */
export function dentsOf(crack, tears) {
  if (!crack) return [tears ? { r: 0.42, dent: 1, scrape: 0.8, chip: 1 } : { r: 0.26 }];
  const s = crack.share ?? 0,
    along = { x: 0.8, y: 0.6 - crack.level * 0.3, z: 0 },
    bowl = tears
      ? { r: 0.52 + 0.06 * s, dent: 0.9 + 0.25 * s, scrape: 1, chip: 1, soot: max(0, s - 0.38) * 2 }
      : { r: 0.3 + 0.25 * s, dent: 1, scrape: 1, chip: 1 },
    scratches = { r: 0.4 + 0.3 * s, dent: tears ? 0 : 0.2, scrape: 1, chip: tears ? 0 : 0.5, along };
  return [bowl, scratches];
}

export function wearDents(record, damage) {
  damage.clear?.();
  for (const d of record.dents) stamp(damage, d);
}
