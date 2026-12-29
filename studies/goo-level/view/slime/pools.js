// The pools: they rise and sink by themselves with pool.y, make a shore round whatever stands or moves in them, and carry ripples.
import * as T from 'three';
import { PANEL } from '../engine/surfaces.js';
import { makeBubbles } from './bubbles.js';
import { clamp } from './chance.js';
import { dress } from './goo.js';
import { inward } from './outline.js';
import { FILM, POOL, POOL_V, RINGS, TOUCH } from './shaders.js';
import { survey } from './survey.js';

const { PI, min, max, hypot, abs, sqrt, ceil } = Math;

// Closed rooms. All other pools hang in the group that is always on: from the slide and in the drain film one looks into every basin.
const shut = (p) => p.partId === 'drain' || p.partId === 'pump';

// A sheet of small squares, without those that lie wholly behind the bank: there the shader (POOL) throws every point away.
function surface(p, w, d, cells) {
  const cell = max(0.4, sqrt((w * d) / cells)),
    g = new T.PlaneGeometry(w, d, ceil(w / cell), ceil(d / cell));
  g.rotateX(-PI / 2);
  g.deleteAttribute('uv');
  const { position } = g.attributes,
    out = -0.8 - cell * 0.71, // half a square's diagonal, and what the survey may be off
    I = g.index.array,
    kept = [];
  // Two triangles are a square, and the second and third corner of the first are its ends.
  for (let i = 0; i < I.length; i += 6) {
    const x = (position.getX(I[i + 1]) + position.getX(I[i + 2])) / 2,
      z = (position.getZ(I[i + 1]) + position.getZ(I[i + 2])) / 2;
    if (inward(p, p.x + x, p.z + z) > out) kept.push(...I.subarray(i, i + 6));
  }
  g.setIndex(kept);
  g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  g.computeBoundingSphere();
  g.boundingSphere.radius += 1;
  return g;
}
const nothings = (n) => Array.from({ length: n }, () => new T.Vector4(0, 0, 0, 0));

