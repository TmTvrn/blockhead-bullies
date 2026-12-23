// Bully City. Crates on crates, one storey always crooked, and between them
// whatever they could carry home: a slice of somebody's meadow, a garden for
// the roof. It is scenery, so it is cheap: about 700 triangles a tower.
import * as T from 'three';
import { ink, primer as P, valley } from '../../core/palette.js';
import { Still } from './batch.js';
import { Forge, rng } from './forge.js';

const { max, min, round, floor, PI } = Math;

// The town is a crowd in the dark behind the decks. Walls sink into the colour
// of the evening, deeper down and farther back more of it. The rims do not.
function nightPaint(lights) {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  const air = { value: lights.now?.mist || new T.Color(0x2a5f70) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uAir = air;
    s.vertexShader = `attribute float whole;\nvarying float vAir;\n${s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vAir = (1. - whole) * min(.88, .5 + .26 * smoothstep(16., -26., position.y) + .2 * smoothstep(-50., -125., position.z));`)}`;
    s.fragmentShader = `uniform vec3 uAir;\nvarying float vAir;\n${s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, uAir * .62, vAir);`)}`;
  };
  m.customProgramCacheKey = () => 'town';
  return m;
}
const LAMP = 0xffc94d;
// Their red would turn to plum in the blue of the evening. Brick stays brick.
const BRICK = 0xc4562c;
const both = [-1, 1];
const PAINT = {
  red: [BRICK, 0xad4a26, P.blue, BRICK, P.amber],
  blue: [P.blue, P.blueLight, BRICK, P.blue, P.amber],
  gold: [P.amber, 0xefae08, P.blue, P.amber, BRICK],
};

// A tile on the wall that looks along +z. Two triangles.
const tile = (f, c, x, y, z, w, h, lean = 0) => {
  const a = w / 2;
  const b = h / 2;
  f.quad(c, [x - a, y - b - lean, z], [x + a, y - b + lean, z], [x + a, y + b + lean, z], [x - a, y + b - lean, z]);
};

function windows(f, glow, R, w, h, z) {
  const n = max(1, min(4, round(w / 3.4)));
  const s = min(2, (w / n) * 0.52);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w * 0.92;
    tile(f, ink, x, h * 0.52, z, s + 0.6, h * 0.48);
    tile(f, P.ironLight, x, h * 0.52, z + 0.03, s, h * 0.38);
    if (R() < 0.62) tile(glow, LAMP, x, h * 0.52, z + 0.06, s, h * 0.38);
  }
}

// Two windows and a grille. They do not notice it themselves.
function face(f, glow, w, h, z) {
  for (const k of both) {
    tile(f, ink, k * w * 0.24, h * 0.64, z, w * 0.32, h * 0.34);
    tile(f, P.ironLight, k * w * 0.24, h * 0.6, z + 0.03, w * 0.23, h * 0.22);
    tile(glow, LAMP, k * w * 0.24, h * 0.6, z + 0.06, w * 0.23, h * 0.22);
    tile(f, ink, k * w * 0.24, h * 0.8, z + 0.09, w * 0.38, h * 0.13, k * h * 0.055);
  }
  tile(f, ink, 0, h * 0.24, z, w * 0.66, h * 0.26);
  for (let i = 0; i < 5; i++) tile(f, P.bone, (i - 2) * w * 0.12, h * 0.24, z + 0.03, w * 0.075, h * 0.17);
}

function meadow(f, w, d, h) {
  f.box(valley.terra, 0, h * 0.2, 0, w * 0.94, h * 0.4, d * 0.94);
  f.box(valley.flesh, 0, h * 0.55, 0, w, h * 0.34, d);
  f.box(valley.pith, 0, h * 0.8, 0, w * 1.03, h * 0.2, d * 1.03);
  f.box(valley.lawnLip, 0, h * 0.95, 0, w * 1.06, h * 0.12, d * 1.06, valley.lawn[0]);
}

function tree(f, x, y, z, s) {
  f.drum(valley.trunk, x, y + s, z, 0.3 * s, 0.24 * s, 2 * s, 5);
  f.drum(valley.leafDeep, x, y + 2.3 * s, z, 1.6 * s, 1.2 * s, 0.9 * s, 7);
  f.drum(valley.leafPale, x, y + 3.2 * s, z, 1.1 * s, 0.5 * s, 0.8 * s, 7);
}

