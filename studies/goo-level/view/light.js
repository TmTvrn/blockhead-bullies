// The light: a big cool soft box high up (its shadow falls almost under him), a rim light that always stands behind him as we see him, a mood for every room,
// haze that is green in the deep, and the nearest few lamps of the level burning for real. Asked for with ctx.light(...), never with new real lights.
// A mood is chosen by the ground he stands on (partId), then everything glides there. After the drain it is morning.
import { HDRI, hdri } from '../../hero-v2/room.js';
import * as THREE from 'three';
const { exp, min, max, hypot, round } = Math;
// key, rim: [color, strength]  env: strength of what shiny things mirror  fog: [color, density]  deep: haze in the pit  sky, haze: hall  thin: its haze  warm: its lamps  out: exposure
const COOL = { key: ['#eceaff', 2.7], rim: ['#c3b0ff', 2.2], env: 0.80, fog: ['#5a56a0', 0.0062], deep: '#44700f', sky: '#8a80cc', haze: '#675dae', thin: 0.0052, warm: 1, out: 1.05 };
const MOODS = {
  p1: COOL,
  p2: { ...COOL, key: ['#f0eaff', 2.7], haze: '#5f55a4', rim: ['#b4bdff', 2.2] },
  p3: { ...COOL, key: ['#ffe9d2', 2.7], rim: ['#ffa566', 2.4], fog: ['#6b4a78', 0.0080], sky: '#87679f', haze: '#7d5488', warm: 1.55, deep: '#5a6a12', out: 1.06 },
  p4: { ...COOL, key: ['#f6e6ff', 2.6], rim: ['#dc9cff', 2.4], fog: ['#5a4590', 0.0078], sky: '#7f67bb', haze: '#6a4fa2', warm: 1.25 },
  p5: { ...COOL, key: ['#f1ffe4', 2.4], rim: ['#beff5c', 2.0], fog: ['#436a55', 0.0085], sky: '#67879a', haze: '#4d7a74', deep: '#5b920f', warm: 0.9, env: 0.74 },
  p6: { ...COOL, key: ['#ffebdf', 2.7], rim: ['#ffae78', 2.3], fog: ['#6a4c86', 0.0072], sky: '#8a6cae', haze: '#76559a', warm: 1.35 },
  top: { ...COOL, key: ['#ffcf9c', 2.9], rim: ['#ff8a58', 2.7], fog: ['#a56a62', 0.0058], sky: '#b98480', haze: '#b8755f', thin: 0.0050, warm: 1.8, env: 0.78, out: 1.08 },
  drain: { ...COOL, key: ['#ffd9a8', 1.3], rim: ['#ff9340', 1.8], env: 0.42, fog: ['#33264a', 0.013], sky: '#5a4470', haze: '#3c2c58', warm: 1.2, out: 1.12 },
  pit: { ...COOL, key: ['#ffd9a8', 1.3], rim: ['#ff9340', 1.8], env: 0.42, fog: ['#33264a', 0.013], sky: '#5a4470', haze: '#3c2c58', warm: 1.2, out: 1.12 },
  pump: { ...COOL, key: ['#e2ffd0', 1.5], rim: ['#c4ff3a', 2.0], env: 0.46, fog: ['#2f4038', 0.012], sky: '#4c6a62', haze: '#35524c', warm: 1, out: 1.1 },
  dawn: { key: ['#fff2dc', 3.3], rim: ['#ffd2a0', 1.5], env: 0.9, fog: ['#b9a3c4', 0.0052], deep: '#8a83a8', sky: '#c3b2dc', haze: '#c0a8cf', thin: 0.0040, warm: 0.55, out: 1.10 },
};
// What the lacquer mirrors: a dim lilac hall with a soft box above, long cool windows to the sides, a row of amber lamps low down and the green pit underneath.
HDRI.lab = `float r=d.y;vec3 c=mix(vec3(.120,.105,.185),vec3(.24,.23,.36),smoothstep(-.05,.9,r));c=mix(c,vec3(.115,.20,.035)*(.7+.9*smoothstep(-.1,-.9,r)),smoothstep(.02,-.10,r));
  c*=1.-.85*flag(d,-58.,17.,.8);c*=1.-.85*flag(d,-122.,20.,.9);c*=1.-.85*flag(d,42.,13.,.8);c*=1.-.85*flag(d,108.,20.,.9);c*=1.-.8*flag(d,150.,9.,.8);
  c+=vec3(.95,.97,1.)*8.4*box(d,vec2(-32.,58.),vec2(.60,.42),.15,.08)*(.60+.40*smoothstep(-.6,.5,-d.x));
  c+=vec3(.88,.90,1.)*3.0*box(d,vec2(74.,18.),vec2(.17,.95),-.06,.03);c+=vec3(1.,.93,.98)*2.2*box(d,vec2(-88.,14.),vec2(.22,.95),.05,.05);
  c+=vec3(.92,.94,1.)*2.8*box(d,vec2(172.,42.),vec2(.75,.20),0.,.06);c+=vec3(.95,.97,1.)*1.8*box(d,vec2(-140.,12.),vec2(.10,.9),0.,.03);c+=vec3(1.,.97,.95)*1.6*box(d,vec2(130.,12.),vec2(.10,.9),0.,.03);
  float az=atan(d.x,d.z);c+=vec3(1.,.52,.14)*2.6*smoothstep(.72,.95,sin(az*7.+.4))*smoothstep(.055,.02,abs(r-.05));`;
