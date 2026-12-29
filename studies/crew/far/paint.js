// What the far bully looks like: one color, gloss and glow per corner, corner shadow from the baked sheet, and the blows he took.
import * as T from 'three';
import { KINDS as NAMES } from '../../bullies-v2/skin/fields.js';
import { LOOK } from '../../bullies-v2/skin/plain.js';

const { fround, log2, max, min } = Math;
const BLACK = new T.Color(0);
const WHITE = new T.Color(0xffffff);

// For the baked parts one of each per kind (bullies-v2/skin/fields.js), the middle of the clean paint: read from the sheet, a big face would fade between the bare metal
// of its four worn corners.
const look = (color, rough, metal, coat) => ({ color: new T.Color(color), rough, metal, coat });
export const KINDS = NAMES.map((name) => look(...LOOK[name]));
export const BRIGHT_KIND = 4.25; // steel with `bright: true`
export const BRIGHT = look('#cbc8c4', 0.4, 0.74, 0);

// Formulas of crew/kit/stuff.js that come down to one color from afar, and how much darker it is there: blue rubber, sponge. Everything else with a formula stays soft.
const FORMULAS = [
  ['.80+.3*f;', 0.92],
  ['mix(1.05+.2*f-.1,.26,ho)', 0.72],
];
const toneOf = (material) => {
  if (!Object.hasOwn(material, 'onBeforeCompile')) return 1;
  return FORMULAS.find(([formula]) => String(material.customProgramCacheKey()).includes(formula))?.[1];
};
/** Has one color from afar. */
export const isPlain = (material) => toneOf(material) !== undefined;

export function lookOf(material, baked) {
  if (baked) return { tone: 1, ...KINDS[0] };
  const { roughness = 1, metalness = 0, clearcoat = 0 } = material;
  return { tone: toneOf(material) ?? 1, rough: roughness, metal: metalness, coat: clearcoat };
}

/**
 * One texel per near mesh says what changes while he plays. Row 0: its color, and the number of its joint for the dents (-1 = takes none).
 * Row 1: light of its own, and 1 where that light has the color of the corners.
 */
export function makeSkin(src, dents) {
  const width = src.length;
  const texels = new Float32Array(width * 8).fill(1);
  const texture = new T.DataTexture(texels, width, 2, T.RGBAFormat, T.FloatType);
  const light = new T.Color();
  src.forEach(({ m, own }, i) => {
    const glow = (width + i) * 4;
    texels[i * 4 + 3] = own ? -1 : (dents?.limbs.get(m.userData.toy) ?? -1);
    texels[glow + 3] = own && m.material.isMeshBasicMaterial ? 1 : 0;
    if (!own) texels.fill(0, glow, glow + 3);
  });
  texture.needsUpdate = true;

  let changed = false;
  const put = ({ r, g, b }, at) => {
    if (texels[at] === fround(r) && texels[at + 1] === fround(g) && texels[at + 2] === fround(b)) return;
    texels[at] = r;
    texels[at + 1] = g;
    texels[at + 2] = b;
    changed = true;
  };

  /** Reads the materials of his own meshes again. */
  function update() {
    changed = false;
    for (let i = 0; i < width; i++) {
      const { own, soft, m: mesh } = src[i];
      if (!own || soft) continue;
      const { material: m } = mesh;
      const flat = m.isMeshBasicMaterial;
      put(flat ? BLACK : (m.color ?? WHITE), i * 4);
      if (flat) light.copy(m.color);
      else if (m.emissive) light.copy(m.emissive).multiplyScalar(m.emissiveIntensity ?? 1);
      else light.copy(BLACK);
      put(light, (width + i) * 4);
    }
    if (changed) texture.needsUpdate = true;
  }
  update();
  return { texture, update };
}

const DENTS = 32; // the last so many blows show
const JOINT = 64; // a dent keeps the number of its joint and its size in one number: joint * JOINT + size
const MOST = 60; // its size stays under JOINT
const dentsOfBody = new WeakMap(); // me.damage -> the blows this body took

