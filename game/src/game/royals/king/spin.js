// Round and round, off the ropes and after Pip, until he can no longer stand.
const { sin, cos, hypot } = Math;

export const spin = {
  begin(king, s, quick) {
    king.tell(s, 1.05 / quick, 'spin');
  },
  wind(king, s, dt, h) {
    king.turn(king.toward(h), 4, dt);
    if (king.p < 1) return;
    const a = king.toward(h);
    king.vx = sin(a) * 6;
    king.vz = cos(a) * 6;
    king.go('spin', king.round === 3 ? 2.6 : 3);
    s.emit({ type: 'spin', x: king.x, y: king.y, z: king.z });
  },
};

export const spinStates = {
  spin(king, s, dt, h) {
    const wild = king.round === 3;
    const a = king.toward(h);
    const pull = wild ? 15 : 11;
    king.vx += sin(a) * pull * dt;
    king.vz += cos(a) * pull * dt;
    const v = hypot(king.vx, king.vz);
    const top = wild ? 7.4 : 6.4;
    if (v > top) {
      king.vx *= top / v;
      king.vz *= top / v;
    }
    king.x += king.vx * dt;
    king.z += king.vz * dt;
    ropes(king, s);
    if (king.gap(h) < 2.15 && h.y < king.y + 1.7 && s.blow(king, { push: 11 }) === 'caught') return;
    if (king.p < 1) return;
    king.vx = king.vz = 0;
    king.go('dizzy', wild ? 2.5 : 3);
    s.emit({ type: 'topple', x: king.x, y: king.y, z: king.z });
    s.cheer('ooh', 1.3);
  },
};

// The ropes send him back in, a little slower.
function ropes(king, s) {
  const dx = king.x - king.home.x;
  const dz = king.z - king.home.z;
  const d = hypot(dx, dz);
  if (d <= king.arena - 1.7) return;
  const out = (king.vx * dx + king.vz * dz) / d;
  if (out <= 0) return;
  king.vx -= 1.9 * out * dx / d;
  king.vz -= 1.9 * out * dz / d;
  s.emit({ type: 'rope', kind: 'king', x: king.x + 1.2 * dx / d, y: king.y + 1, z: king.z + 1.2 * dz / d, power: 6 + out });
}
