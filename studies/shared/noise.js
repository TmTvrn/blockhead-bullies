// Noise in space for shaders: h31, n3 (0 to 1), fbm, and scratch (thin broken lines).
export const NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.53+n3(p*2.03+7.1)*.27+n3(p*4.1+3.7)*.13+n3(p*8.3+1.3)*.07;}
// Thin lines in one of several directions, broken up along their length.
float scratch(vec3 p,float k){float c=0.;for(int i=0;i<3;i++){float a=float(i)*1.9+.4;vec3 d=vec3(cos(a),sin(a*1.7)*.6,sin(a));
  float u=dot(p,d)*k+n3(p*.9+float(i)*9.)*1.6,j=floor(u),e=abs(fract(u)-.5);
  c=max(c,(1.-smoothstep(.0,.045,e))*step(.62,n3(vec3(j*3.1,dot(p,d.zxy)*1.3,float(i)*5.))));}return c;}
`;
