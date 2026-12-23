// Whole-screen paper: the page Pip slams over the picture while a place is
// being built, the poster a villain arrives on, the last page of the trailer.
// All of them leave the same way. A fist comes through and the pieces fly.
import { DEEP, GOLD, INK, IVORY, PAPER, PINK, RED, SMALL, brush, clamp, dice, dots, edge, getGrain, lay, piece, setGrain, sheet, step, stick, trace, type, word } from './press.js';

const { sin, cos, PI, min, max, hypot, abs } = Math;
const lin = (t, a, b) => clamp((t - a) / (b - a));
const quick = (x) => 1 - (1 - x) ** 4;
const over = (x) => 1 + 3.2 * (x - 1) ** 3 + 2.2 * (x - 1) ** 2;
const TILT = -0.1;

// Two rings of wedges around a hole, each with its own torn edge.
function shatter(whole, W, H, cx, cy) {
  const N = 13;
  const r = dice(6);
  const far = hypot(max(cx, W - cx), max(cy, H - cy)) * 1.25;
  const ring = (R, wild) => Array.from({ length: N }, (_, i) => {
    const a = ((i + (r() - 0.5) * 0.5) / N) * PI * 2;
    const k = R * (1 + (r() - 0.5) * wild);
    return [cx + cos(a) * k * 1.12, cy + sin(a) * k];
  });
  const near = ring(min(W, H) * 0.14, 0.6);
  const mid = ring(min(W, H) * 0.46, 0.35);
  const rim = ring(far, 0.08);
  const out = [];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    for (const [pts, late] of [[[near[i], mid[i], mid[j], near[j]], 0], [[mid[i], rim[i], rim[j], mid[j]], 0.04]]) {
      const mx = pts.reduce((s, p) => s + p[0], 0) / 4;
      const my = pts.reduce((s, p) => s + p[1], 0) / 4;
      const line = edge(pts, 't', 200 + out.length, { amp: 9, core: 0, stride: 10 }).out;
      const x0 = max(-20, min(...line.map((p) => p[0])));
      const y0 = max(-20, min(...line.map((p) => p[1])));
      const x1 = min(W + 20, max(...line.map((p) => p[0])));
      const y1 = min(H + 20, max(...line.map((p) => p[1])));
      if (x1 <= x0 || y1 <= y0) continue;
      const face = sheet(x1 - x0, y1 - y0, whole.k);
      const x = brush(face);
      x.translate(-x0, -y0);
      trace(x, line);
      x.save();
      x.clip();
      stick(x, whole);
      x.restore();
      x.lineWidth = 6;
      x.strokeStyle = PAPER;
      x.stroke();
      const d = hypot(mx - cx, my - cy) || 1;
      out.push({ face, x0, y0, mx, my, dx: (mx - cx) / d, dy: (my - cy) / d, late, line, speed: (late ? 1700 : 2500) * (0.8 + r() * 0.5), spin: (r() < 0.5 ? -1 : 1) * (2 + r() * 3), flip: 6 + r() * 5 });
    }
  }
  return out;
}

