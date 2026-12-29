// Everything behind and above the characters: tanks, pipes, the valve, the basin, the broken
// dome, the hall and its lamp. Merged by material: solid plastic and metal, clear shells
// (backs, then fronts), slime, foam. Slime comes from the goo's own shader.
import * as T from 'three';
import { NOISE, pbr } from '../common/pbr.js';
import { slime as juice } from './goo-shader.js';
import { ray, SHOT, spot } from './place.js';
import { FOAM } from './ground-shade.js';
import { Bag, V, bend, round, stand } from './machines-shapes.js';
import { relief, shape, smooth } from './relief.js';

const { cos, sin, PI, min, max, hypot, tan } = Math;
const TONE = { purple: '#4c1854', plum: '#320f40', rose: '#6e3074', dark: '#0d0a18', black: '#08070c', wall: '#0f1226', rib: '#171b36', pipe: '#1f1b38' };
const MID = V(0, 0, -14), // the hall is round
  WIDE = 31,
  TALL = 19.5,
  SIDES = 16,
  LAMP = ray(850, -40, 30);

// A swelling that travels with the slime. `beat`: the middle of the pipe here, and how far along it is.
const BEAT = `attribute vec4 beat;uniform float uFlow,uBeat;
float swell(float w){float x=mod(w-uFlow+200.,11.)-5.5;return uBeat*exp(-x*x*1.1);}
`;

