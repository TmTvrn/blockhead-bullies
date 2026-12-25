// Wood: raw, lacquered, or painted. One program for plank, rose, gold, meadow, leaf and trunk.
// Look-ups: 1 mix (slow clouds that bend the grain), 2 wood (fibers, broad figure), 1 wear; twice that on round shapes.
import { make, num, rgb } from './base.js';
const body = `
uniform vec3 uDeep,uLight,uWarm,uBare;uniform vec4 uGrain,uPaint,uWear;uniform vec3 uTile;
void body(){
  vec4 c=two(tMix,vec2(.23,.31),vec2(0.),MIX);vec3 soft=slope;vec2 sway=vec2(0.,(c.b-.5)*uTile.z);
  vec4 g=two(tWood,1./uTile.xy,sway,WOOD);vec3 fiber=slope;
  // The same grain, wider and elsewhere, gives the broad figure and hides that the fine one comes round again.
  #ifdef LOW
  vec4 b=vec4(c.a,.5,c.a,0.),w=vec4(0.,0.,.5,0.);
  #else
  vec4 b=two(tWood,vec2(.31,.37)/uTile.xy,sway*1.7+vec2(.37,.21),NONE),w=two(tWear,vec2(.83,.71),vec2(.13,.4),NONE);
  #endif
  float tone=(g.r-.5)*uGrain.x+(b.b-.5)*uGrain.y+(b.r-.5)*uGrain.x*.7+(c.b-.5)*.55,pore=g.a*uGrain.z*(.35+.9*smoothstep(.35,.65,c.a));
  col=mix(uDeep,uLight,sat(.55+tone));col=mix(col,col*uWarm,smoothstep(.42,.72,c.a+(b.b-.5)*.3));col*=1.-pore;
  // Worn through: broken along the bevels, a few flakes elsewhere, always torn along the fibers.
  float torn=(w.b-.5)*1.25+(g.r-.5)*.55+(c.a-.5)*.7,through=max(rim*uWear.x+torn-.62-(1.-smoothstep(0.,.35,rim)),torn-uWear.y),aa=.05+px*6.,worn=smoothstep(-aa,aa,through),lip=smoothstep(-.16,-.02,through)*(1.-worn);
  vec3 bare=uBare*(.86+.34*(g.r-.5)+.2*(b.b-.5))*(1.-pore*.5);col=mix(col*(1.-lip*uWear.z),bare,worn);
  float hand=w.g*smoothstep(.35,.6,c.a),nick=w.r*(1.-worn);col+=nick*uWear.w*(uBare-col);
  bump=fiber*uGrain.w+soft*.004+lift(vec2(0.,worn*(1.-worn)),A_)*.4;skin=fiber*uGrain.w*.35+soft*.005;
  rough=uPaint.x+(.5-g.r)*.16+pore*.2+worn*.16+hand*.10;coat=uPaint.y*(1.-worn*.85)*(1.-pore*.4);coatRough=uPaint.z+hand*.22+nick*.25+(b.r-.5)*.12;open=1.-pore*.3;
  // Low light runs along brushed paint that turns away.
  col*=1.+uPaint.w*pow(1.-ndv,3.)*(.2+1.6*g.r);
}`;
// deep, light: the two tones; warm: what a drifting stain multiplies; bare: wood under the paint
// grain: fibers, figure, pores, relief · paint: roughness, lacquer, its roughness, sheen · wear: bevels, flakes (higher is rarer), lip, scratches · tile: metres along, across, sway
const LOOK = {
  plank: { deep: '#cf9c66', light: '#f0c792', warm: '#fff0dc', bare: '#f0d2a8', grain: [0.6, 0.6, 0.45, 0.0005], paint: [0.40, 0.8, 0.17, 0.1], wear: [0.42, 1.12, 0.35, 0.12], tile: [3.4, 0.62, 0.06], lay: [2, 0, 0] },
  rose: { deep: '#b5785a', light: '#e2a886', warm: '#fff0e2', bare: '#ecc9a8', grain: [0.6, 0.6, 0.5, 0.0005], paint: [0.40, 0.8, 0.17, 0.1], wear: [0.42, 1.12, 0.35, 0.12], tile: [3.4, 0.62, 0.06], lay: [2, 0, 0] },
  gold: { deep: '#c2850c', light: '#f3b920', warm: '#fff0c4', bare: '#e8cba2', grain: [0.55, 0.9, 0.32, 0.0005], paint: [0.42, 0.7, 0.2, 0], wear: [0.80, 0.90, 0.3, 0.25], tile: [2.2, 0.75, 0.05], lay: [1, 0, 1] },
  meadow: { deep: '#5c6a3c', light: '#98a25c', warm: '#fff0b8', bare: '#cfc588', grain: [0.95, 0.5, 0.25, 0.0012], paint: [0.52, 0.45, 0.32, 0.6], wear: [0.3, 1.2, 0.2, 0.18], tile: [2.2, 0.95, 0.16], lay: [1, 0, 0] },
  leaf: { deep: '#34501f', light: '#648a38', warm: '#fff0b8', bare: '#b5ab6c', grain: [0.8, 0.5, 0.45, 0.0010], paint: [0.44, 0.7, 0.2, 0.4], wear: [0.45, 1.0, 0.25, 0.25], tile: [1.5, 0.75, 0.05], lay: [1, 0, 1] },
  trunk: { deep: '#8f5a2c', light: '#cf9455', warm: '#fff0cc', bare: '#dcae76', grain: [0.8, 0.9, 0.6, 0.0009], paint: [0.56, 0.15, 0.4, 0], wear: [0.4, 1.2, 0.1, 0.1], tile: [1.4, 0.5, 0.04], lay: [1, 0, 1] },
};
export const WOOD = Object.fromEntries(Object.entries(LOOK).map(([name, l]) => [name, (s) => make(name, {}, { family: 'wood', body, lay: l.lay, uses: ['mix', 'wood', 'wear'],
  uniforms: { uDeep: rgb(l.deep), uLight: rgb(l.light), uWarm: rgb(l.warm), uBare: rgb(l.bare), uGrain: num(...l.grain), uPaint: num(...l.paint), uWear: num(...l.wear), uTile: num(...l.tile) } }, s)]));
