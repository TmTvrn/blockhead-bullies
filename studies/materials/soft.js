// The quiet ones: foam with pores (2 foam, 1 mix), and what needs next to nothing (1 mix): holes, lamps, the far wall, clouds, misty hills.
import { make, num, rgb } from './base.js';
const foam = `
uniform vec3 uDeep,uLight,uPit,uThin;
void body(){
  vec4 c=lumps_(vec2(.4),vec2(0.));vec3 soft=slope;
  vec4 a=two(tFoam,vec2(1.15),(c.ba-.5)*.1,FOAM);vec3 pores=slope;
  #ifdef LOW
  vec4 b=vec4(.5,.5,0.,.5);vec3 fine=vec3(0.);
  #else
  vec4 b=vec4(.5,.5,0.,.5);vec3 fine=vec3(0.);if(near>0.){b=mix(b,two(tFoam,vec2(2.63),vec2(.37,.61),FOAM),near);fine=slope*near;}
  #endif
  // Crowds of pores and calm places between them.
  float crowd=smoothstep(.36,.62,c.a),hole=max(a.b*(.5+.5*crowd),b.b*crowd*.55);
  col=mix(uDeep,uLight,sat(.5+(c.b-.5)*.9+(a.a-.5)*.8+(b.a-.5)*.7));col=mix(col,uPit,hole*.55);
  float side=1.-ndv;col=mix(col,uThin,side*side*.35);glow=uPit*(.05+.10*side)*(1.-hole*.6);
  // A wet skin that breaks its highlight into sparks.
  bump=pores*.055*(.5+.5*crowd)+fine*.028*(.3+.7*crowd)+soft*.02;skin=pores*.055+fine*.075+soft*.04;rough=.55+hole*.2;coat=.75*(1.-hole*.8);coatRough=.12+(b.a-.5)*.25+smoothstep(.5,.7,c.b)*.12;open=1.-hole*.55;
}`;
const plain = `
uniform vec3 uDeep,uLight,uGlow,uMist,uCore;uniform vec4 uSoft;uniform float uFar;
void body(){vec4 c=lumps_(vec2(uSoft.x),vec2(0.));col=mix(uDeep,uLight,sat(.5+(c.b-.5)*1.3+(c.a-.5)*.6));rough=uSoft.y+(c.a-.5)*.12;bump=slope*uSoft.z;
  // Mist gathers low and where one looks along the surface.
  float haze=uSoft.w*sat(.12+.45*pow(1.-ndv,2.)+.75*(1.-smoothstep(-.3,.75,n.y)));float far=uFar*(1.-exp(-length(vViewPosition)*.022));col=mix(col,uMist,max(haze*.8,far));glow=mix(uGlow,uCore,ndv*ndv*ndv)+uMist*(haze*.12+far*.07);}`;
// soft: tiles a metre, roughness, lumps, mist; far: how much of it distance adds; glow: own light at the edge, core: where one looks straight into it
const LOOK = {
  dark: { deep: '#040305', light: '#080709', soft: [0.5, 0.8, 0, 0] },
  lamp: {
    deep: '#8fa4d8',
    light: '#a9bbe6',
    glow: '#a3b8f0',
    k: 0.7,
    core: '#f4f8ff',
    hot: 1.6,
    soft: [0.5, 0.3, 0, 0],
  },
  amber: {
    deep: '#7a2c00',
    light: '#8c3a02',
    glow: '#ff7400',
    k: 0.62,
    core: '#ffcf1e',
    hot: 0.95,
    soft: [0.5, 0.25, 0, 0],
  },
  wall: { deep: '#2c313f', light: '#3a4152', soft: [0.13, 0.8, 0.006, 0] },
  cloud: { deep: '#e6dfe2', light: '#fff9f4', mist: '#f6dcd3', glow: '#6a6468', k: 1, soft: [0.12, 0.95, 0.03, 0.35] },
  hill: { deep: '#7c905e', light: '#a9b57a', mist: '#9db4d2', far: 0.8, glow: '#1a1c18', soft: [0.05, 0.9, 0.02, 0.8] },
};
const color = (hex, k = 1) => {
  const c = rgb(hex);
  c.value.multiplyScalar(k);
  return c;
};
export const SOFT = {
  foam: (s) =>
    make(
      'foam',
      {},
      {
        family: 'foam',
        body: foam,
        uses: ['mix', 'foam'],
        uniforms: { uDeep: rgb('#dc6212'), uLight: rgb('#ff9434'), uPit: rgb('#b04410'), uThin: rgb('#ffb066') },
      },
      s,
    ),
  ...Object.fromEntries(
    Object.entries(LOOK).map(([name, l]) => [
      name,
      (s) =>
        make(
          name,
          { clearcoat: 0 },
          {
            family: 'plain',
            body: plain,
            uses: ['mix'],
            uniforms: {
              uDeep: rgb(l.deep),
              uLight: rgb(l.light),
              uGlow: color(l.glow ?? '#000', l.k),
              uCore: color(l.core ?? l.glow ?? '#000', l.hot ?? l.k),
              uMist: rgb(l.mist ?? '#000'),
              uSoft: num(...l.soft),
              uFar: num(l.far ?? 0),
            },
          },
          s,
        ),
    ]),
  ),
};
