// Turns a posed model into a printed sticker: flat colour, one hard sun set as
// halftone, ink where surfaces turn away, an ink outline and a cream die cut.
// Four small plates of the same pose go through one shader on the game's own
// renderer, and the result comes back as a canvas.
import * as T from 'three';

// Eyes and printed faces are ink, not form: no light on them, no lines.
const isInk = (o) => o.name === 'face' || o.name === 'eyes' || !!o.material.isMeshBasicMaterial;

const FRAG = `
precision highp float;
uniform sampler2D flat_, lit, nor, mark;
uniform vec2 size, sheet;
uniform float pad, pitch, outline_, cut, line_, shine, deep;
uniform vec2 tone;
uniform vec3 ink, cream, shade;
uniform mat3 map;
uniform float mapped;
varying vec2 at;
float s(float a, float b, float x) { return smoothstep(a, b, x); }
vec3 srgb(vec3 c) { c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec2 uv(vec2 p) { return vec2(p.x, size.y - p.y) / size; }
float cover(vec2 p) {
  if (p.x < 0. || p.y < 0. || p.x > size.x || p.y > size.y) return 0.;
  return texture2D(flat_, uv(p)).a;
}
vec4 raw(vec2 p) { vec4 c = texture2D(flat_, uv(p)); return c.a > 0. ? vec4(c.rgb / c.a, c.a) : c; }
float fat(vec2 p, float n) {
  float a = cover(p);
  if (n <= 0.) return a;
  for (int i = 0; i < 48; i++) {
    float r = float(i) * .1309;
    vec2 d = vec2(cos(r), sin(r)) * n;
    a = max(a, max(cover(p + d), cover(p + d * .55)));
  }
  return a;
}
float dot_(vec2 p) {
  vec2 q = vec2(p.x * .825 + p.y * .565, -p.x * .565 + p.y * .825) / pitch;
  return (cos(q.x * 6.2832) + cos(q.y * 6.2832)) / 4. + .5;
}
void main() {
  vec2 p = at * sheet - pad;
  vec4 c = raw(p);
  float a = c.a, soft = 1.45 / pitch, d = dot_(p);
  vec3 col = srgb(c.rgb);
  if (a > 0.) {
    float hue = max(col.r, max(col.g, col.b)) - min(col.r, min(col.g, col.b));
    bool coal = col.r + col.g + col.b < .6;
    if (mapped > .5) col = col.g > .59 ? map[0] : col.b > .59 ? map[1] : col.r > .59 ? map[2] : shade;
    vec4 l = texture2D(lit, uv(p));
    float v = srgb(l.rgb / max(.004, l.a)).r;
    // What glows on the model stays bare paper: his eyes read at any size.
    if (min(c.r, min(c.g, c.b)) > 1.7) col = vec3(1.);
    else if (texture2D(mark, uv(p)).r < .4) {
      float dark = 1. - s(tone.x, tone.y, v);
      float k = dark > .995 ? 1. : dark < .005 ? 0. : s(d - soft, d + soft, dark);
      // A colour darkens into its own deep tone, not into ink. Yellow goes amber.
      vec3 low = deep < .5 || hue < .27 ? shade : col.g > .55 && col.r > .55 ? col * vec3(.94, .56, .3) : col * vec3(.58, .12, .5);
      if (!coal) col = mix(col, low, k);
      else if (shine > 0.) {
        float e = s(.72, 1.18, v) * shine;
        col = mix(ink, cream, e < .005 ? 0. : s(1. - d - soft, 1. - d + soft, e));
      }
      if (line_ > 0.) {
        vec2 x = vec2(line_, 0.), y = vec2(0., line_);
        vec3 n = abs(texture2D(nor, uv(p + x)).rgb - texture2D(nor, uv(p - x)).rgb) + abs(texture2D(nor, uv(p + y)).rgb - texture2D(nor, uv(p - y)).rgb);
        vec3 f = abs(srgb(raw(p + x).rgb) - srgb(raw(p - x).rgb)) + abs(srgb(raw(p + y).rgb) - srgb(raw(p - y).rgb));
        col = mix(col, mapped > .5 ? shade : ink, max(s(.27, .6, n.r + n.g + n.b), s(.6, 1.05, f.r + f.g + f.b)));
      }
    }
  }
  float o = fat(p, outline_), w = cut > 0. ? fat(p, outline_ + cut) : o;
  vec3 rgb = mix(cut > 0. ? cream : ink, ink, o);
  gl_FragColor = vec4(mix(rgb, col, a), w);
}`;

const VERT = 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const paint = (hex) => new T.Vector3((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);

// Shares of the picture's height for a sticker of 300 pixels. Larger prints get
// finer lines and dots, the way a poster has more detail than a stamp.
const LOOK = {
  pitch: 0.027, outline: 0.02, cut: 0.019, line: 0.0045, tone: [0.04, 0.6], shine: 0, deep: true,
  ink: 0x14121f, cream: 0xfdf8ea, shade: 0x14121f, map: null,
};

const UNIFORMS = ['flat_', 'lit', 'nor', 'mark', 'size', 'sheet', 'pad', 'pitch', 'outline_', 'cut', 'line_', 'shine', 'deep', 'tone', 'ink', 'cream', 'shade', 'map', 'mapped'];

// Lends the game's renderer and gives it back exactly as it was.
function borrow(r) {
  const was = {
    target: r.getRenderTarget(), color: r.getClearColor(new T.Color()), alpha: r.getClearAlpha(), auto: r.autoClear,
    tone: r.toneMapping, on: r.shadowMap.enabled, type: r.shadowMap.type,
  };
  r.autoClear = true;
  r.toneMapping = T.NoToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFShadowMap;
  r.setClearColor(0, 0);
  return () => {
    r.setRenderTarget(was.target);
    r.setClearColor(was.color, was.alpha);
    r.autoClear = was.auto;
    r.toneMapping = was.tone;
    r.shadowMap.enabled = was.on;
    r.shadowMap.type = was.type;
  };
}

// The pixels of a plate as a canvas.
function develop(r, plate, W, H) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const img = new ImageData(W, H);
  r.readRenderTargetPixels(plate, 0, 0, W, H, new Uint8Array(img.data.buffer));
  c.getContext('2d', { willReadFrequently: true }).putImageData(img, 0, 0);
  return c;
}

