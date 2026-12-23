// What the bullies built: every floor of theirs, still, moving or flipping
// with a clap, and whatever holds the rest up in the air. Still iron is welded
// together by neighbourhood, everything that turns is one instanced mesh.
import * as T from 'three';
import { accent, primer as P } from '../../core/valley.js';
import { crew, deck, swapDeck, swapGhost } from './decks.js';
import { Forge, rng } from './forge.js';
import { makeHolds } from './holds.js';
import { blades } from './iron.js';
import { makeSite } from './site.js';

const { hypot, min, max, sin, floor } = Math;
const BLOCK = 56;
const SEEN = 230;
const LIVE = 130;
const CRUMBS = 36;

export const iron = () => new T.MeshLambertMaterial({ vertexColors: true });

export function makeWorks({ course, reduce }) {
  const root = new T.Group();
  const paint = iron();
  const bins = new Map();
  const bin = (x, z) => {
    const i = floor(x / BLOCK);
    const j = floor(z / BLOCK);
    const key = i + '/' + j;
    if (!bins.has(key)) bins.set(key, { f: new Forge(), x: (i + 0.5) * BLOCK, z: (j + 0.5) * BLOCK });
    return bins.get(key).f;
  };
  const site = makeSite(course);
  const holds = makeHolds(site, bin, { fort: course.fort || course.keep });

  // ---- Floors ----------------------------------------------------------------
  const theirs = (s) => crew[s.skin] && !s.part;
  for (const s of course.solids) {
    if (s.path || s.swap !== undefined) continue;
    if (theirs(s)) {
      const f = bin(s.x, s.z).push(s.x, s.top, s.z);
      deck(f, s);
      f.pop();
    }
    holds.hold(s);
  }
  const mesh = (build, s) => {
    const f = new Forge(256);
    build(f, s);
    return f.mesh(paint);
  };
  const movers = course.solids.filter((s) => s.path).map((s) => {
    const o = mesh(mover, s);
    o.visible = !s.part;
    root.add(o);
    rails(bin, s);
    return o;
  });
  const swaps = course.solids.filter((s) => s.swap !== undefined).map((s) => {
    const own = iron();
    own.emissive.setHex(accent);
    own.emissiveIntensity = 0;
    const o = new T.Group();
    const solid = mesh(swapDeck, s);
    const ghost = mesh(swapGhost, s);
    solid.material = ghost.material = own;
    ghost.castShadow = false;
    o.position.set(s.x, s.top, s.z);
    o.add(solid, ghost);
    root.add(o);
    return { o, solid, ghost, own, on: s.swap === 0 ? 1 : 0 };
  });

  const still = [...bins.values()].filter((b) => b.f.n).map((b) => {
    const m = b.f.mesh(paint);
    m.name = 'iron';
    root.add(m);
    return Object.assign(m, { at: m.geometry.boundingSphere });
  });

  // ---- Moving parts ----------------------------------------------------------
  const { hubs, loose } = holds;
  const wheel = new Forge(128);
  blades(wheel);
  const rotors = new T.InstancedMesh(wheel.geometry(), paint, max(1, hubs.length));
  const crumb = new Forge(16);
  crumb.box(0xffffff, 0, 0, 0, 1, 1, 1);
  const crumbs = new T.InstancedMesh(crumb.geometry(), paint, CRUMBS);
  const earth = [0xff9c62, 0xc75845, 0x7d3145].map((c) => new T.Color(c));
  for (let i = 0; i < CRUMBS; i++) crumbs.setColorAt(i, earth[i % 3]);
  for (const m of [rotors, crumbs]) {
    m.frustumCulled = false;
    m.count = 0;
    root.add(m);
  }
  rotors.castShadow = true;
  const roll = rng(77);
  const dust = Array.from({ length: CRUMBS }, () => ({ a: roll(), b: roll(), c: roll(), d: roll() }));
  const m4 = new T.Matrix4();
  const q = new T.Quaternion();
  const e = new T.Euler();
  const at = new T.Vector3();
  const s3 = new T.Vector3();
  const set = (inst, i, x, y, z, rx, ry, rz, k) => inst.setMatrixAt(i, m4.compose(at.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s3.setScalar(k)));
  const dist = (o, h) => hypot(o.x - h.x, o.z - h.z);

  return {
    root,
    site,
    bind(stage) {
      stage.swaps.forEach((s, i) => (swaps[i].on = s.on ? 1 : 0));
    },
    update(stage, t, dt) {
      const h = stage.hero;
      for (const m of still) m.visible = hypot(m.at.center.x - h.x, m.at.center.z - h.z) < SEEN + m.at.radius;
      stage.movers.forEach((s, i) => {
        movers[i].position.set(s.x, s.top, s.z);
        movers[i].visible = !s.part && dist(s, h) < LIVE;
      });
      const age = stage.time - (stage.flipped ?? -9);
      stage.swaps.forEach((s, i) => {
        const w = swaps[i];
        w.o.visible = dist(s, h) < 70;
        w.on += ((s.on ? 1 : 0) - w.on) * min(1, dt * 26);
        if (w.o.visible) flip(w, w.on, s.on && age < 0.3 ? 1 - age / 0.3 : 0);
      });
      let n = 0;
      for (let i = 0; i < hubs.length; i++) {
        const b = hubs[i];
        if (dist(b, h) > LIVE) continue;
        const turn = t * (reduce ? 2 : b.w) * (i % 2 ? 1 : -1) + i;
        set(rotors, n++, b.x, b.y, b.z, 0, turn, 0, b.s);
      }
      rotors.count = n;
      rotors.instanceMatrix.needsUpdate = n > 0;
      // Whatever was torn out keeps dropping bits of itself.
      let near = null;
      const gap = 60;
      n = 0;
      for (const l of loose) {
        const d = dist(l, h);
        if (d > gap) continue;
        for (let i = 0; i < 6 && n < CRUMBS; i++) {
          const u = dust[n];
          const p = (t * (0.32 + 0.2 * u.c) + u.d) % 1;
          set(crumbs, n++, l.x + (u.a * 2 - 1) * l.r, l.y - 26 * p * p, l.z + (u.b * 2 - 1) * l.r, t * 2 * u.a, t * 3 * u.b, 0, (0.12 + 0.2 * u.c) * (1 - p * p));
        }
        near = l;
      }
      crumbs.count = near && !reduce ? n : 0;
      crumbs.instanceMatrix.needsUpdate = crumbs.count > 0;
    },
  };
}

