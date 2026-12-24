// The wind-up valley: light, cameras, controls, the bullies' small lives, and the loop.
import * as T from 'three';
import { loadPictures } from '../hero/surface.js';
import { makeBully } from './bullies.js';
import { SUN, loadCoats, makeCoats, makeRiver, makeSky, mist, skyLight } from './coat.js';
import { makePip } from './pip.js';
import { SHOT, makePlace } from './place.js';

const { sin, cos, min, max, abs, PI, exp, hypot, atan2, tan, atan } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const q = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('calm'),
  still = q.has('still');
const $ = (id) => document.getElementById(id);

export const QUALITY = {
  light: { ratio: 1, map: 1024, reach: 24, each: 2, mirror: 0 },
  medium: { ratio: 1.5, map: 2048, reach: 34, each: 1, mirror: 0 },
  high: { ratio: 2, map: 4096, reach: 42, each: 1, mirror: 640 },
};
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: still, powerPreference: 'high-performance' });
renderer.toneMapping = T.NeutralToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.info.autoReset = false;
document.body.prepend(renderer.domElement);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(50, 1, 0.3, 420),
  mirrorEye = new T.PerspectiveCamera();
mirrorEye.layers.set(1);

const pm = new T.PMREMGenerator(renderer);
scene.environment = pm.fromScene(skyLight()).texture;
scene.environmentIntensity = 0.36;
const sun = new T.DirectionalLight('#ffd3a0', 5.3),
  fill = new T.HemisphereLight('#c4d6ff', '#c08a50', 0.44),
  // Light thrown back by the valley behind the camera. It casts no shadow.
  bounce = new T.DirectionalLight('#ffe3c4', 0.8);
bounce.position.set(-3, 5, 8);
sun.castShadow = true;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.05;
sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { near: 1, far: 190 });
for (const l of [sun, fill, bounce]) l.layers.enableAll();
scene.add(sun, sun.target, fill, bounce, makeSky());

// The glare of the sun, laid over everything near it.
const glare = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    f = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  f.addColorStop(0, 'rgba(255,226,170,.75)');
  f.addColorStop(0.25, 'rgba(255,206,140,.34)');
  f.addColorStop(1, 'rgba(255,190,120,0)');
  g.fillStyle = f;
  g.fillRect(0, 0, 128, 128);
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, opacity: 0.3 }));
  m.renderOrder = 20;
  m.frustumCulled = false;
  scene.add(m);
  return m;
})();
const SPOT = new T.Vector3(-0.53, 0.13, -1).normalize();

