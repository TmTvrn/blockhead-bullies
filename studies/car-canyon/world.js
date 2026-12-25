// The car canyon around the parts: evening sky, low sun behind on the right, a big soft light in front on the left. Owner: the director.
import { SUN } from './layout.js';
const SKY = (sun) => `varying vec3 d;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.;a*=.5;}return s;}
  void main(){vec3 n=normalize(d),s=normalize(vec3(${sun.map((v) => v.toFixed(4)).join()}));float up=max(n.y,0.),a=acos(clamp(dot(n,s),-1.,1.));
    vec3 c=mix(vec3(1.02,.58,.34),vec3(.50,.44,.62),smoothstep(0.,.42,up));c=mix(c,vec3(.30,.33,.58),smoothstep(.35,.95,up));
    c=mix(c,vec3(1.15,.66,.30),exp(-a*2.6)*.75);
    vec2 q=n.xz/(up+.16);float w=fb(q*vec2(.9,1.9)+3.),k=smoothstep(.50,.74,w)*smoothstep(.02,.16,up);c=mix(c,mix(vec3(.62,.44,.52),vec3(1.12,.72,.52),smoothstep(.55,.8,w)+exp(-a*3.)),k*.7);
    c+=vec3(1.,.66,.30)*exp(-a*9.)*.55;c=mix(c,vec3(1.35,1.15,.72)*SUNPOWER,smoothstep(.050,.044,a));c=mix(c,GROUND,smoothstep(0.,-.10,n.y));gl_FragColor=vec4(c,1.);}`;
export function world({ T, scene, room, renderer }) {
  room.span(9, 60); room.follow(-0.5, 0.5, -4, 0.7); room.floor.visible = false;
  const dome = (power, ground, size) => new T.Mesh(new T.SphereGeometry(size, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, defines: { SUNPOWER: power, GROUND: ground }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY(SUN) }));
  const sky = dome('1.', 'vec3(.80,.50,.38)', 180); sky.renderOrder = -1; scene.add(sky);
  // What shiny things mirror: the same sky with a far stronger sun, two soft boxes in front on the left, and orange road from below.
  const box = (color, power, at, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide })); m.position.set(...at); m.lookAt(0, 0, 0); return m; };
  const mirror = new T.Scene(); mirror.add(dome('22.', 'vec3(.40,.13,.05)', 50), box('#fff2e2', 5, [-16, 20, 18], 16, 10), box('#dfe6ff', 2.4, [-26, 8, 4], 5, 18), box('#ffd9a8', 3, [20, 12, 10], 4, 16));
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(mirror, 0.012, 0.1, 100).texture; pm.dispose(); scene.environmentIntensity = 0.62; scene.background = new T.Color('#d99a74');
  scene.fog = new T.Fog('#dd9c78', 9, 62);
  room.key.position.set(SUN[0] * 24 - 0.5, 13, SUN[2] * 24 - 4); room.key.target.position.set(-0.5, 0, -4); room.key.color.set('#ffc27c'); room.key.intensity = 4.6;
  room.rim.position.set(-6, 8, 9); room.rim.target.position.set(0, 0, -4); room.rim.color.set('#f3eeff'); room.rim.intensity = 1.7;
  scene.add(new T.HemisphereLight('#c9c4ff', '#b0562c', 0.55));
}
