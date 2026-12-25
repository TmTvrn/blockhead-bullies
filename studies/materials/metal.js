// Metal: old cast brass, spring steel, screws. One program. Look-ups: 2 mix, 1 wood (the lines of the tool), 1 wear; twice that on round shapes.
import { make, num, rgb } from './base.js';
const body = `
uniform vec3 uDeep,uLight,uBright;uniform vec4 uCast,uShine;
void body(){
  vec4 c=lumps_(vec2(.7),vec2(0.));vec3 soft=slope;vec4 s=lumps_(vec2(3.7,3.1),vec2(.3));vec3 sand=slope;
  vec4 w=two(tWear,vec2(1.4,1.23),vec2(.13,.4),NONE),l=vec4(.5);slope=vec3(0.);if(near>0.)l=mix(l,two(tWood,vec2(.9,3.1),vec2(0.),WOOD),near);
  // Hands polish what stands out; the hollows keep their brown.
  rim=smoothstep(.35,1.,rim);float line=(l.r-.5)*uCast.y,held=sat(rim*1.2+(c.b-.5)*.55+(w.b-.5)*.35+uCast.z-hollow*.6),grit=((w.b-.5)*.6+(s.b-.5)*.3)*uCast.x;
  col=mix(uDeep,uLight,held);col=mix(col,uBright,sat(rim*1.1+(w.b-.5)*.8-.25)*.8);col*=1.+line*.5+grit*.4;
  float smear=w.g*smoothstep(.4,.6,c.a),nick=w.r+w.a*.8;col=mix(col,uBright,w.r*.35);col*=1.-w.a*.25*uCast.x;
  rough=mix(uShine.x,uShine.y,held)+line*.22+grit*.22+smear*.10+nick*.08;metal=1.-(1.-held)*uShine.z;
  bump=sand*uCast.w+soft*.004+slope*uShine.w;open=mix(.75,1.,held);
}`;
// cast: sand, tool lines, how much is polished, relief · shine: roughness in hollows and where held, dullness of the hollows, relief of the lines
const LOOK = {
  brass: { deep: '#a87436', light: '#dcaa5a', bright: '#ffe6ae', cast: [0.8, 0.12, 0.45, 0.0022], shine: [0.44, 0.34, 0.25, 0.00001] },
  spring: { deep: '#7c6552', light: '#b7a48f', bright: '#f2e8da', cast: [0.05, 0.35, 0.6, 0.0002], shine: [0.27, 0.19, 0.05, 0.00002] },
  steel: { deep: '#8f8b8c', light: '#c4c0c0', bright: '#ffffff', cast: [0.08, 0.4, 0.6, 0.0002], shine: [0.38, 0.26, 0.05, 0.00003] },
};
export const METAL = Object.fromEntries(Object.entries(LOOK).map(([name, l]) => [name, (s) => make(name, { metalness: 1, clearcoat: 0 }, { family: 'metal', body, uses: ['mix', 'wood', 'wear'],
  uniforms: { uDeep: rgb(l.deep), uLight: rgb(l.light), uBright: rgb(l.bright), uCast: num(...l.cast), uShine: num(...l.shine) } }, s)]));