export function makeMachines({ mist, calm }) {
  const root = new T.Group(),
    flow = { uFlow: { value: 0 }, uBeat: { value: calm ? 0 : 1 } },
    shaken = (amount) => (s) => {
      Object.assign(s.uniforms, flow);
      s.vertexShader = BEAT + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nif(beat.w>=0.)transformed+=(transformed-beat.xyz)*swell(beat.w)*${amount};`);
    },
    solid = new Bag(0.45),
    far = new Bag(0.5),
    clear = new Bag(0.6),
    slime = new Bag(), // runs through pipes
    still = new Bag(0.8), // lies in tanks
    foam = new Bag(),
    blocks = [];

  // ---- the parts machines are made of
  // A collar: a short, thick turned sleeve with a flange at the foot, the head, or both.
  const collar = (at, dir, r, long, o = {}) => {
    const f = o.flange ?? 1.2,
      t = o.lip ?? 0.24,
      line = [[r * 0.8, 0]]; // a third number is the rounding; 0 where nobody sees it
    if (o.foot !== false) line.push([r * f, 0], [r * f, t], [r * 1.02, t, 0]);
    else line.push([r, 0]);
    if (o.head !== false) line.push([r * 1.02, long - t, 0], [r * f, long - t], [r * f, long]);
    else line.push([r * (o.taper ?? 1), long]);
    line.push([r * 0.8, long]);
    (o.bag ?? solid).lathe(round(line, o.soft ?? 0.055), o.seg ?? 48, { at: stand(at, dir), tint: o.tint ?? TONE.purple, beat: o.run === undefined ? null : [at, o.run] });
    // A darker groove line around the middle keeps the sleeve from being bare.
    if (long > 0.7 && !o.plain) (o.bag ?? solid).lathe(round([[r * 0.98, long * 0.46, 0], [r * 1.05, long * 0.46], [r * 1.05, long * 0.46 + 0.09], [r * 0.98, long * 0.46 + 0.09]], 0.02, 1), o.seg ?? 48, { at: stand(at, dir), tint: TONE.plum, beat: o.run === undefined ? null : [at, o.run] });
  };
  // Clear pipe with a bead at each joint, and slime in its lower part.
  const pipe = (points, r, o = {}) => {
    const path = bend(points, o.bend ?? 1, 0.65),
      wide = (f) => (o.from ?? r) + (r - (o.from ?? r)) * min(1, f * 3);
    (o.bag ?? clear).tube(bend(points, o.bend ?? 1, o.from ? 1.5 : 99), wide, o.seg ?? 40, { k: o.k ?? 0.86, run: 0, tint: o.tint });
    if (o.fill !== undefined) slime.tube(path, (f, run) => wide(f) * 0.83 * (1 + 0.03 * sin(run * 1.7)), 24, { fill: o.fill, run: o.back ? 100 : 0, back: o.back, cap: true, up: o.up });
    for (const f of o.beads ?? []) {
      const i = max(1, min(path.length - 2, Math.round(f * (path.length - 1)))),
        d = path[i + 1].clone().sub(path[i - 1]).normalize();
      ring(clear, stand(path[i], d), wide(f) * 1.015, 0.045, { k: 2.07 });
    }
    return path;
  };
  // Thin beads of clear plastic. Kept back, so that they come last in the mesh.
  const beads = [];
  const ring = (bag, at, r, t, o = {}) => beads.push(() => bag.lathe(Array.from({ length: 7 }, (_, i) => [r - cos((i / 6) * 2 * PI + PI) * -t, -sin((i / 6) * 2 * PI + PI) * -t, 0]).reverse(), (o.seg ?? 56) * 0.75, { at, k: 0.6, ...o }));
  // A clear vessel: outer skin, thick lip on top. `line` runs from the foot to the rim.
  const vessel = (at, line, seg, o = {}) => clear.lathe(line, seg, { at: stand(at), ...o });

  // ==== left
  const EYE = V(0, SHOT.eye, 0), FAR_ = 1.16; // the dome and its foam: built near, then moved away along the lines of sight
  // The big tank the pipe stands in front of: a round-bottomed jar that hangs from the ceiling.
  {
    const c = ray(322, 150, 19.7),
      y = c.y + 0.03,
      R = 2.08;
    c.y = 0;
    vessel(c, round([[0, y], [R, y, 0.9], [R, 13]], 0.9, 9), 72, { k: 0.95 });
    ring(clear, stand(V(c.x, y + 2.9, c.z)), R * 1.005, 0.05, { k: 2.14, seg: 72 });
    collar(V(c.x, 12.7, c.z), V(0, 1, 0), R * 1.02, 0.9, { plain: true, seg: 64, flange: 1.1 });
    solid.lathe(round([[R * 0.7, 13.5], [R * 0.7, TALL]]), 40, { at: stand(c), tint: TONE.plum });
    // The short pipe that leaves it on the right and bends down.
    const a = ray(436, 126, 21),
      b = ray(497, 150, 20.6),
      d = b.clone().setY(ray(500, 232, 20.6).y);
    const dir = b.clone().sub(a).normalize();
    collar(a.clone().addScaledVector(dir, -0.15), dir, 0.5, 0.6, { flange: 1.13, run: 1, plain: true, soft: 0.09 });
    pipe([a.clone().addScaledVector(dir, 0.4), b, d], 0.4, { fill: 0.25, bend: 0.72, k: 0.84 });
    collar(d.clone().add(V(0, 0.1, 0)), V(0, -1, 0), 0.43, 0.62, { flange: 1.16, run: 3.5 });
  }
  // The mouth of the big pipe, a rounded square. The fall starts inside it.
  {
    const dir = V(0.86, -0.46, -0.36).normalize(),
      lip = ray(236, 48, 17.6),
      p = (s) => lip.clone().addScaledVector(dir, s),
      sq = { square: 5.5 },
      turn = stand(V(0, 0, 0), dir),
      // The square's sides must stand upright: turn it about its own axis.
      up = V(0, 1, 0).applyMatrix4(turn.clone().invert()),
      roll = Math.atan2(up.x, up.z);
    const at = (s) => stand(p(s), dir, roll);
    solid.lathe(round([[1.02, -9], [1.02, -0.6]], 0.1), 72, { ...sq, at: at(0), tint: TONE.dark, rough: 0.05 });
    solid.lathe(round([[1.0, 0], [1.18, 0], [1.18, 0.22], [1.0, 0.22]], 0.05), 72, { ...sq, at: at(-2.75), tint: TONE.plum });
    solid.lathe(round([[1.0, 0], [1.24, 0], [1.24, 0.5], [1.0, 0.5]], 0.07), 72, { ...sq, at: at(-5.2), tint: TONE.purple });
    // The plate with the screw, on the side we see.
    const side = V(-dir.z, 0, dir.x).normalize(),
      m = new T.Matrix4().makeBasis(dir, V().crossVectors(side, dir), side),
      put = (s, y, out) => m.clone().setPosition(p(s).addScaledVector(side, out).add(V(0, y, 0)));
    solid.box(1.3, 1.62, 0.16, 0.06, put(-1.95, 0, 0.98), { tint: '#150f26', fine: 3 });
    solid.box(2.0, 1.5, 0.14, 0.06, put(-3.95, 0, 0.98), { tint: '#150f26', fine: 2 });
    const face = (s, y) => stand(p(s).addScaledVector(side, 1.06).add(V(0, y, 0)), side, 0.5);
    {
      // The dark housing over the pipe's end, its rubber ring, and the thick purple flange: outlines from the picture.
      const slab = (line, d, high, w, o) => {
        const r = relief(smooth(line, 4), { step: 6.5, place: (x, y, q, back) => ray(x, y, d - (back ? -0.25 : high) * Math.sqrt(1 - (1 - min(1, q / w)) ** 2)) }), g = shape(r);
        solid.geo(g, o, (i) => ({ edge: g.attributes.normal.getZ(i) < 0.55 ? 0.6 : 0 }));
      };
      slab([[229, -60], [230, 0], [226, 40], [219, 70], [211, 95], [200, 113], [185, 123], [165, 126], [140, 121], [118, 113], [109, 109], [107, 102], [128, 97], [148, 90], [165, 78], [179, 58], [188, 30], [193, 0], [193, -60]], 15.6, 0.32, 15, { tint: '#5a2170', rough: -0.05 });
      slab([[197, -60], [197, 0], [191, 32], [184, 64], [170, 88], [150, 100], [126, 105], [110, 107], [98, 100], [126, 91], [148, 77], [160, 50], [166, 20], [169, -60]], 15.75, 0.34, 13, { tint: '#0b0910', rough: -0.13 });
      slab([[174, -60], [171, 20], [165, 52], [153, 79], [130, 94], [100, 103], [60, 103], [70, 30], [76, -60]], 15.9, 0.16, 12, { tint: '#24153a' });
      solid.tube([ray(88, 46, 15.72), ray(120, 58, 15.7), ray(154, 71, 15.72)], 0.02, 8, { tint: '#8a6ab0' });
      solid.tube([ray(154, 71, 15.72), ray(163, 30, 15.7), ray(166, -40, 15.72)], 0.02, 8, { tint: '#0c0914' });
      solid.screw(0.3, stand(ray(131, 25, 15.6), V(0.12, -0.04, 1), 0.5));
      // What ran down the jar behind the stream.
      const film = relief(smooth([[212, 56], [240, 63], [264, 84], [284, 108], [297, 134], [306, 162], [290, 155], [258, 145], [225, 131], [196, 118]], 3), { step: 9, back: false, place: (x, y, q) => ray(x, y, 17.7 - 0.2 * min(1, q / 12)) });
      clear.add(film.pos, film.index, null, { k: 0.9, axis: V(0, 0, 0), tint: '#7e9a10', shade: 0.95 });
    }
    solid.screw(0.2, face(-3.2, -0.45), 0.45);
    solid.screw(0.2, face(-4.7, 0.45), 0.45);
  }
  // Two tall clear cylinders at the edge of the view, the nearer one over the broken dome.
  const D = ray(24, 205, 13.9),
    R = 1.70;
  {
    const c = ray(22, 90, 14);
    clear.tube([V(c.x, D.y + R * 0.9, c.z), V(c.x, 11, c.z), V(c.x, TALL, c.z)], 0.8, 56, { k: 0.88, tint: '#7a62a6', shade: 0.75 });
    collar(V(c.x, 11, c.z), V(0, 1, 0), 0.83, 0.7, { plain: true });
    const b = ray(-118, 60, 17.2);
    vessel(V(b.x, 0, b.z), round([[0, 0.5], [1.5, 0.5, 0.5], [1.5, 12.5]], 0.5, 6), 56, { k: 0.92 });
    collar(V(b.x, 0, b.z), V(0, 1, 0), 1.55, 0.9, { seg: 56 });
    collar(V(b.x, 12.2, b.z), V(0, 1, 0), 1.52, 0.8, { plain: true, seg: 56 });
    blocks.push({ x: b.x, z: b.z, r: 1.8, y: 12 });
  }
  const splinters = [];
  // The dome: a shell with a torn edge, a stand, and foam that found its way out.
  const near_ = [clear, solid, foam].map((b) => [b, b.mark]);
  {
    // Read off the picture: the big piece that still stands, the broken one in front, the far wall seen through the gap.
    const jag = [[163, 202], [152, 197], [141, 194], [135, 182], [122, 173], [104, 168], [95, 154], [88, 143], [69, 150], [62, 155], [50, 160], [40, 168], [30, 178], [16, 176], [0, 174], [-60, 170]],
      pieces = [
        [[-60, 66], [-20, 68], [0, 69], [15, 70], [30, 73], [45, 78], [60, 84], [73, 91], [85, 99], [98, 108], [110, 118], [121, 129], [130, 140], [140, 156], [148, 172], [155, 187], ...jag],
        [[-60, 170], [0, 174], [16, 176], [30, 178], [40, 168], [50, 160], [62, 155], [69, 150], [71, 162], [73, 172], [76, 191], [71, 197], [55, 197], [45, 204], [32, 200], [20, 193], [0, 190], [-60, 186]],
        [[104, 170], [122, 175], [135, 184], [141, 196], [152, 199], [163, 202], [155, 213], [146, 220], [140, 213], [138, 228], [128, 241], [121, 226], [117, 200], [110, 183]],
        [[55, 197], [71, 197], [70, 212], [68, 224], [64, 227], [56, 218], [46, 207]],
      ],
      on = (px, py, deep = 0) => {
        const d = ray(px, py, 14).sub(EYE).normalize(), o = EYE.clone().sub(D), b = o.dot(d), h = b * b - (o.dot(o) - R * R);
        return d.multiplyScalar(deep ? -b + Math.sqrt(max(0, h)) * deep : -b - Math.sqrt(max(0.02, h))).add(EYE);
      };
    pieces.forEach((line, i) => {
      const r = relief(line, { step: 9, back: false, place: (x, y) => on(x, y, i === 2 ? 0.55 : 0) });
      clear.add(r.pos, r.index, null, { k: 0.93, axis: V(0, 0, 0), tint: ['#d8d0fa', '#c3b2ec', '#7d62a8', '#8a5cae'][i], shade: [0.16, 0.24, 0.5, 0.6][i] });
    });
    // The rest of it, where the picture does not look.
    {
      const g = new T.SphereGeometry(R * 0.88, 24, 8, Math.PI, Math.PI, 0, Math.PI * 0.5);
      clear.geo(g.applyMatrix4(new T.Matrix4().makeTranslation(D.x, D.y, D.z)), { k: 0.93, axis: V(0, 0, 0), tint: '#c9bcf2', shade: 0.05 });
    }
    // Thick, splintered edges that catch the light.
    const crack = (line, r, deep, tint) => {
      const p = line.map(([x, y]) => on(x, y, deep).lerp(EYE, 0.003));
      for (let i = 1; i < p.length; i++) splinters.push(() => clear.tube([p[i - 1], p[i]], (f) => r * (0.75 + 0.5 * Math.abs(sin(i * 2.3 + f * 2))), 6, { k: 2.95, tint: i % 3 === tint ? '#ffdca6' : '#f6efff', cap: true }));
    };
    crack(jag, 0.012, 0, 1);
    crack([[69, 150], [73, 172], [76, 191], [71, 197], [55, 197], [45, 204], [20, 193], [0, 190], [-40, 187]], 0.011, 0, 2);
    crack([[163, 202], [155, 213], [146, 220], [140, 213], [138, 228], [128, 241]], 0.013, 0, 0);
    crack([[71, 197], [70, 212], [68, 224], [64, 227], [56, 218], [46, 207]], 0.010, 0, 1);
    crack([[88, 143], [94, 136], [102, 133], [104, 122]], 0.007, 0, 1);
    crack([[110, 118], [121, 129], [130, 140]], 0.008, 0, 1);
    // The stand.
    const s = V(D.x - 0.62, 0, D.z);
    solid.lathe(round([[0.70, D.y - 1.9], [0.70, D.y + 0.02], [0.66, D.y + 0.06], [0, D.y + 0.06]], 0.06), 56, { at: stand(s), tint: '#66226f', rough: -0.08 });
    solid.lathe(round([[0.7, D.y - 1.7], [0.99, D.y - 1.7], [0.99, D.y - 1.12], [0.93, D.y - 1.08], [0.7, D.y - 1.08]], 0.05), 56, { at: stand(s), tint: '#64346f', rough: -0.05 });
    near_.forEach(([b, m0], i) => i < 2 && b.push(m0, EYE, FAR_));
    // The milky drum the foam lies on, behind Saw.
    const c = ray(84, 400, 17.2).setY(0),
      top = ray(84, 377, 16).y;
    vessel(c, round([[1.56, 0], [1.64, top, 0.42], [0, top + 0.05]], 0.42, 6), 56, { k: 0.93, tint: '#efc4ea', shade: 1.35 });
    solid.lathe(round([[1.2, 0], [1.66, 0], [1.66, 0.12], [1.5, 0.2, 0], [1.2, 0.2, 0]], 0.05), 48, { at: stand(c), tint: '#6f8a1c' });
    blocks.push({ x: c.x, z: c.z, r: 1.2, y: 4 });

    const ball = (px, py, d, r, i) => {
      const g = new T.IcosahedronGeometry(r, r > 0.33 ? 5 : 3),
        p = g.attributes.position, w = V();
      // Not quite round: foam that swelled and stopped.
      for (let k = 0; k < p.count; k++) {
        w.fromBufferAttribute(p, k);
        const q = 1 + 0.045 * sin(w.x * 5 / r * 0.4 + i) * cos(w.y * 2 / r + i * 2) - 0.03 * cos(w.z * 2.4 / r + i);
        p.setXYZ(k, w.x * q, w.y * q * 0.94, w.z * q);
      }
      const n = p.clone();
      for (let k = 0; k < p.count; k++) {
        w.fromBufferAttribute(p, k).normalize();
        n.setXYZ(k, w.x, w.y, w.z);
      }
      g.setAttribute('normal', n);
      const c = ray(px, py, d);
      g.translate(c.x, c.y, c.z);
      foam.geo(g, {}, (k) => ({ shade: max(0, -n.getY(k)) * 0.5 }));
      foam.low(new T.IcosahedronGeometry(r * 0.97, 1).translate(c.x, c.y, c.z));
    };
    [[88, 163, 14.8, 0.24], [101, 204, 14.2, 0.30], [77, 232, 13.9, 0.33], [104, 279, 13.2, 0.55], [74, 303, 12.9, 0.31], [112, 340, 12.9, 0.42], [148, 352, 13.2, 0.21], [136, 368, 13.5, 0.2]].forEach((b, i) => ball(...b, i));
    // Loaves of it lie on the drum.
    for (const [line, d, i] of [
      [[[-60, 332], [0, 333], [30, 335], [60, 343], [90, 352], [112, 362], [122, 370], [124, 385], [100, 410], [40, 415], [-60, 415]], 13.75, 3],
      [[[90, 372], [110, 366], [128, 367], [150, 376], [165, 385], [173, 397], [165, 402], [120, 396], [88, 392]], 13.7, 5],
    ]) {
      const r = relief(smooth(line), { step: 10, place: (x, y, q, back) => ray(x, y, d - (back ? -0.6 : 0.42) * Math.sqrt(1 - (1 - min(1, q / 34)) ** 2) + 0.05 * sin(x * 0.07 + y * 0.09 + i)) }),
        g = shape(r);
      foam.geo(g, {}, (k) => ({ shade: max(0, -g.attributes.normal.getY(k)) * 0.4 }));
    }
    foam.push(near_[2][1], EYE, FAR_);
  }
  // The valve: a wheel on a stem that comes out of an upright pipe.
  const wheel = new T.Group();
  {
    const c = ray(236, 227, 18.4),
      out = V(0.5, 0.02, 1).normalize(),
      back = ray(158, 236, 19.6),
      from = c.clone().addScaledVector(out, -1.1);
    const w = new Bag();
    w.lathe(Array.from({ length: 11 }, (_, i) => { const a = (-i / 10) * 2 * PI; return [0.66 + 0.135 * cos(a), -0.135 * sin(a) * 1.0, 0]; }).reverse(), 48, { tint: TONE.purple });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 2 * PI + 0.5;
      w.tube([V(cos(a) * 0.12, 0.06, sin(a) * 0.12), V(cos(a) * 0.4, 0.03, sin(a) * 0.4), V(cos(a) * 0.64, 0, sin(a) * 0.64)], (f) => 0.062 - 0.012 * sin(f * PI), 14, { tint: TONE.purple });
    }
    w.lathe(round([[0, -0.12], [0.14, -0.12], [0.14, 0.1], [0.09, 0.15], [0, 0.15]], 0.05), 28, { tint: TONE.purple });
    wheel.g = w.build(['color', 'edge', 'shade', 'sort', 'beat']);
    wheel.applyMatrix4(stand(c, out).scale(V(0.88, 0.88, 0.88)));
    wheel.rest = wheel.quaternion.clone();
    solid.lathe(round([[0, 0], [0.34, 0], [0.34, 0.34], [0.15, 0.42], [0.15, 1.12], [0, 1.12]], 0.05), 32, { at: stand(from, out), tint: TONE.purple });
    solid.tube(bend([back.clone().setY(back.y), from.clone().addScaledVector(out, 0.1)], 0.3, 99), 0.2, 24, { tint: TONE.plum });
    collar(back.clone().add(V(-0.35, 0, 0)), V(1, 0, 0.25), 0.36, 0.72, { tint: TONE.purple });
    solid.tube([V(back.x - 0.3, 0, back.z), V(back.x - 0.3, TALL, back.z)], 0.32, 28, { tint: TONE.dark });
  }
  // The basin that catches the fall: open, and cut higher at the back.
  {
    const c = ray(229, 380, 21.5).setY(0),
      R = 3.5,
      // The rim as the picture draws it: heights by pixel column, the near side hidden behind Saw.
      RIM = [[0, 300], [60, 288], [155, 283], [200, 287], [260, 301], [310, 319], [360, 341], [388, 358], [404, 373], [412, 385], [418, 396], [430, 402]],
      cut = (t) => {
        const x = c.x + cos(t) * R, z = c.z + sin(t) * R, back = max(0, -sin(t));
        let px = 200, py = 300;
        for (let i = 0; i < 6; i++) {
          px += ((x - ray(px, py, -z).x) * 1100) / -z;
          const k = max(0, min(RIM.length - 2, RIM.findIndex((q) => q[0] > px) - 1)), [a, b] = [RIM[k], RIM[k + 1]];
          py = a[1] + (b[1] - a[1]) * max(0, min(1, (px - a[0]) / (b[0] - a[0])));
        }
        return ray(px, py + back * 34, -z).y;
      };
    clear.lathe([[R - 0.02, 0.2, 0], [R, 1, 0], [R, 1.9, 0], [R, 3, 0]], 80, { at: stand(c), lift: (t, r, y) => (y > 2 ? cut(t) : y), k: 0.93, tint: '#d6f0d2', shade: 0.72 });
    clear.lathe([[R + 0.05, 3, 0], [R + 0.065, 3, 0], [R + 0.05, 3, 0], [R, 3, 0], [R - 0.07, 3, 0], [R - 0.12, 3, 0], [R - 0.12, 3, 0]].map((p, i) => [p[0], p[1], 0, i]), 80, {
      at: stand(c), k: 1.95, tint: '#d4e0f0', shade: 0.12,
      lift: ((h) => { let i = 0; return (t) => cut(t) + h[Math.floor(i++ / 80)]; })([-0.12, -0.05, 0.03, 0.06, 0.04, -0.03, -0.12]),
    });
    clear.lathe([[R + 0.02, 3, 0], [R + 0.05, 3, 0], [R + 0.02, 3, 0]], 80, { at: stand(c), k: 2.07, lift: ((h) => { let i = 0; return (t) => cut(t) + h[Math.floor(i++ / 80)]; })([-0.5, -0.46, -0.42]) });
    solid.lathe(round([[3.1, 0], [R + 0.08, 0], [R + 0.08, 0.1], [R + 0.03, 0.16], [3.1, 0.16]], 0.04), 72, { at: stand(c), tint: TONE.rose });
    blocks.push({ x: c.x, z: c.z, r: R + 0.25, y: 5 });
  }

  // A low, wide vat far behind the walker.
  {
    const c = ray(1390, 480, 35.5).setY(0), R = 4.8, top = ray(1390, 480, 35.5).y;
    clear.lathe([[R, 0.05, 0], [R, top, 0]], 72, { at: stand(c), k: 0.92, tint: '#cfa8ff', shade: 0.9 });
    clear.lathe([[R + 0.02, top - 0.5, 0], [R + 0.05, top - 0.2, 0], [R + 0.05, top, 0], [R - 0.05, top + 0.04, 0]], 72, { at: stand(c), k: 2.16, tint: '#c79cf5' });
    blocks.push({ x: c.x, z: c.z, r: R + 0.2, y: top });
  }

  // ==== the middle, far away: a tank of slime on its own pillar
  {
    const c = ray(980, 200, 26),
      y0 = ray(980, 200, 26).y,
      y1 = ray(980, 112, 26).y;
    const at = stand(V(c.x, 0, c.z));
    far.lathe(round([[0, y0 - 1.05], [1.45, y0 - 1.05], [1.5, y0 - 1.0], [2.05, y0 - 0.8], [2.05, y0 - 0.45], [2.42, y0 - 0.35], [2.42, y0], [0, y0]], 0.09), 56, { at, tint: '#8583b4' });
    far.lathe(round([[1.6, y1 - 0.05], [2.2, y1 - 0.05], [2.2, y1 + 0.3], [1.95, y1 + 0.42], [0, y1 + 0.42]], 0.1), 56, { at, tint: '#9a86cc' });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI + 0.2;
      far.lathe(round([[0.1, 0], [0.1, 0.1], [0, 0.12]], 0.03), 10, { at: stand(V(c.x + cos(a) * 2.08, y1 + 0.32, c.z + sin(a) * 2.08)), tint: '#c0aef0' });
    }
    clear.lathe([[1.82, y0, 0], [1.82, y1, 0]], 64, { at, k: 0.94 });
        for (const [x, z, r, h] of [[0, 0, 1.74, 0.42], [-0.1, 0.3, 0.85, 1.05], [-0.95, 0.4, 0.62, 0.62], [0.75, 0.5, 0.7, 0.72], [0.2, 0.1, 0.42, 1.38], [-0.55, 0.8, 0.45, 0.72], [1.2, 0.1, 0.4, 0.62]])
      still.lathe(Array.from({ length: 8 }, (_, i) => { const a = (i / 7) * PI * 0.5; return [r * cos(a) ** 0.7 * (i === 7 ? 0 : 1), y0 + 0.02 + h * sin(a), 0]; }), 32, { at: stand(V(c.x + x, 0, c.z + z)) });
  }

  // ==== right: pipes full of slime that cross the corner
  {
    const bags = [solid, clear, slime].map((b) => [b, b.mark]);
    const c = ray(1158, 120, 18),
      top = ray(1158, 84, 18).y,
      foot = ray(1158, 166, 18).y;
    clear.tube([V(c.x, top - 0.1, c.z), V(c.x, 12, c.z), V(c.x, TALL, c.z)], 0.68, 56, { k: 0.88 });
    ring(clear, stand(V(c.x, ray(1158, 22, 18).y, c.z)), 0.75, 0.035, { k: 2.14 });
    collar(V(c.x, 12.8, c.z), V(0, 1, 0), 0.77, 0.7, { plain: true });
    solid.lathe(round([[0, foot - 0.25], [0.45, foot - 0.22], [0.58, foot], [0.62, top - 0.36], [0.7, top - 0.3], [0.7, top - 0.04], [0.66, top], [0.6, top], [0.6, top - 0.3]], 0.07, 4), 64, { at: stand(V(c.x, 0, c.z)), tint: TONE.purple, beat: [c, 95] });
    // The big one, from the collar up to the right and into the wall.
    const a = ray(1194, 114, 17.9),
      b = ray(1540, -14, 14.4),
      e = b.clone().sub(a).multiplyScalar(1.22).add(a),
      w = V(21.4, 15, -6);
    pipe([a, e, w], 0.76, { from: 0.5, fill: 0.36, bend: 3, back: true, beads: [0.17, 0.36, 0.7], seg: 56, k: 0.87 });
    const dir = e.clone().sub(a).normalize();
    solid.lathe(round([[0.4, -0.4], [0.56, -0.4], [0.56, 0.1], [0.4, 0.1]], 0.06, 4), 56, { at: stand(a, dir), tint: TONE.plum, beat: [a, 99] });
    collar(e.clone().lerp(w, 0.3), w.clone().sub(e).normalize(), 0.76, 0.8, { run: 86 });
    collar(e.clone().lerp(w, 0.84), w.clone().sub(e).normalize(), 0.76, 0.9, { plain: true });
    // The upright one behind it.
    const v = ray(1222, 90, 19.2);
    pipe([V(v.x, TALL, v.z), V(v.x, 12, v.z), V(v.x, v.y - 0.2, v.z)], 0.5, { fill: 0.45, k: 0.84, seg: 40, up: V(1, 0, 0) });
    collar(V(v.x, v.y - 0.1, v.z), V(0, -1, 0), 0.52, 0.6, { tint: TONE.plum });
    // The elbow that turns down.
    const s = ray(1130, 146, 18.1),
      m = ray(1077, 164, 18.3),
      d = m.clone().setY(ray(1077, 230, 18.3).y);
    pipe([s, m, d], 0.36, { fill: 0.1, bend: 0.62, k: 0.82 });
    collar(d.clone().add(V(0, 0.08, 0)), V(0, -1, 0), 0.4, 0.44, { flange: 1.14, lip: 0.17, run: 4 });
    collar(d.clone().add(V(0, -0.36, 0)), V(0, -1, 0), 0.31, 0.32, { flange: 1.12, lip: 0.12, tint: TONE.plum });
    solid.lathe(round([[0, 0], [0.24, 0], [0.24, 0.3], [0, 0.3]], 0.06), 28, { at: stand(d.clone().add(V(0, -1.02, 0))), tint: TONE.dark });
    // All of it hangs further off than it was drawn: behind Walker.
    for (const [b, from] of bags) b.push(from, V(0, SHOT.eye, 0), 1.72);
  }

  // ==== the hall
  const wide = 2 * WIDE * tan(PI / SIDES),
    segment = new Bag(0.5),
    P = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z),
    box = (w, h, d, x, y, z, tint, r = 0.08) => segment.box(w, h, d, r, P(x, y, z), { tint, front: true });
  segment.geo(new T.PlaneGeometry(wide + 0.3, TALL).applyMatrix4(P(0, TALL / 2, 0.15)), { tint: '#0b0d1a' });
  const cell = (wide - 1.1) / 2;
  for (const s of [-1, 1]) {
    box(cell - 0.14, 3.9, 0.3, (s * cell) / 2, 3.3, 0.2, TONE.wall);
    box(cell - 0.14, 6.3, 0.3, (s * cell) / 2, 8.75, 0.2, TONE.wall);
    box(cell - 0.14, 6.9, 0.3, (s * cell) / 2, 15.7, 0.2, TONE.wall);
  }
  box(0.62, TALL, 0.7, -wide / 2 + 0.1, TALL / 2, 0.25, TONE.rib, 0.12);
  box(wide + 0.1, 1.1, 0.7, 0, 0.55, 0.25, '#1c1733', 0.12);
  box(wide + 0.1, 0.16, 0.9, 0, 1.12, 0.3, '#33285a', 0.05);

  const around = (a, r) => V(sin(a) * r, 0, MID.z + cos(a) * r);
  // Uprights in front of the back wall, thin and thick.
  for (const [a, r, t] of [[-2.68, 0.24, '#15162c'], [-2.62, 0.16, '#221e40'], [-2.45, 0.34, '#15162c'], [3.12, 0.2, '#15162c'], [2.86, 0.3, '#1b1934'], [2.45, 0.22, '#221e40'], [2.38, 0.34, '#15162c']]) {
    const c = around(a, WIDE - 0.95);
    far.tube([c, c.clone().setY(8), c.clone().setY(TALL)], r, 16, { tint: t });
    far.lathe(round([[r, 7.1], [r * 1.5, 7.1], [r * 1.5, 7.6], [r, 7.6]], 0.05, 1), 18, { at: stand(c.clone().setY(0)), tint: '#2f2355' });
  }
  // Ceiling: seen from below only, with beams and the lamp.
  far.lathe([[WIDE + 0.6, TALL, 0], [WIDE * 0.5, TALL, 0], [3, TALL, 0], [0, TALL, 0]].reverse().map((p) => [p[0], p[1], 0]), 32, { at: P(0, 0, MID.z), tint: '#0c0e1b' });
  for (let i = -3; i <= 3; i++) far.box(0.5, 0.6, 2 * Math.sqrt(WIDE ** 2 - (i * 5.4) ** 2), 0.08, P(i * 5.4 + 1.6, TALL - 0.35, MID.z), { tint: '#171a2e' });

  const veiled = clear.index.length; // backs are drawn only of what comes before
  for (const f of beads) f();
  {
    const m = clear.mark;
    for (const f of splinters) f();
    clear.push(m, EYE, FAR_);
  }
  // Low clear barriers: around the hall, and a short one in the middle distance.
  const fence = (points, h) => {
    const up = h - 0.12,
      line = (y, r, tint, bag, o) => bag.tube(points.map((p) => p.clone().setY(y)), r, 12, { tint, ...o });
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i],
        b = points[i + 1],
        d = b.clone().sub(a),
        L = d.length(),
        m = new T.Matrix4().makeRotationY(Math.atan2(-d.z, d.x)).setPosition(a.clone().lerp(b, 0.5).setY(up / 2 + 0.05));
      for (const w of [0, PI]) clear.geo(new T.PlaneGeometry(L - 0.04, up).applyMatrix4(m.clone().multiply(new T.Matrix4().makeRotationY(w))), { k: 0.97, axis: V(0, 0, 0), shade: 0.28 });
      const c = a.clone().setY(0);
      if (i % 3 === 0) far.lathe(round([[0.12, 0], [0.1, 0.08], [0, 0.1]], 0.03, 1), 12, { at: stand(c), tint: '#8f86b4' });
    }
    line(up + 0.05, 0.1, '#ffffff', clear, { k: 0.4 });
    line(0.03, 0.05, '#8f86b4', far, {});
  };
  for (let k = 0; k < 8; k++) fence(Array.from({ length: 4 }, (_, i) => around(((k + 0.02 + (i / 3) * 0.96) / 8) * 2 * PI, WIDE - 2.3)), 1.35);
  {
    const a = spot(452, 622),
      b = spot(562, 616);
    fence([a.clone().add(V(-0.6, 0, -1.2)), a, a.clone().lerp(b, 0.5).add(V(0, 0, 0.1)), b, b.clone().add(V(0.5, 0, -1.3))], 0.95);
    for (const f of [0, 0.5, 1]) blocks.push({ x: a.x + (b.x - a.x) * f, z: a.z, r: 0.45, y: 0.95 });
  }

  // ==== surfaces
  const SORT = { v: 'attribute vec3 sort;varying vec3 vSort;\n', f: 'varying vec3 vSort;\n' };
  const plastic = (o, amount = 0) =>
    pbr({
      color: '#ffffff', color2: '#e3d6f0', drift: 0.5, grain: 30, height: 0.0006, roughness: 0.17, vary: 0.09, scratches: 0.55, scale: 1.1,
      grime: 0.45, grimeColor: '#120d1e', dust: 0.16, dustColor: '#a99bc4', coat: 0.8, vertexColors: true, envMapIntensity: 1.5, key: 'machines' + amount,
      head: SORT.f,
      // Molded edges are polished paler; metal and lit windows come in by vertex.
      paint: `rough+=vSort.y;metal=max(metal,vSort.x);glowing+=vColor.rgb*vSort.z;
        col*=1.+edge_*(.55+.5*mid);rough-=edge_*.05;`,
      mist: (s) => {
        s.vertexShader = SORT.v + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSort=sort;');
        if (amount) shaken(amount)(s);
        mist(s);
      },
      ...o,
    });
  const ALL = ['color', 'edge', 'shade', 'sort'];
  // Shadows are drawn with the coarse triangles at the end of each mesh.
  const shade = (o) => {
    const { full, coarse } = o.geometry.userData;
    o.onBeforeShadow = () => o.geometry.setDrawRange(full, coarse);
    o.onAfterShadow = () => o.geometry.setDrawRange(0, full);
  };
  const mesh = (bag, names, m, order, cast) => {
    const o = new T.Mesh(bag.build(names), m);
    o.castShadow = o.receiveShadow = !!cast;
    if (cast) shade(o);
    if (order) o.renderOrder = order;
    root.add(o);
    return o;
  };
  const shiny = plastic({}, '.05');
  mesh(solid, [...ALL, 'beat'], shiny, 0, true);
  wheel.add(new T.Mesh(wheel.g, shiny));
  wheel.children[0].castShadow = true;
  shade(wheel.children[0]);
  root.add(wheel);
  const dull = plastic({ roughness: 0.5, coat: 0.12, scratches: 0, dust: 0.2, dustColor: '#4a4668', envMapIntensity: 0.3, specularIntensity: 0.4, key: 'far' });
  mesh(far, ALL, dull).receiveShadow = false;
  const walls = new T.InstancedMesh(segment.build(ALL), dull, SIDES),
    q = new T.Object3D();
  for (let i = 0; i < SIDES; i++) {
    const a = ((i + 0.5) / SIDES) * 2 * PI;
    q.position.copy(around(a, WIDE));
    q.rotation.y = a + PI;
    q.updateMatrix();
    walls.setMatrixAt(i, q.matrix);
  }
  walls.frustumCulled = false;
  root.add(walls);

  const orange = pbr({
    ...FOAM.look, key: 'foam2', head: FOAM.head, paint: FOAM.paint,
    mist: (s) => {
      FOAM.bend(s);
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{float cr=n3(vP*vec3(9.,15.,9.))*.6+n3(vP*23.)*.4,t_=smoothstep(.1,.9,normalize(vN).y);float sp=n3(vP*27.)*.6+n3(vP*55.)*.4;outgoingLight=outgoingLight*mix(vec3(.92,.74,.50),vec3(1.40,1.34,1.28),t_)+vec3(.50,.26,.16)*t_*smoothstep(.45,.75,cr)*.5+vec3(1.,.88,.82)*smoothstep(.62,.72,sp)*smoothstep(.35,.8,normalize(vN).y)*smoothstep(.45,.62,cr)*.8;}\n#include <opaque_fragment>`);
      mist(s);
    },
  });
  mesh(foam, ['edge', 'shade'], orange, 0, true);

  mesh(slime, ['uv', 'beat'], juice({
    mist, tube: { r: 0.5, long: 1 }, flow: 1.3, light: 0.4, thin: 0.45, scale: 1.7, veins: 0.75, beads: 0.6, bump: 0.03, uniforms: flow, vertexHead: BEAT,
    vertex: 'if(beat.w>=0.)transformed+=(transformed-beat.xyz)*swell(beat.w)*.1;', key: 'pipes',
  }));
  mesh(still, ['uv'], juice({ mist, light: 0.5, thin: 0.45, top: 0.16, scale: 1.4, veins: 0.6, bump: 0.05, key: 'tanks' }));

  // Clear plastic. Nearly nothing face on, violet and bright where it is seen edge on. For pipes the
  // thickness of the wall is worked out: past `way.w` of the way out one looks through solid plastic.
  const shell = (side) => {
    const m = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.07, metalness: 0, transparent: true, depthWrite: false, side, envMapIntensity: 1.5 }),
      back = side === T.BackSide;
    m.onBeforeCompile = (s) => {
      s.vertexShader = 'attribute vec4 way;attribute float shade;varying vec4 vWay;varying vec3 vOn,vOut;varying float vMilk;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay=way;vOn=position;vOut=normal;vMilk=shade;');
      s.fragmentShader = ('varying vec4 vWay;varying vec3 vOn,vOut;varying float vMilk;\n' + NOISE + s.fragmentShader)
        .replace('#include <roughnessmap_fragment>', `float near_=1.-smoothstep(.004,.02,length(fwidth(vOn)));
          float smudge=smoothstep(.45,.75,fbm(vOn*1.3+3.)),cut=scratch(vOn*1.2,1.7)*near_;float roughnessFactor=.05+.16*smudge+.3*cut;`)
        .replace('#include <opaque_fragment>', `
          vec3 out_=normalize(vOut),to=normalize(cameraPosition-vOn),ax=vWay.xyz;
          float has=step(.5,dot(ax,ax));vec3 flat_=to-ax*dot(to,ax);
          float raw=abs(dot(out_,to)),ndv=mix(raw,abs(dot(out_,normalize(flat_+1e-4))),has*.8),s_=sqrt(max(0.,1.-ndv*ndv));
          float lip=step(1.5,vWay.w),k=min(vWay.w,.995),w_=max(fwidth(s_),.004);
          float wall=smoothstep(k-w_,k+w_,s_),inner=exp(-pow((s_-k)/(.010+w_),2.)),rim=.55*pow(s_,5.)+.45*pow(s_,14.);
          // Long highlights that run with the wall, broken a little.
          vec3 vn=normalize((viewMatrix*vec4(out_,0.)).xyz);float side_=vn.x;
          float run=n3(vec3(dot(vOn,ax)*.55,side_*3.,ax.x*7.+floor(vOn.x*.2)))*.75+.35;
          float streak=(exp(-pow((side_+.62)/.045,2.))+.55*exp(-pow((side_+.5)/.02,2.))+.7*exp(-pow((side_-.74)/.03,2.))+.3*exp(-pow((side_-.6)/.12,2.)))*run*has*(1.-lip);
          // Broad, soft bands of the hall mirrored in the wall.
          float band=smoothstep(.45,.8,n3(vec3(side_*4.+ax.x*3.,dot(vOn,ax)*.10,vWay.w*9.)));
          float veil=.075+.06*smudge+.16*band+.14*(1.-has)*smoothstep(-.2,1.,vn.y)+.12*cut+.5*vMilk;
          float a=veil+(1.-.8*lip)*(.17*wall+.26*inner+.6*rim)+.55*streak+lip*(vWay.w-2.+.12*rim);
          ${back ? 'a*=.5;' : ''}
          vec3 tint=vColor.rgb,body=mix(vec3(.30,.27,.46),vec3(.80,.73,1.),clamp(rim+inner*.6+wall*.25+smudge*.2+lip*.5,0.,1.))*tint;
          body*=1.-.35*lip;body+=vec3(.85,.9,1.)*streak*1.2+vec3(.3,.3,.38)*lip*rim+tint*.45*step(2.5,vWay.w);
          body=mix(body,vec3(.62,.46,.64)*tint,min(1.,vMilk*1.1));body*=mix(.62+.5*smoothstep(0.,11.,vOn.y),1.,vMilk);
          // Green from the slime below.
          body=mix(body,body*vec3(.72,1.25,.42),.55*smoothstep(4.5,0.,vOn.y));
          vec3 spec=totalSpecular*(1.-.5*lip)*${back ? '.5' : '1.'};float sp=min(.95,dot(spec,vec3(.3,.5,.2)));
          {float lg=step(vOn.z,-22.)*step(4.,vOn.y)*exp(-pow((vOn.x-4.1)/1.9,2.));a+=lg*.34;body+=vec3(.62,.66,.80)*lg;}
          a=clamp(a,0.,.92);float A=clamp(a+sp*(1.-a),0.,.97);
          outgoingLight=(body*a+spec)/max(A,.02);diffuseColor.a=A;
          #include <opaque_fragment>`);
      mist(s);
    };
    m.customProgramCacheKey = () => 'shell' + back;
    return m;
  };
  const hulls = clear.build(['color', 'shade', 'way']),
    inside = new T.Mesh(Object.assign(new T.BufferGeometry(), { attributes: hulls.attributes, index: hulls.index }), shell(T.BackSide)),
    outside = new T.Mesh(hulls, shell(T.FrontSide));
  inside.geometry.setDrawRange(0, veiled);
  inside.renderOrder = -2;
  outside.renderOrder = -1;
  root.add(inside, outside);

  // ---- light from above: a cone that fades at its edges, and dust in it
  const now = { value: 0 };
  const beam = new T.Mesh(
    new T.PlaneGeometry(44, 30).translate(0, -13, 0),
    new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: now },
      vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 q;uniform float t;${NOISE}
        void main(){float y=-q.y+3.2,x=q.x,r=length(vec2(x,y)),a=x/max(y,.3);
          float rays=.74+.42*n3(vec3(a*5.,1.,t*.05))+.10*n3(vec3(a*17.,5.,t*.07));
          float cone=exp(-a*a*4.2)*.88+exp(-a*a*1.1)*.36;
          float g=cone*mix(1.,rays,.75)*(1.25*exp(-max(0.,y-3.2)*.27)+.12*exp(-max(0.,y-3.)*.05))*smoothstep(0.,1.,y);
          gl_FragColor=vec4(vec3(.62,.74,1.)*g*.74,1.);}`,
    }),
  );
  beam.position.copy(LAMP);
  beam.renderOrder = -3;
  const N = 90,
    seed = new Float32Array(N * 3).map((_, i) => ((sin(i * 91.7 + 1.3) * 43758.5453) % 1 + 1) % 1),
    dots = new T.BufferGeometry();
  dots.setAttribute('position', new T.BufferAttribute(seed, 3));
  const motes = new T.Points(
    dots,
    new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: now, size: { value: 1 } },
      vertexShader: `uniform float t,size;varying float f;void main(){float y=fract(position.y-t*.006*(.5+position.x)),a=position.x*6.283+t*.03,r=sqrt(position.z)*mix(8.,3.,y);
        vec3 p=vec3(${LAMP.x.toFixed(2)}+cos(a)*r+.3*sin(t*.2+position.z*20.),y*13.+.3,${LAMP.z.toFixed(2)}+sin(a)*r);vec4 v=viewMatrix*vec4(p,1.);
        f=smoothstep(0.,.1,y)*smoothstep(1.,.8,y)*(.45+.55*sin(t*.7+position.x*40.))*(.3+position.z*.7);gl_Position=projectionMatrix*v;gl_PointSize=size*(24.+30.*position.x*position.y)/-v.z;}`,
      fragmentShader: 'varying float f;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.75,.86,1.)*f*pow(max(0.,1.-d),2.),1.);}',
    }),
  );
  motes.frustumCulled = false;
  motes.renderOrder = 4;
  root.add(beam, motes);

  let turn = 0;
  const axis = V(0, 1, 0),
    spin = new T.Quaternion();
  return {
    root,
    blocks,
    // The light in the air always turns its broad side to us.
    face(camera) {
      beam.rotation.y = Math.atan2(camera.position.x - beam.position.x, camera.position.z - beam.position.z);
    },
    update(dt, time, quiet) {
      flow.uFlow.value = (time * (quiet ? 0.6 : 3.2)) % 1100;
      flow.uBeat.value = quiet ? 0 : 1;
      now.value = quiet ? time * 0.3 : time;
      // Every nine seconds somebody unseen gives the wheel half a turn; it overshoots and settles.
      const u = time % 9 - 5,
        k = Math.floor(time / 9);
      turn = quiet ? 0 : (k + (u > 0 ? 1 - Math.exp(-u * 2.6) * cos(u * 5) : 0)) * PI * 0.75;
      wheel.quaternion.copy(wheel.rest).multiply(spin.setFromAxisAngle(axis, turn));
    },
    quality(level) {
      motes.visible = level !== 'light';
      inside.visible = level !== 'light';
      motes.material.uniforms.size.value = level === 'high' ? 1.6 : 1.15;
    },
  };
}
