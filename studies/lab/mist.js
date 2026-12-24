import { LIGHT, withShade } from './light.js';
// Cool haze, thickest far away, with a pale beam from above. Every material of the lab ends with mist().
const HAZE = `varying vec3 vWorld;
vec3 haze(vec3 c){vec3 d=vWorld-cameraPosition;float far=length(d);
float f=1.-exp(-pow(far*.0315,3.2));
// Pale where the great lamp stands at the back, dark at the sides and under the roof.
float lit=exp(-pow(length((vWorld.xz-vec2(1.5,-34.))*vec2(1.,.6))/15.,2.))*mix(1.7,.42,smoothstep(.5,14.,vWorld.y));
vec3 a=mix(vec3(.054,.058,.080),vec3(.138,.172,.255),lit);
return mix(c,a,min(f,.94));}
`;
export function mist(s) {
  s.vertexShader =
    'varying vec3 vWorld;\n' +
    s.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      {vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      vWorld=(modelMatrix*q).xyz;}`,
    );
  s.fragmentShader = HAZE + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=haze(outgoingLight);\n#include <opaque_fragment>').replace('#include <fog_fragment>', '');
}
// For the characters: lacquered metal. Their light is worked out here from the lamp, the windows and the slime (light.js);
// the usual lights only lend their shadow.
export function thin(s) {
  mist(s);
  withShade(s);
  s.fragmentShader = LIGHT + s.fragmentShader.replace(
    'outgoingLight=haze(outgoingLight);',
    `{vec3 al=diffuseColor.rgb,ve=normalize(cameraPosition-vWorld),nf=normalize(inverseTransformDirection(normal,viewMatrix));
    float edge_=smoothstep(.45,.95,vKind.x),metal_=smoothstep(.3,.7,vKind.y),glow_=min(1.,vKind.w*4.),top=max(al.r,max(al.g,al.b));
    float dark_=smoothstep(.004,.05,top),blue_=step(al.r*2.,al.b)*step(al.g*2.,al.b),red_=step(al.g*4.,al.r),gold=step(al.b*4.,al.g);
    // No face is quite flat: it bends a little, so that light runs over it.
    vec3 nw=normalize(nf+vec3(sin(vAt.y*1.9+vAt.z*1.3+1.),sin(vAt.x*1.7+vAt.z*2.1),sin(vAt.x*1.3-vAt.y*1.6+2.))*.055+(vec3(a.g,b.g,a.r)-.5)*.05);
    float nv=clamp(dot(nw,ve),0.,1.),sky=.5+.5*nw.y,lime=limeOn(vWorld,nw),lamp=lampOn(vWorld,nw),open=mix(.42,1.,gShade);
    float key=max(0.,dot(nw,normalize(vec3(-.30,.52,.80)))*.78+.22);
    vec3 lit=mix(vec3(.07,.06,.10),vec3(.24,.24,.36),sky)*open+vec3(1.02,.95,.95)*mix(key*key,pow(key,3.2)*1.12,1.-gold*.4)*open*mix(1.,.90,gold)+vec3(.62,.74,1.15)*lamp*.95*open;
    vec3 hue=al/max(top,1e-3),c=al*lit*mix(1.,.30,min(1.,lime))+al*vec3(.20,.85,.04)*lime*1.1+vec3(.16,.26,.005)*lime*mix(.24,.055,red_)*dark_;
    // The lacquer over it.
    vec3 r=reflect(-ve,nw),h=hallAt(r,.1);float f=.065+.30*pow(1.-nv,4.),scuff=smoothstep(.25,.75,a.g*.6+b.g*.4+(b.r-.3)*.5);
    h=h/(1.+.25*dot(h,vec3(.33)));c+=h*f*mix(vec3(1.),hue,.55*dark_)*mix(.45,1.2,scuff)*mix(1.,.6,gold)*mix(.6,1.,gShade);
    // Soft sheen in the middle of a face, violet on blue and rose on red.
    float sheen=pow(max(0.,dot(r,normalize(vec3(-.25,.72,.55)))),5.);
    c+=(vec3(.22,.20,.52)*blue_+vec3(.34,.10,.08)*red_+vec3(.05,.04,.0)*gold)*sheen*open*(.9+1.3*scuff);
    {float patch_=smoothstep(.50,.80,.5+.5*sin(dot(vAt,vec3(1.1,.8,-.9))*1.6+r.x*6.+a.g*2.));
    c+=(vec3(.10,.085,.24)*blue_+vec3(.16,.03,.06)*red_+vec3(.06,.05,.02)*gold)*patch_*smoothstep(-.3,.6,nw.y)*open*(.5+.8*scuff);}
    // Bevels: narrow, bright, broken here and there.
    vec3 warm=mix(vec3(.80,.74,1.15),vec3(1.,.72,.72),red_);warm=mix(warm,vec3(1.,.88,.50),gold);
    float lum=min(1.6,dot(h,vec3(.3,.45,.25))),wear=smoothstep(.15,.75,a.r*.5+b.b*.5+.18*sin(vAt.x*3.1+vAt.y*4.3));
    c+=warm*edge_*(.05+.62*lum*wear+.40*lamp*lamp)*smoothstep(-.55,.25,nw.y)*mix(.35,1.,dark_)*open;
    c+=LIME*edge_*lime*.16*(1.-.85*red_);
    // The great lamp behind: a crisp cool line.
    c+=vec3(.62,.72,1.15)*lampRim(vWorld,nw,ve,3.)*mix(.5,1.,gShade)*mix(.45,1.1,dark_)*mix(.14,1.,edge_);
    // Nicks and hairlines, few.
    float nick=smoothstep(.62,.80,b.r)*smoothstep(.45,.7,a.b+edge_*.35);c=mix(c,vec3(.55,.50,.52)*lit,nick*.35*dark_);
    c=mix(c,al*1.15+c*.25,glow_);
    vec3 steel_=al*(h*.95+vec3(.10,.09,.12))+LIME*lime*.25+vec3(.62,.72,1.15)*lampRim(vWorld,nw,ve,3.)*.5;
    outgoingLight=mix(c,steel_,metal_);}
    {vec3 before=outgoingLight;outgoingLight=mix(before,haze(before),.30);}
    if(diffuseColor.b*4.<diffuseColor.g)outgoingLight.b*=.45;
    if(diffuseColor.g*4.<diffuseColor.r)outgoingLight.b*=.72;`,
  );
  // Strong colors stay strong when they are bright: the usual curve, without its fading toward white.
  s.fragmentShader = s.fragmentShader.replace(
    '#include <tonemapping_fragment>',
    `{vec3 c=gl_FragColor.rgb*toneMappingExposure;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));
    if(p>.76){float q=1.-.0576/(p+.24-.76);c*=q/p;c=mix(c,vec3(q),(1.-1./(.15*(p-q)+1.))*.35);}gl_FragColor.rgb=c;}`,
  );
}