export function makePaper(parent, { reduce = false, art } = {}) {
  const c = parent.appendChild(document.createElement('canvas'));
  c.className = 'paper';
  c.hidden = true;
  const x = c.getContext('2d');
  const kept = {};
  let W = 1600;
  let H = 1000;
  let scale = 1;
  let tall = false;
  let scene = null;
  let shards = null;
  let raf = 0;
  let last = 0;

  function fit() {
    const w = innerWidth;
    const h = innerHeight;
    const k = min(devicePixelRatio || 1, 1.25);
    tall = h > w;
    const u = tall ? w / 1000 : min(w / 1600, h / 1000);
    W = w / u;
    H = h / u;
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    scale = u * k;
  }

  const put = (img, X, Y, rot = 0, sx = 1, sy = sx) => {
    const k = img.w ? 1 : 1 / (img.k || 1);
    x.save();
    x.translate(X, Y);
    x.rotate(rot);
    x.scale(sx, sy);
    const w = img.w || img.width * k;
    const h = img.h || img.height * k;
    x.drawImage(img, -w / 2, -h / 2, w, h);
    x.restore();
  };

  // Prints a thing once per name and per shape of screen.
  function once(name, make) {
    const key = `${name} ${Math.round(W)}x${Math.round(H)}`;
    if (kept[name]?.key !== key) {
      const was = getGrain();
      setGrain(scale);
      kept[name] = { key, it: make() };
      setGrain(was);
    }
    return kept[name].it;
  }

  // ---- Pages ---------------------------------------------------------------

  // Pip's page: pink, struck by a fist, with the name of the place on it.
  function pink({ title }) {
    const cx = tall ? W * 0.5 : W * 0.6;
    const cy = H * 0.5;
    const page = once('pink', () => {
      const p = sheet(W, H);
      const y = brush(p);
      y.fillStyle = PINK;
      y.fillRect(0, 0, W, H);
      const rays = 22;
      y.fillStyle = DEEP;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * PI * 2 + 0.07;
        const b = a + (PI / rays) * (0.6 + 0.5 * abs(sin(i * 5.3)));
        y.beginPath();
        y.moveTo(cx + cos((a + b) / 2) * 260, cy + sin((a + b) / 2) * 230);
        y.lineTo(cx + cos(a) * W * 1.3, cy + sin(a) * W * 1.3);
        y.lineTo(cx + cos(b) * W * 1.3, cy + sin(b) * W * 1.3);
        y.fill();
      }
      dots(y, W, H, { pitch: 24, color: INK, tone: (u, v) => step(0.45, 1.05, hypot((u - cx / W) * 1.1, v - cy / H)) * 0.75 });
      dots(y, W, H, { pitch: 24, color: '#ff8cc8', tone: (u, v) => step(0.34, 0.05, hypot((u - cx / W) * (W / H), v - cy / H)) * 0.7 });
      lay(y, 'tooth', 'overlay', 0.5, W, H);
      lay(y, 'folds', 'hard-light', 0.36, W, H, { scale: 2.2 });
      return p;
    });
    const words = title.split(' ');
    const big = once(`pink ${title}`, () => words.map((t, i) => word(t, {
      w: min(W * 0.9, t.length * (tall ? 128 : 158) + 60), h: tall ? 190 : 230, top: [22, -14], bot: [-4, 10], fill: IVORY, side: INK, depth: [12, 17], line: 11, cut: 0,
      worn: 0.45, seed: 5 + i,
    })));
    const star = once('star', () => {
      const r = dice(12);
      return Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * PI * 2;
        const k = i % 2 ? 0.62 + r() * 0.12 : 0.95 + r() * 0.35;
        return [cos(a) * k, sin(a) * k];
      });
    });
    return (t) => {
      const k = lin(t, 0, 0.13);
      const R = k * k * hypot(W, H) * 1.25 + 30;
      if (k < 1) {
        for (const [f, color] of [[1.16, INK], [1.07, IVORY]]) {
          x.fillStyle = color;
          trace(x, star.map(([a, b]) => [cx + a * R * f, cy + b * R * f]));
          x.fill();
        }
        x.save();
        trace(x, star.map(([a, b]) => [cx + a * R, cy + b * R]));
        x.clip();
        stick(x, page);
        x.restore();
      } else stick(x, page);
      const hero = art?.pip?.('ready', 'page');
      const h = lin(t, 0.13, 0.25);
      if (hero && h) put(hero, cx + (tall ? 0 : W * 0.13), cy - (tall ? H * 0.12 : 0) + (1 - over(h)) * 500, 0.02, ((tall ? 760 : 900) / hero.height) * (1 + 0.004 * sin(t * 5)));
      big.forEach((b, i) => {
        const a = 0.17 + i * 0.06;
        const u = lin(t, a, a + 0.09);
        if (!u) return;
        x.globalAlpha = min(1, u * 2.5);
        const X = tall ? W / 2 : 70 + b.W / 2 + i * 60;
        const Y = tall ? H * 0.7 + (i - (words.length - 1) / 2) * 205 : H * 0.62 + (i - (words.length - 1) / 2) * 225;
        put(b, X, Y, TILT * 0.8, 2.2 - 1.2 * quick(u) + 0.04 * sin(lin(t, a + 0.09, a + 0.25) * PI));
        x.globalAlpha = 1;
      });
    };
  }

  // A villain's own poster, pasted across the picture in four lengths.
  function red({ who, title, sub }) {
    const mid = tall ? H * 0.42 : H * 0.47;
    const PH = tall ? 760 : 660;
    const PW = hypot(W, 300) + 200;
    const strips = once('red', () => {
      const p = sheet(PW, PH);
      const y = brush(p);
      const wedge = (color, a, b, e, f) => {
        y.fillStyle = color;
        trace(y, [[0, PH * a], [PW, PH * b], [PW, PH * f], [0, PH * e]]);
        y.fill();
      };
      y.fillStyle = RED;
      y.fillRect(0, 0, PW, PH);
      dots(y, PW, PH, { pitch: 24, color: '#a80615', tone: (u, v) => step(0.5, -0.35, u * 0.7 + v * 0.5) * 1.1 });
      dots(y, PW, PH, { pitch: 24, color: '#ff6a3c', tone: (u, v) => step(0.45, 1.1, u * 0.7 + (1 - v) * 0.45) * 0.38 });
      wedge(INK, 0.56, 0.8, 1, 1);
      wedge(GOLD, 0.5, 0.77, 0.56, 0.8);
      const n = tall ? 3 : 4;
      const cuts = Array.from({ length: n + 1 }, (_, i) => (i === n ? PW + 40 : i ? (PW * (i + [0, 0, 0.06, -0.04][i])) / n : -40));
      return cuts.slice(0, n).map((a, i) => {
        const w = cuts[i + 1] - a + 26;
        const s = piece({
          w, h: PH, pts: [[0, 6], [w - 30, -6 + (i % 2) * 8], [w, PH - 4], [26, PH + 6]], sides: ['tcct', 'tctc', 'tctt', 'ttcc'][i], seed: 90 + i, core: 13, fill: RED,
          fold: 0.42, foldScale: 2, shadow: [10, 16, 16, 0.55], paint: (z) => stick(z, p, -a, [0, 13, -8, 9][i]),
        });
        return { s, x: a + s.w / 2 - s.pad - PW / 2, y: [0, 13, -8, 9][i], from: i % 2 ? 1 : -1 };
      });
    });
    const veil = once('veil', () => {
      const v = sheet(W, H);
      const y = brush(v);
      y.fillStyle = 'rgba(20,18,31,.42)';
      y.fillRect(0, 0, W, H);
      dots(y, W, H, { pitch: 18, tone: (a, b) => 0.2 + 0.35 * step(0.3, 0.7, b) });
      return v;
    });
    const lines = title.toUpperCase().split(' ');
    const boss = lines.pop();
    const small = lines.join(' ');
    const [big, first, line] = once(`red ${title}`, () => [
      word(boss, { w: min(tall ? 900 : 940, boss.length * 150 + 20), h: 250, top: [34, -26], bot: [-6, 18], fill: GOLD, side: '#a80615', depth: [13, 20], line: 12, cut: 9, seed: 9, worn: 0.55, wornColor: '#ff9a00', shade: { color: '#ff9a00', pitch: 13 } }),
      small && word(small, { h: 128, top: [10, -6], bot: [0, -2], side: INK, depth: [10, 13], line: 9, seed: 4, worn: 0.4 }),
      sub && slip(sub),
    ]);
    const hero = art?.foe?.(who, 'laugh', 'card');
    const bx = tall ? 40 : 84;
    const by = tall ? mid + 400 : 742;
    return (t) => {
      const breathe = max(0, t - 0.6);
      x.globalAlpha = lin(t, 0, 0.05);
      stick(x, veil);
      x.globalAlpha = 1;
      strips.forEach((p, i) => {
        const k = lin(t, 0.02 + i * 0.045, 0.17 + i * 0.045);
        if (!k) return;
        x.save();
        x.translate(W / 2, mid);
        x.rotate(TILT);
        x.translate(p.x + (1 - over(k)) * p.from * W, p.y);
        x.transform(1, 0, (1 - k) * p.from * -0.5, 1, 0, 0);
        stick(x, p.s, -p.s.w / 2, -p.s.h / 2);
        x.restore();
      });
      const k = lin(t, 0.24, 0.36);
      if (hero && k) {
        const e = quick(k);
        const X = (tall ? W * 0.56 : W * 0.66) + (1 - e) * 620 - breathe * 9;
        const Y = (tall ? mid - 40 : 480) - (1 - e) * 220;
        const z = ((tall ? 900 : 1180) / hero.height) * (1.55 - 0.55 * e - 0.035 * sin(lin(t, 0.36, 0.5) * PI) + 0.012 * breathe);
        for (let i = 3; k < 1 && i; i--) {
          x.globalAlpha = 0.16;
          put(hero, X + i * 70 * (1 - k), Y - i * 26 * (1 - k), 0, z);
        }
        x.globalAlpha = 1;
        put(hero, X, Y, 0, z);
      }
      const stamp = (s, X, Y, a) => {
        const u = lin(t, a, a + 0.09);
        if (!s || !u) return;
        x.globalAlpha = min(1, u * 2.5);
        put(s, X - breathe * 4, Y, TILT * 0.9, 2.3 - 1.3 * quick(u) + 0.05 * sin(lin(t, a + 0.09, a + 0.24) * PI));
        x.globalAlpha = 1;
      };
      if (first) stamp(first, bx + first.W / 2, by - 184, 0.42);
      stamp(big, bx + big.W / 2, by, 0.5);
      const s = lin(t, 0.66, 0.8);
      if (line && s) put(line, bx + 20 + line.w / 2 - (1 - over(s)) * 700, by + 180, TILT * 0.9);
    };
  }

  // A line of small type on a slip of paper.
  function slip(text) {
    const y = brush(sheet(8, 8));
    y.font = `38px "${SMALL}"`;
    const w = y.measureText(text.toUpperCase()).width + 60;
    return piece({
      w, h: 62, pts: [[8, 4], [w - 6, -4], [w, 56], [0, 64]], sides: 'ctct', seed: 44, fill: PAPER, amp: 4, core: 0, fold: 0.35, shadow: [5, 8, 6, 0.5],
      paint: (z, _, h) => {
        z.fillStyle = INK;
        z.font = y.font;
        z.textBaseline = 'middle';
        z.fillText(text.toUpperCase(), 28, h / 2 + 3);
      },
    });
  }

  // ---- The projector -------------------------------------------------------

  function burst(t) {
    const { cx, cy } = scene;
    for (const s of shards) {
      const k = max(0, t - s.late);
      const go = k * s.speed * (1 - 0.4 * k);
      const f = cos(k * s.flip);
      x.save();
      x.translate(s.mx + s.dx * go, s.my + s.dy * go + 1000 * k * k);
      x.rotate(k * s.spin);
      x.scale(abs(f) < 0.02 ? 0.02 : f, 1);
      x.translate(-s.mx, -s.my);
      if (k) {
        x.fillStyle = 'rgba(10,8,20,.4)';
        x.translate(14, 22);
        trace(x, s.line);
        x.fill();
        x.translate(-14, -22);
      }
      if (f > 0) stick(x, s.face, s.x0, s.y0);
      else {
        x.fillStyle = '#e4dbc6';
        trace(x, s.line);
        x.fill();
      }
      x.restore();
    }
    const fist = art?.fist?.();
    if (!fist) return;
    const k = lin(t, 0, 0.1);
    const g = 0.3 + 1.1 * quick(k) - 3 * max(0, t - 0.13);
    if (g > 0.05) put(fist, cx - max(0, t - 0.13) * 300, cy + max(0, t - 0.13) * 1000, -0.1, (g * H * 0.62) / fist.height);
  }

  function draw() {
    const { t } = scene;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, c.width, c.height);
    x.scale(scale, scale);
    if (scene.fade) x.globalAlpha = 1 - lin(t, 0, 0.18);
    else if (reduce && scene.page) x.globalAlpha = lin(t, 0, 0.15);
    const hit = (a, n, l) => (t > a && t < a + l ? (1 - (t - a) / l) * n : 0);
    const shake = reduce ? 0 : shards ? hit(0, 22, 0.2) : scene.kind === 'pink' ? hit(0.1, 20, 0.16) + hit(0.27, 12, 0.14) : hit(0.36, 14, 0.24) + hit(0.6, 10, 0.16);
    if (shake) x.translate(sin(t * 190) * shake, cos(t * 230) * shake);
    if (scene.fade) stick(x, scene.whole);
    else if (shards) burst(t);
    else scene.page(reduce ? 9 : t);
    x.globalAlpha = 1;
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = min(0.05, (now - last) / 1000);
    last = now;
    if (!scene) return;
    scene.t += dt;
    draw();
    if (scene.t < scene.till) return;
    const { done } = scene;
    scene.till = Infinity;
    done?.();
  }

  // Puts a page up and settles once it has landed.
  async function show(page, till) {
    fit();
    await type();
    shards = null;
    const make = { pink, red }[page.kind];
    return new Promise((done) => {
      scene = { kind: page.kind, page: make(page), t: 0, till: reduce ? 0.2 : till, done };
      c.hidden = false;
      last = performance.now();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    });
  }

  function clear() {
    cancelAnimationFrame(raf);
    scene = shards = null;
    c.hidden = true;
  }

  // The fist comes through whatever is up.
  function tear() {
    if (!scene || shards || scene.fade) return Promise.resolve();
    const whole = sheet(W, H, scale);
    whole.k = scale;
    brush(whole).drawImage(c, 0, 0, W, H);
    return new Promise((resolve) => {
      const done = () => {
        clear();
        resolve();
      };
      if (reduce) scene = { fade: true, whole, t: 0, till: 0.2, done };
      else {
        const cx = W * 0.5;
        const cy = H * 0.52;
        shards = shatter(whole, W, H, cx, cy);
        scene = { kind: 'tear', cx, cy, t: 0, till: 0.85, done };
      }
      last = performance.now();
    });
  }

  addEventListener('resize', () => {
    if (!scene) return;
    // A page cannot be stretched. It simply goes.
    const { done } = scene;
    clear();
    done?.();
  });

  return {
    get up() { return !!scene; },
    page: (title) => show({ kind: 'pink', title: title.toUpperCase() }, 0.55),
    villain: (card) => show({ kind: 'red', ...card }, 0.85),
    tear, clear, slip,
  };
}
