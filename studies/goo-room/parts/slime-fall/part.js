// A broad smooth elbow with a near-horizontal mouth and a steep outside arc.
// Long ribbons pick up light along one continuous stream, narrowing under gravity.
export const info = { id: 'slime-fall', size: [2.2, 6.2, 1.8], triangles: 18000 };
const { sin, cos, PI, min, max, exp } = Math;
const tau = PI * 2;
const bell = (d) => exp(-d * d);
const ease = (v) => { v = min(1, max(0, v)); return v * v * (3 - 2 * v); };
const bend = 1.05;
function center(h) {
  return [bend - .058 * sin(1.29 * h) - .05 * ease(h / 4), -.88 - h, .10 * sin(.95 * h)];
}
function radius(h) {
  return .216 + .177 * exp(-.51 * h) + .015 * sin(2.4 * h);
}
function point(angle, row) {
  const a = min(row / 20, 1) * PI / 2, h = max(0, row - 20) * (5.02 / 65);
  const [x, y, z] = center(h);
  const r = radius(h), twist = .72 * h + .21 * sin(1.4 * h) + .45 * a;
  const folds = 1 + (.072 + .067 * ease(h)) * cos(5 * angle - 4 * twist)
    + .073 * sin(3 * angle - 2 * twist) + .03 * cos(8 * angle - twist);
  const flare = (.51 + .085 * cos(5 * angle) - .071 * sin(3 * angle)) * exp((h - 5.02) * 8);
  const wide = cos(angle) * ((r - .123 * cos(a)) * folds + flare);
  return [x + (wide + bend) * sin(a) - bend, y + (wide + .88) * cos(a),
    z + sin(angle) * ((r + .095 * cos(a)) * folds + flare)];
}

// Open matched windows on the two sides of the elbow. Turn their edges in
// toward each other to form a rounded throat with continuous wet highlights.
function stream({ T, own }) {
  const positions = [], faces = [], count = 48, end = 85;
  const at = (i, j) => j * count + i % count;
  const vertex = (p) => positions.push(...p) / 3 - 1;
  const quad = (a, b, c, d) => faces.push(a, b, c, a, c, d);
  const tears = [[9, 16, 2, 3], [15, 24, 2, 4]];
  for (let j = 0; j <= end; j++) {
    for (let i = 0; i < count; i++) {
      vertex(point(tau * i / count, j));
      if (j === end || tears.some(([u, v, w, h]) =>
        Math.abs(min(i + .5, count - i - .5) - u) < w && Math.abs(j + .5 - v) < h)) continue;
      quad(at(i, j), at(i+1, j), at(i+1, j+1), at(i, j+1));
    }
  }
  for (const [u,v,w,h] of tears) {
    const boundary = [];
    for (let i = -w; i < w; i++) boundary.push([i, -h]);
    for (let j = -h; j < h; j++) boundary.push([w, j]);
    for (let i = w; i > -w; i--) boundary.push([i, h]);
    for (let j = h; j > -h; j--) boundary.push([-w, j]);
    let last;
    for (let step = 0; step <= 10; step++) {
      const t = step / 10;
      const loop = boundary.map(([i, j]) => {
        const k = (1 - .23 * sin(t * PI)) / Math.hypot(i/w, j/h);
        const a = tau * (u + i * k) / count, row = v + j * k;
        const front = point(a, row), back = point(-a, row);
        const p = front.map((val, n) => val + (back[n] - val) * (1 - cos(t * PI)) / 2);
        if (step > 0 && step < 10) return vertex(p);
        const index = at(step ? count - u - i : u + i, v + j);
        positions.splice(3 * index, 3, ...p);
        return index;
      });
      if (last) last.forEach((idx,i) => {
        const next = (i+1) % loop.length;
        quad(idx, last[next], loop[next], loop[i]);
      });
      last = loop;
    }
  }
  const base = positions.length / 3;
  for (let i = 0; i < count; i++) vertex(point(tau * i / count, end));
  const startCap = vertex([0, 0, 0]), finishCap = vertex(center(5.02));
  for (let i = 0; i < count; i++) {
    faces.push(startCap, at(i+1,0), at(i,0), finishCap, base+i, base+(i+1)%count);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return own('slime', 'Torn ribbon', g);
}

export function make(kit) {
  const { skin } = kit;
  const parts = [stream(kit)];
  parts.push(skin('slime', 'Loose strand', (u,v) => {
    const h = .56 + v * 3.75, [x,y,z] = center(h);
    const a = 2.24 - v * 3.46, drift = sin(PI * v);
    const r = .126 - .066 * drift + .024 * bell((v - .84) * 12);
    const offset = radius(h) * .57 + .365 * drift;
    return [x + offset * cos(a) + r * cos(u * tau), y, z + offset * sin(a) + r * sin(u * tau)];
  }, 18, 38, true));
  // The bulb carries most of the volume low; the capillary neck lags behind.
  for (const [h, a, distance, r, length] of [
    [3.21, 2.9, .44, .086, .49], [3.53, 2.8, .52, .033, .072],
    [3.63, .8, .49, .077, .38], [3.94, .4, .53, .045, .13],
    [4.08, 4.5, .28, .08, .54], [4.28, 1.98, .427, .062, .26],
    [4.59, 2.24, .55, .043, .094], [4.84, .5, .58, .067, .19],
  ]) {
    const [x,y,z] = center(h);
    parts.push(skin('slime', 'Pendant', (u,v) => {
      const s = sin(v * PI), b = r * s * (.73 - .61 * cos(v * PI));
      const d = distance - length * .34 * (1 - v);
      return [x + d * cos(a) + b * cos(tau*u), y + length * .5 * cos(v*PI),
        z + d * sin(a) + b * sin(tau*u)];
    }, 16, 11, true));
  }

  // Each travelling bulge starts and ends buried in the stream. Interleave
  // three at an uneven spacing, accelerating each one as it falls.
  const moving = [.0, .37, .72].map((phase, i) => ({
    name: 'surge' + i, at: center(2),
    parts: [skin('slime', 'Wave', (u,v) => {
      const a = tau * u, r = .34 * sin(PI * v) * (1 - .22 * cos(PI * v)) * (1 + .108 * cos(4*a - v*3));
      return [r * cos(a), .63 * cos(PI*v), r * sin(a)];
    }, 40, 16, true)],
    phase,
  }));
  function tick(t, nodes) {
    for (const {name, phase} of moving) {
      const p = (t * .41 + phase) % 1;
      const h = .89 + 3.97 * p * (.53 + .47 * p);
      const visible = ease(p / .21) * ease((1 - p) / .19);
      const r = radius(h) * (1.11 + phase * .091) * visible / .34;
      const node = nodes[name];
      node.position.set(...center(h));
      node.scale.set(r, visible * (.85 + phase * .45), r);
      node.rotation.y = -h;
    }
  }
  return { parts, moving, tick };
}