/**
 * Listens to me.damage.hit(toy, at, power). Row 0 of `texture`: place, joint and size. Row 1: how deep, scraped, chipped, sooty.
 * What he had before far() was called is read from his damage sheet, corner by corner (`old`).
 */
export function dentsOf(me, painted) {
  const { damage } = me;
  if (!damage?.hit) return null;
  if (dentsOfBody.has(damage)) return dentsOfBody.get(damage);
  const texels = new Float32Array(DENTS * 8);
  const joints = [];
  const limbs = new Map(); // toy -> number of its joint
  for (const { userData, parent } of painted) {
    if (userData.toy === undefined || !parent) continue;
    if (!joints.includes(parent.name)) joints.push(parent.name);
    limbs.set(userData.toy, joints.indexOf(parent.name));
  }
  const dents = {
    limbs,
    texture: new T.DataTexture(texels, DENTS, 2, T.RGBAFormat, T.FloatType),
    number: { value: 0 },
    old: { value: me.paint?.shared.uHurt?.value > 0 ? 1 : 0 },
  };
  dentsOfBody.set(damage, dents);

  const { hit, clear } = damage;
  let blows = 0;
  damage.hit = (toy, at, how = {}) => {
    hit.call(damage, toy, at, how);
    const joint = limbs.get(toy);
    if (joint === undefined) return;
    const { r = 0.2, dent = 1, scrape = 0.8, chip = 0.8, soot = 0 } = how;
    const i = blows++ % DENTS;
    texels.set([at.x, at.y, at.z, joint * JOINT + min(r, MOST)], i * 4);
    texels.set([dent, scrape, chip, soot], (DENTS + i) * 4);
    dents.number.value = min(blows, DENTS);
    dents.texture.needsUpdate = true;
  };
  damage.clear = () => {
    clear.call(damage);
    blows = 0;
    dents.number.value = 0;
    dents.old.value = 0;
  };
  return dents;
}

const SHEET = 384; // the sheet of openness is read as if it were so wide

const VERTEX_HEAD = `
uniform sampler2D tOpen, tSkin, tOld;
uniform float uBlur, uOld;
attribute vec2 paintuv;
attribute vec4 tint, feel;
varying vec4 vPaint, vFeel, vOld;
varying vec3 vGlow, vAt;
`;
// feel: roughness, metal, has a sheet, number of his mesh        vFeel: roughness, metal, openness, number of his joint
const VERTEX = `
#include <begin_vertex>
{
  int q = int(feel.w + .5);
  vec4 a = texelFetch(tSkin, ivec2(q, 0), 0);
  vec4 b = texelFetch(tSkin, ivec2(q, 1), 0);
  vPaint = vec4(tint.rgb * a.rgb, tint.a);
  vFeel = vec4(feel.xy, feel.z > .5 ? textureLod(tOpen, paintuv, uBlur).a : 1., a.a);
  vGlow = b.rgb * mix(vec3(1.), tint.rgb, b.a);
  vAt = position;
  vOld = uOld > .5 && feel.z > .5 ? textureLod(tOld, paintuv, 2.) : vec4(0.);
}`;