export function makePools(ctx, kit) {
  const { L, calm, camera } = ctx,
    { now, goo, fresh, add } = kit;
  let surveyed = false;

  function build(p) {
    const w = (p.r ? p.r * 2 : p.w) + 0.5,
      d = (p.r ? p.r * 2 : p.d) + 0.5,
      fine = surface(p, w, d, 4000),
      coarse = surface(p, w, d, 550),
      u = {
        uField: { value: new T.Vector4(-w / 2, -d / 2, 1 / w, 1 / d) },
        uAt: { value: new T.Vector2(p.x, p.z) },
        tBank: { value: null },
        uHigh: { value: p.y },
        uRing: { value: nothings(RINGS) },
        uTouch: { value: nothings(TOUCH) },
        uDeep: { value: new T.Color('#0b3d00') },
        uMid: { value: new T.Color('#3a8a00') },
        uLight: { value: new T.Color('#9be000') },
        uHot: { value: new T.Color('#f0ff62') },
      },
      m = new T.Mesh(fine, goo('pool', { vertex: POOL_V, body: POOL, uniforms: u }));
    m.position.set(p.x, p.y, p.z);
    m.name = 'pool';
    add(m, shut(p) ? p.partId : 'p6');
    m.receiveShadow = true;
    return {
      p,
      m,
      u,
      w,
      d,
      fine,
      coarse,
      next: 0, // the next ripple
      level: { value: p.y },
      tide: { value: p.y }, // as high as the walls are wet
      up: { value: 0 }, // how much green light the walls get
    };
  }
  const list = L.pools.map(build),
    foam = makeBubbles(kit),
    of = (p) => list.find((o) => o.p === p);

  // What moves and may ever touch this slime.
  function movers(p, lo, hi) {
    const touches = (s) =>
      s.sponge?.kind === 'float' ||
      s.skin === 'cork' ||
      (inward(p, s.x, s.z) > 0 && s.top - s.depth < hi + 0.5 && s.top > lo - 1);
    return L.solids.filter(
      (s) =>
        s.move &&
        s.skin !== 'chute' &&
        s.skin !== 'hidden' &&
        touches(s) &&
        (!s.sponge?.pool || s.sponge.pool === p) &&
        inward(p, s.x, s.z) > -s.reach,
    );
  }
  // Once everything stands.
  function look(o) {
    const { p } = o,
      lo = p.wave?.low ?? p.y,
      hi = p.wave?.high ?? p.y,
      { picture, far } = survey(L.solids, o, lo, hi);
    o.full = o.u.tBank.value = picture;
    o.moving = movers(p, lo, hi);
    o.bubbles = foam(o, far);
    o.lowest = lo;
    o.dry = survey(L.solids, o, p.y - 4.2, p.y - 4.2).picture; // the pool when it is nearly empty
  }

  // The shore round what floats and moves in it. Pools with many of them only care for the near ones.
  function touch(o) {
    const { p, moving } = o,
      h = L.s.hero,
      all = o.u.uTouch.value;
    let n = 0;
    for (const s of moving) {
      if (n >= TOUCH) break;
      if (!s.on || s.top < p.y - 0.12 || s.top - s.depth > p.y + 0.05) continue;
      if (moving.length > TOUCH && (abs(s.x - h.x) > 26 || abs(s.z - h.z) > 26)) continue;
      const q = s.sponge,
        box = q ? q.size.length > 1 : !!s.w && !s.r,
        a = q ? (box ? min(...q.size) / 2 : q.r) : (s.r ?? min(s.w ?? s.reach * 2, s.d ?? s.reach * 2) / 2);
      all[n++].set(s.x - p.x, s.z - p.z, a * (1 + 0.1 * (q?.w ?? 0)), box ? a * 0.34 : a);
    }
    while (n < TOUCH) all[n++].z = 0;
  }
  function move(o, dt) {
    const { p, m, u } = o,
      h = L.s.hero,
      eye = camera.position,
      near = ctx.group(p.partId).visible;
    m.visible = p.on !== false && (near || (ctx.reach > 10 && !shut(p)));
    if (!m.visible) return;
    m.position.y = u.uHigh.value = p.y;
    const away = hypot(max(0, abs(eye.x - p.x) - o.w / 2), eye.y - p.y, max(0, abs(eye.z - p.z) - o.d / 2));
    m.geometry = away > 30 ? o.coarse : o.fine;
    u.tBank.value = p.y < o.lowest - 2 ? o.dry : o.full;
    if (o.bubbles) {
      o.bubbles.position.y = p.y;
      o.bubbles.visible = p.on !== false && inward(p, h.x, h.z) > -26 && abs(h.y - p.y) < 34;
    }
    o.level.value = p.y;
    o.up.value = p.wave ? 0.9 * clamp((p.y - p.wave.low) / (p.wave.high - p.wave.low)) : 0;
    o.tide.value = max(p.y, o.tide.value - dt * (p.y < o.tide.value - 0.02 ? 0.1 : 0));
    if (near) touch(o);
  }

  return {
    // whether everything stands and has been looked at
    get surveyed() {
      return surveyed;
    },
    at(x, y, z) {
      const p = L.poolAt(x, y, z);
      return p && of(p);
    },
    up: (p) => of(p).up,
    // The violet plastic, lit green from below, wet as high as the slime lately stood. Gives the name of the new kind.
    wet(p) {
      const o = of(p),
        name = `violet~${p.id}`;
      ctx.mats[name] ??= dress(fresh('violet', p.partId === 'p5' ? PANEL : undefined), 'wet-violet', {
        around: FILM,
        uniforms: { uLevel: o.level, uTide: o.tide, uUp: o.up, uTime: now, uGoo: { value: new T.Color('#9ddc00') } },
      });
      return name;
    },
    // In the highest pool at this place, or the one within 1.5 m of y. Gives the pool.
    ripple(x, z, power = 1, y = null) {
      let o = null;
      for (const q of list)
        if (q.p.inside(x, z) && (y === null || abs(q.p.y - y) < 1.5) && (!o || q.p.y > o.p.y)) o = q;
      if (!o) return null;
      o.u.uRing.value[o.next++ % RINGS].set(x - o.p.x, z - o.p.z, now.value, power * (calm ? 0.4 : 1));
      return o;
    },
    tick(dt) {
      if (!surveyed) {
        surveyed = true;
        list.forEach(look);
      }
      for (const o of list) move(o, dt);
    },
  };
}
