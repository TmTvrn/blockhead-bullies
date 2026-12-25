// The materials of the goo room. Owner: the director. Modellers only name them; nobody else edits this file.
//   violet  thick glossy purple plastic: collars, flanges, valve wheel      lilac  pale smoky plastic, a little see-through: melted lip, rims
//   floor   the dark, polished purple floor plates                          clear  clear plastic: tanks, tubes, domes (give it real thickness)
//   slime   glowing lime green slime                                        foam   porous orange foam
//   steel   screws, axles, bands        black  rubber and dark metal        dark   holes and slots
//   wall    dusty blue-gray plastic for the far hall, takes the mist
//   lamp    cool white light            amber  warm warning light           cream  off-white hard plastic
import * as T from 'three';
const NOISE = `
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.5+vn(p*2.03+7.)*.25+vn(p*4.1+3.)*.15+vn(p*8.3)*.1;}`;
// color, roughness, metal, lacquer, bump, and what a worn edge turns into
const LOOK = {
  violet: { color: '#5a2a86', rough: 0.34, coat: 0.7, bump: 0.012, edge: '#b48ad6' }, lilac: { color: '#a98fbd', rough: 0.2, coat: 1, bump: 0.02, edge: '#eadcf4', clear: 0.62 },
  floor: { color: '#55446a', rough: 0.3, coat: 0.9, bump: 0.008, edge: '#a996bd' }, clear: { color: '#cfd6ea', rough: 0.08, coat: 1, bump: 0.004, edge: '#ffffff', clear: 0.16 },
  slime: { color: '#4fae00', rough: 0.14, coat: 1, bump: 0.05, edge: '#c8ff3a', glow: '#4c9a00', k: 0.42 }, foam: { color: '#ee7a22', rough: 0.55, coat: 0.45, bump: 0.05, edge: '#ffb878', pores: 1 },
  wall: { color: '#4a4f68', rough: 0.6, coat: 0.2, bump: 0.02, edge: '#7c84a4' },
  steel: { color: '#b9b6b8', rough: 0.32, metal: 1, bump: 0.004, edge: '#ffffff' }, black: { color: '#17141b', rough: 0.45, coat: 0.3, bump: 0.008, edge: '#5a5460' }, dark: { color: '#060508', rough: 0.8, bump: 0, edge: '#060508' },
  lamp: { color: '#dfe9ff', rough: 0.3, bump: 0, edge: '#ffffff', glow: '#cfe0ff', k: 2.2 }, amber: { color: '#ffa52a', rough: 0.25, coat: 1, bump: 0, edge: '#ffd890', glow: '#ff8a10', k: 1.4 }, cream: { color: '#d9d2c4', rough: 0.4, coat: 0.6, bump: 0.006, edge: '#ffffff' },
};
export const KINDS = Object.keys(LOOK);
export function materials() {
  const all = {};
  for (const [kind, l] of Object.entries(LOOK)) {
    const m = new T.MeshPhysicalMaterial({ color: l.color, roughness: l.rough, metalness: l.metal ?? 0, clearcoat: l.coat ?? 0, clearcoatRoughness: 0.08, emissive: l.glow ?? '#000', emissiveIntensity: l.k ?? 0 });
    if (l.clear) Object.assign(m, { transparent: true, opacity: l.clear, side: kind === 'clear' ? T.DoubleSide : T.FrontSide, depthWrite: kind !== 'clear' });
    m.name = kind; m.onBeforeCompile = (s) => {
      s.uniforms.uEdge = { value: new T.Color(l.edge) };
      s.vertexShader = 'attribute float edge;varying float vEdge;varying vec3 vAt;varying float vHigh;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge=edge;vAt=position;vHigh=(modelMatrix*vec4(position,1.)).y;');
      s.fragmentShader = `varying float vEdge;varying vec3 vAt;varying float vHigh;uniform vec3 uEdge;uniform mat3 normalMatrix;${NOISE}
        float pit(vec3 p){${l.pores ? 'return smoothstep(.36,.14,vn(p*9.))*.8+smoothstep(.30,.12,vn(p*23.+9.))*.45;' : 'return 0.;'}}
        float relief(vec3 p){return fb(p*${kind === 'slime' ? '3.' : '6.'})-pit(p)*.5;}\n` + s.fragmentShader
        .replace('#include <map_fragment>', `float cloud=fb(vAt*1.7),fine=fb(vAt*11.),worn=smoothstep(.80,.98,vEdge*(.62+.6*fine));
${l.pores ? 'diffuseColor.rgb*=1.-pit(vAt)*.38;' : ''}
          diffuseColor.rgb*=.86+.28*cloud;diffuseColor.rgb=mix(diffuseColor.rgb,uEdge,worn*${kind === 'slime' ? '.25' : kind === 'violet' ? '.35' : '.6'});
          ${l.clear ? 'float rimmed=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.2);diffuseColor.a=mix(diffuseColor.a,.92,rimmed*.8+worn*.3);' : ''}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness*(.75+.5*fine)+smoothstep(.55,.7,cloud)*.08,.04,1.);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          {float h=relief(vAt),e=.012;vec3 g=vec3(relief(vAt+vec3(e,0,0))-h,relief(vAt+vec3(0,e,0))-h,relief(vAt+vec3(0,0,e))-h)/e;float px=length(fwidth(vAt));
          g=normalMatrix*g*${l.bump.toFixed(4)}*smoothstep(.05,.008,px);normal=normalize(normal-(g-normal*dot(g,normal)));}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${kind === 'slime' ? 'float thin=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.),vein=smoothstep(.45,.75,fb(vAt*2.3+4.));totalEmissiveRadiance*=.25+1.3*cloud*cloud;totalEmissiveRadiance+=vec3(.42,.55,.0)*thin*.55+vec3(.35,.5,.01)*vein*.45;' : ''}
          ${kind === 'lilac' ? 'totalEmissiveRadiance+=vec3(.16,.34,.01)*smoothstep(.02,-.75,vHigh);' : ''}`);
    };
    m.customProgramCacheKey = () => 'goo-room-' + kind; all[kind] = m;
  }
  return all;
}
