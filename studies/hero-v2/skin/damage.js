// Damage that stays. One small picture for the whole toy: r dents, g scrapes, b chips, a soot.
import { makeBlows } from '../../shared/blows.js';
const STAMP = {
  usual: { r: 0.2, chip: 0.8 },
  varyings: 'varying vec3 p;',
  vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=vec4(uv*2.-1.,0.,1.);}',
  stamp: `void main(){vec3 d=p-at;float l=length(d);if(l>r*3.)discard;float run=dot(d,along);vec3 o=d-along*run;float n=noise(p*30.+seed),f=noise(p*85.+seed);
          float dent=exp(-l*l/(r*r)*2.2)*(.9+.2*n);
          float chip=smoothstep(.05,.22,1.-l/(r*.55)+(n-.5)*1.5+(f-.5)*.6)*.95;
          float line=noise(vec3(o.x*150.+seed,o.y*150.,o.z*150.)+along*run*5.);float scrape=smoothstep(.58,.82,line)*smoothstep(r*.75,r*.2,length(o))*smoothstep(r*1.9,r*.5,abs(run));
          gl_FragColor=vec4(dent,scrape,chip,exp(-l*l/(r*r)*.8)*(.5+.5*n))*power;}`,
};
export const makeDamage = (renderer, toys, joints, size = 1024, lean = false) =>
  makeBlows(renderer, toys, joints, { size, lean, ...STAMP });
