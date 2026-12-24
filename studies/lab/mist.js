// Cool haze, thickest far away, with a pale beam from above. Every material of the lab ends with mist().
const HAZE = `varying vec3 vWorld;
vec3 haze(vec3 c){vec3 d=vWorld-cameraPosition;float far=length(d);
float f=1.-exp(-pow(far*.0315,3.2));
// Pale where the great lamp stands at the back, dark at the sides and under the roof.
float lit=exp(-pow(length((vWorld.xz-vec2(1.5,-34.))*vec2(1.,.6))/15.,2.))*(1.-.55*smoothstep(5.,19.,vWorld.y));
vec3 a=mix(vec3(.062,.066,.090),vec3(.150,.185,.305),lit);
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
// For the characters: hardly any haze, clean lacquer, a crisp light along every edge and the great lamp's cool rim.
export function thin(s) {
  mist(s);
  s.fragmentShader = s.fragmentShader.replace(
    'outgoingLight=haze(outgoingLight);',
    `{vec3 body=totalDiffuse+totalEmissiveRadiance,shine=max(outgoingLight-body,0.),nw=normalize(inverseTransformDirection(normal,viewMatrix)),ve=normalize(cameraPosition-vWorld);
    float nv=clamp(dot(nw,ve),0.,1.),paint_=1.-smoothstep(.3,.7,vKind.y),edge_=smoothstep(.50,.95,vKind.x),glow_=min(1.,vKind.w*4.);
    // Big flat faces would mirror a lamp all at once and turn milky: they keep a soft satin sheen, the edges the full light.
    float peak=max(shine.r,max(shine.g,shine.b));
    vec3 rr=reflect(-ve,nw);
    // Broad soft streaks, as from tall windows, sliding over the faces.
    float st=.5+.5*sin(dot(vAt,vec3(1.9,.5,1.3))*1.5+rr.x*5.)*sin(dot(vAt,vec3(-.6,1.6,.8))*1.2+rr.y*4.+1.);st=smoothstep(.45,1.,st+(a.g-.5)*.5);
        float dark_=smoothstep(.005,.05,max(body.r,max(body.g,body.b)));
    vec3 satin=shine*(.10/(.10+peak*.9))*(.10+.75*st)*mix(.35,1.,dark_)*mix(vec3(1.),body/max(1e-3,max(body.r,max(body.g,body.b))),(body.b*4.<body.g?1.:.6)*dark_)*.8;
    float low=smoothstep(.05,-.75,nw.y),high=smoothstep(-.2,.9,nw.y);
    body*=mix(1.,.28,low*(1.-glow_))*mix(.80,1.08,high)*(.84+.36*st)*mix(vec3(1.),vec3(1.12,1.22,.4),step(body.b*4.,body.g));
    vec3 edgeLight=(vec3(.62,.64,.80)*smoothstep(-.35,.55,nw.y)*.55+vec3(.05,.07,.01)*low)*edge_;
    float back_=smoothstep(.15,.9,-nw.z+.55*nw.y);
    vec3 rim=vec3(.34,.42,.80)*(pow(1.-nv,2.6)*.75*smoothstep(-.5,.4,nw.y)+back_*.10*(.3+st))*mix(.25,1.,dark_);
    vec3 lac=body*mix(1.,1.16,edge_)+satin+vec3(.30,.34,.72)*dark_*(body.b*4.<body.g?.25:1.)*st*st*.20*high*(1.-glow_)+edgeLight*mix(1.,.7,step(body.g*2.,body.b))*(.30+min(peak,1.)*.9*(.25+st))*mix(.3,1.,dark_)+rim*(1.-glow_)*mix(vec3(1.),body/max(1e-3,max(body.r,max(body.g,body.b))),.75*dark_);
    // Little white nicks and hairlines, few.
    lac+=vec3(.34,.15,.16)*step(body.g*4.,body.r)*dark_*(1.-glow_)*high*st*st*st*smoothstep(.35,.7,a.r+.25*high);
    // Blue plastic is paler where it catches the hall.
    lac+=vec3(.012,.030,.13)*step(body.r*3.,body.b)*step(body.g*2.,body.b)*dark_*(.75+1.1*st)+vec3(.17,.16,.30)*step(body.r*3.,body.b)*step(body.g*2.,body.b)*dark_*st*st*st*smoothstep(.35,.7,a.r+.25*high);lac+=vec3(.05,.004,.004)*step(body.g*4.,body.r)*dark_*(1.-glow_);
    float nick=smoothstep(.62,.80,b.r)*smoothstep(.45,.7,a.b+edge_*.35)*.6;lac=mix(lac,vec3(.55,.50,.52),nick*.55*dark_*(1.-glow_));
    outgoingLight=mix(outgoingLight,lac,paint_);}
    outgoingLight=mix(outgoingLight,haze(outgoingLight),.10);`,
  );
  // Strong colors stay strong when they are bright: the usual curve, without its fading toward white.
  s.fragmentShader = s.fragmentShader.replace(
    '#include <tonemapping_fragment>',
    `{vec3 c=gl_FragColor.rgb*toneMappingExposure;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));
    if(p>.76){float q=1.-.0576/(p+.24-.76);c*=q/p;c=mix(c,vec3(q),(1.-1./(.15*(p-q)+1.))*.35);}gl_FragColor.rgb=c;}`,
  );
}
