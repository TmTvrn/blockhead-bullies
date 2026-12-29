// Everything printed in the works, on one sheet of 2048: labels of PEP, posters, signs. RECT[name] = [u0, v0, u1, v1] on the sheet.
// The list of ingredients is scuffed at the same spot on every pack: it is one drawing.
import { drawQueen } from './queen.js';
const N = 2048,
  PLACE = {
    poster: [0, 0, 768, 1088],
    vend: [768, 0, 640, 1088],
    pack: [1408, 0, 320, 448],
    back: [1728, 0, 320, 448],
    can: [1408, 448, 640, 320],
    wrap: [1408, 768, 320, 320],
    acid: [1728, 768, 320, 320],
    bins: [0, 1088, 1024, 256],
    tri: [1024, 1088, 320, 320],
    wet: [1344, 1088, 320, 320],
    apple: [1664, 1088, 256, 256],
    stripes: [0, 1344, 1024, 128],
    bread: [0, 1472, 256, 256],
    crate: [256, 1472, 512, 512],
    white: [1984, 1984, 64, 64],
  };
export const RECT = Object.fromEntries(
  Object.entries(PLACE).map(([k, [x, y, w, h]]) => [
    k,
    k === 'white'
      ? [2016 / N, 1 - 2016 / N, 2016 / N, 1 - 2016 / N]
      : [(x + 1) / N, 1 - (y + h - 1) / N, (x + w - 1) / N, 1 - (y + 1) / N],
  ]),
);
const TEAL = '#0d8fa3',
  DEEP = '#075a72',
  CREAM = '#fff3d8',
  PINK = '#f0357e',
  INK = '#1a1016',
  YEL = '#ffc928',
  F = (s, w = 900) => `${w} ${s}px "Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif`;
