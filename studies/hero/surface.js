// The hero's surfaces. Every one is a repeating picture wrapped around the part
// from three sides, plus two shared pictures of wear. The first holds smudges
// (red), scratches (green) and grime (blue), the second dings (red), paint chips
// (green) and dust (blue). Until the painted textures arrive, plain stand-ins are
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
  '11-dings': () => plain('#000', 43, (g, s, r) => blots(g, s, r, 26, 0.03, 0.8, ['rgba(255,255,255,.8)'])),
  '12-chips': () => plain('#000', 47, (g, s, r) => blots(g, s, r, 70, 0.012, 1, ['rgba(255,255,255,1)'])),
  '13-dust': () => plain('#222', 53, (g, s, r) => blots(g, s, r, 400, 0.006, 0.6, ['rgba(255,255,255,.8)'])),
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
  const pack = (three) => {
    const side = Math.min(1024, Math.max(...three.map((n) => pics[n].width))),
      layer = three.map((n) => canvas(side, (g) => g.drawImage(pics[n], 0, 0, side, side)).getContext('2d').getImageData(0, 0, side, side).data);
    return make(
      canvas(side, (g) => {
        const o = g.createImageData(side, side);
        for (let i = 0; i < o.data.length; i += 4) {
          for (let c = 0; c < 3; c++) o.data[i + c] = layer[c][i];
          o.data[i + 3] = 255;
        }
        g.putImageData(o, 0, 0);
      }),
    );
  };
  tex.wear = pack(names.slice(7, 10));
  tex.dings = pack(names.slice(10, 13));
  return tex;
}

