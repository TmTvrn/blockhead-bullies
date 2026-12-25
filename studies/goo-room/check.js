// What a part must keep to. Run by `node studies/goo-room/tool.mjs check <id>`.
import * as T from 'three';
import { kit } from './kit/shapes.js';
import { KINDS } from './kit/materials.js';
import { LAYOUT } from './layout.js';
export function check(part, id) {
  const bad = [], note = [], { info } = part, plan = LAYOUT.find((l) => l.id === id), size = plan?.box ?? info?.size, stages = info?.stages ?? [null];
  if (!info || info.id !== id) return { bad: [`info.id must be '${id}'`], note };
  if (!(info.triangles > 0)) bad.push('info.triangles must hold the budget from your task');
  for (const stage of stages) {
    const made = part.make(kit, stage === null ? {} : { stage }), at = stage === null ? '' : ` at stage ${stage}`, all = [...made.parts.map((p) => [p, [0, 0, 0]]), ...(made.moving ?? []).flatMap((m) => m.parts.map((p) => [p, m.at]))], box = new T.Box3(), b = new T.Box3(); let triangles = 0;
    for (const [p, move] of all) {
      const g = p.geometry, P = g.attributes.position, N = g.attributes.normal, name = `${p.name}${at}`; if (!KINDS.includes(p.kind)) bad.push(`${name}: no material called ${p.kind}`);
      if (!P?.count) { bad.push(`${name}: empty`); continue; } if (!N || N.count !== P.count) { bad.push(`${name}: every point needs a normal`); continue; }
      if (P.array.some((x) => !Number.isFinite(x)) || N.array.some((x) => !Number.isFinite(x))) { bad.push(`${name}: broken numbers (NaN)`); continue; }
      const index = g.index?.array ?? P.array.keys(), n = g.index ? g.index.count : P.count, I = [...index].slice(0, n); triangles += n / 3; let out = 0, seen = 0; const a = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), m = new T.Vector3();
      for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); c.fromBufferAttribute(P, I[i + 1]).sub(a); d.fromBufferAttribute(P, I[i + 2]).sub(a); c.cross(d); if (c.length() < 1e-10) continue; m.fromBufferAttribute(N, I[i]); seen++; if (c.dot(m) < 0) out++; }
      if (seen && out / seen > 0.05) bad.push(`${name}: ${Math.round((100 * out) / seen)}% of the triangles face against their normals`);
      box.union(b.setFromBufferAttribute(P).translate(a.set(...move)));
    }
    const s = box.getSize(new T.Vector3()).toArray(); note.push(`${id}${at}: ${Math.round(triangles)} of ${info.triangles} triangles, ${s.map((x) => x.toFixed(2)).join(' x ')} m, plan ${size.join(' x ')}`);
    if (triangles > info.triangles * 1.02) bad.push(`too many triangles${at}: ${Math.round(triangles)}, budget ${info.triangles}`);
    s.forEach((x, i) => { if (x > size[i] * 1.12) bad.push(`too large along ${'xyz'[i]}${at}: ${x.toFixed(2)} m, plan ${size[i]} m`); }); if (made.tick) made.tick(0.5, Object.fromEntries((made.moving ?? []).map((m) => [m.name, new T.Group()])));
  }
  return { bad, note };
}