const PIXEL_HEAD = `
uniform float uFlash;
uniform sampler2D tHurt;
uniform int uDents;
varying vec4 vPaint, vFeel, vOld;
varying vec3 vGlow, vAt;
vec4 gHurt; // dent, scrape, chip, soot
`;
const PIXEL = {
  map_fragment: `
diffuseColor.rgb *= vPaint.rgb;
gHurt = vOld;
if (uDents > 0 && vFeel.w > -.5) {
  float n = .5 + .22 * (sin(vAt.x * 39. + vAt.z * 17.) * sin(vAt.y * 43. - vAt.x * 13.) + sin(vAt.z * 41. + vAt.y * 19.) * sin(vAt.x * 23. + 5.));
  for (int i = 0; i < uDents; i++) {
    vec4 a = texelFetch(tHurt, ivec2(i, 0), 0);
    float j = floor(a.w / ${JOINT}.);
    if (abs(j - vFeel.w) > .5) continue;
    float r = a.w - j * ${JOINT}.;
    vec3 d = vAt - a.xyz;
    float q = dot(d, d) / (r * r);
    if (q > 6.) continue;
    float l = sqrt(q);
    vec4 shape = vec4(exp(-q * 2.2), (.12 + .3 * n) * smoothstep(1.7, .3, l), smoothstep(-.15, .4, 1. - l / .55 + (n - .5) * 1.5) * .95, exp(-q * .8) * .75);
    gHurt = max(gHurt, texelFetch(tHurt, ivec2(i, 1), 0) * shape);
  }
}
{
  bool painted = vFeel.y < .5;
  vec3 raw = painted ? vec3(.40, .385, .375) : diffuseColor.rgb * .7;
  vec3 scraped = mix(raw, vec3(.55, .49, .50), painted ? .35 : .2);
  diffuseColor.rgb = mix(diffuseColor.rgb, scraped, gHurt.g * (painted ? .52 : .75));
  diffuseColor.rgb = mix(diffuseColor.rgb, raw, gHurt.b * (painted ? 1. : .55)) * (1. - .75 * gHurt.a);
}`,
  roughnessmap_fragment: `
float roughnessFactor = clamp(vFeel.x + gHurt.g * .2 + gHurt.a * .3 + gHurt.b * .06, .05, 1.);`,
  metalnessmap_fragment: `
float metalnessFactor = mix(vFeel.y, 1., vFeel.y < .5 ? gHurt.b : 0.);`,
  normal_fragment_maps: `
#include <normal_fragment_maps>
if (gHurt.r > .01) {
  vec3 X = dFdx(vViewPosition), Y = dFdy(vViewPosition), a = cross(Y, normal), b = cross(normal, X);
  float k = dot(X, a), h = gHurt.r * .056;
  normal = normalize(abs(k) * normal - sign(k) * (dFdx(h) * a + dFdy(h) * b));
}`,
  clearcoat_normal_fragment_maps: `
clearcoatNormal = normal;`,
  lights_physical_fragment: `
#include <lights_physical_fragment>
material.clearcoat = vPaint.a * (1. - vFeel.y) * (1. - max(gHurt.b, gHurt.g * .8));`,
  aomap_fragment: `
float open = clamp(vFeel.z * 1.04, 0., 1.);
open = mix(pow(open, 1.2), mix(open, 1., .35), vFeel.y);
reflectedLight.indirectDiffuse *= mix(open, 1., .04);
reflectedLight.indirectSpecular *= mix(open, 1., mix(.05, .55, vFeel.y));
reflectedLight.directDiffuse *= mix(open, 1., .72);
reflectedLight.directSpecular *= mix(open, 1., .6);
clearcoatSpecularIndirect *= mix(open, 1., .05);`,
  emissivemap_fragment: `
#include <emissivemap_fragment>
totalEmissiveRadiance += vGlow + uFlash * vec3(1., .55, .7);`,
};

/** One program for the whole crew. The corners read the baked sheet of openness, the pixels only what the corners hand them, and the few blows on their own joint. */
export function farPaint({ maps, paint, damage }, skin, dents) {
  const nothing = { value: null };
  const zero = { value: 0 };
  const m = new T.MeshPhysicalMaterial({
    roughness: 1,
    metalness: 1,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    specularIntensity: 0.45,
    shadowSide: T.BackSide,
  });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      tOpen: maps ? { value: maps.sky } : nothing,
      uBlur: { value: maps ? max(0, log2((maps.sky.image?.width ?? SHEET) / SHEET)) : 0 },
      uFlash: paint?.shared.uFlash ?? zero,
      tSkin: { value: skin },
      tHurt: dents ? { value: dents.texture } : nothing,
      uDents: dents?.number ?? zero,
      tOld: { value: damage?.texture ?? null },
      uOld: dents?.old ?? zero,
    });
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <begin_vertex>', VERTEX);
    shader.fragmentShader = PIXEL_HEAD + shader.fragmentShader;
    for (const [chunk, code] of Object.entries(PIXEL))
      shader.fragmentShader = shader.fragmentShader.replace(`#include <${chunk}>`, code);
  };
  m.customProgramCacheKey = () => 'bully-far';
  return m;
}
