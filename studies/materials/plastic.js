// Plastic: glossy, smoky, clear, and the polished floor. One recipe, compiled as solid, as clear (sees through) and with the floor's drag lines.
// Look-ups: 2 flow (one of them below the skin), 1 wear, floor also 1 wood for the drag lines; twice that on round shapes.
import * as T from 'three';
import { make, num, rgb } from './base.js';
const body = `
#ifdef MIRROR
uniform sampler2D tMirror;uniform vec3 uMirror;uniform vec2 uScreen;
#endif
uniform vec3 uDeep,uLight,uEdge,uThrough,uLip;uniform vec4 uGloss,uHaze,uUse;
float wipe=0.;
void body(){
  vec3 into=refract(-e,n,.68);into/=max(.35,-dot(into,n));into-=n*dot(into,n);
  vec4 c=flow_(vec2(.6),vec2(0.),vec3(0.));vec3 soft=slope;
  vec4 d=flow_(vec2(.41,.47),(c.ba-.5)*.25,into*uHaze.x);
  #ifdef LOW
  vec4 w=vec4(0.,0.,.5,0.);
  #else
  vec4 w=vec4(0.,0.,.5,0.);if(near>0.||rim>.05){w=two(tWear,vec2(.77,.69),vec2(.13,.4),NONE);w.rg*=near;}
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
  col*=1.-hollow*.35;rough+=hollow*.25;coat*=1.-hollow*.6;
  bump=soft*uGloss.w;skin=soft*uGloss.w*.7;
  #ifdef DRAG
  // Years of wiping: long soft lines that only the gloss knows.
  vec4 l=two(tWood,vec2(.11,.7),(c.ba-.5)*.06,WOOD);float drag=((l.r-.5)*.6+(l.b-.5))*(1.-smoothstep(.01,.05,px));wipe=drag;rough+=drag*.2;coatRough+=max(drag+.05,0.)*.30;col*=1.+drag*.07;bump+=slope*.00005;skin+=slope*.00002;
  #endif
  #ifdef CLEAR
  // Clear plastic shows itself at its edges, where one looks through a lot of it.
  float rimmed=side*side*side*.55+smoothstep(.55,.9,side)*.45;alpha=mix(uHaze.w,.95,rimmed)+rim*.35+(hand*.05+nick*.25+worn*.2)+wisp*.12;col=mix(col,uEdge,rimmed*.9+rim*.5);
  #ifdef LIP
  // The bank's lip gathers the light of sky and water in its rounded head, so it stays clear and bright in the shade.
  float head=smoothstep(.1,.6,vEdge);alpha=mix(uHaze.w,.8,rimmed)+head*.45+wisp*.2;col=mix(col,uEdge,sat(rimmed*.8+head*.6));glow+=uLip*(.15+rimmed*.45+head*.45+wisp*.25);
  #endif
  #endif
  // Light of the slime from below, soaked up by the plastic.
  float low=1.-smoothstep(uUse.w-.42,uUse.w+.04,vPlace.y);glow+=uThrough*low*(.30+.9*side+wisp+.5*smoothstep(.5,.7,d.b));col=mix(col,col*vec3(.45,.9,.08),low*.85);
}`;
// gloss: roughness, lacquer, its roughness, lumps · haze: depth of the clouds, their contrast, wisps, opacity (clear kinds) · use: worn edge, scratches, fingers, height of the slime's light
const LOOK = {
  violet: {
    deep: '#3b1746',
    light: '#6d3380',
    edge: '#b27ad2',
    gloss: [0.3, 1, 0.05, 0.005],
    haze: [0.03, 0.4, 0.05, 1],
    use: [0.4, 0.04, 0.16, -99],
  },
  floor: {
    deep: '#30263a',
    light: '#584862',
    edge: '#a48cb4',
    gloss: [0.24, 1, 0.07, 0.004],
    haze: [0.16, 0.5, 0.14, 1],
    use: [0.2, 0.05, 0.2, -99],
    defines: { DRAG: '' },
  },
  lilac: {
    deep: '#4a2f58',
    light: '#80608a',
    edge: '#f3dcff',
    gloss: [0.16, 1, 0.05, 0.016],
    haze: [0.2, 0.7, 0.25, 0.78],
    use: [0.7, 0.05, 0.14, 0.02],
    through: '#8fd400',
    see: { transparent: true },
  },
  clear: {
    deep: '#8f86b8',
    light: '#b9b2dc',
    edge: '#f1ecff',
    gloss: [0.06, 1, 0.035, 0.004],
    haze: [0.05, 0.4, 0.06, 0.07],
    use: [0.6, 0.08, 0.1, -99],
    see: { transparent: true, depthWrite: false, side: T.DoubleSide },
  },
  rim: {
    deep: '#a9d3e4',
    light: '#dff3fa',
    edge: '#ffffff',
    gloss: [0.1, 1, 0.12, 0.006],
    haze: [0.05, 0.4, 0.1, 0.16],
    use: [0.7, 0.06, 0.1, -99],
    lip: '#8fd6f0',
    see: { transparent: true, depthWrite: false },
  },
  black: {
    deep: '#0d0b10',
    light: '#211d26',
    edge: '#6a6370',
    gloss: [0.42, 0.65, 0.16, 0.005],
    haze: [0, 0.5, 0, 1],
    use: [0.35, 0.05, 0.25, -99],
  },
  cream: {
    deep: '#bdb3a0',
    light: '#e2dbcb',
    edge: '#fffaf0',
    gloss: [0.34, 0.8, 0.09, 0.005],
    haze: [0.01, 0.35, 0.05, 1],
    use: [0.4, 0.04, 0.2, -99],
  },
};
// The blurred mirror in the polish. It reaches further down than up, as reflections on a brushed plate do, and takes the place of the painted sky.
const MIRROR = `
  #ifdef MIRROR
  {float flat_=smoothstep(.80,.97,inverseTransformDirection(normal,viewMatrix).y)*uMirror.x*(1.-smoothstep(.10,.25,abs(vPlace.y-uMirror.y)));
  if(flat_>0.){vec2 q=gl_FragCoord.xy/uScreen;q.x=1.-q.x;q+=vec2(-1.,1.)*(normal-vTurn*n).xy*.10;float blur=clamp(1.1+wipe*2.2+(coatRough-.07)*7.,.4,4.3);vec3 m=vec3(0.);
    m=(textureLod(tMirror,q+vec2(0.,.013),blur).rgb+textureLod(tMirror,q-vec2(0.,.013),blur).rgb)*.5;
    float lit=dot(m,vec3(.3,.6,.1));m=max(mix(vec3(lit),m,1.5),0.)*(.22+1.15*smoothstep(.02,.24,lit));float f=mix(.55,1.15,pow(1.-ndv,2.))*(1.-rim*.5)*(1.-wipe*.35);reflectedLight.indirectSpecular*=1.-flat_*.85;clearcoatSpecularIndirect*=1.-flat_*.9;totalEmissiveRadiance+=m*f*flat_*vec3(1.,.87,.96);}}
  #endif`;
