// Plastic: glossy, smoky, clear, and the polished floor. One recipe, compiled as solid, as clear (sees through) and with the floor's drag lines.
// Look-ups: 2 flow (one of them below the skin), 1 wear, floor also 1 wood for the drag lines; twice that on round shapes.
import * as T from 'three';
import { make, num, rgb } from './base.js';
const body = `
uniform vec3 uDeep,uLight,uEdge,uThrough;uniform vec4 uGloss,uHaze,uUse;
void body(){
  vec3 into=refract(-e,n,.68);into/=max(.35,-dot(into,n));into-=n*dot(into,n);
  vec4 c=two(tFlow,vec2(.6),vec2(0.),FLOW);vec3 soft=slope;
  vec4 d=below(tFlow,vec2(.41,.47),(c.ba-.5)*.25,into*uHaze.x);
  #ifdef LOW
  vec4 w=vec4(0.,0.,.5,0.);
  #else
  vec4 w=two(tWear,vec2(.77,.69),vec2(.13,.4),NONE);
  #endif
  float cloud=(d.b-.5)*uHaze.y+(c.a-.5)*uHaze.y*.5,wisp=smoothstep(.50,.72,d.a)*uHaze.z,side=1.-ndv;
  col=mix(uDeep,uLight,sat(.5+cloud));col=mix(col,uLight*1.12,wisp);
  float hand=w.g*smoothstep(.42,.62,c.a),nick=w.r*(.4+.6*smoothstep(.45,.6,c.b));
  // The bevel: lighter where the color runs thin, with short bright breaks.
  float crest=smoothstep(.55,1.,rim),worn=crest*smoothstep(.55,.75,w.b+(c.b-.5)*.5);
  #ifdef CLEAR
  worn*=.2;
  #endif
  col=mix(col,uEdge,(crest*.4+worn*.45)*uUse.x);col+=nick*uUse.y*uEdge;
  rough=uGloss.x+(c.a-.5)*.14+hand*.14+nick*.12+worn*.2;coat=uGloss.y*(1.-worn*.6);coatRough=uGloss.z+hand*uUse.z+nick*.22+smoothstep(.55,.75,c.b)*.05;
  bump=soft*uGloss.w;skin=soft*uGloss.w*.7;
  #ifdef DRAG
  // Years of wiping: long soft lines that only the gloss knows.
  vec4 l=two(tWood,vec2(.11,.7),(c.ba-.5)*.06,WOOD);float drag=(l.r-.5)*.6+(l.b-.5);rough+=drag*.2;coatRough+=max(drag+.05,0.)*.30;col*=1.+drag*.07;bump+=slope*.00005;skin+=slope*.00002;
  #endif
  #ifdef CLEAR
  // Clear plastic shows itself at its edges, where one looks through a lot of it.
  float rimmed=side*side*(.6+.4*side);alpha=mix(uHaze.w,.95,rimmed)+rim*.35+(hand*.05+nick*.25+worn*.2)+wisp*.12;col=mix(col,uEdge,rimmed*.6+rim*.4);
  #endif
  // Light of the slime from below, soaked up by the plastic.
  float low=1.-smoothstep(uUse.w-.75,uUse.w+.12,vPlace.y);glow=uThrough*low*(.45+.8*side+wisp+.8*smoothstep(.5,.7,d.b));
}`;
// gloss: roughness, lacquer, its roughness, lumps · haze: depth of the clouds, their contrast, wisps, opacity (clear kinds) · use: worn edge, scratches, fingers, height of the slime's light
const LOOK = {
  violet: { deep: '#47205f', light: '#7d479b', edge: '#d3a5ec', gloss: [0.32, 0.9, 0.07, 0.006], haze: [0.03, 0.8, 0.1, 1], use: [0.4, 0.05, 0.22, -99] },
  floor: { deep: '#463a5e', light: '#74628e', edge: '#c6b2d8', gloss: [0.24, 1, 0.07, 0.004], haze: [0.16, 0.42, 0.12, 1], use: [0.6, 0.06, 0.2, -99], defines: { DRAG: '' } },
  lilac: { deep: '#664d7a', light: '#a08ab4', edge: '#f0e2fa', gloss: [0.16, 1, 0.05, 0.014], haze: [0.2, 0.9, 0.25, 0.55], use: [0.7, 0.06, 0.16, 0], through: '#6cae06', see: { transparent: true } },
  clear: { deep: '#b9c2dc', light: '#dbe2f2', edge: '#ffffff', gloss: [0.06, 1, 0.045, 0.002], haze: [0.05, 0.4, 0.1, 0.10], use: [0.6, 0.2, 0.2, -99], see: { transparent: true, depthWrite: false, side: T.DoubleSide } },
  rim: { deep: '#a9d3e4', light: '#dff3fa', edge: '#ffffff', gloss: [0.06, 1, 0.045, 0.006], haze: [0.05, 0.5, 0.15, 0.26], use: [0.7, 0.12, 0.15, -99], see: { transparent: true, depthWrite: false } },
  black: { deep: '#0d0b10', light: '#211d26', edge: '#6a6370', gloss: [0.48, 0.3, 0.25, 0.006], haze: [0, 0.7, 0, 1], use: [0.35, 0.05, 0.25, -99] },
  cream: { deep: '#bdb3a0', light: '#e2dbcb', edge: '#fffaf0', gloss: [0.38, 0.65, 0.12, 0.005], haze: [0.01, 0.6, 0.1, 1], use: [0.4, 0.04, 0.2, -99] },
};
export const PLASTIC = Object.fromEntries(Object.entries(LOOK).map(([name, l]) => [name, (s) => make(name, l.see ?? {}, { family: 'plastic', body, defines: { ...l.defines, ...(l.see ? { CLEAR: '' } : {}) }, uses: l.defines ? ['flow', 'wood', 'wear'] : ['flow', 'wear'],
  uniforms: { uDeep: rgb(l.deep), uLight: rgb(l.light), uEdge: rgb(l.edge), uThrough: rgb(l.through ?? '#000'), uGloss: num(...l.gloss), uHaze: num(...l.haze), uUse: num(...l.use) } }, s)]));
