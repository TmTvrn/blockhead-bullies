// The light: a big cool soft box high up (its shadow falls almost under him), a rim light that always stands behind him as we see him, a mood for every room,
// haze that is green in the deep, and the nearest few lamps of the level burning for real. Asked for with ctx.light(...), never with new real lights.
// Whoever of the bullies is nearest gets one of the five as a soft lamp from our side (face). It measures what already falls on his plate and adds only what is missing up to FACE;
// where a room's own lamps give more than that, they are held back. Too much light is as bad as too little: the tone curve turns bright yellow into salmon.
// A mood is chosen by the ground he stands on (partId), then everything glides there. After the drain it is morning.
import { floorAt } from '../../../../game/src/game/course/solids.js';
import { HDRI, hdri } from '../../../hero-v2/room.js';
import { makeShadow } from './shadow.js';
import * as THREE from 'three';
const { exp, min, max, hypot, round, abs } = Math;
// key, rim: [color, strength]  env: strength of what shiny things mirror  fog: [color, density]  deep: haze in the pit  sky, haze: hall  wall: the one large color of the part
// thin: its haze  warm: its lamps  out: exposure
const COOL = {
  key: ['#eceaff', 3.5],
  rim: ['#c3b0ff', 1.9],
  env: 0.74,
  fog: ['#5a7cc0', 0.0066],
  deep: '#44700f',
  sky: '#8fb0ec',
  haze: '#7ba3e0',
  wall: '#4a78b8',
  thin: 0.0078,
  warm: 0.9,
  out: 1.05,
};
const MOODS = {
  p1: COOL, // blue dawn
  p2: {
    ...COOL,
    key: ['#e6ecff', 3.5],
    fog: ['#33489c', 0.0074],
    haze: '#4560bd',
    sky: '#6a82d8',
    wall: '#2c469c',
    rim: ['#a4b8ff', 2.0],
    warm: 1.0,
  }, // deep blue
  p3: {
    ...COOL,
    key: ['#ffe6cc', 3.5],
    rim: ['#ff9c58', 2.2],
    fog: ['#8a5148', 0.0084],
    sky: '#c08a72',
    haze: '#b0694c',
    wall: '#a34e2a',
    warm: 1.45,
    deep: '#5a6a12',
    out: 1.06,
  }, // rust and copper
  p4: {
    ...COOL,
    key: ['#f2f7ff', 3.7],
    rim: ['#c4dcff', 2.2],
    fog: ['#7787a4', 0.0078],
    sky: '#b8c8e0',
    haze: '#a4b6d2',
    wall: '#74849c',
    warm: 0.85,
    env: 0.76,
  }, // steel and cold white
  p5: {
    ...COOL,
    key: ['#f1ffe4', 3.1],
    rim: ['#beff5c', 1.9],
    fog: ['#357a70', 0.0088],
    sky: '#64a8a4',
    haze: '#3f948a',
    wall: '#257a72',
    deep: '#5b920f',
    warm: 0.9,
    env: 0.7,
  }, // teal
  p6: {
    ...COOL,
    key: ['#ffe9e6', 3.5],
    rim: ['#ffa890', 2.1],
    fog: ['#7a4c98', 0.0076],
    sky: '#b088cc',
    haze: '#a06cbc',
    wall: '#7c46a4',
    warm: 1.25,
  }, // violet, then ...
  top: {
    ...COOL,
    key: ['#ffe0c2', 3.7],
    rim: ['#ff9a6a', 2.4],
    fog: ['#7d5590', 0.0062],
    sky: '#e2a2b4',
    haze: '#aa78ae',
    wall: '#7c4a8a',
    deep: '#4a6a1c',
    thin: 0.007,
    warm: 1.5,
    env: 0.74,
    out: 1.06,
  }, // ... dusk: rose light, violet walls. Orange stays with sponge and brass, peach with the way home
  drain: {
    ...COOL,
    key: ['#ffd9a8', 1.7],
    rim: ['#ff9340', 1.7],
    env: 0.42,
    fog: ['#33264a', 0.013],
    sky: '#5a4470',
    haze: '#3c2c58',
    wall: '#5a3a44',
    warm: 1.2,
    out: 1.12,
  },
  pit: {
    ...COOL,
    key: ['#ffd9a8', 1.7],
    rim: ['#ff9340', 1.7],
    env: 0.42,
    fog: ['#33264a', 0.013],
    sky: '#5a4470',
    haze: '#3c2c58',
    wall: '#5a3a44',
    warm: 1.2,
    out: 1.12,
  },
  pump: {
    ...COOL,
    key: ['#e2ffd0', 1.9],
    rim: ['#c4ff3a', 1.9],
    env: 0.46,
    fog: ['#2f4038', 0.012],
    sky: '#4c6a62',
    haze: '#35524c',
    wall: '#3a5a58',
    warm: 1,
    out: 1.1,
  },
  dawn: {
    key: ['#ffe4b4', 4.6],
    rim: ['#ffc88a', 1.6],
    env: 0.8,
    fog: ['#e8b894', 0.0036],
    deep: '#a08a78',
    sky: '#ffe0b8',
    haze: '#ffd2a0',
    wall: '#c89a80',
    thin: 0.0052,
    warm: 0.7,
    out: 1.1,
  },
};
// What the lacquer mirrors: a dim lilac hall with a soft box above, long cool windows to the sides, a row of amber lamps low down and the green pit underneath.
HDRI.lab = `float r=d.y;vec3 c=mix(vec3(.120,.105,.185),vec3(.24,.23,.36),smoothstep(-.05,.9,r));c=mix(c,vec3(.115,.20,.035)*(.7+.9*smoothstep(-.1,-.9,r)),smoothstep(.02,-.10,r));
  c*=1.-.85*flag(d,-58.,17.,.8);c*=1.-.85*flag(d,-122.,20.,.9);c*=1.-.85*flag(d,42.,13.,.8);c*=1.-.85*flag(d,108.,20.,.9);c*=1.-.8*flag(d,150.,9.,.8);
  c+=vec3(.95,.97,1.)*8.4*box(d,vec2(-32.,58.),vec2(.60,.42),.15,.08)*(.60+.40*smoothstep(-.6,.5,-d.x));
  c+=vec3(.88,.90,1.)*3.0*box(d,vec2(74.,18.),vec2(.17,.95),-.06,.03);c+=vec3(1.,.93,.98)*2.2*box(d,vec2(-88.,14.),vec2(.22,.95),.05,.05);
  c+=vec3(.92,.94,1.)*2.8*box(d,vec2(172.,42.),vec2(.75,.20),0.,.06);c+=vec3(.95,.97,1.)*1.8*box(d,vec2(-140.,12.),vec2(.10,.9),0.,.03);c+=vec3(1.,.97,.95)*1.6*box(d,vec2(130.,12.),vec2(.10,.9),0.,.03);
  float az=atan(d.x,d.z);c+=vec3(1.,.52,.14)*2.6*smoothstep(.72,.95,sin(az*7.+.4))*smoothstep(.055,.02,abs(r-.05));`;
