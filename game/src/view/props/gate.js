// The slingshot: two posts and a loop of yarn.
import * as T from 'three';
import { ivory, pink, pinkDeep } from '../../core/palette.js';
import { clamp01 } from '../../core/math.js';
import { bake, gloss, group, put, turned, wind } from './kit.js';
import { flag, idle, pennant, pinkBall, turnedPost } from './parts.js';

const { PI, sin, cos, exp, min, max, abs } = Math,
  half = PI / 2;

const BAND = 28,
  SIDES = 7,
  SPAN = 1.6,
  GRIP_Y = 1.25;
// The band is one loop of yarn, rebuilt from its pull point. It holds its own
// spring so the snap after release needs nothing from the sim.
function makeBand() {
  const rows = BAND + 1,
    geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(rows * SIDES * 3), 3).setUsage(T.DynamicDrawUsage);
  const nor = new T.BufferAttribute(new Float32Array(rows * SIDES * 3), 3).setUsage(T.DynamicDrawUsage);
  const col = new T.BufferAttribute(new Float32Array(rows * SIDES * 3), 3);
  const a = new T.Color(pink),
    b = new T.Color(ivory),
    d = new T.Color(pinkDeep),
    index = [];
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < SIDES; j++) {
      const c = (i + j) % SIDES < 2 ? b : (i + j) % SIDES > 5 ? d : a;
      col.setXYZ(i * SIDES + j, c.r, c.g, c.b);
      if (i < BAND) {
        const p = i * SIDES + j,
          q = i * SIDES + ((j + 1) % SIDES);
        index.push(p, q, p + SIDES, q, q + SIDES, p + SIDES);
      }
    }
  geo.setAttribute('position', pos);
  geo.setAttribute('normal', nor);
  geo.setAttribute('color', col);
  geo.setIndex(index);
  const line = new Float32Array(rows * 3);
  return {
    geo,
    shape(px, py, pz, tight) {
      for (let i = 0; i < rows; i++) {
        const u = (i / BAND) * 2 - 1,
          s = abs(u);
        // Rounded at the pull point so it cups Pip's back.
        const w = 1 - (Math.sqrt(s * s + 0.02) - 0.1414) / 0.8686;
        line[i * 3] = u * SPAN * (1 - w) + (px + u * 0.42) * w;
        line[i * 3 + 1] = GRIP_Y + (py - GRIP_Y) * w - 0.1 * (1 - tight) * (1 - u * u);
        line[i * 3 + 2] = pz * w;
      }
      const r = 0.1 - 0.03 * tight;
      for (let i = 0; i < rows; i++) {
        const i0 = max(0, i - 1) * 3,
          i1 = min(BAND, i + 1) * 3;
        const tx = line[i1] - line[i0],
          tz = line[i1 + 2] - line[i0 + 2],
          l = Math.hypot(tx, tz) || 1;
        const nx = -tz / l,
          nz = tx / l;
        for (let j = 0; j < SIDES; j++) {
          const ang = (j * 2 * PI) / SIDES,
            c = cos(ang),
            s = sin(ang),
            k = i * SIDES + j;
          nor.setXYZ(k, nx * c, s, nz * c);
          pos.setXYZ(k, line[i * 3] + nx * c * r, line[i * 3 + 1] + s * r, line[i * 3 + 2] + nz * c * r);
        }
      }
      pos.needsUpdate = nor.needsUpdate = true;
    },
  };
}
export function makeGate() {
  const root = group();
  put(
    root,
    bake('gate', (kit) => {
      for (const s of [-1, 1]) {
        turnedPost(kit, s * SPAN, 0, 0, GRIP_Y - 0.2, 0.12);
        // The flagpole rises out of the ball.
        kit.turn(
          [
            [0.035, GRIP_Y + 0.2],
            [0.028, 3.3],
            [0.028, 3.3, ivory],
            [0.075, 3.33],
            [0.09, 3.4],
            [0.075, 3.47],
            [0, 3.5],
          ],
          s * SPAN,
          0,
          0,
          12,
        );
        kit.hoop(pink, s * SPAN, GRIP_Y - 0.22, 0, 0.17, 0.05, half);
        kit.hoop(pinkDeep, s * SPAN, GRIP_Y - 0.3, 0, 0.15, 0.04, half);
      }
    }),
  );
  const balls = [-1, 1].map((s) => {
    const m = put(root, pinkBall(), gloss, s * SPAN, GRIP_Y, 0);
    m.scale.setScalar(1.12);
    return m;
  });
  const cut = pennant('gate/flag', 1.35, 0.62, [pink, ivory, pink], 0.34);
  for (const s of [-1, 1]) flag(root, cut, s * SPAN, 2.92, 0);
  const band = makeBand(),
    mesh = put(root, band.geo, turned);
  mesh.frustumCulled = false;
  let x = 0,
    y = GRIP_Y,
    z = 0,
    vx = 0,
    vy = 0,
    vz = 0,
    settled = false;
  return {
    root,
    update(state = idle, t = 0, dt = 1 / 60) {
      wind.value = t;
      const pull = clamp01(state.pull || 0),
        beat = 1.12 + 0.04 * sin(t * 3) + 0.08 * pull;
      balls[0].scale.setScalar(beat);
      balls[1].scale.setScalar(beat);
      if (pull > 0) {
        const nx = state.x ?? 0,
          ny = state.y ?? GRIP_Y,
          nz = state.z ?? 0,
          inv = 1 / max(dt, 1 / 240);
        vx = (nx - x) * inv * 0.2;
        vy = (ny - y) * inv * 0.2;
        vz = (nz - z) * inv * 0.2;
        x = nx;
        y = ny;
        z = nz;
        settled = false;
      } else if (!settled) {
        for (let left = min(dt, 0.05); left > 0; left -= 1 / 240) {
          const h = min(left, 1 / 240),
            f = exp(-6.5 * h);
          vx = (vx - x * 2100 * h) * f;
          vy = (vy - (y - GRIP_Y) * 2100 * h) * f;
          vz = (vz - z * 2100 * h) * f;
          x += vx * h;
          y += vy * h;
          z += vz * h;
        }
        if (abs(x) + abs(y - GRIP_Y) + abs(z) + (abs(vx) + abs(vy) + abs(vz)) * 0.02 < 0.004) {
          x = z = vx = vy = vz = 0;
          y = GRIP_Y;
          settled = true;
        } else if (dt === 0) return;
      } else if (mesh.userData.drawn) return;
      mesh.userData.drawn = settled;
      band.shape(x, y, z, max(pull, min(1, abs(z) * 0.8)));
    },
  };
}