async function start() {
  const [heroTex, tex] = await Promise.all([loadPictures(renderer), loadCoats(renderer)]);
  const coats = makeCoats(tex, { fine: false }),
    river = makeRiver(),
    place = makePlace(coats, river, { bubbles: 130 });
  scene.add(place.root);
  const pip = makePip(heroTex, place, calm),
    me = pip.me;
  scene.add(pip.root);
  pip.root.traverse((o) => o.layers.enable(1));

  // ---- bullies
  const bullies = [
    { kind: 'saw', size: 0.84, turn: -0.36, leash: 0.7, pad: place.pads[0] },
    { kind: 'bomb', size: 0.93, turn: -0.3, leash: 7, pace: 1.5 },
    { kind: 'walker', size: 1.42, turn: -0.28, leash: 2.4, pace: 1.1 },
  ].map((b) => {
    const toy = makeBully(b.kind, tex.chips, mist),
      home = place.homes[b.kind];
    toy.root.scale.setScalar(b.size);
    toy.root.traverse((o) => o.layers.enable(1));
    scene.add(toy.root);
    const s = { ...b, toy, home, x: home.x, y: home.y, z: home.z, vx: 0, vz: 0, vy: 0, first: b.turn, face: b.turn, hop: -1, r: toy.wide * b.size, tall: toy.tall * b.size, hits: 0, t: Math.random() * 5 };
    s.block = { x: 0, z: 0, r: s.r, y: 0, tall: s.tall + 3 };
    return s;
  });
  function mind(b, dt) {
    b.t += dt;
    const { toy } = b,
      base = b.home.y + (b.pad ? b.pad.g.dy : 0);
    let speed = 0;
    if (b.hop >= 0) {
      // Home again in one long hop.
      b.hop = min(1, b.hop + dt / 1.1);
      const e = b.hop * b.hop * (3 - 2 * b.hop);
      b.x = mix(b.from[0], b.home.x, e);
      b.z = mix(b.from[2], b.home.z, e);
      b.y = mix(b.from[1], base, e) + 5 * 4 * b.hop * (1 - b.hop) * 0.6;
      b.face += atan2(sin(b.first - b.face), cos(b.first - b.face)) * min(1, dt * 4);
      if (b.hop >= 1) {
        b.hop = -1;
        toy.S.bob.v -= 7;
        dust(b.x, b.y, b.z, 8, b.r);
      }
    } else {
      const dizzy = toy.me.dizzy > 0,
        dx = me.x - b.x,
        dz = me.z - b.z,
        d = hypot(dx, dz),
        near = d < 13 && abs(me.y - b.y) < 4,
        hx = b.x - b.home.x,
        hz = b.z - b.home.z,
        far = hypot(hx, hz);
      if (abs(b.vx) + abs(b.vz) > 0.05) {
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        b.vx *= exp(-dt * 3);
        b.vz *= exp(-dt * 3);
      }
      const on = place.stand(b.x, b.z, b.y + 0.9);
      if (b.y > on.h + 0.05) {
        b.vy -= 26 * dt;
        b.y = max(on.h, b.y + b.vy * dt);
        if (b.y === on.h) {
          toy.S.bob.v -= 5;
          dust(b.x, b.y, b.z, 6, b.r);
          b.vy = 0;
        }
      } else {
        b.y = on.h;
        b.vy = 0;
      }
      if (!dizzy && (on.water || far > b.leash + 3 || abs(b.y - base) > 1.2)) Object.assign(b, { hop: 0, from: [b.x, b.y, b.z], vx: 0, vz: 0 });
      else if (!dizzy) {
        // Bomb and Walker stroll about, and come to see who is there.
        let wx = 0,
          wz = 0;
        if (b.pace) {
          if (near && d > b.r + 2.6 && far < b.leash) {
            wx = dx / d;
            wz = dz / d;
          } else if (!near && b.t % 9 > 5.2) {
            const a = Math.floor(b.t / 9) * 2.4 + 0.8,
              k = b.leash * 0.45,
              gx = b.home.x + cos(a) * k * 0.6 - b.x,
              gz = b.home.z + sin(a) * k - b.z,
              l = hypot(gx, gz);
            if (l > 0.4) {
              wx = gx / l;
              wz = gz / l;
            }
          }
          if (wx || wz) {
            const nx = b.x + wx * b.pace * dt,
              nz = b.z + wz * b.pace * dt,
              ok = abs(place.stand(nx + wx * b.r * 0.6, nz + wz * b.r * 0.6, b.y + 0.9).h - b.y) < 0.3;
            if (ok) {
              b.x = nx;
              b.z = nz;
              speed = b.pace;
            }
          }
        }
        const to = near ? atan2(dx, dz) : speed ? atan2(wx, wz) : b.first,
          turn = atan2(sin(to - b.face), cos(to - b.face));
        b.face += clamp(turn, -1, 1) * min(1, dt * 2.6);
      }
    }
    toy.root.position.set(b.x, b.y, b.z);
    toy.root.rotation.y = b.face;
    toy.update(dt, b.posed ? 1.3 : speed, calm);
    Object.assign(b.block, { x: b.x, z: b.z, y: b.y + b.tall });
  }

  // ---- bits: flying paint and kicked-up dust, all in one mesh
  const BITS = 150,
    bits = new T.InstancedMesh(new T.OctahedronGeometry(1, 0), new T.MeshStandardMaterial({ roughness: 0.5, envMapIntensity: 0.8 }), BITS),
    bit = Array.from({ length: BITS }, () => ({ life: 0 })),
    d3 = new T.Object3D(),
    ink = new T.Color();
  bits.frustumCulled = false;
  bits.castShadow = false;
  scene.add(bits);
  let nextBit = 0;
  for (let i = 0; i < BITS; i++) bits.setColorAt(i, ink.set('#fff'));
  const throwBit = (x, y, z, vx, vy, vz, size, flat, color, life, drag, fall) => {
    const i = nextBit++ % BITS;
    Object.assign(bit[i], { x, y, z, vx, vy, vz, size, flat, life, long: life, drag, fall, a: Math.random() * 6, w: 6 + Math.random() * 14 });
    bits.setColorAt(i, ink.set(color));
    bits.instanceColor.needsUpdate = true;
  };
  const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;
  function dust(x, y, z, n, r) {
    if (calm) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.3,
        o = r * Math.random();
      throwBit(x + cos(a) * o, y + 0.06, z + sin(a) * o, cos(a) * 1.6, 0.6 + Math.random() * 1.6, sin(a) * 1.6, 0.015 + Math.random() * 0.035, 1, '#e9cda8', 0.5 + Math.random() * 0.4, 3, 5);
    }
  }
  const COLOR = { saw: ['#c4141c', '#f3b50a', '#1c3aa6'], bomb: ['#c4141c', '#c4141c', '#f3b50a'], walker: ['#1c3aa6', '#f3b50a', '#c4141c'] };
  function chips(p, dir, n, colors) {
    for (let i = 0; i < n; i++)
      throwBit(p.x + rnd(0.2), p.y + rnd(0.2), p.z + rnd(0.2), dir.x * (3 + Math.random() * 6) + rnd(4), 3 + Math.random() * 6, dir.z * (3 + Math.random() * 6) + rnd(4), 0.06 + Math.random() * 0.12, 0.18, Math.random() < 0.22 ? '#b7b0a6' : colors[(Math.random() * colors.length) | 0], 1 + Math.random() * 0.9, 0.6, 16);
  }
  function moveBits(dt) {
    bit.forEach((b, i) => {
      if (b.life > 0) {
        b.life -= dt;
        b.vy -= b.fall * dt;
        const k = exp(-b.drag * dt);
        b.vx *= k;
        b.vz *= k;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        if (b.flat < 1 && b.vy < 0) {
          const h = place.stand(b.x, b.z, b.y + 0.5).h + 0.03;
          if (b.y < h) {
            b.y = h;
            b.vy *= -0.4;
            b.vx *= 0.6;
            b.vz *= 0.6;
            b.w *= 0.5;
          }
        }
        b.a += b.w * dt;
        d3.position.set(b.x, b.y, b.z);
        d3.rotation.set(b.a, b.a * 0.7, 0);
        const s = b.size * min(1, (b.life / b.long) * 3);
        d3.scale.set(max(1e-4, s), max(1e-4, s * b.flat), max(1e-4, s));
      } else {
        d3.position.set(0, -50, 0);
        d3.scale.setScalar(1e-4);
      }
      d3.updateMatrix();
      bits.setMatrixAt(i, d3.matrix);
    });
    bits.instanceMatrix.needsUpdate = true;
  }
  const E = pip.events;
  E.step.push((m) => dust(m.x - sin(m.turn) * 0.5, m.y, m.z - cos(m.turn) * 0.5, 3, 0.4));
  E.land.push((m, hard) => {
    dust(m.x, m.y, m.z, 4 + 10 * hard, 0.8);
    const p = place.pads.find((o) => o.g === place.stand(m.x, m.z, m.y + 0.5).floor);
    if (p) p.push.v -= 3.5 * hard;
  });
  E.splash.push((m) => {
    for (let i = 0; i < (calm ? 8 : 26); i++) throwBit(m.x + rnd(0.5), place.water, m.z + rnd(0.5), rnd(3), 3 + Math.random() * 5, rnd(3), 0.05 + Math.random() * 0.08, 1, '#a6e4f2', 0.9, 0.5, 14);
  });
  const fist = new T.Vector3(),
    dir = new T.Vector3();
  let shake = 0,
    hold = 0;
  E.strike.push((m) => {
    dir.set(sin(m.turn), 0, cos(m.turn));
    fist.set(m.x, m.y + 1.5, m.z).addScaledVector(dir, 2.1 + m.power);
    for (const b of bullies) {
      const dx = b.x - m.x,
        dz = b.z - m.z,
        d = hypot(dx, dz),
        ahead = (dx * dir.x + dz * dir.z) / (d || 1);
      if (b.hop >= 0 || d > b.r + 2.9 + m.power || ahead < 0.35 || m.y > b.y + b.tall || m.y + 3 < b.y) continue;
      const at = b.toy.punch(fist, dir, m.power),
        k = (4 + 11 * m.power) / (b.kind === 'walker' ? 2 : 1);
      b.vx += dir.x * k;
      b.vz += dir.z * k;
      b.vy = 2 + 3 * m.power;
      b.y += 0.08;
      b.hits++;
      chips(at, { x: -dir.x * 0.5, z: -dir.z * 0.5 }, Math.round((calm ? 6 : 14) + 22 * m.power), COLOR[b.kind]);
      shake = calm ? 0 : 0.12 + 0.25 * m.power;
      hold = 0.05 + 0.05 * m.power;
    }
  });

  // ---- cameras: the one of the picture, and one that runs behind him
  const view = { opening: !q.has('play'), k: q.has('play') ? 1 : 0, yaw: PI, pitch: 0.3, far: 10.4, x: 0, y: 0, z: 0, held: 0 };
  const P0 = new T.Vector3(),
    Q0 = new T.Quaternion().setFromEuler(new T.Euler(-SHOT.pitch, 0, 0)),
    P1 = new T.Vector3(),
    look = new T.Vector3(),
    probe = new T.PerspectiveCamera();
  Object.assign(view, { x: me.x, y: me.y, z: me.z });
  function lens(aspect) {
    const f = 2 * atan(SHOT.h / 2 / SHOT.f);
    // A window narrower than the picture opens the lens part of the way.
    return aspect < 1.5 ? 2 * atan(tan(f / 2) * (1.5 / aspect) ** 0.55) : f;
  }
  function eyes(dt) {
    const w = innerWidth,
      h = innerHeight;
    camera.aspect = w / h;
    camera.fov = (lens(w / h) * 180) / PI;
    const ease = 1 - exp(-dt * 9);
    view.x += (me.x - view.x) * ease;
    view.z += (me.z - view.z) * ease;
    view.y += (me.y - view.y) * (1 - exp(-dt * (me.air ? 3.5 : 7)));
    // Drift around behind him while he runs.
    if (view.held <= 0 && me.run > 0.3) {
      const d = atan2(sin(me.turn - view.yaw), cos(me.turn - view.yaw));
      if (abs(d) < 2.4) view.yaw += d * min(1, dt * 1.3) * me.run;
    }
    view.held = max(0, view.held - dt);
    const c = cos(view.pitch) * view.far;
    look.set(view.x + sin(view.yaw) * 3.2, view.y + 2.3, view.z + cos(view.yaw) * 3.2);
    P1.set(look.x - sin(view.yaw) * (c + 3.2), look.y + sin(view.pitch) * view.far, look.z - cos(view.yaw) * (c + 3.2));
    P1.y = max(P1.y, place.stand(P1.x, P1.z).h + 1.1);
    probe.position.copy(P1);
    probe.lookAt(look);
    view.k = clamp(view.k + (view.opening ? -1 : 1) * dt * (calm ? 9 : 0.9));
    const k = view.k * view.k * (3 - 2 * view.k);
    P0.set(0, SHOT.eye, 0);
    camera.position.lerpVectors(P0, P1, k);
    camera.quaternion.slerpQuaternions(Q0, probe.quaternion, k);
    shake *= exp(-dt * 9);
    camera.position.y += shake * sin(me.t * 70) * 0.5;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    glare.position.copy(camera.position).addScaledVector(SPOT, 90);
    glare.quaternion.copy(camera.quaternion);
    glare.scale.setScalar(112);
    place.face(camera);
  }

  // ---- how much to draw
  let level = 'medium',
    mirror = null,
    frame = 0;
  function quality(name) {
    level = QUALITY[name] ? name : 'medium';
    const o = QUALITY[level];
    renderer.setPixelRatio(still ? 1 : min(devicePixelRatio, o.ratio));
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.mapSize.set(o.map, o.map);
    Object.assign(sun.shadow.camera, { left: -o.reach, right: o.reach, top: o.reach, bottom: -o.reach });
    sun.shadow.camera.updateProjectionMatrix();
    mirror?.dispose();
    mirror = o.mirror ? new T.WebGLRenderTarget(o.mirror, o.mirror, { type: T.HalfFloatType }) : null;
    coats.glow.uMirror.value = mirror?.texture ?? null;
    coats.glow.uMirrorOn.value = mirror ? 1 : 0;
    if (mirror) coats.wood.defines = { ...coats.wood.defines, MIRROR: 1 };
    else delete coats.wood.defines?.MIRROR;
    coats.wood.needsUpdate = true;
    $('quality').textContent = `Quality: ${level}`;
    try {
      localStorage.setItem('valley-quality', level);
    } catch {
      // Private windows may refuse. Then it is chosen again next time.
    }
    size();
  }
  function size() {
    renderer.setSize(innerWidth, innerHeight);
    renderer.getDrawingBufferSize(coats.glow.uScreen.value);
  }
  addEventListener('resize', size);
  const ahead = new T.Vector3(),
    lx = new T.Vector3(),
    ly = new T.Vector3();
  function shine() {
    const o = QUALITY[level],
      k = view.k;
    // The shadow map looks at what the camera looks at, in whole texels.
    camera.getWorldDirection(ahead).setY(0).normalize();
    const c = sun.target.position.set(mix(1, view.x, k), 0, mix(-10, view.z, k)).addScaledVector(ahead, o.reach * 0.45);
    lx.set(SUN.z, 0, -SUN.x).normalize();
    ly.crossVectors(SUN, lx);
    const cell = (2 * o.reach) / o.map,
      a = c.dot(lx),
      b = c.dot(ly);
    c.addScaledVector(lx, Math.round(a / cell) * cell - a).addScaledVector(ly, Math.round(b / cell) * cell - b);
    sun.position.copy(c).addScaledVector(SUN, 95);
    sun.target.updateMatrixWorld();
  }
  const flat = new T.Matrix4();
  function render() {
    renderer.info.reset();
    shine();
    const g = place.stand(me.x, me.z, me.y + 0.7).h;
    coats.glow.uPip.value.set(me.x, g, me.z, (0.55 + 0.7 * me.flare + 0.8 * me.charge) * clamp(1 - (me.y - g) * 0.22, 0.1, 1));
    if (mirror) {
      // Him and the bullies once more, upside down, in the lacquer.
      flat.set(1, 0, 0, 0, 0, -1, 0, 2 * g, 0, 0, 1, 0, 0, 0, 0, 1);
      mirrorEye.projectionMatrix.copy(camera.projectionMatrix);
      // Mirror the camera, and flip the picture back so that faces keep their winding.
      mirrorEye.matrixAutoUpdate = false;
      mirrorEye.matrixWorldAutoUpdate = false;
      mirrorEye.matrixWorld.copy(flat).multiply(camera.matrixWorld).multiply(flat.makeScale(1, -1, 1));
      mirrorEye.matrixWorldInverse.copy(mirrorEye.matrixWorld).invert();
      mirrorEye.projectionMatrixInverse.copy(mirrorEye.projectionMatrix).invert();
      const env = scene.background;
      scene.background = null;
      renderer.setRenderTarget(mirror);
      renderer.setClearColor(0, 0);
      renderer.clear();
      coats.glow.uMirror.value = null;
      renderer.render(scene, mirrorEye);
      coats.glow.uMirror.value = mirror.texture;
      renderer.setRenderTarget(null);
      scene.background = env;
    }
    // Only now, or the mirror's few toys would be all that casts a shadow.
    if (frame++ % QUALITY[level].each === 0 || still) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }

  // ---- controls
  const keys = new Set(),
    stick = { id: null, x: 0, y: 0 },
    want = { x: 0, z: 0, jump: false },
    MOVES = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  const go = () => {
    view.opening = false;
    document.body.classList.add('off');
    $('picture').setAttribute('aria-pressed', 'false');
  };
  function steer() {
    let x = stick.x,
      y = stick.y;
    for (const k of keys) if (MOVES[k]) ((x += MOVES[k][0]), (y += MOVES[k][1]));
    const l = max(1, hypot(x, y)),
      // While the picture's camera still looks on, up means up in the picture.
      a = view.k < 0.5 ? PI : view.yaw;
    x /= l;
    y /= l;
    want.x = sin(a) * y - cos(a) * x;
    want.z = cos(a) * y + sin(a) * x;
    if (x || y) go();
  }
  const jump = () => (go(), (want.jump = true), pip.jump()),
    unjump = () => (want.jump = false),
    hit = () => (go(), pip.hold()),
    unhit = () => pip.loose();
  const home = () => {
    pip.reset();
    Object.assign(view, { opening: true, yaw: PI, x: me.x, y: me.y, z: me.z });
    me.turn = PI;
    $('picture').setAttribute('aria-pressed', 'true');
  };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const onButton = e.target.tagName === 'BUTTON';
    if (MOVES[e.code]) {
      keys.add(e.code);
      e.preventDefault();
    } else if (e.repeat) return;
    else if (e.code === 'Space' && !onButton) (e.preventDefault(), jump());
    else if (['KeyJ', 'KeyX', 'KeyP'].includes(e.code)) hit();
    else if (e.code === 'KeyR') home();
    else if (e.code === 'KeyC') $('picture').click();
    else if (e.code === 'KeyQ') $('quality').click();
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'Space') unjump();
    if (['KeyJ', 'KeyX', 'KeyP'].includes(e.code)) unhit();
  });
  addEventListener('blur', () => (keys.clear(), unjump(), unhit()));
  const press = (el, on, off) => {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      on();
    });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, off);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('keydown', (e) => ['Enter', 'Space'].includes(e.code) && !e.repeat && (e.preventDefault(), on()));
    el.addEventListener('keyup', (e) => ['Enter', 'Space'].includes(e.code) && off());
  };
  press($('jump'), jump, unjump);
  press($('punch'), hit, unhit);
  const pad = $('stick'),
    nub = $('nub'),
    tilt = (e) => {
      const b = pad.getBoundingClientRect(),
        r = b.width / 2;
      let x = (e.clientX - b.left - r) / (r * 0.75),
        y = (e.clientY - b.top - r) / (r * 0.75);
      const l = max(1, hypot(x, y));
      x /= l;
      y /= l;
      const live = hypot(x, y) > 0.14;
      stick.x = live ? x : 0;
      stick.y = live ? -y : 0;
      nub.style.transform = `translate(${x * r * 0.55}px,${y * r * 0.55}px)`;
    };
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    stick.id = e.pointerId;
    tilt(e);
  });
  pad.addEventListener('pointermove', (e) => e.pointerId === stick.id && tilt(e));
  for (const n of ['pointerup', 'pointercancel'])
    pad.addEventListener(n, (e) => {
      if (e.pointerId !== stick.id) return;
      Object.assign(stick, { id: null, x: 0, y: 0 });
      nub.style.transform = '';
    });
  // Drag anywhere else to look around.
  const el = renderer.domElement;
  let drag = null;
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    drag = [e.pointerId, e.clientX, e.clientY];
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag || drag[0] !== e.pointerId) return;
    if (view.opening && abs(e.clientX - drag[1]) + abs(e.clientY - drag[2]) < 8) return;
    go();
    view.yaw -= (e.clientX - drag[1]) * 0.006;
    view.pitch = clamp(view.pitch + (e.clientY - drag[2]) * 0.004, 0.06, 1.1);
    view.held = 1.6;
    drag = [e.pointerId, e.clientX, e.clientY];
  });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => (drag = null));
  el.addEventListener('wheel', (e) => (e.preventDefault(), (view.far = clamp(view.far * exp(e.deltaY * 0.001), 6, 20))), { passive: false });
  $('picture').onclick = () => {
    if (view.opening) go();
    else home();
  };
  $('again').onclick = home;
  $('quality').onclick = () => quality({ light: 'medium', medium: 'high', high: 'light' }[level]);

  let saved = null;
  try {
    saved = localStorage.getItem('valley-quality');
  } catch {
    // As above.
  }
  quality(q.get('q') ?? saved ?? 'medium');

  let time = 0;
  function advance(dt) {
    steer();
    // The world holds its breath for a moment when a punch lands.
    if (hold > 0) {
      hold -= dt;
      dt *= 0.12;
    }
    time += dt;
    const p = place.pads.find((o) => o.g === me.floor && !me.air);
    if (p) p.load = true;
    place.update(dt, time, calm);
    for (const b of bullies) mind(b, dt);
    pip.update(dt, want, bullies.filter((b) => b.hop < 0).map((b) => b.block));
    moveBits(dt);
  }
  const draw = (dt) => {
    eyes(dt);
    pip.pose(camera);
    render();
  };
  window.valley = {
    renderer,
    info: renderer.info,
    me,
    view,
    pip,
    bullies,
    place,
    camera,
    scene,
    quality,
    want,
    level: () => level,
    // The moment of the picture: in mid-stride, everyone on their marks.
    pose() {
      view.opening = true;
      view.k = 0;
      pip.reset();
      for (let i = 0; i < 90; i++) {
        pip.update(1 / 60, { x: 0, z: -0.98 }, []);
        me.x = place.start.x;
        me.z = place.start.z;
      }
      const goal = Math.ceil(me.step / (2 * PI)) * 2 * PI + 0.62;
      while (me.step < goal) {
        pip.update(1 / 120, { x: 0, z: -0.98 }, []);
        me.x = place.start.x;
        me.z = place.start.z;
      }
      me.turn = PI - 0.62;
      me.still = true;
      pip.S.stream.x = 0.85;
      pip.S.stream.v = 0;
      for (const b of bullies) {
        Object.assign(b, { x: b.home.x, y: b.home.y, z: b.home.z, face: b.first, t: 0, posed: b.kind === 'bomb' });
        for (let i = 0; i < 80; i++) b.toy.update(1 / 60, b.posed ? 1.5 : 0, calm);
        b.toy.root.position.set(b.x, b.y, b.z);
        b.toy.root.rotation.y = b.face;
        b.posed = false;
      }
      place.update(0, 0, calm);
      moveBits(0.001);
      return this.shot();
    },
    shot(dt = 0) {
      for (let left = dt; left > 1e-6; left -= 1 / 60) {
        advance(1 / 60);
        eyes(1 / 60);
      }
      draw(1e-4);
      return [renderer.info.render.calls, renderer.info.render.triangles];
    },
  };
  if (still) return;
  // It starts in mid-stride, like the picture, and settles.
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = min(0.1, (now - last) / 1000);
    last = now;
    advance(dt);
    draw(dt);
  });
}
start().then(
  () => document.body.classList.add('ready'),
  (e) => {
    $('wait').textContent = 'The valley could not be built: ' + e.message;
    console.error(e);
  },
);
