// Slime in every form: the material, and the simple shapes that the shaders bend into ropes, drops and crowns.
import * as T from 'three';
import { materials } from '../../../materials/index.js';
import { lab } from '../engine/surfaces.js';
import { DRINK } from './shaders.js';

const { sin, cos, PI } = Math;
export const TAU = PI * 2;

export const once = (text, a, b) => {
  if (!text.includes(a)) throw new Error('slime: the shader has changed at ' + a.slice(0, 50));
  return text.replace(a, () => b);
};
// Dresses a finished material of studies/materials in other clothes: own uniforms, `vertex` with form(), `body` instead of or around its own.
export function dress(m, name, { uniforms = {}, vertex, body, around, turned }) {
  const first = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    first.call(m, s, r);
    Object.assign(s.uniforms, uniforms);
    if (vertex)
      s.vertexShader = once(
        vertex + '\n' + s.vertexShader,
        'vEdge=edge;vUp=normal;vAt=position+uSeed*vec3(1.7,.9,2.3);vPlace=(modelMatrix*vec4(position,1.)).xyz;',
        'vec3 P_=position,N_=normal,Q_=position;form(P_,N_,Q_);transformed=P_;vEdge=edge;vUp=N_;vAt=Q_+uSeed*vec3(1.7,.9,2.3);vPlace=(modelMatrix*vec4(P_,1.)).xyz;',
      );
    let f = s.fragmentShader;
    const a = f.indexOf('void body(){'),
      b = f.indexOf('void main() {');
    if (a < 0 || b < a) throw new Error('slime: no body');
    if (around) f = f.slice(0, a) + 'void under_(){' + f.slice(a + 12, b) + around + '\n' + f.slice(b);
    else if (body) {
      const c = f.lastIndexOf('uniform vec3', a);
      f = f.slice(0, c) + 'uniform vec3 uCream;float near_(){return near;}\n' + body + '\n' + f.slice(b);
    }
    if (turned)
      f = once(
        f,
        '#ifdef USE_INSTANCING\nflat varying mat3 vTurn;\n#else',
        '#if 1\nvarying mat3 vTurn;\n#elif 0\n#else',
      );
    if (name === 'pool') {
      f = f.replace(
        /clearcoatSpecularIndirect\*=vec3\(\.62,\.80,\.10\);reflectedLight\.indirectSpecular\*=vec3\(\.62,\.80,\.10\);/,
        () => DRINK,
      );
      if (!f.includes('drunk_')) throw new Error('slime: no shine');
    }
    if (body || turned || name === 'drip' || name === 'drop' || name === 'crown')
      f = f.replace('clearcoatSpecularIndirect*=vec3(.62,.80,.10)', 'clearcoatSpecularIndirect*=vec3(.86,.95,.50)');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'goo-' + name + (m.defines.LOW === '' ? '-low' : '');
  m.name = name;
  return m;
}

// ---- shapes
export function geometry({ P, N, I }, more = {}) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1));
  for (const k in more) g.setAttribute(k, new T.Float32BufferAttribute(...more[k]));
  g.setIndex(I);
  return g;
}
// A pipe of radius 1 with n sides, a ring at every height of `rows`.
export const tube = (rows, n) => {
  const P = [],
    N = [],
    I = [];
  rows.forEach((y, j) => {
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      P.push(cos(a), y, sin(a));
      N.push(cos(a), 0, sin(a));
      if (i < n && j < rows.length - 1) {
        const k = j * (n + 1) + i;
        I.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1);
      }
    }
  });
  return { P, N, I };
};

// What all the slime shares: its clock, its material and where it hangs.
export function makeGoo(ctx) {
  const { scene, calm } = ctx,
    low = ctx.quality?.fine === 0,
    now = { value: 0 },
    slow = { value: calm ? 0.35 : 1 },
    cream = { value: new T.Color('#f2ffa0') };
  const fresh = (kind, own) => {
    const m = materials([kind], { low })[kind];
    return kind === 'violet' || kind === 'floor' ? lab(m, kind, own) : m;
  };
  return {
    now,
    slow,
    low,
    // a material of the room, not shared with anybody
    fresh,
    goo: (name, o) =>
      dress(fresh('slime'), name, { ...o, uniforms: { ...o.uniforms, uTime: now, uCalm: slow, uCream: cream } }),
    // hangs it in a part of the level, or everywhere
    add(m, id) {
      m.castShadow = false;
      m.receiveShadow = false;
      if (id) ctx.group(id).add(m);
      else {
        m.frustumCulled = false;
        scene.add(m);
      }
      return m;
    },
  };
}
