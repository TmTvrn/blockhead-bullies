// The lacquer of the bullies in the valley: strong color with a little brush in it, cream chips strung along the edges,
// hardly anything on the faces. All noise, no pictures. Takes the dents of a fist like the coat in bullies.js.
import * as T from 'three';
import { NOISE } from '../common/pbr.js';

export function toyPaint(mist, { dents, hit = { value: 0 }, size = 1, line = 1 } = {}) {
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, envMapIntensity: 0.6, specularIntensity: 0.22, clearcoat: 0.05, clearcoatRoughness: 0.3 });
  dents ??= Array.from({ length: 8 }, () => new T.Vector4());
  m.userData = { dents, hit };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDents: { value: dents }, uHit: hit, uSize: { value: size }, uLine: { value: line } });
    s.vertexShader = 'attribute vec4 kind;varying vec4 vKind;varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vKind=kind;');
    s.fragmentShader = (`varying vec4 vKind;varying vec3 vAt;uniform vec4 uDents[8];uniform float uHit,uSize,uLine;float gRough,gMetal,gDeep;vec3 gGlow;${NOISE}\n` + s.fragmentShader)
      .replace(
        '#include <color_fragment>',
        `vec3 p=vAt*uSize;float edge=max(vKind.x,0.),painted=1.-smoothstep(.3,.7,vKind.y),px=length(fwidth(p)),show=1.-smoothstep(.02,.08,px);
        float big=fbm(p*1.1+3.),mid=n3(p*4.5),fine=mix(.5,n3(p*15.),show),tiny=mix(.5,n3(p*42.),show),brush=mix(.5,n3(vec3(p.x*6.+p.z*5.,p.y*28.,2.)),show);
        // Chips: the line of an edge, broken into dashes, with a bite here and there.
        float worn=edge*1.05+(mid-.5)*.95+(fine-.5)*.62+(tiny-.5)*.2-.95;
        float speck=smoothstep(.885,.93,n3(p*17.+40.)+(tiny-.5)*.1)*smoothstep(.42,.6,fbm(p*1.3+9.));
        gDeep=0.;
        for(int i=0;i<8;i++){vec4 d=uDents[i];if(d.w<=0.)continue;float r=length(vAt-d.xyz)/d.w;
          worn=max(worn,(1.-smoothstep(.75,1.15,r+(mid-.5)*.5))*.5-.22+(fine-.5)*.5);
          gDeep-=d.w*.55*pow(max(0.,1.-r*r*.7),2.);}
        float aa=fwidth(worn)+.02,bare=clamp(max(smoothstep(-aa,aa,worn)*uLine,speck*.8),0.,1.)*painted,under=smoothstep(-.16,-.04,worn)*(1.-bare)*painted;
        vec3 col=vColor.rgb*(.80+.40*big)*(.92+.16*brush)*(.96+.08*tiny);
        col=mix(col,col*.55,under*.35);
        vec3 raw=mix(vec3(.78,.66,.55),vec3(.46,.30,.20),smoothstep(.50,.78,fbm(p*3.+5.)))*(.85+.3*fine);
        col=mix(col,raw,bare);
        float brown=(1.-painted)*smoothstep(.55,.78,fbm(p*4.+2.));col=mix(col,col*vec3(.50,.36,.25),brown*.7);
        gMetal=mix(vKind.y,.15,bare)*(1.-brown*.2);gRough=mix(vKind.z+(brush-.5)*.16,.5,bare)+brown*.2;
        gGlow=vColor.rgb*vKind.w;col=mix(col,vec3(1.),uHit*.4);gDeep-=bare*.006+(brush-.5)*.0014;
        diffuseColor.rgb=col;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough,.08,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace(
        '#include <normal_fragment_maps>',
        `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 g=sign(det)*(dFdx(gDeep)*r1+dFdy(gDeep)*r2);normal=normalize(abs(det)*normal-g);}`,
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlow;');
    mist(s);
  };
  m.customProgramCacheKey = () => 'valley-toy';
  return m;
}
