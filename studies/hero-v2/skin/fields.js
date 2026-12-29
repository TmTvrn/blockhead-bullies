// What every spot of him is made of, as formulas of its place on the toy. Nothing here is a picture:
// ask at any size and it is sharp. `Skin skin()` gives colour, height, roughness, metal, lacquer and
// the direction of brushing. bake.js asks once per texel while the page loads.
import { SURFACE } from '../../shared/bake/surface.js';
import { SOFT } from './soft.js';
import { METAL } from './metal.js';
export const KINDS = ['vinyl', 'white', 'enamel', 'band', 'rubber', 'steel', 'chrome', 'wire', 'socket', 'dark'];
export const NODES = ['body', 'head', 'bootL', 'bootR', 'handL', 'handR', 'coil'];
export const FIELDS = `
${SURFACE}
${SOFT}
${METAL}
Skin skin(vec3 p,vec3 n,float kind,float node,float edge,float open,vec3 axis){
  Skin k;k.coat=0.;k.coatRough=.1;k.brush=0.;k.metal=0.;k.high=0.;k.worn=0.;
  float seed=node*13.;vec3 q=p+seed;
  Scars s=scars(p,n,node);s.cut*=uWear;s.lip*=uWear;s.scrape*=uWear;s.dent*=uWear;s.chip*=uWear;s.print*=uWear;s.smear*=uWear;
  float up=n.y,rim=max(edge,0.),tuck=max(1.-open,0.)*(kind>.5&&kind<1.5?.12:1.);
  float cloud=fbm(q*1.3),fine=fbm(q*9.),grit=noise(q*120.),low=fbm(q*4.);
  // Handling: greasy clouds, and very fine swirls that only show inside a highlight.
  float grease=.6*smoothstep(.50,.76,fbm(q*2.6+3.))*uWear,swirl=(hairs(q,9.,.016,1.)*.7+hairs(q,21.,.02,2.)*.5)*uWear;
  float dirt=smoothstep(.30,.80,tuck+.25*(fine-.5))*uWear,dust=smoothstep(.35,1.,up)*smoothstep(.45,.70,fbm(q*5.+8.))*uWear;
  if(kind>4.5&&kind<7.5)k=metals(k,p,n,q,axis,kind,node,seed,s,rim,tuck,up,cloud,fine,grit,low);
  else if(kind<8.5){k=softs(k,p,n,q,axis,kind,node,seed,s,rim,tuck,up,cloud,fine,grit,low,grease,dust,dirt);}
  else{k.col=vec3(.004,.0035,.005);k.rough=.75;}
  // What settles on everything.
  k.col=mix(k.col,mix(k.col*.45,vec3(.050,.038,.036),.35),dirt*(k.metal>.5?.25:.55));k.rough+=dirt*.20;k.coat*=1.-dirt*.5;
  k.col=mix(k.col,vec3(.27,.245,.24),dust*.055);k.rough+=dust*.10;k.coatRough+=dust*.10;
  k.rough+=grease*.045+s.print*.13+swirl*.10;k.coatRough+=grease*.07+s.print*.26+swirl*.16+s.scrape*.25;
  k.high-=s.dent*.034+swirl*.00035;
  k.rough=clamp(k.rough,.06,1.);k.coatRough=clamp(k.coatRough,.03,1.);k.metal=clamp(k.metal,0.,1.);k.coat=clamp(k.coat,0.,1.);return k;}
`;
