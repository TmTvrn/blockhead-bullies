// The hero's surfaces. Every one is a repeating picture wrapped around the part
// from three sides, plus one shared picture of wear (red smudges, green
// scratches, blue grime). Until the painted textures arrive, plain stand-ins are
// drawn here. Files dropped into textures/ replace them by name.
import * as T from 'three';
import files from 'hero-textures';

const SIZE = 512;
function rng(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function canvas(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d', { willReadFrequently: true }), size);
  return c;
}
// Draw nine times, so that whatever leaves on one side comes in on the other.
function wrapped(g, s, fn) {
  for (const x of [-s, 0, s])
    for (const y of [-s, 0, s]) {
      g.save();
      g.translate(x, y);
      fn(g);
      g.restore();
    }
}
function lines(g, s, r, n, width, alpha, long) {
  for (let i = 0; i < n; i++) {
    const x = r() * s,
      y = r() * s,
      a = r() * 6.283,
      l = (0.1 + r() * r()) * long * s,
      b = (r() - 0.5) * 0.3 * l,
      al = alpha * (0.25 + 0.75 * r());
    wrapped(g, s, () => {
      g.globalAlpha = al;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 - Math.sin(a) * b, y + Math.sin(a) * l * 0.5 + Math.cos(a) * b, x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    });
  }
}
function blots(g, s, r, n, size, alpha, colors) {
  for (let i = 0; i < n; i++) {
    const x = r() * s,
      y = r() * s,
      q = (0.3 + r()) * size * s,
      c = colors[(r() * colors.length) | 0];
    wrapped(g, s, () => {
      const f = g.createRadialGradient(x, y, 0, x, y, q);
      f.addColorStop(0, c);
      f.addColorStop(1, c.replace(/[\d.]+\)$/, '0)'));
      g.globalAlpha = alpha;
      g.fillStyle = f;
      g.fillRect(x - q, y - q, 2 * q, 2 * q);
    });
  }
}
const plain = (base, seed, more) =>
  canvas(SIZE, (g, s) => {
    const r = rng(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    more(g, s, r);
  });
const STAND_IN = {
  '01-black-vinyl': () =>
    plain('#1d1b22', 3, (g, s, r) => {
      blots(g, s, r, 26, 0.16, 0.5, ['rgba(38,34,46,.5)', 'rgba(12,12,14,.6)']);
      g.strokeStyle = '#4a4753';
      lines(g, s, r, 26, 0.8, 0.3, 0.35);
    }),
  '02-white-vinyl': () =>
    plain('#e9e5ea', 5, (g, s, r) => {
      blots(g, s, r, 24, 0.2, 0.5, ['rgba(222,216,226,.6)', 'rgba(240,234,226,.5)']);
      g.strokeStyle = '#a69c9a';
      lines(g, s, r, 14, 0.8, 0.35, 0.22);
    }),
  '03-pink-enamel': () =>
    plain('#e81f86', 7, (g, s, r) => {
      blots(g, s, r, 24, 0.2, 0.5, ['rgba(214,22,120,.6)', 'rgba(246,48,150,.5)']);
      g.strokeStyle = '#ff8cc4';
      lines(g, s, r, 16, 0.8, 0.3, 0.3);
    }),
  '04-horn-resin': () =>
    plain('#e9289a', 9, (g, s, r) => {
      blots(g, s, r, 40, 0.2, 0.55, ['rgba(255,70,180,.6)', 'rgba(176,18,120,.55)', 'rgba(255,60,165,.5)']);
      blots(g, s, r, 26, 0.008, 0.7, ['rgba(255,190,225,.7)']);
    }),
  '05-brushed-steel': () =>
    plain('#cbc7c2', 11, (g, s, r) => {
      for (let i = 0; i < 900; i++) {
        g.globalAlpha = 0.16;
        g.fillStyle = r() < 0.5 ? '#8d8986' : '#f4f1ec';
        const y = r() * s,
          x = r() * s,
          l = (0.2 + r()) * s;
        for (const o of [-s, 0, s]) g.fillRect(x + o, y, l, 1);
      }
    }),
  '06-white-rubber': () =>
    plain('#dcd5d2', 13, (g, s, r) => {
      blots(g, s, r, 60, 0.05, 0.5, ['rgba(180,168,160,.4)', 'rgba(236,230,226,.6)']);
      g.strokeStyle = '#7d6f66';
      lines(g, s, r, 46, 1.2, 0.45, 0.09);
    }),
  '07-iris': () =>
    canvas(1024, (g, s) => {
      const r = rng(21),
        c = s / 2,
        P = 0.6;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, s, s);
      g.beginPath();
      g.arc(c, c, c, 0, 7);
      g.clip();
      const f = g.createRadialGradient(c, c, c * P, c, c, c);
      f.addColorStop(0, '#5c0637');
      f.addColorStop(0.3, '#d3127c');
      f.addColorStop(0.68, '#ff2f9f');
      f.addColorStop(0.9, '#a30f63');
      f.addColorStop(1, '#2a0719');
      g.fillStyle = f;
      g.fillRect(0, 0, s, s);
      g.lineCap = 'round';
      for (let i = 0; i < 900; i++) {
        const a = (i / 900) * 6.2832 + (r() - 0.5) * 0.02,
          from = P + r() * 0.12,
          to = 0.78 + r() * 0.2;
        g.globalAlpha = 0.2 + r() * 0.45;
        g.strokeStyle = r() < 0.5 ? '#ff8ed0' : '#5c0638';
        g.lineWidth = 1 + r() * 2;
        g.beginPath();
        g.moveTo(c + Math.cos(a) * c * from, c + Math.sin(a) * c * from);
        g.lineTo(c + Math.cos(a + 0.02) * c * to, c + Math.sin(a + 0.02) * c * to);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = '#0a070b';
      g.beginPath();
      g.arc(c, c, c * P, 0, 7);
      g.fill();
    }),
  '08-smudges': () =>
    plain('#101010', 31, (g, s, r) => {
      blots(g, s, r, 36, 0.12, 0.35, ['rgba(120,120,120,.5)']);
      g.strokeStyle = '#bbb';
      for (let i = 0; i < 9; i++) {
        const x = r() * s,
          y = r() * s,
          a = r() * 6;
        wrapped(g, s, () => {
          g.translate(x, y);
          g.rotate(a);
          g.scale(0.75, 1);
          for (let q = 3; q < 30; q += 3.2) {
            g.globalAlpha = 0.2;
            g.lineWidth = 1.3;
            g.beginPath();
            g.arc(0, q * 0.35, q, 2.6 + (q % 0.7), 6.6 - (q % 0.9));
            g.stroke();
          }
        });
      }
    }),
  '09-scratches': () =>
    plain('#000', 37, (g, s, r) => {
      g.strokeStyle = '#fff';
      lines(g, s, r, 60, 0.7, 0.3, 0.5);
      lines(g, s, r, 16, 1.1, 0.8, 0.2);
    }),
  '10-grime': () =>
    plain('#050505', 41, (g, s, r) => {
      blots(g, s, r, 70, 0.09, 0.35, ['rgba(190,190,190,.5)']);
      blots(g, s, r, 160, 0.012, 0.5, ['rgba(220,220,220,.7)']);
    }),
};

async function picture(name) {
  if (!files[name]) return STAND_IN[name]();
  const i = new Image();
  i.src = files[name];
  await i.decode();
  return i;
}
export async function loadPictures(renderer) {
  const names = Object.keys(STAND_IN),
    pics = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await picture(n)]))),
    tex = {};
  const make = (src, color) => {
    const t = new T.CanvasTexture(src);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    if (color) t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  for (const n of names.slice(0, 7)) tex[n] = make(pics[n], true);
  // Three gray maps travel in one picture.
  const side = Math.min(1024, pics['08-smudges'].width),
    layer = names.slice(7).map((n) => canvas(side, (g) => g.drawImage(pics[n], 0, 0, side, side)).getContext('2d').getImageData(0, 0, side, side).data);
  tex.wear = make(
    canvas(side, (g) => {
      const o = g.createImageData(side, side);
      for (let i = 0; i < o.data.length; i += 4) {
        for (let c = 0; c < 3; c++) o.data[i + c] = layer[c][i];
        o.data[i + 3] = 255;
      }
      g.putImageData(o, 0, 0);
    }),
  );
  return tex;
}

