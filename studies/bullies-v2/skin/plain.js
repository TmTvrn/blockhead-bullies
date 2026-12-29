// What a bully wears until his own paint is ready: each part in the one color of its kind (attribute `kind`, see fields.js), with the gloss he has from afar. No sheet, nothing to wait for.
//   const { shell, metal, shared } = makePlain()     `shared` = the numbers his real paint takes over (makeMaterials(..., shared)): flash, gleam, fineness
import * as T from 'three';
import { GLEAM, gleam } from './gleam.js';
import { KINDS } from './fields.js';
// Color, roughness, metal, lacquer. The far bodies of crew/far/paint.js use it too: the clean middle of the baked paint.
export const LOOK = {
  red: ['#b8302a', 0.52, 0, 0.62],
  blue: ['#394f94', 0.52, 0, 0.62],
  yellow: ['#ecab22', 0.5, 0, 0.62],
  black: ['#262322', 0.74, 0, 0.1],
  steel: ['#9f9c9a', 0.44, 1, 0],
  chrome: ['#c8c5c2', 0.27, 0.96, 0],
  brass: ['#ac8d5d', 0.44, 0.98, 0],
  ink: ['#19181a', 0.55, 0, 0.25],
  dark: ['#0d0b10', 0.75, 0, 0],
};
const list = KINDS.map((k) => LOOK[k] ?? LOOK.black),
  tones = list.map(([c]) => new T.Color(c)),
  feels = list.map(([, r, m, c]) => new T.Vector3(r, m, c));
export function makePlain() {
  const shared = { uFlash: { value: 0 }, uFine: { value: 2 }, uShow: { value: 0 }, uHurt: { value: 0 }, ...gleam() };
  const make = (metal) => {
    const m = new T.MeshPhysicalMaterial({
      roughness: 1,
      metalness: 1,
      clearcoat: metal ? 0 : 1,
      clearcoatRoughness: 0.12,
      specularIntensity: metal ? 1 : 0.45,
    });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, {
        uTone: { value: tones },
        uFeel: { value: feels },
        uFlash: shared.uFlash,
        uMount: shared.uMount,
        uGleam: shared.uGleam,
      });
      s.vertexShader = (
        `uniform vec3 uTone[${KINDS.length}],uFeel[${KINDS.length}];attribute float kind;varying vec3 vTone,vFeel;\n` +
        s.vertexShader
      ).replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n{int k=int(kind+.1);vTone=uTone[k];vFeel=uFeel[k];}',
      );
      s.fragmentShader =
        `uniform float uFlash;varying vec3 vTone,vFeel;vec4 c0,gOrm;float gBrush=0.;${metal ? GLEAM.head : ''}\n` +
        s.fragmentShader
          .replace(
            '#include <map_fragment>',
            `c0=vec4(vTone,1.);gOrm=vec4(0.,vFeel.x,vFeel.y,1.);${metal ? GLEAM.paint : ''}\ndiffuseColor.rgb*=c0.rgb;`,
          )
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gOrm.g;')
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gOrm.b;')
          .replace(
            '#include <lights_physical_fragment>',
            `#include <lights_physical_fragment>${metal ? '' : '\nmaterial.clearcoat=vFeel.z;'}`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>\n${metal ? GLEAM.glow : ''}\ntotalEmissiveRadiance+=uFlash*vec3(1.,.55,.7);`,
          );
    };
    m.customProgramCacheKey = () => `bully2plain${metal}`;
    return m;
  };
  return { shell: make(false), metal: make(true), shared };
}
