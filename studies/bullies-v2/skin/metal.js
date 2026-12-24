// The bare half: steel, chrome screws, brass. First version by the lead; owner: paint.
export const METAL = `
Skin metals(Skin k,vec3 p,vec3 n,vec3 q,vec3 axis,float kind,float node,float seed,Scars s,float rim,float tuck,float up,float cloud,float fine,float grit,float low){
  k.metal=1.;k.col=kind<4.5?vec3(.50,.485,.47):kind<5.5?vec3(.60,.59,.575):vec3(.60,.38,.13);k.col*=.85+.3*cloud;k.rough=(kind<4.5?.36:.26)+.1*(fine-.5);
  float grime=smoothstep(.4,.8,tuck+.3*(fine-.5))*uWear;k.col=mix(k.col,vec3(.07,.05,.04),grime*.6);k.rough+=grime*.25;k.metal-=grime*.3;return k;}`;
export const LIVE = { head: '', paint: '', bump: '', light: '' };
