// Metal: old cast brass, spring steel, screws. One program. Look-ups: 2 mix, 1 wood (the lines of the tool), 1 wear; twice that on round shapes.
import { make, num, rgb } from './base.js';
const body = `
uniform vec3 uDeep,uLight,uBright;uniform vec4 uCast,uShine;uniform vec3 uKind;
void body(){
  vec4 c=lumps_(vec2(.7),vec2(0.));vec3 soft=slope;vec4 s=lumps_(vec2(3.7,3.1)*uKind.z,vec2(.3));vec3 sand=slope;
  vec4 w=two(tWear,vec2(1.4,1.23),vec2(.13,.4),NONE),l=vec4(.5);slope=vec3(0.);if(near>0.)l=mix(l,two(tWood,vec2(.9,3.1),vec2(0.),WOOD),near);
  // Hands polish what stands out; the hollows keep their brown.
  rim=smoothstep(uKind.x<.9?.42:.35,1.,rim);float line=(l.r-.5)*uCast.y,held=sat(rim*1.2+(c.b-.5)*uKind.y+(w.b-.5)*uKind.y*.6+uCast.z-hollow*.6),grit=((w.b-.5)*.6+(s.b-.5)*.3)*uCast.x;
  col=mix(uDeep,uLight,held);col=mix(col,uBright,sat(rim*1.3+(w.b-.5)*.5-.25)*.85);col*=1.+line*.5+grit*.4;
  float smear=w.g*smoothstep(.4,.6,c.a),nick=w.r+w.a*.8;col=mix(col,uBright,w.r*.35);col*=1.-w.a*.25*uCast.x;
  rough=mix(uShine.x,uShine.y,held)+line*.22+grit*.22+smear*.10+nick*.08;metal=uKind.x*(1.-(1.-held)*uShine.z);col*=1.-hollow*.35;
  bump=sand*uCast.w*(1.-.65*smoothstep(.002,.008,px))+soft*.004+slope*uShine.w;open=mix(.75,1.,held);
}`;
// cast: sand, tool lines, how much is polished, relief · shine: roughness in hollows and where held, dullness of the hollows, relief of the lines
// kind: how metallic (cast brass is half dull, so that it glows in the sun instead of mirroring the dark), patches of polish, how fine the sand
const LOOK = {
  brass: {
    deep: '#d0984f',
    light: '#f8c673',
    bright: '#ffeab4',
    cast: [0.25, 0.1, 0.62, 0.0024],
    shine: [0.36, 0.27, 0.15, 0.00001],
    kind: [0.62, 0.18, 3.1],
  },
  spring: {
    deep: '#7c6552',
    light: '#c2a78a',
    bright: '#f6e6d0',
    cast: [0.05, 0.35, 0.6, 0.0002],
    shine: [0.27, 0.19, 0.05, 0.00002],
    kind: [0.95, 0.3, 1],
  },
  steel: {
    deep: '#8f8b8c',
    light: '#c4c0c0',
    bright: '#ffffff',
    cast: [0.08, 0.4, 0.6, 0.0002],
    shine: [0.32, 0.22, 0.05, 0.00003],
    kind: [0.95, 0.3, 1],
  },
};
export const METAL = Object.fromEntries(
  Object.entries(LOOK).map(([name, l]) => [
    name,
    (s) =>
      make(
        name,
        { metalness: 1, clearcoat: 0 },
        {
          family: 'metal',
          body,
          uses: ['mix', 'wood', 'wear'],
          uniforms: {
            uDeep: rgb(l.deep),
            uLight: rgb(l.light),
            uBright: rgb(l.bright),
            uCast: num(...l.cast),
            uShine: num(...l.shine),
            uKind: num(...l.kind),
          },
        },
        s,
      ),
  ]),
);
