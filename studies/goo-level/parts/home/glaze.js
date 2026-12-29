// The skin of the chute: water runs down over lacquer, arrow lamps sit in the bed and their light runs ahead of him; before a hole they stand close together.
// Needs an attribute aRun on the geometry: metres along the way, metres to the right, metres to the next hole.
export function glaze(T, calm) {
  const u = { uT: { value: 0 }, uFlow: { value: calm ? 0.35 : 1 } };
  const m = new T.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.2,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 0.75,
    emissive: '#ffffff',
  });
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader =
      'attribute vec3 aRun;varying vec3 vRun;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRun=aRun;');
    let f =
      'varying vec3 vRun;uniform float uT,uFlow;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float wet(vec2 q){return vn(vec2(q.x*2.2,q.y*.45-uT*5.*uFlow))*.6+vn(vec2(q.x*5.+3.,q.y*.9-uT*8.*uFlow))*.4;}\n' +
      s.fragmentShader;
    f = f
      .replace(
        '#include <color_fragment>',
        `float o_=vRun.y,ao=abs(o_),bed=1.-smoothstep(2.05,2.65,ao),pxl=fwidth(vRun.x)+1e-4,w0=wet(vec2(o_,vRun.x)),thin=smoothstep(.12,.03,pxl);
vec3 c_=mix(vec3(.075,.02,.14),vec3(.215,.115,.33),bed);c_*=.86+.34*w0*mix(.6,1.,thin);c_=mix(c_,vec3(.50,.34,.64),(smoothstep(.05,.02,abs(ao-2.32)))*.7);
float step_=vRun.z<8.5?2.:6.,q=mod(vRun.x+(vRun.z<8.5?vRun.z:0.),step_)-step_*.5,aw=fwidth(q+ao)+.004;float d_=abs(q+ao*.62)-.17,ar=(1.-smoothstep(-aw,aw,d_))*(1.-smoothstep(.95-aw,.95+aw,ao))*step(1.2,vRun.z);float fr=(1.-smoothstep(-aw,aw,d_-.09))*(1.-smoothstep(1.06-aw,1.06+aw,ao))*step(1.2,vRun.z);
c_=mix(c_,vec3(.05,.02,.09),fr);c_=mix(c_,vec3(.55,.17,.01),ar);float run_=fract(uT*.9*uFlow-vRun.x/36.),pulse=exp(-(1.-run_)*6.)*1.3+.45;if(vRun.z<8.5)pulse=.5+1.2*step(.5,fract(uT*2.4*uFlow));
diffuseColor.rgb=c_;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(.16,.42,w0*thin);',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n{vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition);float a_=dFdx(w0),b_=dFdy(w0);vec3 r1=cross(Y,normal),r2=cross(normal,X);float det=dot(X,r1);vec3 g_=sign(det)*(a_*r1+b_*r2);normal=normalize(abs(det)*normal+g_*.055*thin*(1.-ar));}',
      )
      .replace(
        '#include <clearcoat_normal_fragment_begin>',
        '#include <clearcoat_normal_fragment_begin>\nclearcoatNormal=normalize(mix(clearcoatNormal,normal,.7));',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance=vec3(1.,.25,.01)*ar*pulse*1.5+vec3(.30,.13,.02)*exp(-max(d_,0.)*3.)*bed*pulse*step(1.2,vRun.z)*.9;',
      )
      .replace(
        '#include <lights_fragment_end>',
        '#include <lights_fragment_end>\n{float k_=max(clearcoatSpecularIndirect.r,max(clearcoatSpecularIndirect.g,clearcoatSpecularIndirect.b));clearcoatSpecularIndirect/=1.+k_*1.1;}',
      );
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'chute-glaze';
  return m;
}