let seed = 3;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// PEP: three fat letters on a tilted burst, drawn as strokes so that it looks the same everywhere.
function logo(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.rotate(-0.12);
  g.scale(s, s);
  g.fillStyle = YEL;
  g.strokeStyle = INK;
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 2 * Math.PI,
      r = i % 2 ? 1 : 0.84;
    g.lineTo(Math.cos(a) * r * 1.28, Math.sin(a) * r * 0.92);
  }
  g.closePath();
  g.fill();
  const P = (dx) => {
    g.moveTo(dx - 0.2, 0.42);
    g.lineTo(dx - 0.2, -0.4);
    g.lineTo(dx, -0.4);
    g.arc(dx, -0.17, 0.23, -Math.PI / 2, Math.PI / 2);
    g.lineTo(dx - 0.2, 0.06);
  };
  for (const [c, w, o] of [
    [INK, 0.36, 0.04],
    [CREAM, 0.27, 0],
    [PINK, 0.17, 0],
  ]) {
    g.save();
    g.translate(o, o);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    P(-0.62);
    g.moveTo(0.2, -0.4);
    g.lineTo(-0.12, -0.4);
    g.lineTo(-0.12, 0.42);
    g.lineTo(0.2, 0.42);
    g.moveTo(-0.12, 0.01);
    g.lineTo(0.14, 0.01);
    P(0.68);
    g.stroke();
    g.restore();
  }
  g.restore();
}
// The one sign for acid: a drop that has bitten a piece out of a bar.
export function acid(g, x, y, s, ink = INK) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(0, -0.62);
  g.bezierCurveTo(0.1, -0.38, 0.3, -0.24, 0.3, -0.02);
  g.arc(0, -0.02, 0.3, 0, Math.PI);
  g.bezierCurveTo(-0.3, -0.24, -0.1, -0.38, 0, -0.62);
  g.fill();
  g.beginPath();
  g.moveTo(-0.66, 0.3);
  g.lineTo(-0.4, 0.3);
  g.bezierCurveTo(-0.32, 0.36, -0.3, 0.5, -0.18, 0.47);
  g.bezierCurveTo(-0.08, 0.44, 0, 0.6, 0.12, 0.5);
  g.bezierCurveTo(0.24, 0.42, 0.3, 0.42, 0.4, 0.3);
  g.lineTo(0.66, 0.3);
  g.lineTo(0.66, 0.66);
  g.lineTo(-0.66, 0.66);
  g.closePath();
  g.fill();
  for (const [a, b, r] of [
    [-0.44, 0.1, 0.07],
    [0.46, 0.05, 0.09],
    [0.4, -0.2, 0.05],
  ]) {
    g.beginPath();
    g.arc(a, b, r, 0, 7);
    g.fill();
  }
  g.restore();
}
function wear(g, w, h, n) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${rnd() > 0.5 ? '255,250,235' : '40,24,40'},${0.05 + 0.1 * rnd()})`;
    g.beginPath();
    const x = rnd() * w,
      y = rnd() * h,
      r = 1 + 5 * rnd() ** 3;
    g.ellipse(x, y, r * (1 + 3 * rnd()), r, rnd() * 3, 0, 7);
    g.fill();
  }
}
const rays = (g, w, h, x, y, a, b) => {
  g.fillStyle = a;
  g.fillRect(0, 0, w, h);
  g.fillStyle = b;
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * 2 * Math.PI;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 3000 * Math.cos(t), y + 3000 * Math.sin(t));
    g.lineTo(x + 3000 * Math.cos(t + 0.175), y + 3000 * Math.sin(t + 0.175));
    g.fill();
  }
};
const DRAW = {
  pack(g, w, h) {
    rays(g, w, h, w / 2, h * 0.4, TEAL, '#18a9bd');
    logo(g, w / 2, h * 0.36, w * 0.36);
    g.fillStyle = CREAM;
    g.fillRect(0, h * 0.68, w, h * 0.2);
    g.fillStyle = DEEP;
    g.font = F(30);
    g.textAlign = 'center';
    g.fillText('CRUNCH', w / 2, h * 0.76);
    g.fillStyle = PINK;
    g.font = F(23);
    g.fillText('one more!', w / 2, h * 0.84);
    g.fillStyle = PINK;
    g.fillRect(0, h * 0.93, w, h * 0.07);
    wear(g, w, h, 60);
  },
  back(g, w, h) {
    g.fillStyle = CREAM;
    g.fillRect(0, 0, w, h);
    g.fillStyle = TEAL;
    g.fillRect(0, 0, w, 70);
    logo(g, 60, 36, 32);
    g.fillStyle = CREAM;
    g.font = F(24);
    g.textAlign = 'left';
    g.fillText('What is in it', 110, 44);
    g.fillStyle = '#40313c';
    g.font = F(23, 700);
    ['Ingredients:', 'sugar, salt, crunch,', 'more sugar, red,', '', '', 'and love.'].forEach((t, i) =>
      g.fillText(t, 24, 122 + i * 34),
    );
    // The scuff: always here.
    for (let i = 0; i < 150; i++) {
      g.strokeStyle = `rgba(${225 + rnd() * 30},${215 + rnd() * 25},${200 + rnd() * 25},.8)`;
      g.lineWidth = 2 + rnd() * 6;
      const x = 14 + rnd() * 270,
        y = 206 + rnd() * 62;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 26 + rnd() * 30, y - 8 + rnd() * 10);
      g.stroke();
    }
    g.fillStyle = '#5b4a50';
    g.font = F(23, 700);
    g.fillStyle = INK;
    for (let i = 0; i < 34; i++) g.fillRect(30 + i * 7.6, 370, 1.5 + rnd() * 4.5, 52);
    wear(g, w, h, 40);
  },
  can(g, w, h) {
    rays(g, w, h, w * 0.25, h * 0.5, PINK, '#ff5c98');
    g.fillStyle = CREAM;
    g.fillRect(0, h * 0.86, w, h * 0.05);
    g.fillRect(0, h * 0.09, w, h * 0.05);
    logo(g, w * 0.25, h * 0.5, h * 0.34);
    logo(g, w * 0.75, h * 0.5, h * 0.34);
    wear(g, w, h, 60);
  },
  wrap(g, w, h) {
    rays(g, w, h, w / 2, h / 2, YEL, '#ffdb5e');
    logo(g, w / 2, h / 2, w * 0.34);
    g.strokeStyle = '#ffffff70';
    for (let i = 0; i < 26; i++) {
      g.lineWidth = 1 + 3 * rnd();
      g.beginPath();
      g.moveTo(rnd() * w, rnd() * h);
      g.lineTo(rnd() * w, rnd() * h);
      g.stroke();
    }
  },
  poster(g, w, h) {
    rays(g, w, h, w / 2, h * 0.42, '#f7dfa6', '#f4c95c');
    const r = g.createRadialGradient(w / 2, h * 0.4, 40, w / 2, h * 0.4, w * 0.75);
    r.addColorStop(0, '#fff6d0');
    r.addColorStop(1, '#fff6d000');
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
    drawQueen(g, w * 0.47, h * 0.36, 250);
    g.fillStyle = DEEP;
    g.beginPath();
    g.moveTo(0, h * 0.735);
    g.quadraticCurveTo(w / 2, h * 0.685, w, h * 0.735);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    g.fillStyle = CREAM;
    g.textAlign = 'center';
    g.lineJoin = 'round';
    g.strokeStyle = INK;
    g.lineWidth = 12;
    const line = (t, y, s, c) => {
      g.font = F(s);
      while (g.measureText(t).width > w * 0.88) g.font = F((s -= 3));
      g.strokeText(t, w / 2, y);
      g.fillStyle = c;
      g.fillText(t, w / 2, y);
    };
    line('NOTHING GOES', h * 0.82, 104, CREAM);
    line('TO WASTE!', h * 0.925, 124, YEL);
    logo(g, w * 0.855, h * 0.64, 82);
    g.strokeStyle = '#7a4a22';
    g.lineWidth = 16;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.strokeStyle = CREAM;
    g.lineWidth = 5;
    g.strokeRect(22, 22, w - 44, h - 44);
    wear(g, w, h, 220);
    g.fillStyle = '#e9dcbc';
    g.beginPath();
    g.moveTo(w, 0);
    g.lineTo(w - 74, 0);
    g.lineTo(w, 60);
    g.fill();
    g.strokeStyle = '#b39b6a';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w - 74, 0);
    g.lineTo(w, 60);
    g.stroke();
  },
  vend(g, w, h) {
    rays(g, w, h, w * 0.5, 120, TEAL, '#18a9bd');
    logo(g, w / 2, 130, 122);
    g.fillStyle = '#fff6e2';
    g.fillRect(44, 270, w - 200, 610);
    for (let r = 0; r < 5; r++) {
      g.fillStyle = '#d9c9b4';
      g.fillRect(44, 374 + r * 122, w - 200, 14);
      for (let c = 0; c < 5; c++) {
        const x = 58 + c * 84,
          y = 288 + r * 122;
        if (r === 2 && c === 3) continue;
        const pack = (r + c) % 3;
        g.save();
        g.fillStyle = '#0002';
        g.fillRect(x + 7, y + 6, 68, 80);
        g.fillStyle = [TEAL, PINK, YEL][pack];
        g.fillRect(x, y, 68, 84);
        logo(g, x + 34, y + 36, 24);
        g.restore();
      }
    }
    const l = g.createLinearGradient(44, 270, 400, 880);
    l.addColorStop(0, '#ffffff66');
    l.addColorStop(0.3, '#ffffff00');
    l.addColorStop(0.5, '#ffffff33');
    l.addColorStop(0.56, '#ffffff00');
    g.fillStyle = l;
    g.fillRect(44, 270, w - 200, 610);
    g.fillStyle = DEEP;
    g.fillRect(w - 138, 270, 104, 330);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = ['#ffefc8', PINK, YEL][i % 3];
      g.beginPath();
      g.arc(w - 112 + (i % 3) * 27, 318 + ((i / 3) | 0) * 40, 11, 0, 7);
      g.fill();
    }
    g.fillStyle = INK;
    g.fillRect(w - 100, 470, 28, 70);
    g.fillStyle = INK;
    g.fillRect(80, 920, w - 270, 104);
    g.fillStyle = '#3a2a3a';
    g.fillRect(92, 932, w - 294, 40);
    wear(g, w, h, 80);
  },
  acid(g, w, h) {
    g.fillStyle = YEL;
    g.fillRect(0, 0, w, h);
    acid(g, w / 2, h / 2, w * 0.62);
    g.strokeStyle = INK;
    g.lineWidth = 16;
    g.strokeRect(12, 12, w - 24, h - 24);
    wear(g, w, h, 90);
  },
  tri(g, w, h) {
    g.fillStyle = YEL;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = INK;
    g.lineWidth = 20;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(w / 2, 34);
    g.lineTo(w - 26, h - 34);
    g.lineTo(26, h - 34);
    g.closePath();
    g.stroke();
    acid(g, w / 2, h * 0.62, w * 0.3);
    wear(g, w, h, 60);
  },
  wet(g, w, h) {
    g.fillStyle = YEL;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = INK;
    g.lineCap = 'round';
    g.lineWidth = 22;
    g.beginPath();
    g.arc(190, 74, 22, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(170, 116);
    g.lineTo(130, 176);
    g.lineTo(200, 200);
    g.lineTo(256, 176);
    g.moveTo(130, 176);
    g.lineTo(80, 222);
    g.moveTo(160, 124);
    g.lineTo(98, 108);
    g.moveTo(172, 124);
    g.lineTo(226, 122);
    g.stroke();
    g.lineWidth = 10;
    g.beginPath();
    for (let x = 40; x < 280; x += 60) {
      g.moveTo(x, 268);
      g.quadraticCurveTo(x + 15, 250, x + 30, 268);
      g.quadraticCurveTo(x + 45, 286, x + 60, 268);
    }
    g.stroke();
    wear(g, w, h, 60);
  },
  bins(g, w, h) {
    ['#1f8f6a', '#2d62c9', '#d3502a'].forEach((c, i) => {
      g.save();
      g.translate((i * w) / 3, 0);
      g.beginPath();
      g.rect(0, 0, w / 3, h);
      g.clip();
      g.fillStyle = c;
      g.fillRect(0, 0, w / 3 + 1, h);
      g.translate(w / 6, h / 2);
      g.strokeStyle = g.fillStyle = CREAM;
      g.lineWidth = 19;
      for (let k = 0; k < 3; k++) {
        g.rotate((2 * Math.PI) / 3);
        g.beginPath();
        g.arc(0, 0, 66, 0.25, 1.55);
        g.stroke();
        g.save();
        g.rotate(1.75);
        g.beginPath();
        g.moveTo(40, -8);
        g.lineTo(94, -8);
        g.lineTo(66, 34);
        g.fill();
        g.restore();
      }
      g.restore();
    });
    wear(g, w, h, 90);
  },
  apple(g, w, h) {
    const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, '#f3c14a');
    l.addColorStop(0.3, '#e2442c');
    l.addColorStop(1, '#a5121c');
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd98a66';
    for (let i = 0; i < 90; i++) g.fillRect(rnd() * w, rnd() * h, 1.5, 3 + rnd() * 26);
  },
  stripes(g, w, h) {
    g.fillStyle = YEL;
    g.fillRect(0, 0, w, h);
    g.fillStyle = INK;
    for (let x = -128; x < w; x += 128) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 64, h);
      g.lineTo(x + 128 + 64, 0);
      g.lineTo(x + 128, 0);
      g.fill();
    }
    wear(g, w, h, 90);
  },
  bread(g, w, h) {
    g.fillStyle = '#f3d9a4';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = rnd() > 0.5 ? '#dcb876' : '#fdf0cf';
      g.beginPath();
      g.arc(rnd() * w, rnd() * h, 1 + rnd() * 3.5, 0, 7);
      g.fill();
    }
    g.strokeStyle = '#a9662a';
    g.lineWidth = 22;
    g.strokeRect(0, 0, w, h);
  },
  crate(g, w, h) {
    for (let i = 0; i < 5; i++) {
      g.fillStyle = ['#b98955', '#a97a48', '#c29562', '#af8050', '#b78b58'][i];
      g.fillRect(0, i * 103, w, 100);
      g.strokeStyle = '#7c532b88';
      for (let k = 0; k < 7; k++) {
        g.lineWidth = 1 + rnd() * 2;
        const y = i * 103 + 10 + rnd() * 80;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(w / 3, y + 14 * rnd(), (w * 2) / 3, y - 14 * rnd(), w, y);
        g.stroke();
      }
      g.fillStyle = '#3c2616';
      g.fillRect(0, i * 103 + 99, w, 5);
    }
    wear(g, w, h, 80);
  },
};
export function sheet() {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, N, N);
  seed = 3;
  for (const [n, draw] of Object.entries(DRAW)) {
    const [x, y, w, h] = PLACE[n];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    draw(g, w, h);
    g.restore();
  }
  return c;
}
