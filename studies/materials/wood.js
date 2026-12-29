// Wood: raw, lacquered, or painted. One program for plank, rose, gold, meadow, leaf and trunk.
// Look-ups: 1 mix (slow clouds that bend the grain), 2 wood (fibers, broad figure), 1 wear; twice that where a round shape turns the corner.
import { make, num, rgb } from './base.js';
// Low sun on brushed lacquer: a wide sheen towards the light, broken into bright flecks that lie along the grain. The key light comes first; shade stays dull.
const GLINT = `
  #if NUM_DIR_LIGHTS > 0
  {float toward=max(dot(geometryNormal,normalize(directionalLights[0].direction+geometryViewDir)),0.),low=1.-smoothstep(.35,.75,dot(geometryNormal,directionalLights[0].direction)),lit=smoothstep(.05,.3,dot(reflectedLight.directDiffuse,vec3(1.))/max(dot(material.diffuseColor*directionalLights[0].color,vec3(1.)),.02)*3.);
  reflectedLight.directSpecular+=directionalLights[0].color*uGlint.rgb*(uGlint.a*pow(toward,5.)*low*lit*(.06+fleck));}
  #endif`;
const body = `
uniform vec3 uDeep,uLight,uWarm,uBare;uniform vec4 uGrain,uPaint,uWear;uniform vec3 uTile;uniform vec4 uTouch,uGlint;float fleck=0.;
void body(){
  vec4 c=lumps_(vec2(.23,.31),vec2(0.));vec3 soft=slope;vec2 sway=vec2(0.,(c.b-.5)*uTile.z);
  vec4 g=two(tWood,1./uTile.xy,sway,WOOD);vec3 fiber=slope;
  // The same grain, wider and elsewhere, gives the broad figure and hides that the fine one comes round again.
  #ifdef LOW
  vec4 b=vec4(c.a,.5,c.a,0.),w=vec4(0.,0.,.5,0.);
  #else
  vec4 b=ease_(tWood,1024.,vec2(.31,.37)/uTile.xy,sway*1.7+vec2(.37,.21),NONE,vec3(0.)),w=vec4(0.,0.,.5,0.);if(near>0.||rim>.05){w=two(tWear,vec2(.83,.71),vec2(.13,.4),NONE);w.rg*=near;}
  #endif
  float tone=(g.r-.5)*uGrain.x+(b.b-.5)*uGrain.y+(b.r-.5)*uGrain.x*.7+(c.b-.5)*uTouch.x,pore=g.a*uGrain.z*(.35+.9*smoothstep(.35,.65,c.a));
  col=mix(uDeep,uLight,sat(.55+tone));col=mix(col,col*uWarm,smoothstep(.42,.72,c.a+(b.b-.5)*.3)*uTouch.w);col*=1.-pore;
  // Here and there one fiber is rubbed bright.
  col=mix(col,uBare,smoothstep(.62,.92,g.r)*smoothstep(.40,.65,b.r)*uTouch.y);
  // Each repeat across is shifted along the grain, or the flecks would stand in columns.
  if(uGlint.a>.1){vec3 keep=slope;vec4 d=lumps_(vec2(7.3,17.)/uTile.xy,sway+vec2((c.b-c.a)*.7+aA.y*3.7,(b.b-.5)*.05));slope=keep;fleck=smoothstep(.53,.72,d.b+(g.r-.5)*.35)*smoothstep(.40,.62,c.a+(b.b-.5)*.4);}
  // Worn through: broken along the bevels, a few flakes elsewhere, always torn along the fibers.
  float torn=(w.b-.5)*1.25+(g.r-.5)*.55+(c.a-.5)*.7,through=max(rim*uWear.x+torn*1.5-.62-(1.-smoothstep(0.,.35,rim)),torn-uWear.y),aa=.05+px*6.,worn=smoothstep(-aa,aa,through),lip=smoothstep(-.16,-.02,through)*(1.-worn);
  vec3 bare=uBare*(.86+.34*(g.r-.5)+.2*(b.b-.5))*(1.-pore*.5);col=mix(col*(1.-lip*uWear.z),bare,worn);
  float hand=w.g*smoothstep(.35,.6,c.a),nick=w.r*(1.-worn);col+=nick*uWear.w*(uBare-col);
  bump=fiber*uGrain.w+soft*.004+CA*worn*(1.-worn)*.4;skin=fiber*uGrain.w*uTouch.z+soft*.005;
  rough=uPaint.x+(.5-g.r)*.16+pore*.2+worn*.16+hand*.10;coat=uPaint.y*(1.-worn*.85)*(1.-pore*.4);coatRough=uPaint.z+hand*.22+nick*.25+(b.r-.5)*.12;open=1.-pore*.3;
  // Low light runs along brushed paint that turns away.
  col*=1.+uPaint.w*pow(1.-ndv,3.)*(.2+1.6*g.r);
}`;
// deep, light: the two tones; warm: what a drifting stain multiplies; bare: wood under the paint
// grain: fibers, figure, pores, relief · paint: roughness, lacquer, its roughness, sheen · wear: bevels, flakes (higher is rarer), lip, scratches · tile: metres along, across, sway · touch: slow clouds, bright fibers, how much of the grain the lacquer shows, how much stain · glint: color of the flecks in low sun, how strong
const LOOK = {
  plank: {
    deep: '#c39c7a',
    light: '#ebceb0',
    warm: '#ffefe0',
    bare: '#f7e3c6',
    grain: [1.0, 0.7, 0.55, 0.0011],
    paint: [0.4, 0.9, 0.16, 0.1],
    wear: [0.42, 1.12, 0.35, 0.12],
    tile: [4.6, 1.15, 0.07],
    touch: [0.22, 0.25, 0.9, 0.6],
    glint: [1, 0.86, 0.56, 2.2],
    lay: [2, 0, 0],
  },
  rose: {
    deep: '#b5826f',
    light: '#e4b5a1',
    warm: '#ffece2',
    bare: '#f3dac2',
    grain: [1.0, 0.7, 0.55, 0.0011],
    paint: [0.4, 0.9, 0.16, 0.1],
    wear: [0.42, 1.12, 0.35, 0.12],
    tile: [4.6, 1.15, 0.07],
    touch: [0.22, 0.2, 0.9, 0.6],
    glint: [1, 0.88, 0.7, 1.5],
    lay: [2, 0, 0],
  },
  gold: {
    deep: '#c4923a',
    light: '#efc566',
    warm: '#fff0cc',
    bare: '#f3e0c6',
    grain: [1.0, 0.8, 0.7, 0.001],
    paint: [0.46, 0.6, 0.22, 0],
    wear: [1.05, 0.7, 0.3, 0.25],
    tile: [1.7, 0.6, 0.05],
    touch: [0.45, 0.3, 0.6, 0.8],
    glint: [1, 0.88, 0.6, 0.05],
    lay: [1, 0, 1],
  },
  meadow: {
    deep: '#5b643a',
    light: '#868a50',
    warm: '#fff2c4',
    bare: '#cfc685',
    grain: [0.85, 0.3, 0.4, 0.0018],
    paint: [0.56, 0.2, 0.4, 0.1],
    wear: [0.3, 1.2, 0.2, 0.12],
    tile: [1.5, 0.9, 0.05],
    touch: [0.35, 0.55, 0.5, 0.8],
    glint: [1, 0.86, 0.36, 0.16],
    lay: [1, 0, 0],
  },
  leaf: {
    deep: '#48602f',
    light: '#75894a',
    warm: '#fff4c8',
    bare: '#bdb878',
    grain: [0.9, 0.25, 0.5, 0.0018],
    paint: [0.52, 0.42, 0.32, 0.25],
    wear: [0.45, 1.05, 0.25, 0.2],
    tile: [1.3, 0.7, 0.04],
    touch: [0.4, 0.6, 0.6, 1],
    glint: [0.9, 0.9, 0.5, 0.04],
    lay: [1, 0, 1],
  },
  trunk: {
    deep: '#8f5a2c',
    light: '#cf9455',
    warm: '#fff0cc',
    bare: '#dcae76',
    grain: [0.8, 0.9, 0.6, 0.0009],
    paint: [0.56, 0.15, 0.4, 0],
    wear: [0.4, 1.2, 0.1, 0.1],
    tile: [1.4, 0.5, 0.04],
    touch: [0.5, 0.15, 0.4, 1],
    glint: [1, 0.8, 0.5, 0.02],
    lay: [1, 0, 1],
  },
};
export const WOOD = Object.fromEntries(
  Object.entries(LOOK).map(([name, l]) => [
    name,
    (s) =>
      make(
        name,
        {},
        {
          family: 'wood',
          body,
          after: GLINT,
          defines: { WAY: '' },
          lay: l.lay,
          uses: ['mix', 'wood', 'wear'],
          uniforms: {
            uDeep: rgb(l.deep),
            uLight: rgb(l.light),
            uWarm: rgb(l.warm),
            uBare: rgb(l.bare),
            uGrain: num(...l.grain),
            uPaint: num(...l.paint),
            uWear: num(...l.wear),
            uTile: num(...l.tile),
            uTouch: num(...l.touch),
            uGlint: num(...l.glint),
          },
        },
        s,
      ),
  ]),
);