// 1 is a block, 0 only its outline. `lit` 0 to 1 is how hot the pink burns.
function flip(w, amount, lit) {
  const a = max(0, min(1, amount));
  w.solid.visible = a > 0.02;
  // It grows down out of its own outline, so the top never lies about its height.
  const k = a >= 1 ? 1 : max(0.02, 1 - (1 - a) ** 2 * (1 - 1.4 * a));
  const wide = 0.86 + 0.14 * min(1, k);
  w.solid.scale.set(wide, max(0.02, min(1.06, k)), wide);
  w.ghost.visible = a < 1;
  w.ghost.scale.setScalar(1 + 0.05 * lit);
  w.own.emissiveIntensity = 0.5 * lit;
}

// A lift is a floor with its motor underneath.
function mover(f, s) {
  deck(f, crew[s.skin] ? s : { ...s, skin: 'lift' }, { belly: false });
  const r = min(...s.poly.map((p) => max(Math.abs(p[0]), Math.abs(p[1]))));
  const D = max(0.35, min(0.42, s.depth || 1));
  f.box(P.red, 0, -D - 0.16, 0, r * 1.5, 0.4, r * 1.5);
  f.box(P.blue, 0, -D - 0.62, 0, r * 0.9, 0.56, r * 0.9);
  f.box(P.amber, 0, -D - 0.62, r * 0.46, r * 0.4, 0.2, 0.08);
}

// What it runs on, so that the way it goes is there to be seen.
function rails(bin, s) {
  if (s.part) return;
  const f = bin(s.x, s.z);
  const wide = max(...s.poly.map((p) => Math.abs(p[0])));
  const deep = max(...s.poly.map((p) => Math.abs(p[1])));
  for (let i = 1; i < s.path.length; i++) {
    const a = s.path[i - 1];
    const b = s.path[i];
    if (Math.abs(b.top - a.top) > hypot(b.x - a.x, b.z - a.z)) {
      const low = min(a.top, b.top) - 2;
      const high = max(a.top, b.top) + 1.6;
      for (const k of [-1, 1]) f.truss(P.iron, [a.x + k * (wide + 0.6), low, a.z - deep - 0.5], [a.x + k * (wide + 0.6), high, a.z - deep - 0.5], 0.7, { bar: 0.12, bay: 1.3, top: P.ironLight });
      f.box(P.red, a.x, high + 0.3, a.z - deep - 0.5, wide * 2 + 2.4, 0.7, 1.1);
      f.hazard([a.x - wide - 1.2, high - 0.15, a.z - deep - 0.5], [a.x + wide + 1.2, high - 0.15, a.z - deep - 0.5], 1.12, 0.3);
    } else {
      const drop = 1.7;
      f.girder(P.iron, [a.x, a.top - drop, a.z], [b.x, b.top - drop, b.z], 0.5, 0.5, { pace: 1.4, top: P.ironLight });
    }
  }
}

export const breeze = (t, i) => 0.03 * sin(t * 1.3 + i * 1.7);
