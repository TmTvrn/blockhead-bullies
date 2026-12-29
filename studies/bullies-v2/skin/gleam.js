// Shut or open: the metal round a mount goes dull and dark, or gleams, with a glint that runs over it. Light and movement, no colour of its own. Only for the bare metal program; crew/kit/open.js turns it.
//   uMount[i] = middle in the world, radius in metres (0 = nothing here)       uGleam[i] = open 0..1, where the glint is (-1..1 across, beyond = none), flash 0..1, w of the first: is it in use at all
import * as T from 'three';
export const SLOTS = 4;
export const gleam = () => ({
  uMount: { value: Array.from({ length: SLOTS }, () => new T.Vector4(0, 0, 0, 0)) },
  uGleam: { value: Array.from({ length: SLOTS }, () => new T.Vector4(0, 9, 0, 0)) },
});
export const GLEAM = {
  head: `uniform vec4 uMount[${SLOTS}],uGleam[${SLOTS}];float gLit=0.,gGlint=0.;`,
  // After the paint and the blows, before the light.
  paint: `if(uGleam[0].w>0.)for(int i=0;i<${SLOTS};i++){float R=uMount[i].w;if(R<=0.)continue;
      vec3 d=(-vViewPosition-(viewMatrix*vec4(uMount[i].xyz,1.)).xyz)/R;float near=1.-smoothstep(1.,1.12,length(d));if(near<=0.)continue;
      vec4 g=uGleam[i];float shut=near*(1.-g.x),lit=near*g.x;
      // Shut: a brown skin that mirrors nothing. Open: rubbed bright.
      c0.rgb*=mix(1.,.20,shut);gOrm.g=mix(gOrm.g,.82,shut);gBrush*=1.-shut;
      c0.rgb=mix(c0.rgb,min(c0.rgb*1.5+.10,vec3(1.)),lit);gOrm.g=mix(gOrm.g,min(gOrm.g,.24),lit);
      float at=(d.x*.9+d.y*.45)-g.y*1.5,glint=exp(-at*at*26.)*near;gLit=max(gLit,lit*.42+g.z*near*1.6);gGlint=max(gGlint,glint*g.x);}`,
  glow: `totalEmissiveRadiance+=c0.rgb*gLit+(c0.rgb*.5+.5)*gGlint*1.5;`,
};