const ROOFS = [
  // A lawn with a view.
  (f, w, d) => {
    meadow(f, w * 0.9, d * 0.9, 1.8);
    tree(f, -w * 0.22, 1.7, -d * 0.1, 1.1);
    tree(f, w * 0.2, 1.7, d * 0.1, 0.8);
  },
  (f, w, d, R) => {
    const k = R() < 0.5 ? -1 : 1;
    f.truss(P.iron, [k * w * 0.2, 0, 0], [k * w * 0.2, 8, 0], 1.5, { bay: 4, joints: false, top: P.ironLight });
    f.box(P.blue, k * w * 0.2, 9, 0, 2.2, 2, 2.2);
    f.truss(P.red, [k * w * 0.2, 10.4, 0], [-k * w * 0.9, 12, 2], 1.2, { bay: 3.6, joints: false, web: P.redDeep });
    f.box(ink, k * w * 0.42, 9.6, -0.5, 2, 1.8, 1.8);
    f.beam(ink, [-k * w * 0.85, 11.6, 2], [-k * w * 0.85, 5.6, 2], 0.2);
    f.box(P.amber, -k * w * 0.85, 4.6, 2, 2, 2, 2, undefined, 0.4);
  },
  (f, w, d, R, hub) => {
    f.box(P.iron, 0, 0.8, 0, w * 0.5, 1.6, d * 0.5);
    f.drum(ink, 0, 2.6, 0, 0.5, 0.5, 2.2, 6);
    hub(3.8, min(w, d) * 0.21);
  },
];

// `hubs` collects the propellers, turning.js turns them.
export function makeTown(course, lights, hubs) {
  const towers = (course.decor || []).filter((o) => o.kind === 'tower');
  if (!towers.length) return null;
  const f = new Forge(12000);
  const glow = new Forge(1024);
  towers.forEach((o, i) => {
    f.next();
    tower(f, glow, o, i, hubs);
  });
  const root = new T.Group();
  const lamps = glow.mesh(new T.MeshBasicMaterial({ vertexColors: true }), { cast: false, receive: false });
  root.add(new Still(f, nightPaint(lights), { cast: false, receive: false, name: 'town' }), lamps);
  return {
    root,
    update() {
      // Everybody goes to bed when the morning comes.
      lamps.visible = (lights.now?.dusk ?? 1) > 0.35;
    },
  };
}

function tower(f, glow, { x, y, z, s = 1, yaw = 0, w = 9, d = 9, h = 30, skin = 'red' }, i, hubs) {
  const R = rng(911 + i * 137);
  const paint = PAINT[skin] || PAINT.red;
  const n = max(3, round(h / 8.2));
  const each = h / n;
  const odd = 1 + floor(R() * (n - 2));
  const smile = i % 2 ? n - 1 : max(1, n - 2);
  const stolen = i % 3 === 1 ? max(1, (odd + 1) % (n - 1)) : -1;
  for (const g of [f, glow]) g.push(x, y, z, yaw, 0, 0, s);
  for (let k = 0; k < n; k++) {
    const fat = k === smile ? 1.08 : 0.9 + 0.2 * R();
    const a = w * fat;
    const b = d * fat;
    const off = k === odd ? (R() - 0.5) * w * 0.3 : 0;
    const spin = k === odd ? (R() < 0.5 ? -0.24 : 0.24) : 0;
    for (const g of [f, glow]) g.push(off, k * each, 0, spin, 0, k === odd ? spin * 0.2 : 0);
    if (k === stolen) meadow(f, a, b, each * 0.96);
    else {
      f.box(paint[(k * 2 + i) % paint.length], 0, each / 2, 0, a, each - 0.5, b);
      if (k === smile) face(f, glow, a, each, b / 2 + 0.04);
      // Nobody ever sees the bottom two storeys from close by.
      else if (k > 0) {
        windows(f, glow, R, a, each, b / 2 + 0.04);
        for (const e of both) {
          for (const g of [f, glow]) g.push(0, 0, 0, (e * PI) / 2);
          windows(f, glow, R, b, each, a / 2 + 0.04);
          for (const g of [f, glow]) g.pop();
        }
      }
    }
    f.box(ink, 0, each - 0.12, 0, a * 0.96, 0.5, b * 0.96);
    for (const g of [f, glow]) g.pop();
  }
  f.push(0, h, 0);
  f.solid = true;
  f.hazard([-w / 2, 0.2, d / 2], [w / 2, 0.2, d / 2], 0.5, 0.9, { pitch: 1.6 });
  f.solid = false;
  ROOFS[i % ROOFS.length](f, w, d, R, (up, size) => hubs.push({ x, y: y + (h + up) * s, z, s: size * s, w: 3, far: true }));
  f.pop();
  for (const g of [f, glow]) g.pop();
}
