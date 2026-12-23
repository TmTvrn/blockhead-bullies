// What the bullies built: every floor of theirs, still, moving or flipping
// with a clap, and whatever holds the rest up in the air. Still iron is welded
// together by neighbourhood, everything that turns is one instanced mesh.
import * as T from 'three';
import { pink, primer as P } from '../../core/palette.js';
import { FINALE } from '../../game/beats.js';
import { makeConvoy } from './convoy.js';
import { crew, deck, swapDeck, swapGhost } from './decks.js';
import { Forge, rng } from './forge.js';
import { makeHolds } from './holds.js';
import { blades, lifter, winchDrum } from './iron.js';
import { clearView, ironPaint } from './ironPaint.js';
import { hang, posterMesh, wallsOf } from './posters.js';
import { lowPost, post } from '../props/rigging.js';
import { makeSite } from './site.js';
import { nightPaint, tower } from './skyline.js';
import { furnish } from './stories.js';

const { hypot, min, max, sin, cos, floor } = Math;
const BLOCK = 56;
const SEEN = 175;
const LIVE = 130;
const CRUMBS = 36;

export const iron = () => new T.MeshLambertMaterial({ vertexColors: true });

export function makeWorks(ctx) {
  const { course, lights, reduce } = ctx;
  const root = new T.Group();
  const paint = iron();
  const steel = ironPaint({ floors: true });
  const loosePaint = ironPaint();
  const bins = new Map();
  const inBlock = (cast, castle = false) => (x, z) => {
    const key = `${floor(x / BLOCK)}/${floor(z / BLOCK)}/${cast}/${castle}`;
    if (!bins.has(key)) bins.set(key, { f: new Forge(), cast, castle });
    return bins.get(key).f;
  };
  const bin = inBlock(true);
  const site = makeSite(course);
  const holds = makeHolds(site, bin, inBlock(false), inBlock(false, true), { fort: course.fort || course.keep });

  // ---- Floors ----------------------------------------------------------------
  const theirs = (s) => crew[s.skin] && !s.part;
  for (const s of course.solids) {
    if (s.path || s.swap !== undefined) continue;
    if (theirs(s)) {
      const f = bin(s.x, s.z).push(s.x, s.top, s.z);
      f.solid = true;
      deck(f, s);
      f.solid = false;
      f.pop();
    }
    holds.hold(s);
  }
  // ---- What his hands borrow --------------------------------------------------
  // The pictures in rigging.js ask here how high up they are fastened.
  const rigs = ctx.rigs = new Map();
  // Hooks in a row share one rail.
  const hooks = (course.things || []).filter((o) => o.kind === 'hook' && !o.path);
  const rows = [];
  for (const o of hooks) {
    const row = rows.find((r) => hypot(r.at(-1).x - o.x, r.at(-1).z - o.z) < 19 && (r.length < 2 || inLine(r[0], r.at(-1), o)));
    if (row) row.push(o);
    else rows.push([o]);
  }
  const rail = (a, b, y) => {
    const l = hypot(b.x - a.x, b.z - a.z) || 1;
    const u = [(b.x - a.x) / l, (b.z - a.z) / l];
    const f = bin((a.x + b.x) / 2, (a.z + b.z) / 2);
    f.truss(P.red, [a.x - u[0] * 4, y + 0.9, a.z - u[1] * 4], [b.x + u[0] * 4, y + 0.9, b.z + u[1] * 4], 1.7, { bay: 2.4, web: P.redDeep });
    for (const [q, k] of [[a, -2.5], [b, 2.5]]) for (const h of lifter(inBlock(false)(q.x, q.z), q.x + u[0] * k, y + 3.4, q.z + u[1] * k, 0.2 * k, 1.1)) holds.hubs.push({ x: h[0], y: h[1], z: h[2], s: 1, w: 8 });
  };
  for (const row of rows) {
    if (row.length < 2) {
      const [o] = row;
      rigs.set(o, (holds.boom(o.x, o.y, o.z) ?? o.y + 9) - o.y);
      continue;
    }
    const y = max(...row.map((o) => o.y)) + 9;
    rail(row[0], row.at(-1), y);
    for (const o of row) rigs.set(o, y - o.y);
  }
  const ending = (q, yaw) => {
    const f = bin(q.x, q.z);
    const at = [q.x, q.y, q.z];
    if (cos(yaw) > 0.3) for (let u = 0.6; u < 6; u += 0.4) {
      const x = q.x + sin(yaw) * u + cos(yaw) * 0.85;
      const z = q.z + cos(yaw) * u - sin(yaw) * 0.85;
      const foot = site.under(x, q.y, z);
      if (q.y - foot > 9) return lowPost(f, at, [x, z], yaw, foot);
    }
    return post(f, at, yaw, site.under(q.x, q.y, q.z));
  };
  for (const o of course.things || []) {
    if (o.kind === 'hook' && o.path) {
      const [a, b] = [o.path[0], o.path.at(-1)];
      const y = max(a.y, b.y) + 8;
      rail(a, b, y);
      rigs.set(o, y - a.y);
    } else if (o.kind === 'cable') {
      const p = o.points;
      for (const [q, r] of [[p[0], p[1]], [p.at(-1), p.at(-2)]]) ending(q, Math.atan2(r.x - q.x, r.z - q.z));
    }
  }
  // ---- What lies about ---------------------------------------------------------
  const shine = new Forge(256);
  const winches = furnish(site, course, bin, shine);
  if (shine.n) root.add(shine.mesh(new T.MeshBasicMaterial({ vertexColors: true }), { cast: false, receive: false }));
  const spool = new Forge(256);
  winchDrum(spool);
  const drums = new T.InstancedMesh(spool.geometry(), loosePaint, max(1, winches.length));
  drums.frustumCulled = false;
  root.add(drums);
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
    own.emissive.setHex(pink);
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
    const m = b.f.mesh(steel, { floors: true, cast: b.cast });
    m.name = 'iron';
    root.add(m);
    return Object.assign(m, { at: m.geometry.boundingSphere, castle: b.castle });
  });

  // ---- Their town, far outside of everything -----------------------------------
  const town = (course.decor || []).filter((o) => o.kind === 'tower');
  let lamps = null;
  if (town.length) {
    const f = new Forge(12000);
    const glow = new Forge(1024);
    town.forEach((o, i) => tower(f, glow, o, i, holds.hubs));
    const houses = f.mesh(nightPaint(lights), { cast: false, receive: false, floors: true });
    houses.name = 'town';
    lamps = glow.mesh(new T.MeshBasicMaterial({ vertexColors: true }), { cast: false, receive: false });
    root.add(houses, lamps);
  }

  const walls = ctx.renderer ? wallsOf(course.solids) : [];
  if (walls.length) {
    const paper = posterMesh(walls);
    root.add(paper);
    hang(paper, ctx.renderer);
  }

  const convoy = course.fort ? makeConvoy(course, loosePaint, reduce) : null;
  if (convoy) root.add(convoy.root);

  // ---- Moving parts ----------------------------------------------------------
  const { hubs, loose } = holds;
  const wheel = new Forge(128);
  blades(wheel);
  const rotors = new T.InstancedMesh(wheel.geometry(), loosePaint, max(1, hubs.length));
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
    // What there is to hear, for whoever plays it.
    machines: hubs.map(({ x, y, z }) => ({ kind: 'prop', x, y, z })),
    bind(stage) {
      stage.swaps.forEach((s, i) => (swaps[i].on = s.on ? 1 : 0));
    },
    update(stage, t, dt) {
      const h = stage.hero;
      // Everybody goes to bed when the morning comes.
      if (lamps) lamps.visible = (lights.now?.dusk ?? 1) > 0.35;
      // Seconds since the castle had to let go.
      const free = stage.finale ? max(0, stage.time - stage.finale.from - FINALE.chains) : 0;
      for (const m of still) {
        m.visible = hypot(m.at.center.x - h.x, m.at.center.z - h.z) < SEEN + m.at.radius && !(m.castle && free > 2.6);
        if (m.castle) m.position.y = -16 * free * free;
      }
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
        if (!b.far && dist(b, h) > LIVE) continue;
        const turn = t * (reduce ? 2 : b.w) * (i % 2 ? 1 : -1) + i;
        set(rotors, n++, b.x, b.y, b.z, 0, turn, 0, b.s);
      }
      rotors.count = n;
      rotors.instanceMatrix.needsUpdate = n > 0;
      convoy?.update(stage, t);
      n = 0;
      for (const o of winches) if (dist(o, h) < LIVE) set(drums, n++, o.x, o.y, o.z, t * (reduce ? 0.3 : 1.6), o.ry, 0, o.s);
      drums.count = n;
      drums.instanceMatrix.needsUpdate = n > 0;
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
    frame(camera, stage) {
      clearView(camera, stage.hero);
    },
  };
}

// Is c on the straight way on from a through b?
function inLine(a, b, c) {
  const dot = (b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z);
  return dot > 0.97 * hypot(b.x - a.x, b.z - a.z) * hypot(c.x - b.x, c.z - b.z);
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
