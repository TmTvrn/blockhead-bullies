// The light of the open sky on every spot of a sheet, see bake.js. Two small passes per joint and direction, thousands per toy, so they talk to the card themselves:
// three.js does the same sums, but takes ten times as long to ask for them.
//   ask(): what has to be known of the two programs, once
//   load(): the toys as one list       start(), stop(): around each run of      dark(): how deep it is, seen from there      light(): what is not hidden from there gets that much sky, on the sheet
export const EYE = 768; // corners of the picture from each direction
function makeProgram(gl, v, f) {
  const p = gl.createProgram();
  [
    [gl.VERTEX_SHADER, v],
    [gl.FRAGMENT_SHADER, f],
  ].forEach(([type, text]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;' + text);
    gl.compileShader(s);
    gl.attachShader(p, s);
  });
  ['position', 'normal', 'uv'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  return p;
}
const placesOf = (gl, program, names) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)]));
// Everything in one order, joint after joint; metal and paint of a joint lie on the same sheet and never on the same spot, so they go together.
function inOrder(toys, groups) {
  const order = [],
    list = groups.map((g) => {
      const pieces = new Map();
      for (const t of toys)
        if (t.group === g) {
          const k = t.rest.elements.join();
          if (pieces.has(k)) pieces.get(k).push(t);
          else pieces.set(k, [t]);
        }
      return [...pieces.values()].map((l) => {
        order.push(...l);
        return { rest: l[0].rest, model: new Float32Array(l[0].rest.elements), toys: l };
      });
    });
  return { order, list };
}
// The geometries of all toys behind each other. `first`: where the corners of each begin
function inOneRow(order) {
  let corners = 0,
    indices = 0;
  for (const { geometry: g } of order) {
    corners += g.attributes.position.count;
    indices += g.index.count;
  }
  const row = {
      position: new Float32Array(corners * 3),
      normal: new Float32Array(corners * 3),
      uv: new Float32Array(corners * 2),
      index: new Uint32Array(indices),
    },
    first = new Map();
  let v = 0,
    e = 0;
  for (const t of order) {
    const { attributes, index } = t.geometry;
    first.set(t, e);
    row.position.set(attributes.position.array, v * 3);
    row.normal.set(attributes.normal.array, v * 3);
    row.uv.set(attributes.uv.array, v * 2);
    for (let i = 0; i < index.array.length; i++) row.index[e + i] = index.array[i] + v;
    v += attributes.position.count;
    e += index.array.length;
  }
  return { ...row, first };
}
function upload(gl, row) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buffers = [
    [row.position, 3],
    [row.normal, 3],
    [row.uv, 2],
  ].map(([data, size], place) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, 0, 0);
    return buffer;
  });
  const index = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, row.index, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, buffers: [...buffers, index] };
}
export function makeSun(gl) {
  const A = makeProgram(
    gl,
    'uniform mat4 P,M;in vec3 position;void main(){vec4 v=vec4(position,1.);v=M*v;gl_Position=P*v;}',
    'out vec4 o;void main(){o=vec4(1.);}',
  );
  const B = makeProgram(
    gl,
    'uniform mat4 modelMatrix;in vec3 position;in vec3 normal;in vec2 uv;uniform mat4 m;uniform vec3 dir;out vec3 at;out vec3 n;out vec3 w;void main(){n=normal;vec4 q=modelMatrix*vec4(position+normal*.012,1.);at=(m*q).xyz*.5+.5;w=transpose(mat3(modelMatrix))*dir;gl_Position=vec4(uv*2.-1.,0.,1.);}',
    `in vec3 at;in vec3 n;in vec3 w;uniform sampler2D d;uniform float k;out vec4 o;void main(){float c=dot(normalize(n),w);if(c<=0.)discard;float s=0.;
        for(int i=0;i<4;i++){vec2 e=(vec2(float(i&1),float(i>>1))-.5)/${EYE}.;s+=step(at.z-.0016,texture(d,at.xy+e).r);}s*=.25;o=vec4(w*c*s,c*s)*k;}`,
  );
  let uA,
    uB,
    dark = null,
    open = null,
    wide = 0;
  const ask = () => {
    uA ??= placesOf(gl, A, ['P', 'M']);
    uB ??= placesOf(gl, B, ['modelMatrix', 'm', 'dir', 'k', 'd']);
  };
  return {
    ask,
    // `list`: per group its pieces { rest, model, first, count }
    load(toys, groups) {
      const { order, list } = inOrder(toys, groups),
        row = inOneRow(order);
      for (const pieces of list)
        for (const p of pieces) {
          p.first = row.first.get(p.toys[0]) * 4;
          p.count = p.toys.reduce((s, t) => s + t.geometry.index.count, 0);
          delete p.toys;
        }
      return { list, ...upload(gl, row) };
    },
    start(renderer, sheets, all) {
      ask();
      if (!sheets.raw0)
        sheets.raw0 = [sheets.eye, sheets.sky0].map((rt) => {
          renderer.setRenderTarget(rt);
          return gl.getParameter(gl.FRAMEBUFFER_BINDING);
        });
      [dark, open] = sheets.raw0;
      wide = sheets.sky0.width;
      gl.bindVertexArray(all.vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, renderer.properties.get(sheets.depth).__webglTexture);
      gl.useProgram(B);
      gl.uniform1i(uB.d, 0);
      for (const c of [
        gl.CULL_FACE,
        gl.SCISSOR_TEST,
        gl.STENCIL_TEST,
        gl.POLYGON_OFFSET_FILL,
        gl.SAMPLE_ALPHA_TO_COVERAGE,
      ])
        gl.disable(c);
      gl.depthFunc(gl.LEQUAL);
      gl.clearDepth(1);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);
    },
    dark(P, list, eye, w) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dark);
      gl.viewport(0, 0, EYE, EYE);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.colorMask(false, false, false, false);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(A);
      gl.uniformMatrix4fv(uA.P, false, P.elements);
      for (const p of list) {
        gl.uniformMatrix4fv(uA.M, false, w.multiplyMatrices(eye, p.rest).elements);
        gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_INT, p.first);
      }
    },
    light(m, dir, k, list) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, open);
      gl.viewport(0, 0, wide, wide);
      gl.enable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.colorMask(true, true, true, true);
      gl.useProgram(B);
      gl.uniformMatrix4fv(uB.m, false, m.elements);
      gl.uniform3f(uB.dir, dir.x, dir.y, dir.z);
      gl.uniform1f(uB.k, k);
      for (const p of list) {
        gl.uniformMatrix4fv(uB.modelMatrix, false, p.model);
        gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_INT, p.first);
      }
    },
    stop(renderer) {
      gl.bindVertexArray(null);
      renderer.resetState();
    },
    drop({ vao, buffers }) {
      gl.deleteVertexArray(vao);
      for (const b of buffers) gl.deleteBuffer(b);
    },
  };
}
