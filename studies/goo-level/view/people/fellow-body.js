// How one fellow is put together from his pose (see moods.js). Bodies are instanced, one draw a shape; eyes, lids, hats, boots and arms
// of all of them are two draws together.
import * as T from 'three';
import { many, makeCrowd } from './instances.js';
import { BOW, makeBodies, makeHats, makeParts } from './fellow-shapes.js';
import { HERO } from './moods.js';

const { sin, cos, PI, min, max, atan2, exp, sqrt } = Math;
const clamp = (x, a, b) => min(b, max(a, x));

const plastic = () =>
  new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
const fluff = () =>
  new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.75,
    sheen: 0.6,
    sheenColor: new T.Color('#ffb066'),
  });
const goldenGlass = () =>
  new T.MeshPhysicalMaterial({
    vertexColors: true,
    metalness: 0.25,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    emissive: '#7a3200',
    emissiveIntensity: 0.4,
  });

// nf friends of the level and ng golden ones at most
export function makeFellowBodies(ctx, nf, ng) {
  const { L, scene, shape: K, calm } = ctx,
    h = L.me,
    n = nf + ng,
    shapes = makeBodies(K),
    parts = makeParts(K),
    sponges = shapes.slice(0, -1).map((b) => many(scene, b.geometry, ctx.mats.foam, nf || 1)),
    bodies = [...sponges, many(scene, shapes.at(-1).geometry, goldenGlass(), ng)],
    hard = makeCrowd(scene, plastic(), [
      [parts.eye, n * 2],
      [parts.mouth, n],
      [parts.shutEye, n * 2],
      [parts.boot, n * 2],
      ...makeHats().map((g) => [g, n]),
    ]),
    soft = makeCrowd(scene, fluff(), [
      [parts.lid, n * 2],
      [parts.arm, n * 2],
    ]),
    [eyes, mouths, shutEyes, boots, ...hats] = hard.shapes,
    [lids, arms] = soft.shapes,
    all = [...bodies, ...hard.shapes, ...soft.shapes];
  const root = new T.Object3D(),
    part = new T.Object3D(),
    M = new T.Matrix4();
  root.rotation.order = part.rotation.order = 'YXZ';
  const put = (o, x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => {
    part.position.set(x, y, z);
    part.rotation.set(rx, ry, rz);
    part.scale.set(sx, sy, sz);
    part.updateMatrix();
    o.setMatrixAt(o.count++, M.multiplyMatrices(root.matrix, part.matrix));
  };

  // Turns to where he looks, softly.
  function turn({ s, face, yaw, x, z, dt }) {
    const to = face === null ? yaw : face === HERO ? atan2(h.x - x, h.z - z) : face,
      d = atan2(sin(to - s.yaw), cos(to - s.yaw));
    s.yaw += d * (1 - exp(-dt * 9)) + (dt ? 0 : d);
  }
  // Soft body: squashes when he comes down.
  function wobble({ s, y, jump, sq, snap, dt }) {
    const v = dt && !snap ? (y + jump - s.wasY) / dt : 0,
      step = min(dt, 0.02);
    s.wasY = y + jump;
    s.sv += ((clamp(-v * 0.035, -0.28, 0.28) + sq - s.sq) * 260 - s.sv * 15) * step;
    s.sq = clamp(s.sq + s.sv * step, -0.35, 0.45);
  }

  function drawEyes(p, b, H, W, grow) {
    const { s, near, scared, glee, joy } = p,
      shut = p.blink || joy,
      y = 0.06 + b.ey * H,
      size = b.eye,
      looks = !p.snap && !L.won && near < 16,
      side = atan2(h.x - p.x, h.z - p.z) - s.yaw,
      ry = looks ? clamp(atan2(sin(side), cos(side)), -0.55, 0.55) : 0,
      rx = looks ? clamp((h.y + 0.9 - p.y - y) * -0.18, -0.4, 0.4) : 0,
      lid = scared ? -1.62 : -1.42 - 0.12 * glee,
      k = size * (shut ? 0.0001 : 1) * grow, // shut: the line below takes their place
      wide = 1 + 0.12 * glee + 0.16 * scared;
    for (const d of [-1, 1]) {
      const x = d * b.ex * W;
      put(eyes, x, y, b.ez * W, rx, ry, 0, k, k * wide, k * 0.8);
      put(lids, x, y, b.ez * W, lid, 0, d * 0.1, k, k, k * 0.86);
      if (!shut) continue;
      const line = y - (joy ? -0.01 : 0.02),
        out = d * (b.round ? 0.35 : 0.12);
      put(
        shutEyes,
        x * 1.02,
        line,
        (b.ez + 0.062) * W,
        b.round ? -0.1 : 0,
        out,
        joy ? PI : 0,
        size * 0.8,
        size * 0.92,
        size * 0.8,
      );
    }
  }
  function drawMouth(p, b, H, W, grow) {
    const { scared, glee } = p,
      y = 0.06 + b.ey * H - b.eye * 1.04 - (scared ? 0.03 : 0),
      wide = (0.092 + 0.04 * glee) * (1 - 0.45 * scared) * grow,
      high = scared ? wide * 1.1 : wide * (0.42 + 0.8 * glee);
    put(mouths, 0, y, (b.ez + b.mouth) * W, b.round ? 0.12 : 0, 0, 0, wide, high, 1);
  }
  function drawLimbs(p, b, H, W, grow) {
    const { legs, up, wave, punch, T: time } = p,
      run = time * 13,
      foot = legs * 0.22;
    for (const d of [-1, 1]) {
      const a = run + (d > 0 ? PI : 0),
        lift = max(up, d > 0 ? wave : 0) * (1 - punch),
        flap = lift ? 0.35 * sin(time * (wave && d > 0 ? 11 : 15) + d) : 0;
      put(
        boots,
        d * 0.19 * W,
        max(0, sin(a)) * foot * 0.7,
        cos(a) * foot + 0.04,
        p.jump > 0.1 || up ? 0.35 : 0,
        d * 0.25,
        0,
        grow,
      );
      put(
        arms,
        d * b.arm * W,
        0.06 + (b.ey - 0.14) * H,
        0.02 + 0.12 * punch,
        legs * 0.8 * sin(run + d) * (1 - punch) - 1.25 * punch,
        0,
        d * (0.45 + lift * 2.1 + flap) * (1 - punch) - d * 0.5 * punch,
        grow,
        (1.05 + 0.25 * punch) * grow,
        grow,
      );
    }
  }
  function drawHat({ me, s }, b, H, W, grow) {
    const hat = hats[me.hat];
    if (!hat) return;
    const bow = me.hat === BOW,
      y = 0.06 + b.top * H + max(0, -s.sq) * 0.35;
    put(hat, bow ? 0.16 : 0, y, 0, 0, 0.2, bow ? -0.25 : 0.1 * sin(me.seed), grow * W * (b.narrow ? 0.86 : 1));
  }
  return {
    shapes,
    begin() {
      for (const o of all) o.count = 0;
    },
    draw(p) {
      const { s, body: b, me } = p;
      turn(p);
      if (calm) {
        p.jump *= 0.3;
        p.sway *= 0.4;
      }
      wobble(p);
      if (p.scared) {
        p.glee = 0;
        p.joy = false;
      }
      if (p.golden && p.age < 1.3) p.blink = 0;
      const H = 1 - s.sq * 0.8 - p.duck * 0.45, // how high and how wide he is just now
        W = 1 / sqrt(max(0.4, H)),
        grow = max(0.0001, p.grow);
      root.position.set(p.x, p.y + p.jump, p.z);
      root.rotation.set(p.legs * 0.16 + p.lean, s.yaw + p.spin, p.sway);
      root.scale.setScalar(s.show * (p.f.free && p.age < 0.25 ? 0.7 + p.age * 1.2 : 1) * p.size);
      root.updateMatrix();
      put(bodies[me.body], 0, 0.06, 0, 0, 0, 0, W, H, W);
      drawEyes(p, b, H, W, grow);
      drawLimbs(p, b, H, W, grow);
      drawMouth(p, b, H, W, grow);
      drawHat(p, b, H, W, grow);
    },
    end() {
      for (const b of bodies) {
        b.visible = b.count > 0;
        if (b.count) b.instanceMatrix.needsUpdate = true;
      }
      hard.show(mouths.count > 0);
      soft.show(mouths.count > 0);
    },
  };
}
