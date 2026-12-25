// The goo room around the parts: floor and pool where no part stands yet, and the light. Owner: the director.
import { HOLE, POOL } from './layout.js';
export function world({ T, scene, room, mats, parts }) {
  const shape = new T.Shape([[-30, -30], [30, -30], [30, 12], [-30, 12]].map(([x, y]) => new T.Vector2(x, y))), put = (o) => { o.receiveShadow = true; scene.add(o); return o; };
  shape.holes.push(new T.Path(HOLE.map(([x, z]) => new T.Vector2(x, z)))); const floor = put(new T.Mesh(new T.ShapeGeometry(shape), mats.floor)); floor.geometry.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(floor.geometry.attributes.position.count), 1)); floor.rotation.x = Math.PI / 2; floor.scale.y = 1; mats.floor.side = T.DoubleSide;
  if (parts['floor-cut']) floor.position.y = -0.02; const pool = put(new T.Mesh(new T.PlaneGeometry(26, 26), mats.slime)); pool.geometry.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(4), 1)); pool.rotation.x = -Math.PI / 2; pool.position.set(3, POOL, -8); pool.visible = !parts['pool-surface'];
  room.span(14, 60); room.follow(0, 0, -9, 0.4); room.floor.visible = false;
  // The light of the picture: blue haze, one cool lamp high up at the back, the slime shining from below.
  scene.background = new T.Color('#39405c'); scene.fog = new T.FogExp2('#454d6e', 0.028); scene.environmentIntensity = 0.42; room.key.intensity *= 0.55; room.key.color.set('#dfe6ff');
  const lamp = (c, k, x, y, z, far) => { const l = new T.PointLight(c, k, far, 1.7); l.position.set(x, y, z); scene.add(l); return l; }; lamp('#b4ff14', 24, 2.6, POOL + 0.5, -7, 7); lamp('#b4ff14', 22, -4, 3.4, -11.8, 8); lamp('#cfdcff', 230, 0.3, 11.5, -10, 32); lamp('#c9a4ff', 14, 5, 4, -6, 14);
  const stand = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 2.8, 48), mats.violet); stand.geometry.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(stand.geometry.attributes.position.count), 1)); stand.position.set(-5.37, 1.36, -8.5); if (!parts['dome-stand']) scene.add(stand);
  // The shaft of light from the round opening, and the bright haze behind the hero. Two soft shapes that only add light.
  const glow = (geometry, body) => { const m = new T.Mesh(geometry, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u;varying vec3 n,v,p;void main(){u=uv;p=position;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: `varying vec2 u;varying vec3 n,v,p;void main(){float a;vec3 c=vec3(.50,.62,.95);${body}gl_FragColor=vec4(c*a,1.);}` })); m.renderOrder = 5; scene.add(m); return m; };
  const shaft = glow(new T.CylinderGeometry(1.3, 5.2, 12, 64, 1, true), 'float f=abs(dot(normalize(n),normalize(v))),s=atan(p.x,p.z);a=pow(f,2.2)*smoothstep(0.,.55,u.y)*(.75+.25*sin(s*9.+1.)*sin(s*23.))*.34;'); shaft.position.set(1.2, 6, -13); shaft.renderOrder = 4;
  const haze = glow(new T.PlaneGeometry(26, 15), 'vec2 d=(u-vec2(.5,.52))*2.;a=exp(-dot(d,d)*2.6)*smoothstep(1.,.6,max(abs(d.x),abs(d.y)))*.30;'); haze.position.set(1, 5.2, -18);
}
