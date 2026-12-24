// The painted half: thick enamel on cast metal. First version by the lead; owner: paint.
export const ENAMEL = `
Skin enamels(Skin k,vec3 p,vec3 n,vec3 q,float kind,float node,float seed,Scars s,float rim,float tuck,float up,float cloud,float fine,float grit,float low){
  vec3 a=kind<.5?vec3(.42,.012,.010):kind<1.5?vec3(.012,.040,.235):kind<2.5?vec3(.80,.40,.010):vec3(.014,.013,.015);
  k.col=a*(.86+.28*cloud);k.rough=.42;k.coat=.7;k.coatRough=.10+.1*low;k.high=(noise(q*24.)-.5)*.0016;
  float ragged=rim*.95+.62*(fbm(q*13.)-.5)+.30*(noise(q*60.)-.5),bare=smoothstep(.80,.88,ragged)*uWear,prim=smoothstep(.69,.75,ragged)*uWear;
  k.col=mix(k.col,vec3(.52,.50,.48),prim);k.col=mix(k.col,vec3(.36,.34,.33),bare);k.metal=bare*.6;k.coat*=1.-prim;k.high-=prim*.0024+bare*.0026;k.worn=bare;
  return k;}`;
// Worked out live, per pixel, on top of the sheet. See hero-v2/skin/soft.js for what each hook may change.
export const LIVE = { head: '', paint: '', bump: '', light: '' };