// Haze by height, for every material of three.js in the page.
const C = THREE.ShaderChunk; if (!C.fog_vertex.includes('vFogY')) {
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;varying float vFogY;'); C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;vFogY=dot(viewMatrix[1].xyz,mvPosition.xyz-viewMatrix[3].xyz);');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth;varying float vFogY;'); C.fog_fragment = C.fog_fragment.replace(/gl_FragColor\.rgb = mix\([^;]*;/, `float fogLow=exp(-max(vFogY-4.,0.)*.075);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor*(.78+.4*smoothstep(10.,100.,vFogY)),fogColor.g*vec3(.85,1.5,.18),fogLow*.8),fogFactor);`);
}
export default function (ctx) {
  const { T, scene, room, L, lamps, renderer } = ctx, H = L.me, N = 5, pool = Array.from({ length: N }, () => { const l = new T.PointLight('#fff', 0, 14, 1.7); scene.add(l); return { l, of: null, k: 0 }; });
  const pm = new T.PMREMGenerator(renderer), raw = hdri(renderer, 'lab', 1024); scene.environment = pm.fromEquirectangular(raw.texture).texture; raw.dispose(); pm.dispose();
  scene.fog = new T.FogExp2('#4b4a86', 0.0075); scene.background = new T.Color('#4b4a86'); room.floor.visible = false; room.key.shadow.radius = 2.6; room.key.shadow.bias = -0.0004;
  for (const p of L.pools) ctx.light(p.partId, '#b4ff14', 26, [p.x, p.y + 1, p.z], 16).pool = p;
  const col = (c) => new T.Color(c), make = (m) => ({ key: col(m.key[0]), keyK: m.key[1], rim: col(m.rim[0]), rimK: m.rim[1], env: m.env, fog: col(m.fog[0]), dens: m.fog[1], deep: col(m.deep), sky: col(m.sky), haze: col(m.haze), thin: m.thin, warm: m.warm, out: m.out }), all = Object.fromEntries(Object.entries(MOODS).map(([k, m]) => [k, make(m)])), now = make(MOODS.p1);
  const blend = (to, k) => { for (const n in now) typeof now[n] === 'number' ? (now[n] += (to[n] - now[n]) * k) : now[n].lerp(to[n], k); };
  // The soft dark under him, always; in the air with a bright ring where he comes down. Not over slime: no ring means no ground.
  const blob = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { k: { value: 0 }, ring: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k,ring;void main(){float r=length(u),a=smoothstep(.72,.30,r)*.74,b=smoothstep(.09,.03,abs(r-.84))*.55*ring;gl_FragColor=vec4(mix(vec3(.03,.01,.05),vec3(1.,.93,1.),b/(a+b+.001)),(a+b)*k);}' })); blob.renderOrder = 3; scene.add(blob);
  const UP = new T.Vector3(0, 1, 0); let id = 'p1', px = 1e9, pz = 0, dry = 0; const dir = new T.Vector3(-0.30, 1, 0.34).normalize(), X = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), dir).normalize(), Y = new T.Vector3().crossVectors(dir, X), at = new T.Vector3(), back = new T.Vector3();
  const where = () => { const f = L.s.hero.floor; let p = f?.partId; if (f && !p) for (const s of L.sponges) if (s.solid === f) p = s.partId; if (p) id = p; if (id === 'p6' && H.y > 85) return 'top'; return id; };
  const base = { p1: 1, p2: 1, p3: 1, p4: 1, p5: 1, p6: 1, slide: 1 };
  return { moods: all, now, get mood() { return id; }, tick(dt) {
    const name = where(), far = hypot(H.x - px, H.z - pz) > 25; px = H.x; pz = H.z; const drained = L.flags.drained && (base[id] || name === 'top'); blend(all[drained ? 'dawn' : name] ?? all.p1, far ? 1 : 1 - exp(-dt * (drained ? 0.35 : 0.9))); dry += ((L.flags.drained ? 1 : 0) - dry) * (far && !dt ? 1 : 1 - exp(-dt * 0.4));
    room.key.color.copy(now.key); room.key.intensity = now.keyK; room.rim.color.copy(now.rim); room.rim.intensity = now.rimK; scene.environmentIntensity = now.env; scene.fog.color.copy(now.fog); scene.fog.density = now.dens; scene.background.copy(now.haze); renderer.toneMappingExposure = now.out;
    const u = ctx.hall?.uniforms; if (u) { u.uKey.value.copy(now.key); u.uSky.value.copy(now.sky); u.uHaze.value.copy(now.haze); u.uDeep.value.copy(now.deep); u.uThin.value = now.thin; u.uWarm.value = now.warm; u.uDry.value = dry; }
    // Key: moves with him in whole steps of the shadow picture, so that edges do not crawl.
    at.set(H.x, H.y + 1.5, H.z); const s = 34 / (room.key.shadow.mapSize.x || 2048), a = round(at.dot(X) / s) * s, b = round(at.dot(Y) / s) * s, c = at.dot(dir); room.key.target.position.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(dir, c); room.key.position.copy(room.key.target.position).addScaledVector(dir, 44);
    // Rim: behind him as we see him, a little to the side, high.
    back.subVectors(at, ctx.camera.position).setY(0).normalize(); room.rim.target.position.copy(at); room.rim.position.copy(at).addScaledVector(back, 9); room.rim.position.x += back.z * 5; room.rim.position.z -= back.x * 5; room.rim.position.y += 6;
    const up = H.y - H.groundY, h = L.s.hero, f = h.floor; blob.visible = up > -0.2 && up < 24 && h.state !== 'fall' && h.state !== 'swing' && !(L.poolAt(H.x, H.groundY + 0.05, H.z)?.y > H.groundY); if (blob.visible) { blob.position.set(H.x, H.groundY + 0.03, H.z); const v = blob.material.uniforms; v.k.value = 0.72 + 0.28 * min(1, up * 2) - min(0.5, up * 0.03); v.ring.value = max(0, min(1, up * 1.4 - 0.3)); blob.scale.setScalar(0.72 + min(0.35, up * 0.05)); if (up < 0.3 && f?.gx !== undefined) blob.rotation.set(0, 0, 0), blob.quaternion.setFromUnitVectors(UP, back.set(-(f.gx || 0), 1, -(f.gz || 0)).normalize()); else blob.quaternion.identity(); }
    // The nearest lamps. One that goes out fades first; its place is given away only then.
    for (let i = 0; i < lamps.length; i++) { const l = lamps[i]; if (l.pool) { const p = l.pool, w = (p.r ?? p.w / 2) * 0.8, d = (p.r ?? p.d / 2) * 0.8; l.at.set(p.x + max(-w, min(w, H.x - p.x)), p.y + 1, p.z + max(-d, min(d, H.z - p.z))); } l.d = hypot(l.at.x - H.x, (l.at.y - H.y) * 1.2, l.at.z - H.z) / max(0.3, l.far / 14); l.rank = 0; }
    for (let i = 0; i < lamps.length; i++) for (let j = 0; j < i; j++) lamps[i].d < lamps[j].d ? lamps[j].rank++ : lamps[i].rank++;
    for (const o of pool) { const wanted = o.of && o.of.rank < N && o.of.d < 45; o.k = far ? (wanted ? 1 : 0) : max(0, min(1, o.k + (wanted ? dt : -dt) * 2.5)); if (!wanted && o.k <= 0) { o.of = null; for (const l of lamps) if (l.rank < N && l.d < 45) { let taken = false; for (const q of pool) if (q.of === l) taken = true; if (!taken) { o.of = l; if (far) o.k = 1; break; } } } const l = o.of; if (!l) { o.l.intensity = 0; continue; } o.l.position.copy(l.at); o.l.color.copy(l.color); o.l.distance = l.far; o.l.intensity = l.power * l.on * o.k * max(0, 1 - l.d / 45); }
  } };
}
