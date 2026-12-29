// Queen Bully, drawn on a canvas for the poster: family of saw, bomb and walker. Yellow square plate, eyes shut for joy, all her teeth, red cast metal, blue limbs, brass crown.
// drawQueen(g, x, y, s)   x, y = middle of her face, s = width of the face plate in pixels
const poly = (g, list, fill, line, w = 0) => {
  g.beginPath();
  list.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = w;
    g.lineJoin = 'round';
    g.stroke();
  }
};
const shade = (g, x0, y0, x1, y1, ...c) => {
  const l = g.createLinearGradient(x0, y0, x1, y1);
  c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v));
  return l;
};
export function drawQueen(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s / 100, s / 100);
  g.lineJoin = 'round';
  const INK = '#1a1016';
  // blue arms: the left one on her hip, the right one waves
  g.lineCap = 'round';
  for (const [pts, w] of [
    [
      [
        [-62, 78],
        [-108, 108],
        [-74, 140],
      ],
      21,
    ],
    [
      [
        [62, 78],
        [112, 72],
        [122, 14],
      ],
      21,
    ],
  ]) {
    for (const [c, k] of [
      [INK, 6],
      ['#1f47a6', 0],
      ['#4f7be0', -13],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w + k;
      g.beginPath();
      pts.forEach(([a, b], i) => (i ? g.lineTo(a - (k === -13 ? 3 : 0), b - (k === -13 ? 3 : 0)) : g.moveTo(a, b)));
      g.stroke();
    }
    g.fillStyle = '#c79a4c';
    g.beginPath();
    g.arc(pts[1][0], pts[1][1], 9, 0, 7);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.stroke();
  }
  for (const [a, b, t] of [
    [-70, 140, 0.4],
    [123, 4, -0.2],
  ]) {
    g.save();
    g.translate(a, b);
    g.rotate(t);
    poly(
      g,
      [
        [-16, -13],
        [16, -13],
        [19, 8],
        [10, 17],
        [-10, 17],
        [-19, 8],
      ],
      shade(g, 0, -15, 0, 17, '#e2342c', '#8f0f10'),
      INK,
      4,
    );
    g.restore();
  }
  // the wide red skirt of cast plates
  poly(
    g,
    [
      [-46, 50],
      [46, 50],
      [62, 84],
      [104, 190],
      [-104, 190],
      [-62, 84],
    ],
    shade(g, -90, 0, 90, 0, '#e8392f', '#c81d18', '#7d0c0f'),
    INK,
    5,
  );
  g.strokeStyle = '#6d0a0d';
  g.lineWidth = 3;
  for (const [a, b] of [
    [-22, -40],
    [0, 0],
    [22, 40],
  ]) {
    g.beginPath();
    g.moveTo(a, 90);
    g.lineTo(b, 190);
    g.stroke();
  }
  poly(
    g,
    [
      [-66, 84],
      [66, 84],
      [70, 98],
      [-70, 98],
    ],
    shade(g, 0, 84, 0, 98, '#f3cd7e', '#a9762c'),
    INK,
    4,
  );
  for (const a of [-48, -16, 16, 48]) {
    g.fillStyle = '#6b4714';
    g.beginPath();
    g.arc(a, 91, 3.4, 0, 7);
    g.fill();
  }
  // ruff of cream zigzag
  const ruff = [];
  for (let i = 0; i <= 14; i++) ruff.push([-70 + i * 10, i % 2 ? 74 : 58]);
  poly(g, [[-52, 44], [52, 44], ...ruff.reverse()], shade(g, 0, 44, 0, 74, '#fff8ea', '#cdbb9f'), INK, 4);
  // head: red block behind the yellow plate
  poly(
    g,
    [
      [-58, -46],
      [-46, -58],
      [50, -58],
      [62, -46],
      [62, 46],
      [50, 58],
      [-46, 58],
      [-58, 46],
    ],
    shade(g, -58, 0, 62, 0, '#e8392f', '#8f0f10'),
    INK,
    5,
  );
  poly(
    g,
    [
      [-50, -44],
      [-44, -50],
      [44, -50],
      [50, -44],
      [50, 44],
      [42, 50],
      [-44, 50],
      [-50, 44],
    ],
    shade(g, -50, -50, 40, 50, '#ffd64a', '#f2b31c', '#d38f0c'),
    INK,
    4,
  );
  g.strokeStyle = '#ffeaa0';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(-45, 40);
  g.lineTo(-45, -43);
  g.lineTo(40, -45);
  g.stroke();
  // She beams: eyes shut for joy in two high arcs, a lash at each outer corner, and the widest row of polished teeth in the works.
  g.strokeStyle = INK;
  g.lineCap = 'round';
  for (const d of [-1, 1]) {
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(d * 9, -6);
    g.quadraticCurveTo(d * 23, -31, d * 37, -8);
    g.stroke();
    poly(
      g,
      [
        [d * 35, -13],
        [d * 49, -20],
        [d * 40, -4],
      ],
      INK,
    );
    g.fillStyle = '#ff8f5a';
    g.beginPath();
    g.ellipse(d * 38, 6, 7, 4.5, 0, 0, 7);
    g.fill();
  }
  g.beginPath();
  g.moveTo(-42, 9);
  g.quadraticCurveTo(0, 22, 42, 9);
  g.quadraticCurveTo(34, 45, 0, 45);
  g.quadraticCurveTo(-34, 45, -42, 9);
  g.fillStyle = INK;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = '#e2342c';
  g.beginPath();
  g.ellipse(2, 48, 17, 11, 0, 0, 7);
  g.fill();
  g.fillStyle = '#fffaf0';
  for (let i = -3; i <= 3; i++) {
    const a = i * 10.6,
      top = 18 - 0.0062 * a * a;
    poly(
      g,
      [
        [a - 4.7, top - 3],
        [a + 4.7, top - 3],
        [a + 3.9, top + 12],
        [a - 3.9, top + 12],
      ],
      '#fffaf0',
    );
  }
  g.restore();
  g.fillStyle = '#fff';
  poly(
    g,
    [
      [-24, 14],
      [-22, 19],
      [-17, 21],
      [-22, 23],
      [-24, 28],
      [-26, 23],
      [-31, 21],
      [-26, 19],
    ],
    '#ffffff',
    '#ffc021',
    1,
  );
  for (const [a, b] of [
    [-42, -41],
    [41, -41],
    [41, 41],
    [-42, 41],
  ]) {
    g.fillStyle = '#b9b4ae';
    g.beginPath();
    g.arc(a, b, 4, 0, 7);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(a - 2.5, b - 1);
    g.lineTo(a + 2.5, b + 1);
    g.stroke();
  }
  // brass crown, a little askew
  g.save();
  g.translate(2, -57);
  g.rotate(0.07);
  poly(
    g,
    [
      [-46, 0],
      [-56, -44],
      [-30, -22],
      [-18, -58],
      [0, -26],
      [18, -58],
      [30, -22],
      [56, -44],
      [46, 0],
    ],
    shade(g, -50, 0, 50, 0, '#ffe39a', '#c79a4c', '#8a5a1c'),
    INK,
    5,
  );
  poly(
    g,
    [
      [-48, -2],
      [48, -2],
      [46, 12],
      [-46, 12],
    ],
    shade(g, 0, -2, 0, 12, '#e8b95e', '#8a5a1c'),
    INK,
    4,
  );
  for (const [a, b, c] of [
    [-56, -46, '#e2342c'],
    [-18, -61, '#4f7be0'],
    [18, -61, '#4f7be0'],
    [56, -46, '#e2342c'],
    [0, 5, '#e2342c'],
  ]) {
    g.fillStyle = c;
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(a, b, 6.5, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(a - 2, b - 2, 1.8, 0, 7);
    g.fill();
  }
  g.restore();
  g.restore();
}