// -> print({ root, camera, w, h, sun, only }, look), which hands back a canvas.
// `only(mesh)` leaves out the rest, `look` is any part of LOOK.
export function makePrinter(renderer) {
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, blending: T.NoBlending,
    uniforms: Object.fromEntries(UNIFORMS.map((k) => [k, { value: null }])),
  }));
  quad.frustumCulled = false;
  const page = new T.Scene().add(quad);
  const eye = new T.Camera();
  const scene = new T.Scene();
  const flood = new T.AmbientLight(0xffffff, Math.PI);
  const sunlight = new T.DirectionalLight(0xffffff, Math.PI);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(1024, 1024);
  sunlight.shadow.bias = -0.001;
  const black = new T.MeshBasicMaterial({ color: 0 });
  const flag = new T.MeshBasicMaterial({ color: 0xffffff });
  const none = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const normal = new T.MeshNormalMaterial({ side: T.DoubleSide });
  const white = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide });

  // Lights what the lens sees: welded models have no honest bounding box.
  function aimSun(root, camera, sun) {
    const ahead = camera.getWorldDirection(new T.Vector3());
    const far = Math.max(0.5, root.getWorldPosition(new T.Vector3()).sub(camera.position).dot(ahead));
    const at = camera.position.clone().addScaledVector(ahead, far);
    const reach = Math.max(1.2, far * Math.tan((camera.fov * Math.PI) / 360) * 1.7);
    sunlight.target.position.copy(at);
    sunlight.position.set(...sun).normalize().multiplyScalar(reach * 2).add(at);
    sunlight.shadow.normalBias = reach * 0.006;
    Object.assign(sunlight.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.05, far: reach * 4 });
    sunlight.shadow.camera.updateProjectionMatrix();
  }

  // Four plates of one pose: its colours, what is ink, which way it faces, and
  // the sun on it. `plate()` takes the picture.
  function expose({ root, camera, sun, only }, plate) {
    const meshes = [];
    root.traverse((m) => {
      if (m.isMesh) meshes.push({ m, material: m.material, visible: m.visible, castShadow: m.castShadow, receiveShadow: m.receiveShadow, ink: isInk(m) });
    });
    const dress = (pick) => {
      for (const k of meshes) k.m.material = pick(k);
    };
    if (only) for (const { m } of meshes) m.visible &&= only(m);
    scene.add(flood);
    const flat = plate();
    dress(({ m, ink }) => (ink && m.name !== 'face' ? flag : black));
    const mark = plate();
    scene.remove(flood);
    dress(({ ink }) => (ink ? none : normal));
    const nor = plate();
    aimSun(root, camera, sun);
    scene.add(sunlight, sunlight.target);
    dress(({ ink }) => (ink ? none : white));
    for (const { m, ink } of meshes) m.castShadow = m.receiveShadow = !ink;
    const lit = plate();
    scene.remove(sunlight, sunlight.target);
    for (const { m, material, visible, castShadow, receiveShadow } of meshes) Object.assign(m, { material, visible, castShadow, receiveShadow });
    return { flat_: flat, mark, nor, lit };
  }

  return function print({ root, camera, w, h, sun = [-5, 6, 4], only }, look = {}) {
    const fine = Math.min(1, Math.sqrt(300 / h));
    const o = { ...LOOK, ...Object.fromEntries(['pitch', 'outline', 'cut', 'line'].map((k) => [k, LOOK[k] * fine])), ...look };
    const pad = Math.ceil((o.outline + o.cut) * h) + 3;
    const W = Math.ceil(w) + pad * 2;
    const H = Math.ceil(h) + pad * 2;
    const giveBack = borrow(renderer);
    const home = root.parent;
    scene.add(root);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    root.updateMatrixWorld(true);
    camera.updateMatrixWorld();

    const targets = [];
    const plates = expose({ root, camera, sun, only }, () => {
      const t = new T.WebGLRenderTarget(w, h, { samples: 4, type: T.HalfFloatType });
      targets.push(t);
      renderer.setRenderTarget(t);
      renderer.render(scene, camera);
      return t.texture;
    });
    if (home) home.add(root);
    else scene.remove(root);

    const set = {
      ...plates, size: new T.Vector2(w, h), sheet: new T.Vector2(W, H), pad, pitch: o.pitch * h, outline_: o.outline * h, cut: o.cut * h,
      line_: o.line ? Math.max(0.75, o.line * h) : 0, shine: o.shine, deep: o.deep && !o.map ? 1 : 0, tone: new T.Vector2(...o.tone),
      ink: paint(o.ink), cream: paint(o.cream), shade: paint(o.shade), mapped: o.map ? 1 : 0,
      map: new T.Matrix3().fromArray((o.map || [0, 0, 0]).flatMap((c) => paint(c).toArray())),
    };
    for (const k of UNIFORMS) quad.material.uniforms[k].value = set[k];
    const out = new T.WebGLRenderTarget(W, H, { depthBuffer: false });
    targets.push(out);
    renderer.setRenderTarget(out);
    renderer.render(page, eye);
    const c = develop(renderer, out, W, H);
    c.pad = pad;
    for (const t of targets) t.dispose();
    giveBack();
    return c;
  };
}
