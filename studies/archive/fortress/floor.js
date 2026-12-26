// The deck in front of the fortress: plates, holes, bolts, and everything that shines in them.
import * as T from 'three';
import { pbr } from '../common/pbr.js';
import { FEET, edge, fittings, plate } from './floor-plan.js';
import { BULBS, deckCoat, mapOf, wear } from './floor-shade.js';
import { EDGE, START, spot } from './place.js';

// Rows of bulbs that shine in the steel: pixel column, strength, and how steeply one still sees them.
const ROWS = [[55, 1.0, 0.19], [345, 0.14, 0.16], [440, 0.75, 0.17], [518, 0.25, 0.17], [550, 1.02, 0.5], [705, 0.70, 0.25], [835, 1.05, 0.42], [905, 0.82, 0.42], [950, 0.6, 0.165], [1040, 0.8, 0.15], [1135, 1.25, 0.7], [1215, 0.72, 0.22], [1315, 0.68, 0.17], [1355, 0.42, 0.3], [1435, 0.95, 0.22], [1500, 0.22, 0.17]];

export function makeFloor({ mist }) {
  const root = new T.Group(),
    { holes, bolts } = fittings(),
    v4 = (n) => Array.from({ length: n }, () => new T.Vector4()),
    uniforms = {
      uWear: { value: wear() },
      uMap: { value: mapOf(holes, bolts) },
      uBulb: { value: ROWS.slice(0, BULBS).map(([px, power, steep]) => { const p = spot(px, 930), k = 31 / -p.z; return new T.Vector4(p.x * k, p.z * k, power, steep); }) },
      uCast: { value: v4(6) },
      uCast2: { value: v4(6) },
      uPink: { value: new T.Vector4(START.x, START.z, 0, 0.75) },
    };

  // ---- the sheet of plates, its lit rim and the face below it
  const xs = [], zs = 34, pos = [], nor = [], way = [], rim = [], idx = [];
  for (let x = -35; x <= 35.01; x += 1) xs.push(x);
  const point = (x, y, z, r, n) => {
    const [u, v] = plate(x, z), h = 0.05, a = plate(x + h, z), b = plate(x, z + h);
    pos.push(x, y, z);
    nor.push(...n);
    way.push(u, v, h / Math.hypot(a[0] - u, b[0] - u), h / Math.hypot(a[1] - v, b[1] - v));
    rim.push(r);
  };
  const W = xs.length;
  for (const x of xs) {
    const e = edge(x);
    point(x, -3, e - 0.1, 1, [0, 0, 1]);
    point(x, -0.07, e - 0.07, 1, [0, 0, 1]);
    point(x, -0.015, e - 0.015, 0.5, [0, 0.7, -0.7]);
    point(x, 0, e + 0.05, 0, [0, 1, 0]);
    // Finer where the picture is looked at.
    for (let j = 1; j <= zs; j++) point(x, 0, e + 0.05 + (16.5 - e) * ((j / zs) * 0.8 + (j / zs) ** 2 * 0.2), 0, [0, 1, 0]);
  }
  const H = zs + 4;
  for (let i = 0; i < W - 1; i++)
    for (let j = 0; j < H - 1; j++) {
      const a = i * H + j, b = a + H;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('plate', new T.Float32BufferAttribute(way, 4));
  g.setAttribute('rim', new T.Float32BufferAttribute(rim, 1));
  g.setIndex(idx);
  const deck = new T.Mesh(g, deckCoat(mist, uniforms));
  deck.material.side = T.DoubleSide;
  root.add(deck);

  // ---- brass bolts: a washer and a dome with a narrow, shiny step
  const line = [[0, 0.30], [0.28, 0.285], [0.50, 0.235], [0.62, 0.15], [0.66, 0.10], [0.70, 0.17], [0.78, 0.225], [0.88, 0.21], [0.97, 0.12], [1, 0]].reverse().map(([x, y]) => new T.Vector2(x, y)),
    head = new T.LatheGeometry(line, 18),
    brass = pbr({
      color: '#a8641c', color2: '#c98a30', world: false, drift: 1.4, scale: 3, grain: 9, height: 0.006, roughness: 0.3, vary: 0.12, metalness: 0.9, scratches: 0.5, grime: 0.5, grimeColor: '#2a1408', dust: 0, envMapIntensity: 0.6, key: 'deck bolt', mist,
      // The bulbs stand before it: a warm shine on the side that faces them.
      paint: 'vec3 look_=normalize(cameraPosition-vWorld);float s_=length(p.xz),dip=smoothstep(.58,.65,s_)*smoothstep(.74,.68,s_);glowing+=vec3(1.,.42,.07)*pow(max(0.,dot(reflect(-look_,normalize(n+vec3(0.,.0,.0))),normalize(vec3(.0,.42,-1.)))),16.)*1.25;col*=.32;col*=1.-.9*dip;glowing*=1.-.9*dip;',
    }),
    studs = new T.InstancedMesh(head, brass, bolts.length),
    m = new T.Matrix4();
  brass.customProgramCacheKey = () => 'deck bolt';
  bolts.forEach((b, i) => studs.setMatrixAt(i, m.makeScale(b.r, b.r * 0.9, b.r).setPosition(b.x, 0, b.z)));
  studs.receiveShadow = true;
  studs.frustumCulled = false;
  root.add(studs);

  let told = false;
  const lay = (list) => {
    for (let i = 0; i < 6; i++) {
      const o = list[i];
      uniforms.uCast2.value[i].set(o?.turn ?? 0, o?.dark ?? (o ? 1 : 0), Math.max(0, o?.y ?? 0), 0);
      if (o) uniforms.uCast.value[i].set(o.x, o.z, o.rx, o.rz);
    }
  };
  const feet = (turn) => FEET.map((p, i) => ({ x: p.x, y: 0, z: p.z, rx: i ? 0.60 : 0.55, rz: 0.4, turn, dark: 1 }));
  lay(feet(0));
  const pink = (x, z, strength = 0.75) => uniforms.uPink.value.set(x, z, 0, strength);
  return {
    root,
    // What stands or flies over the deck: up to six of { x, y, z, rx, rz, turn, dark }.
    cast(list) {
      told = true;
      lay(list);
    },
    // The glow of his horn in the steel.
    pink,
    glow: (x, y, z, strength) => pink(x, z, y > -1 ? Math.min(1.35, strength * 1.3) : 0),
    update(dt, time, calm, me) {
      // Until somebody lays shadows by hand, two boots follow him.
      if (told || !me) return;
      const home = Math.hypot(me.x - START.x, me.z - START.z) < 0.05 && !me.air;
      if (home) return lay(feet(0));
      const c = Math.cos(me.turn) * 0.45, s = Math.sin(me.turn) * 0.45;
      lay(me.y < -0.5 || me.z < EDGE ? [] : [-1, 1].map((k) => ({ x: me.x + c * k, y: me.y, z: me.z - s * k, rx: 0.42, rz: 0.58, turn: me.turn, dark: 1 })));
    },
    quality(level) {
      const t = uniforms.uWear.value, a = level === 'light' ? 4 : 8;
      if (t.anisotropy !== a) (t.anisotropy = a), (t.needsUpdate = true);
    },
  };
}
