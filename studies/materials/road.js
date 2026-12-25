// The plastic road with its rails and clips, tires, headlights, far buttes. Owner: the material artist. To recolor a thing change its line in LOOK.
// Look-ups: plastic 2 mix, 1 wood (brushed lines), 1 wear; rubber 1 mix, 1 wear; glass and haze 1 mix.
import { make, num, rgb } from './base.js';
import { DENT } from './cast.js';
const plastic = DENT + `
uniform vec3 uDeep,uLight,uPale,uGlow,uDust;uniform vec4 uGrain,uTile,uGloss,uUse;float thin_=0.;
void body(){
  vec4 c=lumps_(vec2(.33,.41)*uTile.w,vec2(0.));vec3 soft=slope;vec2 sway=vec2(0.,(c.b-.5)*.03);
  vec4 g=two(tWood,1./uTile.xy,sway,WOOD);vec3 fiber=slope;
  vec4 b=lumps_(vec2(.05,1.25)*uTile.z,sway+vec2(.37,.21));
  vec4 w=vec4(0.,0.,.5,0.);
  #ifndef LOW
  if(near>0.||rim>.05){w=two(tWear,vec2(.83,.71)*uTile.w,vec2(.13,.4),NONE);w.rg*=near;}
  #endif
  float far=smoothstep(.0015,.008,px),line=g.r-.5,wide=b.b-.5,used=smoothstep(.40,.64,c.a),road=uUse.w;
  col=mix(uDeep,uLight,sat(.5+line*uGrain.x+(g.b-.5)*uGrain.y+wide*uGrain.z+(c.b-.5)*.35));
  // Years of tires: long pale rubbing, and here and there the dark ghost of a skid.
  float rubbed=sat(smoothstep(.50,.90,b.a+line*.25)+smoothstep(.60,.95,g.r)*smoothstep(.40,.70,b.b)*.9)*road,skid=smoothstep(.56,.84,b.b+line*.18)*used*road;
  col=mix(col,uPale,rubbed*.22);col=mix(col,vec3(.040,.032,.030),skid*.55);
  float crest=smoothstep(.45,1.,rim),worn=crest*smoothstep(.42,.66,w.b+(c.b-.5)*.6),nick=w.r*(.35+.65*used),hand=w.g*used;
  col=mix(col,uPale,sat(crest*.35+worn*.45)*uUse.x);col=mix(col,uPale,nick*uUse.y);
  float cut=rim*.5+(w.b-.5)*1.3+(c.a-.5)*.6,ba=max(.03,fwidth(cut)*.8),bite=smoothstep(.62-ba,.62+ba,cut)*crest;col=mix(col,uPale*.92,bite*.5);
  float dirt=sat(hollow*.8+smoothstep(.48,.98,c.b+(w.b-.5)*.4+wide*.4)*uUse.z*max(n.y,.25));col=mix(col,uDust,dirt*.45);
  rough=uGloss.x+line*.14+(c.a-.5)*.18+hand*.12+worn*.18+skid*.22+dirt*.3;
  coat=uGloss.y*(1.-worn*.5)*(1.-skid*.6)*(1.-dirt*.7);coatRough=uGloss.z+max(0.,line*.16+wide*.22+(c.a-.5)*.14)*uGloss.w+hand*.14+nick*.2+rubbed*.10+dirt*.25+far*.05*road;coat*=mix(1.,.30+.70*smoothstep(.36,.64,b.b+line*.35),road);
  fiber*=uGrain.w*(1.-far*.9);bump=fiber+soft*.004;skin=fiber*.8+soft*.005;if(near>0.){vec3 st=dent(-bite*.0012)*near;bump+=st;skin+=st;}
  thin_=sat(crest*.75+pow(1.-ndv,2.5)*.6)*(1.-dirt*.6);glow+=uGlow*(.10+.90*thin_);open=1.-hollow*.45;
}`;
// Light that enters on the far side comes out warm where the plastic is thin.
const THROUGH = `
  #if NUM_DIR_LIGHTS > 0
  {float back=pow(max(dot(geometryViewDir,-directionalLights[0].direction),0.),2.)+.35*max(-dot(geometryNormal,directionalLights[0].direction),0.);reflectedLight.directDiffuse+=directionalLights[0].color*uGlow*(back*thin_*1.2);}
  #endif`;
