// The materials of the goo room. Owner: the director. Modellers only name them; nobody else edits this file.
//   violet  thick glossy purple plastic: collars, flanges, valve wheel      lilac  pale smoky plastic, a little see-through: melted lip, rims
//   floor   the dark, polished purple floor plates                          clear  clear plastic: tanks, tubes, domes (give it real thickness)
//   slime   glowing lime green slime                                        foam   porous orange foam
//   steel   screws, axles, bands        black  rubber and dark metal        dark   holes and slots
//   lamp    cool white light            amber  warm warning light           cream  off-white hard plastic
import * as T from 'three';
const NOISE = `
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.5+vn(p*2.03+7.)*.25+vn(p*4.1+3.)*.15+vn(p*8.3)*.1;}`;
// color, roughness, metal, lacquer, bump, and what a worn edge turns into
const LOOK = {
  violet: { color: '#5c2a92', rough: 0.34, coat: 0.7, bump: 0.0015, edge: '#b48ad6' }, lilac: { color: '#a98fbd', rough: 0.2, coat: 1, bump: 0.002, edge: '#eadcf4', clear: 0.72 },
  floor: { color: '#55446a', rough: 0.3, coat: 0.9, bump: 0.0012, edge: '#a996bd' }, clear: { color: '#cfd6ea', rough: 0.08, coat: 1, bump: 0.0006, edge: '#ffffff', clear: 0.16 },
  slime: { color: '#6fd400', rough: 0.12, coat: 1, bump: 0.004, edge: '#c8ff3a', glow: '#4fa800', k: 0.55 }, foam: { color: '#f08a35', rough: 0.72, coat: 0.25, bump: 0.012, edge: '#ffb878', pores: 1 },
  steel: { color: '#b9b6b8', rough: 0.32, metal: 1, bump: 0.0006, edge: '#ffffff' }, black: { color: '#17141b', rough: 0.45, coat: 0.3, bump: 0.001, edge: '#5a5460' }, dark: { color: '#060508', rough: 0.8, bump: 0, edge: '#060508' },
  lamp: { color: '#dfe9ff', rough: 0.3, bump: 0, edge: '#ffffff', glow: '#cfe0ff', k: 2.2 }, amber: { color: '#ffa52a', rough: 0.25, coat: 1, bump: 0, edge: '#ffd890', glow: '#ff8a10', k: 1.4 }, cream: { color: '#d9d2c4', rough: 0.4, coat: 0.6, bump: 0.001, edge: '#ffffff' },
};
export const KINDS = Object.keys(LOOK);
export function materials() {
  const all = {};
  for (const [kind, l] of Object.entries(LOOK)) {
    const m = new T.MeshPhysicalMaterial({ color: l.color, roughness: l.rough, metalness: l.metal ?? 0, clearcoat: l.coat ?? 0, clearcoatRoughness: 0.08, emissive: l.glow ?? '#000', emissiveIntensity: l.k ?? 0 });
    if (l.clear) Object.assign(m, { transparent: true, opacity: l.clear, side: kind === 'clear' ? T.DoubleSide : T.FrontSide, depthWrite: kind !== 'clear' });
    m.name = kind; m.onBeforeCompile = (s) => {
      s.uniforms.uEdge = { value: new T.Color(l.edge) };
      s.vertexShader = 'attribute float edge;varying float vEdge;varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge=edge;vAt=position;');
      s.fragmentShader = `varying float vEdge;varying vec3 vAt;uniform vec3 uEdge;float gH;${NOISE}\n` + s.fragmentShader
        .replace('#include <map_fragment>', `float cloud=fb(vAt*1.7),fine=fb(vAt*11.),worn=smoothstep(.62,.95,vEdge*(.45+.8*fine));gH=(fb(vAt*6.)-.5)+(vn(vAt*70.)-.5)*.12;
          ${l.pores ? 'float pore=smoothstep(.30,.16,vn(vAt*17.))*.8+smoothstep(.28,.14,vn(vAt*41.+9.))*.6;gH-=pore*.5;diffuseColor.rgb*=1.-pore*.42;' : ''}
          diffuseColor.rgb*=.86+.28*cloud;diffuseColor.rgb=mix(diffuseColor.rgb,uEdge,worn*${kind === 'slime' ? '.25' : '.6'});
          ${l.clear ? 'float rimmed=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.2);diffuseColor.a=mix(diffuseColor.a,.92,rimmed*.8+worn*.3);' : ''}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness*(.75+.5*fine)+smoothstep(.55,.7,cloud)*.08,.04,1.);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          {vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(gH)*r1+dFdy(gH)*r2)*${(l.bump * 4).toFixed(5)};normal=normalize(abs(det)*normal-g);}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${kind === 'slime' ? 'totalEmissiveRadiance*=.45+1.1*cloud;totalEmissiveRadiance+=vec3(.30,.55,.02)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.5);' : ''}`);
    };
    m.customProgramCacheKey = () => 'goo-room-' + kind; all[kind] = m;
  }
  return all;
}