const VERT = 'varying vec3 vAt;varying vec3 vOut;\n#ifdef HAS_REST\nattribute vec3 rest;attribute vec2 along;varying vec2 vAlong;\n#endif\n#ifdef HAS_EDGE\nattribute float edge;varying float vEdge;\n#endif\n';
const FRAG = `varying vec3 vAt;varying vec3 vOut;
#ifdef HAS_REST
varying vec2 vAlong;
#endif
#ifdef HAS_EDGE
varying float vEdge;
#else
const float vEdge=0.;
#endif
uniform sampler2D tSkin,tSkin2,tWear;
vec3 gWear;float gRough;vec3 gGlow;
vec3 tri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}
float cut(float d,float w){return 1.-smoothstep(w*.35,w,abs(d));}
`;
// groove: GLSL for "float carve(vec3 p)", how deep a line is cut at p.
// paint: GLSL that may change col, gRough and gGlow, given p, gWear, col2, and
// with `edge` also worn (0 to 1) and dirt.
export function skin(tex, name, o = {}) {
  const { second = name, scale = 0.9, wear = 1.1, groove = 'return 0.;', paint = '', head = '', uniforms = {}, smudge = 0.22, scratch = 0.2, rest = false, edge = false, ...std } = o;
  const m = new T.MeshStandardMaterial(std);
  if (edge) m.defines = { ...m.defines, HAS_EDGE: 1 };
  if (rest) m.defines = { ...m.defines, HAS_REST: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tSkin: { value: tex[name] }, tSkin2: { value: tex[second] }, tWear: { value: tex.wear } }, uniforms);
    s.vertexShader = (VERT + s.vertexShader).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vAt=position;vOut=normal;
      #ifdef HAS_REST
      vAt=rest;vAlong=along;
      #endif
      #ifdef HAS_EDGE
      vEdge=edge;
      #endif`,
    );
    s.fragmentShader = `${FRAG}${head}\nfloat carve(vec3 p){${groove}}\n${s.fragmentShader}`
      .replace(
        '#include <map_fragment>',
        `vec3 p=vAt,w3=pow(abs(normalize(vOut)),vec3(4.));w3/=w3.x+w3.y+w3.z;
        vec3 col=tri(tSkin,p*${scale.toFixed(3)},w3);
        ${second === name ? 'vec3 col2=col;' : `vec3 col2=tri(tSkin2,p*${scale.toFixed(3)},w3);`}
        gWear=tri(tWear,p*${wear.toFixed(3)},w3);gRough=roughness;gGlow=vec3(0.);
        float dug=carve(p);
        // Ragged wear on the high edges, and dirt in the hollows.
        float mark=gWear.b*.75+gWear.g*.9,worn=smoothstep(.62,.95,mark*.8+max(vEdge,0.)*.62)*step(.02,vEdge);
        float dirt=clamp(-vEdge,0.,1.)*(.35+.65*gWear.b);
        ${paint}
        col*=1.-.45*dirt;gRough+=dirt*.2;
        gRough+=gWear.r*${smudge.toFixed(3)}+gWear.g*${scratch.toFixed(3)};
        diffuseColor.rgb*=col*(1.-.75*dug);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough+dug*.3,.04,1.);')
      .replace(
        '#include <normal_fragment_maps>',
        `{vec3 dx=dFdx(vAt),dy=dFdy(vAt);float h=dug,hx=carve(vAt+dx)-h,hy=carve(vAt+dy)-h;
        if(abs(hx)+abs(hy)>0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 g=sign(det)*(-hx*.014*r1-hy*.014*r2);normal=normalize(abs(det)*normal-g);}}`,
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gGlow;');
  };
  const key = JSON.stringify([name, second, scale, wear, groove, paint, head, smudge, scratch]);
  m.customProgramCacheKey = () => key;
  return m;
}

// How sharply every point of a mesh bends: up to 1 on edges and tips that stick
// out, down to -1 in hollows. `lo` and `hi` are one over the radius of the bend.
export function edges(g, lo, hi) {
  const P = g.attributes.position,
    N = g.attributes.normal,
    I = g.index.array,
    n = P.count,
    sum = new Float32Array(n),
    hits = new Float32Array(n),
    a = new T.Vector3(),
    b = new T.Vector3(),
    k = new T.Vector3();
  const pair = (i, j) => {
    a.fromBufferAttribute(P, i);
    b.fromBufferAttribute(P, j).sub(a);
    const l = b.lengthSq();
    if (l < 1e-9) return;
    sum[i] += (-2 * b.dot(k.fromBufferAttribute(N, i))) / l;
    hits[i]++;
  };
  let e;
  for (let t = 0; t < I.length; t += 3)
    for (let c = 0; c < 3; c++) {
      pair(I[t + c], I[t + ((c + 1) % 3)]);
      pair(I[t + c], I[t + ((c + 2) % 3)]);
    }
  e = sum.map((x, i) => {
    x /= hits[i] || 1;
    return x > 0 ? Math.min(1, Math.max(0, (x - lo) / (hi - lo))) : Math.max(-1, x / hi);
  });
  g.setAttribute('edge', new T.BufferAttribute(e, 1));
  return g;
}