const rubber = DENT + `
uniform vec3 uDeep,uLight,uDust;uniform vec4 uUse;
void body(){
  vec4 c=lumps_(vec2(1.9,2.3),vec2(0.));vec3 soft=slope;vec4 w=two(tWear,vec2(2.3,2.1),vec2(.13,.4),NONE);
  float crest=smoothstep(.15,1.,rim),rub=crest*smoothstep(.40,.62,w.b+(c.a-.5)*.7);
  col=mix(uDeep,uLight,sat(.45+(c.b-.5)*.9+(w.b-.5)*.5));col=mix(col,uLight*1.7,rub*.55);
  float dust=sat(hollow*.9+(1.-smoothstep(.0,.25,vEdge))*smoothstep(.34,.95,c.a+(w.b-.5)*.4)*uUse.x+w.g*.18*smoothstep(.45,.65,c.b));
  col=mix(col,uDust*(.75+.5*w.b),dust*uUse.z);col=mix(col,uLight*1.5,w.r*.25);
  rough=uUse.y+(w.b-.5)*.2-(1.-dust)*.10*c.a+dust*.25;bump=soft*.0022+dent((w.b-.5)*.0009)*near;open=1.-hollow*.5;
}`;
const glass = `
uniform vec3 uDeep,uLight,uCore;uniform vec4 uUse;
void body(){
  vec4 c=lumps_(vec2(2.1),vec2(0.));float mid=pow(ndv,2.6)*(1.-vEdge*.55)*(.94+.25*(c.a-.5)),rib=.5+.5*sin((abs(n.x)>.7?p.z:p.x)*uUse.y),fine=1.-smoothstep(.002,.008,px);
  float hot=sat(mid*(.82+.18*rib*fine)+(c.b-.5)*.12);col=uDeep*.5;glow=mix(uDeep,uLight,smoothstep(.25,.85,hot))*uUse.x*.55+uCore*pow(hot,3.)*uUse.x*uUse.z;
  rough=.2;coat=1.;coatRough=.05;skin=slope*.002;open=1.-hollow*.4;
}`;
const haze = `
uniform vec3 uDeep,uLight;
void body(){vec4 c=lumps_(vec2(.05,.07),vec2(0.));col=mix(uDeep,uLight,sat(.45+(c.b-.5)*.7+n.y*.35+vEdge*.12));rough=.85;bump=slope*.02;}`;
// track, rail, clip: pale is the color where it is rubbed, glow the light inside thin plastic.
// grain: fibers, broad figure, long smears, relief · tile: metres along, across; scale of smears, of clouds · gloss: roughness, lacquer, its roughness, how much it varies · use: pale edges, scratches, dust, 1 on the road
// rubber: use: dust in the grooves, roughness, how strong the dust · glass: use: how bright, ribs, how much brighter the middle
const LOOK = {
  track: { deep: '#b23206', light: '#e8601a', pale: '#ff9a55', glow: '#200600', dust: '#a8603a', grain: [0.34, 0.10, 0.75, 0.0004], tile: [4.6, 0.50, 1, 1], gloss: [0.46, 1, 0.09, 1.2], use: [0.6, 0.16, 0.6, 1] },
  rail: { deep: '#cc4208', light: '#f0641a', pale: '#ffb070', glow: '#4a1500', dust: '#8a4726', grain: [0.25, 0.2, 0.2, 0.0002], tile: [2.6, 0.9, 1, 1.7], gloss: [0.30, 1, 0.09, 0.5], use: [0.8, 0.22, 0.5, 0] },
  clip: { deep: '#ea6a0c', light: '#ff8f26', pale: '#ffcf80', glow: '#6a2600', dust: '#8a4726', grain: [0.15, 0.15, 0.15, 0.0001], tile: [2.6, 0.9, 1, 2.1], gloss: [0.24, 1, 0.07, 0.4], use: [0.8, 0.2, 0.4, 0] },
  rubber: { deep: '#121113', light: '#353033', dust: '#b8835f', use: [0.30, 0.62, 0.42, 0] },
  glass: { deep: '#e08a2a', light: '#ffcf6a', core: '#fff0c4', use: [1.6, 420, 2.4, 0] },
  haze: { deep: '#7d6266', light: '#b0907f' },
};
const HOW = {
  plastic: [{}, { family: 'road', body: plastic, after: THROUGH, defines: { WAY: '' }, lay: [2, 0, 0], uses: ['mix', 'wood', 'wear'] }],
  rubber: [{ clearcoat: 0 }, { family: 'rubber', body: rubber }], glass: [{}, { family: 'glass', body: glass, uses: ['mix'] }], haze: [{ clearcoat: 0 }, { family: 'haze', body: haze, uses: ['mix'] }],
};
export const ROAD = Object.fromEntries(Object.entries(LOOK).map(([name, l]) => [name, (s) => { const [params, how] = HOW[name] ?? HOW.plastic; return make(name, params, { ...how, uniforms: Object.fromEntries(Object.entries(l).map(([k, v]) => ['u' + k[0].toUpperCase() + k.slice(1), Array.isArray(v) ? num(...v) : rgb(v)])) }, s); }]));