// Haze by height, for every material of three.js in the page.
const C = THREE.ShaderChunk;
if (!C.fog_vertex.includes('vFogY')) {
  C.fog_pars_vertex = C.fog_pars_vertex.replace(
    'varying float vFogDepth;',
    'varying float vFogDepth;varying float vFogY;',
  );
  C.fog_vertex = C.fog_vertex.replace(
    'vFogDepth = - mvPosition.z;',
    'vFogDepth = - mvPosition.z;vFogY=dot(viewMatrix[1].xyz,mvPosition.xyz-viewMatrix[3].xyz);',
  );
  C.fog_pars_fragment = C.fog_pars_fragment.replace(
    'varying float vFogDepth;',
    'varying float vFogDepth;varying float vFogY;',
  );
  C.fog_fragment = C.fog_fragment.replace(
    /gl_FragColor\.rgb = mix\([^;]*;/,
    `float fogLow=exp(-max(vFogY-4.,0.)*.075);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor*(.78+.4*smoothstep(10.,100.,vFogY)),fogColor.g*vec3(.85,1.5,.18),fogLow*.8),fogFactor);`,
  );
}
// Shadow for everything that shines by its surroundings. The big soft box hangs right above, so whoever stands in the way of the key also stands in the way of
// most of what lacquer, steel and slime mirror: without this only one light of three has a shadow, and the floor (half metal) shows none at all.
// Sides and undersides get a fixed share instead of a grainy edge. gloom.x = what is left of the mirrored room in shadow, .y = of the rim light, .z = undersides.
const GLOOM = 'vec3(.40,.35,.52)';
const SPAN = 18.5; // the shadow ends so far from him, half a side
const STEP = 52 / 1024; // the box of the shadow moves on by so much of its side: whole dots of its picture, so that edges do not crawl
const HALF = SPAN / (1 - STEP); // and is so much larger, that he may stand anywhere within a step
const BLUR = 7; // of 1 / 1024 of 2 * SPAN
// How far he is from the middle of the box: shadow.js packs it into a number of three.js that is not needed otherwise.
const SHIFT =
  'vec2(floor(directionalLightShadow.shadowIntensity/4096.),mod(directionalLightShadow.shadowIntensity,4096.))/4095.-.5';
// Most lamps do not reach most pixels, and half of all sides face away from a light: nothing is worked out there.
const LIT =
  'directLight.visible&&max(dot(geometryNormal,directLight.direction),dot(geometryClearcoatNormal,directLight.direction))>0.';
if (!C.lights_fragment_begin.includes('keyShade')) {
  C.lights_fragment_begin =
    'float keyShade=1.;\n' +
    C.lights_fragment_begin
      .replace(
        /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;/,
        `
		if(receiveShadow){vec3 kc=vDirectionalShadowCoord[i].xyz;vec2 ke=abs(kc.xy*2.-1.-(${SHIFT}))*${(HALF / SPAN).toFixed(5)};float ks=1.,kn=dot(geometryNormal,directLight.direction),kd=max(ke.x,ke.y);
			if(kd<.98&&(${LIT}))ks=mix(softShadow(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,kc),1.,smoothstep(.82,.98,kd));directLight.color*=ks;keyShade=mix(${GLOOM}.x,1.,mix(mix(${GLOOM}.z,.9,smoothstep(-.9,-.15,kn)),ks,smoothstep(.10,.45,kn)));}
		#endif
		#if UNROLLED_LOOP_INDEX == 1
		directLight.color*=mix(${GLOOM}.y,1.,keyShade)*(1.-.55*max(0.,dot(geometryNormal,viewMatrix[1].xyz)));`,
      )
      .replaceAll('RE_Direct( directLight,', `if(${LIT})RE_Direct( directLight,`);
  C.lights_fragment_end =
    `
	#if defined( RE_IndirectSpecular )
	iblIrradiance*=keyShade;radiance*=keyShade;clearcoatRadiance*=keyShade;
	#endif
	` + C.lights_fragment_end;
  C.shadowmap_pars_fragment += `
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0 && defined( SHADOWMAP_TYPE_PCF )
	// Nine soft looks on a disc, turned a little from pixel to pixel.
	float softShadow(sampler2DShadow m,vec2 size,float bias,float r,vec3 c){if(c.z>1.||c.x<0.||c.x>1.||c.y<0.||c.y>1.)return 1.;c.z+=bias;vec2 k=r/size;float a=interleavedGradientNoise(gl_FragCoord.xy)*PI2,s=0.;for(int i=0;i<9;i++)s+=texture(m,vec3(c.xy+vogelDiskSample(i,9,a)*k,c.z));return s/9.;}
	#endif`;
}
export default function (ctx) {
  const { T, scene, room, L, lamps, renderer } = ctx,
    H = L.me,
    N = 5,
    pool = Array.from({ length: N }, () => {
      const l = new T.PointLight('#fff', 0, 14, 1.7);
      scene.add(l);
      return { l, of: null, k: 0, want: 0 };
    });
  const pm = new T.PMREMGenerator(renderer),
    raw = hdri(renderer, 'lab', 1024);
  scene.environment = pm.fromEquirectangular(raw.texture).texture;
  raw.dispose();
  pm.dispose();
  scene.fog = new T.FogExp2('#4b4a86', 0.0075);
  scene.background = new T.Color('#4b4a86');
  room.floor.visible = false;
  room.key.shadow.radius = (BLUR * SPAN) / HALF;
  room.key.shadow.bias = -0.0004;
  for (const p of L.pools) ctx.light(p.partId, '#b4ff14', 26, [p.x, p.y + 1, p.z], 16).pool = p;
  const col = (c) => new T.Color(c),
    make = (m) => ({
      key: col(m.key[0]),
      keyK: m.key[1],
      rim: col(m.rim[0]),
      rimK: m.rim[1],
      env: m.env,
      fog: col(m.fog[0]),
      dens: m.fog[1],
      deep: col(m.deep),
      sky: col(m.sky),
      haze: col(m.haze),
      wall: col(m.wall),
      thin: m.thin,
      warm: m.warm,
      out: m.out,
    }),
    all = Object.fromEntries(Object.entries(MOODS).map(([k, m]) => [k, make(m)])),
    now = make(MOODS.p1);
  const blend = (to, k) => {
    for (const n in now) typeof now[n] === 'number' ? (now[n] += (to[n] - now[n]) * k) : now[n].lerp(to[n], k);
  };
  // The soft dark under him, always; in the air with a bright ring where he comes down. Not over slime: no ring means no ground.
  const blob = new T.Mesh(
    new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      uniforms: { k: { value: 0 }, ring: { value: 0 } },
      vertexShader:
        'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 u;uniform float k,ring;void main(){float r=length(u),a=smoothstep(.72,.30,r)*.74,b=smoothstep(.09,.03,abs(r-.84))*.55*ring;gl_FragColor=vec4(mix(vec3(.03,.01,.05),vec3(1.,.93,1.),b/(a+b+.001)),(a+b)*k);}',
    }),
  );
  blob.renderOrder = 3;
  scene.add(blob);
  // Contact: a small soft dark under everything that stands near him (lamps, sponges, bullies, little ones). One draw. A thing's floor is looked up again only when it has moved.
  const ND = 48,
    dabs = new T.InstancedMesh(
      new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
        vertexShader:
          'varying vec2 u;varying float d;void main(){u=uv*2.-1.;vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}',
        fragmentShader:
          'varying vec2 u;varying float d;void main(){float a=smoothstep(1.,.45,length(u));gl_FragColor=vec4(.05,.015,.08,a*a*.62*(1.-smoothstep(24.,34.,d)));}',
      }),
      ND,
    );
  dabs.frustumCulled = false;
  dabs.renderOrder = 2;
  dabs.count = 0;
  scene.add(dabs);
  const stood = new Map(),
    found = {},
    DM = new T.Matrix4();
  let nd = 0;
  const dab = (o, x, y, z, r, own) => {
    if (nd >= ND || hypot(x - H.x, z - H.z) > 30 || abs(y - H.y) > 16) return;
    let m = stood.get(o);
    if (!m) stood.set(o, (m = { x: 1e9, y: 0, z: 0, at: null, wait: 0 }));
    if (hypot(m.x - x, m.y - y, m.z - z) > 0.08 || (m.on && (!m.on.on || m.on.move))) {
      m.x = x;
      m.y = y;
      m.z = z;
      const f = floorAt(L.solids, x, z, y + 0.35, 0, 0, found, own);
      m.at = f ? f.y : null;
      m.on = f ? f.solid : null;
    }
    if (m.at === null || y - m.at > 2.5) return;
    const k = 1 - 0.3 * max(0, y - m.at);
    DM.makeScale(r * k, 1, r * k).setPosition(x, m.at + 0.02, z);
    dabs.setMatrixAt(nd++, DM);
  };
  const contact = () => {
    nd = 0;
    for (const c of L.checks) dab(c, c.x, c.y, c.z, 0.85);
    for (const f of L.foes) if (!f.dead) dab(f, f.x, f.y, f.z, f.big ? 2 : 1);
    for (const f of L.friends) if (!f.free && !f.away && !f.jar) dab(f, f.x, f.y, f.z, 0.55);
    for (const o of L.sponges)
      if (o.kind !== 'float' && o.solid?.on)
        dab(o, o.x, o.solid.top - o.solid.depth + 0.1, o.z, o.solid.reach * 1.12, o.solid);
    dabs.count = nd;
    dabs.instanceMatrix.needsUpdate = nd > 0;
  };
  // Things of many copies used to be drawn always, in the shadow too. Here they get a true size: three meshes a frame are measured again (or at once, when their number changes). userData.always = true: stay out of this.
  let many = null,
    turn = 0;
  const measure = (o) => {
    o.computeBoundingSphere();
    const s = o.boundingSphere;
    if (s.radius >= 0) s.radius += 4;
    o.userData.many = o.count;
  };
  const bounds = () => {
    if (!many) {
      many = [];
      scene.traverse((o) => {
        if (
          !o.isInstancedMesh ||
          o.frustumCulled ||
          !(o.castShadow || o.userData.casts) ||
          o.geometry.isInstancedBufferGeometry ||
          o.userData.always
        )
          return;
        for (let g = o; g; g = g.parent) if (g.name === 'hero') return;
        many.push(o);
      });
      for (const o of many) {
        measure(o);
        o.frustumCulled = true;
      }
    }
    for (let i = 0; i < 3 && many.length; i++) measure(many[(turn = (turn + 1) % many.length)]);
    for (const o of many) if (o.count !== o.userData.many) measure(o);
  };
  ctx.on('respawn', () => many?.forEach(measure));
  const front = ctx.light('hall', '#fff1d2', 34, [0, 0, 0], 9),
    looked = new T.Vector3();
  front.face = null;
  front.on = 0;
  front.full = 1;
  const face = (dt, far) => {
    let best = null,
      d = 17;
    for (const f of L.foes) {
      if (f.dead || f.flat || f.unseen || abs(f.y - H.y) > 7) continue;
      const q = hypot(f.x - H.x, f.z - H.z) - (f === front.face ? 1.5 : 0) - (f.big ? 6 : 0);
      if (q < d) {
        d = q;
        best = f;
      }
    }
    if (best !== front.face && front.on < 0.03) front.face = best;
    const f = front.face,
      k = far ? 1 : 1 - exp(-dt * 5);
    front.on += ((f && f === best ? 1 : 0) - front.on) * k;
    if (!f) return;
    const s = f.big ? 1.7 : (f.size ?? 1);
    looked.set(ctx.camera.position.x - f.x, 0, ctx.camera.position.z - f.z).normalize();
    front.at.set(f.x + looked.x * 3.1 * s, f.y + 2.3 * s, f.z + looked.z * 3.1 * s);
    front.far = 8 * s;
    // What reaches the plate, which looks at us: the key, then the other lamps that burn.
    const fx = f.x + looked.x * 0.9 * s,
      fy = f.y + 1.9 * s,
      fz = f.z + looked.z * 0.9 * s,
      key = max(0, looked.x * dir.x + looked.z * dir.z) * room.key.intensity * 0.8;
    let r = now.key.r * key,
      g = now.key.g * key,
      b = now.key.b * key;
    for (const o of pool) {
      if (!o.of || o.of === front) continue;
      const l = o.l,
        lit = reach(l, fx, fy, fz) * o.want;
      r += l.color.r * lit;
      g += l.color.g * lit;
      b += l.color.b * lit;
    }
    const own = reach(front.at, fx, fy, fz, front.far),
      most = max(r, g * 1.1);
    hold += (min(1, most > FACE ? FACE / most : 1) - hold) * k;
    const R = max(0, FACE - r * hold),
      G = max(0, FACE * 0.97 - g * hold),
      B = max(0, FACE * 0.3 - b * hold),
      top = max(R, G, B, 0.001);
    front.color.setRGB(R / top, G / top, B / top);
    front.power = min(60, (front.full * top) / max(own, 0.004));
  };
  // How much of one candela arrives (three's own falloff), for a plate that looks at the lamp half way.
  let hold = 1;
  const FACE = 1.6,
    reach = (l, x, y, z, far = l.distance) => {
      const p = l.position ?? l,
        dx = p.x - x,
        dy = p.y - y,
        dz = p.z - z,
        d = max(0.6, hypot(dx, dy, dz)),
        c = max(0, (dx * looked.x + dz * looked.z) / d);
      return d > far ? 0 : (c * max(0, 1 - (d / far) ** 4) ** 2) / d ** 1.7;
    };
  const UP = new T.Vector3(0, 1, 0),
    shadow = makeShadow({ ctx, renderer, key: room.key });
  room.span(HALF, 54);
  room.span = () => {}; // the camera asks for its own span each step: here it is settled once
  let id = 'p1',
    px = 1e9,
    pz = 0,
    dry = 0;
  const goal = new T.Vector3(),
    dir = new T.Vector3(),
    at = new T.Vector3(),
    back = new T.Vector3();
  const where = () => {
    const f = L.s.hero.floor;
    let p = f?.partId;
    if (f && !p) for (const s of L.sponges) if (s.solid === f) p = s.partId;
    if (p) id = p;
    if (id === 'p6' && H.y > 85) return 'top';
    return id;
  };
  const base = { p1: 1, p2: 1, p3: 1, p4: 1, p5: 1, p6: 1, slide: 1 };
  return {
    moods: all,
    now,
    get mood() {
      return id;
    },
    tick(dt) {
      const name = where(),
        far = hypot(H.x - px, H.z - pz) > 25;
      px = H.x;
      pz = H.z;
      const drained = L.flags.drained && (base[id] || name === 'top');
      blend(all[drained ? 'dawn' : name] ?? all.p1, far ? 1 : 1 - exp(-dt * (drained ? 0.35 : 0.9)));
      dry += ((L.flags.drained ? 1 : 0) - dry) * (far && !dt ? 1 : 1 - exp(-dt * 0.4));
      room.key.color.copy(now.key);
      room.key.intensity = now.keyK;
      room.rim.color.copy(now.rim);
      room.rim.intensity = now.rimK;
      scene.environmentIntensity = now.env;
      scene.fog.color.copy(now.fog);
      scene.fog.density = now.dens;
      scene.background.copy(now.haze);
      renderer.toneMappingExposure = now.out;
      const u = ctx.hall?.uniforms;
      if (u) {
        u.uKey.value.copy(now.key);
        u.uSky.value.copy(now.sky);
        u.uWall.value.copy(now.wall);
        u.uHaze.value.copy(now.haze);
        u.uDeep.value.copy(now.deep);
        u.uThin.value = now.thin;
        u.uWarm.value = now.warm;
        u.uDry.value = dry;
        // The haze is lightest where the next checkpoint lies, as we see it. (On the way home: down the chute.)
        const c = L.checks[min(L.checks.length - 1, L.check + 1)],
          w = u.uWay.value;
        if (c) {
          goal.set(c.x, c.y, c.z);
          if (L.flags.chute) goal.set(-16, 34, 1);
          goal.sub(ctx.camera.position);
          goal.y *= 0.4;
          if (goal.lengthSq() > 9) {
            goal.normalize();
            const k = far ? 1 : 1 - exp(-dt * 0.8);
            w.x += (goal.x - w.x) * k;
            w.y += (goal.y - w.y) * k;
            w.z += (goal.z - w.z) * k;
            w.w = 0.75;
          }
        }
      }
      // Key: at dawn the sun turns, in steps too small to see and none once it has arrived.
      const turned = round(dry * 200) / 200;
      at.set(H.x, H.y + 1.5, H.z);
      dir.set(-0.5 - 0.35 * turned, 1, -0.3 + 0.02 * turned).normalize();
      shadow.follow(at, dir, HALF, 2 * HALF * STEP);
      // Rim: behind him as we see him, a little to the side, high.
      back.subVectors(at, ctx.camera.position).setY(0).normalize();
      room.rim.target.position.copy(at);
      room.rim.position.copy(at).addScaledVector(back, 9);
      room.rim.position.x += back.z * 5;
      room.rim.position.z -= back.x * 5;
      room.rim.position.y += 6;
      const up = H.y - H.groundY,
        h = L.s.hero,
        f = h.floor;
      blob.visible =
        up > -0.2 &&
        up < 24 &&
        h.state !== 'fall' &&
        h.state !== 'swing' &&
        !(L.poolAt(H.x, H.groundY + 0.05, H.z)?.y > H.groundY);
      if (blob.visible) {
        blob.position.set(H.x, H.groundY + 0.03, H.z);
        const v = blob.material.uniforms;
        v.k.value = 0.72 + 0.28 * min(1, up * 2) - min(0.5, up * 0.03);
        v.ring.value = max(0, min(1, up * 1.4 - 0.3));
        blob.scale.setScalar(0.72 + min(0.35, up * 0.05));
        if (up < 0.3 && f?.gx !== undefined)
          (blob.rotation.set(0, 0, 0),
            blob.quaternion.setFromUnitVectors(UP, back.set(-(f.gx || 0), 1, -(f.gz || 0)).normalize()));
        else blob.quaternion.identity();
      }
      contact();
      bounds();
      face(dt, far);
      // The nearest lamps. One that goes out fades first; its place is given away only then.
      for (let i = 0; i < lamps.length; i++) {
        const l = lamps[i];
        if (l === front) {
          l.d = l.on > 0.02 ? -1 : 1e3;
          l.rank = 0;
          continue;
        }
        if (l.pool) {
          const p = l.pool,
            w = (p.r ?? p.w / 2) * 0.8,
            d = (p.r ?? p.d / 2) * 0.8;
          l.at.set(p.x + max(-w, min(w, H.x - p.x)), p.y + 1, p.z + max(-d, min(d, H.z - p.z)));
        }
        l.d = hypot(l.at.x - H.x, (l.at.y - H.y) * 1.2, l.at.z - H.z) / max(0.3, l.far / 14);
        l.rank = 0;
      }
      for (let i = 0; i < lamps.length; i++)
        for (let j = 0; j < i; j++) lamps[i].d < lamps[j].d ? lamps[j].rank++ : lamps[i].rank++;
      for (const o of pool) {
        const wanted = o.of && o.of.rank < N && o.of.d < 45;
        o.k = far ? (wanted ? 1 : 0) : max(0, min(1, o.k + (wanted ? dt : -dt) * 2.5));
        if (!wanted && o.k <= 0) {
          o.of = null;
          for (const l of lamps)
            if (l.rank < N && l.d < 45) {
              let taken = false;
              for (const q of pool) if (q.of === l) taken = true;
              if (!taken) {
                o.of = l;
                if (far) o.k = 1;
                break;
              }
            }
        }
        const l = o.of;
        if (!l) {
          o.l.intensity = 0;
          continue;
        }
        o.l.position.copy(l.at);
        o.l.color.copy(l.color);
        o.l.distance = l.far;
        o.want = l.power * l.on * o.k * max(0, 1 - max(0, l.d) / 45);
        o.l.intensity = o.want * (l === front || !front.face ? 1 : 1 + (hold - 1) * front.on);
      }
    },
  };
}