// The melted lip is wetter than anything else in the room.
// A highlight on clear plastic is as bright as on solid plastic, however little there is behind it.
const SHINE =
  '{vec3 h=clearcoatSpecularIndirect+clearcoatSpecularDirect+reflectedLight.directSpecular;diffuseColor.a=clamp(diffuseColor.a+smoothstep(.22,1.1,max(h.r,max(h.g,h.b)))*.8,0.,1.);}';
const WET = 'clearcoatSpecularIndirect*=1.9;clearcoatSpecularDirect*=1.6;';
export const PLASTIC = Object.fromEntries(
  Object.entries(LOOK).map(([name, l]) => [
    name,
    (s) =>
      make(
        name,
        l.see ?? {},
        {
          family: 'plastic',
          body,
          after: name === 'lilac' ? WET : l.see ? SHINE : MIRROR,
          before:
            name === 'floor' && s.mirror
              ? (renderer, scene, camera) => s.mirror.draw(renderer, scene, camera, s.floors)
              : undefined,
          defines: {
            ...l.defines,
            ...(name === 'floor' && s.mirror ? { MIRROR: '' } : {}),
            ...(l.see ? { CLEAR: '' } : {}),
            ...(l.lip ? { LIP: '' } : {}),
          },
          uses: l.defines ? ['flow', 'wood', 'wear'] : ['flow', 'wear'],
          uniforms: {
            ...(name === 'floor' ? s.mirror?.uniforms : {}),
            uDeep: rgb(l.deep),
            uLight: rgb(l.light),
            uEdge: rgb(l.edge),
            uThrough: rgb(l.through ?? '#000'),
            uLip: rgb(l.lip ?? '#000'),
            uGloss: num(...l.gloss),
            uHaze: num(...l.haze),
            uUse: num(...l.use),
          },
        },
        s,
      ),
  ]),
);
