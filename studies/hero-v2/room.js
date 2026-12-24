// The gray photo studio. Its light is one HDRI, drawn here by code: a big soft box above him,
// two tall strips that draw long lines on rounded plastic, a low bounce card and dark gaps
// between them, which is what makes black vinyl and steel read as such.
import * as T from 'three';
const BOX = `
  // A soft box seen from the middle: where it hangs (around, up), its half size, its tilt, how soft its border is.
  float box(vec3 d,vec2 at,vec2 half_,float tilt,float soft){
    float a=radians(at.x),b=radians(at.y);vec3 n=vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));float k=dot(d,n);if(k<=0.)return 0.;
    vec3 u=normalize(cross(vec3(0.,1.,0.),n)),v=cross(n,u);vec2 p=vec2(dot(d,u),dot(d,v))/k;float c=cos(tilt),s=sin(tilt);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c);
    vec2 q=abs(p)-half_+.06;float e=length(max(q,0.))+min(max(q.x,q.y),0.)-.06;return smoothstep(soft,-soft,e)*(1.-.35*dot(p/half_,p/half_)*.5);}`;
export const HDRI = {
  // Neutral and clean: how the approved sheet is lit.
  studio: `vec3 c=mix(vec3(.075,.073,.080),vec3(.23,.23,.25),smoothstep(-.5,.9,d.y));
    c+=vec3(1.,.985,.96)*7.5*box(d,vec2(-32.,56.),vec2(.62,.44),.15,.05);
    c+=vec3(.93,.96,1.)*5.5*box(d,vec2(74.,22.),vec2(.13,.95),-.08,.03);
    c+=vec3(1.,.97,.95)*3.2*box(d,vec2(-88.,14.),vec2(.20,.85),.05,.05);
    c+=vec3(1.)*4.*box(d,vec2(172.,42.),vec2(.75,.20),0.,.05);
    c+=vec3(1.,.96,.95)*.75*box(d,vec2(10.,-34.),vec2(.8,.16),0.,.12);`,
  // Low sun, blue sky, warm floor.
  sunset: `vec3 c=mix(vec3(.95,.52,.30),vec3(.20,.30,.62),smoothstep(-.02,.7,d.y));c=mix(c,vec3(.24,.12,.08),smoothstep(.03,-.2,d.y));
    vec3 s=normalize(vec3(-.8,.42,.5));float k=max(dot(d,s),0.);c+=vec3(1.,.52,.22)*pow(k,5.)*1.1+vec3(1.,.78,.5)*smoothstep(.985,.993,k)*60.;
    c+=vec3(.5,.62,1.)*2.4*box(d,vec2(150.,40.),vec2(.8,.3),0.,.2);`,
  // Dark arcade: colored tubes, for seeing every edge.
  neon: `vec3 c=vec3(.018,.016,.030);
    c+=vec3(1.,.08,.42)*9.*box(d,vec2(-78.,12.),vec2(.10,1.1),.12,.02);c+=vec3(.10,.55,1.)*8.*box(d,vec2(82.,18.),vec2(.10,1.1),-.12,.02);
    c+=vec3(.95,.92,1.)*3.4*box(d,vec2(-20.,62.),vec2(.7,.16),.3,.03);c+=vec3(.55,.2,1.)*3.*box(d,vec2(178.,30.),vec2(.9,.14),0.,.05);`,
};
const LIGHTS = {
  studio: { back: '#7b7a79', key: ['#fff8ef', 1.9, [-3.6, 7.4, 5.2]], rim: ['#e8efff', 1.1, [5, 4.5, -4.5]], env: 0.72, shadow: 0.34 },
  sunset: { back: '#8f6e63', key: ['#ffb877', 3.4, [-7, 4.0, 4.4]], rim: ['#8fb0ff', 1.3, [5, 4.5, -4.5]], env: 0.7, shadow: 0.5 },
  neon: { back: '#17151d', key: ['#d9d2ff', 0.7, [-2, 7, 4]], rim: ['#ff4fa0', 1.6, [-5, 3.5, -4.5]], env: 1, shadow: 0.6 },
};
export function hdri(renderer, name, size = 1024) {
  const rt = new T.WebGLRenderTarget(size, size / 2, { type: T.HalfFloatType, depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter });
  const m = new T.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;${BOX}void main(){float a=(u.x-.5)*6.2831853,b=(u.y-.5)*3.1415927;vec3 d=vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b));${HDRI[name]}gl_FragColor=vec4(c,1.);}` }),
    q = new T.Mesh(new T.PlaneGeometry(2, 2), m), s = new T.Scene(), old = renderer.getRenderTarget(), tone = renderer.toneMapping;
  q.frustumCulled = false; s.add(q);
  renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(s, new T.Camera()); renderer.setRenderTarget(old); renderer.toneMapping = tone;
  m.dispose(); q.geometry.dispose();
  rt.texture.mapping = T.EquirectangularReflectionMapping;
  return rt;
}
// `me` in rig units. The floor and wall are one color, so he stands in endless gray.
export function makeRoom(renderer, scene) {
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const pm = new T.PMREMGenerator(renderer), made = {}, key = new T.DirectionalLight(), rim = new T.DirectionalLight();
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.025; key.shadow.radius = 5;
  const span = (r, far) => (Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far }), key.shadow.camera.updateProjectionMatrix());
  span(4.6, 26);
  const floor = new T.Mesh(new T.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new T.ShadowMaterial());
  floor.receiveShadow = true; floor.name = 'floor';
  scene.add(key, key.target, rim, rim.target, floor);
  const room = { key, rim, floor, span, name: '', raw: {},
    set(name) {
      const l = LIGHTS[name];
      if (!made[name]) { room.raw[name] = hdri(renderer, name); made[name] = pm.fromEquirectangular(room.raw[name].texture).texture; }
      room.name = name; scene.environment = made[name]; scene.environmentIntensity = l.env; scene.background = new T.Color(l.back);
      key.color.set(l.key[0]); key.intensity = l.key[1]; rim.color.set(l.rim[0]); rim.intensity = l.rim[1]; floor.material.opacity = l.shadow;
      room.follow(0, 0, 0);
    },
    follow(x, y, z, k = 1) {
      const l = LIGHTS[room.name];
      key.target.position.set(x, y + 1.9 * k, z); key.position.set(...l.key[2]).multiplyScalar(k * 1.3).add(key.target.position);
      rim.target.position.copy(key.target.position); rim.position.set(...l.rim[2]).multiplyScalar(k * 1.3).add(key.target.position);
    } };
  room.set('studio');
  return room;
}
