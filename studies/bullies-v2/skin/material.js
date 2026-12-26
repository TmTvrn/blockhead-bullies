// The two materials that wear the baked maps: `shell` with clear lacquer for plastic and paint, `metal` with
// brushed highlights. Both read the same few pictures. Only fresh damage is worked out live.
import * as T from 'three';
import { KINDS } from './fields.js';
import { LIVE as SOFT } from './enamel.js';
import { LIVE as METAL } from './metal.js';
import { TEARS } from './damage.js';
import { GLEAM, gleam } from './gleam.js'; // shut or open: the metal round a mount
// All bullies share four programs (paint, metal, each also welded). three.js throws a program away with the last material that uses it; these are kept, so the next bully need not build them again.
const kept = new WeakSet(),
  keep = (renderer) =>
    renderer?.info &&
    setTimeout(() => {
      for (const p of renderer.info.programs ?? [])
        if (/bully2/.test(p.cacheKey) && p.usedTimes > 0 && !kept.has(p)) {
          kept.add(p);
          p.usedTimes++;
        }
    });
// `extra` = { head, glow, uniforms }: GLSL that adds light of its own, like the horn's on the back of his head.
// `kept`: { uFlash, uFine, uShow, uHurt, uMount, uGleam } of what he wore before: the very same objects are used again, so whoever holds one of them goes on turning it.
export function makeMaterials(maps, damage, extra = {}, kept) {
  const whole = maps.whole ?? true; // false: PACKED, see bake.js
  const tears = !!damage?.tears; // the crew's way of being hurt, see damage.js
  const shared = {
    tOrm: { value: maps.orm },
    tSky: { value: maps.sky },
    tBrush: { value: maps.brush },
    uDmg: { value: damage?.texture ?? null },
    uHurt: { value: 0 },
    uTexel: { value: maps.texels / maps.size },
    uFlash: { value: 0 },
    uShow: { value: 0 },
    ...gleam(),
    tRelief: { value: maps.relief },
    uFine: { value: 2 },
  };
  if (kept) for (const k of ['uFlash', 'uFine', 'uShow', 'uHurt', 'uMount', 'uGleam']) if (kept[k]) shared[k] = kept[k];
  // Nothing about blows is asked until the first one lands.
  if (damage) {
    const { hit, clear } = damage;
    damage.hit = (...a) => {
      shared.uHurt.value = 1;
      hit.apply(damage, a);
    };
    damage.clear = () => {
      shared.uHurt.value = 0;
      clear();
    };
  }
  const make = (metal, glove) => {
    const live = metal ? METAL : SOFT;
    const m = new T.MeshPhysicalMaterial({
      map: maps.color,
      normalMap: maps.normal,
      roughness: 1,
      metalness: 1,
      vertexColors: !!glove,
      ...(metal
        ? { anisotropy: 1 }
        : {
            clearcoat: 1,
            clearcoatRoughness: 0.1,
            specularIntensity: 0.45,
          }) /* under lacquer the color itself hardly mirrors: that keeps it deep */,
    });
    Object.assign(m.userData, metal ? {} : extra);
    m.onBeforeCompile = (s, renderer) => {
      keep(renderer);
      Object.assign(s.uniforms, shared, m.userData.uniforms);
      s.vertexShader = (
        'uniform sampler2D uDmg;uniform float uHurt;attribute float node;attribute vec3 axisdir;varying vec3 vAxis;varying float vNode;varying vec3 vAt;varying vec3 vOut;\n' +
        (glove ? '#define GLOVE\nvarying vec4 vFist;\n' : '') +
        s.vertexShader
      )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\nvAt=position;vOut=normal;vNode=node;vAxis=normalMatrix*axisdir;
        `,
        )
        .replace(
          '#include <displacementmap_vertex>',
          '#include <displacementmap_vertex>\nif(uHurt>0.)transformed-=objectNormal*textureLod(uDmg,uv,2.).r*.05;',
        );
      s.fragmentShader =
        `${glove ? '#define GLOVE\nvarying vec4 vFist;\n' : ''}varying vec3 vAxis;uniform mat3 normalMatrix;uniform int uShow;uniform sampler2D tRelief;uniform sampler2D tOrm,tSky,tBrush,uDmg;uniform float uHurt,uTexel,uFlash,uFine;varying float vNode;varying vec3 vAt;varying vec3 vOut;vec4 gOrm,gSky,gHurt=vec4(0.),gNor;float gCoat,gDull,gBrush;vec3 gBent;
        #define WORN ${whole ? 'texture2D(tRelief,vMapUv).b' : '(gNor.a*.57-.3001)'}
        ${m.userData.head ?? ''}
${tears ? TEARS.head : ''}${metal ? GLEAM.head : ''}${live.head}\n` +
        s.fragmentShader
          .replace(
            '#include <map_fragment>',
            `gOrm=texture2D(tOrm,vMapUv);gSky=texture2D(tSky,vMapUv);vec4 c0=texture2D(map,vMapUv);gCoat=c0.a;gNor=texture2D(normalMap,vMapUv);${whole ? 'gDull=gNor.a;' : 'gDull=gNor.b;gBrush=gNor.a;{vec2 q=gNor.xy*2.-1.;gNor.b=sqrt(max(0.,1.-dot(q,q)))*.5+.5;}gSky=vec4(gSky.rgb*2.-1.,gOrm.a);'}if(uHurt>0.)gHurt=texture2D(uDmg,vMapUv);${metal && whole ? 'gBrush=texture2D(tBrush,vMapUv).b;' : ''}
          ${m.userData.cut ?? ''}
          float what=gOrm.r*${KINDS.length - 1}.;bool painted=what<3.5;
          if(uFine>.5){${live.paint}
          }
          ${
            tears
              ? `if(uHurt>0.){${metal ? TEARS.metal : TEARS.paint}}`
              : `if(uHurt>0.){vec3 raw=painted?vec3(.40,.385,.375):c0.rgb*.7;float line=painted?gHurt.g*.7:gHurt.g;
            c0.rgb=mix(c0.rgb,mix(raw,vec3(.55,.49,.50),painted?.35:.2),line*.75);c0.rgb=mix(c0.rgb,raw,gHurt.b*(painted?1.:.55));c0.rgb*=1.-.75*gHurt.a;
            gOrm.b=mix(gOrm.b,painted?1.:gOrm.b,gHurt.b);gOrm.g=clamp(gOrm.g+line*.22+gHurt.a*.3+gHurt.b*(painted?.05:.12),0.,1.);gCoat*=1.-max(gHurt.b,line*.8);}`
          }
          ${metal ? GLEAM.paint : ''}diffuseColor.rgb*=c0.rgb;`,
          )
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gOrm.g;')
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gOrm.b;')
          .replace(
            '#include <normal_fragment_maps>',
            `vec3 mapN=gNor.xyz*2.-1.;
          if(uHurt>0.){vec2 e=vec2(1./float(textureSize(uDmg,0).x),0.);
            #define HIGH(o) ${tears ? 'hurtHigh(texture2D(uDmg,vMapUv+o))' : 'dot(texture2D(uDmg,vMapUv+o).rgb,vec3(-.13,-.006,-.007))'}
            vec2 g=vec2(HIGH(e.xy)-HIGH(-e.xy),HIGH(e.yx)-HIGH(-e.yx))/(2.*e.x)*uTexel;mapN=normalize(mapN-vec3(g*uHurt,0.));}
          normal=normalize(tbn*mapN);
          ${
            metal
              ? live.bump
              : `vec3 baked=normal;if(uFine>.5){${live.bump}
          }`
          }`,
          )
          // The lacquer lies over the relief and evens it out; the live grain shows through it by half.
          .replace(
            '#include <clearcoat_normal_fragment_maps>',
            metal ? '' : 'clearcoatNormal=normalize(tbn*vec3(mapN.xy*.7,mapN.z)+(normal-baked)*.5);',
          )
          .replace(
            '#include <lights_physical_fragment>',
            `#include <lights_physical_fragment>
          ${
            metal
              ? `{float k=gBrush*(1.-gHurt.g*.6)*smoothstep(.2,.6,length(vAxis));vec3 along=normalize(vAxis-normal*dot(normal,vAxis)+1e-5);material.anisotropy=k;material.anisotropyB=along;material.anisotropyT=cross(along,normal);material.alphaT=mix(pow2(material.roughness),1.,pow2(k));}`
              : 'material.clearcoat=gCoat;material.clearcoatRoughness=clamp(gDull+gHurt.g*.3' +
                (tears ? '' : '+gHurt.a*.4') +
                ',.03,1.);'
          }`,
          )
          // Corners get no light of the surroundings, and mirror nothing that is hidden behind another part.
          .replace(
            '#include <aomap_fragment>',
            `float open=clamp(gSky.a*1.04,0.,1.);open=${metal ? 'mix(open,1.,.35)' : glove ? 'max(open,.80)' : 'pow(open,1.2)'};gBent=normalize(normalMatrix*(gSky.rgb+vOut*1e-3));
          vec3 mirror=reflect(-geometryViewDir,normal);float seen=clamp(smoothstep(-.35-open*.6,.55-open*.55,dot(mirror,gBent))*mix(.25,1.,open)+open*open*.35,0.,1.);
          ${glove ? 'seen=mix(seen,1.,.65)*smoothstep(-.1,.8,vColor.g);' : ''}reflectedLight.indirectDiffuse*=mix(open,1.,.04)+vec3(.10,.03,.05)*open*(1.-open)*diffuseColor.rgb;reflectedLight.indirectSpecular*=mix(seen,1.,${metal ? '.55' : '.05'});reflectedLight.directDiffuse*=mix(open,1.,.72);reflectedLight.directSpecular*=mix(open,1.,.6);
          ${metal ? '' : 'clearcoatSpecularIndirect*=mix(seen,1.,.05);'}`,
          )
          .replace(
            '#include <lights_fragment_end>',
            `#include <lights_fragment_end>
          ${live.light}`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
          ${m.userData.glow ?? ''}
          ${metal ? GLEAM.glow : ''}totalEmissiveRadiance+=uFlash*vec3(1.,.55,.7);`,
          )
          // The map viewer: each map as it lies on him.
          .replace(
            '#include <dithering_fragment>',
            `#include <dithering_fragment>
          if(uShow>0){vec3 v=vec3(0.),b=${whole ? 'texture2D(tBrush,vMapUv).rgb' : 'vec3(.5,.5,gBrush)'};if(uShow==1)v=sRGBTransferOETF(vec4(c0.rgb,1.)).rgb;else if(uShow==2)v=gNor.rgb;else if(uShow==3)v=vec3(.5+texture2D(tRelief,vMapUv).r*42.);
            else if(uShow==4)v=vec3(gOrm.g);else if(uShow==5)v=vec3(gOrm.b);else if(uShow==6)v=vec3(gCoat);else if(uShow==7)v=vec3(gDull);else if(uShow==8)v=${metal ? 'mix(vec3(.12),vec3(b.xy,.6),b.z)' : 'vec3(.12)'};
            else if(uShow==9)v=vec3(gSky.a);else if(uShow==10)v=normalize(gSky.rgb+1e-4)*.5+.5;else if(uShow==11)v=vec3(.12)+gHurt.rgb;else if(uShow==12)v=.55+.45*cos(6.2832*(gOrm.r*2.3+vec3(0.,.33,.67)));gl_FragColor=vec4(v,1.);}`,
          );
    };
    m.customProgramCacheKey = () =>
      `bully2${metal}${!!glove}${m.userData.key ?? ''}${tears ? 'tears' : ''}${whole ? '' : 'packed'}`;
    return m;
  };
  return { shell: make(false), metal: make(true), shared, make };
}