// 1 with every layer of wear, 0 for a toy fresh out of the box.
export const LAYERS = { value: 1 };
const VERT = 'varying vec3 vAt;varying vec3 vOut;attribute float shade;varying float vShade;\n#ifdef HAS_REST\nattribute vec3 rest;attribute vec2 along;varying vec2 vAlong;\n#endif\n#ifdef HAS_EDGE\nattribute float edge;varying float vEdge;\n#endif\n';
const FRAG = `varying vec3 vAt;varying vec3 vOut;varying float vShade;uniform float uLayers;
#ifdef HAS_REST
varying vec2 vAlong;
#endif
#ifdef HAS_EDGE
varying float vEdge;
#else
const float vEdge=0.;
#endif
uniform sampler2D tSkin,tSkin2,tWear,tDings;
vec3 gWear,gDings,gW3;float gRough,gMetal,gBare;vec3 gGlow;
vec3 tri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}
float cut(float d,float w){return 1.-smoothstep(w*.35,w,abs(d));}
`;
// groove: GLSL for "float carve(vec3 p)", how deep a line is cut at p.
// paint: GLSL that may change col, gRough and gGlow, given p, gWear, col2, and
// with `edge` also worn (0 to 1) and dirt.
// Layers that every part shares, on top of its color picture:
//   relief  grain, scratches, dings and chips bend the light (a normal map
//           worked out from the height of the pictures)
//   chip    [amount, color, metal]: paint broken off, with a pale primer line
//   dust    settles on whatever faces up, grime where `shade` says it is tucked in
//   coat    clear lacquer on top, dulled by fingerprints and gone where it chipped
export function skin(tex, name, o = {}) {
  const { second = name, scale = 0.9, wear = 1.1, groove = 'return 0.;', paint = '', head = '', uniforms = {}, smudge = 0.22, scratch = 0.2, rest = false, edge = false, grain = 0.0022, relief = 1, chip = null, dust = 0.3, coat = 0, rust = 0, ...std } = o;
  const m = coat ? new T.MeshPhysicalMaterial({ ...std, clearcoat: coat, clearcoatRoughness: 0.06 }) : new T.MeshStandardMaterial(std);
  const f = (x) => x.toFixed(4);
  if (edge) m.defines = { ...m.defines, HAS_EDGE: 1 };
  if (rest) m.defines = { ...m.defines, HAS_REST: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tSkin: { value: tex[name] }, tSkin2: { value: tex[second] }, tWear: { value: tex.wear }, tDings: { value: tex.dings }, uLayers: LAYERS }, uniforms);
    s.vertexShader = (VERT + s.vertexShader).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vAt=position;vOut=normal;vShade=shade;
      #ifdef HAS_REST
      vAt=rest;vAlong=along;
      #endif
      #ifdef HAS_EDGE
      vEdge=edge;
      #endif`,
    );
    s.fragmentShader = `${FRAG}${head}\nfloat carve(vec3 p){${groove}}
      // Where paint broke off: here and there on the faces, mostly along the edges.
      float chips(float g,float patch_){return ${chip ? `smoothstep(.40,.62,g*(${f(0.12 + 0.6 * chip[0])}+.75*max(vEdge,0.)+.62*patch_))` : '0.'};}
      float height(vec3 p){
        vec3 a=tri(tWear,p*${f(wear)},gW3),b=tri(tDings,p*${f(wear * 0.8)},gW3);
        float g=dot(tri(tSkin,p*${f(scale)},gW3),vec3(.3,.5,.2));
        return -carve(p)*.014+uLayers*${f(relief)}*(g*${f(grain)}*8.-a.g*.0022-b.r*.0075-chips(b.g,a.b)*.0045);
      }
      ${s.fragmentShader}`
      .replace(
        '#include <map_fragment>',
        `vec3 p=vAt,w3=pow(abs(normalize(vOut)),vec3(4.));w3/=w3.x+w3.y+w3.z;gW3=w3;gBare=0.;gMetal=metalness;
        vec3 col=tri(tSkin,p*${scale.toFixed(3)},w3);
        ${second === name ? 'vec3 col2=col;' : `vec3 col2=tri(tSkin2,p*${scale.toFixed(3)},w3);`}
        gWear=tri(tWear,p*${f(wear)},w3)*uLayers;gDings=tri(tDings,p*${f(wear * 0.8)},w3)*uLayers;
        // Large, soft drifts of tone, so that no part is one flat color.
        float drift=tri(tWear,p*.31+.4,w3).b;col*=1.+uLayers*(drift-.35)*.16;gRough=roughness;gGlow=vec3(0.);
        float dug=carve(p);
        // Ragged wear on the high edges, and dirt in the hollows.
        float mark=gWear.b*.75+gWear.g*.9,worn=smoothstep(.62,.95,mark*.8+max(vEdge,0.)*.62)*step(.02,vEdge)*uLayers;
        float tucked=smoothstep(.12,.75,vShade);
        float dirt=clamp(max(-vEdge,0.)+tucked*.8,0.,1.)*(.25+.75*gWear.b)*uLayers;
        ${paint}
        // Dents are a touch darker inside, scratches a touch duller.
        col*=1.-gDings.r*.14;
        ${
          chip
            ? `float ch=chips(gDings.g,gWear.b)*uLayers,primer=clamp(smoothstep(.0,.35,ch)*(1.-smoothstep(.45,.9,ch)),0.,1.);
        vec3 bared=${chip[1]}*(.75+.5*gWear.b);bared=mix(bared,vec3(.20,.075,.03),smoothstep(.5,.9,gWear.b)*${f(chip[2] * 0.6)});
        col=mix(col,bared,smoothstep(.25,.7,ch));col=mix(col,vec3(.52,.50,.52),primer*.45);
        gBare=smoothstep(.3,.7,ch);gMetal=mix(gMetal,${f(chip[2])},gBare);gRough=mix(gRough,.42,gBare);`
            : ''
        }
        ${rust ? `float rot=smoothstep(.42,.85,gWear.b*.7+tucked*.45+max(-vEdge,0.)*.4)*${f(rust)}*uLayers;col=mix(col,vec3(.23,.085,.035)*(.6+gWear.b),rot);gMetal*=1.-rot*.8;gRough+=rot*.4;` : ''}
        col=mix(col,col*vec3(.46,.40,.40),dirt);gRough+=dirt*.25;
        // Dust lies on what faces up.
        float lies=smoothstep(.15,.95,normalize(vOut).y)*(.35+.65*gDings.b)*smoothstep(.25,.8,gWear.b+gDings.b*.5)*${f(dust)}*uLayers;
        col=mix(col,vec3(.40,.36,.35),lies*.5);gRough+=lies*.35;
        gRough+=gWear.r*${smudge.toFixed(3)}+gWear.g*${scratch.toFixed(3)};
        diffuseColor.rgb*=col*(1.-.75*dug);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough+dug*.3,.04,1.);')
      .replace(
        '#include <normal_fragment_maps>',
        `{vec3 dx=dFdx(vAt),dy=dFdy(vAt);float h=height(vAt),hx=height(vAt+dx)-h,hy=height(vAt+dy)-h;
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 g=sign(det)*(hx*r1+hy*r2);normal=normalize(abs(det)*normal-g);}`,
      )
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(gMetal,0.,1.);')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        ${coat ? 'material.clearcoat*=1.-gBare;material.clearcoatRoughness=clamp(material.clearcoatRoughness+gWear.r*.35+gWear.g*.3+dug*.3,.03,1.);' : ''}`)
      // The shade worked out in shade.js holds back the light of the surroundings.
      .replace('#include <aomap_fragment>', `float open=1.-min(vShade*1.05,.92);reflectedLight.indirectDiffuse*=open;reflectedLight.indirectSpecular*=mix(open,1.,.25);reflectedLight.directDiffuse*=mix(open,1.,.6);
        ${coat ? 'clearcoatSpecularIndirect*=mix(open,1.,.25);' : ''}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gGlow;');
  };
  const key = JSON.stringify([name, second, scale, wear, groove, paint, head, smudge, scratch, grain, relief, chip, dust, coat, rust]);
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
